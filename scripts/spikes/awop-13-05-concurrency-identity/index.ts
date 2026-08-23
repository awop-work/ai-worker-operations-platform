import { PrismaClient, type Prisma } from "@prisma/client";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const RESTORE_GENERATION = 0n;
const ACTIVE_CLAIM_STATUSES = ["ACTIVE", "WAITING"] as const;

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type ContentIdentityField =
  | "snapshotDigest"
  | "commitSha"
  | "remoteCommitSha"
  | "mapVersionId"
  | "mapSourceDigest";

export interface ContentIdentity {
  snapshotDigest: string;
  commitSha: string;
  remoteCommitSha: string;
  mapVersionId: string;
  mapSourceDigest: string;
}

export interface Fixture {
  ownerUserId: string;
  projectId: string;
  repositoryId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskGroupId: string;
  taskIds: [string, string];
  runnerIds: [string, string];
  runnerSessionIds: [string, string];
}

export interface Barrier {
  wait(): Promise<void>;
}

type ClaimAttempt =
  | { status: "claimed"; claimId: string; reservationId: string }
  | { status: "rejected"; reason: "claim-exists" };

type GroupClaimAttempt =
  | {
      status: "claimed";
      assignmentId: string;
      claims: Array<{ taskId: string; claimId: string; reservationId: string }>;
    }
  | { status: "rejected"; reason: "group-reserved" };

type LeaseAttempt =
  | { status: "leased"; leaseId: string }
  | { status: "rejected"; reason: "lease-held" | "claim-not-active" };

interface OperationInput {
  operationId: string;
  payloadDigest: string;
  executionId: string;
}

type OperationAttempt =
  | { status: "accepted"; commandId: string }
  | { status: "replay"; commandId: string }
  | {
      status: "rejected" | "mismatch";
      reason: "execution-sequence-conflict" | "command-identity-conflict" | "operation-payload-mismatch";
    };

interface EventInput {
  executionId: string;
  operationId: string;
  sequence: number | bigint;
  eventKind: string;
  payloadDigest: string;
}

type EventAttempt =
  | { status: "accepted" | "replay" }
  | { status: "rejected"; reason: "stale-event" | "out-of-order-event" | "done-task-event" };

type ContentIdentityDecision = "new" | "replay" | "mismatch";

interface Row {
  [key: string]: unknown;
}

let fixtureSequence = 0;

export const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
export const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();

export class ContentIdentityError extends Error {
  readonly code: "INVALID_CONTENT_IDENTITY";

  constructor(code: "INVALID_CONTENT_IDENTITY") {
    super(`Content identity validation failed: ${code}`);
    this.name = "ContentIdentityError";
    this.code = code;
  }
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-1305-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 100000n +
    BigInt(process.pid % 1000) * 100n +
    BigInt(fixtureSequence)
  );
}

function parseDatabaseIdentity(rawUrl: string | undefined): {
  databaseName: string;
  hostname: string;
  port: string;
} {
  if (!rawUrl) {
    throw new Error("TEST_DATABASE_URL is required for the concurrency identity spike.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  }

  if (!POSTGRES_PROTOCOLS.has(parsedUrl.protocol.toLowerCase())) {
    throw new Error("TEST_DATABASE_URL must use PostgreSQL.");
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error("TEST_DATABASE_URL must use a loopback host.");
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsedUrl.pathname.slice(1));
  } catch {
    throw new Error("TEST_DATABASE_URL must include a valid database name.");
  }

  if (databaseName !== "awop_test" || databaseName.includes("/")) {
    throw new Error("TEST_DATABASE_URL must target the dedicated awop_test database.");
  }

  return {
    databaseName,
    hostname,
    port: parsedUrl.port || "5432",
  };
}

export function assertDedicatedTestDatabase(rawUrl: string | undefined = testDatabaseUrl): {
  databaseName: string;
  hostname: string;
  port: string;
} {
  return parseDatabaseIdentity(rawUrl);
}

export function createPrismaClient(rawUrl: string | undefined = testDatabaseUrl): PrismaClient {
  assertDedicatedTestDatabase(rawUrl);
  return new PrismaClient({
    datasources: {
      db: { url: rawUrl },
    },
  });
}

export async function execute(client: DatabaseClient, statement: string, ...values: unknown[]): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

export async function query<T extends Row = Row>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

export function createBarrier(expectedArrivals: number, timeoutMs = 10_000): Barrier {
  let arrivals = 0;
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  return {
    wait(): Promise<void> {
      arrivals += 1;
      if (arrivals === expectedArrivals) {
        release();
      }

      return new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("concurrency fixture barrier timed out"));
        }, timeoutMs);
        released.then(() => {
          clearTimeout(timeout);
          resolve();
        });
      });
    },
  };
}

async function setReadCommitted(transaction: DatabaseClient): Promise<void> {
  await execute(transaction, "SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
}

function json(value: unknown): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new Error("synthetic JSON value is not serializable");
  return serialized;
}

export async function assertCurrentRestoreGeneration(client: PrismaClient): Promise<void> {
  const rows = await query<{ generation: string }>(
    client,
    "SELECT generation::text AS generation FROM restore_generations WHERE is_current = TRUE",
  );
  if (rows.length !== 1 || rows[0].generation !== RESTORE_GENERATION.toString()) {
    throw new Error("The dedicated test database must have restore generation 0 as current.");
  }
}

export async function createFixture(client: PrismaClient): Promise<Fixture> {
  const ownerUserId = nextId("owner");
  const projectId = nextId("project");
  const repositoryId = nextId("repository");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const taskGroupId = nextId("task-group");
  const taskIds: [string, string] = [nextId("task-a"), nextId("task-b")];
  const runnerIds: [string, string] = [nextId("runner-a"), nextId("runner-b")];
  const runnerSessionIds: [string, string] = [nextId("session-a"), nextId("session-b")];

  await client.$transaction(async (transaction) => {
    await execute(
      transaction,
      `
        INSERT INTO users (
          user_id, github_numeric_id, github_account_name, updated_at
        ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      ownerUserId,
      nextGithubId(),
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO projects (
          project_id, name, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      projectId,
      "awop-13-05 synthetic project",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO repositories (
          repository_id, project_id, normalized_identifier, base_branch,
          current_commit_sha, status, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, 'main', $4, 'ACTIVE', $5, CURRENT_TIMESTAMP)
      `,
      repositoryId,
      projectId,
      `awop-13-05/${repositoryId}`,
      "remote-commit-1",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO requests (
          request_id, project_id, requester_user_id, status, updated_at
        ) VALUES ($1, $2, $3, 'APPROVED', CURRENT_TIMESTAMP)
      `,
      requestId,
      projectId,
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO contract_roots (
          contract_root_id, project_id, request_id, requester_user_id
        ) VALUES ($1, $2, $3, $4)
      `,
      contractRootId,
      projectId,
      requestId,
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO contract_versions (
          contract_version_id, project_id, contract_root_id, version_number,
          goal, acceptance_criteria, scope, forbidden_scope, constraints,
          non_goals, validation_requirements, known_risks,
          human_gate_conditions, evidence_refs, content_digest, created_by_user_id
        ) VALUES (
          $1, $2, $3, 1, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb,
          $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15
        )
      `,
      contractVersionId,
      projectId,
      contractRootId,
      "AWOP-13-05 synthetic concurrency identity spike",
      json(["synthetic transaction evidence"]),
      json(["awop-13-05"]),
      json(["production state transitions"]),
      json(["dedicated local database only"]),
      json(["distributed coordination"]),
      json(["database integration tests"]),
      json(["local database unavailable"]),
      json([]),
      json([]),
      "sha256:awop-13-05-contract",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO task_plans (
          task_plan_id, project_id, request_id, approved_contract_version_id,
          revision_number, status, scope, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
      `,
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      json(["synthetic transaction evidence"]),
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO task_groups (
          task_group_id, project_id, task_plan_id, contract_version_id,
          status, updated_at
        ) VALUES ($1, $2, $3, $4, 'READY', CURRENT_TIMESTAMP)
      `,
      taskGroupId,
      projectId,
      taskPlanId,
      contractVersionId,
    );
    for (const [index, taskId] of taskIds.entries()) {
      await execute(
        transaction,
        `
          INSERT INTO tasks (
            task_id, project_id, task_plan_id, task_group_id, title,
            task_kind, display_state, scope, created_by_user_id, updated_at
          ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENT', 'READY', $6::jsonb, $7, CURRENT_TIMESTAMP)
        `,
        taskId,
        projectId,
        taskPlanId,
        taskGroupId,
        `awop-13-05 synthetic task ${index + 1}`,
        json(["synthetic"]),
        ownerUserId,
      );
    }
    for (const [index, runnerId] of runnerIds.entries()) {
      await execute(
        transaction,
        `
          INSERT INTO runners (
            runner_id, owner_user_id, display_name, platform, status, updated_at
          ) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', CURRENT_TIMESTAMP)
        `,
        runnerId,
        ownerUserId,
        `awop-13-05 synthetic runner ${index + 1}`,
      );
      await execute(
        transaction,
        `
          INSERT INTO runner_sessions (
            runner_session_id, runner_id, restore_generation, status,
            connected_at, last_heartbeat_at
          ) VALUES ($1, $2, $3, 'CONNECTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `,
        runnerSessionIds[index],
        runnerId,
        RESTORE_GENERATION,
      );
    }
  });

  return {
    ownerUserId,
    projectId,
    repositoryId,
    requestId,
    contractRootId,
    contractVersionId,
    taskPlanId,
    taskGroupId,
    taskIds,
    runnerIds,
    runnerSessionIds,
  };
}

const PROJECT_CHILD_TABLES = [
  "audit_events",
  "evidence",
  "artifact_metadata",
  "map_versions",
  "checkpoint_metadata",
  "execution_events",
  "operation_results",
  "command_outbox",
  "cancel_reviews",
  "blockers",
  "human_gate_decisions",
  "human_gates",
  "change_reservations",
  "executions",
  "leases",
  "claims",
  "task_queue_entries",
  "task_dependencies",
  "task_repositories",
  "tasks",
  "task_group_assignments",
  "task_groups",
  "task_plans",
  "approvals",
  "contract_repositories",
  "contract_versions",
  "contract_roots",
  "conversation_messages",
  "requests",
  "repository_runner_bindings",
  "runner_bindings",
  "runners",
  "memberships",
  "repositories",
  "projects",
];

export async function deleteFixture(client: PrismaClient, fixture: Fixture): Promise<void> {
  await client.$transaction(async (transaction) => {
    for (const table of PROJECT_CHILD_TABLES) {
      if (table === "runners") {
        await execute(
          transaction,
          "DELETE FROM runner_sessions WHERE runner_id = ANY($1::text[])",
          fixture.runnerIds,
        );
        await execute(
          transaction,
          "DELETE FROM runners WHERE runner_id = ANY($1::text[])",
          fixture.runnerIds,
        );
        continue;
      }
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", fixture.ownerUserId);
  });
}

function uniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record = error as Record<string, unknown>;
  const meta = record.meta;
  return record.code === "P2002"
    || (typeof meta === "object" && meta !== null && (meta as Record<string, unknown>).code === "23505")
    || record.code === "23505";
}

export async function claimTask(
  client: PrismaClient,
  fixture: Fixture,
  taskId: string,
  runnerId: string,
  barrier: Barrier,
): Promise<ClaimAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ task_id: string; display_state: string }>(
      transaction,
      `
        SELECT task_id, display_state
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      taskId,
    );
    if (!task) {
      throw new Error("synthetic claim task was not found");
    }

    const existing = await query<{ claim_id: string }>(
      transaction,
      `
        SELECT claim_id
        FROM claims
        WHERE project_id = $1 AND task_id = $2 AND status = ANY($3::text[])
        LIMIT 1
      `,
      fixture.projectId,
      taskId,
      ACTIVE_CLAIM_STATUSES,
    );
    if (existing.length > 0) {
      return { status: "rejected", reason: "claim-exists" };
    }

    const claimId = nextId("claim");
    const reservationId = nextId("reservation");
    await execute(
      transaction,
      `
        INSERT INTO claims (
          claim_id, project_id, task_id, assignee_user_id, runner_id, status,
          restore_generation, claimed_at
        ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, CURRENT_TIMESTAMP)
      `,
      claimId,
      fixture.projectId,
      taskId,
      fixture.ownerUserId,
      runnerId,
      RESTORE_GENERATION,
    );
    await execute(
      transaction,
      `
        INSERT INTO change_reservations (
          change_reservation_id, project_id, task_id, claim_id, repository_id,
          reservation_kind, range, base_commit_sha, status
        ) VALUES ($1, $2, $3, $4, $5, 'WRITE', $6::jsonb, 'commit-0', 'HELD')
      `,
      reservationId,
      fixture.projectId,
      taskId,
      claimId,
      fixture.repositoryId,
      json([{ path: "synthetic" }]),
    );
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "claimed", claimId, reservationId };
  });
}

export async function claimTaskGroup(
  client: PrismaClient,
  fixture: Fixture,
  runnerId: string,
  barrier: Barrier,
): Promise<GroupClaimAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [group] = await query<{ task_group_id: string }>(
      transaction,
      `
        SELECT task_group_id
        FROM task_groups
        WHERE project_id = $1 AND task_group_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    if (!group) {
      throw new Error("synthetic task group was not found");
    }

    const tasks = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM tasks
        WHERE project_id = $1 AND task_group_id = $2
        ORDER BY task_id
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    if (tasks.length !== fixture.taskIds.length) {
      throw new Error("synthetic task group fixture is incomplete");
    }

    const assignment = await query<{ task_group_assignment_id: string }>(
      transaction,
      `
        SELECT task_group_assignment_id
        FROM task_group_assignments
        WHERE project_id = $1 AND task_group_id = $2 AND status = 'RESERVED'
        LIMIT 1
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    const activeClaims = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM claims
        WHERE project_id = $1
          AND task_id = ANY($2::text[])
          AND status = ANY($3::text[])
      `,
      fixture.projectId,
      fixture.taskIds,
      ACTIVE_CLAIM_STATUSES,
    );
    if (assignment.length > 0 || activeClaims.length > 0) {
      return { status: "rejected", reason: "group-reserved" };
    }

    const assignmentId = nextId("group-assignment");
    await execute(
      transaction,
      `
        INSERT INTO task_group_assignments (
          task_group_assignment_id, project_id, task_group_id,
          assignee_user_id, status, reserved_at
        ) VALUES ($1, $2, $3, $4, 'RESERVED', CURRENT_TIMESTAMP)
      `,
      assignmentId,
      fixture.projectId,
      fixture.taskGroupId,
      fixture.ownerUserId,
    );

    const claims = [];
    for (const task of tasks) {
      const claimId = nextId("group-claim");
      const reservationId = nextId("group-reservation");
      await execute(
        transaction,
        `
          INSERT INTO claims (
            claim_id, project_id, task_id, assignee_user_id, runner_id, status,
            restore_generation, claimed_at
          ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, CURRENT_TIMESTAMP)
        `,
        claimId,
        fixture.projectId,
        task.task_id,
        fixture.ownerUserId,
        runnerId,
        RESTORE_GENERATION,
      );
      await execute(
        transaction,
        `
          INSERT INTO change_reservations (
            change_reservation_id, project_id, task_id, claim_id, repository_id,
            reservation_kind, range, base_commit_sha, status
          ) VALUES ($1, $2, $3, $4, $5, 'WRITE', $6::jsonb, 'commit-0', 'HELD')
        `,
        reservationId,
        fixture.projectId,
        task.task_id,
        claimId,
        fixture.repositoryId,
        json([{ path: "synthetic" }]),
      );
      claims.push({ taskId: task.task_id, claimId, reservationId });
    }
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "claimed", assignmentId, claims };
  });
}

export async function acquireLease(
  client: PrismaClient,
  fixture: Fixture,
  taskId: string,
  claimId: string,
  runnerId: string,
  runnerSessionId: string,
  barrier: Barrier,
): Promise<LeaseAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      taskId,
    );
    if (!task) {
      throw new Error("synthetic lease task was not found");
    }

    const held = await query<{ lease_id: string }>(
      transaction,
      `
        SELECT lease_id
        FROM leases
        WHERE project_id = $1 AND task_id = $2 AND status = 'HELD'
        LIMIT 1
      `,
      fixture.projectId,
      taskId,
    );
    if (held.length > 0) {
      return { status: "rejected", reason: "lease-held" };
    }

    const claim = await query<{ claim_id: string }>(
      transaction,
      `
        SELECT claim_id
        FROM claims
        WHERE project_id = $1 AND claim_id = $2 AND task_id = $3 AND status = 'ACTIVE'
      `,
      fixture.projectId,
      claimId,
      taskId,
    );
    if (claim.length !== 1) {
      return { status: "rejected", reason: "claim-not-active" };
    }

    const leaseId = nextId("lease");
    await execute(
      transaction,
      `
        INSERT INTO leases (
          lease_id, project_id, task_id, claim_id, runner_id, runner_session_id,
          restore_generation, status, acquired_at, renewed_at, expires_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, 'HELD', CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '1 minute'
        )
      `,
      leaseId,
      fixture.projectId,
      taskId,
      claimId,
      runnerId,
      runnerSessionId,
      RESTORE_GENERATION,
    );
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "leased", leaseId };
  });
}

export async function acceptOperation(
  client: PrismaClient,
  fixture: Fixture,
  input: OperationInput,
  barrier?: Barrier,
): Promise<OperationAttempt> {
  await barrier?.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const commandId = nextId("command");
    const inserted = await query<{ command_id: string }>(
      transaction,
      `
        INSERT INTO command_outbox (
          command_id, operation_id, project_id, task_id, execution_id,
          runner_session_id, restore_generation, command_kind, schema_version,
          payload_digest, safe_parameters, sequence, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, 'OTHER', 1, $8, $9::jsonb, 0, 'PENDING'
        )
        -- Operation and execution sequence are both unique identities. A
        -- concurrent retry may conflict with either one, so let PostgreSQL
        -- suppress both and reconcile from the stored operation row below.
        ON CONFLICT DO NOTHING
        RETURNING command_id
      `,
      commandId,
      input.operationId,
      fixture.projectId,
      fixture.taskIds[0],
      input.executionId,
      fixture.runnerSessionIds[0],
      RESTORE_GENERATION,
      input.payloadDigest,
      json({ kind: "synthetic" }),
    );
    if (inserted.length === 1) {
      return { status: "accepted", commandId: inserted[0].command_id };
    }

    const existing = await query<{ command_id: string; payload_digest: string }>(
      transaction,
      `
        SELECT command_id, payload_digest
        FROM command_outbox
        WHERE project_id = $1 AND operation_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      input.operationId,
    );
    if (existing.length !== 1) {
      const [sequenceConflict] = await query<{ command_id: string }>(
        transaction,
        `
          SELECT command_id
          FROM command_outbox
          WHERE project_id = $1 AND execution_id = $2 AND sequence = 0
          FOR UPDATE
        `,
        fixture.projectId,
        input.executionId,
      );
      return sequenceConflict
        ? { status: "rejected", reason: "execution-sequence-conflict" }
        : { status: "rejected", reason: "command-identity-conflict" };
    }
    return existing[0].payload_digest === input.payloadDigest
      ? { status: "replay", commandId: existing[0].command_id }
      : { status: "mismatch", reason: "operation-payload-mismatch" };
  });
}

export async function createExecution(
  client: PrismaClient,
  fixture: Fixture,
  claimId: string,
  runnerId: string,
  runnerSessionId: string,
): Promise<string> {
  const executionId = nextId("execution");
  await execute(
    client,
    `
      INSERT INTO executions (
        execution_id, project_id, task_id, claim_id, contract_version_id,
        runner_id, runner_session_id, restore_generation, attempt_number,
        status, internal_stage, started_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1, 'RUNNING', 'IMPLEMENTING', CURRENT_TIMESTAMP)
    `,
    executionId,
    fixture.projectId,
    fixture.taskIds[0],
    claimId,
    fixture.contractVersionId,
    runnerId,
    runnerSessionId,
    RESTORE_GENERATION,
  );
  return executionId;
}

export async function acceptEvent(
  client: PrismaClient,
  fixture: Fixture,
  input: EventInput,
): Promise<EventAttempt> {
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ display_state: string }>(
      transaction,
      `
        SELECT display_state
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskIds[0],
    );
    if (!task) {
      throw new Error("synthetic event task was not found");
    }

    const existing = await query<{
      event_sequence: bigint;
      event_kind: string;
      operation_id: string;
      payload_digest: string;
    }>(
      transaction,
      `
        SELECT event_sequence, event_kind, operation_id, payload_digest
        FROM execution_events
        WHERE project_id = $1 AND execution_id = $2 AND event_sequence = $3
      `,
      fixture.projectId,
      input.executionId,
      BigInt(input.sequence),
    );
    if (existing.length === 1) {
      if (
        existing[0].event_kind === input.eventKind &&
        existing[0].operation_id === input.operationId &&
        existing[0].payload_digest === input.payloadDigest
      ) {
        return { status: "replay" };
      }
      return { status: "rejected", reason: "stale-event" };
    }

    const [lastEvent] = await query<{ sequence: string | null }>(
      transaction,
      `
        SELECT MAX(event_sequence)::text AS sequence
        FROM execution_events
        WHERE project_id = $1 AND execution_id = $2
      `,
      fixture.projectId,
      input.executionId,
    );
    const expectedSequence = lastEvent.sequence === null ? 0n : BigInt(lastEvent.sequence) + 1n;
    if (BigInt(input.sequence) !== expectedSequence) {
      return { status: "rejected", reason: "out-of-order-event" };
    }
    if (task.display_state === "DONE") {
      return { status: "rejected", reason: "done-task-event" };
    }

    await execute(
      transaction,
      `
        INSERT INTO execution_events (
          execution_event_id, project_id, execution_id, event_sequence,
          event_kind, operation_id, restore_generation, payload_digest,
          safe_summary, occurred_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, CURRENT_TIMESTAMP)
      `,
      nextId("event"),
      fixture.projectId,
      input.executionId,
      BigInt(input.sequence),
      input.eventKind,
      input.operationId,
      RESTORE_GENERATION,
      input.payloadDigest,
      json({ kind: input.eventKind }),
    );

    // Execution Events persist SUCCEEDED; the business-facing Task display state is DONE.
    if (input.eventKind === "SUCCEEDED") {
      await execute(
        transaction,
        `
          UPDATE tasks
          SET display_state = 'DONE', completed_at = CURRENT_TIMESTAMP, version = version + 1
          WHERE project_id = $1 AND task_id = $2 AND display_state <> 'DONE'
        `,
        fixture.projectId,
        fixture.taskIds[0],
      );
      await execute(
        transaction,
        `
          UPDATE executions
          SET status = 'SUCCEEDED', finished_at = CURRENT_TIMESTAMP, version = version + 1
          WHERE project_id = $1 AND execution_id = $2 AND status <> 'SUCCEEDED'
        `,
        fixture.projectId,
        input.executionId,
      );
    }
    return { status: "accepted" };
  });
}

function validateContentIdentity(identity: unknown): ContentIdentity {
  if (typeof identity !== "object" || identity === null) {
    throw new ContentIdentityError("INVALID_CONTENT_IDENTITY");
  }
  const candidate = identity as Record<string, unknown>;
  const fields: ContentIdentityField[] = [
    "snapshotDigest",
    "commitSha",
    "remoteCommitSha",
    "mapVersionId",
    "mapSourceDigest",
  ];
  for (const field of fields) {
    if (typeof candidate[field] !== "string" || candidate[field].length === 0) {
      throw new ContentIdentityError("INVALID_CONTENT_IDENTITY");
    }
  }
  return candidate as unknown as ContentIdentity;
}

export function classifyContentIdentity(incoming: unknown, previous?: unknown): ContentIdentityDecision {
  const current = validateContentIdentity(incoming);
  if (previous === undefined || previous === null) {
    return "new";
  }
  const prior = validateContentIdentity(previous);
  const fields: ContentIdentityField[] = [
    "snapshotDigest",
    "commitSha",
    "remoteCommitSha",
    "mapVersionId",
    "mapSourceDigest",
  ];
  return fields.every((field) => current[field] === prior[field])
    ? "replay"
    : "mismatch";
}

export async function recordContentIdentity(
  client: PrismaClient,
  fixture: Fixture,
  identity: ContentIdentity,
): Promise<{ status: "accepted" | "replay" } | { status: "mismatch"; reason: "remote-content-mismatch" | "stored-content-mismatch" }> {
  validateContentIdentity(identity);
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskIds[1],
    );
    if (!task) {
      throw new Error("synthetic content identity task was not found");
    }

    const [repository] = await query<{ current_commit_sha: string }>(
      transaction,
      `
        SELECT current_commit_sha
        FROM repositories
        WHERE project_id = $1 AND repository_id = $2
        FOR SHARE
      `,
      fixture.projectId,
      fixture.repositoryId,
    );
    if (!repository || repository.current_commit_sha !== identity.remoteCommitSha) {
      return { status: "mismatch", reason: "remote-content-mismatch" };
    }

    const existing = await query<{ safe_summary: unknown }>(
      transaction,
      `
        SELECT safe_summary
        FROM evidence
        WHERE project_id = $1 AND task_id = $2 AND evidence_kind = 'VALIDATION'
        ORDER BY created_at
        LIMIT 1
      `,
      fixture.projectId,
      fixture.taskIds[1],
    );
    if (existing.length === 1) {
      const summary = existing[0].safe_summary;
      const decision = classifyContentIdentity(identity, summary);
      return decision === "replay"
        ? { status: "replay" }
        : { status: "mismatch", reason: "stored-content-mismatch" };
    }

    await execute(
      transaction,
      `
        INSERT INTO map_versions (
          map_version_id, project_id, repository_id, version_number, map_kind,
          base_commit_sha, source_digest, status, created_by_runner_id,
          restore_generation, updated_at
        ) VALUES ($1, $2, $3, 1, 'REPOSITORY_CODE_GRAPH', $4, $5, 'CURRENT', $6, $7, CURRENT_TIMESTAMP)
      `,
      identity.mapVersionId,
      fixture.projectId,
      fixture.repositoryId,
      identity.commitSha,
      identity.mapSourceDigest,
      fixture.runnerIds[0],
      RESTORE_GENERATION,
    );
    await execute(
      transaction,
      `
        INSERT INTO evidence (
          evidence_id, project_id, task_id, evidence_kind, source_kind,
          content_digest, safe_summary, status, restore_generation, created_by_user_id
        ) VALUES ($1, $2, $3, 'VALIDATION', 'RUNNER', $4, $5::jsonb, 'CONFIRMED', $6, $7)
      `,
      nextId("evidence"),
      fixture.projectId,
      fixture.taskIds[1],
      identity.snapshotDigest,
      json(identity),
      RESTORE_GENERATION,
      fixture.ownerUserId,
    );
    return { status: "accepted" };
  });
}

export function isUniqueConstraintError(error: unknown): boolean {
  return uniqueViolation(error);
}

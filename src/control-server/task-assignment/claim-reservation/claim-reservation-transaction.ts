import { Prisma, type PrismaClient } from "@prisma/client";

import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
  type EligibilityInputVersion,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import { requireProjectContext, type ProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  canonicalizeRunnerSelectionBinding,
  createRunnerExecutionBinding,
  type RunnerExecutionIdentity,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import {
  parseCommandId,
  parseOperationId,
  parsePayloadDigest,
  parseProjectId,
  parseSchemaVersion,
  type ProjectId,
  type TaskId,
} from "@/src/shared/contracts.js";

export const CLAIM_RESERVATION_INVALID_INPUT_CODE = "CLAIM_RESERVATION_INVALID_INPUT" as const;
export const CLAIM_RESERVATION_INELIGIBLE_CODE = "CLAIM_RESERVATION_INELIGIBLE" as const;
export const CLAIM_RESERVATION_VERSION_CONFLICT_CODE = "CLAIM_RESERVATION_VERSION_CONFLICT" as const;
export const CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE = "CLAIM_RESERVATION_RESERVATION_CONFLICT" as const;
export const CLAIM_RESERVATION_REPLAY_CONFLICT_CODE = "CLAIM_RESERVATION_REPLAY_CONFLICT" as const;
export const CLAIM_RESERVATION_PERSISTENCE_CODE = "CLAIM_RESERVATION_PERSISTENCE_ERROR" as const;

const MAX_TRANSACTION_ATTEMPTS = 3;
const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

export type ClaimReservationErrorCode =
  | typeof CLAIM_RESERVATION_INVALID_INPUT_CODE
  | typeof CLAIM_RESERVATION_INELIGIBLE_CODE
  | typeof CLAIM_RESERVATION_VERSION_CONFLICT_CODE
  | typeof CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE
  | typeof CLAIM_RESERVATION_REPLAY_CONFLICT_CODE
  | typeof CLAIM_RESERVATION_PERSISTENCE_CODE;

export class ClaimReservationError extends Error {
  constructor(
    readonly code: ClaimReservationErrorCode,
    readonly field?: string,
  ) {
    super(
      code === CLAIM_RESERVATION_INVALID_INPUT_CODE && field !== undefined
        ? `Claim reservation input is invalid: ${field}.`
        : code === CLAIM_RESERVATION_INELIGIBLE_CODE
          ? "Task receipt eligibility was rejected."
          : code === CLAIM_RESERVATION_VERSION_CONFLICT_CODE
            ? "Task receipt observed a stale version."
            : code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE
              ? "The requested change range is already reserved."
              : code === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE
                ? "The operation replay conflicts with the persisted receipt."
                : "Claim reservation persistence failed.",
    );
    this.name = "ClaimReservationError";
  }
}

export type ClaimReservationInput = Readonly<{
  projectContext: unknown;
  actorUserId: unknown;
  runnerSelectionBinding: unknown;
  claimId: unknown;
  leaseId: unknown;
  changeReservationId: unknown;
  executionId: unknown;
  contractVersionId: unknown;
  attemptNumber: unknown;
  reservationKind: unknown;
  range: unknown;
  baseCommitSha: unknown;
  command: ClaimReservationCommandInput;
}>;

export type ClaimReservationCommandInput = Readonly<{
  commandId: unknown;
  operationId: unknown;
  commandKind: unknown;
  schemaVersion: unknown;
  payloadDigest: unknown;
  safeParameters?: unknown;
  sequence: unknown;
}>;

export type ClaimReservationEligibilityReader = (
  transaction: Prisma.TransactionClient,
  context: Readonly<{
    projectId: ProjectId;
    taskId: TaskId;
    actorUserId: string;
  }>,
) => Promise<unknown>;

export type ClaimReservationOptions = Readonly<{
  readEligibility: ClaimReservationEligibilityReader;
  now?: () => Date;
  leaseDurationMs?: number;
}>;

export type ClaimReservationResult = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  claimId: string;
  leaseId: string;
  changeReservationId: string;
  executionId: string;
  taskVersion: number;
  queueVersion: number;
  expiresAt: Date;
  commandId: string;
  operationId: string;
  binding: RunnerExecutionIdentity;
}>;

type PreparedInput = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  actorUserId: string;
  runnerId: string;
  runnerSessionId: string;
  repositoryId: string;
  claimId: string;
  leaseId: string;
  changeReservationId: string;
  executionId: string;
  contractVersionId: string;
  restoreGeneration: bigint;
  expectedTaskVersion: number;
  expectedQueueVersion: number;
  attemptNumber: number;
  reservationKind: "READ" | "WRITE";
  range: Prisma.InputJsonValue;
  baseCommitSha: string;
  command: PreparedCommand;
  runnerSelectionBinding: RunnerSelectionBinding;
}>;

type PreparedCommand = Readonly<{
  commandId: string;
  operationId: string;
  commandKind: "START";
  schemaVersion: number;
  payloadDigest: string;
  safeParameters?: Prisma.InputJsonValue;
  sequence: bigint;
}>;

type ReservationRow = Readonly<{ range: unknown; reservationKind: string }>;

type PersistedReplayRow = Readonly<{
  command_id: string;
  operation_id: string;
  project_id: string;
  task_id: string;
  execution_id: string;
  runner_session_id: string;
  restore_generation: bigint;
  command_kind: string;
  schema_version: number;
  payload_digest: string;
  safe_parameters: unknown;
  expected_task_version: number | null;
  expected_queue_version: number | null;
  result_task_version: number | null;
  result_queue_version: number | null;
  result_lease_expires_at: Date | null;
  sequence: bigint;
  execution_row_id: string | null;
  execution_task_id: string | null;
  execution_claim_id: string | null;
  execution_contract_version_id: string | null;
  execution_runner_id: string | null;
  execution_runner_session_id: string | null;
  execution_restore_generation: bigint | null;
  execution_attempt_number: number | null;
  claim_id: string | null;
  claim_task_id: string | null;
  claim_assignee_user_id: string | null;
  claim_runner_id: string | null;
  claim_restore_generation: bigint | null;
  lease_id: string | null;
  lease_task_id: string | null;
  lease_claim_id: string | null;
  lease_runner_id: string | null;
  lease_runner_session_id: string | null;
  lease_restore_generation: bigint | null;
  reservation_id: string | null;
  reservation_task_id: string | null;
  reservation_claim_id: string | null;
  reservation_repository_id: string | null;
  reservation_kind: string | null;
  reservation_range: unknown;
  reservation_base_commit_sha: string | null;
}>;

type CompletePersistedReplayRow = PersistedReplayRow & Readonly<{
  execution_row_id: string;
  execution_task_id: string;
  execution_claim_id: string;
  execution_contract_version_id: string;
  execution_runner_id: string;
  execution_runner_session_id: string;
  execution_restore_generation: bigint;
  execution_attempt_number: number;
  expected_task_version: number;
  expected_queue_version: number;
  result_task_version: number;
  result_queue_version: number;
  result_lease_expires_at: Date;
  claim_id: string;
  claim_task_id: string;
  claim_assignee_user_id: string;
  claim_runner_id: string;
  claim_restore_generation: bigint;
  lease_id: string;
  lease_task_id: string;
  lease_claim_id: string;
  lease_runner_id: string;
  lease_runner_session_id: string;
  lease_restore_generation: bigint;
  reservation_id: string;
  reservation_task_id: string;
  reservation_claim_id: string;
  reservation_repository_id: string;
  reservation_kind: string;
  reservation_base_commit_sha: string;
}>;

function invalid(field: string): never {
  throw new ClaimReservationError(CLAIM_RESERVATION_INVALID_INPUT_CODE, field);
}

function prismaErrorCode(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  try {
    return Reflect.get(value, "code");
  } catch {
    return undefined;
  }
}

function prismaErrorMetaCode(value: unknown): unknown {
  if (prismaErrorCode(value) !== "P2010") return undefined;
  if (typeof value !== "object" || value === null) return undefined;
  try {
    const meta = Reflect.get(value, "meta");
    if (typeof meta !== "object" || meta === null) return undefined;
    return Reflect.get(meta, "code");
  } catch {
    return undefined;
  }
}

function isTransactionConflict(value: unknown): boolean {
  const code = prismaErrorCode(value);
  if (code === "P2034") return true;
  if (code !== "P2010") return false;
  const databaseCode = prismaErrorMetaCode(value);
  return databaseCode === "40001" || databaseCode === "40P01";
}

function opaque(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return invalid(field);
  }
  return value;
}

function nonNegativeInteger(value: unknown, field: string): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) return invalid(field);
  return value as number;
}

function positiveInteger(value: unknown, field: string): number {
  const parsed = nonNegativeInteger(value, field);
  if (parsed < 1) return invalid(field);
  return parsed;
}

function restoreGeneration(value: unknown): bigint {
  if (typeof value === "bigint" && value >= 0n) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^[0-9]+$/u.test(value)) return BigInt(value);
  return invalid("restoreGeneration");
}

function jsonValue(value: unknown, field: string): Prisma.InputJsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value as Prisma.InputJsonValue;
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => jsonValue(item, field));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, jsonValue(item, field)]),
    ) as Prisma.InputJsonObject;
  }
  return invalid(field);
}

function nonNegativeBigInt(value: unknown, field: string): bigint {
  if (typeof value === "bigint" && value >= 0n) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^[0-9]+$/u.test(value)) return BigInt(value);
  return invalid(field);
}

function prepareCommand(value: unknown): PreparedCommand {
  if (value === undefined) return invalid("command");
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return invalid("command");
  }
  const command = value as Record<string, unknown>;
  const commandKind = command.commandKind;
  if (commandKind !== "START") {
    return invalid("commandKind");
  }
  let commandId: string;
  let operationId: string;
  let payloadDigest: string;
  let schemaVersion: number;
  try {
    commandId = parseCommandId(command.commandId);
    operationId = parseOperationId(command.operationId);
    payloadDigest = parsePayloadDigest(command.payloadDigest);
    schemaVersion = parseSchemaVersion(command.schemaVersion);
  } catch {
    return invalid("command");
  }
  let safeParameters: Prisma.InputJsonValue | undefined;
  if (command.safeParameters !== undefined) {
    if (
      typeof command.safeParameters !== "object" ||
      command.safeParameters === null ||
      (!Array.isArray(command.safeParameters) && !isRecord(command.safeParameters))
    ) {
      return invalid("safeParameters");
    }
    safeParameters = jsonValue(command.safeParameters, "safeParameters");
  }
  return {
    commandId,
    operationId,
    commandKind,
    schemaVersion,
    payloadDigest,
    ...(safeParameters === undefined ? {} : { safeParameters }),
    sequence: nonNegativeBigInt(command.sequence, "sequence"),
  };
}

const INDEPENDENT_IDENTITY_FIELDS = [
  "taskId",
  "runnerId",
  "runnerSessionId",
  "repositoryId",
  "restoreGeneration",
  "expectedTaskVersion",
  "expectedQueueVersion",
] as const;

function hasOwn(value: object, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function prepareInput(input: ClaimReservationInput): PreparedInput {
  let context: ProjectContext;
  try {
    if (!isRecord(input)) return invalid("runnerSelectionBinding");
    if (INDEPENDENT_IDENTITY_FIELDS.some((field) => hasOwn(input, field))) {
      return invalid("runnerSelectionBinding");
    }
    context = requireProjectContext(input.projectContext);
  } catch {
    return invalid("projectContext");
  }

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(context.projectId);
  } catch {
    return invalid("projectContext");
  }

  const runnerSelectionBinding = canonicalizeRunnerSelectionBinding(
    input.runnerSelectionBinding,
  );
  if (runnerSelectionBinding === undefined) {
    return invalid("runnerSelectionBinding");
  }
  if (runnerSelectionBinding.projectId !== projectId) {
    return invalid("runnerSelectionBinding");
  }

  const reservationKind = input.reservationKind === "READ" || input.reservationKind === "WRITE"
    ? input.reservationKind
    : invalid("reservationKind");
  return {
    projectId,
    taskId: runnerSelectionBinding.taskId,
    actorUserId: opaque(input.actorUserId, "actorUserId"),
    runnerId: runnerSelectionBinding.runnerId,
    runnerSessionId: runnerSelectionBinding.runnerSessionId,
    repositoryId: runnerSelectionBinding.repositoryId,
    claimId: opaque(input.claimId, "claimId"),
    leaseId: opaque(input.leaseId, "leaseId"),
    changeReservationId: opaque(input.changeReservationId, "changeReservationId"),
    executionId: opaque(input.executionId, "executionId"),
    contractVersionId: opaque(input.contractVersionId, "contractVersionId"),
    restoreGeneration: restoreGeneration(runnerSelectionBinding.restoreGeneration),
    expectedTaskVersion: runnerSelectionBinding.inputVersion.task,
    expectedQueueVersion: runnerSelectionBinding.inputVersion.queue,
    attemptNumber: positiveInteger(input.attemptNumber, "attemptNumber"),
    reservationKind,
    range: jsonValue(input.range, "range"),
    baseCommitSha: opaque(input.baseCommitSha, "baseCommitSha"),
    command: prepareCommand(input.command),
    runnerSelectionBinding,
  };
}

function normalizedPath(value: string): string | undefined {
  const segments: string[] = [];
  for (const segment of value.replaceAll("\\", "/").split("/")) {
    if (segment.length === 0 || segment === ".") continue;
    if (segment === "..") {
      if (segments.length === 0) return undefined;
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return segments.length === 0 ? undefined : segments.join("/");
}

function pathsFromRange(value: unknown): readonly string[] | undefined {
  if (typeof value === "string") {
    const path = normalizedPath(value);
    return path === undefined ? undefined : [path];
  }
  if (Array.isArray(value)) {
    const paths: string[] = [];
    for (const entry of value) {
      const nestedPaths = pathsFromRange(entry);
      if (nestedPaths === undefined) return undefined;
      paths.push(...nestedPaths);
    }
    return paths.length === 0 ? undefined : paths;
  }
  if (typeof value !== "object" || value === null) return undefined;
  const record = value as Record<string, unknown>;
  for (const key of ["path", "targetId", "identityKey"]) {
    if (key in record) {
      return typeof record[key] === "string" ? pathsFromRange(record[key]) : undefined;
    }
  }
  const paths: string[] = [];
  for (const key of ["paths", "targets", "files", "nodes"]) {
    if (key in record) {
      const nestedPaths = pathsFromRange(record[key]);
      if (nestedPaths === undefined) return undefined;
      paths.push(...nestedPaths);
    }
  }
  return paths.length === 0 ? undefined : paths;
}

function stableJson(value: unknown): string {
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`);
  return `{${entries.join(",")}}`;
}

function sameJsonValue(left: unknown, right: unknown): boolean {
  return stableJson(left) === stableJson(right);
}

function pathsOverlap(left: string, right: string): boolean {
  return left === "*" || right === "*" || left === right ||
    left.startsWith(`${right}/`) || right.startsWith(`${left}/`);
}

function restoreGenerationMatches(value: unknown, expected: bigint): boolean {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    BigInt(value) === expected;
}

/** Fail closed when a range cannot be reduced to canonical physical targets. */
export function reservationRangesOverlap(left: unknown, right: unknown): boolean {
  const leftPaths = pathsFromRange(left);
  const rightPaths = pathsFromRange(right);
  if (leftPaths === undefined || rightPaths === undefined) return true;
  return leftPaths.some((leftPath) => rightPaths.some((rightPath) => pathsOverlap(leftPath, rightPath))) ||
    (leftPaths.length === 0 && rightPaths.length === 0 && stableJson(left) === stableJson(right));
}

async function lockReceiptBoundary(
  transaction: Prisma.TransactionClient,
  input: PreparedInput,
): Promise<void> {
  // The Task row is the receipt serialization boundary. Locking its Project
  // parent as well would block a concurrent assignment or permission update
  // through the foreign-key check, preventing the eligibility recheck from
  // observing a post-start change.
  await transaction.$queryRaw(Prisma.sql`SELECT "task_id" FROM "tasks" WHERE "project_id" = ${input.projectId} AND "task_id" = ${input.taskId} FOR UPDATE`);
  await transaction.$queryRaw(Prisma.sql`SELECT "queue_entry_id" FROM "task_queue_entries" WHERE "project_id" = ${input.projectId} AND "task_id" = ${input.taskId} FOR UPDATE`);
  await transaction.$queryRaw(Prisma.sql`SELECT "repository_id" FROM "repositories" WHERE "project_id" = ${input.projectId} AND "repository_id" = ${input.repositoryId} FOR UPDATE`);
  await transaction.$queryRaw(Prisma.sql`SELECT "runner_id" FROM "runners" WHERE "runner_id" = ${input.runnerId} FOR UPDATE`);
  await transaction.$queryRaw(Prisma.sql`SELECT "runner_session_id" FROM "runner_sessions" WHERE "runner_session_id" = ${input.runnerSessionId} FOR UPDATE`);
}

type ReplayPreflight = "UNKNOWN" | "ABSENT" | "PRESENT";

async function readReplayPreflight(
  client: PrismaClient,
  input: PreparedInput,
): Promise<ReplayPreflight> {
  // A committed replay can bypass the fresh eligibility read. This root
  // preflight is only a hint: each transaction attempt rechecks the complete
  // persisted receipt before it can evaluate eligibility.
  if (typeof client.$queryRaw !== "function") return "UNKNOWN";
  const rows = await client.$queryRaw<Array<{ command_id: string }>>(Prisma.sql`
    SELECT "command_id"
    FROM "command_outbox"
    WHERE "project_id" = ${input.projectId}
      AND "operation_id" = ${input.command.operationId}
    LIMIT 1
  `);
  return Array.isArray(rows) && rows.length > 0 ? "PRESENT" : "ABSENT";
}

async function readPersistedReplay(
  transaction: Prisma.TransactionClient,
  input: PreparedInput,
): Promise<PersistedReplayRow | undefined> {
  const rows = await transaction.$queryRaw<PersistedReplayRow[]>(Prisma.sql`
    SELECT
      co."command_id",
      co."operation_id",
      co."project_id",
      co."task_id",
      co."execution_id",
      co."runner_session_id",
      co."restore_generation",
      co."command_kind",
      co."schema_version",
      co."payload_digest",
      co."safe_parameters",
      co."expected_task_version",
      co."expected_queue_version",
      co."result_task_version",
      co."result_queue_version",
      co."result_lease_expires_at",
      co."sequence",
      e."execution_id" AS "execution_row_id",
      e."task_id" AS "execution_task_id",
      e."claim_id" AS "execution_claim_id",
      e."contract_version_id" AS "execution_contract_version_id",
      e."runner_id" AS "execution_runner_id",
      e."runner_session_id" AS "execution_runner_session_id",
      e."restore_generation" AS "execution_restore_generation",
      e."attempt_number" AS "execution_attempt_number",
      c."claim_id",
      c."task_id" AS "claim_task_id",
      c."assignee_user_id" AS "claim_assignee_user_id",
      c."runner_id" AS "claim_runner_id",
      c."restore_generation" AS "claim_restore_generation",
      l."lease_id",
      l."task_id" AS "lease_task_id",
      l."claim_id" AS "lease_claim_id",
      l."runner_id" AS "lease_runner_id",
      l."runner_session_id" AS "lease_runner_session_id",
      l."restore_generation" AS "lease_restore_generation",
      cr."change_reservation_id" AS "reservation_id",
      cr."task_id" AS "reservation_task_id",
      cr."claim_id" AS "reservation_claim_id",
      cr."repository_id" AS "reservation_repository_id",
      cr."reservation_kind" AS "reservation_kind",
      cr."range" AS "reservation_range",
      cr."base_commit_sha" AS "reservation_base_commit_sha"
    FROM "command_outbox" AS co
    LEFT JOIN "executions" AS e
      ON e."project_id" = co."project_id" AND e."execution_id" = co."execution_id"
    LEFT JOIN "claims" AS c
      ON c."project_id" = e."project_id" AND c."claim_id" = e."claim_id"
    LEFT JOIN "leases" AS l
      ON l."project_id" = e."project_id"
      AND l."claim_id" = e."claim_id"
      AND l."task_id" = e."task_id"
      AND l."runner_session_id" = e."runner_session_id"
      AND l."restore_generation" = e."restore_generation"
    LEFT JOIN "change_reservations" AS cr
      ON cr."project_id" = e."project_id"
      AND cr."claim_id" = e."claim_id"
      AND cr."task_id" = e."task_id"
    WHERE co."project_id" = ${input.projectId} AND co."operation_id" = ${input.command.operationId}
    LIMIT 1
  `);
  return Array.isArray(rows) ? rows[0] : undefined;
}

function assertReplayRowComplete(
  row: PersistedReplayRow,
): asserts row is CompletePersistedReplayRow {
  if (
    row.execution_row_id === null ||
    row.execution_task_id === null ||
    row.execution_claim_id === null ||
    row.execution_contract_version_id === null ||
    row.execution_runner_id === null ||
    row.execution_runner_session_id === null ||
    row.execution_restore_generation === null ||
    row.execution_attempt_number === null ||
    row.expected_task_version === null ||
    row.expected_queue_version === null ||
    row.result_task_version === null ||
    row.result_queue_version === null ||
    row.result_lease_expires_at === null ||
    row.claim_id === null ||
    row.claim_task_id === null ||
    row.claim_assignee_user_id === null ||
    row.claim_runner_id === null ||
    row.claim_restore_generation === null ||
    row.lease_id === null ||
    row.lease_task_id === null ||
    row.lease_claim_id === null ||
    row.lease_runner_id === null ||
    row.lease_runner_session_id === null ||
    row.lease_restore_generation === null ||
    row.reservation_id === null ||
    row.reservation_task_id === null ||
    row.reservation_claim_id === null ||
    row.reservation_repository_id === null ||
    row.reservation_kind === null ||
    row.reservation_base_commit_sha === null
  ) {
    throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
  }
  if (
    !Number.isSafeInteger(row.expected_task_version) ||
    row.expected_task_version < 0 ||
    !Number.isSafeInteger(row.expected_queue_version) ||
    row.expected_queue_version < 0 ||
    !Number.isSafeInteger(row.result_task_version) ||
    row.result_task_version !== row.expected_task_version + 1 ||
    !Number.isSafeInteger(row.result_queue_version) ||
    row.result_queue_version !== row.expected_queue_version + 1 ||
    !(row.result_lease_expires_at instanceof Date) ||
    Number.isNaN(row.result_lease_expires_at.getTime())
  ) {
    throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
  }
}

function replayMatchesInput(row: PersistedReplayRow, input: PreparedInput): boolean {
  return (
    row.project_id === input.projectId &&
    row.operation_id === input.command.operationId &&
    row.command_id === input.command.commandId &&
    row.task_id === input.taskId &&
    row.execution_id === input.executionId &&
    row.runner_session_id === input.runnerSessionId &&
    row.restore_generation === input.restoreGeneration &&
    row.command_kind === input.command.commandKind &&
    row.schema_version === input.command.schemaVersion &&
    row.payload_digest === input.command.payloadDigest &&
    sameJsonValue(row.safe_parameters, input.command.safeParameters ?? null) &&
    row.expected_task_version === input.expectedTaskVersion &&
    row.expected_queue_version === input.expectedQueueVersion &&
    row.sequence === input.command.sequence &&
    row.execution_row_id === input.executionId &&
    row.execution_task_id === input.taskId &&
    row.execution_claim_id === input.claimId &&
    row.execution_contract_version_id === input.contractVersionId &&
    row.execution_runner_id === input.runnerId &&
    row.execution_runner_session_id === input.runnerSessionId &&
    row.execution_restore_generation === input.restoreGeneration &&
    row.execution_attempt_number === input.attemptNumber &&
    row.claim_id === input.claimId &&
    row.claim_task_id === input.taskId &&
    row.claim_assignee_user_id === input.actorUserId &&
    row.claim_runner_id === input.runnerId &&
    row.claim_restore_generation === input.restoreGeneration &&
    row.lease_id === input.leaseId &&
    row.lease_task_id === input.taskId &&
    row.lease_claim_id === input.claimId &&
    row.lease_runner_id === input.runnerId &&
    row.lease_runner_session_id === input.runnerSessionId &&
    row.lease_restore_generation === input.restoreGeneration &&
    row.reservation_id === input.changeReservationId &&
    row.reservation_task_id === input.taskId &&
    row.reservation_claim_id === input.claimId &&
    row.reservation_repository_id === input.repositoryId &&
    row.reservation_kind === input.reservationKind &&
    sameJsonValue(row.reservation_range, input.range) &&
    row.reservation_base_commit_sha === input.baseCommitSha
  );
}

function replayResult(
  row: PersistedReplayRow,
  input: PreparedInput,
): ClaimReservationResult {
  assertReplayRowComplete(row);
  if (!replayMatchesInput(row, input)) {
    throw new ClaimReservationError(CLAIM_RESERVATION_REPLAY_CONFLICT_CODE);
  }
  return Object.freeze({
    projectId: input.projectId,
    taskId: input.taskId,
    claimId: row.claim_id,
    leaseId: row.lease_id,
    changeReservationId: row.reservation_id,
    executionId: row.execution_row_id,
    taskVersion: row.result_task_version,
    queueVersion: row.result_queue_version,
    expiresAt: row.result_lease_expires_at,
    commandId: row.command_id,
    operationId: row.operation_id,
    binding: createRunnerExecutionBinding(input.runnerSelectionBinding, row.execution_row_id),
  });
}

async function persistReplaySnapshot(
  transaction: Prisma.TransactionClient,
  input: PreparedInput,
  taskVersion: number,
  queueVersion: number,
  expiresAt: Date,
): Promise<void> {
  // Keep replay metadata separate from the Runner command payload while
  // committing it on the same existing CommandOutbox row and transaction.
  const update = Prisma.sql`
    UPDATE "command_outbox"
    SET
      "expected_task_version" = ${input.expectedTaskVersion},
      "expected_queue_version" = ${input.expectedQueueVersion},
      "result_task_version" = ${taskVersion},
      "result_queue_version" = ${queueVersion},
      "result_lease_expires_at" = ${expiresAt}
    WHERE "project_id" = ${input.projectId}
      AND "command_id" = ${input.command.commandId}
  `;
  if (typeof transaction.$executeRaw === "function") {
    await transaction.$executeRaw(update);
    return;
  }
  await transaction.$queryRaw(Prisma.sql`${update} RETURNING "command_id"`);
}

async function assertNoReservationOverlap(
  transaction: Prisma.TransactionClient,
  input: PreparedInput,
): Promise<void> {
  const rows = await transaction.changeReservation.findMany({
    where: {
      projectId: input.projectId,
      repositoryId: input.repositoryId,
      status: { in: ["HELD", "REVIEW"] },
    },
    select: { range: true, reservationKind: true },
  });
  if (rows.some((row: ReservationRow) =>
    (input.reservationKind === "WRITE" || row.reservationKind !== "READ") &&
    reservationRangesOverlap(input.range, row.range))) {
    throw new ClaimReservationError(CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE);
  }
}

function sameInputVersion(
  left: EligibilityInputVersion,
  right: EligibilityInputVersion,
): boolean {
  return (
    left.membership === right.membership &&
    left.permission === right.permission &&
    left.task === right.task &&
    left.taskGroup === right.taskGroup &&
    left.dependencies === right.dependencies &&
    left.conflictDecision === right.conflictDecision &&
    left.map === right.map &&
    left.queue === right.queue &&
    left.runner === right.runner &&
    left.runnerSession === right.runnerSession &&
    left.restoreGeneration === right.restoreGeneration &&
    left.binding === right.binding &&
    left.adapter === right.adapter &&
    left.executionLimits === right.executionLimits &&
    left.executionSlots === right.executionSlots
  );
}

function assertEligibility(value: unknown, input: PreparedInput): void {
  if (!isEligibilityInput(value)) {
    throw new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
  }
  try {
    const result = evaluateTaskReceiptEligibility(value);
    const binding = input.runnerSelectionBinding;
    if (!result.eligible ||
        result.userId !== input.actorUserId ||
        result.runnerId !== binding.runnerId ||
        !sameInputVersion(result.inputVersion, binding.inputVersion) ||
        binding.inputVersion.restoreGeneration !== binding.restoreGeneration ||
        value.projectId !== binding.projectId ||
        value.repositoryId !== binding.repositoryId ||
        value.task.taskId !== binding.taskId ||
        value.runner.runnerId !== binding.runnerId ||
        value.runner.session.runnerId !== binding.runnerId ||
        value.runner.session.sessionId !== binding.runnerSessionId ||
        value.runner.binding.projectId !== binding.projectId ||
        value.runner.binding.repositoryId !== binding.repositoryId ||
        value.runner.binding.runnerId !== binding.runnerId ||
        value.runner.adapter.projectId !== binding.projectId ||
        value.runner.adapter.repositoryId !== binding.repositoryId ||
        value.runner.adapter.runnerId !== binding.runnerId ||
        !restoreGenerationMatches(value.runner.session.restoreGeneration, input.restoreGeneration)) {
      throw new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
    }
  } catch (error: unknown) {
    if (error instanceof ClaimReservationError) throw error;
    throw new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEligibilityInput(value: unknown): value is EligibilityInput {
  if (!isRecord(value) || !isRecord(value.inputVersion) ||
      !isRecord(value.task) || !isRecord(value.runner) ||
      !isRecord(value.runner.session) || !isRecord(value.runner.binding) ||
      !isRecord(value.runner.adapter)) {
    return false;
  }
  return typeof value.projectId === "string" &&
    typeof value.actorUserId === "string" &&
    typeof value.task.projectId === "string" &&
    typeof value.task.taskId === "string" &&
    typeof value.runner.session.runnerId === "string" &&
    typeof value.runner.session.sessionId === "string" &&
    typeof value.runner.binding.repositoryId === "string" &&
    typeof value.runner.adapter.repositoryId === "string";
}

export async function claimTaskInTransaction(
  client: PrismaClient,
  input: ClaimReservationInput,
  options: ClaimReservationOptions,
): Promise<ClaimReservationResult> {
  if (typeof options.readEligibility !== "function") invalid("readEligibility");
  const prepared = prepareInput(input);
  const now = options.now ?? (() => new Date());
  const leaseDurationMs = options.leaseDurationMs ?? 60_000;
  if (typeof now !== "function" ||
      !Number.isSafeInteger(leaseDurationMs) ||
      leaseDurationMs <= 0) invalid("leaseDurationMs");
  const claimedAt = now();
  if (!(claimedAt instanceof Date) || Number.isNaN(claimedAt.getTime())) invalid("now");
  const expiresAt = new Date(claimedAt.getTime() + leaseDurationMs);
  const resultTaskVersion = prepared.expectedTaskVersion + 1;
  const resultQueueVersion = prepared.expectedQueueVersion + 1;
  let replayPreflight: ReplayPreflight;
  try {
    replayPreflight = await readReplayPreflight(client, prepared);
  } catch {
    throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
  }

  const runTransaction = async (): Promise<ClaimReservationResult> => {
    return client.$transaction(async (transaction) => {
      // A known root preflight may have observed ABSENT before a concurrent
      // receipt committed. Recheck the durable receipt inside every
      // Serializable attempt before any Eligibility rejection can escape.
      // Keep the boundary read below as well: if the receipt commits after
      // this snapshot, the serialization retry gets a fresh replay check.
      if (replayPreflight !== "UNKNOWN") {
        const initialPersistedReplay = await readPersistedReplay(transaction, prepared);
        if (initialPersistedReplay !== undefined) {
          return replayResult(initialPersistedReplay, prepared);
        }
      }
      if (replayPreflight === "ABSENT") {
        const eligibility = await options.readEligibility(transaction, {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          actorUserId: prepared.actorUserId,
        });
        try {
          assertEligibility(eligibility, prepared);
        } catch (error: unknown) {
          if (!(error instanceof ClaimReservationError) || error.code !== CLAIM_RESERVATION_INELIGIBLE_CODE) {
            throw error;
          }
          const replayAfterEligibility = await readPersistedReplay(transaction, prepared);
          if (replayAfterEligibility !== undefined) {
            return replayResult(replayAfterEligibility, prepared);
          }
          throw error;
        }
      }
      await lockReceiptBoundary(transaction, prepared);
      const persistedReplay = await readPersistedReplay(transaction, prepared);
      if (persistedReplay !== undefined) {
        return replayResult(persistedReplay, prepared);
      }
      if (replayPreflight === "PRESENT") {
        throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
      }
      if (replayPreflight === "UNKNOWN") {
        const eligibility = await options.readEligibility(transaction, {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          actorUserId: prepared.actorUserId,
        });
        assertEligibility(eligibility, prepared);
      }
      await assertNoReservationOverlap(transaction, prepared);

      const taskUpdate = await transaction.task.updateMany({
        where: {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          displayState: "READY",
          version: prepared.expectedTaskVersion,
        },
        data: { displayState: "IN_PROGRESS", version: { increment: 1 } },
      });
      if (taskUpdate.count !== 1) {
        throw new ClaimReservationError(CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
      }

      const queueUpdate = await transaction.taskQueueEntry.updateMany({
        where: {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          status: "QUEUED",
          version: prepared.expectedQueueVersion,
        },
        data: { status: "DEQUEUED", dequeuedAt: claimedAt, version: { increment: 1 } },
      });
      if (queueUpdate.count !== 1) {
        throw new ClaimReservationError(CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
      }

      await transaction.claim.create({
        data: {
          claimId: prepared.claimId,
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          assigneeUserId: prepared.actorUserId,
          runnerId: prepared.runnerId,
          status: "ACTIVE",
          restoreGeneration: prepared.restoreGeneration,
          version: 0,
          claimedAt,
          releasedAt: null,
        },
      });
      await transaction.lease.create({
        data: {
          leaseId: prepared.leaseId,
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          claimId: prepared.claimId,
          runnerId: prepared.runnerId,
          runnerSessionId: prepared.runnerSessionId,
          restoreGeneration: prepared.restoreGeneration,
          status: "HELD",
          acquiredAt: claimedAt,
          renewedAt: claimedAt,
          expiresAt,
          releasedAt: null,
          version: 0,
        },
      });
      await transaction.changeReservation.create({
        data: {
          changeReservationId: prepared.changeReservationId,
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          claimId: prepared.claimId,
          repositoryId: prepared.repositoryId,
          reservationKind: prepared.reservationKind,
          range: prepared.range,
          baseCommitSha: prepared.baseCommitSha,
          status: "HELD",
          version: 0,
          reservedAt: claimedAt,
          releasedAt: null,
        },
      });
      await transaction.execution.create({
        data: {
          executionId: prepared.executionId,
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          claimId: prepared.claimId,
          contractVersionId: prepared.contractVersionId,
          runnerId: prepared.runnerId,
          runnerSessionId: prepared.runnerSessionId,
          restoreGeneration: prepared.restoreGeneration,
          attemptNumber: prepared.attemptNumber,
          status: "STARTING",
          internalStage: null,
          version: 0,
          startedAt: claimedAt,
          finishedAt: null,
        },
      });
      const binding = createRunnerExecutionBinding(
        prepared.runnerSelectionBinding,
        prepared.executionId,
      );

      await transaction.commandOutbox.create({
        data: {
          commandId: prepared.command.commandId,
          operationId: prepared.command.operationId,
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          executionId: prepared.executionId,
          runnerSessionId: prepared.runnerSessionId,
          restoreGeneration: prepared.restoreGeneration,
          commandKind: prepared.command.commandKind,
          schemaVersion: prepared.command.schemaVersion,
          payloadDigest: prepared.command.payloadDigest,
          ...(prepared.command.safeParameters === undefined
            ? {}
            : { safeParameters: prepared.command.safeParameters }),
          sequence: prepared.command.sequence,
          status: "PENDING",
          createdAt: claimedAt,
          sentAt: null,
          acknowledgedAt: null,
          version: 0,
        },
      });
      await persistReplaySnapshot(
        transaction,
        prepared,
        resultTaskVersion,
        resultQueueVersion,
        expiresAt,
      );

      return Object.freeze({
        projectId: prepared.projectId,
        taskId: prepared.taskId,
        claimId: prepared.claimId,
        leaseId: prepared.leaseId,
        changeReservationId: prepared.changeReservationId,
        executionId: prepared.executionId,
        taskVersion: resultTaskVersion,
        queueVersion: resultQueueVersion,
        expiresAt,
        commandId: prepared.command.commandId,
        operationId: prepared.command.operationId,
        binding,
      });
    }, SERIALIZABLE_TRANSACTION_OPTIONS);
  };

  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await runTransaction();
    } catch (error: unknown) {
      if (isTransactionConflict(error) && attempt < MAX_TRANSACTION_ATTEMPTS) {
        continue;
      }
      if (isTransactionConflict(error)) {
        throw new ClaimReservationError(CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
      }
      if (error instanceof ClaimReservationError) throw error;
      if (prismaErrorCode(error) === "P2002") {
        throw new ClaimReservationError(CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE);
      }
      throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
    }
  }

  throw new ClaimReservationError(CLAIM_RESERVATION_PERSISTENCE_CODE);
}

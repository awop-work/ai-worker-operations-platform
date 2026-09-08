import assert from "node:assert/strict";
import { test } from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  createProviderPermissionPolicySnapshot,
  evaluateProviderPermissionPolicy,
  PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON,
  PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON,
  revalidateProviderPermissionPolicy,
  type ProviderPermissionEvaluationRequest,
} from "@/src/control-server/provider-permission.js";
import {
  ExecutionPolicySnapshotRepository,
} from "@/src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.js";
import {
  PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE,
  ProviderPermissionRepository,
} from "@/src/control-server/persistence/provider-permission-repository.js";
import {
  AuditEventContractError,
  AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
  validateProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  createRunnerProviderPermissionGate,
} from "@/src/local-runner/provider-permission.js";
import { TaskExecutionBoundary } from "@/src/local-runner/task-execution.js";

const PROJECT_ID = "project-awop-09-06-c1";
const OWNER_ID = "owner-awop-09-06-c1";
const PROVIDER_ID = "provider-codex";
const ADAPTER_ID = "adapter-codex-cli";
const ACCOUNT_ID = "account-local-runner";
const FIXED_TIME = "2026-09-07T00:00:00.000Z";

class RecordingAuditPort implements ProviderPermissionAuditAppendPort {
  readonly events: ProviderPermissionAuditAppendInput[] = [];

  async appendProviderPermission(
    _transaction: never,
    input: ProviderPermissionAuditAppendInput,
  ) {
    validateProviderPermissionAuditAppendInput(input);
    this.events.push(input);
    return {} as never;
  }
}

function permissionRequest(
  overrides: Partial<ProviderPermissionEvaluationRequest> = {},
): ProviderPermissionEvaluationRequest {
  const projectPermission = {
    projectProviderPermissionId: "project-permission-c1",
    projectId: PROJECT_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    status: "ALLOWED",
    authorizedByUserId: "project-admin",
    authorizedAt: new Date(FIXED_TIME),
    version: 3,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
  };
  const runnerOwnerPermission = {
    runnerProviderAccountPermissionId: "owner-permission-c1",
    projectId: PROJECT_ID,
    ownerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
    status: "ALLOWED",
    authorizedAt: new Date(FIXED_TIME),
    version: 5,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
  };
  return {
    projectId: PROJECT_ID,
    runnerOwnerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
    projectPermission,
    runnerOwnerPermission,
    ...overrides,
  };
}

function revokeProjectPermission(
  request: ProviderPermissionEvaluationRequest,
): ProviderPermissionEvaluationRequest {
  return {
    ...request,
    projectPermission: {
      ...(request.projectPermission as Record<string, unknown>),
      status: "REVOKED",
      version: 4,
      updatedAt: new Date("2026-09-07T00:01:00.000Z"),
    },
  };
}

function changeProjectPermissionVersion(
  request: ProviderPermissionEvaluationRequest,
): ProviderPermissionEvaluationRequest {
  return {
    ...request,
    projectPermission: {
      ...(request.projectPermission as Record<string, unknown>),
      version: 4,
      updatedAt: new Date("2026-09-07T00:01:00.000Z"),
    },
  };
}

test("C1 policy evaluation fixes both permission versions without token material", () => {
  const decision = evaluateProviderPermissionPolicy(permissionRequest());
  assert.equal(decision.outcome, "CONTINUE");
  if (decision.outcome !== "CONTINUE") return;

  assert.deepEqual(decision.snapshot.policyVersion, {
    projectPermissionVersion: 3,
    runnerOwnerPermissionVersion: 5,
  });
  assert.equal(decision.snapshot.policyVersionKey, "project:3;owner:5");
  assert.equal("token" in decision.snapshot, false);
  assert.equal(Object.isFrozen(decision.snapshot), true);
  assert.equal(Object.isFrozen(decision.snapshot.policyVersion), true);
});

test("mid-execution project revocation is STOP_WAITING and retains Claim/Reservation", () => {
  const request = permissionRequest();
  const snapshot = createProviderPermissionPolicySnapshot(request);
  const decision = revalidateProviderPermissionPolicy({
    snapshot,
    projectPermission: (revokeProjectPermission(request).projectPermission),
    runnerOwnerPermission: request.runnerOwnerPermission,
  });

  assert.equal(decision.outcome, "STOP_WAITING");
  assert.equal(
    decision.reason,
    PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON,
  );
  if (decision.outcome !== "STOP_WAITING") return;
  assert.deepEqual(decision.effects, {
    stopAiCli: true,
    stopProviderSend: true,
    invalidateExecution: true,
    releaseLease: true,
    retainClaim: true,
    retainReservation: true,
    autoResume: false,
  });
});

test("mid-execution version drift is STOP_WAITING rather than an implicit CONTINUE", () => {
  const request = permissionRequest();
  const snapshot = createProviderPermissionPolicySnapshot(request);
  const changed = changeProjectPermissionVersion(request);
  const decision = revalidateProviderPermissionPolicy({
    snapshot,
    projectPermission: changed.projectPermission,
    runnerOwnerPermission: changed.runnerOwnerPermission,
  });

  assert.equal(decision.outcome, "STOP_WAITING");
  assert.equal(decision.reason, PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON);
});

test("Local Runner fixes a policy snapshot at AI CLI pre-start and rejects identity or token fields", () => {
  const request = permissionRequest();
  const snapshot = createProviderPermissionPolicySnapshot(request);
  const gate = createRunnerProviderPermissionGate();
  const gateInput = {
    snapshot,
    projectId: PROJECT_ID,
    runnerOwnerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
  };

  const allowed = gate.checkPolicySnapshot(gateInput);
  assert.equal(allowed.outcome, "ALLOWED");
  assert.doesNotThrow(() => gate.assertPolicySnapshotAllowed(gateInput));

  const extraField = gate.checkPolicySnapshot({
    ...gateInput,
    token: "fixture-token-must-not-cross-boundary",
  });
  assert.equal(extraField.outcome, "DENIED");

  const boundary = new TaskExecutionBoundary({
    providerPermissionGate: gate,
  });
  return boundary
    .execute({
      taskId: "task-policy-snapshot-prestart",
      kind: "AI_CLI",
      command: "codex",
      args: [],
      executionScope: {
        projectId: PROJECT_ID,
        repositoryId: "repository-c1",
        taskId: "task-policy-snapshot-prestart",
        providerPermissionSnapshot: snapshot,
        runnerOwnerUserId: OWNER_ID,
        providerId: PROVIDER_ID,
        adapterId: ADAPTER_ID,
        accountId: ACCOUNT_ID,
      },
      worktree: {},
    })
    .then((result) => {
      assert.notEqual(result.reason, "execution-authorization-denied");
      assert.equal(result.started, false);
    });
});

test("provider revocation stop is an explicit fail-closed Runner operation", async () => {
  const boundary = new TaskExecutionBoundary();
  const result = await boundary.stopTaskForProviderPermissionRevocation(
    "task-not-running-c1",
  );
  assert.equal(result.status, "DISABLED");
  assert.equal(result.started, false);
  assert.equal(result.reason, "task-not-running");
});

type PermissionRow = Record<string, unknown>;

function cloneRow(row: PermissionRow): PermissionRow {
  return {
    ...row,
    ...(row.authorizedAt instanceof Date
      ? { authorizedAt: new Date(row.authorizedAt) }
      : {}),
    ...(row.createdAt instanceof Date
      ? { createdAt: new Date(row.createdAt) }
      : {}),
    ...(row.updatedAt instanceof Date
      ? { updatedAt: new Date(row.updatedAt) }
      : {}),
  };
}

function rowKey(...values: string[]): string {
  return values.join("\u0000");
}

class MemoryPermissionClient {
  readonly projectRows = new Map<string, PermissionRow>();
  readonly ownerRows = new Map<string, PermissionRow>();

  readonly client = {
    $transaction: async <T>(
      callback: (transaction: unknown) => Promise<T>,
    ): Promise<T> =>
      callback({
        projectProviderPermission: this.projectDelegate,
        runnerProviderAccountPermission: this.ownerDelegate,
      }),
  } as unknown as PrismaClient;

  private readonly projectDelegate = {
    findUnique: async (input: unknown): Promise<unknown> => {
      const key = (input as { where: { projectId_providerId_adapterId: PermissionRow } })
        .where.projectId_providerId_adapterId;
      const row = this.projectRows.get(
        rowKey(String(key.projectId), String(key.providerId), String(key.adapterId)),
      );
      return row === undefined ? null : cloneRow(row);
    },
    create: async (input: unknown): Promise<unknown> => {
      const row = cloneRow((input as { data: PermissionRow }).data);
      const key = rowKey(
        String(row.projectId),
        String(row.providerId),
        String(row.adapterId),
      );
      this.projectRows.set(key, row);
      return cloneRow(row);
    },
    updateMany: async (input: unknown): Promise<unknown> => {
      const args = input as { where: PermissionRow; data: PermissionRow };
      const key = rowKey(
        String(args.where.projectId),
        String(args.where.providerId),
        String(args.where.adapterId),
      );
      const row = this.projectRows.get(key);
      if (
        row === undefined ||
        row.status !== args.where.status ||
        row.version !== args.where.version
      ) {
        return { count: 0 };
      }
      row.status = args.data.status;
      row.version = (row.version as number) + 1;
      row.updatedAt = args.data.updatedAt;
      return { count: 1 };
    },
  };

  private readonly ownerDelegate = {
    findUnique: async (input: unknown): Promise<unknown> => {
      const key = (input as {
        where: { projectId_ownerUserId_providerId_accountId: PermissionRow };
      }).where.projectId_ownerUserId_providerId_accountId;
      const row = this.ownerRows.get(
        rowKey(
          String(key.projectId),
          String(key.ownerUserId),
          String(key.providerId),
          String(key.accountId),
        ),
      );
      return row === undefined ? null : cloneRow(row);
    },
    create: async (input: unknown): Promise<unknown> => {
      const row = cloneRow((input as { data: PermissionRow }).data);
      const key = rowKey(
        String(row.projectId),
        String(row.ownerUserId),
        String(row.providerId),
        String(row.accountId),
      );
      this.ownerRows.set(key, row);
      return cloneRow(row);
    },
    updateMany: async (input: unknown): Promise<unknown> => {
      const args = input as { where: PermissionRow; data: PermissionRow };
      const key = rowKey(
        String(args.where.projectId),
        String(args.where.ownerUserId),
        String(args.where.providerId),
        String(args.where.accountId),
      );
      const row = this.ownerRows.get(key);
      if (
        row === undefined ||
        row.status !== args.where.status ||
        row.version !== args.where.version
      ) {
        return { count: 0 };
      }
      row.status = args.data.status;
      row.version = (row.version as number) + 1;
      row.updatedAt = args.data.updatedAt;
      return { count: 1 };
    },
  };
}

test("Project and Runner Owner revocation use expected Version and re-read REVOKED state", async () => {
  const database = new MemoryPermissionClient();
  const audit = new RecordingAuditPort();
  const repository = new ProviderPermissionRepository({
    client: database.client,
    permissionIdFactory: (() => {
      let counter = 0;
      return () => `permission-c1-${++counter}`;
    })(),
    auditAppendPort: audit,
    now: () => new Date(FIXED_TIME),
  });
  const projectContext = createProjectContext(PROJECT_ID);
  const authorization = {
    outcome: "ALLOWED",
    projectContext,
    projectId: PROJECT_ID,
    userId: "project-admin",
    roleKey: "PROJECT_ADMIN",
    operationKey: "PROJECT_SETTINGS_MANAGE",
    permissionVersion: 0,
  };
  await repository.authorizeProject({
    authorization,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
  });
  await repository.authorizeRunnerOwner({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
  });

  const project = await repository.revokeProject({
    authorization,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    expectedVersion: 0,
  });
  const owner = await repository.revokeRunnerOwner({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
    expectedVersion: 0,
  });
  assert.equal(project.status, "REVOKED");
  assert.equal(project.version, 1);
  assert.equal(owner.status, "REVOKED");
  assert.equal(owner.version, 1);
  assert.equal("token" in project, false);
  await assert.rejects(
    repository.revokeProject({
      authorization,
      providerId: PROVIDER_ID,
      adapterId: ADAPTER_ID,
      expectedVersion: 0,
    }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE,
  );
});

class MemorySnapshotClient {
  row: Record<string, unknown> | null = null;

  private readonly delegate = {
    findUnique: async (): Promise<unknown> => this.row,
    create: async (input: unknown): Promise<unknown> => {
      this.row = { ...(input as { data: Record<string, unknown> }).data };
      return this.row;
    },
  };

  readonly client = {
    $transaction: async <T>(
      callback: (transaction: unknown) => Promise<T>,
    ): Promise<T> => callback({ executionPolicySnapshot: this.delegate }),
  };
}

test("Execution policy snapshot persistence is immutable and traceable", async () => {
  const memory = new MemorySnapshotClient();
  const audit = new RecordingAuditPort();
  const repository = new ExecutionPolicySnapshotRepository({
    client: memory.client,
    snapshotIdFactory: () => "execution-policy-snapshot-c1",
    auditAppendPort: audit,
    now: () => new Date(FIXED_TIME),
  });
  const projectContext = createProjectContext(PROJECT_ID);
  const snapshot = createProviderPermissionPolicySnapshot(permissionRequest());
  const captured = await repository.capture({
    projectContext,
    executionId: "execution-c1",
    snapshot,
  });
  const read = await repository.read({
    projectContext,
    executionId: "execution-c1",
  });
  assert.equal(read?.executionId, "execution-c1");
  assert.equal(captured.policyVersion, "project:3;owner:5");
  assert.equal(captured.runnerOwnerUserId, OWNER_ID);
  assert.equal("token" in captured, false);
});

test("provider permission Audit accepts only safe policy scalars and rejects credential-like fields", () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const input = {
    auditEventId: "audit-provider-permission-c1",
    projectContext,
    actorKind: "USER",
    actorId: "project-admin",
    subjectKind: "EXECUTION",
    subjectId: "execution-c1",
    executionId: "execution-c1",
    eventKind: "CREDENTIAL_REVOKED",
    outcome: "ACCEPTED",
    payloadDigest: `sha256:${"a".repeat(64)}`,
    safeMetadata: {
      permissionKind: "PROJECT_PROVIDER_ADAPTER",
      providerId: PROVIDER_ID,
      adapterId: ADAPTER_ID,
      policyVersion: "project:3;owner:5",
      projectPermissionVersion: 3,
      runnerOwnerPermissionVersion: 5,
      action: "STOP_WAITING",
      reason: "PROJECT_PROVIDER_PERMISSION_REVOKED",
    },
    restoreGeneration: 0,
    createdAt: new Date(FIXED_TIME),
  } as const;
  const validated = validateProviderPermissionAuditAppendInput(input);
  assert.equal(validated.executionId, "execution-c1");
  assert.equal((validated.safeMetadata as Record<string, unknown>).policyVersion, "project:3;owner:5");
  assert.equal("token" in (validated.safeMetadata ?? {}), false);
  assert.throws(
    () =>
      validateProviderPermissionAuditAppendInput({
        ...input,
        safeMetadata: {
          ...(input.safeMetadata as Record<string, unknown>),
          token: "credential-material",
        },
      }),
    (error: unknown) =>
      error instanceof AuditEventContractError &&
      error.code === AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
  );
});

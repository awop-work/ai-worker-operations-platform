import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import { parseProjectId } from "@/src/awop-protocol/contracts";
import {
  validateProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  evaluateProviderPermission,
  PROVIDER_PERMISSION_ACCOUNT_MISMATCH_REASON,
  PROVIDER_PERMISSION_ADAPTER_MISMATCH_REASON,
  PROVIDER_PERMISSION_ALLOWED_OUTCOME,
  PROVIDER_PERMISSION_DENIED_OUTCOME,
  PROVIDER_PERMISSION_INVALID_RECORD_REASON,
  PROVIDER_PERMISSION_OWNER_MISMATCH_REASON,
  PROVIDER_PERMISSION_OWNER_NOT_ALLOWED_REASON,
  PROVIDER_PERMISSION_PROJECT_MISMATCH_REASON,
  PROVIDER_PERMISSION_PROJECT_NOT_ALLOWED_REASON,
  PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON,
  type ProviderPermissionEvaluationRequest,
  type ProjectProviderPermissionRecord,
  type RunnerProviderAccountPermissionRecord,
} from "@/src/control-server/provider-permission.js";
import {
  ProviderPermissionRepository,
  PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE,
  PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE,
} from "@/src/control-server/persistence/provider-permission-repository.js";
import {
  createRunnerProviderPermissionGate,
  RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME,
  RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON,
  RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_CODE,
} from "@/src/local-runner/provider-permission.js";
import { TaskExecutionBoundary } from "@/src/local-runner/task-execution.js";

const PROJECT_ID = "project-provider-permission";
const OTHER_PROJECT_ID = "project-provider-permission-other";
const OWNER_ID = "runner-owner-provider-permission";
const OTHER_OWNER_ID = "runner-owner-provider-permission-other";
const PROVIDER_ID = "provider-codex";
const OTHER_PROVIDER_ID = "provider-other";
const ADAPTER_ID = "adapter-codex-cli";
const OTHER_ADAPTER_ID = "adapter-other";
const ACCOUNT_ID = "account-runner-owner";
const OTHER_ACCOUNT_ID = "account-other";
const FIXED_TIME = new Date("2026-09-07T00:00:00.000Z");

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

function projectPermission(
  overrides: Partial<ProjectProviderPermissionRecord> = {},
): ProjectProviderPermissionRecord {
  return Object.freeze({
    projectProviderPermissionId: "project-permission-1",
    projectId: parseProjectId(PROJECT_ID),
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    status: "ALLOWED",
    authorizedByUserId: "project-admin",
    authorizedAt: new Date(FIXED_TIME),
    version: 0,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
    ...overrides,
  });
}

function ownerPermission(
  overrides: Partial<RunnerProviderAccountPermissionRecord> = {},
): RunnerProviderAccountPermissionRecord {
  return Object.freeze({
    runnerProviderAccountPermissionId: "owner-permission-1",
    projectId: parseProjectId(PROJECT_ID),
    ownerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
    status: "ALLOWED",
    authorizedAt: new Date(FIXED_TIME),
    version: 0,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
    ...overrides,
  });
}

function evaluationInput(
  overrides: Record<string, unknown> = {},
): ProviderPermissionEvaluationRequest {
  return {
    projectId: PROJECT_ID,
    runnerOwnerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
    projectPermission: projectPermission(),
    runnerOwnerPermission: ownerPermission(),
    ...overrides,
  };
}

test("provider permission evaluation requires both records and matching identities", () => {
  const cases: Array<{
    name: string;
    overrides: Record<string, unknown>;
    outcome: string;
    reason?: string;
  }> = [
    {
      name: "both ALLOWED",
      overrides: {},
      outcome: PROVIDER_PERMISSION_ALLOWED_OUTCOME,
    },
    {
      name: "Project permission is revoked",
      overrides: { projectPermission: projectPermission({ status: "REVOKED" }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_PROJECT_NOT_ALLOWED_REASON,
    },
    {
      name: "Runner Owner permission is revoked",
      overrides: { runnerOwnerPermission: ownerPermission({ status: "REVOKED" }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_OWNER_NOT_ALLOWED_REASON,
    },
    {
      name: "Project permission is missing",
      overrides: { projectPermission: null },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_INVALID_RECORD_REASON,
    },
    {
      name: "Project is different",
      overrides: { projectId: OTHER_PROJECT_ID },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_PROJECT_MISMATCH_REASON,
    },
    {
      name: "Runner Owner is different",
      overrides: { runnerOwnerUserId: OTHER_OWNER_ID },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_OWNER_MISMATCH_REASON,
    },
    {
      name: "Project record has another Provider",
      overrides: { projectPermission: projectPermission({ providerId: OTHER_PROVIDER_ID }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON,
    },
    {
      name: "Project record has another Adapter",
      overrides: { projectPermission: projectPermission({ adapterId: OTHER_ADAPTER_ID }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_ADAPTER_MISMATCH_REASON,
    },
    {
      name: "Owner record has another Account",
      overrides: { runnerOwnerPermission: ownerPermission({ accountId: OTHER_ACCOUNT_ID }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_ACCOUNT_MISMATCH_REASON,
    },
    {
      name: "Owner record has another Provider",
      overrides: { runnerOwnerPermission: ownerPermission({ providerId: OTHER_PROVIDER_ID }) },
      outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
      reason: PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON,
    },
  ];

  for (const current of cases) {
    const decision = evaluateProviderPermission(evaluationInput(current.overrides));
    assert.equal(decision.outcome, current.outcome, current.name);
    if (current.reason !== undefined) {
      assert.equal(
        decision.outcome === PROVIDER_PERMISSION_DENIED_OUTCOME
          ? decision.reason
          : undefined,
        current.reason,
        current.name,
      );
    }
  }
});

test("provider records reject credential-shaped extra fields", () => {
  const decision = evaluateProviderPermission(
    evaluationInput({
      projectPermission: {
        ...projectPermission(),
        token: "fixture-only-extra-field",
      },
    }),
  );
  assert.deepEqual(decision, {
    outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
    reason: PROVIDER_PERMISSION_INVALID_RECORD_REASON,
  });
  assert.equal("token" in decision, false);
});

function runnerGateInput(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    decision: {
      outcome: RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME,
      projectId: PROJECT_ID,
      runnerOwnerUserId: OWNER_ID,
      providerId: PROVIDER_ID,
      adapterId: ADAPTER_ID,
      accountId: ACCOUNT_ID,
    },
    projectId: PROJECT_ID,
    runnerOwnerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
    ...overrides,
  };
}

test("Local Runner gate validates the decision against the exact start identities", () => {
  const gate = createRunnerProviderPermissionGate();
  const allowed = gate.check(runnerGateInput());
  assert.equal(allowed.outcome, RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME);
  assert.doesNotThrow(() => gate.assertAllowed(runnerGateInput()));

  const mismatch = gate.check(
    runnerGateInput({ projectId: OTHER_PROJECT_ID }),
  );
  assert.deepEqual(mismatch, {
    outcome: "DENIED",
    reason: RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON,
  });

  const extraField = gate.check({
    ...runnerGateInput(),
    decision: {
      ...(runnerGateInput().decision as Record<string, unknown>),
      token: "fixture-only-extra-field",
    },
  });
  assert.equal(extraField.outcome, "DENIED");
  assert.equal(extraField.reason, RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON);
  assert.throws(
    () => gate.assertAllowed(runnerGateInput({ accountId: OTHER_ACCOUNT_ID })),
    (error: unknown) =>
      error instanceof Error &&
      error.name === "RunnerProviderPermissionError" &&
      "code" in error &&
      error.code === RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_CODE,
  );
});

test("Task execution refuses an AI CLI before the existing process boundary when the gate denies", async () => {
  const boundary = new TaskExecutionBoundary({
    providerPermissionGate: createRunnerProviderPermissionGate(),
  });
  const result = await boundary.execute({
    taskId: "task-provider-permission",
    kind: "AI_CLI",
    command: "codex",
    args: [],
    executionScope: {
      projectId: PROJECT_ID,
      repositoryId: "repository-provider-permission",
      taskId: "task-provider-permission",
      providerPermission: runnerGateInput().decision,
      runnerOwnerUserId: OWNER_ID,
      providerId: PROVIDER_ID,
      adapterId: ADAPTER_ID,
      accountId: OTHER_ACCOUNT_ID,
    },
    worktree: {},
  });
  assert.equal(result.status, "DISABLED");
  assert.equal(result.started, false);
  assert.equal(result.reason, "execution-authorization-denied");
});

type PermissionMemoryRow = Record<string, unknown>;

function projectRowKey(
  projectId: string,
  providerId: string,
  adapterId: string,
): string {
  return `${projectId}\u0000${providerId}\u0000${adapterId}`;
}

function ownerRowKey(
  projectId: string,
  ownerUserId: string,
  providerId: string,
  accountId: string,
): string {
  return `${projectId}\u0000${ownerUserId}\u0000${providerId}\u0000${accountId}`;
}

function copyRow(row: PermissionMemoryRow): PermissionMemoryRow {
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

class MemoryProviderPermissionClient {
  readonly projectRows = new Map<string, PermissionMemoryRow>();
  readonly ownerRows = new Map<string, PermissionMemoryRow>();

  private readonly projectDelegate = {
    findUnique: async (input: unknown): Promise<unknown> => {
      const args = input as {
        where: {
          projectId_providerId_adapterId: {
            projectId: string;
            providerId: string;
            adapterId: string;
          };
        };
      };
      const key = args.where.projectId_providerId_adapterId;
      const row = this.projectRows.get(
        projectRowKey(key.projectId, key.providerId, key.adapterId),
      );
      return row === undefined ? null : copyRow(row);
    },
    create: async (input: unknown): Promise<unknown> => {
      const args = input as { data: PermissionMemoryRow };
      const row = copyRow(args.data);
      const key = projectRowKey(
        String(row.projectId),
        String(row.providerId),
        String(row.adapterId),
      );
      if (this.projectRows.has(key)) {
        throw Object.assign(new Error("unique"), { code: "P2002" });
      }
      this.projectRows.set(key, row);
      return copyRow(row);
    },
    updateMany: async (input: unknown): Promise<unknown> => {
      const args = input as {
        where: PermissionMemoryRow;
        data: PermissionMemoryRow;
      };
      const key = projectRowKey(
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
      row.authorizedByUserId = args.data.authorizedByUserId;
      row.authorizedAt = args.data.authorizedAt;
      row.updatedAt = args.data.updatedAt;
      row.version = (row.version as number) + 1;
      return { count: 1 };
    },
  };

  private readonly ownerDelegate = {
    findUnique: async (input: unknown): Promise<unknown> => {
      const args = input as {
        where: {
          projectId_ownerUserId_providerId_accountId: {
            projectId: string;
            ownerUserId: string;
            providerId: string;
            accountId: string;
          };
        };
      };
      const key = args.where.projectId_ownerUserId_providerId_accountId;
      const row = this.ownerRows.get(
        ownerRowKey(
          key.projectId,
          key.ownerUserId,
          key.providerId,
          key.accountId,
        ),
      );
      return row === undefined ? null : copyRow(row);
    },
    create: async (input: unknown): Promise<unknown> => {
      const args = input as { data: PermissionMemoryRow };
      const row = copyRow(args.data);
      const key = ownerRowKey(
        String(row.projectId),
        String(row.ownerUserId),
        String(row.providerId),
        String(row.accountId),
      );
      if (this.ownerRows.has(key)) {
        throw Object.assign(new Error("unique"), { code: "P2002" });
      }
      this.ownerRows.set(key, row);
      return copyRow(row);
    },
    updateMany: async (input: unknown): Promise<unknown> => {
      const args = input as {
        where: PermissionMemoryRow;
        data: PermissionMemoryRow;
      };
      const key = ownerRowKey(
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
      row.authorizedAt = args.data.authorizedAt;
      row.updatedAt = args.data.updatedAt;
      row.version = (row.version as number) + 1;
      return { count: 1 };
    },
  };

  readonly client = {
    $transaction: async <T>(
      callback: (transaction: unknown) => Promise<T>,
    ): Promise<T> =>
      callback({
        projectProviderPermission: this.projectDelegate,
        runnerProviderAccountPermission: this.ownerDelegate,
      }),
  } as unknown as PrismaClient;
}

function projectAuthorization(projectContext: unknown): Record<string, unknown> {
  return {
    outcome: "ALLOWED",
    projectContext,
    projectId: PROJECT_ID,
    userId: "project-admin",
    roleKey: "PROJECT_ADMIN",
    operationKey: "PROJECT_SETTINGS_MANAGE",
    permissionVersion: 0,
  };
}

test("repository persists Project and Runner Owner permissions with scoped reads and version guards", async () => {
  const database = new MemoryProviderPermissionClient();
  const audit = new RecordingAuditPort();
  let id = 0;
  const repository = new ProviderPermissionRepository({
    client: database.client,
    permissionIdFactory: () => `permission-${++id}`,
    auditAppendPort: audit,
    now: () => new Date(FIXED_TIME),
  });
  const projectContext = createProjectContext(PROJECT_ID);

  const project = await repository.authorizeProject({
    authorization: projectAuthorization(projectContext),
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
  });
  assert.equal(project.status, "ALLOWED");
  assert.equal(project.version, 0);
  assert.equal("token" in project, false);

  const owner = await repository.authorizeRunnerOwner({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
  });
  assert.equal(owner.status, "ALLOWED");
  assert.equal(owner.version, 0);
  assert.equal("token" in owner, false);

  const pair = await repository.readPair({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
  });
  assert.equal(pair.projectPermission?.projectId, PROJECT_ID);
  assert.equal(pair.runnerOwnerPermission?.ownerUserId, OWNER_ID);

  const updated = await repository.authorizeRunnerOwner({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
    expectedVersion: 0,
  });
  assert.equal(updated.version, 1);

  await assert.rejects(
    repository.authorizeRunnerOwner({
      projectContext,
      ownerUserId: OWNER_ID,
      actorUserId: OWNER_ID,
      providerId: PROVIDER_ID,
      accountId: ACCOUNT_ID,
      expectedVersion: 0,
    }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE,
  );

  await assert.rejects(
    repository.authorizeRunnerOwner({
      projectContext,
      ownerUserId: OWNER_ID,
      actorUserId: OTHER_OWNER_ID,
      providerId: PROVIDER_ID,
      accountId: ACCOUNT_ID,
    }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE,
  );

  const otherContext = createProjectContext(OTHER_PROJECT_ID);
  assert.equal(
    await repository.readProject({
      projectContext: otherContext,
      providerId: PROVIDER_ID,
      adapterId: ADAPTER_ID,
    }),
    null,
  );
});

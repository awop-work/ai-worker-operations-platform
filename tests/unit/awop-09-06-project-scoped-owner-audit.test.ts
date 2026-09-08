import assert from "node:assert/strict";
import { test } from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  createProviderPermissionPolicySnapshot,
  evaluateProviderPermission,
  PROVIDER_PERMISSION_OWNER_PROJECT_MISMATCH_REASON,
  revalidateProviderPermissionPolicy,
  PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON,
  type ProviderPermissionEvaluationRequest,
} from "@/src/control-server/provider-permission.js";
import {
  validateProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  ExecutionPolicySnapshotRepository,
} from "@/src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.js";
import { ProviderPermissionRepository } from "@/src/control-server/persistence/provider-permission-repository.js";

const PROJECT_A = "project-awop-09-06-a";
const PROJECT_B = "project-awop-09-06-b";
const OWNER_ID = "runner-owner-awop-09-06";
const PROVIDER_ID = "provider-codex";
const ADAPTER_ID = "adapter-codex-cli";
const ACCOUNT_ID = "account-local-runner";
const FIXED_TIME = new Date("2026-09-08T00:00:00.000Z");

function projectPermission(projectId: string, version = 0): Record<string, unknown> {
  return {
    projectProviderPermissionId: `project-permission-${projectId}`,
    projectId,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    status: "ALLOWED",
    authorizedByUserId: "project-admin",
    authorizedAt: new Date(FIXED_TIME),
    version,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
  };
}

function ownerPermission(projectId: string, version = 0): Record<string, unknown> {
  return {
    runnerProviderAccountPermissionId: `owner-permission-${projectId}`,
    projectId,
    ownerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
    status: "ALLOWED",
    authorizedAt: new Date(FIXED_TIME),
    version,
    createdAt: new Date(FIXED_TIME),
    updatedAt: new Date(FIXED_TIME),
  };
}

function evaluationInput(projectId = PROJECT_A): ProviderPermissionEvaluationRequest {
  return {
    projectId,
    runnerOwnerUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
    accountId: ACCOUNT_ID,
    projectPermission: projectPermission(projectId),
    runnerOwnerPermission: ownerPermission(projectId),
  };
}

function cloneRow(row: Record<string, unknown>): Record<string, unknown> {
  return {
    ...row,
    ...(row.authorizedAt instanceof Date
      ? { authorizedAt: new Date(row.authorizedAt) }
      : {}),
    ...(row.createdAt instanceof Date ? { createdAt: new Date(row.createdAt) } : {}),
    ...(row.updatedAt instanceof Date ? { updatedAt: new Date(row.updatedAt) } : {}),
  };
}

type PermissionState = {
  projectRows: Map<string, Record<string, unknown>>;
  ownerRows: Map<string, Record<string, unknown>>;
};

function projectKey(projectId: string, providerId: string, adapterId: string): string {
  return `${projectId}\u0000${providerId}\u0000${adapterId}`;
}

function ownerKey(
  projectId: string,
  ownerUserId: string,
  providerId: string,
  accountId: string,
): string {
  return `${projectId}\u0000${ownerUserId}\u0000${providerId}\u0000${accountId}`;
}

function permissionDelegates(state: PermissionState) {
  return {
    projectProviderPermission: {
      findUnique: async (input: unknown): Promise<unknown> => {
        const key = (
          input as {
            where: {
              projectId_providerId_adapterId: {
                projectId: string;
                providerId: string;
                adapterId: string;
              };
            };
          }
        ).where.projectId_providerId_adapterId;
        const row = state.projectRows.get(
          projectKey(key.projectId, key.providerId, key.adapterId),
        );
        return row === undefined ? null : cloneRow(row);
      },
      create: async (input: unknown): Promise<unknown> => {
        const row = cloneRow((input as { data: Record<string, unknown> }).data);
        state.projectRows.set(
          projectKey(
            String(row.projectId),
            String(row.providerId),
            String(row.adapterId),
          ),
          row,
        );
        return cloneRow(row);
      },
      updateMany: async (input: unknown): Promise<unknown> => {
        const args = input as {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        };
        const row = state.projectRows.get(
          projectKey(
            String(args.where.projectId),
            String(args.where.providerId),
            String(args.where.adapterId),
          ),
        );
        if (
          row === undefined ||
          row.status !== args.where.status ||
          row.version !== args.where.version
        ) {
          return { count: 0 };
        }
        Object.assign(row, args.data, {
          version: Number(row.version) + 1,
        });
        return { count: 1 };
      },
    },
    runnerProviderAccountPermission: {
      findUnique: async (input: unknown): Promise<unknown> => {
        const key = (
          input as {
            where: {
              projectId_ownerUserId_providerId_accountId: {
                projectId: string;
                ownerUserId: string;
                providerId: string;
                accountId: string;
              };
            };
          }
        ).where.projectId_ownerUserId_providerId_accountId;
        const row = state.ownerRows.get(
          ownerKey(
            key.projectId,
            key.ownerUserId,
            key.providerId,
            key.accountId,
          ),
        );
        return row === undefined ? null : cloneRow(row);
      },
      create: async (input: unknown): Promise<unknown> => {
        const row = cloneRow((input as { data: Record<string, unknown> }).data);
        state.ownerRows.set(
          ownerKey(
            String(row.projectId),
            String(row.ownerUserId),
            String(row.providerId),
            String(row.accountId),
          ),
          row,
        );
        return cloneRow(row);
      },
      updateMany: async (input: unknown): Promise<unknown> => {
        const args = input as {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        };
        const row = state.ownerRows.get(
          ownerKey(
            String(args.where.projectId),
            String(args.where.ownerUserId),
            String(args.where.providerId),
            String(args.where.accountId),
          ),
        );
        if (
          row === undefined ||
          row.status !== args.where.status ||
          row.version !== args.where.version
        ) {
          return { count: 0 };
        }
        Object.assign(row, args.data, {
          version: Number(row.version) + 1,
        });
        return { count: 1 };
      },
    },
  };
}

class MemoryPermissionClient {
  private state: PermissionState = {
    projectRows: new Map(),
    ownerRows: new Map(),
  };

  readonly client = {
    $transaction: async <T>(callback: (transaction: unknown) => Promise<T>) => {
      const next: PermissionState = {
        projectRows: new Map(
          [...this.state.projectRows].map(([key, row]) => [key, cloneRow(row)]),
        ),
        ownerRows: new Map(
          [...this.state.ownerRows].map(([key, row]) => [key, cloneRow(row)]),
        ),
      };
      const result = await callback(permissionDelegates(next));
      this.state = next;
      return result;
    },
  } as unknown as PrismaClient;

  owner(projectId: string): Record<string, unknown> | undefined {
    return this.state.ownerRows.get(
      ownerKey(projectId, OWNER_ID, PROVIDER_ID, ACCOUNT_ID),
    );
  }
}

class RecordingAuditPort implements ProviderPermissionAuditAppendPort {
  readonly events: ProviderPermissionAuditAppendInput[] = [];
  fail = false;

  async appendProviderPermission(
    _transaction: never,
    input: ProviderPermissionAuditAppendInput,
  ) {
    if (this.fail) throw new Error("audit failure");
    validateProviderPermissionAuditAppendInput(input);
    this.events.push(input);
    return {} as never;
  }
}

test("owner consent and policy revalidation reject cross-project reuse", () => {
  const projectA = evaluationInput(PROJECT_A);
  const allowed = evaluateProviderPermission(projectA);
  assert.equal(allowed.outcome, "ALLOWED");

  const reusedByB = evaluateProviderPermission({
    ...projectA,
    projectId: PROJECT_B,
    projectPermission: projectPermission(PROJECT_B),
  });
  assert.deepEqual(reusedByB, {
    outcome: "DENIED",
    reason: PROVIDER_PERMISSION_OWNER_PROJECT_MISMATCH_REASON,
  });

  const snapshot = createProviderPermissionPolicySnapshot(projectA);
  const policyDecision = revalidateProviderPermissionPolicy({
    snapshot,
    projectPermission: projectPermission(PROJECT_A),
    runnerOwnerPermission: ownerPermission(PROJECT_B),
  });
  assert.equal(policyDecision.outcome, "STOP_WAITING");
  assert.equal(policyDecision.reason, PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON);
});

test("permission mutation and audit append share the caller-owned transaction", async () => {
  const database = new MemoryPermissionClient();
  const audit = new RecordingAuditPort();
  let id = 0;
  const repository = new ProviderPermissionRepository({
    client: database.client,
    permissionIdFactory: () => `permission-${++id}`,
    auditEventIdFactory: () => `audit-${++id}`,
    auditAppendPort: audit,
    now: () => new Date(FIXED_TIME),
  });
  const projectContext = createProjectContext(PROJECT_A);
  const authorization = {
    outcome: "ALLOWED",
    projectContext,
    projectId: PROJECT_A,
    userId: OWNER_ID,
    roleKey: "PROJECT_ADMIN",
    operationKey: "PROJECT_SETTINGS_MANAGE",
    permissionVersion: 0,
  };

  await repository.authorizeProject({
    authorization,
    providerId: PROVIDER_ID,
    adapterId: ADAPTER_ID,
  });
  const owner = await repository.authorizeRunnerOwner({
    projectContext,
    ownerUserId: OWNER_ID,
    actorUserId: OWNER_ID,
    providerId: PROVIDER_ID,
    accountId: ACCOUNT_ID,
  });
  assert.equal(owner.projectId, PROJECT_A);
  assert.equal(audit.events.length, 2);
  assert.equal(
    (audit.events[1].safeMetadata as Record<string, unknown>).permissionKind,
    "RUNNER_OWNER_PROVIDER_ACCOUNT",
  );
  const ownerAuditMetadata = audit.events[1].safeMetadata as Record<
    string,
    unknown
  >;
  assert.equal("token" in ownerAuditMetadata, false);

  const projectBContext = createProjectContext(PROJECT_B);
  assert.equal(
    await repository.readRunnerOwner({
      projectContext: projectBContext,
      ownerUserId: OWNER_ID,
      actorUserId: OWNER_ID,
      providerId: PROVIDER_ID,
      accountId: ACCOUNT_ID,
    }),
    null,
  );

  audit.fail = true;
  await assert.rejects(
    repository.revokeRunnerOwner({
      projectContext,
      ownerUserId: OWNER_ID,
      actorUserId: OWNER_ID,
      providerId: PROVIDER_ID,
      accountId: ACCOUNT_ID,
      expectedVersion: 0,
    }),
  );
  assert.equal(database.owner(PROJECT_A)?.status, "ALLOWED");
  assert.equal(database.owner(PROJECT_A)?.version, 0);
});

class MemorySnapshotClient {
  row: Record<string, unknown> | null = null;

  private readonly delegate = {
    findUnique: async (): Promise<unknown> =>
      this.row === null ? null : { ...this.row },
    create: async (input: unknown): Promise<unknown> => {
      this.row = { ...(input as { data: Record<string, unknown> }).data };
      return { ...this.row };
    },
  };

  readonly transaction = { executionPolicySnapshot: this.delegate };

  readonly client = {
    $transaction: async <T>(
      callback: (transaction: unknown) => Promise<T>,
    ): Promise<T> => callback({ executionPolicySnapshot: this.delegate }),
  };
}

test("snapshot capture and STOP_WAITING audit are project-scoped and token-free", async () => {
  const memory = new MemorySnapshotClient();
  const audit = new RecordingAuditPort();
  let id = 0;
  const repository = new ExecutionPolicySnapshotRepository({
    client: memory.client,
    snapshotIdFactory: () => `snapshot-${++id}`,
    auditEventIdFactory: () => `audit-snapshot-${++id}`,
    auditAppendPort: audit,
    now: () => new Date(FIXED_TIME),
  });
  const projectContext = createProjectContext(PROJECT_A);
  const snapshot = createProviderPermissionPolicySnapshot(evaluationInput(PROJECT_A));
  const captured = await repository.captureInTransaction(
    memory.transaction as never,
    {
      projectContext,
      executionId: "execution-awop-09-06",
      snapshot,
    },
  );
  assert.equal(captured.projectId, PROJECT_A);
  assert.equal(audit.events[0].eventKind, "STATE_CHANGE");
  assert.equal(
    (audit.events[0].safeMetadata as Record<string, unknown>).action,
    "SNAPSHOT_CAPTURE",
  );

  await repository.appendStopWaitingAudit(memory.transaction as never, {
    projectContext,
    executionId: "execution-awop-09-06",
    snapshot,
    reason: "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED",
  });
  const stopEvent = audit.events[1];
  assert.equal(stopEvent.eventKind, "CREDENTIAL_REVOKED");
  assert.equal(
    (stopEvent.safeMetadata as Record<string, unknown>).reason,
    "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED",
  );

  const auditCountBeforeStaleExecution = audit.events.length;
  await assert.rejects(
    repository.appendStopWaitingAudit(memory.transaction as never, {
      projectContext,
      executionId: "execution-awop-09-06-stale",
      snapshot,
      reason: "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED",
    }),
  );
  assert.equal(audit.events.length, auditCountBeforeStaleExecution);

  await assert.rejects(
    repository.captureInTransaction(memory.transaction as never, {
      projectContext: createProjectContext(PROJECT_B),
      executionId: "execution-awop-09-06",
      snapshot,
    }),
  );
});

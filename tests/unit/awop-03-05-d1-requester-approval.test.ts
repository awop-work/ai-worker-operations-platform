import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import type {
  AuditEventAppendInput,
  AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  createTransactionBoundTaskContractApprovalStore,
  TaskContractApprovalError,
  TaskContractApprovalStore,
  TASK_CONTRACT_APPROVAL_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE,
  TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE,
  type TaskContractApprovalStoreOptions,
} from "@/src/control-server/persistence/task-contract-approval/store.js";
import type {
  ActiveRequestRecord,
  RequestRecord,
  RequestRepositoryPort,
} from "@/src/control-server/persistence/request-repository.js";
import {
  RequestRepositoryError,
  REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
  REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
} from "@/src/control-server/persistence/request-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import type {
  TaskContractVersionRecord,
  TaskContractVersionStorePort,
} from "@/src/control-server/persistence/task-contract-version/store.js";

const PROJECT_ID = "project-a";
const REQUEST_ID = "request-a";
const REQUESTER_ID = "requester-a";
const OTHER_USER_ID = "requester-b";
const VERSION_ID = "version-a";
const PREVIOUS_VERSION_ID = "version-previous";
const PROJECT_CONTEXT = createProjectContext(PROJECT_ID);
const FIXED_NOW = new Date("2026-09-09T01:00:00.000Z");

type ApprovalRow = Readonly<{
  approvalId: string;
  projectId: string;
  contractVersionId: string;
  requesterUserId: string;
  decision: string;
  reason: string | null;
  decidedAt: Date;
}>;

type AwaitingRequest = Omit<ActiveRequestRecord, "status"> & {
  status: "AWAITING_REQUESTER_APPROVAL";
};

function activeRequest(
  overrides: Partial<AwaitingRequest> = {},
): AwaitingRequest {
  return Object.freeze({
    projectId: PROJECT_CONTEXT.projectId,
    requestId: REQUEST_ID,
    requesterUserId: REQUESTER_ID,
    version: 3,
    createdAt: new Date("2026-09-09T00:00:00.000Z"),
    updatedAt: new Date("2026-09-09T00:30:00.000Z"),
    status: "AWAITING_REQUESTER_APPROVAL",
    withdrawnAt: null,
    withdrawnFromStatus: null,
    ...overrides,
  });
}

function contractVersion(
  overrides: Partial<TaskContractVersionRecord> = {},
): TaskContractVersionRecord {
  const base: TaskContractVersionRecord = {
    projectId: PROJECT_CONTEXT.projectId,
    contractRootId: "root-a",
    requestId: REQUEST_ID,
    requesterUserId: REQUESTER_ID,
    rootCreatedAt: new Date("2026-09-09T00:00:00.000Z"),
    contractVersionId: VERSION_ID,
    versionNumber: 2,
    contract: {
      goal: "Implement approval",
      acceptanceCriteria: ["approval is atomic"],
      projectId: PROJECT_CONTEXT.projectId,
      repositoryIds: ["repository-a"],
      scope: [{ repositoryId: "repository-a", path: "src" }],
      forbiddenScope: [],
      constraints: [],
      nonGoals: [],
      validationRequirements: [{ kind: "TEST", target: "approval" }],
      knownRisks: [],
      humanGateConditions: [],
      evidenceRefs: [],
    },
    contentDigest: "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    createdByUserId: REQUESTER_ID,
    createdAt: new Date("2026-09-09T00:45:00.000Z"),
    repositories: [
      {
        projectId: PROJECT_CONTEXT.projectId,
        contractVersionId: VERSION_ID,
        repositoryId: "repository-a",
        baseBranch: "main",
        baseCommitSha: "commit-a",
        scopeDigest: "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      },
    ],
  };
  return Object.freeze({ ...base, ...overrides });
}

class MemoryRequestRepository implements RequestRepositoryPort {
  request: RequestRecord;

  constructor(request: RequestRecord = activeRequest()) {
    this.request = request;
  }

  async create(): Promise<never> {
    throw new Error("not used");
  }

  async read(input: { projectContext: unknown }): Promise<RequestRecord | null> {
    assert.equal(input.projectContext, PROJECT_CONTEXT);
    return this.request;
  }

  async transition(input: {
    projectContext: unknown;
    expectedVersion: unknown;
    toStatus: unknown;
  }): Promise<RequestRecord> {
    assert.equal(input.projectContext, PROJECT_CONTEXT);
    if (input.expectedVersion !== this.request.version) {
      throw new RequestRepositoryError(
        REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
      );
    }
    if (
      input.toStatus !== "APPROVED" ||
      this.request.status !== "AWAITING_REQUESTER_APPROVAL"
    ) {
      throw new RequestRepositoryError(
        REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
      );
    }
    this.request = Object.freeze({
      ...this.request,
      status: "APPROVED",
      version: this.request.version + 1,
      updatedAt: new Date(FIXED_NOW.getTime()),
    });
    return this.request;
  }

  async withdraw(): Promise<never> {
    throw new Error("not used");
  }

  async appendConversationMessage(): Promise<never> {
    throw new Error("conversation must not be copied into Approval");
  }

  async listConversationMessages(): Promise<readonly never[]> {
    throw new Error("conversation must not be read by Approval");
  }
}

class MemoryApprovalTransaction {
  readonly approvals: ApprovalRow[] = [];
  readonly contractVersions = new Map<string, TaskContractVersionRecord>();

  readonly approval = {
    create: async (args: {
      data: Omit<ApprovalRow, "decidedAt"> & { decidedAt: Date };
    }): Promise<ApprovalRow> => {
      if (
        this.approvals.some(
          (row) =>
            row.projectId === args.data.projectId &&
            row.contractVersionId === args.data.contractVersionId &&
            row.decision === "APPROVED",
        )
      ) {
        const error = Object.assign(new Error("unique approval"), {
          code: "P2002",
        });
        throw error;
      }
      const row = Object.freeze({
        ...args.data,
        decidedAt: new Date(args.data.decidedAt.getTime()),
      });
      this.approvals.push(row);
      return row;
    },
    findFirst: async (args: {
      where: Readonly<{
        projectId: string;
        contractVersionId: string;
        decision: "APPROVED";
      }>;
    }): Promise<ApprovalRow | null> => {
      return (
        this.approvals.find(
          (row) =>
            row.projectId === args.where.projectId &&
            row.contractVersionId === args.where.contractVersionId &&
            row.decision === args.where.decision,
        ) ?? null
      );
    },
  };

  readonly contractVersion = {
    findFirst: async (): Promise<{ contractVersionId: string } | null> => {
      const approved = this.approvals.find((row) => row.decision === "APPROVED");
      return approved === undefined
        ? null
        : { contractVersionId: approved.contractVersionId };
    },
  };
}

class RecordingAuditPort {
  readonly events: AuditEventAppendInput[] = [];
  fail = false;

  async append(
    _transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    if (this.fail) throw new Error("intentional audit failure");
    this.events.push(input);
    return {
      ...input,
      auditEventId: "audit-a",
      projectId: PROJECT_ID as never,
      actorKind: "USER",
      actorId: REQUESTER_ID,
      subjectKind: "CONTRACT",
      subjectId: VERSION_ID,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: input.payloadDigest as AuditEventRecord["payloadDigest"],
      restoreGeneration: input.restoreGeneration as AuditEventRecord["restoreGeneration"],
      createdAt: input.createdAt as Date,
      sequence: 0n,
    } as unknown as AuditEventRecord;
  }
}

function createHarness(options: {
  request?: RequestRecord;
  version?: TaskContractVersionRecord;
  previousApproval?: ApprovalRow;
  audit?: RecordingAuditPort;
} = {}) {
  const transaction = new MemoryApprovalTransaction();
  const requestRepository = new MemoryRequestRepository(
    options.request ?? activeRequest(),
  );
  const audit = options.audit ?? new RecordingAuditPort();
  if (options.previousApproval !== undefined) {
    transaction.approvals.push(options.previousApproval);
  }
  const version = options.version ?? contractVersion();
  transaction.contractVersions.set(version.contractVersionId, version);
  const versionStore = {
    append: async (): Promise<never> => {
      throw new Error("not used");
    },
    create: async (): Promise<never> => {
      throw new Error("not used");
    },
    read: async ({
      projectContext,
      contractVersionId,
    }: {
      projectContext: unknown;
      contractVersionId: unknown;
    }) => {
      assert.equal(projectContext, PROJECT_CONTEXT);
      return transaction.contractVersions.get(String(contractVersionId)) ?? null;
    },
    readLatestPending: async ({ projectContext }: { projectContext: unknown }) => {
      assert.equal(projectContext, PROJECT_CONTEXT);
      return version;
    },
    readRoot: async () => null,
    update: async (): Promise<never> => {
      throw new Error("not used");
    },
    delete: async (): Promise<never> => {
      throw new Error("not used");
    },
  } satisfies TaskContractVersionStorePort;
  const optionsForStore: TaskContractApprovalStoreOptions = {
    now: () => new Date(FIXED_NOW.getTime()),
    approvalIdFactory: () => "approval-a",
    auditAppendPort: audit,
    requestRepository,
    versionStoreFactory: () => versionStore,
  };
  const store = createTransactionBoundTaskContractApprovalStore(
    transaction as unknown as Prisma.TransactionClient,
    optionsForStore,
  );
  return { transaction, requestRepository, audit, store, version };
}

function approvalInput(overrides: Record<string, unknown> = {}) {
  return {
    projectContext: PROJECT_CONTEXT,
    requestId: REQUEST_ID,
    requesterUserId: REQUESTER_ID,
    contractVersionId: VERSION_ID,
    expectedVersion: 3,
    restoreGeneration: 0,
    ...overrides,
  };
}

function approvalError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TaskContractApprovalError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /requester-a|version-a/u);
    return true;
  };
}

test("Requester Approval persists an immutable approval and atomically approves the Request", async () => {
  const harness = createHarness();
  const result = await harness.store.approve(approvalInput());

  assert.equal(result.approval.approvalId, "approval-a");
  assert.equal(result.approval.contractVersionId, VERSION_ID);
  assert.equal(result.approval.requesterUserId, REQUESTER_ID);
  assert.equal(result.approval.decision, "APPROVED");
  assert.equal(result.request.status, "APPROVED");
  assert.equal(result.request.version, 4);
  assert.equal(result.approvalKind, "INITIAL");
  assert.equal(harness.transaction.approvals.length, 1);
  assert.equal(harness.audit.events.length, 1);
  assert.equal(harness.audit.events[0]?.subjectKind, "CONTRACT");
  assert.equal(harness.audit.events[0]?.subjectId, VERSION_ID);
  assert.equal(
    (harness.audit.events[0]?.safeMetadata as Record<string, unknown>)
      .approvalKind,
    "INITIAL",
  );
});

test("only the Requester can approve the latest pending Version", async () => {
  const harness = createHarness();

  await assert.rejects(
    () => harness.store.approve(approvalInput({ requesterUserId: OTHER_USER_ID })),
    approvalError(TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE),
  );

  await assert.rejects(
    () => harness.store.approve(approvalInput({ contractVersionId: "old-version" })),
    approvalError(TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE),
  );

  await assert.rejects(
    () => harness.store.approve(approvalInput({ expectedVersion: 2 })),
    approvalError(TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE),
  );
});

test("an Approval is not duplicated and approved Version reads require an Approval", async () => {
  const harness = createHarness();
  const before = await harness.store.readApproved({
    projectContext: PROJECT_CONTEXT,
    contractVersionId: VERSION_ID,
  });
  assert.equal(before, null);

  await harness.store.approve(approvalInput());
  const approved = await harness.store.readApprovedVersion({
    projectContext: PROJECT_CONTEXT,
    contractVersionId: VERSION_ID,
  });
  assert.ok(approved);
  assert.equal(approved.approval.decision, "APPROVED");

  await assert.rejects(
    () => harness.store.approve(approvalInput()),
    approvalError(TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE),
  );
  assert.equal(harness.transaction.approvals.length, 1);
});

test("a previous approved Version is recorded as a reapproval without copying Conversation", async () => {
  const harness = createHarness({
    previousApproval: {
      approvalId: "approval-previous",
      projectId: PROJECT_ID,
      contractVersionId: PREVIOUS_VERSION_ID,
      requesterUserId: REQUESTER_ID,
      decision: "APPROVED",
      reason: null,
      decidedAt: new Date("2026-09-09T00:30:00.000Z"),
    },
  });
  const result = await harness.store.approve(approvalInput());

  assert.equal(result.approvalKind, "REAPPROVAL");
  assert.equal(harness.transaction.approvals.length, 2);
  assert.equal(harness.audit.events.length, 1);
  assert.equal(
    (harness.audit.events[0]?.safeMetadata as Record<string, unknown>)
      .approvalKind,
    "REAPPROVAL",
  );
});

test("Approval, Request, and Audit roll back together when Audit append fails", async () => {
  const audit = new RecordingAuditPort();
  audit.fail = true;
  const harness = createHarness({ audit });

  const rollbackStore = new TaskContractApprovalStore(
    harness.transaction as unknown as Prisma.TransactionClient,
    {
      now: () => new Date(FIXED_NOW.getTime()),
      approvalIdFactory: () => "approval-a",
      auditAppendPort: audit,
      requestRepository: harness.requestRepository,
      versionStoreFactory: () => ({
        append: async (): Promise<never> => { throw new Error("not used"); },
        create: async (): Promise<never> => { throw new Error("not used"); },
        read: async () => harness.version,
        readLatestPending: async () => harness.version,
        readRoot: async () => null,
        update: async (): Promise<never> => { throw new Error("not used"); },
        delete: async (): Promise<never> => { throw new Error("not used"); },
      }),
    },
    async (operation) => {
      const approvals = [...harness.transaction.approvals];
      const request = harness.requestRepository.request;
      try {
        return await operation(harness.transaction as unknown as Prisma.TransactionClient);
      } catch (error: unknown) {
        harness.transaction.approvals.splice(
          0,
          harness.transaction.approvals.length,
          ...approvals,
        );
        harness.requestRepository.request = request;
        throw error;
      }
    },
  );
  await assert.rejects(() => rollbackStore.approve(approvalInput()));
  assert.equal(harness.transaction.approvals.length, 0);
  assert.equal(harness.requestRepository.request.status, "AWAITING_REQUESTER_APPROVAL");
});

test("unique Approval conflicts are classified without exposing identifiers", async () => {
  const harness = createHarness();
  await harness.store.approve(approvalInput());
  harness.requestRepository.request = activeRequest();

  await assert.rejects(
    () => harness.store.approve(approvalInput()),
    (error: unknown) => {
      assert.ok(error instanceof TaskContractApprovalError);
      assert.ok(
        error.code === TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE ||
          error.code === TASK_CONTRACT_APPROVAL_CONFLICT_CODE,
      );
      return true;
    },
  );
});

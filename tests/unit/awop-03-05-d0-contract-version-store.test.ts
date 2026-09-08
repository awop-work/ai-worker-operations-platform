import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  computeTaskContractContentDigest,
  createTaskContractVersionStore,
  createTransactionBoundTaskContractVersionStore,
  TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE,
  TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE,
  TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE,
  TaskContractVersionStore,
  TaskContractVersionStoreError,
  type TaskContractVersionAppendInput,
  type TaskContractVersionRecord,
  type TaskContractVersionStoreOptions,
} from "@/src/control-server/persistence/task-contract-version/store.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const PROJECT_ID = "project-a";
const REQUEST_ID = "request-a";
const REQUESTER_ID = "requester-a";
const REPOSITORY_ID = "repository-a";
const PROJECT_CONTEXT = createProjectContext(PROJECT_ID);
const CREATED_AT = new Date("2026-09-09T00:00:00.000Z");

type RootRow = Readonly<{
  contractRootId: string;
  projectId: string;
  requestId: string;
  requesterUserId: string;
  createdAt: Date;
}>;

type RepositoryRow = Readonly<{
  projectId: string;
  repositoryId: string;
  baseBranch: string;
  currentCommitSha: string | null;
}>;

type AssociationRow = Readonly<{
  projectId: string;
  contractVersionId: string;
  repositoryId: string;
  baseBranch: string;
  baseCommitSha: string | null;
  scopeDigest: string;
}>;

type VersionRow = {
  contractVersionId: string;
  projectId: string;
  contractRootId: string;
  versionNumber: number;
  goal: string;
  acceptanceCriteria: Prisma.JsonValue;
  scope: Prisma.JsonValue;
  forbiddenScope: Prisma.JsonValue;
  constraints: Prisma.JsonValue;
  nonGoals: Prisma.JsonValue;
  validationRequirements: Prisma.JsonValue;
  knownRisks: Prisma.JsonValue;
  humanGateConditions: Prisma.JsonValue;
  evidenceRefs: Prisma.JsonValue;
  contentDigest: string;
  createdByUserId: string | null;
  createdAt: Date;
  root: RootRow;
  repositories: AssociationRow[];
  approvals: Array<{ decision: string }>;
};

function asRecord(value: unknown): Record<string, unknown> {
  assert.equal(typeof value, "object");
  assert.notEqual(value, null);
  return value as Record<string, unknown>;
}

function stringField(value: unknown, field: string): string {
  const record = asRecord(value);
  assert.equal(typeof record[field], "string");
  return record[field] as string;
}

function rowsForWhere(
  where: unknown,
  rows: readonly VersionRow[],
): VersionRow[] {
  const record = asRecord(where);
  const projectId = record.projectId;
  const contractRootId = record.contractRootId;
  return rows.filter(
    (row) =>
      (projectId === undefined || row.projectId === projectId) &&
      (contractRootId === undefined || row.contractRootId === contractRootId),
  );
}

class FakeTransaction {
  readonly roots: RootRow[] = [];
  readonly requests = [{
    projectId: PROJECT_ID,
    requestId: REQUEST_ID,
    requesterUserId: REQUESTER_ID,
  }];
  readonly repositories: RepositoryRow[] = [
    {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      baseBranch: "main",
      currentCommitSha: "commit-a",
    },
  ];
  readonly versions: VersionRow[] = [];
  projectLockCount = 0;

  readonly project = {
    findUnique: async (): Promise<{ projectId: string }> => ({
      projectId: PROJECT_ID,
    }),
  };

  readonly request = {
    findUnique: async (args: unknown): Promise<unknown> => {
      const where = asRecord(asRecord(args).where);
      const composite = asRecord(where.projectId_requestId);
      return this.requests.find(
        (row) =>
          row.projectId === composite.projectId &&
          row.requestId === composite.requestId,
      ) ?? null;
    },
  };

  readonly repository = {
    findMany: async (args: unknown): Promise<readonly RepositoryRow[]> => {
      const where = asRecord(asRecord(args).where);
      const ids = asRecord(where.repositoryId);
      const requestedIds = ids.in;
      assert.ok(Array.isArray(requestedIds));
      return this.repositories.filter(
        (row) =>
          row.projectId === where.projectId &&
          requestedIds.includes(row.repositoryId),
      );
    },
  };

  readonly contractRoot = {
    findUnique: async (args: unknown): Promise<RootRow | null> => {
      const where = asRecord(asRecord(args).where);
      const composite = asRecord(
        where.projectId_contractRootId ?? where.projectId_requestId,
      );
      return this.roots.find((row) =>
        (composite.projectId === row.projectId) &&
        (where.projectId_contractRootId === undefined
          ? composite.requestId === row.requestId
          : composite.contractRootId === row.contractRootId),
      ) ?? null;
    },
    create: async (args: unknown): Promise<RootRow> => {
      const data = asRecord(asRecord(args).data);
      const row: RootRow = {
        contractRootId: stringField(data, "contractRootId"),
        projectId: stringField(data, "projectId"),
        requestId: stringField(data, "requestId"),
        requesterUserId: stringField(data, "requesterUserId"),
        createdAt: data.createdAt as Date,
      };
      this.roots.push(row);
      return row;
    },
  };

  readonly contractVersion = {
    findUnique: async (args: unknown): Promise<VersionRow | null> => {
      const where = asRecord(asRecord(args).where);
      const composite = where.projectId_contractVersionId;
      const id =
        composite === undefined
          ? stringField(where, "contractVersionId")
          : stringField(composite, "contractVersionId");
      const projectId =
        composite === undefined ? undefined : stringField(composite, "projectId");
      return this.versions.find(
        (row) =>
          row.contractVersionId === id &&
          (projectId === undefined || row.projectId === projectId),
      ) ?? null;
    },
    findFirst: async (args: unknown): Promise<VersionRow | null> => {
      const argsRecord = asRecord(args);
      const matching = rowsForWhere(argsRecord.where, this.versions).sort(
        (left, right) => right.versionNumber - left.versionNumber,
      );
      return matching[0] ?? null;
    },
    create: async (args: unknown): Promise<VersionRow> => {
      const data = asRecord(asRecord(args).data);
      const root = this.roots.find(
        (row) =>
          row.projectId === data.projectId &&
          row.contractRootId === data.contractRootId,
      );
      assert.ok(root);
      const row: VersionRow = {
        contractVersionId: stringField(data, "contractVersionId"),
        projectId: stringField(data, "projectId"),
        contractRootId: stringField(data, "contractRootId"),
        versionNumber: data.versionNumber as number,
        goal: stringField(data, "goal"),
        acceptanceCriteria: data.acceptanceCriteria as Prisma.JsonValue,
        scope: data.scope as Prisma.JsonValue,
        forbiddenScope: data.forbiddenScope as Prisma.JsonValue,
        constraints: data.constraints as Prisma.JsonValue,
        nonGoals: data.nonGoals as Prisma.JsonValue,
        validationRequirements: data.validationRequirements as Prisma.JsonValue,
        knownRisks: data.knownRisks as Prisma.JsonValue,
        humanGateConditions: data.humanGateConditions as Prisma.JsonValue,
        evidenceRefs: data.evidenceRefs as Prisma.JsonValue,
        contentDigest: stringField(data, "contentDigest"),
        createdByUserId:
          data.createdByUserId === null
            ? null
            : stringField(data, "createdByUserId"),
        createdAt: data.createdAt as Date,
        root,
        repositories: [],
        approvals: [],
      };
      this.versions.push(row);
      return row;
    },
  };

  readonly contractRepository = {
    createMany: async (args: unknown): Promise<{ count: number }> => {
      const data = asRecord(args).data;
      assert.ok(Array.isArray(data));
      for (const item of data) {
        const row = asRecord(item);
        const version = this.versions.find(
          (candidate) => candidate.contractVersionId === row.contractVersionId,
        );
        assert.ok(version);
        version.repositories.push({
          projectId: stringField(row, "projectId"),
          contractVersionId: stringField(row, "contractVersionId"),
          repositoryId: stringField(row, "repositoryId"),
          baseBranch: stringField(row, "baseBranch"),
          baseCommitSha:
            row.baseCommitSha === null
              ? null
              : stringField(row, "baseCommitSha"),
          scopeDigest: stringField(row, "scopeDigest"),
        });
      }
      return { count: data.length };
    },
  };

  async $queryRaw<T>(_query: unknown): Promise<T> {
    void _query;
    this.projectLockCount += 1;
    return [{ project_id: PROJECT_ID }] as T;
  }

  approve(versionId: string): void {
    const version = this.versions.find(
      (candidate) => candidate.contractVersionId === versionId,
    );
    assert.ok(version);
    version.approvals.push({ decision: "APPROVED" });
  }

  asTransaction(): Prisma.TransactionClient {
    return this as unknown as Prisma.TransactionClient;
  }

  asClient(): PrismaClient {
    return {
      $transaction: async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ): Promise<T> => operation(this.asTransaction()),
    } as unknown as PrismaClient;
  }
}

function validContract(goal = "Persist a versioned contract."): Record<string, unknown> {
  return {
    goal,
    acceptanceCriteria: ["The immutable version can be read."],
    projectId: PROJECT_ID,
    repositoryIds: [REPOSITORY_ID],
    scope: [{ repositoryId: REPOSITORY_ID, path: "src" }],
    forbiddenScope: [{ repositoryId: REPOSITORY_ID, path: "prisma" }],
    constraints: ["Keep each approved version unchanged."],
    nonGoals: ["Changing unrelated files."],
    validationRequirements: [{ kind: "TEST", target: "contract version" }],
    knownRisks: ["A stale version must not be reused."],
    humanGateConditions: ["Requester approval is separate."],
    evidenceRefs: [],
  };
}

function appendInput(
  overrides: Partial<TaskContractVersionAppendInput> = {},
): TaskContractVersionAppendInput {
  return {
    projectContext: PROJECT_CONTEXT,
    contract: validContract(),
    contractRootId: "root-a",
    requestId: REQUEST_ID,
    requesterUserId: REQUESTER_ID,
    contractVersionId: "version-a",
    createdAt: CREATED_AT,
    createdByUserId: REQUESTER_ID,
    ...overrides,
  };
}

function assertVersion(
  record: TaskContractVersionRecord,
  versionNumber: number,
  contract: Record<string, unknown>,
): void {
  assert.equal(record.projectId, PROJECT_ID);
  assert.equal(record.contractRootId, "root-a");
  assert.equal(record.requestId, REQUEST_ID);
  assert.equal(record.requesterUserId, REQUESTER_ID);
  assert.equal(record.versionNumber, versionNumber);
  assert.deepEqual(record.contract, contract);
  assert.equal(record.contentDigest, computeTaskContractContentDigest(contract));
  assert.equal(record.createdAt.getTime(), CREATED_AT.getTime());
  assert.equal(record.repositories.length, 1);
  assert.equal(Object.isFrozen(record), true);
}

function storeFor(
  database: FakeTransaction,
  overrides: TaskContractVersionStoreOptions = {},
): TaskContractVersionStore {
  return createTaskContractVersionStore(database.asClient(), {
    now: () => CREATED_AT,
    ...overrides,
  });
}

test("append creates a separate Root and first immutable Version with a derived digest", async () => {
  const database = new FakeTransaction();
  const store = storeFor(database);
  const contract = validContract();

  const created = await store.append(appendInput({ contract }));

  assertVersion(created, 1, contract);
  assert.equal(database.roots.length, 1);
  assert.equal(database.versions.length, 1);
  assert.equal(database.versions[0]?.versionNumber, 1);
  assert.equal(database.projectLockCount, 1);
  assert.equal(created.contentDigest.startsWith("sha256:"), true);
});

test("new content appends a new Version without changing the previous Version", async () => {
  const database = new FakeTransaction();
  const store = storeFor(database);
  const firstContract = validContract();
  const first = await store.create(appendInput({ contract: firstContract }));
  const secondContract = validContract("Persist the revised contract.");

  const second = await store.append(
    appendInput({
      contract: secondContract,
      contractVersionId: "version-b",
    }),
  );

  assertVersion(first, 1, firstContract);
  assertVersion(second, 2, secondContract);
  assert.equal(database.versions.length, 2);
  assert.equal(database.versions[0]?.goal, "Persist a versioned contract.");
  assert.equal(database.versions[0]?.contentDigest, first.contentDigest);
  assert.deepEqual(
    database.versions.map((version) => version.versionNumber),
    [1, 2],
  );
});

test("latest pending reads the newest Version and does not fall back to an older unapproved Version", async () => {
  const database = new FakeTransaction();
  const store = storeFor(database);
  await store.append(appendInput());
  const second = await store.append(
    appendInput({ contractVersionId: "version-b", contract: validContract("Second content.") }),
  );

  const pending = await store.readLatestPending({
    projectContext: PROJECT_CONTEXT,
    contractRootId: "root-a",
  });
  assert.equal(pending?.contractVersionId, second.contractVersionId);

  database.approve(second.contractVersionId);
  const afterApproval = await store.readLatestPending({
    projectContext: PROJECT_CONTEXT,
    requestId: REQUEST_ID,
  });
  assert.equal(afterApproval, null);
});

test("caller-supplied digest must match content and mutation methods always reject", async () => {
  const database = new FakeTransaction();
  const store = storeFor(database);
  const wrongDigest = `sha256:${"0".repeat(64)}`;

  await assert.rejects(
    () => store.append(appendInput({ contentDigest: wrongDigest })),
    (error: unknown) => {
      assert.ok(error instanceof TaskContractVersionStoreError);
      assert.equal(error.code, TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE);
      assert.equal(error.field, "contentDigest");
      return true;
    },
  );
  assert.equal(database.versions.length, 0);

  for (const operation of [
    () => store.update({ contractVersionId: "version-a" }),
    () => store.delete({ contractVersionId: "version-a" }),
  ]) {
    await assert.rejects(operation, (error: unknown) => {
      assert.ok(error instanceof TaskContractVersionStoreError);
      assert.equal(error.code, TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE);
      return true;
    });
  }
});

test("a persisted digest mismatch is rejected on read without exposing stored content", async () => {
  const database = new FakeTransaction();
  const store = storeFor(database);
  const created = await store.append(appendInput());
  const row = database.versions.find(
    (candidate) => candidate.contractVersionId === created.contractVersionId,
  );
  assert.ok(row);
  row.contentDigest = `sha256:${"f".repeat(64)}`;

  await assert.rejects(
    () =>
      store.read({
        projectContext: PROJECT_CONTEXT,
        contractVersionId: created.contractVersionId,
      }),
    (error: unknown) => {
      assert.ok(error instanceof TaskContractVersionStoreError);
      assert.equal(error.code, TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE);
      assert.equal(error.message.includes(created.contractVersionId), false);
      return true;
    },
  );
});

test("the transaction-bound factory composes without opening a nested transaction", async () => {
  const database = new FakeTransaction();
  const store = createTransactionBoundTaskContractVersionStore(
    database.asTransaction(),
    {
      now: () => CREATED_AT,
    },
  );
  const created = await store.append(appendInput());

  assert.equal(created.versionNumber, 1);
  assert.equal(database.projectLockCount, 1);
});

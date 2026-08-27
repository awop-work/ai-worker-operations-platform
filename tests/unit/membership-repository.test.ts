import assert from "node:assert/strict";
import test from "node:test";
import type { Membership as PrismaMembership, PrismaClient } from "@prisma/client";

import {
  MembershipRepository,
  MembershipRepositoryError,
  MEMBERSHIP_VERSION_CONFLICT_CODE,
  type MembershipAuditAppendInput,
  type MembershipAuditAppendPort,
  type MembershipCreateInput,
  type MembershipRecord,
} from "../../src/control-server/persistence/membership-repository.js";
import {
  AuditContextValidationError,
} from "../../src/control-server/persistence/audit-context.js";
import { GenerationFenceError } from "../../src/control-server/persistence/generation-fence.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

type FakeRow = PrismaMembership;
type FakeWhere = Record<string, unknown>;
type FakeData = Record<string, unknown>;

function rowKey(projectId: string, userId: string): string {
  return `${projectId}\u0000${userId}`;
}

function cloneDate(value: Date | null): Date | null {
  return value === null ? null : new Date(value.getTime());
}

function cloneRow(row: FakeRow): FakeRow {
  return {
    ...row,
    joinedAt: new Date(row.joinedAt.getTime()),
    leftAt: cloneDate(row.leftAt),
    createdAt: new Date(row.createdAt.getTime()),
    updatedAt: new Date(row.updatedAt.getTime()),
  };
}

function dataDate(data: FakeData, field: string): Date {
  const value = data[field];
  assert.ok(value instanceof Date, `${field} must be a Date`);
  return new Date(value.getTime());
}

class FakeMembershipTransaction {
  readonly membership = {
    create: async (args: { data: FakeData }): Promise<FakeRow> => {
      const data = args.data;
      const projectId = data.projectId;
      const userId = data.userId;
      if (typeof projectId !== "string" || typeof userId !== "string") {
        throw new Error("fake membership key is invalid");
      }
      const key = rowKey(projectId, userId);
      if (this.rows.has(key)) {
        throw new Error("duplicate membership");
      }

      const now = dataDate(data, "createdAt");
      const row: FakeRow = {
        projectId,
        userId,
        roleKey: String(data.roleKey),
        status: String(data.status),
        joinedAt: dataDate(data, "joinedAt"),
        leftAt: data.leftAt === null ? null : dataDate(data, "leftAt"),
        changedByUserId:
          data.changedByUserId === undefined
            ? null
            : String(data.changedByUserId),
        version: data.version === undefined ? 0 : Number(data.version),
        createdAt: now,
        updatedAt: dataDate(data, "updatedAt"),
      };
      this.rows.set(key, row);
      return cloneRow(row);
    },
    updateMany: async (args: {
      where?: FakeWhere;
      data: FakeData;
    }): Promise<{ count: number }> => {
      const where = args.where ?? {};
      const projectId = where.projectId;
      const userId = where.userId;
      if (typeof projectId !== "string" || typeof userId !== "string") {
        throw new Error("fake membership key is invalid");
      }
      const row = this.rows.get(rowKey(projectId, userId));
      if (
        row === undefined ||
        (where.status !== undefined && row.status !== where.status) ||
        (where.version !== undefined && row.version !== where.version)
      ) {
        return { count: 0 };
      }

      const data = args.data;
      if (data.roleKey !== undefined) row.roleKey = String(data.roleKey);
      if (data.status !== undefined) row.status = String(data.status);
      if (data.leftAt !== undefined) {
        row.leftAt = data.leftAt === null ? null : dataDate(data, "leftAt");
      }
      if (data.changedByUserId !== undefined) {
        row.changedByUserId =
          data.changedByUserId === null ? null : String(data.changedByUserId);
      }
      if (data.version !== undefined) {
        const version = data.version;
        assert.equal(typeof version, "object");
        assert.ok(version !== null);
        assert.equal((version as { increment?: unknown }).increment, 1);
        row.version += 1;
      }
      if (data.updatedAt !== undefined) {
        row.updatedAt = dataDate(data, "updatedAt");
      }
      return { count: 1 };
    },
    findUnique: async (args: {
      where: { projectId_userId: { projectId: string; userId: string } };
    }): Promise<FakeRow | null> => {
      const key = args.where.projectId_userId;
      const row = this.rows.get(rowKey(key.projectId, key.userId));
      return row === undefined ? null : cloneRow(row);
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: BigInt(this.currentGeneration),
    }),
  };

  constructor(
    private readonly rows: Map<string, FakeRow>,
    private readonly currentGeneration: number,
  ) {}
}

class FakeDatabase {
  readonly rows = new Map<string, FakeRow>();
  readonly transactions: FakeMembershipTransaction[] = [];
  currentGeneration = 0;

  async $transaction<T>(
    callback: (transaction: FakeMembershipTransaction) => Promise<T>,
  ): Promise<T> {
    const snapshot = new Map<string, FakeRow>();
    for (const [key, row] of this.rows) snapshot.set(key, cloneRow(row));

    const transaction = new FakeMembershipTransaction(
      this.rows,
      this.currentGeneration,
    );
    this.transactions.push(transaction);
    try {
      return await callback(transaction);
    } catch (error: unknown) {
      this.rows.clear();
      for (const [key, row] of snapshot) this.rows.set(key, row);
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class RecordingSink implements MembershipAuditAppendPort {
  readonly events: MembershipAuditAppendInput[] = [];
  readonly transactions: unknown[] = [];

  append(
    transaction: Parameters<MembershipAuditAppendPort["append"]>[0],
    input: MembershipAuditAppendInput,
  ): void {
    this.transactions.push(transaction);
    this.events.push(input);
  }
}

class FailingSink implements MembershipAuditAppendPort {
  append(): never {
    throw new Error("audit sink failed");
  }
}

const projectContext = createProjectContext("project-a");
const otherProjectContext = createProjectContext("project-b");

function auditFields(
  context = projectContext,
  overrides: Record<string, unknown> = {},
): Pick<MembershipCreateInput, "projectContext" | "actorKind" | "actorId" | "restoreGeneration" | "payloadDigest" | "safeMetadata" | "createdAt"> {
  return {
    projectContext: context,
    actorKind: "SYSTEM",
    actorId: "control-server",
    restoreGeneration: 0,
    safeMetadata: { source: "unit-test" },
    createdAt: new Date("2026-08-27T00:00:00.000Z"),
    ...overrides,
  };
}

function createInput(
  userId = "user-a",
  roleKey = "MEMBER",
  overrides: Record<string, unknown> = {},
): MembershipCreateInput {
  return {
    ...auditFields(projectContext, overrides),
    userId,
    roleKey,
  };
}

test("membership lifecycle uses the issued Project Context and shared fences", async () => {
  const database = new FakeDatabase();
  const sink = new RecordingSink();
  const repository = new MembershipRepository(database.asPrismaClient(), sink);

  const created = await repository.create(createInput());
  assert.equal(created.projectId, "project-a");
  assert.equal(created.userId, "user-a");
  assert.equal(created.roleKey, "MEMBER");
  assert.equal(created.status, "ACTIVE");
  assert.equal(created.version, 0);

  const roleChanged = await repository.changeRole({
    ...auditFields(projectContext, {
      createdAt: new Date("2026-08-27T00:00:01.000Z"),
    }),
    userId: "user-a",
    roleKey: "PROJECT_ADMIN",
    expectedVersion: 0,
  });
  assert.equal(roleChanged.roleKey, "PROJECT_ADMIN");
  assert.equal(roleChanged.status, "ACTIVE");
  assert.equal(roleChanged.version, 1);

  const left = await repository.leave({
    ...auditFields(projectContext, {
      createdAt: new Date("2026-08-27T00:00:02.000Z"),
    }),
    userId: "user-a",
    expectedVersion: 1,
  });
  assert.equal(left.status, "LEFT");
  assert.equal(left.leftAt?.toISOString(), "2026-08-27T00:00:02.000Z");
  assert.equal(left.version, 2);

  assert.deepEqual(
    sink.events.map(({ action, eventKind, subjectKind, subjectId, outcome }) => ({
      action,
      eventKind,
      subjectKind,
      subjectId,
      outcome,
    })),
    [
      {
        action: "CREATE",
        eventKind: "STATE_CHANGE",
        subjectKind: "MEMBERSHIP",
        subjectId: "user-a",
        outcome: "ACCEPTED",
      },
      {
        action: "ROLE_CHANGE",
        eventKind: "STATE_CHANGE",
        subjectKind: "MEMBERSHIP",
        subjectId: "user-a",
        outcome: "ACCEPTED",
      },
      {
        action: "LEAVE",
        eventKind: "STATE_CHANGE",
        subjectKind: "MEMBERSHIP",
        subjectId: "user-a",
        outcome: "ACCEPTED",
      },
    ],
  );
  assert.equal(sink.events.every((event) => Object.isFrozen(event)), true);
  assert.equal(sink.events.every((event) => Object.isFrozen(event.safeMetadata)), true);
  assert.equal("payload" in sink.events[0]!, false);
  assert.equal(sink.events[0]?.safeMetadata.membershipAction, "CREATE");
  assert.equal(sink.transactions[0], database.transactions[0]);
  assert.equal(sink.transactions[1], database.transactions[1]);
  assert.equal(sink.transactions[2], database.transactions[2]);
});

test("cross-project, stale, revoked, and old-generation mutations fail closed", async () => {
  const database = new FakeDatabase();
  const sink = new RecordingSink();
  const repository = new MembershipRepository(database.asPrismaClient(), sink);

  await repository.create(createInput("user-b", "MEMBER", {
    projectContext: otherProjectContext,
  }));
  const before = database.rows.get(rowKey("project-b", "user-b"));
  assert.ok(before);

  await assert.rejects(
    repository.changeRole({
      ...auditFields(projectContext),
      userId: "user-b",
      roleKey: "VIEWER",
      expectedVersion: 0,
    }),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
      assert.equal(error.message.includes("user-b"), false);
      return true;
    },
  );
  assert.equal(database.rows.get(rowKey("project-b", "user-b"))?.roleKey, "MEMBER");

  await assert.rejects(
    repository.changeRole({
      ...auditFields(otherProjectContext, {
        createdAt: new Date("2026-08-27T00:00:01.000Z"),
      }),
      userId: "user-b",
      roleKey: "VIEWER",
      expectedVersion: 1,
    }),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
      return true;
    },
  );

  const revoked = database.rows.get(rowKey("project-b", "user-b"));
  assert.ok(revoked);
  revoked.status = "REVOKED";
  revoked.leftAt = new Date("2026-08-26T00:00:00.000Z");
  await assert.rejects(
    repository.leave({
      ...auditFields(otherProjectContext),
      userId: "user-b",
      expectedVersion: 0,
    }),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
      return true;
    },
  );

  database.currentGeneration = 1;
  await assert.rejects(
    repository.create(createInput("user-c", "MEMBER", {
      restoreGeneration: 0,
    })),
    (error: unknown) => {
      assert.ok(error instanceof GenerationFenceError);
      return true;
    },
  );

  assert.equal(database.rows.get(rowKey("project-b", "user-b"))?.status, "REVOKED");
  assert.equal(sink.events.length, 1);
  assert.equal(before?.roleKey, "MEMBER");
});

test("unissued project objects and unsafe audit input are rejected without disclosure", async () => {
  const database = new FakeDatabase();
  const repository = new MembershipRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );

  await assert.rejects(
    repository.create(createInput("user-a", "MEMBER", {
      projectContext: { projectId: "project-a" },
    })),
    (error: unknown) => {
      assert.ok(error instanceof AuditContextValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.equal(error.field, "projectContext");
      return true;
    },
  );

  const secret = "token=unit-secret";
  await assert.rejects(
    repository.create(createInput("user-a", "MEMBER", {
      safeMetadata: { payload: secret },
    })),
    (error: unknown) => {
      assert.ok(error instanceof AuditContextValidationError);
      assert.equal(error.code, "UNSAFE_CONTEXT_VALUE");
      assert.equal(error.field, "safeMetadata");
      assert.equal(error.message.includes(secret), false);
      return true;
    },
  );

  await assert.rejects(
    repository.create({
      ...createInput(),
      projectId: "project-b",
    } as never),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.code, "MEMBERSHIP_INPUT_INVALID");
      assert.equal(error.message.includes("project-b"), false);
      return true;
    },
  );

  await assert.rejects(
    repository.create({
      ...createInput(),
      userId: "/local/credential.txt",
    }),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.field, "userId");
      assert.equal(error.message.includes("credential"), false);
      return true;
    },
  );
  assert.equal(database.rows.size, 0);
});

test("audit sink failure rolls back each membership mutation", async () => {
  const database = new FakeDatabase();
  const successRepository = new MembershipRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );
  await successRepository.create(createInput());

  const failingRepository = new MembershipRepository(
    database.asPrismaClient(),
    new FailingSink(),
  );
  await assert.rejects(
    failingRepository.changeRole({
      ...auditFields(projectContext, {
        createdAt: new Date("2026-08-27T00:00:01.000Z"),
      }),
      userId: "user-a",
      roleKey: "PROJECT_ADMIN",
      expectedVersion: 0,
    }),
    /audit sink failed/u,
  );
  assert.equal(database.rows.get(rowKey("project-a", "user-a"))?.roleKey, "MEMBER");
  assert.equal(database.rows.get(rowKey("project-a", "user-a"))?.version, 0);

  await assert.rejects(
    failingRepository.create(createInput("user-b")),
    /audit sink failed/u,
  );
  assert.equal(database.rows.has(rowKey("project-a", "user-b")), false);
});

test("role and version inputs are validated before opening a transaction", async () => {
  const database = new FakeDatabase();
  const repository = new MembershipRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );

  await assert.rejects(
    repository.create(createInput("user-a", "UNKNOWN")),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.field, "roleKey");
      return true;
    },
  );
  await assert.rejects(
    repository.changeRole({
      ...auditFields(),
      userId: "user-a",
      roleKey: "MEMBER",
      expectedVersion: -1,
    }),
    (error: unknown) => {
      assert.ok(error instanceof MembershipRepositoryError);
      assert.equal(error.field, "expectedVersion");
      return true;
    },
  );
  assert.equal(database.transactions.length, 0);
});

test("returned membership records are stable copies of the transaction row", async () => {
  const database = new FakeDatabase();
  const repository = new MembershipRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );

  const result: MembershipRecord = await repository.create(createInput());
  const stored = database.rows.get(rowKey("project-a", "user-a"));
  assert.ok(stored);
  assert.notEqual(result, stored);
  assert.notEqual(result.createdAt, stored.createdAt);
  assert.equal(Object.isFrozen(result), true);
});

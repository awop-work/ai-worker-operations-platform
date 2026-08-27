import assert from "node:assert/strict";
import test from "node:test";
import type {
  Membership as PrismaMembership,
  Prisma,
  PrismaClient,
  Project as PrismaProject,
  Repository as PrismaRepository,
} from "@prisma/client";

import {
  AuditContextValidationError,
} from "../../src/control-server/persistence/audit-context.js";
import {
  ProjectRepository,
  ProjectRepositoryError,
  PROJECT_REPOSITORY_INPUT_INVALID_CODE,
  type ProjectCreateInput,
} from "../../src/control-server/persistence/project-repository.js";
import {
  type MembershipAuditAppendInput,
  type MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

type FailurePoint = "project" | "membership" | "repository";

function rowKey(projectId: string, entityId: string): string {
  return `${projectId}\u0000${entityId}`;
}

function dataString(data: Record<string, unknown>, field: string): string {
  const value = data[field];
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string`);
  }
  return value;
}

function dataDate(data: Record<string, unknown>, field: string): Date {
  const value = data[field];
  assert.ok(value instanceof Date, `${field} must be a Date`);
  return new Date(value.getTime());
}

function nullableDate(
  data: Record<string, unknown>,
  field: string,
): Date | null {
  const value = data[field];
  if (value === null) return null;
  assert.ok(value instanceof Date, `${field} must be a Date or null`);
  return new Date(value.getTime());
}

function cloneProject(row: PrismaProject): PrismaProject {
  return {
    ...row,
    createdAt: new Date(row.createdAt.getTime()),
    updatedAt: new Date(row.updatedAt.getTime()),
  };
}

function cloneMembership(row: PrismaMembership): PrismaMembership {
  return {
    ...row,
    joinedAt: new Date(row.joinedAt.getTime()),
    leftAt: row.leftAt === null ? null : new Date(row.leftAt.getTime()),
    createdAt: new Date(row.createdAt.getTime()),
    updatedAt: new Date(row.updatedAt.getTime()),
  };
}

function cloneRepository(row: PrismaRepository): PrismaRepository {
  return {
    ...row,
    createdAt: new Date(row.createdAt.getTime()),
    updatedAt: new Date(row.updatedAt.getTime()),
    disabledAt:
      row.disabledAt === null ? null : new Date(row.disabledAt.getTime()),
  };
}

class FakeProjectTransaction {
  readonly project = {
    create: async (args: { data: Record<string, unknown> }): Promise<PrismaProject> => {
      if (this.failurePoint === "project") {
        throw new Error("injected project failure");
      }

      const data = args.data;
      const projectId = dataString(data, "projectId");
      if (this.projects.has(projectId)) {
        throw new Error("duplicate project");
      }

      const row: PrismaProject = {
        projectId,
        name: dataString(data, "name"),
        createdByUserId: dataString(data, "createdByUserId"),
        version: data.version === undefined ? 0 : Number(data.version),
        createdAt: dataDate(data, "createdAt"),
        updatedAt: dataDate(data, "updatedAt"),
      };
      this.projects.set(projectId, row);
      return cloneProject(row);
    },
    findUnique: async (args: {
      where: { projectId: string };
    }): Promise<PrismaProject | null> => {
      const row = this.projects.get(args.where.projectId);
      return row === undefined ? null : cloneProject(row);
    },
  };

  readonly membership = {
    create: async (args: { data: Record<string, unknown> }): Promise<PrismaMembership> => {
      if (this.failurePoint === "membership") {
        throw new Error("injected membership failure");
      }

      const data = args.data;
      const projectId = dataString(data, "projectId");
      const userId = dataString(data, "userId");
      const key = rowKey(projectId, userId);
      if (this.memberships.has(key)) {
        throw new Error("duplicate membership");
      }

      const row: PrismaMembership = {
        projectId,
        userId,
        roleKey: dataString(data, "roleKey"),
        status: dataString(data, "status"),
        joinedAt: dataDate(data, "joinedAt"),
        leftAt: nullableDate(data, "leftAt"),
        changedByUserId:
          data.changedByUserId === undefined
            ? null
            : dataString(data, "changedByUserId"),
        version: data.version === undefined ? 0 : Number(data.version),
        createdAt: data.createdAt === undefined
          ? new Date()
          : dataDate(data, "createdAt"),
        updatedAt: dataDate(data, "updatedAt"),
      };
      this.memberships.set(key, row);
      return cloneMembership(row);
    },
    findUnique: async (args: {
      where: { projectId_userId: { projectId: string; userId: string } };
    }): Promise<PrismaMembership | null> => {
      const key = args.where.projectId_userId;
      const row = this.memberships.get(rowKey(key.projectId, key.userId));
      return row === undefined ? null : cloneMembership(row);
    },
  };

  readonly repository = {
    create: async (args: { data: Record<string, unknown> }): Promise<PrismaRepository> => {
      if (this.failurePoint === "repository") {
        throw new Error("injected repository failure");
      }

      const data = args.data;
      const repositoryId = dataString(data, "repositoryId");
      const projectId = dataString(data, "projectId");
      if (this.repositories.has(repositoryId)) {
        throw new Error("duplicate repository");
      }

      const row: PrismaRepository = {
        repositoryId,
        projectId,
        normalizedIdentifier: dataString(data, "normalizedIdentifier"),
        baseBranch: dataString(data, "baseBranch"),
        currentCommitSha:
          data.currentCommitSha === null
            ? null
            : dataString(data, "currentCommitSha"),
        status: dataString(data, "status"),
        createdByUserId: dataString(data, "createdByUserId"),
        version: data.version === undefined ? 0 : Number(data.version),
        createdAt: dataDate(data, "createdAt"),
        updatedAt: dataDate(data, "updatedAt"),
        disabledAt: data.disabledAt === null
          ? null
          : nullableDate(data, "disabledAt"),
      };
      this.repositories.set(repositoryId, row);
      return cloneRepository(row);
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: BigInt(this.currentGeneration),
    }),
  };

  constructor(
    private readonly projects: Map<string, PrismaProject>,
    private readonly memberships: Map<string, PrismaMembership>,
    private readonly repositories: Map<string, PrismaRepository>,
    private readonly currentGeneration: number,
    private readonly failurePoint: FailurePoint | undefined,
  ) {}
}

class FakeProjectDatabase {
  readonly projects = new Map<string, PrismaProject>();
  readonly memberships = new Map<string, PrismaMembership>();
  readonly repositories = new Map<string, PrismaRepository>();
  readonly transactions: FakeProjectTransaction[] = [];
  currentGeneration = 0;

  constructor(readonly failurePoint?: FailurePoint) {}

  async $transaction<T>(
    callback: (transaction: FakeProjectTransaction) => Promise<T>,
  ): Promise<T> {
    const projectSnapshot = new Map<string, PrismaProject>();
    for (const [key, row] of this.projects) {
      projectSnapshot.set(key, cloneProject(row));
    }
    const membershipSnapshot = new Map<string, PrismaMembership>();
    for (const [key, row] of this.memberships) {
      membershipSnapshot.set(key, cloneMembership(row));
    }
    const repositorySnapshot = new Map<string, PrismaRepository>();
    for (const [key, row] of this.repositories) {
      repositorySnapshot.set(key, cloneRepository(row));
    }

    const transaction = new FakeProjectTransaction(
      this.projects,
      this.memberships,
      this.repositories,
      this.currentGeneration,
      this.failurePoint,
    );
    this.transactions.push(transaction);

    try {
      return await callback(transaction);
    } catch (error: unknown) {
      this.projects.clear();
      for (const [key, row] of projectSnapshot) this.projects.set(key, row);
      this.memberships.clear();
      for (const [key, row] of membershipSnapshot) {
        this.memberships.set(key, row);
      }
      this.repositories.clear();
      for (const [key, row] of repositorySnapshot) {
        this.repositories.set(key, row);
      }
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class RecordingSink implements MembershipAuditAppendPort {
  readonly events: MembershipAuditAppendInput[] = [];
  readonly transactions: Prisma.TransactionClient[] = [];
  readonly membershipVisibleInTransaction: boolean[] = [];

  async append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): Promise<void> {
    const project = await transaction.project.findUnique({
      where: { projectId: input.projectContext.projectId },
    });
    const membership = await transaction.membership.findUnique({
      where: {
        projectId_userId: {
          projectId: input.projectContext.projectId,
          userId: input.subjectId,
        },
      },
    });
    assert.ok(project !== null);
    this.membershipVisibleInTransaction.push(membership !== null);
    this.transactions.push(transaction);
    this.events.push(input);
  }
}

class FailingSink implements MembershipAuditAppendPort {
  append(): never {
    throw new Error("injected audit append failure");
  }
}

const projectContext = createProjectContext("project-a");
const otherProjectContext = createProjectContext("project-b");

function createInput(
  context = projectContext,
  overrides: Record<string, unknown> = {},
): ProjectCreateInput {
  return {
    projectContext: context,
    actorKind: "USER",
    actorId: "user-a",
    restoreGeneration: 0,
    safeMetadata: { source: "project-repository-unit" },
    createdAt: new Date("2026-08-27T00:00:00.000Z"),
    name: "Project A",
    repository: {
      repositoryId: "repository-a",
      normalizedIdentifier: "owner/project-a",
      baseBranch: "main",
    },
    ...overrides,
  };
}

function isProjectInputError(error: unknown): boolean {
  assert.ok(error instanceof ProjectRepositoryError);
  assert.equal(error.code, PROJECT_REPOSITORY_INPUT_INVALID_CODE);
  assert.equal(error.message.includes("secret-marker"), false);
  return true;
}

test("project creation commits Project, Admin Membership, Repository, and audit together", async () => {
  const database = new FakeProjectDatabase();
  const sink = new RecordingSink();
  const repository = new ProjectRepository(database.asPrismaClient(), sink);

  const result = await repository.create(createInput());

  assert.equal(result.project.projectId, "project-a");
  assert.equal(result.project.createdByUserId, "user-a");
  assert.equal(result.project.version, 0);
  assert.equal(result.adminMembership.projectId, "project-a");
  assert.equal(result.adminMembership.userId, "user-a");
  assert.equal(result.adminMembership.roleKey, "PROJECT_ADMIN");
  assert.equal(result.adminMembership.status, "ACTIVE");
  assert.ok(result.repository);
  assert.equal(result.repository.projectId, "project-a");
  assert.equal(result.repository.repositoryId, "repository-a");
  assert.equal(result.repository.status, "ACTIVE");
  assert.equal(database.projects.size, 1);
  assert.equal(database.memberships.size, 1);
  assert.equal(database.repositories.size, 1);

  assert.deepEqual(
    sink.events.map(({ eventKind, subjectKind, subjectId, action, outcome }) => ({
      eventKind,
      subjectKind,
      subjectId,
      action,
      outcome,
    })),
    [{
      eventKind: "STATE_CHANGE",
      subjectKind: "MEMBERSHIP",
      subjectId: "user-a",
      action: "CREATE",
      outcome: "ACCEPTED",
    }],
  );
  assert.equal(sink.events[0]?.safeMetadata.membershipAction, "CREATE");
  assert.equal(sink.events[0]?.safeMetadata.roleKey, "PROJECT_ADMIN");
  assert.equal(Object.isFrozen(sink.events[0]), true);
  assert.equal(Object.isFrozen(sink.events[0]?.safeMetadata), true);
  assert.deepEqual(sink.membershipVisibleInTransaction, [true]);
  assert.equal(sink.transactions[0], database.transactions[0]);
});

test("project creation can omit Repository registration", async () => {
  const database = new FakeProjectDatabase();
  const sink = new RecordingSink();
  const repository = new ProjectRepository(database.asPrismaClient(), sink);
  const {
    repository: repositoryInput,
    ...projectWithoutRepository
  } = createInput();
  assert.ok(repositoryInput);

  const result = await repository.create(projectWithoutRepository);

  assert.equal(result.repository, null);
  assert.equal(result.project.projectId, "project-a");
  assert.equal(result.adminMembership.projectId, "project-a");
  assert.equal(result.adminMembership.userId, "user-a");
  assert.equal(result.adminMembership.roleKey, "PROJECT_ADMIN");
  assert.equal(result.adminMembership.status, "ACTIVE");
  assert.equal(database.projects.size, 1);
  assert.equal(database.memberships.size, 1);
  assert.equal(database.repositories.size, 0);
  assert.deepEqual(sink.membershipVisibleInTransaction, [true]);
  assert.equal(sink.transactions[0], database.transactions[0]);
});

test("the same User can create independent Projects without cross-project records", async () => {
  const database = new FakeProjectDatabase();
  const sink = new RecordingSink();
  const repository = new ProjectRepository(database.asPrismaClient(), sink);

  await repository.create(createInput(projectContext));
  await repository.create(createInput(otherProjectContext, {
    name: "Project B",
    repository: {
      repositoryId: "repository-b",
      normalizedIdentifier: "owner/project-b",
      baseBranch: "main",
    },
  }));

  assert.equal(database.projects.size, 2);
  assert.equal(database.memberships.size, 2);
  assert.equal(database.repositories.size, 2);
  assert.equal(database.memberships.has(rowKey("project-a", "user-a")), true);
  assert.equal(database.memberships.has(rowKey("project-b", "user-a")), true);
  assert.equal(database.repositories.get("repository-a")?.projectId, "project-a");
  assert.equal(database.repositories.get("repository-b")?.projectId, "project-b");
  assert.deepEqual(
    sink.events.map((event) => event.projectContext.projectId),
    ["project-a", "project-b"],
  );
});

for (const failurePoint of ["project", "membership", "repository"] as const) {
  test(`a ${failurePoint} failure rolls back every Project-owned row`, async () => {
    const database = new FakeProjectDatabase(failurePoint);
    const sink = new RecordingSink();
    const repository = new ProjectRepository(database.asPrismaClient(), sink);

    await assert.rejects(() => repository.create(createInput()));
    assert.equal(database.projects.size, 0);
    assert.equal(database.memberships.size, 0);
    assert.equal(database.repositories.size, 0);
    assert.equal(sink.events.length, failurePoint === "repository" ? 1 : 0);
  });
}

test("an audit append failure rolls back Project, Admin Membership, and Repository", async () => {
  const database = new FakeProjectDatabase();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new FailingSink(),
  );

  await assert.rejects(() => repository.create(createInput()));
  assert.equal(database.projects.size, 0);
  assert.equal(database.memberships.size, 0);
  assert.equal(database.repositories.size, 0);
});

test("generation and input boundaries reject unsafe or unissued creation requests", async () => {
  const staleDatabase = new FakeProjectDatabase();
  staleDatabase.currentGeneration = 1;
  const staleRepository = new ProjectRepository(
    staleDatabase.asPrismaClient(),
    new RecordingSink(),
  );
  await assert.rejects(
    () => staleRepository.create(createInput()),
    /Restore generation fence rejected\./u,
  );
  assert.equal(staleDatabase.projects.size, 0);

  const database = new FakeProjectDatabase();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );
  await assert.rejects(
    () => repository.create(createInput({ projectId: "project-a" } as never)),
    (error: unknown) => error instanceof AuditContextValidationError,
  );
  await assert.rejects(
    () => repository.create(createInput(projectContext, {
      projectId: "secret-marker",
    })),
    isProjectInputError,
  );
  await assert.rejects(
    () => repository.create(createInput(projectContext, {
      name: "secret-marker\n",
    })),
    isProjectInputError,
  );
  await assert.rejects(
    () => repository.create(createInput(projectContext, {
      repository: {
        repositoryId: "repository-secret-marker",
        normalizedIdentifier: "/private/secret-marker",
        baseBranch: "main",
      },
    })),
    isProjectInputError,
  );
  await assert.rejects(
    () => repository.create(createInput(projectContext, {
      actorKind: "SYSTEM",
    })),
    isProjectInputError,
  );
  assert.equal(database.projects.size, 0);
});

test("returned Project and Repository records are immutable copies", async () => {
  const database = new FakeProjectDatabase();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new RecordingSink(),
  );

  const result = await repository.create(createInput());
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.project), true);
  assert.equal(Object.isFrozen(result.adminMembership), true);
  assert.ok(result.repository);
  assert.equal(Object.isFrozen(result.repository), true);
  assert.notEqual(result.project.createdAt, database.projects.get("project-a")?.createdAt);
  assert.notEqual(result.repository.updatedAt, database.repositories.get("repository-a")?.updatedAt);
});

import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
  PROJECT_AUTHORIZATION_DENIED_OUTCOME,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationRequest,
  type ProjectAuthorizationSession,
} from "../../src/control-server/authorization/project-authorization.js";
import {
  DEFAULT_PROJECT_PERMISSION_MATRIX,
  PROJECT_OPERATIONS,
  PROJECT_ROLES,
  type ProjectOperation,
  type ProjectRole,
} from "../../src/control-server/authorization/role-permissions-contract.js";
import {
  RolePermissionMutation,
  ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE,
  type ProjectPermissionAuditAppendInput,
  type ProjectPermissionAuditAppendPort,
  type MembershipRoleMutationInput,
  type ProjectPermissionMutationInput,
} from "../../src/control-server/authorization/role-permission-mutation.js";
import {
  ProjectRepository,
  type ProjectCreateInput,
} from "../../src/control-server/persistence/project-repository.js";
import {
  type MembershipAuditAppendInput,
  type MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

type MembershipRow = {
  projectId: string;
  userId: string;
  roleKey: string;
  status: string;
  leftAt: Date | null;
  joinedAt: Date;
  changedByUserId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

type PermissionRow = {
  projectId: string;
  roleKey: string;
  operationKey: string;
  enabled: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function cloneMembership(value: MembershipRow): MembershipRow {
  return {
    ...value,
    joinedAt: cloneDate(value.joinedAt),
    leftAt: value.leftAt === null ? null : cloneDate(value.leftAt),
    createdAt: cloneDate(value.createdAt),
    updatedAt: cloneDate(value.updatedAt),
  };
}

function clonePermission(value: PermissionRow): PermissionRow {
  return {
    ...value,
    createdAt: cloneDate(value.createdAt),
    updatedAt: cloneDate(value.updatedAt),
  };
}

function permissionRecord(value: PermissionRow): Record<string, unknown> {
  return {
    projectId: value.projectId,
    roleKey: value.roleKey,
    operationKey: value.operationKey,
    enabled: value.enabled,
    version: value.version,
  };
}

function membershipKey(projectId: string, userId: string): string {
  return `${projectId}\u0000${userId}`;
}

function permissionKey(
  projectId: string,
  roleKey: string,
  operationKey: string,
): string {
  return `${projectId}\u0000${roleKey}\u0000${operationKey}`;
}

function dateAt(hour: number): Date {
  return new Date(`2026-08-28T0${hour}:00:00.000Z`);
}

function createMembership(
  userId: string,
  roleKey: ProjectRole,
  projectId = "project-a",
): MembershipRow {
  const createdAt = dateAt(1);
  return {
    projectId,
    userId,
    roleKey,
    status: "ACTIVE",
    leftAt: null,
    joinedAt: createdAt,
    changedByUserId: null,
    version: 0,
    createdAt,
    updatedAt: createdAt,
  };
}

function createPermission(
  roleKey: ProjectRole,
  operationKey: ProjectOperation,
  projectId = "project-a",
): PermissionRow {
  const createdAt = dateAt(1);
  return {
    projectId,
    roleKey,
    operationKey,
    enabled: DEFAULT_PROJECT_PERMISSION_MATRIX[roleKey][operationKey],
    version: 0,
    createdAt,
    updatedAt: createdAt,
  };
}

type MutationUpdateAttempts = {
  membership: number;
  permission: number;
};

class FakeMutationTransaction {
  readonly membership = {
    findUnique: async (args: {
      where: { projectId_userId: { projectId: string; userId: string } };
    }): Promise<MembershipRow | null> => {
      const key = args.where.projectId_userId;
      const row = this.memberships.get(
        membershipKey(key.projectId, key.userId),
      );
      return row === undefined ? null : cloneMembership(row);
    },
    updateMany: async (args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }): Promise<{ count: number }> => {
      this.updateAttempts.membership += 1;
      const where = args.where;
      const projectId = where.projectId;
      const userId = where.userId;
      if (typeof projectId !== "string" || typeof userId !== "string") {
        throw new Error("invalid membership key");
      }
      const row = this.memberships.get(membershipKey(projectId, userId));
      if (
        row === undefined ||
        (where.status !== undefined && row.status !== where.status) ||
        (where.version !== undefined && row.version !== where.version)
      ) {
        return { count: 0 };
      }

      if (typeof args.data.roleKey === "string") {
        row.roleKey = args.data.roleKey;
      }
      if (typeof args.data.changedByUserId === "string") {
        row.changedByUserId = args.data.changedByUserId;
      }
      if (
        typeof args.data.version === "object" &&
        args.data.version !== null &&
        (args.data.version as { increment?: unknown }).increment === 1
      ) {
        row.version += 1;
      }
      if (args.data.updatedAt instanceof Date) {
        row.updatedAt = cloneDate(args.data.updatedAt);
      }
      return { count: 1 };
    },
    count: async (args: {
      where: Record<string, unknown>;
    }): Promise<number> => {
      const where = args.where;
      return [...this.memberships.values()].filter(
        (row) =>
          (where.projectId === undefined || row.projectId === where.projectId) &&
          (where.roleKey === undefined || row.roleKey === where.roleKey) &&
          (where.status === undefined || row.status === where.status) &&
          (where.leftAt === undefined || row.leftAt === where.leftAt),
      ).length;
    },
  };

  readonly projectRolePermission = {
    findMany: async (args: {
      where: { projectId: string };
    }): Promise<Record<string, unknown>[]> =>
      [...this.permissions.values()]
        .filter((row) => row.projectId === args.where.projectId)
        .map(permissionRecord),
    updateMany: async (args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }): Promise<{ count: number }> => {
      this.updateAttempts.permission += 1;
      const where = args.where;
      const projectId = where.projectId;
      const roleKey = where.roleKey;
      const operationKey = where.operationKey;
      if (
        typeof projectId !== "string" ||
        typeof roleKey !== "string" ||
        typeof operationKey !== "string"
      ) {
        throw new Error("invalid permission key");
      }
      const row = this.permissions.get(
        permissionKey(projectId, roleKey, operationKey),
      );
      if (
        row === undefined ||
        (where.version !== undefined && row.version !== where.version)
      ) {
        return { count: 0 };
      }
      if (typeof args.data.enabled === "boolean") {
        row.enabled = args.data.enabled;
      }
      if (
        typeof args.data.version === "object" &&
        args.data.version !== null &&
        (args.data.version as { increment?: unknown }).increment === 1
      ) {
        row.version += 1;
      }
      if (args.data.updatedAt instanceof Date) {
        row.updatedAt = cloneDate(args.data.updatedAt);
      }
      return { count: 1 };
    },
    findUnique: async (args: {
      where: {
        projectId_roleKey_operationKey: {
          projectId: string;
          roleKey: string;
          operationKey: string;
        };
      };
    }): Promise<Record<string, unknown> | null> => {
      const key = args.where.projectId_roleKey_operationKey;
      const row = this.permissions.get(
        permissionKey(key.projectId, key.roleKey, key.operationKey),
      );
      return row === undefined ? null : permissionRecord(row);
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: BigInt(this.currentGeneration),
    }),
  };

  constructor(
    private readonly memberships: Map<string, MembershipRow>,
    private readonly permissions: Map<string, PermissionRow>,
    private readonly currentGeneration: number,
    private readonly updateAttempts: MutationUpdateAttempts,
  ) {}
}

class FakeMutationDatabase {
  readonly memberships = new Map<string, MembershipRow>();
  readonly permissions = new Map<string, PermissionRow>();
  readonly transactions: FakeMutationTransaction[] = [];
  readonly transactionOptions: Array<{ isolationLevel?: unknown }> = [];
  readonly updateAttempts: MutationUpdateAttempts = {
    membership: 0,
    permission: 0,
  };
  transactionFailure: unknown;
  currentGeneration = 0;

  async $transaction<T>(
    callback: (transaction: FakeMutationTransaction) => Promise<T>,
    options?: { isolationLevel?: unknown },
  ): Promise<T> {
    const membershipSnapshot = new Map<string, MembershipRow>();
    for (const [key, row] of this.memberships) {
      membershipSnapshot.set(key, cloneMembership(row));
    }
    const permissionSnapshot = new Map<string, PermissionRow>();
    for (const [key, row] of this.permissions) {
      permissionSnapshot.set(key, clonePermission(row));
    }

    const transaction = new FakeMutationTransaction(
      this.memberships,
      this.permissions,
      this.currentGeneration,
      this.updateAttempts,
    );
    this.transactionOptions.push(options ?? {});
    this.transactions.push(transaction);
    try {
      if (this.transactionFailure !== undefined) {
        throw this.transactionFailure;
      }
      return await callback(transaction);
    } catch (error: unknown) {
      this.memberships.clear();
      for (const [key, row] of membershipSnapshot) {
        this.memberships.set(key, row);
      }
      this.permissions.clear();
      for (const [key, row] of permissionSnapshot) {
        this.permissions.set(key, row);
      }
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class RecordingMembershipAudit implements MembershipAuditAppendPort {
  readonly events: MembershipAuditAppendInput[] = [];
  readonly transactions: Prisma.TransactionClient[] = [];
  shouldFail = false;

  append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): void {
    if (this.shouldFail) throw new Error("membership audit failure");
    this.transactions.push(transaction);
    this.events.push(input);
  }
}

class RecordingPermissionAudit implements ProjectPermissionAuditAppendPort {
  readonly events: ProjectPermissionAuditAppendInput[] = [];
  readonly transactions: Prisma.TransactionClient[] = [];
  shouldFail = false;

  append(
    transaction: Prisma.TransactionClient,
    input: ProjectPermissionAuditAppendInput,
  ): void {
    if (this.shouldFail) throw new Error("permission audit failure");
    this.transactions.push(transaction);
    this.events.push(input);
  }
}

class StubAuthorization {
  readonly calls: ProjectAuthorizationRequest[] = [];
  allow = true;
  roleKey: ProjectRole = "PROJECT_ADMIN";
  projectContext = createProjectContext("project-a");
  userId = "admin-a";

  async authorize(
    input: ProjectAuthorizationRequest,
  ): Promise<ProjectAuthorizationDecision> {
    this.calls.push(input);
    if (!this.allow) {
      return Object.freeze({ outcome: PROJECT_AUTHORIZATION_DENIED_OUTCOME });
    }
    return Object.freeze({
      outcome: PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
      projectContext: this.projectContext,
      projectId: this.projectContext.projectId,
      userId: this.userId,
      roleKey: this.roleKey,
      operationKey: input.operationKey as ProjectOperation,
      permissionVersion: 0,
    });
  }
}

const projectContext = createProjectContext("project-a");
const session: ProjectAuthorizationSession = Object.freeze({
  applicationSessionId: "session-admin-a",
  userId: "admin-a",
  restoreGeneration: 0n,
  idleExpiresAt: dateAt(8),
  absoluteExpiresAt: dateAt(9),
});

function seedMutationDatabase(includeSecondAdmin = false): FakeMutationDatabase {
  const database = new FakeMutationDatabase();
  const memberships = [
    createMembership("admin-a", "PROJECT_ADMIN"),
    createMembership("member-a", "MEMBER"),
  ];
  if (includeSecondAdmin) {
    memberships.push(createMembership("admin-b", "PROJECT_ADMIN"));
  }
  for (const row of memberships) {
    database.memberships.set(membershipKey(row.projectId, row.userId), row);
  }
  for (const roleKey of PROJECT_ROLES) {
    for (const operationKey of PROJECT_OPERATIONS) {
      const row = createPermission(roleKey, operationKey);
      database.permissions.set(
        permissionKey(row.projectId, roleKey, operationKey),
        row,
      );
    }
  }
  return database;
}

function createMutationFixture(includeSecondAdmin = false) {
  const database = seedMutationDatabase(includeSecondAdmin);
  const authorization = new StubAuthorization();
  const membershipAudit = new RecordingMembershipAudit();
  const permissionAudit = new RecordingPermissionAudit();
  const mutation = new RolePermissionMutation(database.asPrismaClient(), {
    authorization,
    membershipAuditAppendPort: membershipAudit,
    projectPermissionAuditAppendPort: permissionAudit,
  });
  return { database, authorization, membershipAudit, permissionAudit, mutation };
}

function roleInput(
  overrides: Record<string, unknown> = {},
): MembershipRoleMutationInput {
  return {
    session,
    projectId: projectContext.projectId,
    userId: "member-a",
    roleKey: "VIEWER",
    expectedVersion: 0,
    createdAt: dateAt(2),
    safeMetadata: { source: "role-mutation-unit" },
    ...overrides,
  };
}

function permissionInput(
  overrides: Record<string, unknown> = {},
): ProjectPermissionMutationInput {
  return {
    session,
    projectId: projectContext.projectId,
    roleKey: "MEMBER",
    operationKey: "TASK_EXECUTE",
    enabled: false,
    expectedVersion: 0,
    createdAt: dateAt(2),
    safeMetadata: { source: "permission-mutation-unit" },
    ...overrides,
  };
}

test("Project Admin changes a Membership Role through the existing audit port", async () => {
  const fixture = createMutationFixture();

  const result = await fixture.mutation.changeRole(roleInput());

  assert.equal(result.outcome, "ACCEPTED");
  assert.equal(
    fixture.database.memberships.get(membershipKey("project-a", "member-a"))
      ?.roleKey,
    "VIEWER",
  );
  assert.equal(fixture.membershipAudit.events.length, 1);
  assert.equal(fixture.membershipAudit.events[0]?.action, "ROLE_CHANGE");
  assert.equal(fixture.permissionAudit.events.length, 0);
  assert.equal(fixture.authorization.calls[0]?.operationKey, "MEMBERSHIP_MANAGE");
});

test("a non-Admin authorization result and a cross-Project result are denied without a write", async () => {
  const nonAdmin = createMutationFixture();
  nonAdmin.authorization.roleKey = "MEMBER";
  const denied = await nonAdmin.mutation.changeRole(roleInput());
  assert.deepEqual(denied, { outcome: "DENIED" });
  assert.equal(nonAdmin.database.transactions.length, 0);
  assert.equal(nonAdmin.membershipAudit.events.length, 0);

  const crossProject = createMutationFixture();
  const crossProjectInput = roleInput({ projectId: "project-b" });
  const crossDenied = await crossProject.mutation.changeRole(crossProjectInput);
  assert.deepEqual(crossDenied, { outcome: "DENIED" });
  assert.equal(crossProject.database.transactions.length, 0);
});

test("multiple Project Admins permit demoting one Admin while retaining the other", async () => {
  const fixture = createMutationFixture(true);

  const result = await fixture.mutation.changeRole(
    roleInput({ userId: "admin-b", roleKey: "MEMBER" }),
  );

  assert.equal(result.outcome, "ACCEPTED");
  assert.equal(
    fixture.database.memberships.get(membershipKey("project-a", "admin-b"))
      ?.roleKey,
    "MEMBER",
  );
  assert.equal(fixture.membershipAudit.events.length, 1);
  assert.equal(fixture.database.transactionOptions[0]?.isolationLevel, "Serializable");
  assert.equal(
    [...fixture.database.memberships.values()].filter(
      (row) => row.roleKey === "PROJECT_ADMIN" && row.status === "ACTIVE",
    ).length,
    1,
  );
});

test("the last Project Admin demotion is REJECT_NO_SIDE_EFFECT", async () => {
  const fixture = createMutationFixture();
  const before = cloneMembership(
    fixture.database.memberships.get(membershipKey("project-a", "admin-a"))!,
  );

  const result = await fixture.mutation.changeRole(
    roleInput({ userId: "admin-a", roleKey: "MEMBER" }),
  );

  assert.deepEqual(result, {
    outcome: "REJECT_NO_SIDE_EFFECT",
    reason: "NO_ACTIVE_PROJECT_ADMIN",
  });
  assert.deepEqual(
    fixture.database.memberships.get(membershipKey("project-a", "admin-a")),
    before,
  );
  assert.equal(fixture.membershipAudit.events.length, 0);
  assert.equal(fixture.database.updateAttempts.membership, 0);
});

test("a Membership Version conflict is rejected without an audit", async () => {
  const fixture = createMutationFixture();
  const result = await fixture.mutation.changeRole(
    roleInput({ expectedVersion: 4 }),
  );

  assert.deepEqual(result, {
    outcome: "REJECT_NO_SIDE_EFFECT",
    reason: "VERSION_CONFLICT",
  });
  assert.equal(fixture.membershipAudit.events.length, 0);
  assert.equal(
    fixture.database.memberships.get(membershipKey("project-a", "member-a"))
      ?.version,
    0,
  );
});

test("a Membership Audit failure rolls back the Role update", async () => {
  const fixture = createMutationFixture();
  fixture.membershipAudit.shouldFail = true;
  const before = cloneMembership(
    fixture.database.memberships.get(membershipKey("project-a", "member-a"))!,
  );

  await assert.rejects(
    () => fixture.mutation.changeRole(roleInput()),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(
        (error as { code?: unknown }).code,
        ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE,
      );
      return true;
    },
  );
  assert.deepEqual(
    fixture.database.memberships.get(membershipKey("project-a", "member-a")),
    before,
  );
  assert.equal(fixture.membershipAudit.events.length, 0);
});

test("a serializable transaction conflict is a no-side-effect version rejection", async () => {
  const fixture = createMutationFixture(true);
  fixture.database.transactionFailure = { code: "P2034" };
  const before = cloneMembership(
    fixture.database.memberships.get(membershipKey("project-a", "admin-b"))!,
  );

  const result = await fixture.mutation.changeRole(
    roleInput({ userId: "admin-b", roleKey: "MEMBER" }),
  );

  assert.deepEqual(result, {
    outcome: "REJECT_NO_SIDE_EFFECT",
    reason: "VERSION_CONFLICT",
  });
  assert.deepEqual(
    fixture.database.memberships.get(membershipKey("project-a", "admin-b")),
    before,
  );
  assert.equal(fixture.membershipAudit.events.length, 0);
});

test("Project Admin changes a Permission through the separate narrow audit port", async () => {
  const fixture = createMutationFixture();

  const result = await fixture.mutation.changePermission(
    permissionInput({
      safeMetadata: {
        source: "permission-mutation-unit",
        token: "secret-marker",
      },
    }),
  );

  assert.equal(result.outcome, "ACCEPTED");
  assert.equal(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    )?.enabled,
    false,
  );
  assert.equal(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    )?.version,
    1,
  );
  assert.equal(fixture.permissionAudit.events.length, 1);
  assert.equal(fixture.database.transactionOptions[0]?.isolationLevel, "Serializable");
  assert.equal(fixture.permissionAudit.events[0]?.subjectKind, "PROJECT_ROLE_PERMISSION");
  assert.equal(fixture.permissionAudit.events[0]?.action, "PERMISSION_CHANGE");
  assert.equal(fixture.permissionAudit.events[0]?.safeMetadata.token, "[REDACTED]");
  assert.equal(fixture.membershipAudit.events.length, 0);
  assert.equal(
    fixture.authorization.calls[0]?.operationKey,
    "ROLE_PERMISSION_MANAGE",
  );
});

test("the Admin safety floor rejects disabling Admin management Permission", async () => {
  const fixture = createMutationFixture();
  const before = clonePermission(
    fixture.database.permissions.get(
      permissionKey("project-a", "PROJECT_ADMIN", "MEMBERSHIP_MANAGE"),
    )!,
  );

  const result = await fixture.mutation.changePermission(
    permissionInput({
      roleKey: "PROJECT_ADMIN",
      operationKey: "MEMBERSHIP_MANAGE",
      enabled: false,
    }),
  );

  assert.deepEqual(result, {
    outcome: "REJECT_NO_SIDE_EFFECT",
    reason: "ADMIN_SAFETY_FLOOR",
  });
  assert.deepEqual(
    fixture.database.permissions.get(
      permissionKey("project-a", "PROJECT_ADMIN", "MEMBERSHIP_MANAGE"),
    ),
    before,
  );
  assert.equal(fixture.permissionAudit.events.length, 0);
  assert.equal(fixture.database.updateAttempts.permission, 0);
});

test("a Permission Version conflict is rejected without an audit", async () => {
  const fixture = createMutationFixture();
  const result = await fixture.mutation.changePermission(
    permissionInput({ expectedVersion: 8 }),
  );

  assert.deepEqual(result, {
    outcome: "REJECT_NO_SIDE_EFFECT",
    reason: "VERSION_CONFLICT",
  });
  assert.equal(fixture.permissionAudit.events.length, 0);
  assert.equal(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    )?.version,
    0,
  );
});

test("a Permission Audit failure rolls back the Permission update", async () => {
  const fixture = createMutationFixture();
  fixture.permissionAudit.shouldFail = true;
  const before = clonePermission(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    )!,
  );

  await assert.rejects(
    () => fixture.mutation.changePermission(permissionInput()),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(
        (error as { code?: unknown }).code,
        ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE,
      );
      return true;
    },
  );
  assert.deepEqual(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    ),
    before,
  );
});

test("an incomplete Permission Matrix fails closed without changing rows", async () => {
  const fixture = createMutationFixture();
  fixture.database.permissions.delete(
    permissionKey("project-a", "VIEWER", "TASK_EXECUTE"),
  );

  await assert.rejects(
    () => fixture.mutation.changePermission(permissionInput()),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(
        (error as { code?: unknown }).code,
        ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE,
      );
      return true;
    },
  );
  assert.equal(fixture.permissionAudit.events.length, 0);
  assert.equal(
    fixture.database.permissions.get(
      permissionKey("project-a", "MEMBER", "TASK_EXECUTE"),
    )?.version,
    0,
  );
});

class ProjectSeedDatabase {
  projectCreateData: Record<string, unknown> | undefined;

  readonly project = {
    create: async (args: {
      data: Record<string, unknown>;
    }): Promise<Record<string, unknown>> => {
      this.projectCreateData = args.data;
      return {
        projectId: "project-seeded",
        name: String(args.data.name),
        createdByUserId: String(args.data.createdByUserId),
        version: 0,
        createdAt: cloneDate(args.data.createdAt as Date),
        updatedAt: cloneDate(args.data.updatedAt as Date),
      };
    },
  };

  readonly membership = {
    create: async (args: {
      data: Record<string, unknown>;
    }): Promise<MembershipRow> => {
      const createdAt = args.data.createdAt as Date;
      return {
        projectId: String(args.data.projectId),
        userId: String(args.data.userId),
        roleKey: String(args.data.roleKey),
        status: String(args.data.status),
        leftAt: null,
        joinedAt: cloneDate(createdAt),
        changedByUserId: null,
        version: 0,
        createdAt: cloneDate(createdAt),
        updatedAt: cloneDate(args.data.updatedAt as Date),
      };
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: 0n,
    }),
  };

  async $transaction<T>(
    callback: (transaction: this) => Promise<T>,
  ): Promise<T> {
    return callback(this);
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class NoopMembershipAudit implements MembershipAuditAppendPort {
  append(): void {}
}

test("Project creation seeds all standard Roles and Permissions in its transaction", async () => {
  const database = new ProjectSeedDatabase();
  const input: ProjectCreateInput = {
    projectContext: createProjectContext("project-seeded"),
    actorKind: "USER",
    actorId: "creator-a",
    restoreGeneration: 0,
    createdAt: dateAt(2),
    name: "Seeded Project",
  };

  await new ProjectRepository(
    database.asPrismaClient(),
    new NoopMembershipAudit(),
  ).create(input);

  const roleSeed = database.projectCreateData?.projectRoles as
    | { create: Array<Record<string, unknown>> }
    | undefined;
  if (roleSeed === undefined) {
    throw new Error("Project role seed was not captured.");
  }
  assert.equal(roleSeed.create.length, PROJECT_ROLES.length);
  for (const role of roleSeed.create) {
    const roleKey = role.roleKey as ProjectRole;
    assert.ok(PROJECT_ROLES.includes(roleKey));
    const permissions = role.permissions as {
      create: Array<Record<string, unknown>>;
    };
    assert.equal(permissions.create.length, PROJECT_OPERATIONS.length);
    for (const permission of permissions.create) {
      const operationKey = permission.operationKey as ProjectOperation;
      assert.ok(PROJECT_OPERATIONS.includes(operationKey));
      assert.equal(
        permission.enabled,
        DEFAULT_PROJECT_PERMISSION_MATRIX[roleKey][operationKey],
      );
      assert.equal(permission.version, 0);
    }
  }
});

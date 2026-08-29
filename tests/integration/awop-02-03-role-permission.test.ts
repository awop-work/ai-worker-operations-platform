import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Prisma, PrismaClient } from "@prisma/client";

import type { ProjectAuthorizationSession } from "../../src/control-server/authorization/project-authorization.js";
import type {
  ProjectPermissionAuditAppendInput,
  ProjectPermissionAuditAppendPort,
} from "../../src/control-server/authorization/role-permission-mutation.js";
import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
import type { ProjectCreateInput } from "../../src/control-server/persistence/project-repository.js";

type RolePermissionRuntime = Readonly<{
  csrf: typeof import("../../src/auth/csrf.js");
  sessionCookie: typeof import("../../src/auth/session-cookie.js");
  authorization: typeof import("../../src/control-server/authorization/project-authorization.js");
  mutation: typeof import("../../src/control-server/authorization/role-permission-mutation.js");
  route: typeof import("../../src/app/api/projects/[projectId]/roles/route.js");
  membership: typeof import("../../src/control-server/persistence/membership-repository.js");
  context: typeof import("../../src/control-server/persistence/project-context.js");
  project: typeof import("../../src/control-server/persistence/project-repository.js");
}>;

type JitiRuntimeLoader = (modulePath: string) => unknown;
type JitiPackage = Readonly<{
  createJiti: (
    id: string,
    options: Readonly<{
      alias: Record<string, string>;
      tryNative: false;
    }>,
  ) => JitiRuntimeLoader;
}>;

const testRequire = createRequire(import.meta.url);

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const allowedOrigin = "http://localhost:3000";
const fixedNow = new Date("2026-08-29T01:00:00.000Z");
const futureIdleExpiry = new Date("2026-08-29T02:00:00.000Z");
const futureAbsoluteExpiry = new Date("2026-08-30T01:00:00.000Z");

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

class DatabaseConfigurationError extends Error {
  constructor() {
    super("AWOP-02-03 dedicated database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

const configurationError =
  integrationOptIn && !databaseConfigurationValid
    ? new DatabaseConfigurationError()
    : undefined;

let prisma: PrismaClient | undefined;
let rolePermissionRuntime: RolePermissionRuntime | undefined;
let fixtureSequence = 0;
const fixtureUsers = new Set<string>();
const fixtureProjects = new Set<string>();
const fixtureSessions = new Set<string>();
let createdRestoreGeneration = false;

function loadedRuntime(): RolePermissionRuntime {
  if (rolePermissionRuntime === undefined) {
    throw new Error("Role/Permission integration runtime is unavailable.");
  }
  return rolePermissionRuntime;
}

function loadRuntime(): RolePermissionRuntime {
  const runtimeSourceRoot = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../src",
  );
  // The compiled-test command already supplies Jiti; keep alias handling local
  // so nested application imports do not fall through to native Node ESM.
  const { createJiti } = testRequire("jiti") as JitiPackage;
  const load = createJiti(import.meta.url, {
    alias: { "@/src": runtimeSourceRoot },
    tryNative: false,
  });
  const loadModule = <T>(modulePath: string): T =>
    load(resolve(runtimeSourceRoot, modulePath)) as T;

  return Object.freeze({
    csrf: loadModule<RolePermissionRuntime["csrf"]>("auth/csrf"),
    sessionCookie: loadModule<RolePermissionRuntime["sessionCookie"]>(
      "auth/session-cookie",
    ),
    authorization: loadModule<RolePermissionRuntime["authorization"]>(
      "control-server/authorization/project-authorization",
    ),
    mutation: loadModule<RolePermissionRuntime["mutation"]>(
      "control-server/authorization/role-permission-mutation",
    ),
    route: loadModule<RolePermissionRuntime["route"]>(
      "app/api/projects/[projectId]/roles/route",
    ),
    membership: loadModule<RolePermissionRuntime["membership"]>(
      "control-server/persistence/membership-repository",
    ),
    context: loadModule<RolePermissionRuntime["context"]>(
      "control-server/persistence/project-context",
    ),
    project: loadModule<RolePermissionRuntime["project"]>(
      "control-server/persistence/project-repository",
    ),
  });
}

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-03-d3-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

class RecordingAuditPort
  implements MembershipAuditAppendPort, ProjectPermissionAuditAppendPort
{
  readonly membershipEvents: MembershipAuditAppendInput[] = [];
  readonly permissionEvents: ProjectPermissionAuditAppendInput[] = [];

  async append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput | ProjectPermissionAuditAppendInput,
  ): Promise<void> {
    const project = await transaction.project.findUnique({
      where: { projectId: input.projectContext.projectId },
      select: { projectId: true },
    });
    assert.equal(project?.projectId, input.projectContext.projectId);
    if (input.subjectKind === "MEMBERSHIP") {
      this.membershipEvents.push(input);
    } else {
      this.permissionEvents.push(input);
    }
  }
}

class FailingPermissionAuditPort
  implements ProjectPermissionAuditAppendPort
{
  append(): never {
    throw new Error("injected permission audit failure");
  }
}

class FailingMembershipAuditPort
  implements MembershipAuditAppendPort
{
  append(): never {
    throw new Error("injected membership audit failure");
  }
}

/**
 * D3 receives the narrow auth boundary as a dependency. The adapter below
 * resolves the browser material to a persisted Application Session fixture;
 * ProjectAuthorization then performs the canonical Session re-read.
 */
function createRouteFixture(
  materialToSession: ReadonlyMap<string, string>,
  permissionAuditAppendPort: ProjectPermissionAuditAppendPort,
  membershipAuditAppendPort: MembershipAuditAppendPort = new RecordingAuditPort(),
) {
  const runtime = loadedRuntime();
  const authorization = runtime.authorization.createProjectAuthorization(
    database(),
    undefined,
    {
      now: () => new Date(fixedNow.getTime()),
    },
  );
  const mutation = runtime.mutation.createRolePermissionMutation(database(), {
    membershipAuditAppendPort,
    projectPermissionAuditAppendPort: permissionAuditAppendPort,
    authorization,
  });

  return runtime.route.createRolePermissionRoute({
    authenticate: async (
      material: string,
    ): Promise<ProjectAuthorizationSession | null> => {
      const applicationSessionId = materialToSession.get(material);
      if (applicationSessionId === undefined) return null;

      const session = await database().applicationSession.findUnique({
        where: { applicationSessionId },
        select: {
          applicationSessionId: true,
          userId: true,
          restoreGeneration: true,
          idleExpiresAt: true,
          absoluteExpiresAt: true,
          status: true,
        },
      });
      if (session === null || session.status !== "ACTIVE") return null;

      return Object.freeze({
        applicationSessionId: session.applicationSessionId,
        userId: session.userId,
        restoreGeneration: session.restoreGeneration,
        idleExpiresAt: session.idleExpiresAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
      });
    },
    authorize: (input) => authorization.authorize(input),
    changeRole: (input) => mutation.changeRole(input),
    changePermission: (input) => mutation.changePermission(input),
    allowedOrigin,
    now: () => new Date(fixedNow.getTime()),
  });
}

function createProjectInput(
  projectId: string,
  creatorId: string,
  restoreGeneration: number,
): ProjectCreateInput {
  return {
    projectContext: loadedRuntime().context.createProjectContext(projectId),
    actorKind: "USER",
    actorId: creatorId,
    restoreGeneration,
    safeMetadata: { source: "awop-02-03-role-permission-integration" },
    createdAt: new Date(fixedNow.getTime()),
    name: `D3 ${projectId}`,
  };
}

async function insertUser(userId: string): Promise<void> {
  fixtureUsers.add(userId);
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

function projectRepository(auditAppendPort: MembershipAuditAppendPort) {
  const { ProjectRepository } = loadedRuntime().project;
  return new ProjectRepository(database(), auditAppendPort);
}

function membershipRepository(auditAppendPort: MembershipAuditAppendPort) {
  const { MembershipRepository } = loadedRuntime().membership;
  return new MembershipRepository(database(), auditAppendPort);
}

async function currentRestoreGeneration(): Promise<bigint> {
  const current = await database().restoreGeneration.findFirst({
    where: { isCurrent: true },
    select: { generation: true },
  });
  if (current !== null) return current.generation;

  const created = await database().restoreGeneration.create({
    data: {
      generation: 0n,
      isCurrent: true,
      activatedAt: new Date(fixedNow.getTime()),
      reasonCode: "AWOP_02_03_D3_TEST_FIXTURE",
    },
    select: { generation: true },
  });
  createdRestoreGeneration = true;
  return created.generation;
}

async function createSession(
  userId: string,
  restoreGeneration: bigint,
): Promise<{ material: string; applicationSessionId: string }> {
  const material = nextId("session-material");
  const applicationSessionId = nextId("application-session");
  fixtureSessions.add(applicationSessionId);
  await database().applicationSession.create({
    data: {
      applicationSessionId,
      materialDigest: material,
      hmacEnvironment: "test",
      hmacPurpose: "application-session",
      digestVersion: 1,
      userId,
      restoreGeneration,
      status: "ACTIVE",
      issuedAt: new Date(fixedNow.getTime()),
      lastActivityAt: new Date(fixedNow.getTime()),
      idleExpiresAt: new Date(futureIdleExpiry.getTime()),
      absoluteExpiresAt: new Date(futureAbsoluteExpiry.getTime()),
      version: 0,
    },
  });
  return { material, applicationSessionId };
}

function sessionHeaders(material: string, withCsrf = false): Headers {
  const runtime = loadedRuntime();
  const sessionCookie = runtime.sessionCookie.serializeApplicationSessionCookie(
    material,
    {
    secure: false,
    idleExpiresAt: futureIdleExpiry,
    absoluteExpiresAt: futureAbsoluteExpiry,
    },
  );
  const csrfToken = runtime.csrf.generateCsrfToken();
  const csrfCookie = runtime.csrf.serializeCsrfCookie(csrfToken, {
    secure: false,
  });
  const headers = new Headers({
    cookie: `${sessionCookie}; ${csrfCookie}`,
  });
  if (withCsrf) {
    headers.set(runtime.csrf.CSRF_TOKEN_HEADER_NAME, csrfToken);
    headers.set("origin", allowedOrigin);
  }
  return headers;
}

function routeContext(projectId: string): {
  params: Promise<{ projectId: string }>;
} {
  return { params: Promise.resolve({ projectId }) };
}

function getRequest(projectId: string, operationKey: string, material: string): Request {
  return new Request(
    `http://localhost/api/projects/${encodeURIComponent(projectId)}/roles?operationKey=${encodeURIComponent(operationKey)}`,
    { headers: sessionHeaders(material) },
  );
}

function patchRequest(
  projectId: string,
  material: string,
  body: Readonly<Record<string, unknown>>,
): Request {
  return new Request(
    `http://localhost/api/projects/${encodeURIComponent(projectId)}/roles`,
    {
      method: "PATCH",
      headers: sessionHeaders(material, true),
      body: JSON.stringify(body),
    },
  );
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable) return;
  assert.ok(testDatabaseUrl);
  try {
    rolePermissionRuntime = await loadRuntime();
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
    await prisma.$connect();
  } catch {
    throw new DatabaseConfigurationError();
  }
});

after(async () => {
  if (prisma === undefined) return;

  try {
    const client = prisma;
    const projectIds = [...fixtureProjects];
    const userIds = [...fixtureUsers];
    const sessionIds = [...fixtureSessions];
    if (sessionIds.length > 0) {
      await client.applicationSession.deleteMany({
        where: { applicationSessionId: { in: sessionIds } },
      });
      assert.equal(
        await client.applicationSession.count({
          where: { applicationSessionId: { in: sessionIds } },
        }),
        0,
      );
    }
    if (projectIds.length > 0) {
      await client.projectRolePermission.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.membership.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.projectRole.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.project.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      assert.equal(
        await client.projectRolePermission.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
      assert.equal(
        await client.membership.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
      assert.equal(
        await client.projectRole.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
      assert.equal(
        await client.project.count({ where: { projectId: { in: projectIds } } }),
        0,
      );
    }
    if (userIds.length > 0) {
      await client.user.deleteMany({ where: { userId: { in: userIds } } });
      assert.equal(
        await client.user.count({ where: { userId: { in: userIds } } }),
        0,
      );
    }
    if (createdRestoreGeneration) {
      await client.restoreGeneration.deleteMany({
        where: { generation: 0n },
      });
      assert.equal(
        await client.restoreGeneration.count({ where: { generation: 0n } }),
        0,
      );
    }
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
  }
});

test(
  "Project-scoped GET authorizes the persisted Application Session and Membership",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const projectId = nextId("project");
    await insertUser(adminId);
    fixtureProjects.add(projectId);
    await projectRepository(new RecordingAuditPort()).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    const session = await createSession(adminId, generation);
    const materialToSession = new Map([[session.material, session.applicationSessionId]]);
    const route = createRouteFixture(materialToSession, new RecordingAuditPort());

    const response = await route.GET(
      getRequest(projectId, "PROJECT_VIEW", session.material),
      routeContext(projectId),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      projectId,
      roleKey: "PROJECT_ADMIN",
      operationKey: "PROJECT_VIEW",
      enabled: true,
      version: 0,
    });
  },
);

test(
  "seeded roles keep independent defaults and Project permission changes",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const memberId = nextId("member");
    const viewerId = nextId("viewer");
    const projectId = nextId("role-defaults-project");
    await insertUser(adminId);
    await insertUser(memberId);
    await insertUser(viewerId);
    fixtureProjects.add(projectId);

    const audit = new RecordingAuditPort();
    await projectRepository(audit).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    const projectContext = loadedRuntime().context.createProjectContext(projectId);
    const memberships = membershipRepository(audit);
    await memberships.create({
      projectContext,
      actorKind: "USER",
      actorId: adminId,
      restoreGeneration: Number(generation),
      userId: memberId,
      roleKey: "MEMBER",
      safeMetadata: { source: "awop-02-03-role-permission-integration" },
      createdAt: new Date(fixedNow.getTime()),
    });
    await memberships.create({
      projectContext,
      actorKind: "USER",
      actorId: adminId,
      restoreGeneration: Number(generation),
      userId: viewerId,
      roleKey: "VIEWER",
      safeMetadata: { source: "awop-02-03-role-permission-integration" },
      createdAt: new Date(fixedNow.getTime()),
    });

    assert.equal(
      await database().projectRole.count({ where: { projectId } }),
      3,
    );
    assert.equal(
      await database().projectRolePermission.count({ where: { projectId } }),
      24,
    );
    for (const expected of [
      { roleKey: "PROJECT_ADMIN", enabled: 8 },
      { roleKey: "MEMBER", enabled: 5 },
      { roleKey: "VIEWER", enabled: 2 },
    ] as const) {
      assert.equal(
        await database().projectRolePermission.count({
          where: { projectId, roleKey: expected.roleKey, enabled: true },
        }),
        expected.enabled,
      );
    }

    const adminSession = await createSession(adminId, generation);
    const memberSession = await createSession(memberId, generation);
    const viewerSession = await createSession(viewerId, generation);
    const materialToSession = new Map([
      [adminSession.material, adminSession.applicationSessionId],
      [memberSession.material, memberSession.applicationSessionId],
      [viewerSession.material, viewerSession.applicationSessionId],
    ]);
    const permissionAudit = new RecordingAuditPort();
    const route = createRouteFixture(materialToSession, permissionAudit);

    for (const expected of [
      [adminSession.material, "ROLE_PERMISSION_MANAGE", "PROJECT_ADMIN"],
      [memberSession.material, "REQUEST_CREATE", "MEMBER"],
      [viewerSession.material, "PROJECT_VIEW", "VIEWER"],
    ] as const) {
      const [material, operationKey, roleKey] = expected;
      const response = await route.GET(
        getRequest(projectId, operationKey, material),
        routeContext(projectId),
      );
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        projectId,
        roleKey,
        operationKey,
        enabled: true,
        version: 0,
      });
    }

    for (const expected of [
      [memberSession.material, "ROLE_PERMISSION_MANAGE"],
      [viewerSession.material, "REQUEST_CREATE"],
    ] as const) {
      const [material, operationKey] = expected;
      const response = await route.GET(
        getRequest(projectId, operationKey, material),
        routeContext(projectId),
      );
      assert.equal(response.status, 403);
      assert.deepEqual(await response.json(), {
        error: "ROLE_PERMISSION_ACCESS_DENIED",
      });
    }

    const changed = await route.PATCH(
      patchRequest(projectId, adminSession.material, {
        kind: "permission",
        roleKey: "MEMBER",
        operationKey: "REQUEST_CREATE",
        enabled: false,
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(changed.status, 200);
    assert.deepEqual(await changed.json(), {
      projectId,
      roleKey: "MEMBER",
      operationKey: "REQUEST_CREATE",
      enabled: false,
      version: 1,
    });
    assert.equal(permissionAudit.permissionEvents.length, 1);
    const permissionEvent = permissionAudit.permissionEvents[0];
    assert.ok(permissionEvent);
    assert.equal(permissionEvent.projectContext.projectId, projectId);
    assert.equal(permissionEvent.subjectId, "MEMBER:REQUEST_CREATE");
    assert.equal(permissionEvent.actorId, adminId);

    const memberAfterChange = await route.GET(
      getRequest(projectId, "REQUEST_CREATE", memberSession.material),
      routeContext(projectId),
    );
    assert.equal(memberAfterChange.status, 403);
    assert.deepEqual(await memberAfterChange.json(), {
      error: "ROLE_PERMISSION_ACCESS_DENIED",
    });
  },
);

test(
  "cross-Project reads and mutations return one safe denial",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const otherAdminId = nextId("other-admin");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    await insertUser(adminId);
    await insertUser(otherAdminId);
    fixtureProjects.add(projectA);
    fixtureProjects.add(projectB);
    const repository = projectRepository(new RecordingAuditPort());
    await repository.create(createProjectInput(projectA, adminId, Number(generation)));
    await repository.create(createProjectInput(projectB, otherAdminId, Number(generation)));
    const session = await createSession(adminId, generation);
    const materialToSession = new Map([[session.material, session.applicationSessionId]]);
    const route = createRouteFixture(materialToSession, new RecordingAuditPort());

    const readResponse = await route.GET(
      getRequest(projectB, "PROJECT_VIEW", session.material),
      routeContext(projectB),
    );
    assert.equal(readResponse.status, 403);
    assert.deepEqual(await readResponse.json(), {
      error: "ROLE_PERMISSION_ACCESS_DENIED",
    });

    const mutationResponse = await route.PATCH(
      patchRequest(projectB, session.material, {
        kind: "permission",
        roleKey: "MEMBER",
        operationKey: "REQUEST_CREATE",
        enabled: false,
        expectedVersion: 0,
      }),
      routeContext(projectB),
    );
    assert.equal(mutationResponse.status, 403);
    assert.deepEqual(await mutationResponse.json(), {
      error: "ROLE_PERMISSION_ACCESS_DENIED",
    });
    assert.equal(
      await database().projectRolePermission.count({
        where: {
          projectId: projectB,
          roleKey: "MEMBER",
          operationKey: "REQUEST_CREATE",
          enabled: true,
          version: 0,
        },
      }),
      1,
    );
  },
);

test(
  "non-Admin mutation is denied while an Admin can change a Membership role",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const memberId = nextId("member");
    const projectId = nextId("membership-project");
    await insertUser(adminId);
    await insertUser(memberId);
    fixtureProjects.add(projectId);
    const audit = new RecordingAuditPort();
    await projectRepository(audit).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    await membershipRepository(audit).create({
      projectContext: loadedRuntime().context.createProjectContext(projectId),
      actorKind: "USER",
      actorId: adminId,
      restoreGeneration: Number(generation),
      userId: memberId,
      roleKey: "MEMBER",
      safeMetadata: { source: "awop-02-03-role-permission-integration" },
      createdAt: new Date(fixedNow.getTime()),
    });
    const adminSession = await createSession(adminId, generation);
    const memberSession = await createSession(memberId, generation);
    const materialToSession = new Map([
      [adminSession.material, adminSession.applicationSessionId],
      [memberSession.material, memberSession.applicationSessionId],
    ]);
    const route = createRouteFixture(materialToSession, new RecordingAuditPort());

    const denied = await route.PATCH(
      patchRequest(projectId, memberSession.material, {
        kind: "role",
        userId: memberId,
        roleKey: "VIEWER",
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(denied.status, 403);

    const accepted = await route.PATCH(
      patchRequest(projectId, adminSession.material, {
        kind: "role",
        userId: memberId,
        roleKey: "VIEWER",
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(accepted.status, 200);
    assert.deepEqual(await accepted.json(), {
      projectId,
      userId: memberId,
      roleKey: "VIEWER",
      status: "ACTIVE",
      version: 1,
    });
    const membership = await database().membership.findUnique({
      where: { projectId_userId: { projectId, userId: memberId } },
    });
    assert.equal(membership?.roleKey, "VIEWER");
    assert.equal(membership?.version, 1);
  },
);

test(
  "last-Admin safety and stale versions reject without a side effect",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const projectId = nextId("safety-project");
    await insertUser(adminId);
    fixtureProjects.add(projectId);
    await projectRepository(new RecordingAuditPort()).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    const session = await createSession(adminId, generation);
    const materialToSession = new Map([[session.material, session.applicationSessionId]]);
    const route = createRouteFixture(materialToSession, new RecordingAuditPort());

    const safetyRejected = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "role",
        userId: adminId,
        roleKey: "MEMBER",
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(safetyRejected.status, 409);
    assert.deepEqual(await safetyRejected.json(), {
      error: "ROLE_PERMISSION_SAFETY_REJECTED",
    });
    const unchangedMembership = await database().membership.findUnique({
      where: { projectId_userId: { projectId, userId: adminId } },
    });
    assert.equal(unchangedMembership?.roleKey, "PROJECT_ADMIN");
    assert.equal(unchangedMembership?.version, 0);

    const permissionMutation = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "permission",
        roleKey: "MEMBER",
        operationKey: "REQUEST_CREATE",
        enabled: false,
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(permissionMutation.status, 200);

    const adminFloorRejected = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "permission",
        roleKey: "PROJECT_ADMIN",
        operationKey: "ROLE_PERMISSION_MANAGE",
        enabled: false,
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(adminFloorRejected.status, 409);
    assert.deepEqual(await adminFloorRejected.json(), {
      error: "ROLE_PERMISSION_SAFETY_REJECTED",
    });
    const unchangedAdminPermission =
      await database().projectRolePermission.findUnique({
        where: {
          projectId_roleKey_operationKey: {
            projectId,
            roleKey: "PROJECT_ADMIN",
            operationKey: "ROLE_PERMISSION_MANAGE",
          },
        },
      });
    assert.equal(unchangedAdminPermission?.enabled, true);
    assert.equal(unchangedAdminPermission?.version, 0);

    const staleMutation = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "permission",
        roleKey: "MEMBER",
        operationKey: "REQUEST_CREATE",
        enabled: true,
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(staleMutation.status, 409);
    assert.deepEqual(await staleMutation.json(), {
      error: "ROLE_PERMISSION_VERSION_CONFLICT",
    });
    const unchangedPermission = await database().projectRolePermission.findUnique({
      where: {
        projectId_roleKey_operationKey: {
          projectId,
          roleKey: "MEMBER",
          operationKey: "REQUEST_CREATE",
        },
      },
    });
    assert.equal(unchangedPermission?.enabled, false);
    assert.equal(unchangedPermission?.version, 1);
  },
);

test(
  "membership audit failure rolls back the Role update and does not leak details",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const memberId = nextId("member");
    const projectId = nextId("role-rollback-project");
    await insertUser(adminId);
    await insertUser(memberId);
    fixtureProjects.add(projectId);
    const audit = new RecordingAuditPort();
    await projectRepository(audit).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    await membershipRepository(audit).create({
      projectContext: loadedRuntime().context.createProjectContext(projectId),
      actorKind: "USER",
      actorId: adminId,
      restoreGeneration: Number(generation),
      userId: memberId,
      roleKey: "MEMBER",
      safeMetadata: { source: "awop-02-03-role-permission-integration" },
      createdAt: new Date(fixedNow.getTime()),
    });
    const adminSession = await createSession(adminId, generation);
    const materialToSession = new Map([
      [adminSession.material, adminSession.applicationSessionId],
    ]);
    const route = createRouteFixture(
      materialToSession,
      new RecordingAuditPort(),
      new FailingMembershipAuditPort(),
    );

    const response = await route.PATCH(
      patchRequest(projectId, adminSession.material, {
        kind: "role",
        userId: memberId,
        roleKey: "VIEWER",
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: "ROLE_PERMISSION_UNAVAILABLE",
    });
    const membership = await database().membership.findUnique({
      where: { projectId_userId: { projectId, userId: memberId } },
    });
    assert.equal(membership?.roleKey, "MEMBER");
    assert.equal(membership?.version, 0);
  },
);

test(
  "permission audit failure rolls back the mutation and does not leak details",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const projectId = nextId("rollback-project");
    await insertUser(adminId);
    fixtureProjects.add(projectId);
    await projectRepository(new RecordingAuditPort()).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    const session = await createSession(adminId, generation);
    const materialToSession = new Map([[session.material, session.applicationSessionId]]);
    const route = createRouteFixture(
      materialToSession,
      new FailingPermissionAuditPort(),
    );

    const response = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "permission",
        roleKey: "VIEWER",
        operationKey: "TASK_VIEW",
        enabled: false,
        expectedVersion: 0,
      }),
      routeContext(projectId),
    );
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: "ROLE_PERMISSION_UNAVAILABLE",
    });
    const permission = await database().projectRolePermission.findUnique({
      where: {
        projectId_roleKey_operationKey: {
          projectId,
          roleKey: "VIEWER",
          operationKey: "TASK_VIEW",
        },
      },
    });
    assert.equal(permission?.enabled, true);
    assert.equal(permission?.version, 0);
  },
);

test(
  "PATCH rejects CSRF failures and malformed or extra body fields safely",
  { skip: !integrationOptIn },
  async () => {
    const generation = await currentRestoreGeneration();
    const adminId = nextId("admin");
    const projectId = nextId("input-project");
    await insertUser(adminId);
    fixtureProjects.add(projectId);
    await projectRepository(new RecordingAuditPort()).create(
      createProjectInput(projectId, adminId, Number(generation)),
    );
    const session = await createSession(adminId, generation);
    const materialToSession = new Map([[session.material, session.applicationSessionId]]);
    const route = createRouteFixture(materialToSession, new RecordingAuditPort());

    const csrfFailure = await route.PATCH(
      new Request(
        `http://localhost/api/projects/${projectId}/roles`,
        {
          method: "PATCH",
          headers: sessionHeaders(session.material),
          body: JSON.stringify({
            kind: "permission",
            roleKey: "MEMBER",
            operationKey: "REQUEST_CREATE",
            enabled: false,
            expectedVersion: 0,
          }),
        },
      ),
      routeContext(projectId),
    );
    assert.equal(csrfFailure.status, 403);
    assert.deepEqual(await csrfFailure.json(), { error: "AUTH_CSRF_REJECTED" });

    const malformed = await route.PATCH(
      patchRequest(projectId, session.material, {
        kind: "permission",
        roleKey: "MEMBER",
        operationKey: "REQUEST_CREATE",
        enabled: false,
        expectedVersion: 0,
        unexpected: "rejected",
      }),
      routeContext(projectId),
    );
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), {
      error: "ROLE_PERMISSION_REQUEST_INVALID",
    });
  },
);

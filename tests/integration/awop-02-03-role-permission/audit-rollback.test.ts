// Scenario family extracted from the original suite.
import {
  assert,
  test,
  integrationOptIn,
  fixedNow,
  fixtureProjects,
  loadedRuntime,
  database,
  nextId,
  RecordingAuditPort,
  FailingPermissionAuditPort,
  FailingMembershipAuditPort,
  createRouteFixture,
  createProjectInput,
  insertUser,
  projectRepository,
  membershipRepository,
  currentRestoreGeneration,
  createSession,
  routeContext,
  patchRequest,
} from "./fixtures.js";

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

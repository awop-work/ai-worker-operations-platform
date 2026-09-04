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
  createRouteFixture,
  createProjectInput,
  insertUser,
  projectRepository,
  membershipRepository,
  currentRestoreGeneration,
  createSession,
  routeContext,
  getRequest,
  patchRequest,
} from "./fixtures.js";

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

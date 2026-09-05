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

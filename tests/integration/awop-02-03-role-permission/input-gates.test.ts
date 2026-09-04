// Scenario family extracted from the original suite.
import {
  assert,
  test,
  integrationOptIn,
  fixtureProjects,
  nextId,
  RecordingAuditPort,
  createRouteFixture,
  createProjectInput,
  insertUser,
  projectRepository,
  currentRestoreGeneration,
  createSession,
  sessionHeaders,
  routeContext,
  patchRequest,
} from "./fixtures.js";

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

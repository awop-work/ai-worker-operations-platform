// Scenario family extracted from the original suite.
import {
  assert,
  test,
  createProjectContext,
  createRequestApi,
  RequestApiError,
  REQUEST_API_STATE_TRANSITION_INVALID_CODE,
  REQUEST_API_VERSION_CONFLICT_CODE,
  createAuditEventStore,
  fixedNow,
  cloneDate,
  integrationOptIn,
  databaseConfigurationValid,
  databaseIntegrationAvailable,
  database,
  nextId,
  createFixtureRestoreGeneration,
  createDatabaseFixture,
  type Prisma,
  type AuditEventAppendInput,
  type AuditEventRecord,
} from "./fixtures.js";

test(
  "dedicated Request API integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test("D1 RestoreGeneration fixtures satisfy the shared safe-integer contract", () => {
  const generation = createFixtureRestoreGeneration();
  assert.equal(Number.isSafeInteger(Number(generation)), true);
});

test(
  "database Request API, Conversation, and Audit share Project scope",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createDatabaseFixture();
    const api = createRequestApi(database(), {
      now: () => cloneDate(fixedNow),
    });
    const context = createProjectContext(fixture.projectId);
    const requestId = nextId("request");
    const created = await api.create({
      projectContext: context,
      requesterUserId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      requestId,
    });
    assert.equal(created.status, "REQUEST_INTAKE");

    const message = await api.appendConversationMessage({
      projectContext: context,
      requestId,
      requesterUserId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      messageKind: "QUESTION",
      body: "Please clarify the requested result.",
      sequence: 0,
    });
    assert.equal(message.sequence, 0n);
    assert.equal(
      (await api.read({
        projectContext: context,
        requestId,
        requesterUserId: fixture.userId,
      }))?.requestId,
      requestId,
    );
    assert.equal(
      await api.read({
        projectContext: context,
        requestId,
        requesterUserId: "different-user",
      }),
      null,
    );

    await database().request.update({
      where: {
        projectId_requestId: { projectId: fixture.projectId, requestId },
      },
      data: { status: "AWAITING_REQUESTER_APPROVAL" },
    });
    const clarified = await api.transition({
      projectContext: context,
      requestId,
      requesterUserId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      expectedVersion: 0,
      toStatus: "CLARIFYING",
    });
    assert.equal(clarified.status, "CLARIFYING");
    const withdrawn = await api.withdraw({
      projectContext: context,
      requestId,
      requesterUserId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      expectedVersion: clarified.version,
    });
    assert.equal(withdrawn.status, "WITHDRAWN");
    await assert.rejects(
      () =>
        api.transition({
          projectContext: context,
          requestId,
          requesterUserId: fixture.userId,
          restoreGeneration: fixture.restoreGeneration,
          expectedVersion: withdrawn.version,
          toStatus: "CLARIFYING",
        }),
      (error: unknown) =>
        error instanceof RequestApiError &&
        error.code === REQUEST_API_STATE_TRANSITION_INVALID_CODE,
    );

    const auditEvents = await database().auditEvent.findMany({
      where: {
        projectId: fixture.projectId,
        subjectKind: "REQUEST",
        subjectId: requestId,
      },
      orderBy: { sequence: "asc" },
    });
    assert.equal(auditEvents.length, 3);
    assert.deepEqual(
      auditEvents.map((event) =>
        (event.safeMetadata as { requestAction: string }).requestAction,
      ),
      ["CREATE", "TRANSITION", "WITHDRAW"],
    );
  },
);

test(
  "concurrent Requester transitions accept at most one expected Version",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createDatabaseFixture();
    const api = createRequestApi(database(), {
      now: () => cloneDate(fixedNow),
    });
    const context = createProjectContext(fixture.projectId);
    const requestId = nextId("concurrent-request");
    await api.create({
      projectContext: context,
      requesterUserId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      requestId,
    });
    await database().request.update({
      where: {
        projectId_requestId: { projectId: fixture.projectId, requestId },
      },
      data: { status: "AWAITING_REQUESTER_APPROVAL" },
    });

    const results = await Promise.allSettled(
      [0, 1].map(() =>
        api.transition({
          projectContext: context,
          requestId,
          requesterUserId: fixture.userId,
          restoreGeneration: fixture.restoreGeneration,
          expectedVersion: 0,
          toStatus: "CLARIFYING",
        }),
      ),
    );
    assert.equal(
      results.filter((result) => result.status === "fulfilled").length,
      1,
    );
    const rejected = results.find((result) => result.status === "rejected");
    assert.ok(rejected);
    if (rejected.status !== "rejected") {
      throw new Error("A concurrent transition unexpectedly fulfilled.");
    }
    if (!(rejected.reason instanceof RequestApiError)) {
      throw new Error("A concurrent transition returned an unknown error.");
    }
    const rejectedCode = rejected.reason.code;
    assert.ok(
      rejectedCode === REQUEST_API_VERSION_CONFLICT_CODE ||
        rejectedCode === REQUEST_API_STATE_TRANSITION_INVALID_CODE,
    );
  },
);

test(
  "an Audit append failure rolls back the Request mutation",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createDatabaseFixture();
    const store = createAuditEventStore(database());
    const failingAudit = {
      append: async (
        transaction: Prisma.TransactionClient,
        input: AuditEventAppendInput,
      ): Promise<AuditEventRecord> => {
        const event = await store.append(transaction, input);
        throw new Error(`intentional audit failure ${event.sequence}`);
      },
    };
    const api = createRequestApi(database(), {
      now: () => cloneDate(fixedNow),
      auditAppendPort: failingAudit,
    });
    const context = createProjectContext(fixture.projectId);
    const requestId = nextId("rollback-request");
    await assert.rejects(() =>
      api.create({
        projectContext: context,
        requesterUserId: fixture.userId,
        restoreGeneration: fixture.restoreGeneration,
        requestId,
      }),
    );
    assert.equal(
      await database().request.findUnique({
        where: {
          projectId_requestId: { projectId: fixture.projectId, requestId },
        },
      }),
      null,
    );
    assert.equal(
      await database().auditEvent.findFirst({
        where: {
          projectId: fixture.projectId,
          subjectKind: "REQUEST",
          subjectId: requestId,
        },
      }),
      null,
    );
  },
);

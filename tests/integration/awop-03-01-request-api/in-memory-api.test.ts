// Scenario family extracted from the original suite.
import {
  assert,
  test,
  createProjectContext,
  fixedNow,
  createHarness,
  routeRequest,
  projectContext,
  requestContext,
  jsonBody,
  requestIdFrom,
} from "./fixtures.js";

test("Requester can create and read only their pre-approval Request", async () => {
  const harness = createHarness();
  const material = harness.addPrincipal("requester-create");
  const created = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const createdBody = await jsonBody(created);
  assert.equal(createdBody.status, "REQUEST_INTAKE");
  const requestId = requestIdFrom(createdBody);
  assert.equal(requestId, "generated-request");

  const read = await harness.item.GET(
    routeRequest(
      material,
      "GET",
      harness.projectId,
      requestId,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(read.status, 200);
  const body = await jsonBody(read);
  assert.equal(body.requesterUserId, "requester-create");
  assert.equal(body.version, 0);
});

test("other users, admins, and other Projects receive the same not-found response", async () => {
  const harness = createHarness();
  const ownerMaterial = harness.addPrincipal("requester-owner");
  const created = await harness.collection.POST(
    routeRequest(
      ownerMaterial,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const requestId = requestIdFrom(await jsonBody(created));

  const denied = [];
  for (const material of [
    harness.addPrincipal("requester-other"),
    harness.addPrincipal("requester-admin", "PROJECT_ADMIN"),
  ]) {
    const response = await harness.item.GET(
      routeRequest(
        material,
        "GET",
        harness.projectId,
        requestId,
      ),
      requestContext(harness.projectId, requestId),
    );
    denied.push({ status: response.status, body: await jsonBody(response) });
  }
  const crossProject = await harness.item.GET(
    routeRequest(
      ownerMaterial,
      "GET",
      harness.otherProjectId,
      requestId,
    ),
    requestContext(harness.otherProjectId, requestId),
  );
  denied.push({ status: crossProject.status, body: await jsonBody(crossProject) });

  assert.deepEqual(denied, [
    { status: 404, body: { error: "REQUEST_NOT_FOUND" } },
    { status: 404, body: { error: "REQUEST_NOT_FOUND" } },
    { status: 404, body: { error: "REQUEST_NOT_FOUND" } },
  ]);
});

test("public IDs are server-owned and cross-Project ID guesses have no existence signal", async () => {
  const harness = createHarness();
  const material = harness.addPrincipal("caller-id-owner");
  const callerRequestId = "caller-specified-request";

  await harness.api.create({
    projectContext: createProjectContext(harness.otherProjectId),
    requesterUserId: "caller-id-owner",
    restoreGeneration: 0n,
    requestId: callerRequestId,
  });

  const crossProjectRead = await harness.item.GET(
    routeRequest(material, "GET", harness.projectId, callerRequestId),
    requestContext(harness.projectId, callerRequestId),
  );
  const absentRead = await harness.item.GET(
    routeRequest(material, "GET", harness.projectId, "caller-specified-absent"),
    requestContext(harness.projectId, "caller-specified-absent"),
  );
  const readGuessResponses = await Promise.all(
    [crossProjectRead, absentRead].map(async (response) => ({
      status: response.status,
      body: await jsonBody(response),
    })),
  );
  assert.deepEqual(readGuessResponses, [
    { status: 404, body: { error: "REQUEST_NOT_FOUND" } },
    { status: 404, body: { error: "REQUEST_NOT_FOUND" } },
  ]);

  const crossProjectGuess = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      { requestId: callerRequestId },
      true,
    ),
    projectContext(harness.projectId),
  );
  const absentIdGuess = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      { requestId: "caller-specified-absent" },
      true,
    ),
    projectContext(harness.projectId),
  );
  const guessResponses = await Promise.all(
    [crossProjectGuess, absentIdGuess].map(async (response) => ({
      status: response.status,
      body: await jsonBody(response),
    })),
  );
  assert.deepEqual(
    guessResponses,
    [
      {
        status: 400,
        body: { error: "REQUEST_REQUEST_INVALID" },
      },
      {
        status: 400,
        body: { error: "REQUEST_REQUEST_INVALID" },
      },
    ],
  );

  const created = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const requestId = requestIdFrom(await jsonBody(created));

  const callerMessageId = await harness.conversation.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      requestId,
      {
        messageKind: "QUESTION",
        body: "A caller-chosen message ID must be rejected.",
        conversationMessageId: "caller-specified-message",
      },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(callerMessageId.status, 400);
  assert.deepEqual(await jsonBody(callerMessageId), {
    error: "REQUEST_REQUEST_INVALID",
  });

  const generatedMessage = await harness.conversation.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      requestId,
      { messageKind: "QUESTION", body: "Use the generated message ID." },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(generatedMessage.status, 201);
  assert.equal(
    (await jsonBody(generatedMessage)).conversationMessageId,
    "generated-message",
  );
});

test("PROJECT_VIEW reads remain available when REQUEST_CREATE is disabled", async () => {
  const harness = createHarness();
  const material = harness.addPrincipal("read-only-requester");
  const created = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const requestId = requestIdFrom(await jsonBody(created));

  const appended = await harness.conversation.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      requestId,
      { messageKind: "QUESTION", body: "Private message" },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(appended.status, 201);
  harness.setRequestCreateEnabled("read-only-requester", false);

  const requestRead = await harness.item.GET(
    routeRequest(material, "GET", harness.projectId, requestId),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(requestRead.status, 200);

  const conversationRead = await harness.conversation.GET(
    routeRequest(material, "GET", harness.projectId, requestId),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(conversationRead.status, 200);
  assert.equal(
    (await jsonBody(conversationRead)).messages instanceof Array,
    true,
  );

  const deniedMutation = await harness.conversation.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      requestId,
      { messageKind: "ANSWER", body: "A disabled requester cannot answer." },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(deniedMutation.status, 404);
  assert.deepEqual(await jsonBody(deniedMutation), {
    error: "REQUEST_NOT_FOUND",
  });
});

test("Conversation remains requester-only and does not expose a generic Project list", async () => {
  const harness = createHarness();
  const ownerMaterial = harness.addPrincipal("conversation-owner");
  const created = await harness.collection.POST(
    routeRequest(
      ownerMaterial,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const requestId = requestIdFrom(await jsonBody(created));

  const message = await harness.conversation.POST(
    routeRequest(
      ownerMaterial,
      "POST",
      harness.projectId,
      requestId,
      { messageKind: "QUESTION", body: "What is the expected result?" },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(message.status, 201);
  assert.equal((await jsonBody(message)).sequence, "0");

  const history = await harness.conversation.GET(
    routeRequest(
      ownerMaterial,
      "GET",
      harness.projectId,
      requestId,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(history.status, 200);
  assert.deepEqual((await jsonBody(history)).messages, [
    {
      conversationMessageId: "generated-message",
      requestId,
      authorUserId: "conversation-owner",
      sequence: "0",
      messageKind: "QUESTION",
      body: "What is the expected result?",
      createdAt: fixedNow.toISOString(),
    },
  ]);

  const otherUser = await harness.conversation.GET(
    routeRequest(
      harness.addPrincipal("conversation-other"),
      "GET",
      harness.projectId,
      requestId,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(otherUser.status, 404);
  assert.deepEqual(await jsonBody(otherUser), {
    error: "REQUEST_NOT_FOUND",
  });
});

test("state changes carry expected Version, stale updates conflict, and withdrawal is terminal", async () => {
  const harness = createHarness();
  const material = harness.addPrincipal("requester-state");
  const created = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      {},
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(created.status, 201);
  const requestId = requestIdFrom(await jsonBody(created));
  harness.repository.seedAwaiting(harness.projectId, requestId);

  const clarified = await harness.item.PATCH(
    routeRequest(
      material,
      "PATCH",
      harness.projectId,
      requestId,
      { expectedVersion: 0, toStatus: "CLARIFYING" },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(clarified.status, 200);
  assert.equal((await jsonBody(clarified)).version, 1);

  const stale = await harness.item.PATCH(
    routeRequest(
      material,
      "PATCH",
      harness.projectId,
      requestId,
      { expectedVersion: 0, toStatus: "CLARIFYING" },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(stale.status, 409);
  assert.deepEqual(await jsonBody(stale), {
    error: "REQUEST_VERSION_CONFLICT",
  });

  const withdrawn = await harness.item.DELETE(
    routeRequest(
      material,
      "DELETE",
      harness.projectId,
      requestId,
      { expectedVersion: 1 },
      true,
    ),
    requestContext(harness.projectId, requestId),
  );
  assert.equal(withdrawn.status, 200);
  assert.equal((await jsonBody(withdrawn)).status, "WITHDRAWN");

  for (const toStatus of ["CLARIFYING", "APPROVED"]) {
    const afterWithdrawal = await harness.item.PATCH(
      routeRequest(
        material,
        "PATCH",
        harness.projectId,
        requestId,
        { expectedVersion: 2, toStatus },
        true,
      ),
      requestContext(harness.projectId, requestId),
    );
    assert.equal(afterWithdrawal.status, 409);
    assert.deepEqual(await jsonBody(afterWithdrawal), {
      error: "REQUEST_STATE_CONFLICT",
    });
  }

  const auditActions = harness.audits.events.map((event) =>
    (event.safeMetadata as { requestAction: string }).requestAction,
  );
  assert.deepEqual(auditActions, ["CREATE", "TRANSITION", "WITHDRAW"]);
});

test("mutations require CSRF and reject unknown body fields", async () => {
  const harness = createHarness();
  const material = harness.addPrincipal("requester-csrf");
  const missingCsrf = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      { requestId: "request-csrf" },
      false,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(missingCsrf.status, 403);
  assert.deepEqual(await jsonBody(missingCsrf), {
    error: "AUTH_CSRF_REJECTED",
  });

  const unknownField = await harness.collection.POST(
    routeRequest(
      material,
      "POST",
      harness.projectId,
      undefined,
      { requestId: "request-csrf", requesterUserId: "forged" },
      true,
    ),
    projectContext(harness.projectId),
  );
  assert.equal(unknownField.status, 400);
  assert.deepEqual(await jsonBody(unknownField), {
    error: "REQUEST_REQUEST_INVALID",
  });
});

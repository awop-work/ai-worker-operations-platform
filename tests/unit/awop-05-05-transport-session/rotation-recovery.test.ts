// Scenario family extracted from the original suite.
import {
  assert,
  test,
  RunnerTransportError,
  RUNNER_ID,
  CURRENT_CREDENTIAL,
  REPLACEMENT_CREDENTIAL,
  ROTATION_HANDLE,
  deferred,
  createAuthorityFixture,
  authorityInspectInput,
  authorityVerifyInput,
  authorityFinalizeInput,
  authorityTerminalInput,
  transportError,
} from "./fixtures.js";

test("verifyReplacement returns a PREPARED handle and keeps the rotation journal non-secret", async () => {
  const fixture = createAuthorityFixture();

  const decision = await fixture.adapter.verifyReplacement(
    authorityVerifyInput(),
  );

  assert.deepEqual(decision, {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  });
  assert.equal(fixture.client.requests.length, 1);
  assert.equal(fixture.client.requests[0]?.operation, "verifyReplacement");
  assert.equal(fixture.client.requests[0]?.requestId.length, 36);

  const record = fixture.store.readActive(RUNNER_ID);
  assert.ok(record);
  assert.deepEqual(Object.keys(record).sort(), [
    "abortRequestId",
    "controlServerOrigin",
    "finalizeRequestId",
    "phase",
    "resolveRequestId",
    "restoreGeneration",
    "rotationHandle",
    "runnerId",
    "status",
    "verifyRequestId",
  ]);
  assert.equal(record.rotationHandle, ROTATION_HANDLE);
  assert.equal(record.phase, "PREPARED");
  assert.equal(record.status, "ACTIVE");
  assert.equal(Object.isFrozen(record), true);
  assert.equal("metadata" in record, false);
  assert.equal("currentCredential" in record, false);
  assert.equal("replacementCredential" in record, false);
  assert.deepEqual(
    fixture.client.requests.map((request) => request.operation),
    ["verifyReplacement"],
  );
});

test("verifyReplacement propagates terminal authority loss without creating a rotation", async () => {
  const fixture = createAuthorityFixture();
  fixture.client.verifyResponse = { status: "PROJECT_PERMISSION_LOST" };

  const decision = await fixture.adapter.verifyReplacement(
    authorityVerifyInput(),
  );

  assert.deepEqual(decision, { status: "PROJECT_PERMISSION_LOST" });
  assert.equal(fixture.store.readActive(RUNNER_ID), undefined);
  assert.equal(fixture.client.requests.length, 1);
});

test("reconnected PREPARED currentness routes a saved replacement to Finalize and the old value to abort", async () => {
  const prepared = createAuthorityFixture();
  await prepared.adapter.verifyReplacement(authorityVerifyInput());

  const recovered = createAuthorityFixture({
    client: prepared.client,
    rotationStore: prepared.store,
  });
  recovered.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };

  const currentness = await recovered.adapter.inspect(
    authorityInspectInput(REPLACEMENT_CREDENTIAL),
  );
  assert.equal(currentness.rotationHandle, ROTATION_HANDLE);
  assert.equal(currentness.phase, "PREPARED");
  assert.equal(
    await recovered.adapter.finalizeCredentialRevocation(
      authorityFinalizeInput(),
    ),
    true,
  );
  assert.equal(
    recovered.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    1,
  );
  assert.equal(
    recovered.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    0,
  );
  assert.equal(recovered.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "FINALIZED");

  const oldValue = createAuthorityFixture();
  await oldValue.adapter.verifyReplacement(authorityVerifyInput());
  oldValue.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "old-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };
  const oldCurrentness = await oldValue.adapter.inspect(
    authorityInspectInput(CURRENT_CREDENTIAL),
  );
  assert.equal(oldCurrentness.phase, "PREPARED");
  assert.equal(
    await oldValue.adapter.abortCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    oldValue.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    0,
  );
  const abortRequest = oldValue.client.requests.find(
    (request) => request.operation === "abortCredentialRotation",
  );
  assert.ok(abortRequest);
  assert.deepEqual(Object.keys(abortRequest.input as object).sort(), [
    "binding",
    "restoreGeneration",
    "rotationHandle",
  ]);
  assert.equal(
    await oldValue.adapter.abortCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    oldValue.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    1,
  );
  assert.equal(oldValue.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "ABORTED");
});

test("reconnected PENDING_FINALIZE currentness permits only terminal resolution", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PENDING_FINALIZE",
  };

  const currentness = await fixture.adapter.inspect(
    authorityInspectInput(REPLACEMENT_CREDENTIAL),
  );
  assert.equal(currentness.phase, "PENDING_FINALIZE");
  assert.equal(
    await fixture.adapter.abortCredentialRotation(authorityTerminalInput()),
    false,
  );
  assert.equal(
    await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    0,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "resolveCredentialRotation",
    ).length,
    1,
  );
  assert.equal(
    await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "resolveCredentialRotation",
    ).length,
    1,
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "RESOLVED");
});

test("does not regress an active PENDING_FINALIZE rotation to PREPARED", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PENDING_FINALIZE",
  };
  await fixture.adapter.inspect(authorityInspectInput(REPLACEMENT_CREDENTIAL));
  fixture.client.verifyResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };

  await assert.rejects(
    () => fixture.adapter.verifyReplacement(authorityVerifyInput()),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(
    fixture.store.readActive(RUNNER_ID)?.phase,
    "PENDING_FINALIZE",
  );
});

test("expiry, missing item, and permanent authority loss resolve PENDING_FINALIZE by handle", async () => {
  const cases: ReadonlyArray<{
    name: string;
    credential: string | undefined;
    response: Record<string, unknown>;
  }> = [
    {
      name: "expired replacement",
      credential: REPLACEMENT_CREDENTIAL,
      response: {
        status: "CURRENT",
        metadata: { revision: "expired-fixture" },
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
    {
      name: "missing Keychain item",
      credential: undefined,
      response: {
        status: "CURRENT",
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
    {
      name: "permanent authority loss",
      credential: undefined,
      response: {
        status: "REVOKED",
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
  ];

  for (const rotationCase of cases) {
    const fixture = createAuthorityFixture();
    await fixture.adapter.verifyReplacement(authorityVerifyInput());
    fixture.client.inspectResponse = rotationCase.response;

    const currentness = await fixture.adapter.inspect(
      authorityInspectInput(rotationCase.credential),
    );
    assert.equal(currentness.rotationHandle, ROTATION_HANDLE, rotationCase.name);
    assert.equal(currentness.phase, "PENDING_FINALIZE", rotationCase.name);
    assert.equal(
      await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
      true,
      rotationCase.name,
    );
    assert.equal(
      fixture.client.requests.filter(
        (request) => request.operation === "finalizeCredentialRevocation",
      ).length,
      0,
      rotationCase.name,
    );
    assert.equal(
      fixture.client.requests.filter(
        (request) => request.operation === "resolveCredentialRotation",
      ).length,
      1,
      rotationCase.name,
    );
    assert.equal(
      fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status,
      "RESOLVED",
      rotationCase.name,
    );
  }
});

test("Finalize ACK loss replays the same handle and request ID idempotently", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.queue(
    "finalizeCredentialRevocation",
    new Error("synthetic finalize ACK loss"),
    true,
  );

  await assert.rejects(
    () => fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "CREDENTIAL_UNAVAILABLE");
      assert.doesNotMatch(error.message, /synthetic finalize ACK loss/u);
      return true;
    },
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "ACTIVE");

  assert.equal(
    await fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    true,
  );
  const finalizeRequests = fixture.client.requests.filter(
    (request) => request.operation === "finalizeCredentialRevocation",
  );
  assert.equal(finalizeRequests.length, 2);
  assert.equal(finalizeRequests[0]?.requestId, finalizeRequests[1]?.requestId);
  assert.equal(
    (finalizeRequests[0]?.input as { rotationHandle: string }).rotationHandle,
    ROTATION_HANDLE,
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "FINALIZED");

  assert.equal(
    await fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    2,
  );
});

test("authority timeout rejects within the adapter deadline and never leaves an active rotation", async () => {
  const fixture = createAuthorityFixture({ networkDeadlineMs: 10 });
  fixture.client.hang = true;
  const startedAt = Date.now();

  await assert.rejects(
    () => fixture.adapter.verifyReplacement(authorityVerifyInput()),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );

  assert.ok(Date.now() - startedAt < 1_000);
  assert.equal(fixture.client.abortedRequests, 1);
  assert.equal(fixture.store.readActive(RUNNER_ID), undefined);
});

test("concurrent verifyReplacement calls share one flight and retries reuse one active rotation", async () => {
  const fixture = createAuthorityFixture();
  const gate = deferred<void>();
  fixture.client.requestGate = gate.promise;

  const first = fixture.adapter.verifyReplacement(authorityVerifyInput());
  await new Promise<void>((resolve) => setImmediate(resolve));
  const second = fixture.adapter.verifyReplacement(authorityVerifyInput());
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "verifyReplacement",
    ).length,
    1,
  );

  gate.resolve(undefined);
  const [firstDecision, secondDecision] = await Promise.all([first, second]);
  assert.deepEqual(firstDecision, secondDecision);
  assert.equal(fixture.store.readActive(RUNNER_ID)?.rotationHandle, ROTATION_HANDLE);

  const retry = await fixture.adapter.verifyReplacement(authorityVerifyInput());
  assert.equal(retry.rotationHandle, ROTATION_HANDLE);
  const verifyRequests = fixture.client.requests.filter(
    (request) => request.operation === "verifyReplacement",
  );
  assert.equal(verifyRequests.length, 2);
  assert.equal(verifyRequests[0]?.requestId, verifyRequests[1]?.requestId);
  assert.equal(
    fixture.store.readActive(RUNNER_ID)?.status,
    "ACTIVE",
  );
});

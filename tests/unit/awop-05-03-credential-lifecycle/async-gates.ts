// Credential lifecycle scenario family.
import {
  assert,
  test,
  BINDING,
  CURRENT,
  REPLACEMENT,
  EXPIRES_AT,
  RENEWAL_BOUNDARY,
  deferred,
  metadata,
  FakeStore,
  FakeAuthority,
  lifecycle,
} from "./fixtures.js";

test("async inspect waits for the Authority ACK before becoming available", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const inspectGate = deferred<void>();
  const inspectStarted = deferred<void>();
  authority.inspectGate = inspectGate.promise;
  authority.onInspectStarted = () => inspectStarted.resolve(undefined);
  const runner = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );

  let settled = false;
  const resultPromise = runner.inspect(0).then((result) => {
    settled = true;
    return result;
  });
  await inspectStarted.promise;
  await Promise.resolve();

  assert.equal(settled, false);
  assert.equal(runner.state, "PAUSED");
  assert.deepEqual(store.operations, ["get"]);

  inspectGate.resolve(undefined);
  const result = await resultPromise;
  assert.equal(result.status, "AVAILABLE");
  assert.equal(settled, true);
});

test("async renewal waits for verify and Finalize ACKs before Keychain follow-up and availability", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const verifyGate = deferred<void>();
  const verifyStarted = deferred<void>();
  const finalizationGate = deferred<void>();
  const finalizationStarted = deferred<void>();
  authority.verifyReplacementGate = verifyGate.promise;
  authority.onVerifyReplacementStarted = () => verifyStarted.resolve(undefined);
  authority.finalizationGate = finalizationGate.promise;
  authority.onFinalizationStarted = () => finalizationStarted.resolve(undefined);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  const resultPromise = runner.renew(input);
  await verifyStarted.promise;
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(store.value, CURRENT);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(runner.state, "PAUSED");

  verifyGate.resolve(undefined);
  await finalizationStarted.promise;
  assert.deepEqual(store.operations, ["get", "update"]);
  assert.equal(store.value, REPLACEMENT);
  assert.equal(runner.state, "PAUSED");

  let settled = false;
  void resultPromise.then(() => {
    settled = true;
  });
  await Promise.resolve();
  assert.equal(settled, false);

  finalizationGate.resolve(undefined);
  const result = await resultPromise;
  assert.equal(result.outcome, "RENEWED");
  assert.equal(result.status, "AVAILABLE");
});

test("rejected async Authority ACKs fail closed without exposing values or running later operations", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.verifyReplacementFailure = new Error("authority unavailable");
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const result = await runner.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });

  assert.deepEqual(result, {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, CURRENT);
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(JSON.stringify(result).includes(CURRENT), false);
  assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
});

test("a rejected async Finalize ACK keeps the replacement pending and unavailable", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.finalizationFailure = new Error("finalize unavailable");
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const result = await runner.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });

  assert.deepEqual(result, {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(runner.state, "PAUSED");
  assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
});

test("async terminal resolution waits for its ACK before leaving the safe boundary", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  const resolutionGate = deferred<void>();
  const resolutionStarted = deferred<void>();
  authority.resolutionGate = resolutionGate.promise;
  authority.onResolutionStarted = () => resolutionStarted.resolve(undefined);
  const runner = lifecycle(store, authority, EXPIRES_AT);

  let settled = false;
  const resultPromise = runner.inspect(0).then((result) => {
    settled = true;
    return result;
  });
  await resolutionStarted.promise;
  await Promise.resolve();

  assert.equal(settled, false);
  assert.equal(runner.state, "PAUSED");
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(authority.resolutionInputs.length, 1);

  resolutionGate.resolve(undefined);
  const result = await resultPromise;
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_EXPIRED");
  assert.equal(result.reauthenticationRequired, true);
});

test("a delayed inspect cannot commit after renewal has entered Finalize", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const inspectGate = deferred<void>();
  const inspectStarted = deferred<void>();
  const finalizationGate = deferred<void>();
  const finalizationStarted = deferred<void>();
  authority.inspectGate = inspectGate.promise;
  authority.onInspectStarted = () => inspectStarted.resolve(undefined);
  authority.finalizationGate = finalizationGate.promise;
  authority.onFinalizationStarted = () => finalizationStarted.resolve(undefined);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = { metadata: metadata(REPLACEMENT), restoreGeneration: 0 };

  const renewalPromise = runner.renew(input);
  await inspectStarted.promise;
  let inspectSettled = false;
  const inspectPromise = runner.inspect(0).then((result) => {
    inspectSettled = true;
    return result;
  });

  inspectGate.resolve(undefined);
  await finalizationStarted.promise;
  await Promise.resolve();

  assert.equal(inspectSettled, false);
  assert.equal(runner.state, "PAUSED");
  assert.deepEqual(store.operations, ["get", "update"]);
  assert.equal(authority.finalizationInputs.length, 1);

  finalizationGate.resolve(undefined);
  const [renewal, inspected] = await Promise.all([renewalPromise, inspectPromise]);
  assert.equal(renewal.outcome, "RENEWED");
  assert.equal(inspected.status, "AVAILABLE");
  assert.equal(authority.finalizationInputs.length, 1);
  assert.deepEqual(store.operations, ["get", "update", "get"]);
});

test("concurrent renewals share one instance operation and one rotation", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const finalizationGate = deferred<void>();
  const finalizationStarted = deferred<void>();
  authority.finalizationGate = finalizationGate.promise;
  authority.onFinalizationStarted = () => finalizationStarted.resolve(undefined);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = { metadata: metadata(REPLACEMENT), restoreGeneration: 0 };

  const firstPromise = runner.renew(input);
  await finalizationStarted.promise;
  const secondPromise = runner.renew(input);
  await Promise.resolve();

  assert.deepEqual(store.operations, ["get", "update"]);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(runner.state, "PAUSED");

  finalizationGate.resolve(undefined);
  const [first, second] = await Promise.all([firstPromise, secondPromise]);
  assert.deepEqual(second, first);
  assert.equal(first.outcome, "RENEWED");
  assert.equal(authority.finalizationInputs.length, 1);
  assert.deepEqual(store.operations, ["get", "update"]);
});

test("a queued renewal validates malformed input before the available no-op", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const inspectGate = deferred<void>();
  const inspectStarted = deferred<void>();
  authority.inspectGate = inspectGate.promise;
  authority.onInspectStarted = () => inspectStarted.resolve(undefined);
  const runner = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );

  const inspectPromise = runner.inspect(0);
  await inspectStarted.promise;
  const renewalPromise = runner.renew({
    metadata: { value: "not-a-credential" },
    restoreGeneration: 0,
  });

  inspectGate.resolve(undefined);
  const [inspected, renewal] = await Promise.all([
    inspectPromise,
    renewalPromise,
  ]);

  assert.equal(inspected.status, "AVAILABLE");
  assert.deepEqual(renewal, {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(runner.state, "PAUSED");
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(authority.finalizationInputs.length, 0);
});

test("reauthentication waits for renewal Finalize and does not rewrite the replacement", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const finalizationGate = deferred<void>();
  const finalizationStarted = deferred<void>();
  authority.finalizationGate = finalizationGate.promise;
  authority.onFinalizationStarted = () => {
    authority.replacementRotationHandlePresent = false;
    finalizationStarted.resolve(undefined);
  };
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  const renewalPromise = runner.renew(input);
  await finalizationStarted.promise;
  const reauthenticationPromise = runner.reauthenticate(input);
  await Promise.resolve();

  assert.deepEqual(store.operations, ["get", "update"]);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(runner.state, "PAUSED");

  finalizationGate.resolve(undefined);
  const [renewal, reauthentication] = await Promise.all([
    renewalPromise,
    reauthenticationPromise,
  ]);
  assert.equal(renewal.outcome, "RENEWED");
  assert.equal(reauthentication.outcome, "REAUTHENTICATED");
  assert.equal(reauthentication.runnerId, BINDING.runnerId);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.deepEqual(store.operations, ["get", "update", "get"]);
});

test("timeout and cancellation rejection stay unavailable without exposing Authority errors", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const timeoutError = {
    code: "AUTHORITY_TIMEOUT",
    credential: CURRENT,
    networkPayload: REPLACEMENT,
  };
  authority.verifyReplacementFailure = timeoutError;
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const timeout = await runner.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });
  assert.equal(timeout.outcome, "NOT_RENEWED");
  assert.equal(timeout.status, "PAUSED");
  assert.equal(timeout.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(runner.state, "PAUSED");
  assert.equal(store.value, CURRENT);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(JSON.stringify(timeout).includes("AUTHORITY_TIMEOUT"), false);
  assert.equal(JSON.stringify(timeout).includes(CURRENT), false);
  assert.equal(JSON.stringify(timeout).includes(REPLACEMENT), false);

  authority.verifyReplacementFailure = new DOMException(
    "authority request cancelled",
    "AbortError",
  );
  const cancellation = await runner.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });
  assert.equal(cancellation.outcome, "NOT_RENEWED");
  assert.equal(cancellation.status, "PAUSED");
  assert.equal(cancellation.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(store.value, CURRENT);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(JSON.stringify(cancellation).includes("AbortError"), false);
  assert.equal(JSON.stringify(cancellation).includes(CURRENT), false);
  assert.equal(JSON.stringify(cancellation).includes(REPLACEMENT), false);
});

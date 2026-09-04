// Credential lifecycle scenario family.
import {
  assert,
  test,
  BINDING,
  CURRENT,
  REPLACEMENT,
  ROTATION_HANDLE,
  EXPIRES_AT,
  RENEWAL_BOUNDARY,
  metadata,
  FakeStore,
  FakeAuthority,
  lifecycle,
} from "./fixtures.js";

test("old Keychain credential is rejected when authority reports the current credential", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.current = REPLACEMENT;
  const result = await lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z")).inspect(0);
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
  assert.deepEqual(store.operations, ["get"]);
});

test("renewal verifies the replacement and atomically updates the Keychain without auto-resume", async () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  const authority = new FakeAuthority(timeline);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const result = await runner.renew({ metadata: metadata(REPLACEMENT, new Date("2026-01-24T00:00:00.000Z")), restoreGeneration: 0 });
  assert.deepEqual(result, {
    outcome: "RENEWED",
    automaticResume: false,
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update"]);
  assert.deepEqual(timeline, [
    "store.get",
    "authority.inspect",
    "authority.verifyReplacement",
    "store.update",
    "authority.finalizeCredentialRevocation",
  ]);
});

test("renewal does not request old Credential revocation when Keychain update fails", async () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  store.updateFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  };
  const authority = new FakeAuthority(timeline);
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
  assert.deepEqual(store.operations, ["get", "update"]);
  assert.deepEqual(timeline, [
    "store.get",
    "authority.inspect",
    "authority.verifyReplacement",
    "store.update",
    "authority.abortCredentialRotation",
  ]);
});

test("a PREPARED rotation is aborted after a Keychain failure and permits a fresh renewal", async () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  store.updateFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  };
  const authority = new FakeAuthority(timeline);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  const first = await runner.renew(input);
  assert.equal(first.outcome, "NOT_RENEWED");
  assert.equal(first.status, "PAUSED");
  assert.equal(first.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(store.value, CURRENT);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(authority.abortInputs.length, 1);
  assert.deepEqual(Object.keys(authority.abortInputs[0] ?? {}).sort(), [
    "binding",
    "restoreGeneration",
    "rotationHandle",
  ]);
  assert.equal("currentCredential" in (authority.abortInputs[0] ?? {}), false);

  const second = await runner.renew(input);
  assert.equal(second.outcome, "RENEWED");
  assert.equal(second.status, "AVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.equal(authority.abortInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.deepEqual(timeline, [
    "store.get",
    "authority.inspect",
    "authority.verifyReplacement",
    "store.update",
    "authority.abortCredentialRotation",
    "store.get",
    "authority.inspect",
    "authority.verifyReplacement",
    "store.update",
    "authority.finalizeCredentialRevocation",
  ]);
});

test("a failed PREPARED abort is retried with the same handle before fresh renewal", async () => {
  const store = new FakeStore();
  store.updateFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  };
  const authority = new FakeAuthority();
  authority.abortDecision = false;
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  assert.equal((await runner.renew(input)).outcome, "NOT_RENEWED");
  assert.equal(authority.abortInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(store.value, CURRENT);

  const retry = await runner.renew(input);
  assert.equal(retry.outcome, "RENEWED");
  assert.equal(authority.abortInputs.length, 2);
  assert.deepEqual(
    authority.abortInputs.map((request) => request.rotationHandle),
    [ROTATION_HANDLE, ROTATION_HANDLE],
  );
  assert.equal(authority.finalizationInputs.length, 1);
});

test("a recreated PREPARED rotation finalizes when Keychain holds the replacement", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PREPARED";
  authority.pendingReplacementCredential = REPLACEMENT;

  const recreated = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  const result = await recreated.inspect(0);

  assert.deepEqual(result, {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(authority.abortInputs.length, 0);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(authority.finalizationInputs[0]?.rotationHandle, ROTATION_HANDLE);
  assert.equal(authority.finalizationInputs[0]?.currentCredential, REPLACEMENT);
  assert.equal(store.value, REPLACEMENT);
  assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
});

test("a recreated lifecycle aborts PREPARED before allowing the old credential to renew", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PREPARED";
  authority.pendingReplacementCredential = REPLACEMENT;
  const recreated = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const inspected = await recreated.inspect(0);
  assert.deepEqual(inspected, {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: true,
    reauthenticationRequired: false,
  });
  assert.equal(authority.abortInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(store.value, CURRENT);

  const renewed = await recreated.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });
  assert.equal(renewed.outcome, "RENEWED");
  assert.equal(authority.finalizationInputs.length, 1);
});

test("renewal remains paused after revocation failure and retries only the pending request", async () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  const authority = new FakeAuthority(timeline);
  authority.revocationDecision = false;
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  assert.deepEqual(await runner.renew(input), {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(await runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });

  assert.deepEqual(await runner.renew(input), {
    outcome: "RENEWED",
    automaticResume: false,
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update", "get", "get"]);
  assert.deepEqual(timeline, [
    "store.get",
    "authority.inspect",
    "authority.verifyReplacement",
    "store.update",
    "authority.finalizeCredentialRevocation",
    "store.get",
    "authority.inspect",
    "store.get",
    "authority.inspect",
    "authority.finalizeCredentialRevocation",
  ]);
});

test("renewal requires a valid server rotation handle before updating Keychain", async () => {
  const cases: ReadonlyArray<{
    present: boolean;
    value: unknown;
  }> = [
    { present: false, value: undefined },
    { present: true, value: undefined },
    { present: true, value: " " },
    { present: true, value: { handle: ROTATION_HANDLE } },
    { present: true, value: REPLACEMENT },
  ];

  for (const rotationHandle of cases) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementRotationHandlePresent = rotationHandle.present;
    authority.replacementRotationHandle = rotationHandle.value;
    const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);

    const result = await runner.renew({
      metadata: metadata(REPLACEMENT),
      restoreGeneration: 0,
    });

    assert.equal(result.outcome, "NOT_RENEWED");
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_UNAVAILABLE");
    assert.equal(store.value, CURRENT);
    assert.deepEqual(store.operations, ["get"]);
    assert.equal(authority.finalizationInputs.length, 0);
  }
});

test("a recreated lifecycle finalizes a durable rotation using the Keychain replacement", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;

  const recreated = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  const result = await recreated.inspect(0);

  assert.deepEqual(result, {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(authority.finalizationInputs.length, 1);
  const [finalization] = authority.finalizationInputs;
  assert.ok(finalization);
  assert.deepEqual(Object.keys(finalization).sort(), [
    "binding",
    "currentCredential",
    "restoreGeneration",
    "rotationHandle",
  ]);
  assert.equal(finalization.rotationHandle, ROTATION_HANDLE);
  assert.equal(finalization.currentCredential, REPLACEMENT);
  assert.equal(finalization.restoreGeneration, 0);
  assert.equal("replacementCredential" in finalization, false);
  assert.equal("metadata" in finalization, false);
});

test("a restarted finalization failure remains paused and retries the same handle", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.revocationDecision = false;

  const firstRestart = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  assert.deepEqual(await firstRestart.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });

  const nextLifecycle = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  assert.deepEqual(await nextLifecycle.inspect(0), {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(authority.finalizationInputs.length, 2);
  assert.deepEqual(
    authority.finalizationInputs.map((input) => input.rotationHandle),
    [ROTATION_HANDLE, ROTATION_HANDLE],
  );
});

test("a lost Finalize ACK is recovered with the same handle after active rotation disappears", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.finalizationAckLoss = true;
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  const first = await runner.renew(input);
  assert.deepEqual(first, {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.equal(authority.pendingRotationPresent, false);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(runner.state, "PAUSED");

  const recovered = await runner.inspect(0);
  assert.equal(recovered.status, "AVAILABLE");
  assert.equal(recovered.runnerId, BINDING.runnerId);
  assert.equal(recovered.reauthenticationRequired, false);
  assert.equal(authority.finalizationInputs.length, 2);
  assert.deepEqual(
    authority.finalizationInputs.map((request) => request.rotationHandle),
    [ROTATION_HANDLE, ROTATION_HANDLE],
  );
  assert.deepEqual(
    authority.finalizationInputs.map((request) => request.currentCredential),
    [REPLACEMENT, REPLACEMENT],
  );
  assert.equal(JSON.stringify(recovered).includes(REPLACEMENT), false);
});

test("an expired PENDING_FINALIZE replacement uses terminal resolution before PAUSED reauthentication", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  const runner = lifecycle(store, authority, EXPIRES_AT);

  const result = await runner.inspect(0);
  assert.deepEqual(result, {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_EXPIRED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(authority.resolutionInputs.length, 1);
  assert.deepEqual(Object.keys(authority.resolutionInputs[0] ?? {}).sort(), [
    "binding",
    "restoreGeneration",
    "rotationHandle",
  ]);
  assert.equal("currentCredential" in (authority.resolutionInputs[0] ?? {}), false);
  assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
});

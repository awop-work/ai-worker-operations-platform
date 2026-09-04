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

test("a missing PENDING_FINALIZE Keychain item uses terminal resolution without a replacement input", async () => {
  const store = new FakeStore();
  store.value = undefined;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  const result = await runner.inspect(0);
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_NOT_FOUND");
  assert.equal(result.reauthenticationRequired, true);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(authority.resolutionInputs.length, 1);
  assert.equal(store.value, undefined);
});

test("permanent authority loss during PENDING_FINALIZE resolves the rotation before reauthentication", async () => {
  for (const status of [
    "REVOKED",
    "PROJECT_PERMISSION_LOST",
    "GENERATION_MISMATCH",
  ] as const) {
    const store = new FakeStore();
    store.value = REPLACEMENT;
    const authority = new FakeAuthority();
    authority.status = status;
    authority.pendingRotationPresent = true;
    authority.pendingRotationPhase = "PENDING_FINALIZE";
    const runner = lifecycle(
      store,
      authority,
      new Date("2026-01-10T00:00:00.000Z"),
    );

    const result = await runner.inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
    assert.equal(result.reauthenticationRequired, true);
    assert.equal(authority.finalizationInputs.length, 0);
    assert.equal(authority.resolutionInputs.length, 1);
  }
});

test("terminal resolution retries the same handle idempotently and never makes the lifecycle available", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  authority.resolutionDecision = false;
  const runner = lifecycle(store, authority, EXPIRES_AT);

  const first = await runner.inspect(0);
  assert.equal(first.status, "PAUSED");
  assert.equal(first.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(first.reauthenticationRequired, false);
  assert.equal(authority.resolutionInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);

  const second = await runner.inspect(0);
  assert.deepEqual(second, {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_EXPIRED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
  assert.equal(authority.resolutionInputs.length, 2);
  assert.deepEqual(
    authority.resolutionInputs.map((input) => input.rotationHandle),
    [ROTATION_HANDLE, ROTATION_HANDLE],
  );
  assert.equal((await runner.authorizeOperation("TASK", 0)).accepted, false);
});

test("a PENDING_FINALIZE expiry discovered during retry resolves instead of finalizing", async () => {
  const now = new Date(RENEWAL_BOUNDARY);
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.revocationDecision = false;
  const runner = lifecycle(store, authority, now);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  assert.equal((await runner.renew(input)).outcome, "NOT_RENEWED");
  assert.equal(authority.finalizationInputs.length, 1);
  now.setTime(EXPIRES_AT.getTime());

  const retry = await runner.renew(input);
  assert.equal(retry.outcome, "NOT_RENEWED");
  assert.equal(retry.status, "PAUSED");
  assert.equal(retry.reasonCode, "CREDENTIAL_EXPIRED");
  assert.equal(retry.reauthenticationRequired, true);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(authority.resolutionInputs.length, 1);
});

test("recovery fails closed for an absent or invalid handle and mismatched Keychain credential", async () => {
  const cases: ReadonlyArray<{
    handlePresent: boolean;
    handle: unknown;
    pendingCredential: string;
    reasonCode: "CREDENTIAL_UNAVAILABLE" | "CREDENTIAL_REVOKED";
  }> = [
    {
      handlePresent: true,
      handle: undefined,
      pendingCredential: REPLACEMENT,
      reasonCode: "CREDENTIAL_UNAVAILABLE",
    },
    {
      handlePresent: true,
      handle: " ",
      pendingCredential: REPLACEMENT,
      reasonCode: "CREDENTIAL_UNAVAILABLE",
    },
    {
      handlePresent: true,
      handle: ROTATION_HANDLE,
      pendingCredential: CURRENT,
      reasonCode: "CREDENTIAL_REVOKED",
    },
  ];

  for (const recovery of cases) {
    const store = new FakeStore();
    store.value = REPLACEMENT;
    const authority = new FakeAuthority();
    authority.pendingRotationPresent = true;
    authority.pendingRotationHandlePresent = recovery.handlePresent;
    authority.pendingRotationHandle = recovery.handle;
    authority.pendingReplacementCredential = recovery.pendingCredential;
    const runner = lifecycle(
      store,
      authority,
      new Date("2026-01-25T00:00:00.000Z"),
    );

    const result = await runner.inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, recovery.reasonCode);
    assert.equal(authority.finalizationInputs.length, 0);
    assert.equal(store.value, REPLACEMENT);
  }
});

test("renewal uses Authority metadata when caller metadata dates are altered", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const result = await runner.renew({
    metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.equal(result.outcome, "RENEWED");
  assert.equal(result.status, "AVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update"]);
});

test("renewal fails closed when Authority replacement metadata is missing or mismatched", async () => {
  for (const replacementMetadata of [undefined, metadata(CURRENT)] as const) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementMetadata = replacementMetadata;
    const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
    const result = await runner.renew({
      metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
      restoreGeneration: 0,
    });

    assert.equal(result.outcome, "NOT_RENEWED");
    assert.equal(result.status, "PAUSED");
    assert.equal(
      result.reasonCode,
      replacementMetadata === undefined
        ? "CREDENTIAL_UNAVAILABLE"
        : "CREDENTIAL_REVOKED",
    );
    assert.equal(store.value, CURRENT);
    assert.deepEqual(store.operations, ["get"]);
    assert.equal(runner.state, "PAUSED");
  }
});

test("reauthentication keeps the Runner ID and never migrates or resumes automatically", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  authority.status = "CURRENT";
  const result = await runner.reauthenticate({ metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 0 });
  assert.deepEqual(result, {
    outcome: "REAUTHENTICATED",
    runnerId: BINDING.runnerId,
    status: "AVAILABLE",
    automaticResume: false,
    automaticRunnerMigration: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.equal(runner.runnerId, BINDING.runnerId);
});

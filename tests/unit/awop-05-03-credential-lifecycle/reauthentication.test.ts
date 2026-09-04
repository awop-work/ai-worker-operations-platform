// Credential lifecycle scenario family.
import {
  assert,
  test,
  BINDING,
  CURRENT,
  REPLACEMENT,
  ROTATION_HANDLE,
  metadata,
  FakeStore,
  FakeAuthority,
  lifecycle,
} from "./fixtures.js";

test("non-CURRENT reauthentication rejection commits a sticky PAUSED boundary", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const runner = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  assert.equal((await runner.inspect(0)).status, "AVAILABLE");
  authority.status = "REVOKED";

  const rejected = await runner.reauthenticate({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });
  assert.deepEqual(rejected, {
    outcome: "REAUTHENTICATION_REJECTED",
    runnerId: BINDING.runnerId,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_REVOKED",
    automaticResume: false,
    automaticRunnerMigration: false,
  });
  assert.equal(runner.state, "PAUSED");

  authority.status = "CURRENT";
  assert.deepEqual(await runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_REVOKED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
  assert.deepEqual(store.operations, ["get", "get"]);
});

test("reauthentication rejects an unfinished rotation before updating Keychain", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  const result = await runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.deepEqual(result, {
    outcome: "REAUTHENTICATION_REJECTED",
    runnerId: BINDING.runnerId,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    automaticResume: false,
    automaticRunnerMigration: false,
  });
  assert.equal(store.value, CURRENT);
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(runner.state, "PAUSED");
  assert.equal(JSON.stringify(result).includes(CURRENT), false);
  assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
});

test("reauthentication cannot bypass a pending rotation after lifecycle recreation", async () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.replacementRotationHandlePresent = false;

  const recreated = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  const result = await recreated.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.equal(result.outcome, "REAUTHENTICATION_REJECTED");
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get"]);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(recreated.state, "PAUSED");
});

test("reauthentication rejects malformed and credential-colliding rotation handles without exposing secrets", async () => {
  const cases: ReadonlyArray<unknown> = [
    undefined,
    "",
    " ",
    { handle: ROTATION_HANDLE },
    CURRENT,
    REPLACEMENT,
  ];

  for (const rotationHandle of cases) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementRotationHandle = rotationHandle;
    const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

    const result = await runner.reauthenticate({
      metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
      restoreGeneration: 0,
    });

    assert.equal(result.outcome, "REAUTHENTICATION_REJECTED");
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_UNAVAILABLE");
    assert.equal(store.value, CURRENT);
    assert.deepEqual(store.operations, ["get"]);
    assert.equal(authority.finalizationInputs.length, 0);
    assert.equal(JSON.stringify(result).includes(CURRENT), false);
    assert.equal(JSON.stringify(result).includes(REPLACEMENT), false);
  }
});

test("reauthentication succeeds without a rotation handle and does not finalize revocation", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  assert.equal((await runner.inspect(0)).status, "PAUSED");
  authority.status = "CURRENT";
  const result = await runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.deepEqual(result, {
    outcome: "REAUTHENTICATED",
    runnerId: BINDING.runnerId,
    status: "AVAILABLE",
    automaticResume: false,
    automaticRunnerMigration: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "get", "update"]);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(runner.runnerId, BINDING.runnerId);
});

test("reauthentication uses Authority metadata when caller metadata dates are altered", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  const result = await runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.equal(result.outcome, "REAUTHENTICATED");
  assert.equal(result.status, "AVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update"]);
});

test("reauthentication fails closed when Authority replacement metadata is missing or mismatched", async () => {
  for (const replacementMetadata of [undefined, metadata(CURRENT)] as const) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementRotationHandlePresent = false;
    authority.replacementMetadata = replacementMetadata;
    const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
    const result = await runner.reauthenticate({
      metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
      restoreGeneration: 0,
    });

    assert.equal(result.outcome, "REAUTHENTICATION_REJECTED");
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

test("missing Keychain item can be reauthenticated through save, while a failed authority remains paused", async () => {
  const store = new FakeStore();
  store.value = undefined;
  const authority = new FakeAuthority();
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  const result = await runner.reauthenticate({ metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 0 });
  assert.equal(result.outcome, "REAUTHENTICATED");
  assert.equal(result.runnerId, BINDING.runnerId);
  assert.deepEqual(store.operations, ["get", "save"]);

  authority.status = "GENERATION_MISMATCH";
  const rejected = await runner.reauthenticate({ metadata: metadata(CURRENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 1 });
  assert.equal(rejected.outcome, "REAUTHENTICATION_REJECTED");
  assert.equal(rejected.status, "PAUSED");
  assert.equal(rejected.reasonCode, "CREDENTIAL_REVOKED");
});

test("invalid lifecycle inputs fail closed without exposing input values", async () => {
  const runner = lifecycle(new FakeStore(), new FakeAuthority(), new Date("2026-01-10T00:00:00.000Z"));
  const result = await runner.renew({ metadata: { value: "not-a-credential" }, restoreGeneration: 0 });
  assert.equal(result.outcome, "NOT_RENEWED");
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_UNAVAILABLE");
});

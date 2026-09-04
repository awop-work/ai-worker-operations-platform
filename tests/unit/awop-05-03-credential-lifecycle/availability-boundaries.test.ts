// Credential lifecycle scenario family.
import {
  assert,
  test,
  BINDING,
  CURRENT,
  REPLACEMENT,
  EXPIRES_AT,
  RENEWAL_BOUNDARY,
  metadata,
  FakeStore,
  FakeAuthority,
  lifecycle,
} from "./fixtures.js";

test("expiry uses strict before/at/after boundaries and marks renewal at seven days", async () => {
  const authority = new FakeAuthority();
  const before = lifecycle(new FakeStore(), authority, new Date("2026-01-23T23:59:59.999Z"));
  assert.equal((await before.inspect(0)).status, "AVAILABLE");
  assert.equal((await before.inspect(0)).renewalRequired, false);

  const boundary = lifecycle(new FakeStore(), authority, RENEWAL_BOUNDARY);
  assert.equal((await boundary.inspect(0)).renewalRequired, true);

  const expired = lifecycle(new FakeStore(), authority, EXPIRES_AT);
  assert.deepEqual(await expired.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_EXPIRED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
});

test("revoked, deleted, permission-lost, and generation-mismatched authority results pause", async () => {
  for (const status of [
    "REVOKED",
    "RUNNER_DELETED",
    "PROJECT_PERMISSION_LOST",
    "GENERATION_MISMATCH",
  ] as const) {
    const authority = new FakeAuthority();
    authority.status = status;
    const result = await lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z")).inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
    assert.equal(result.reauthenticationRequired, true);
  }
});

test("all protected operation kinds are denied after authority revocation", async () => {
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  const runner = lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z"));
  for (const operation of ["TASK", "RESULT", "EVENT", "ARTIFACT", "GIT_OPERATION_REPORT"] as const) {
    const decision = await runner.authorizeOperation(operation, 0);
    assert.equal(decision.accepted, false);
    assert.equal(decision.operation, operation);
    assert.equal(decision.status, "PAUSED");
  }
});

test("a paused lifecycle does not resume when authority becomes current without reauthentication", async () => {
  const authority = new FakeAuthority();
  authority.status = "GENERATION_MISMATCH";
  const runner = lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z"));
  assert.equal((await runner.inspect(0)).status, "PAUSED");

  authority.status = "CURRENT";
  const stillPaused = await runner.authorizeOperation("TASK", 0);
  assert.equal(stillPaused.accepted, false);
  assert.equal(stillPaused.status, "PAUSED");
  assert.equal(stillPaused.reasonCode, "CREDENTIAL_REVOKED");
});

test("renewal stays paused after revocation conditions clear until reauthentication", async () => {
  for (const status of [
    "REVOKED",
    "RUNNER_DELETED",
    "PROJECT_PERMISSION_LOST",
    "GENERATION_MISMATCH",
  ] as const) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.status = status;
    const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

    assert.equal((await runner.inspect(0)).status, "PAUSED");
    authority.status = "CURRENT";

    const result = await runner.renew({
      metadata: metadata(REPLACEMENT),
      restoreGeneration: 0,
    });

    assert.deepEqual(result, {
      outcome: "NOT_RENEWED",
      status: "PAUSED",
      runnerId: BINDING.runnerId,
      reasonCode: "CREDENTIAL_REVOKED",
      renewalRequired: false,
      reauthenticationRequired: true,
    });
    assert.equal(store.value, CURRENT);
    assert.deepEqual(store.operations, ["get"]);
  }
});

test("temporary access denial can be retried after Keychain get recovers", async () => {
  const store = new FakeStore();
  store.getFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
  };
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  assert.deepEqual(await runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.deepEqual(await runner.inspect(0), {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.deepEqual(store.operations, ["get", "get"]);
});

test("temporary unavailable renewal update can be retried before expiry", async () => {
  const store = new FakeStore();
  store.updateFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  };
  const authority = new FakeAuthority();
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
  assert.equal(store.value, CURRENT);
  assert.deepEqual(await runner.renew(input), {
    outcome: "RENEWED",
    automaticResume: false,
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update", "get", "update"]);
});

test("a transient reauthentication failure does not clear a permanent reauthentication boundary", async () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  assert.equal((await runner.inspect(0)).reasonCode, "CREDENTIAL_REVOKED");

  authority.status = "CURRENT";
  store.getFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
  };
  const rejected = await runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
    restoreGeneration: 0,
  });
  assert.equal(rejected.outcome, "REAUTHENTICATION_REJECTED");
  assert.equal(rejected.reasonCode, "CREDENTIAL_ACCESS_DENIED");

  assert.deepEqual(await runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_REVOKED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
  assert.deepEqual(store.operations, ["get", "get"]);
});

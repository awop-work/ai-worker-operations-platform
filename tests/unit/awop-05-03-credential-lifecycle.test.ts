import assert from "node:assert/strict";
import test from "node:test";

import {
  parseServerIssuedRunnerBinding,
  type DeviceCredential,
} from "@/src/local-runner/credential-contract.js";
import {
  CredentialLifecycle,
  type CredentialAuthorityDecision,
  type CredentialLifecycleAuthority,
  type CredentialLifecycleStore,
} from "@/src/local-runner/credential-lifecycle.js";
import type {
  KeychainStoreGetResult,
  KeychainStoreOperationResult,
} from "@/src/local-runner/keychain-credential-store.js";

const BINDING = parseServerIssuedRunnerBinding({
  status: "registered",
  runnerId: "runner-lifecycle-1",
  ownerUserId: "owner-lifecycle-1",
  controlServerOrigin: "https://control.example.test",
});
const CURRENT = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const REPLACEMENT = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE";
const ROTATION_HANDLE = "rotation-handle-1";
const ISSUED_AT = new Date("2026-01-01T00:00:00.000Z");
const EXPIRES_AT = new Date("2026-01-31T00:00:00.000Z");
const RENEWAL_BOUNDARY = new Date("2026-01-24T00:00:00.000Z");

function metadata(value: string, issuedAt = ISSUED_AT): DeviceCredential {
  return { value, issuedAt, expiresAt: new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000) };
}

class FakeStore implements CredentialLifecycleStore {
  constructor(private readonly timeline: string[] = []) {}

  value: string | undefined = CURRENT;
  readonly operations: string[] = [];
  getFailure: Extract<KeychainStoreGetResult, { ok: false }> | undefined;
  updateFailure: Extract<KeychainStoreOperationResult, { ok: false }> | undefined;

  get(identity: unknown): KeychainStoreGetResult {
    assert.ok(identity);
    this.operations.push("get");
    this.timeline.push("store.get");
    const failure = this.getFailure;
    this.getFailure = undefined;
    if (failure !== undefined) {
      return failure;
    }
    return this.value === undefined
      ? { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_NOT_FOUND" }
      : { ok: true, status: "OK", value: this.value };
  }

  save(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    assert.ok(identity);
    this.operations.push("save");
    this.timeline.push("store.save");
    if (this.value !== undefined || typeof credential !== "string") {
      return { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_UNAVAILABLE" };
    }
    this.value = credential;
    return { ok: true, status: "OK" };
  }

  update(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    assert.ok(identity);
    this.operations.push("update");
    this.timeline.push("store.update");
    const failure = this.updateFailure;
    this.updateFailure = undefined;
    if (failure !== undefined) {
      return failure;
    }
    if (this.value === undefined || typeof credential !== "string") {
      return { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_NOT_FOUND" };
    }
    this.value = credential;
    return { ok: true, status: "OK" };
  }
}

class FakeAuthority implements CredentialLifecycleAuthority {
  constructor(private readonly timeline: string[] = []) {}

  status: CredentialAuthorityDecision["status"] = "CURRENT";
  current = CURRENT;
  replacementMetadata: DeviceCredential | undefined = metadata(REPLACEMENT);
  replacementRotationHandle: unknown = ROTATION_HANDLE;
  replacementRotationHandlePresent = true;
  replacementRotationPhase: unknown = "PREPARED";
  pendingRotationHandle: unknown = ROTATION_HANDLE;
  pendingRotationHandlePresent = true;
  pendingRotationPhase: unknown = "PENDING_FINALIZE";
  pendingRotationPresent = false;
  pendingReplacementCredential = REPLACEMENT;
  revocationDecision: boolean | undefined;
  abortDecision: boolean | undefined;
  resolutionDecision: boolean | undefined;
  readonly finalizationInputs: Parameters<
    CredentialLifecycleAuthority["finalizeCredentialRevocation"]
  >[0][] = [];
  readonly abortInputs: Parameters<
    CredentialLifecycleAuthority["abortCredentialRotation"]
  >[0][] = [];
  readonly resolutionInputs: Parameters<
    CredentialLifecycleAuthority["resolveCredentialRotation"]
  >[0][] = [];

  inspect(input: Parameters<CredentialLifecycleAuthority["inspect"]>[0]): CredentialAuthorityDecision {
    this.timeline.push("authority.inspect");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    const decision: CredentialAuthorityDecision = {
      status: this.status,
      metadata: metadata(
        this.pendingRotationPresent && this.pendingRotationPhase === "PENDING_FINALIZE"
          ? this.pendingReplacementCredential
          : this.current,
      ),
    };
    return this.pendingRotationPresent && this.pendingRotationHandlePresent
      ? {
          ...decision,
          rotationHandle: this.pendingRotationHandle,
          phase: this.pendingRotationPhase,
        }
      : decision;
  }

  verifyReplacement(
    input: Parameters<CredentialLifecycleAuthority["verifyReplacement"]>[0],
  ): CredentialAuthorityDecision {
    this.timeline.push("authority.verifyReplacement");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    if (this.status !== "CURRENT") {
      return { status: this.status };
    }
    const decision: CredentialAuthorityDecision = {
      status: "CURRENT",
      ...(this.replacementMetadata === undefined
        ? {}
        : { metadata: this.replacementMetadata }),
    };
    const rotationHandlePresent = this.pendingRotationPresent
      ? this.pendingRotationHandlePresent
      : this.replacementRotationHandlePresent;
    const rotationHandle = this.pendingRotationPresent
      ? this.pendingRotationHandle
      : this.replacementRotationHandle;
    return rotationHandlePresent
      ? {
          ...decision,
          rotationHandle,
          phase: this.pendingRotationPresent
            ? this.pendingRotationPhase
            : this.replacementRotationPhase,
        }
      : decision;
  }

  finalizeCredentialRevocation(
    input: Parameters<
      CredentialLifecycleAuthority["finalizeCredentialRevocation"]
    >[0],
  ): boolean {
    this.timeline.push("authority.finalizeCredentialRevocation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.currentCredential, REPLACEMENT);
    assert.equal(input.restoreGeneration, 0);
    this.finalizationInputs.push(input);
    this.pendingRotationPresent = true;
    this.pendingRotationHandle = input.rotationHandle;
    this.pendingRotationPhase = "PENDING_FINALIZE";
    const decision = this.revocationDecision;
    this.revocationDecision = undefined;
    const accepted = decision ?? true;
    if (accepted) {
      this.current = input.currentCredential;
      this.pendingRotationPresent = false;
    }
    return accepted;
  }

  abortCredentialRotation(
    input: Parameters<
      CredentialLifecycleAuthority["abortCredentialRotation"]
    >[0],
  ): boolean {
    this.timeline.push("authority.abortCredentialRotation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.restoreGeneration, 0);
    this.abortInputs.push(input);
    const decision = this.abortDecision;
    this.abortDecision = undefined;
    const accepted = decision ?? true;
    if (accepted) {
      this.pendingRotationPresent = false;
    }
    return accepted;
  }

  resolveCredentialRotation(
    input: Parameters<
      CredentialLifecycleAuthority["resolveCredentialRotation"]
    >[0],
  ): boolean {
    this.timeline.push("authority.resolveCredentialRotation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.restoreGeneration, 0);
    this.resolutionInputs.push(input);
    const decision = this.resolutionDecision;
    this.resolutionDecision = undefined;
    const accepted = decision ?? true;
    if (accepted) {
      this.pendingRotationPresent = false;
    }
    return accepted;
  }
}

function lifecycle(
  store: FakeStore,
  authority: FakeAuthority,
  now: Date,
): CredentialLifecycle {
  return new CredentialLifecycle({
    binding: BINDING,
    store,
    authority,
    now: () => now,
  });
}

test("expiry uses strict before/at/after boundaries and marks renewal at seven days", () => {
  const authority = new FakeAuthority();
  const before = lifecycle(new FakeStore(), authority, new Date("2026-01-23T23:59:59.999Z"));
  assert.equal(before.inspect(0).status, "AVAILABLE");
  assert.equal(before.inspect(0).renewalRequired, false);

  const boundary = lifecycle(new FakeStore(), authority, RENEWAL_BOUNDARY);
  assert.equal(boundary.inspect(0).renewalRequired, true);

  const expired = lifecycle(new FakeStore(), authority, EXPIRES_AT);
  assert.deepEqual(expired.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_EXPIRED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
});

test("revoked, deleted, permission-lost, and generation-mismatched authority results pause", () => {
  for (const status of [
    "REVOKED",
    "RUNNER_DELETED",
    "PROJECT_PERMISSION_LOST",
    "GENERATION_MISMATCH",
  ] as const) {
    const authority = new FakeAuthority();
    authority.status = status;
    const result = lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z")).inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
    assert.equal(result.reauthenticationRequired, true);
  }
});

test("all protected operation kinds are denied after authority revocation", () => {
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  const runner = lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z"));
  for (const operation of ["TASK", "RESULT", "EVENT", "ARTIFACT", "GIT_OPERATION_REPORT"] as const) {
    const decision = runner.authorizeOperation(operation, 0);
    assert.equal(decision.accepted, false);
    assert.equal(decision.operation, operation);
    assert.equal(decision.status, "PAUSED");
  }
});

test("a paused lifecycle does not resume when authority becomes current without reauthentication", () => {
  const authority = new FakeAuthority();
  authority.status = "GENERATION_MISMATCH";
  const runner = lifecycle(new FakeStore(), authority, new Date("2026-01-10T00:00:00.000Z"));
  assert.equal(runner.inspect(0).status, "PAUSED");

  authority.status = "CURRENT";
  const stillPaused = runner.authorizeOperation("TASK", 0);
  assert.equal(stillPaused.accepted, false);
  assert.equal(stillPaused.status, "PAUSED");
  assert.equal(stillPaused.reasonCode, "CREDENTIAL_REVOKED");
});

test("renewal stays paused after revocation conditions clear until reauthentication", () => {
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

    assert.equal(runner.inspect(0).status, "PAUSED");
    authority.status = "CURRENT";

    const result = runner.renew({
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

test("temporary access denial can be retried after Keychain get recovers", () => {
  const store = new FakeStore();
  store.getFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
  };
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  assert.deepEqual(runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.deepEqual(runner.inspect(0), {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.deepEqual(store.operations, ["get", "get"]);
});

test("temporary unavailable renewal update can be retried before expiry", () => {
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

  assert.deepEqual(runner.renew(input), {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, CURRENT);
  assert.deepEqual(runner.renew(input), {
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

test("a transient reauthentication failure does not clear a permanent reauthentication boundary", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  assert.equal(runner.inspect(0).reasonCode, "CREDENTIAL_REVOKED");

  authority.status = "CURRENT";
  store.getFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
  };
  const rejected = runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")),
    restoreGeneration: 0,
  });
  assert.equal(rejected.outcome, "REAUTHENTICATION_REJECTED");
  assert.equal(rejected.reasonCode, "CREDENTIAL_ACCESS_DENIED");

  assert.deepEqual(runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_REVOKED",
    renewalRequired: false,
    reauthenticationRequired: true,
  });
  assert.deepEqual(store.operations, ["get", "get"]);
});

test("old Keychain credential is rejected when authority reports the current credential", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.current = REPLACEMENT;
  const result = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z")).inspect(0);
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
  assert.deepEqual(store.operations, ["get"]);
});

test("renewal verifies the replacement and atomically updates the Keychain without auto-resume", () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  const authority = new FakeAuthority(timeline);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const result = runner.renew({ metadata: metadata(REPLACEMENT, new Date("2026-01-24T00:00:00.000Z")), restoreGeneration: 0 });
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

test("renewal does not request old Credential revocation when Keychain update fails", () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  store.updateFailure = {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  };
  const authority = new FakeAuthority(timeline);
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const result = runner.renew({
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

test("a PREPARED rotation is aborted after a Keychain failure and permits a fresh renewal", () => {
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

  const first = runner.renew(input);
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

  const second = runner.renew(input);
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

test("a failed PREPARED abort is retried with the same handle before fresh renewal", () => {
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

  assert.equal(runner.renew(input).outcome, "NOT_RENEWED");
  assert.equal(authority.abortInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(store.value, CURRENT);

  const retry = runner.renew(input);
  assert.equal(retry.outcome, "RENEWED");
  assert.equal(authority.abortInputs.length, 2);
  assert.deepEqual(
    authority.abortInputs.map((request) => request.rotationHandle),
    [ROTATION_HANDLE, ROTATION_HANDLE],
  );
  assert.equal(authority.finalizationInputs.length, 1);
});

test("a recreated lifecycle aborts PREPARED before allowing the old credential to renew", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PREPARED";
  authority.pendingReplacementCredential = CURRENT;
  const recreated = lifecycle(store, authority, RENEWAL_BOUNDARY);

  const inspected = recreated.inspect(0);
  assert.deepEqual(inspected, {
    status: "AVAILABLE",
    runnerId: BINDING.runnerId,
    renewalRequired: true,
    reauthenticationRequired: false,
  });
  assert.equal(authority.abortInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(store.value, CURRENT);

  const renewed = recreated.renew({
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  });
  assert.equal(renewed.outcome, "RENEWED");
  assert.equal(authority.finalizationInputs.length, 1);
});

test("renewal remains paused after revocation failure and retries only the pending request", () => {
  const timeline: string[] = [];
  const store = new FakeStore(timeline);
  const authority = new FakeAuthority(timeline);
  authority.revocationDecision = false;
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  assert.deepEqual(runner.renew(input), {
    outcome: "NOT_RENEWED",
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(runner.inspect(0), {
    status: "PAUSED",
    runnerId: BINDING.runnerId,
    reasonCode: "CREDENTIAL_UNAVAILABLE",
    renewalRequired: false,
    reauthenticationRequired: false,
  });

  assert.deepEqual(runner.renew(input), {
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

test("renewal requires a valid server rotation handle before updating Keychain", () => {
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

    const result = runner.renew({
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

test("a recreated lifecycle finalizes a durable rotation using the Keychain replacement", () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;

  const recreated = lifecycle(
    store,
    authority,
    new Date("2026-01-10T00:00:00.000Z"),
  );
  const result = recreated.inspect(0);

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

test("a restarted finalization failure remains paused and retries the same handle", () => {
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
  assert.deepEqual(firstRestart.inspect(0), {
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
  assert.deepEqual(nextLifecycle.inspect(0), {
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

test("an expired PENDING_FINALIZE replacement uses terminal resolution before PAUSED reauthentication", () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  const runner = lifecycle(store, authority, EXPIRES_AT);

  const result = runner.inspect(0);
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

test("a missing PENDING_FINALIZE Keychain item uses terminal resolution without a replacement input", () => {
  const store = new FakeStore();
  store.value = undefined;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  const result = runner.inspect(0);
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_NOT_FOUND");
  assert.equal(result.reauthenticationRequired, true);
  assert.equal(authority.finalizationInputs.length, 0);
  assert.equal(authority.resolutionInputs.length, 1);
  assert.equal(store.value, undefined);
});

test("permanent authority loss during PENDING_FINALIZE resolves the rotation before reauthentication", () => {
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

    const result = runner.inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, "CREDENTIAL_REVOKED");
    assert.equal(result.reauthenticationRequired, true);
    assert.equal(authority.finalizationInputs.length, 0);
    assert.equal(authority.resolutionInputs.length, 1);
  }
});

test("terminal resolution retries the same handle idempotently and never makes the lifecycle available", () => {
  const store = new FakeStore();
  store.value = REPLACEMENT;
  const authority = new FakeAuthority();
  authority.pendingRotationPresent = true;
  authority.pendingRotationPhase = "PENDING_FINALIZE";
  authority.resolutionDecision = false;
  const runner = lifecycle(store, authority, EXPIRES_AT);

  const first = runner.inspect(0);
  assert.equal(first.status, "PAUSED");
  assert.equal(first.reasonCode, "CREDENTIAL_UNAVAILABLE");
  assert.equal(first.reauthenticationRequired, false);
  assert.equal(authority.resolutionInputs.length, 1);
  assert.equal(authority.finalizationInputs.length, 0);

  const second = runner.inspect(0);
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
  assert.equal(runner.authorizeOperation("TASK", 0).accepted, false);
});

test("a PENDING_FINALIZE expiry discovered during retry resolves instead of finalizing", () => {
  const now = new Date(RENEWAL_BOUNDARY);
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.revocationDecision = false;
  const runner = lifecycle(store, authority, now);
  const input = {
    metadata: metadata(REPLACEMENT),
    restoreGeneration: 0,
  };

  assert.equal(runner.renew(input).outcome, "NOT_RENEWED");
  assert.equal(authority.finalizationInputs.length, 1);
  now.setTime(EXPIRES_AT.getTime());

  const retry = runner.renew(input);
  assert.equal(retry.outcome, "NOT_RENEWED");
  assert.equal(retry.status, "PAUSED");
  assert.equal(retry.reasonCode, "CREDENTIAL_EXPIRED");
  assert.equal(retry.reauthenticationRequired, true);
  assert.equal(authority.finalizationInputs.length, 1);
  assert.equal(authority.resolutionInputs.length, 1);
});

test("recovery fails closed for an absent or invalid handle and mismatched Keychain credential", () => {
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

    const result = runner.inspect(0);
    assert.equal(result.status, "PAUSED");
    assert.equal(result.reasonCode, recovery.reasonCode);
    assert.equal(authority.finalizationInputs.length, 0);
    assert.equal(store.value, REPLACEMENT);
  }
});

test("renewal uses Authority metadata when caller metadata dates are altered", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
  const result = runner.renew({
    metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.equal(result.outcome, "RENEWED");
  assert.equal(result.status, "AVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update"]);
});

test("renewal fails closed when Authority replacement metadata is missing or mismatched", () => {
  for (const replacementMetadata of [undefined, metadata(CURRENT)] as const) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementMetadata = replacementMetadata;
    const runner = lifecycle(store, authority, RENEWAL_BOUNDARY);
    const result = runner.renew({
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

test("reauthentication keeps the Runner ID and never migrates or resumes automatically", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  authority.status = "CURRENT";
  const result = runner.reauthenticate({ metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 0 });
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

test("reauthentication rejects an unfinished rotation before updating Keychain", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  const result = runner.reauthenticate({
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

test("reauthentication cannot bypass a pending rotation after lifecycle recreation", () => {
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
  const result = recreated.reauthenticate({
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

test("reauthentication rejects malformed and credential-colliding rotation handles without exposing secrets", () => {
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

    const result = runner.reauthenticate({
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

test("reauthentication succeeds without a rotation handle and does not finalize revocation", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.status = "REVOKED";
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));

  assert.equal(runner.inspect(0).status, "PAUSED");
  authority.status = "CURRENT";
  const result = runner.reauthenticate({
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

test("reauthentication uses Authority metadata when caller metadata dates are altered", () => {
  const store = new FakeStore();
  const authority = new FakeAuthority();
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  const result = runner.reauthenticate({
    metadata: metadata(REPLACEMENT, new Date("2024-01-01T00:00:00.000Z")),
    restoreGeneration: 0,
  });

  assert.equal(result.outcome, "REAUTHENTICATED");
  assert.equal(result.status, "AVAILABLE");
  assert.equal(store.value, REPLACEMENT);
  assert.deepEqual(store.operations, ["get", "update"]);
});

test("reauthentication fails closed when Authority replacement metadata is missing or mismatched", () => {
  for (const replacementMetadata of [undefined, metadata(CURRENT)] as const) {
    const store = new FakeStore();
    const authority = new FakeAuthority();
    authority.replacementRotationHandlePresent = false;
    authority.replacementMetadata = replacementMetadata;
    const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
    const result = runner.reauthenticate({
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

test("missing Keychain item can be reauthenticated through save, while a failed authority remains paused", () => {
  const store = new FakeStore();
  store.value = undefined;
  const authority = new FakeAuthority();
  authority.replacementRotationHandlePresent = false;
  const runner = lifecycle(store, authority, new Date("2026-01-10T00:00:00.000Z"));
  const result = runner.reauthenticate({ metadata: metadata(REPLACEMENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 0 });
  assert.equal(result.outcome, "REAUTHENTICATED");
  assert.equal(result.runnerId, BINDING.runnerId);
  assert.deepEqual(store.operations, ["get", "save"]);

  authority.status = "GENERATION_MISMATCH";
  const rejected = runner.reauthenticate({ metadata: metadata(CURRENT, new Date("2026-01-10T00:00:00.000Z")), restoreGeneration: 1 });
  assert.equal(rejected.outcome, "REAUTHENTICATION_REJECTED");
  assert.equal(rejected.status, "PAUSED");
  assert.equal(rejected.reasonCode, "CREDENTIAL_REVOKED");
});

test("invalid lifecycle inputs fail closed without exposing input values", () => {
  const runner = lifecycle(new FakeStore(), new FakeAuthority(), new Date("2026-01-10T00:00:00.000Z"));
  const result = runner.renew({ metadata: { value: "not-a-credential" }, restoreGeneration: 0 });
  assert.equal(result.outcome, "NOT_RENEWED");
  assert.equal(result.status, "PAUSED");
  assert.equal(result.reasonCode, "CREDENTIAL_UNAVAILABLE");
});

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

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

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
  inspectGate: Promise<void> | undefined = undefined;
  verifyReplacementGate: Promise<void> | undefined = undefined;
  finalizationGate: Promise<void> | undefined = undefined;
  abortGate: Promise<void> | undefined = undefined;
  resolutionGate: Promise<void> | undefined = undefined;
  inspectFailure: unknown = undefined;
  verifyReplacementFailure: unknown = undefined;
  finalizationFailure: unknown = undefined;
  abortFailure: unknown = undefined;
  resolutionFailure: unknown = undefined;
  onInspectStarted: (() => void) | undefined = undefined;
  onVerifyReplacementStarted: (() => void) | undefined = undefined;
  onFinalizationStarted: (() => void) | undefined = undefined;
  onAbortStarted: (() => void) | undefined = undefined;
  onResolutionStarted: (() => void) | undefined = undefined;
  readonly finalizationInputs: Parameters<
    CredentialLifecycleAuthority["finalizeCredentialRevocation"]
  >[0][] = [];
  readonly abortInputs: Parameters<
    CredentialLifecycleAuthority["abortCredentialRotation"]
  >[0][] = [];
  readonly resolutionInputs: Parameters<
    CredentialLifecycleAuthority["resolveCredentialRotation"]
  >[0][] = [];
  finalizationAckLoss = false;

  async inspect(
    input: Parameters<CredentialLifecycleAuthority["inspect"]>[0],
  ): Promise<CredentialAuthorityDecision> {
    this.timeline.push("authority.inspect");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    this.onInspectStarted?.();
    await this.inspectGate;
    if (this.inspectFailure !== undefined) {
      throw this.inspectFailure;
    }
    const decision: CredentialAuthorityDecision = {
      status: this.status,
      metadata: metadata(
        this.pendingRotationPresent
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

  async verifyReplacement(
    input: Parameters<CredentialLifecycleAuthority["verifyReplacement"]>[0],
  ): Promise<CredentialAuthorityDecision> {
    this.timeline.push("authority.verifyReplacement");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    this.onVerifyReplacementStarted?.();
    await this.verifyReplacementGate;
    if (this.verifyReplacementFailure !== undefined) {
      throw this.verifyReplacementFailure;
    }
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

  async finalizeCredentialRevocation(
    input: Parameters<
      CredentialLifecycleAuthority["finalizeCredentialRevocation"]
    >[0],
  ): Promise<boolean> {
    this.timeline.push("authority.finalizeCredentialRevocation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.currentCredential, REPLACEMENT);
    assert.equal(input.restoreGeneration, 0);
    this.finalizationInputs.push(input);
    this.onFinalizationStarted?.();
    await this.finalizationGate;
    if (this.finalizationFailure !== undefined) {
      throw this.finalizationFailure;
    }
    this.pendingRotationPresent = true;
    this.pendingRotationHandle = input.rotationHandle;
    this.pendingRotationPhase = "PENDING_FINALIZE";
    const decision = this.revocationDecision;
    this.revocationDecision = undefined;
    const accepted = decision ?? true;
    const loseAcknowledgement = this.finalizationAckLoss;
    this.finalizationAckLoss = false;
    if (accepted) {
      this.current = input.currentCredential;
      this.pendingRotationPresent = false;
    }
    if (accepted && loseAcknowledgement) {
      throw new Error("finalize acknowledgement lost");
    }
    return accepted;
  }

  async abortCredentialRotation(
    input: Parameters<
      CredentialLifecycleAuthority["abortCredentialRotation"]
    >[0],
  ): Promise<boolean> {
    this.timeline.push("authority.abortCredentialRotation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.restoreGeneration, 0);
    this.abortInputs.push(input);
    this.onAbortStarted?.();
    await this.abortGate;
    if (this.abortFailure !== undefined) {
      throw this.abortFailure;
    }
    const decision = this.abortDecision;
    this.abortDecision = undefined;
    const accepted = decision ?? true;
    if (accepted) {
      this.pendingRotationPresent = false;
    }
    return accepted;
  }

  async resolveCredentialRotation(
    input: Parameters<
      CredentialLifecycleAuthority["resolveCredentialRotation"]
    >[0],
  ): Promise<boolean> {
    this.timeline.push("authority.resolveCredentialRotation");
    assert.equal(input.binding.runnerId, BINDING.runnerId);
    assert.equal(input.rotationHandle, ROTATION_HANDLE);
    assert.equal(input.restoreGeneration, 0);
    this.resolutionInputs.push(input);
    this.onResolutionStarted?.();
    await this.resolutionGate;
    if (this.resolutionFailure !== undefined) {
      throw this.resolutionFailure;
    }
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

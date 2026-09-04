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

export { assert, test, parseServerIssuedRunnerBinding, CredentialLifecycle, BINDING, CURRENT, REPLACEMENT, ROTATION_HANDLE, ISSUED_AT, EXPIRES_AT, RENEWAL_BOUNDARY, deferred, metadata, FakeStore, FakeAuthority, lifecycle };
export type { DeviceCredential, CredentialAuthorityDecision, CredentialLifecycleAuthority, CredentialLifecycleStore, KeychainStoreGetResult, KeychainStoreOperationResult };

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  KEYCHAIN_ACCESS_POLICY,
  createKeychainItemIdentity,
  parseServerIssuedRunnerBinding,
} from "@/src/local-runner/credential-contract.js";
import {
  KEYCHAIN_OPERATION_OK,
  KeychainCredentialStore,
} from "@/src/local-runner/keychain-credential-store.js";
import type {
  NativeKeychainBridgeResult,
  NativeKeychainBridgeRunner,
  NativeKeychainRequest,
} from "@/src/local-runner/native/keychain-bridge.js";

const BINDING = parseServerIssuedRunnerBinding({
  status: "registered",
  runnerId: "runner-d3-synthetic",
  ownerUserId: "owner-d3-synthetic",
  controlServerOrigin: "https://control.example.test",
});
const IDENTITY = createKeychainItemIdentity(BINDING);
const OTHER_IDENTITY = createKeychainItemIdentity(
  parseServerIssuedRunnerBinding({
    status: "registered",
    runnerId: "runner-d3-other",
    ownerUserId: BINDING.ownerUserId,
    controlServerOrigin: BINDING.canonicalControlServerOrigin,
  }),
);
const CREDENTIAL_A = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const CREDENTIAL_B = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE";

type SyntheticFailure = "locked" | "interrupted" | "cleanup";
type SafeEvidenceStatus = "PASS" | "NOT_RUN" | "RELEASE_BLOCKER";
type SafeEvidence = Readonly<{
  schemaVersion: 1;
  status: SafeEvidenceStatus;
  reasonCode: string;
  cleanup: SafeEvidenceStatus;
}>;

function createSafeEvidence(
  status: SafeEvidenceStatus,
  reasonCode: string,
  cleanup: SafeEvidenceStatus,
): SafeEvidence {
  if (status === "PASS" && cleanup !== "PASS") {
    return Object.freeze({
      schemaVersion: 1,
      status: "RELEASE_BLOCKER",
      reasonCode: "CLEANUP_NOT_CONFIRMED",
      cleanup,
    });
  }
  return Object.freeze({
    schemaVersion: 1,
    status,
    reasonCode,
    cleanup,
  });
}

/**
 * A non-OS Runner used only for D3 preparation. It accepts the exact D1-R6
 * request union and keeps values in memory, so this test cannot touch a
 * user's Keychain or an existing credential.
 */
class SyntheticNativeKeychainRunner implements NativeKeychainBridgeRunner {
  readonly requests: NativeKeychainRequest[] = [];
  readonly #items = new Map<string, string>();
  failure: SyntheticFailure | undefined;

  run(request: NativeKeychainRequest): NativeKeychainBridgeResult {
    this.requests.push({ ...request });

    if (this.failure === "locked") {
      return { status: "access-denied" };
    }
    if (this.failure === "interrupted") {
      this.failure = undefined;
      return { status: "unavailable" };
    }
    if (this.failure === "cleanup" && request.operation === "delete") {
      return { status: "unavailable" };
    }

    const key = `${request.service}\u0000${request.account}`;
    if (request.operation === "save") {
      if (this.#items.has(key)) return { status: "unavailable" };
      this.#items.set(key, request.credential);
      return { status: "ok" };
    }
    if (request.operation === "get") {
      const value = this.#items.get(key);
      return value === undefined
        ? { status: "not-found" }
        : { status: "ok", value };
    }
    if (request.operation === "update") {
      if (!this.#items.has(key)) return { status: "not-found" };
      this.#items.set(key, request.credential);
      return { status: "ok" };
    }

    if (!this.#items.has(key)) return { status: "not-found" };
    this.#items.delete(key);
    return { status: "ok" };
  }

  hasItem(identity: { service: string; account: string }): boolean {
    return this.#items.has(`${identity.service}\u0000${identity.account}`);
  }
}

function store(runner: SyntheticNativeKeychainRunner): KeychainCredentialStore {
  return new KeychainCredentialStore(BINDING, KEYCHAIN_ACCESS_POLICY, runner);
}

function assertPaused(
  result: { ok: boolean; status: string; reasonCode?: string },
  reasonCode: string,
): void {
  assert.deepEqual(result, {
    ok: false,
    status: "PAUSED",
    reasonCode,
  });
}

function assertD1R6RequestShape(request: NativeKeychainRequest): void {
  assert.equal("keychainPath" in request, false);
  assert.equal("accessGroup" in request, false);
  assert.equal("applicationIdentifier" in request, false);
  assert.deepEqual(
    Object.keys(request).sort(),
    request.operation === "save" || request.operation === "update"
      ? ["account", "credential", "operation", "service"]
      : ["account", "operation", "service"],
  );
}

test("synthetic native Runner exercises D1-R6 CRUD and cleanup without an OS Keychain", () => {
  const runner = new SyntheticNativeKeychainRunner();
  const keychain = store(runner);

  assert.deepEqual(keychain.save(IDENTITY, CREDENTIAL_A), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.deepEqual(keychain.get(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
    value: CREDENTIAL_A,
  });
  assert.deepEqual(keychain.update(IDENTITY, CREDENTIAL_B), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.deepEqual(keychain.get(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
    value: CREDENTIAL_B,
  });
  assert.deepEqual(keychain.delete(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.equal(runner.hasItem(IDENTITY), false);
  assert.deepEqual(
    runner.requests.map(({ operation }) => operation),
    ["save", "get", "update", "get", "delete"],
  );
  for (const request of runner.requests) assertD1R6RequestShape(request);
});

test("synthetic interruption and cleanup failure preserve the prior item and fail closed", () => {
  const runner = new SyntheticNativeKeychainRunner();
  const keychain = store(runner);
  assert.equal(keychain.save(IDENTITY, CREDENTIAL_A).ok, true);

  runner.failure = "interrupted";
  assertPaused(keychain.update(IDENTITY, CREDENTIAL_B), "CREDENTIAL_UNAVAILABLE");
  assert.deepEqual(keychain.get(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
    value: CREDENTIAL_A,
  });

  runner.failure = "locked";
  assertPaused(keychain.get(IDENTITY), "CREDENTIAL_ACCESS_DENIED");

  runner.failure = "cleanup";
  assertPaused(keychain.delete(IDENTITY), "CREDENTIAL_UNAVAILABLE");
  assert.equal(runner.hasItem(IDENTITY), true);
  runner.failure = undefined;
  assert.equal(keychain.delete(IDENTITY).ok, true);
  assert.equal(runner.hasItem(IDENTITY), false);
});

test("missing, stale binding, and malformed credential inputs do not create side effects", () => {
  const runner = new SyntheticNativeKeychainRunner();
  const keychain = store(runner);

  assertPaused(keychain.get(IDENTITY), "CREDENTIAL_NOT_FOUND");
  assertPaused(keychain.update(IDENTITY, CREDENTIAL_B), "CREDENTIAL_NOT_FOUND");
  assertPaused(keychain.delete(IDENTITY), "CREDENTIAL_NOT_FOUND");
  assertPaused(keychain.save(IDENTITY, "revoked-credential"), "CREDENTIAL_UNAVAILABLE");
  assertPaused(keychain.delete(OTHER_IDENTITY), "CREDENTIAL_UNAVAILABLE");

  assert.equal(runner.requests.length, 3);
  assert.equal(runner.hasItem(IDENTITY), false);
});

test("the preparation gate records real macOS evidence as NOT_RUN and never as PASS", () => {
  const evidence = createSafeEvidence(
    "NOT_RUN",
    "REAL_MACOS_GATE_NOT_APPROVED",
    "NOT_RUN",
  );

  assert.deepEqual(evidence, {
    schemaVersion: 1,
    status: "NOT_RUN",
    reasonCode: "REAL_MACOS_GATE_NOT_APPROVED",
    cleanup: "NOT_RUN",
  });
  assert.notEqual(evidence.status, "PASS");
  assert.notEqual(evidence.cleanup, "PASS");

  assert.deepEqual(
    createSafeEvidence("PASS", "CRUD_CONFIRMED", "NOT_RUN"),
    {
      schemaVersion: 1,
      status: "RELEASE_BLOCKER",
      reasonCode: "CLEANUP_NOT_CONFIRMED",
      cleanup: "NOT_RUN",
    },
  );
});

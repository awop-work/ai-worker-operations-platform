import assert from "node:assert/strict";
import test from "node:test";

import {
  CREDENTIAL_BODY_BYTES,
  CREDENTIAL_MALFORMED,
  KEYCHAIN_ACCESS_DENIED,
  KEYCHAIN_LOCKED,
  KEYCHAIN_MISSING,
  KEYCHAIN_UNAVAILABLE,
  RUNNER_CREDENTIAL_ACCESS_POLICY,
  createKeychainItemIdentity,
  type KeychainAccessPolicy,
  type KeychainItemIdentity,
} from "@/src/local-runner/credential-contract.js";
import {
  KEYCHAIN_OPERATION_OK,
  KeychainCredentialBackendError,
  KeychainCredentialStore,
  OwnedKeychainCredentialBytes,
  type KeychainCredentialBackend,
  type KeychainCredentialMatch,
} from "@/src/local-runner/keychain-credential-store.js";

const IDENTITY = createKeychainItemIdentity({
  controlServerOrigin: "https://control.example.test",
  runnerId: "runner-server",
  ownerUserId: "owner-server",
});
const OTHER_IDENTITY = createKeychainItemIdentity({
  controlServerOrigin: "https://control.example.test",
  runnerId: "runner-other",
  ownerUserId: "owner-server",
});

function secret(fill: number): Uint8Array {
  return new Uint8Array(CREDENTIAL_BODY_BYTES).fill(fill);
}

function key(identity: KeychainItemIdentity): string {
  return `${identity.service}\u0000${identity.account}`;
}

class FakeKeychainBackend implements KeychainCredentialBackend {
  readonly records = new Map<string, Uint8Array[]>();
  readonly calls = {
    add: 0,
    copyMatching: 0,
    update: 0,
    delete: 0,
  };
  readonly receivedBytes: Uint8Array[] = [];
  readonly policies: KeychainAccessPolicy[] = [];
  failure:
    | "add-duplicate"
    | "copy-locked"
    | "copy-denied"
    | "update-failure"
    | "delete-failure"
    | undefined;

  add(
    identity: KeychainItemIdentity,
    secretBytes: Uint8Array,
    policy: KeychainAccessPolicy,
  ): void {
    this.calls.add += 1;
    this.receivedBytes.push(secretBytes);
    this.policies.push(policy);
    const recordKey = key(identity);
    if (this.failure === "add-duplicate" || this.records.has(recordKey)) {
      throw new KeychainCredentialBackendError(KEYCHAIN_UNAVAILABLE);
    }
    this.records.set(recordKey, [new Uint8Array(secretBytes)]);
  }

  copyMatching(
    identity: KeychainItemIdentity,
    policy: KeychainAccessPolicy,
  ): readonly KeychainCredentialMatch[] {
    this.calls.copyMatching += 1;
    this.policies.push(policy);
    if (this.failure === "copy-locked") {
      throw new KeychainCredentialBackendError(KEYCHAIN_LOCKED);
    }
    if (this.failure === "copy-denied") {
      throw new KeychainCredentialBackendError(KEYCHAIN_ACCESS_DENIED);
    }

    return (this.records.get(key(identity)) ?? []).map((secretBytes) => ({
      identity,
      secretBytes: new Uint8Array(secretBytes),
    }));
  }

  update(
    identity: KeychainItemIdentity,
    secretBytes: Uint8Array,
    policy: KeychainAccessPolicy,
  ): void {
    this.calls.update += 1;
    this.receivedBytes.push(secretBytes);
    this.policies.push(policy);
    if (this.failure === "update-failure") {
      throw new KeychainCredentialBackendError(KEYCHAIN_UNAVAILABLE);
    }
    const recordKey = key(identity);
    if (!this.records.has(recordKey)) {
      throw new KeychainCredentialBackendError(KEYCHAIN_MISSING);
    }
    this.records.set(recordKey, [new Uint8Array(secretBytes)]);
  }

  delete(identity: KeychainItemIdentity, policy: KeychainAccessPolicy): void {
    this.calls.delete += 1;
    this.policies.push(policy);
    if (this.failure === "delete-failure") {
      throw new KeychainCredentialBackendError(KEYCHAIN_UNAVAILABLE);
    }
    if (!this.records.delete(key(identity))) {
      throw new KeychainCredentialBackendError(KEYCHAIN_MISSING);
    }
  }
}

function assertFailure(
  result: { ok: boolean; reasonCode?: string; status?: string },
  reasonCode: string,
  status: string,
): void {
  assert.equal(result.ok, false);
  assert.equal(result.reasonCode, reasonCode);
  assert.equal(result.status, status);
  assert.deepEqual(Object.keys(result).sort(), ["ok", "reasonCode", "status"]);
}

test("save and get use the exact identity, fixed policy, and owned bytes", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);
  const original = secret(7);

  const saveResult = store.save(IDENTITY, original);
  assert.deepEqual(saveResult, { ok: true, status: KEYCHAIN_OPERATION_OK });
  assert.deepEqual([...original], [...secret(7)]);
  assert.deepEqual(backend.receivedBytes[0], new Uint8Array(CREDENTIAL_BODY_BYTES));
  assert.deepEqual(backend.policies[0], RUNNER_CREDENTIAL_ACCESS_POLICY);

  const getResult = store.get(IDENTITY);
  assert.equal(getResult.ok, true);
  if (!getResult.ok) {
    return;
  }
  assert.ok(getResult.value instanceof OwnedKeychainCredentialBytes);
  assert.deepEqual([...getResult.value], [...secret(7)]);
  assert.equal(getResult.value.isDisposed, false);
  getResult.value.dispose();
  assert.equal(getResult.value.isDisposed, true);
  assert.deepEqual([...getResult.value], [...new Uint8Array(CREDENTIAL_BODY_BYTES)]);
});

test("save rejects malformed bytes and duplicate add without update fallback", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);

  assertFailure(store.save(IDENTITY, new Uint8Array(1)), CREDENTIAL_MALFORMED, "REAUTH_REQUIRED");
  assert.equal(backend.calls.add, 0);

  assert.deepEqual(store.save(IDENTITY, secret(1)), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  const duplicate = store.save(IDENTITY, secret(2));
  assertFailure(duplicate, KEYCHAIN_UNAVAILABLE, "STOP_WAITING");
  assert.equal(backend.calls.update, 0);
  assert.deepEqual(backend.records.get(key(IDENTITY)), [secret(1)]);
});

test("get requires one exact match and never falls back to another identity", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);

  assertFailure(store.get(IDENTITY), KEYCHAIN_MISSING, "REAUTH_REQUIRED");
  backend.records.set(key(IDENTITY), [secret(3), secret(4)]);
  assertFailure(store.get(IDENTITY), KEYCHAIN_UNAVAILABLE, "STOP_WAITING");
  assertFailure(store.get(OTHER_IDENTITY), KEYCHAIN_MISSING, "REAUTH_REQUIRED");
  assert.equal(backend.records.get(key(OTHER_IDENTITY)), undefined);
});

test("update performs one atomic backend update after a single-match preflight", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);
  backend.records.set(key(IDENTITY), [secret(5)]);

  const result = store.update(IDENTITY, secret(6));
  assert.deepEqual(result, { ok: true, status: KEYCHAIN_OPERATION_OK });
  assert.equal(backend.calls.update, 1);
  assert.equal(backend.calls.add, 0);
  assert.equal(backend.calls.delete, 0);
  assert.deepEqual(backend.records.get(key(IDENTITY)), [secret(6)]);
  assert.deepEqual(backend.receivedBytes[0], new Uint8Array(CREDENTIAL_BODY_BYTES));

  backend.failure = "update-failure";
  const failed = store.replace(IDENTITY, secret(8));
  assertFailure(failed, KEYCHAIN_UNAVAILABLE, "STOP_WAITING");
  assert.equal(backend.calls.update, 2);
  assert.deepEqual(backend.records.get(key(IDENTITY)), [secret(6)]);
});

test("delete is exact and cleanup failure is fail-closed", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);
  backend.records.set(key(IDENTITY), [secret(9)]);

  backend.failure = "delete-failure";
  const failed = store.delete(IDENTITY);
  assertFailure(failed, KEYCHAIN_UNAVAILABLE, "STOP_WAITING");
  assert.equal(backend.calls.delete, 1);
  assert.deepEqual(backend.records.get(key(IDENTITY)), [secret(9)]);

  backend.failure = undefined;
  assert.deepEqual(store.delete(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.equal(backend.records.has(key(IDENTITY)), false);
});

test("locked, access denied, malformed bridge data, and unknown errors stay value-free", () => {
  const backend = new FakeKeychainBackend();
  const store = new KeychainCredentialStore(backend);

  backend.failure = "copy-locked";
  assertFailure(store.get(IDENTITY), KEYCHAIN_LOCKED, "STOP_WAITING");
  backend.failure = "copy-denied";
  assertFailure(store.get(IDENTITY), KEYCHAIN_ACCESS_DENIED, "STOP_WAITING");

  backend.failure = undefined;
  backend.records.set(key(IDENTITY), [new Uint8Array(2)]);
  assertFailure(store.get(IDENTITY), CREDENTIAL_MALFORMED, "REAUTH_REQUIRED");

  const throwingBackend: KeychainCredentialBackend = {
    add: () => {
      throw new Error("secret, query, and OS detail must not escape");
    },
    copyMatching: () => [],
    update: () => undefined,
    delete: () => undefined,
  };
  const throwingStore = new KeychainCredentialStore(throwingBackend);
  const failure = throwingStore.save(IDENTITY, secret(1));
  assertFailure(failure, KEYCHAIN_UNAVAILABLE, "STOP_WAITING");
  assert.equal(JSON.stringify(failure).includes("secret"), false);
});

test("an invalid policy cannot construct a store", () => {
  const backend = new FakeKeychainBackend();
  assert.throws(
    () =>
      new KeychainCredentialStore(backend, {
        ...RUNNER_CREDENTIAL_ACCESS_POLICY,
        synchronizable: true,
      }),
    /Keychain is unavailable/u,
  );
});

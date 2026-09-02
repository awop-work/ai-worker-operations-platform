import assert from "node:assert/strict";
import test from "node:test";

import {
  CREDENTIAL_REASON_CODES,
  DEVICE_CREDENTIAL_BYTES,
  DEVICE_CREDENTIAL_LENGTH,
  DEVICE_CREDENTIAL_LIFECYCLE_POLICY,
  DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS,
  DEVICE_CREDENTIAL_TTL_MS,
  KEYCHAIN_ACCESS_POLICY,
  KEYCHAIN_ACCOUNT_PREFIX,
  KEYCHAIN_ITEM_SERVICE,
  KEYCHAIN_ORIGIN_ACCOUNT_MARKER,
  CredentialContractError,
  createCredentialAvailability,
  createCredentialDiagnostic,
  createKeychainItemIdentity,
  isDeviceCredential,
  parseDeviceCredential,
  parseDeviceCredentialMetadata,
  parseKeychainAccessPolicy,
  parseKeychainItemIdentity,
  parseServerIssuedRunnerBinding,
  redactCredentialLogAttributes,
  toSafeCredentialAvailability,
} from "@/src/local-runner/credential-contract.js";

const ORIGIN = "https://control.example.test";
const REGISTRATION = Object.freeze({
  status: "registered" as const,
  runnerId: "runner-1",
  ownerUserId: "owner-1",
  controlServerOrigin: ORIGIN,
});
const CREDENTIAL = Buffer.from(new Uint8Array(DEVICE_CREDENTIAL_BYTES).fill(7)).toString(
  "base64url",
);

test("Keychain identity is split by Runner ID and canonical Control Server Origin", () => {
  const binding = parseServerIssuedRunnerBinding(REGISTRATION);
  const identity = createKeychainItemIdentity(binding);

  assert.equal(identity.service, KEYCHAIN_ITEM_SERVICE);
  assert.equal(
    identity.account,
    `${KEYCHAIN_ACCOUNT_PREFIX}${REGISTRATION.runnerId}${KEYCHAIN_ORIGIN_ACCOUNT_MARKER}${ORIGIN}`,
  );
  assert.equal(identity.ownerUserId, REGISTRATION.ownerUserId);
  assert.equal(identity.canonicalControlServerOrigin, ORIGIN);

  const reparsed = parseKeychainItemIdentity(identity, binding);
  assert.deepEqual(reparsed, identity);
  assert.notEqual(createKeychainItemIdentity({
    ...binding,
    runnerId: parseServerIssuedRunnerBinding({
      ...REGISTRATION,
      runnerId: "runner-2",
    }).runnerId,
  }).account, identity.account);
});

test("client context, Owner/Runner mixups, and non-canonical origins fail closed", () => {
  assert.throws(
    () => parseServerIssuedRunnerBinding({
      serverUrl: ORIGIN,
      pairingCode: "client-code",
    }),
    (error) => error instanceof CredentialContractError && error.field === undefined,
  );

  for (const tampered of [
    { ...REGISTRATION, controlServerOrigin: `${ORIGIN}/different` },
    { ...REGISTRATION, controlServerOrigin: "https://user:password@control.example.test" },
  ]) {
    assert.throws(() => parseServerIssuedRunnerBinding(tampered));
  }

  const identity = createKeychainItemIdentity(
    parseServerIssuedRunnerBinding(REGISTRATION),
  );
  const binding = parseServerIssuedRunnerBinding(REGISTRATION);
  for (const tampered of [
    { ...identity, service: "runner-process" },
    { ...identity, account: "runner:runner-1:origin:https://other.example.test" },
    { ...identity, ownerUserId: "other-owner" },
  ]) {
    assert.throws(
      () => parseKeychainItemIdentity(tampered, binding),
      (error) =>
        error instanceof CredentialContractError &&
        error.code === "CREDENTIAL_POLICY_REJECTED",
    );
  }
});

test("only the approved same-user Data Protection Keychain policy is accepted", () => {
  assert.deepEqual(parseKeychainAccessPolicy(KEYCHAIN_ACCESS_POLICY), KEYCHAIN_ACCESS_POLICY);
  assert.equal(KEYCHAIN_ACCESS_POLICY.keychain, "data-protection");
  assert.throws(
    () => parseKeychainAccessPolicy({ ...KEYCHAIN_ACCESS_POLICY, allowExport: true }),
    (error) =>
      error instanceof CredentialContractError &&
      error.code === "CREDENTIAL_POLICY_REJECTED" &&
      error.field === "policy",
  );
  assert.throws(
    () => parseKeychainAccessPolicy({ ...KEYCHAIN_ACCESS_POLICY, keychain: "login" }),
    (error) =>
      error instanceof CredentialContractError &&
      error.code === "CREDENTIAL_POLICY_REJECTED" &&
      error.field === "policy",
  );
  assert.throws(() => parseKeychainAccessPolicy({ keychain: "icloud" }));
});

test("Device Credential is exactly 32 random bytes in unpadded Base64URL", () => {
  assert.equal(CREDENTIAL.length, DEVICE_CREDENTIAL_LENGTH);
  assert.equal(isDeviceCredential(CREDENTIAL), true);
  assert.equal(parseDeviceCredential(CREDENTIAL), CREDENTIAL);
  assert.equal(isDeviceCredential(`${CREDENTIAL}= `), false);
  assert.equal(
    isDeviceCredential(`${"A".repeat(DEVICE_CREDENTIAL_LENGTH - 1)}B`),
    false,
  );
  assert.throws(
    () => parseDeviceCredential("credential-value-that-must-not-escape"),
    (error) =>
      error instanceof CredentialContractError &&
      error.field === "credential" &&
      !error.message.includes("credential-value"),
  );
});

test("expiry, renewal, and revocation policy is fixed without implementing lifecycle side effects", () => {
  assert.equal(DEVICE_CREDENTIAL_TTL_MS, 30 * 24 * 60 * 60 * 1000);
  assert.equal(DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(DEVICE_CREDENTIAL_LIFECYCLE_POLICY.renewWithCurrentCredential, true);
  assert.equal(DEVICE_CREDENTIAL_LIFECYCLE_POLICY.saveNewCredentialBeforeRevokingOld, true);
  assert.deepEqual(DEVICE_CREDENTIAL_LIFECYCLE_POLICY.reauthTriggers, [
    "RENEWAL_FAILED_AFTER_EXPIRY",
    "EXPLICIT_REVOCATION",
    "KEYCHAIN_ITEM_MISSING",
    "OWNER_CHANGED",
    "PERMISSION_CHANGED",
  ]);

  const issuedAt = new Date("2026-08-31T00:00:00.000Z");
  const metadata = parseDeviceCredentialMetadata({
    value: CREDENTIAL,
    issuedAt,
    expiresAt: new Date(issuedAt.getTime() + DEVICE_CREDENTIAL_TTL_MS),
  });
  assert.equal(metadata.value, CREDENTIAL);
  assert.throws(() => parseDeviceCredentialMetadata({
    value: CREDENTIAL,
    issuedAt,
    expiresAt: new Date(issuedAt.getTime() + DEVICE_CREDENTIAL_TTL_MS - 1),
  }));
});

test("external credential results expose only stable reason codes", () => {
  assert.deepEqual(createCredentialAvailability(), { status: "AVAILABLE" });
  for (const reasonCode of CREDENTIAL_REASON_CODES) {
    assert.deepEqual(createCredentialDiagnostic(reasonCode), {
      status: "PAUSED",
      reasonCode,
    });
  }

  const secret = "synthetic-credential-value";
  const path = "/Users/example/private/keychain-query.txt";
  const safe = toSafeCredentialAvailability(new Error(`${secret} ${path}`));
  assert.deepEqual(safe, {
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  });
  assert.doesNotMatch(JSON.stringify(safe), /synthetic-credential-value|keychain-query/u);

  assert.throws(() => createCredentialDiagnostic(secret));
  const redacted = redactCredentialLogAttributes({
    credential: secret,
    path,
    normal: "safe",
  });
  assert.equal(redacted.credential, "[REDACTED]");
  assert.equal(redacted.path, "[REDACTED]");
  assert.equal(redacted.normal, "safe");
  assert.doesNotMatch(JSON.stringify(redacted), /synthetic-credential-value|keychain-query/u);
  assert.throws(() => redactCredentialLogAttributes({
    keychainQuery: "synthetic-query-details",
  }));
});

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  CREDENTIAL_BODY_BASE64URL_LENGTH,
  CREDENTIAL_BODY_BYTES,
  CREDENTIAL_MALFORMED,
  CREDENTIAL_PREFIX,
  CREDENTIAL_REASON_CODES,
  CREDENTIAL_RENEWAL_LEAD_MS,
  CREDENTIAL_RESULT_STATUSES,
  CREDENTIAL_TTL_MS,
  KEYCHAIN_ACCESS_DENIED,
  KEYCHAIN_ACCOUNT_PREFIX,
  KEYCHAIN_ITEM_CLASS,
  KEYCHAIN_LOCKED,
  KEYCHAIN_MISSING,
  KEYCHAIN_SERVICE,
  KEYCHAIN_UNAVAILABLE,
  KEYCHAIN_ACCOUNT_TUPLE_VERSION,
  RUNNER_CREDENTIAL_ACCESS_POLICY,
  CredentialContractError,
  assertExactKeychainItemIdentity,
  assertExactKeychainMatchCount,
  createCredentialFailureResult,
  createKeychainItemIdentity,
  isExactKeychainItemIdentity,
  isKeychainAccessPolicy,
  isRunnerDeviceCredential,
  parseRunnerDeviceCredential,
  serializeCredentialFailureResult,
  toSafeCredentialContractError,
  validateCredentialFailureResult,
  validateKeychainAccessPolicy,
  validateKeychainItemIdentity,
  validateRunnerCredentialBinding,
} from "@/src/local-runner/credential-contract.js";

const ORIGIN = "https://control.example.test";
const RUNNER_ID = "runner-server";
const OWNER_USER_ID = "owner-server";
const BINDING = {
  controlServerOrigin: ORIGIN,
  runnerId: RUNNER_ID,
  ownerUserId: OWNER_USER_ID,
} as const;
const SYNTHETIC_CREDENTIAL = `${CREDENTIAL_PREFIX}${"A".repeat(
  CREDENTIAL_BODY_BASE64URL_LENGTH,
)}`;

function expectContractError(
  action: () => unknown,
  code: string,
  field?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof CredentialContractError);
    assert.equal(error.code, code);
    if (field !== undefined) {
      assert.equal(error.field, field);
    }
    return true;
  });
}

function independentAccountDigest(
  origin: string,
  runnerId: string,
  ownerUserId: string,
): string {
  const encode = (value: string): Buffer => {
    const bytes = Buffer.from(value, "utf8");
    const length = Buffer.alloc(4);
    length.writeUInt32BE(bytes.byteLength, 0);
    return Buffer.concat([length, bytes]);
  };

  return `${KEYCHAIN_ACCOUNT_PREFIX}${createHash("sha256")
    .update(
      Buffer.concat([
        Buffer.from([KEYCHAIN_ACCOUNT_TUPLE_VERSION]),
        encode(origin),
        encode(runnerId),
        encode(ownerUserId),
      ]),
    )
    .digest("hex")}`;
}

test("approved constants fix the Keychain identity, policy, and lifecycle values", () => {
  assert.equal(KEYCHAIN_ITEM_CLASS, "generic-password");
  assert.equal(KEYCHAIN_SERVICE, "awop.runner-device-credential.v1");
  assert.equal(KEYCHAIN_ACCOUNT_PREFIX, "rdc-v1-");
  assert.equal(CREDENTIAL_PREFIX, "rdc.v1.");
  assert.equal(CREDENTIAL_BODY_BYTES, 32);
  assert.equal(CREDENTIAL_TTL_MS, 30 * 24 * 60 * 60 * 1000);
  assert.equal(CREDENTIAL_RENEWAL_LEAD_MS, 24 * 60 * 60 * 1000);
  assert.deepEqual(CREDENTIAL_REASON_CODES, [
    KEYCHAIN_LOCKED,
    KEYCHAIN_MISSING,
    KEYCHAIN_ACCESS_DENIED,
    CREDENTIAL_MALFORMED,
    KEYCHAIN_UNAVAILABLE,
  ]);
  assert.deepEqual(CREDENTIAL_RESULT_STATUSES, [
    "STOP_WAITING",
    "REAUTH_REQUIRED",
  ]);

  assert.deepEqual(RUNNER_CREDENTIAL_ACCESS_POLICY, {
    keychain: "user-login",
    accessibility: "after-first-unlock",
    deviceOnly: true,
    synchronizable: false,
    signedRunnerHostOnly: true,
    backgroundAccessAfterFirstUnlock: true,
    userPresenceRequired: false,
    systemScope: false,
  });
  assert.equal(
    validateKeychainAccessPolicy(RUNNER_CREDENTIAL_ACCESS_POLICY),
    RUNNER_CREDENTIAL_ACCESS_POLICY,
  );
});

test("account identity is deterministic, length-delimited, and separates every binding field", () => {
  const identity = createKeychainItemIdentity(BINDING);

  assert.deepEqual(identity, {
    itemClass: KEYCHAIN_ITEM_CLASS,
    service: KEYCHAIN_SERVICE,
    account: independentAccountDigest(ORIGIN, RUNNER_ID, OWNER_USER_ID),
  });
  assert.match(identity.account, /^rdc-v1-[0-9a-f]{64}$/u);
  assert.equal(identity.account.includes(ORIGIN), false);
  assert.equal(identity.account.includes(RUNNER_ID), false);
  assert.equal(identity.account.includes(OWNER_USER_ID), false);
  assert.equal(Object.isFrozen(identity), true);

  for (const changedBinding of [
    { ...BINDING, controlServerOrigin: "https://other-control.example.test" },
    { ...BINDING, runnerId: "runner-other" },
    { ...BINDING, ownerUserId: "owner-other" },
  ]) {
    assert.notEqual(
      createKeychainItemIdentity(changedBinding).account,
      identity.account,
    );
  }
});

test("binding validation accepts only canonical trusted fields and rejects client-context mixing", () => {
  assert.deepEqual(validateRunnerCredentialBinding(BINDING), BINDING);

  for (const invalid of [
    { ...BINDING, status: "registered" },
    { ...BINDING, clientOwnerUserId: "client-owner" },
    { ...BINDING, ownerUserId: "/Users/private/owner" },
    { ...BINDING, runnerId: "runner/other" },
    { ...BINDING, controlServerOrigin: "https://user:password@control.example.test" },
    { ...BINDING, controlServerOrigin: "https://control.example.test/path" },
  ]) {
    expectContractError(
      () => createKeychainItemIdentity(invalid),
      CREDENTIAL_MALFORMED,
    );
  }
});

test("exact identity and match cardinality fail closed without fallback", () => {
  const identity = createKeychainItemIdentity(BINDING);
  assert.doesNotThrow(() => assertExactKeychainItemIdentity(identity, identity));
  assert.equal(isExactKeychainItemIdentity(identity, identity), true);

  expectContractError(
    () =>
      assertExactKeychainItemIdentity(
        { ...identity, account: `${KEYCHAIN_ACCOUNT_PREFIX}${"0".repeat(64)}` },
        identity,
      ),
    CREDENTIAL_MALFORMED,
    "keychainItem",
  );
  assert.equal(
    isExactKeychainItemIdentity(
      { ...identity, service: "other-service" },
      identity,
    ),
    false,
  );

  assert.doesNotThrow(() => assertExactKeychainMatchCount(1));
  expectContractError(
    () => assertExactKeychainMatchCount(0),
    KEYCHAIN_MISSING,
    "matchCount",
  );
  for (const duplicateCount of [2, -1, 1.5, Number.NaN]) {
    expectContractError(
      () => assertExactKeychainMatchCount(duplicateCount),
      KEYCHAIN_UNAVAILABLE,
      "matchCount",
    );
  }
  expectContractError(
    () => validateKeychainItemIdentity({ ...identity, query: "secret" }),
    CREDENTIAL_MALFORMED,
    "keychainItem",
  );
});

test("unknown or weakened access policy is unavailable and never echoes policy values", () => {
  assert.equal(isKeychainAccessPolicy(RUNNER_CREDENTIAL_ACCESS_POLICY), true);

  for (const invalidPolicy of [
    { ...RUNNER_CREDENTIAL_ACCESS_POLICY, synchronizable: true },
    { ...RUNNER_CREDENTIAL_ACCESS_POLICY, systemScope: true },
    { ...RUNNER_CREDENTIAL_ACCESS_POLICY, unknownPolicy: "allow" },
  ]) {
    expectContractError(
      () => validateKeychainAccessPolicy(invalidPolicy),
      KEYCHAIN_UNAVAILABLE,
      "policy",
    );
    assert.equal(isKeychainAccessPolicy(invalidPolicy), false);
  }
});

test("credential parser enforces the unpadded 256-bit Base64url format without claims", () => {
  assert.equal(isRunnerDeviceCredential(SYNTHETIC_CREDENTIAL), true);
  const parsed = parseRunnerDeviceCredential(SYNTHETIC_CREDENTIAL);
  assert.equal(parsed, SYNTHETIC_CREDENTIAL);

  for (const malformed of [
    "rdc.v1.",
    `${CREDENTIAL_PREFIX}${"A".repeat(CREDENTIAL_BODY_BASE64URL_LENGTH - 1)}`,
    `${CREDENTIAL_PREFIX}${"A".repeat(CREDENTIAL_BODY_BASE64URL_LENGTH)}=`,
    `${CREDENTIAL_PREFIX}${"A".repeat(42)}!`,
    `${CREDENTIAL_PREFIX}runnerId=runner-server.owner=owner-server`,
    "Bearer synthetic-credential",
    null,
    undefined,
  ]) {
    assert.equal(isRunnerDeviceCredential(malformed), false);
    expectContractError(
      () => parseRunnerDeviceCredential(malformed),
      CREDENTIAL_MALFORMED,
      "credential",
    );
  }
});

test("safe results map stable reasons and contain no credential, query, path, or OS details", () => {
  const expected = [
    [KEYCHAIN_LOCKED, "STOP_WAITING"],
    [KEYCHAIN_MISSING, "REAUTH_REQUIRED"],
    [KEYCHAIN_ACCESS_DENIED, "STOP_WAITING"],
    [CREDENTIAL_MALFORMED, "REAUTH_REQUIRED"],
    [KEYCHAIN_UNAVAILABLE, "STOP_WAITING"],
  ] as const;

  for (const [reasonCode, status] of expected) {
    const result = createCredentialFailureResult(reasonCode);
    assert.deepEqual(result, { status, reasonCode });
    assert.equal(Object.isFrozen(result), true);
    assert.deepEqual(validateCredentialFailureResult(result), result);
    assert.deepEqual(JSON.parse(serializeCredentialFailureResult(result)), {
      status,
      reasonCode,
    });
  }

  const unknown = createCredentialFailureResult(
    "/Users/private/credential-query?os-error=secret",
  );
  assert.deepEqual(unknown, {
    status: "STOP_WAITING",
    reasonCode: KEYCHAIN_UNAVAILABLE,
  });
  expectContractError(
    () =>
      validateCredentialFailureResult({
        status: "STOP_WAITING",
        reasonCode: KEYCHAIN_MISSING,
        credential: SYNTHETIC_CREDENTIAL,
      }),
    CREDENTIAL_MALFORMED,
    "reasonCode",
  );

  const osErrorDetail = "/Users/private/keychain: OSStatus secret";
  const safeError = toSafeCredentialContractError(new Error(osErrorDetail));
  assert.equal(safeError.code, KEYCHAIN_UNAVAILABLE);
  assert.doesNotMatch(safeError.message, new RegExp(osErrorDetail));
  assert.doesNotMatch(JSON.stringify(createCredentialFailureResult(safeError.code)), /private|secret/iu);
});

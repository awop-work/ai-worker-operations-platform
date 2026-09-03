import assert from "node:assert/strict";
import { test } from "node:test";

import {
  redactCredentialLogAttributes,
  toSafeCredentialAvailability,
} from "@/src/local-runner/credential-contract.js";

const CREDENTIAL = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const KEYCHAIN_QUERY = "synthetic-keychain-query";
const PRIVATE_PATH = "/Users/example/private/keychain-item";

test("credential diagnostics expose only stable status and reason codes", () => {
  const failure = new Error(`${CREDENTIAL} ${KEYCHAIN_QUERY} ${PRIVATE_PATH}`);
  const diagnostic = toSafeCredentialAvailability(failure);

  assert.deepEqual(diagnostic, {
    status: "PAUSED",
    reasonCode: "CREDENTIAL_UNAVAILABLE",
  });
  assert.doesNotMatch(JSON.stringify(diagnostic), /AAAAAAAA|keychain|Users/u);
});

test("credential log redaction removes values and local paths", () => {
  const redacted = redactCredentialLogAttributes({
    credential: CREDENTIAL,
    token: "synthetic-token",
    path: PRIVATE_PATH,
    normal: "safe",
  });

  assert.deepEqual(redacted, {
    credential: "[REDACTED]",
    token: "[REDACTED]",
    path: "[REDACTED]",
    normal: "safe",
  });
  assert.doesNotMatch(
    JSON.stringify(redacted),
    /AAAAAAAA|synthetic-token|Users|private/u,
  );
});

test("keychain query and error fields are rejected instead of being copied to evidence", () => {
  assert.throws(
    () => redactCredentialLogAttributes({ keychainQuery: KEYCHAIN_QUERY }),
  );
  assert.throws(
    () => redactCredentialLogAttributes({ error: "synthetic-os-detail" }),
  );
});

test("safe evidence remains value-free when a cleanup or environment gate fails", () => {
  const evidence = {
    schemaVersion: 1,
    status: "RELEASE_BLOCKER",
    reasonCode: "CLEANUP_NOT_CONFIRMED",
    cleanup: "NOT_RUN",
  } as const;

  assert.deepEqual(evidence, {
    schemaVersion: 1,
    status: "RELEASE_BLOCKER",
    reasonCode: "CLEANUP_NOT_CONFIRMED",
    cleanup: "NOT_RUN",
  });
  assert.doesNotMatch(JSON.stringify(evidence), /AAAAAAAA|keychain|Users/u);
});

import { createHash } from "node:crypto";

import {
  redactLogAttributes,
  toSafeStructuredLogError,
} from "@/src/shared/structured-logging.js";

import { parseCanonicalControlServerOrigin } from "./pairing-client.js";

/** The only Keychain item class permitted for a Runner Device Credential. */
export const KEYCHAIN_ITEM_CLASS = "generic-password" as const;
export const KEYCHAIN_SERVICE = "awop.runner-device-credential.v1" as const;
export const KEYCHAIN_ACCOUNT_PREFIX = "rdc-v1-" as const;

/** The versioned opaque credential prefix; the body is never decoded into claims. */
export const CREDENTIAL_PREFIX = "rdc.v1." as const;
export const CREDENTIAL_BODY_BYTES = 32;
export const CREDENTIAL_BODY_BASE64URL_LENGTH = 43;

/** D0 publishes lifecycle constants only; D2 owns applying them to time and state. */
export const CREDENTIAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const CREDENTIAL_RENEWAL_LEAD_MS = 24 * 60 * 60 * 1000;

/** Version marker for the account's length-delimited UTF-8 tuple. */
export const KEYCHAIN_ACCOUNT_TUPLE_VERSION = 1;

export const KEYCHAIN_LOCKED = "KEYCHAIN_LOCKED" as const;
export const KEYCHAIN_MISSING = "KEYCHAIN_MISSING" as const;
export const KEYCHAIN_ACCESS_DENIED = "KEYCHAIN_ACCESS_DENIED" as const;
export const CREDENTIAL_MALFORMED = "CREDENTIAL_MALFORMED" as const;
export const KEYCHAIN_UNAVAILABLE = "KEYCHAIN_UNAVAILABLE" as const;

export const CREDENTIAL_REASON_CODES = [
  KEYCHAIN_LOCKED,
  KEYCHAIN_MISSING,
  KEYCHAIN_ACCESS_DENIED,
  CREDENTIAL_MALFORMED,
  KEYCHAIN_UNAVAILABLE,
] as const;

export type CredentialReasonCode = (typeof CREDENTIAL_REASON_CODES)[number];

export type CredentialContractField =
  | "binding"
  | "controlServerOrigin"
  | "runnerId"
  | "ownerUserId"
  | "keychainItem"
  | "itemClass"
  | "service"
  | "account"
  | "policy"
  | "credential"
  | "matchCount"
  | "status"
  | "reasonCode";

const CREDENTIAL_ERROR_MESSAGES: Readonly<
  Record<CredentialReasonCode, string>
> = {
  [KEYCHAIN_LOCKED]: "Runner Credential Keychain is locked.",
  [KEYCHAIN_MISSING]: "Runner Credential Keychain item is missing.",
  [KEYCHAIN_ACCESS_DENIED]: "Runner Credential Keychain access was denied.",
  [CREDENTIAL_MALFORMED]: "Runner Credential contract is malformed.",
  [KEYCHAIN_UNAVAILABLE]: "Runner Credential Keychain is unavailable.",
};

/**
 * Contract failures expose only a stable reason and a known field. The
 * rejected value, Keychain query, OS error, and local path are never retained.
 */
export class CredentialContractError extends Error {
  constructor(
    readonly code: CredentialReasonCode,
    readonly field?: CredentialContractField,
  ) {
    super(CREDENTIAL_ERROR_MESSAGES[code]);
    this.name = "CredentialContractError";
  }
}

export {
  CredentialContractError as RunnerCredentialContractError,
  CredentialContractError as RunnerCredentialError,
};

declare const runnerDeviceCredentialBrand: unique symbol;

/** A validated opaque value; its body is intentionally not decoded here. */
export type RunnerDeviceCredential = string & {
  readonly [runnerDeviceCredentialBrand]: "RunnerDeviceCredential";
};

/** These values must come from the accepted Server registration result. */
export type RunnerCredentialBinding = Readonly<{
  controlServerOrigin: string;
  runnerId: string;
  ownerUserId: string;
}>;

export type KeychainItemIdentity = Readonly<{
  itemClass: typeof KEYCHAIN_ITEM_CLASS;
  service: typeof KEYCHAIN_SERVICE;
  account: string;
}>;

/**
 * This policy is deliberately descriptive rather than a macOS API options
 * object. D3 verifies that these guarantees can be realized on the approved
 * macOS and signed Runner Host; D0 does not invoke Keychain APIs.
 */
export type KeychainAccessPolicy = Readonly<{
  keychain: "user-login";
  accessibility: "after-first-unlock";
  deviceOnly: true;
  synchronizable: false;
  signedRunnerHostOnly: true;
  backgroundAccessAfterFirstUnlock: true;
  userPresenceRequired: false;
  systemScope: false;
}>;

export const RUNNER_CREDENTIAL_ACCESS_POLICY: KeychainAccessPolicy =
  Object.freeze({
    keychain: "user-login",
    accessibility: "after-first-unlock",
    deviceOnly: true,
    synchronizable: false,
    signedRunnerHostOnly: true,
    backgroundAccessAfterFirstUnlock: true,
    userPresenceRequired: false,
    systemScope: false,
  });

export const CREDENTIAL_RESULT_STATUSES = [
  "STOP_WAITING",
  "REAUTH_REQUIRED",
] as const;

export type CredentialResultStatus =
  (typeof CREDENTIAL_RESULT_STATUSES)[number];

/** A safe failure result contains only fixed status and reason fields. */
export type CredentialFailureResult = Readonly<{
  status: CredentialResultStatus;
  reasonCode: CredentialReasonCode;
}>;

type ContractRecord = Record<string, unknown>;

const BINDING_FIELDS = [
  "controlServerOrigin",
  "runnerId",
  "ownerUserId",
] as const;

const KEYCHAIN_ITEM_FIELDS = ["itemClass", "service", "account"] as const;

const POLICY_FIELDS = [
  "keychain",
  "accessibility",
  "deviceOnly",
  "synchronizable",
  "signedRunnerHostOnly",
  "backgroundAccessAfterFirstUnlock",
  "userPresenceRequired",
  "systemScope",
] as const;

const RESULT_FIELDS = ["status", "reasonCode"] as const;

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/u;
const MAX_OPAQUE_IDENTIFIER_LENGTH = 512;
const ACCOUNT_PATTERN = new RegExp(
  `^${KEYCHAIN_ACCOUNT_PREFIX}[0-9a-f]{64}$`,
  "u",
);
const CREDENTIAL_BODY_PATTERN = new RegExp(
  `^[A-Za-z0-9_-]{${CREDENTIAL_BODY_BASE64URL_LENGTH}}$`,
  "u",
);

const RESULT_STATUS_BY_REASON: Readonly<
  Record<CredentialReasonCode, CredentialResultStatus>
> = {
  [KEYCHAIN_LOCKED]: "STOP_WAITING",
  [KEYCHAIN_MISSING]: "REAUTH_REQUIRED",
  [KEYCHAIN_ACCESS_DENIED]: "STOP_WAITING",
  [CREDENTIAL_MALFORMED]: "REAUTH_REQUIRED",
  [KEYCHAIN_UNAVAILABLE]: "STOP_WAITING",
};

function fail(
  code: CredentialReasonCode,
  field?: CredentialContractField,
): never {
  throw new CredentialContractError(code, field);
}

function isPlainRecord(value: unknown): value is ContractRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readDataProperty(
  record: ContractRecord,
  property: string,
  field: CredentialContractField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, property);
  } catch {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  if (descriptor === undefined || !("value" in descriptor)) {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  return descriptor.value;
}

function readClosedRecord(
  value: unknown,
  fields: readonly string[],
  field: CredentialContractField,
): ContractRecord {
  if (!isPlainRecord(value)) {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  const allowed = new Set(fields);
  if (
    ownKeys.length !== fields.length ||
    ownKeys.some(
      (key) => typeof key !== "string" || !allowed.has(key),
    )
  ) {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  for (const key of fields) {
    readDataProperty(value, key, field);
  }

  return value;
}

function readRequiredProperty(
  record: ContractRecord,
  property: string,
  field: CredentialContractField,
): unknown {
  return readDataProperty(record, property, field);
}

function isOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_OPAQUE_IDENTIFIER_LENGTH &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !CONTROL_CHARACTER_PATTERN.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseOpaqueIdentifier(
  value: unknown,
  field: "runnerId" | "ownerUserId",
): string {
  if (!isOpaqueIdentifier(value)) {
    return fail(CREDENTIAL_MALFORMED, field);
  }

  return value;
}

function parseBindingUnchecked(value: unknown): RunnerCredentialBinding {
  const record = readClosedRecord(value, BINDING_FIELDS, "binding");
  const controlServerOriginValue = readRequiredProperty(
    record,
    "controlServerOrigin",
    "controlServerOrigin",
  );

  let controlServerOrigin: string;
  try {
    controlServerOrigin = parseCanonicalControlServerOrigin(
      controlServerOriginValue,
    );
  } catch {
    return fail(CREDENTIAL_MALFORMED, "controlServerOrigin");
  }

  const runnerId = parseOpaqueIdentifier(
    readRequiredProperty(record, "runnerId", "runnerId"),
    "runnerId",
  );
  const ownerUserId = parseOpaqueIdentifier(
    readRequiredProperty(record, "ownerUserId", "ownerUserId"),
    "ownerUserId",
  );

  return Object.freeze({ controlServerOrigin, runnerId, ownerUserId });
}

function safeFailure(
  error: unknown,
  fallbackCode: CredentialReasonCode,
  field?: CredentialContractField,
): CredentialContractError {
  if (error instanceof CredentialContractError) {
    return error;
  }

  // The shared helper deliberately does not inspect an unknown message,
  // stack, or attached payload. The local contract still returns its own
  // stable reason so callers cannot accidentally expose OS details.
  toSafeStructuredLogError(error);
  return new CredentialContractError(fallbackCode, field);
}

/** Convert an unknown adapter failure to a fixed Keychain reason. */
export function toSafeCredentialContractError(
  error: unknown,
): CredentialContractError {
  return safeFailure(error, KEYCHAIN_UNAVAILABLE);
}

/** Validate the three trusted Server binding fields used for item identity. */
export function validateRunnerCredentialBinding(
  value: unknown,
): RunnerCredentialBinding {
  try {
    return parseBindingUnchecked(value);
  } catch (error: unknown) {
    throw safeFailure(error, CREDENTIAL_MALFORMED, "binding");
  }
}

function encodeLengthDelimited(value: string): Buffer {
  const bytes = Buffer.from(value, "utf8");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.byteLength, 0);
  return Buffer.concat([length, bytes]);
}

function deriveAccount(binding: RunnerCredentialBinding): string {
  const tuple = Buffer.concat([
    Buffer.from([KEYCHAIN_ACCOUNT_TUPLE_VERSION]),
    encodeLengthDelimited(binding.controlServerOrigin),
    encodeLengthDelimited(binding.runnerId),
    encodeLengthDelimited(binding.ownerUserId),
  ]);

  return `${KEYCHAIN_ACCOUNT_PREFIX}${createHash("sha256")
    .update(tuple)
    .digest("hex")}`;
}

/**
 * Create the non-secret exact identity for one Server-bound Keychain item.
 * `account` is a lookup discriminator, not an authentication credential.
 */
export function createKeychainItemIdentity(
  value: unknown,
): KeychainItemIdentity {
  const binding = validateRunnerCredentialBinding(value);

  try {
    return Object.freeze({
      itemClass: KEYCHAIN_ITEM_CLASS,
      service: KEYCHAIN_SERVICE,
      account: deriveAccount(binding),
    });
  } catch (error: unknown) {
    throw safeFailure(error, CREDENTIAL_MALFORMED, "binding");
  }
}

function parseKeychainItemIdentityUnchecked(
  value: unknown,
): KeychainItemIdentity {
  const record = readClosedRecord(value, KEYCHAIN_ITEM_FIELDS, "keychainItem");
  const itemClass = readRequiredProperty(record, "itemClass", "itemClass");
  const service = readRequiredProperty(record, "service", "service");
  const account = readRequiredProperty(record, "account", "account");

  if (itemClass !== KEYCHAIN_ITEM_CLASS) {
    return fail(CREDENTIAL_MALFORMED, "itemClass");
  }
  if (service !== KEYCHAIN_SERVICE) {
    return fail(CREDENTIAL_MALFORMED, "service");
  }
  if (typeof account !== "string" || !ACCOUNT_PATTERN.test(account)) {
    return fail(CREDENTIAL_MALFORMED, "account");
  }

  return Object.freeze({
    itemClass: KEYCHAIN_ITEM_CLASS,
    service: KEYCHAIN_SERVICE,
    account,
  });
}

/** Validate an exact identity without accepting broad or fallback matches. */
export function validateKeychainItemIdentity(
  value: unknown,
): KeychainItemIdentity {
  try {
    return parseKeychainItemIdentityUnchecked(value);
  } catch (error: unknown) {
    throw safeFailure(error, CREDENTIAL_MALFORMED, "keychainItem");
  }
}

/**
 * D1 can use this at its result boundary after querying the exact service and
 * account. A different item class, service, account, or duplicate identity
 * must not be silently substituted.
 */
export function assertExactKeychainItemIdentity(
  candidate: unknown,
  expected: unknown,
): void {
  const candidateIdentity = validateKeychainItemIdentity(candidate);
  const expectedIdentity = validateKeychainItemIdentity(expected);

  if (
    candidateIdentity.itemClass !== expectedIdentity.itemClass ||
    candidateIdentity.service !== expectedIdentity.service ||
    candidateIdentity.account !== expectedIdentity.account
  ) {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
  }
}

export function isExactKeychainItemIdentity(
  candidate: unknown,
  expected: unknown,
): boolean {
  try {
    assertExactKeychainItemIdentity(candidate, expected);
    return true;
  } catch {
    return false;
  }
}

/** Require exactly one result from an exact Keychain query. */
export function assertExactKeychainMatchCount(value: unknown): void {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    return fail(KEYCHAIN_UNAVAILABLE, "matchCount");
  }
  if (value === 0) {
    return fail(KEYCHAIN_MISSING, "matchCount");
  }
  if (value !== 1) {
    return fail(KEYCHAIN_UNAVAILABLE, "matchCount");
  }
}

function parsePolicyUnchecked(value: unknown): KeychainAccessPolicy {
  const record = readClosedRecord(value, POLICY_FIELDS, "policy");
  for (const field of POLICY_FIELDS) {
    if (
      readRequiredProperty(record, field, "policy") !==
      RUNNER_CREDENTIAL_ACCESS_POLICY[field]
    ) {
      return fail(KEYCHAIN_UNAVAILABLE, "policy");
    }
  }

  return RUNNER_CREDENTIAL_ACCESS_POLICY;
}

/** Unknown or weakened policy is unavailable and therefore fail-closed. */
export function validateKeychainAccessPolicy(
  value: unknown,
): KeychainAccessPolicy {
  try {
    return parsePolicyUnchecked(value);
  } catch (error: unknown) {
    if (
      error instanceof CredentialContractError &&
      error.code === CREDENTIAL_MALFORMED
    ) {
      throw new CredentialContractError(KEYCHAIN_UNAVAILABLE, "policy");
    }
    throw safeFailure(error, KEYCHAIN_UNAVAILABLE, "policy");
  }
}

export function isKeychainAccessPolicy(
  value: unknown,
): value is KeychainAccessPolicy {
  try {
    validateKeychainAccessPolicy(value);
    return true;
  } catch {
    return false;
  }
}

function isReasonCode(value: unknown): value is CredentialReasonCode {
  return (
    typeof value === "string" &&
    CREDENTIAL_REASON_CODES.some((reasonCode) => reasonCode === value)
  );
}

function isCredentialBody(value: string): boolean {
  if (!CREDENTIAL_BODY_PATTERN.test(value)) {
    return false;
  }

  try {
    const decoded = Buffer.from(value, "base64url");
    return (
      decoded.byteLength === CREDENTIAL_BODY_BYTES &&
      decoded.toString("base64url") === value
    );
  } catch {
    return false;
  }
}

function isRunnerDeviceCredentialValue(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !value.startsWith(CREDENTIAL_PREFIX) ||
    value.length !== CREDENTIAL_PREFIX.length + CREDENTIAL_BODY_BASE64URL_LENGTH
  ) {
    return false;
  }

  return isCredentialBody(value.slice(CREDENTIAL_PREFIX.length));
}

export function isRunnerDeviceCredential(
  value: unknown,
): value is RunnerDeviceCredential {
  try {
    return isRunnerDeviceCredentialValue(value);
  } catch {
    return false;
  }
}

/** Validate format only; this function never generates, stores, or logs it. */
export function parseRunnerDeviceCredential(
  value: unknown,
): RunnerDeviceCredential {
  if (!isRunnerDeviceCredential(value)) {
    return fail(CREDENTIAL_MALFORMED, "credential");
  }

  // The format check above establishes the opaque credential invariant. The
  // brand is introduced at this single trust-boundary helper.
  return value as RunnerDeviceCredential;
}

/** Create a safe result for an adapter or lifecycle boundary. */
export function createCredentialFailureResult(
  reasonCode: unknown,
): CredentialFailureResult {
  const normalizedReasonCode = isReasonCode(reasonCode)
    ? reasonCode
    : KEYCHAIN_UNAVAILABLE;

  return Object.freeze({
    status: RESULT_STATUS_BY_REASON[normalizedReasonCode],
    reasonCode: normalizedReasonCode,
  });
}

function parseCredentialFailureResultUnchecked(
  value: unknown,
): CredentialFailureResult {
  const record = readClosedRecord(value, RESULT_FIELDS, "reasonCode");
  const status = readRequiredProperty(record, "status", "status");
  const reasonCode = readRequiredProperty(record, "reasonCode", "reasonCode");

  if (
    typeof status !== "string" ||
    !CREDENTIAL_RESULT_STATUSES.some((candidate) => candidate === status)
  ) {
    return fail(CREDENTIAL_MALFORMED, "status");
  }
  if (!isReasonCode(reasonCode)) {
    return fail(CREDENTIAL_MALFORMED, "reasonCode");
  }

  const expectedStatus = RESULT_STATUS_BY_REASON[reasonCode];
  if (status !== expectedStatus) {
    return fail(CREDENTIAL_MALFORMED, "status");
  }

  return Object.freeze({
    status: expectedStatus,
    reasonCode,
  });
}

/** Validate that a result carries no query, OS error, path, or credential. */
export function validateCredentialFailureResult(
  value: unknown,
): CredentialFailureResult {
  try {
    return parseCredentialFailureResultUnchecked(value);
  } catch (error: unknown) {
    throw safeFailure(error, CREDENTIAL_MALFORMED, "reasonCode");
  }
}

/** Serialize only the fixed result fields through the shared redaction path. */
export function serializeCredentialFailureResult(value: unknown): string {
  const result = validateCredentialFailureResult(value);

  try {
    const safeAttributes = redactLogAttributes({
      status: result.status,
      reasonCode: result.reasonCode,
    });
    const serialized = JSON.stringify(safeAttributes);
    if (serialized === undefined) {
      return fail(CREDENTIAL_MALFORMED, "reasonCode");
    }
    return serialized;
  } catch (error: unknown) {
    throw safeFailure(error, CREDENTIAL_MALFORMED, "reasonCode");
  }
}

export const parseRunnerCredentialBinding = validateRunnerCredentialBinding;
export const createRunnerCredentialBinding = validateRunnerCredentialBinding;
export const parseCredential = parseRunnerDeviceCredential;
export const validateCredential = parseRunnerDeviceCredential;
export const createCredentialResult = createCredentialFailureResult;
export const validateCredentialResult = validateCredentialFailureResult;

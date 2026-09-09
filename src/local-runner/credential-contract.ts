import {
  parseRunnerId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";
import {
  redactLogAttributes,
  type SafeLogAttributes,
} from "@/src/shared/structured-logging.js";
import { parseCanonicalControlServerOrigin } from "@/src/awop-protocol/pairing-client";

/** The Keychain item identity is a contract, not a process or display name. */
export const KEYCHAIN_ITEM_SERVICE = "awop.runner.device-credential.v1" as const;
export const KEYCHAIN_ACCOUNT_PREFIX = "runner:" as const;
export const KEYCHAIN_ORIGIN_ACCOUNT_MARKER = ":origin:" as const;

export const DEVICE_CREDENTIAL_BYTES = 32 as const;
export const DEVICE_CREDENTIAL_LENGTH = 43 as const;
export const DEVICE_CREDENTIAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * This policy intentionally describes only the approved Data Protection
 * Keychain and user LaunchAgent boundary. It does not grant permission to
 * perform an OS Keychain operation; that belongs to the D1 adapter.
 */
export const KEYCHAIN_ACCESS_POLICY = Object.freeze({
  keychain: "data-protection" as const,
  userScope: "same-macos-user" as const,
  runnerScope: "user-launch-agent" as const,
  allowOtherUsers: false as const,
  allowSystemWideDaemon: false as const,
  allowRoot: false as const,
  allowICloudSync: false as const,
  allowExport: false as const,
});

export type KeychainAccessPolicy = typeof KEYCHAIN_ACCESS_POLICY;

export const CREDENTIAL_REASON_CODES = [
  "CREDENTIAL_EXPIRED",
  "CREDENTIAL_REVOKED",
  "CREDENTIAL_NOT_FOUND",
  "CREDENTIAL_ACCESS_DENIED",
  "CREDENTIAL_POLICY_REJECTED",
  "CREDENTIAL_UNAVAILABLE",
] as const;

export type CredentialReasonCode = (typeof CREDENTIAL_REASON_CODES)[number];

export const CREDENTIAL_REAUTH_TRIGGERS = [
  "RENEWAL_FAILED_AFTER_EXPIRY",
  "EXPLICIT_REVOCATION",
  "KEYCHAIN_ITEM_MISSING",
  "OWNER_CHANGED",
  "PERMISSION_CHANGED",
] as const;

export type CredentialReauthTrigger = (typeof CREDENTIAL_REAUTH_TRIGGERS)[number];

export type CredentialLifecyclePolicy = Readonly<{
  ttlMs: typeof DEVICE_CREDENTIAL_TTL_MS;
  renewalWindowMs: typeof DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS;
  renewWithCurrentCredential: true;
  saveNewCredentialBeforeRevokingOld: true;
  reauthTriggers: readonly CredentialReauthTrigger[];
}>;

export const DEVICE_CREDENTIAL_LIFECYCLE_POLICY: CredentialLifecyclePolicy =
  Object.freeze({
    ttlMs: DEVICE_CREDENTIAL_TTL_MS,
    renewalWindowMs: DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS,
    renewWithCurrentCredential: true,
    saveNewCredentialBeforeRevokingOld: true,
    reauthTriggers: Object.freeze([...CREDENTIAL_REAUTH_TRIGGERS]),
  });

export type RunnerCredentialBinding = Readonly<{
  runnerId: RunnerId;
  ownerUserId: string;
  canonicalControlServerOrigin: string;
}>;

export type KeychainItemIdentity = Readonly<
  RunnerCredentialBinding & {
    service: typeof KEYCHAIN_ITEM_SERVICE;
    account: string;
  }
>;

export type DeviceCredential = Readonly<{
  value: string;
  issuedAt: Date;
  expiresAt: Date;
}>;

export type CredentialAvailability = Readonly<
  | { status: "AVAILABLE" }
  | { status: "PAUSED"; reasonCode: CredentialReasonCode }
>;

export type CredentialContractField =
  | "status"
  | "runnerId"
  | "ownerUserId"
  | "controlServerOrigin"
  | "service"
  | "account"
  | "policy"
  | "credential"
  | "issuedAt"
  | "expiresAt"
  | "reasonCode";

export type CredentialContractErrorCode =
  | "CREDENTIAL_CONTRACT_INPUT_INVALID"
  | "CREDENTIAL_POLICY_REJECTED";

const ERROR_MESSAGES: Readonly<
  Record<CredentialContractErrorCode, string>
> = {
  CREDENTIAL_CONTRACT_INPUT_INVALID: "Credential contract input is invalid.",
  CREDENTIAL_POLICY_REJECTED: "Credential access policy was rejected.",
};

/** Errors never include a credential, query, OS error, path, or input value. */
export class CredentialContractError extends Error {
  constructor(
    readonly code: CredentialContractErrorCode,
    readonly field?: CredentialContractField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "CredentialContractError";
  }
}

type InputRecord = Record<string, unknown>;

function fail(
  code: CredentialContractErrorCode = "CREDENTIAL_CONTRACT_INPUT_INVALID",
  field?: CredentialContractField,
): never {
  throw new CredentialContractError(code, field);
}

function isPlainRecord(value: unknown): value is InputRecord {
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

function hasOnlyKeys(value: InputRecord, keys: readonly string[]): boolean {
  try {
    const ownKeys = Reflect.ownKeys(value);
    return (
      ownKeys.length === keys.length &&
      ownKeys.every(
        (key) => typeof key === "string" && keys.includes(key),
      )
    );
  } catch {
    return false;
  }
}

function readOwnValue(value: InputRecord, key: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function isSafeIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseOwnerUserId(value: unknown): string {
  if (!isSafeIdentifier(value)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "ownerUserId");
  }
  return value;
}

function parseOrigin(value: unknown): string {
  try {
    return parseCanonicalControlServerOrigin(value);
  } catch {
    return fail(
      "CREDENTIAL_CONTRACT_INPUT_INVALID",
      "controlServerOrigin",
    );
  }
}

function parseRunner(value: unknown): RunnerId {
  if (!isSafeIdentifier(value)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "runnerId");
  }

  try {
    return parseRunnerId(value);
  } catch {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "runnerId");
  }
}

/**
 * Parse the server registration result from C2. A client request is not an
 * accepted source for this binding, and this function is not an auth check.
 * The transport/server boundary must establish that the response is genuine.
 */
export function parseServerIssuedRunnerBinding(
  value: unknown,
): RunnerCredentialBinding {
  const fields = [
    "status",
    "runnerId",
    "ownerUserId",
    "controlServerOrigin",
  ] as const;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, fields)) {
    return fail();
  }

  if (readOwnValue(value, "status") !== "registered") {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "status");
  }

  const runnerId = parseRunner(readOwnValue(value, "runnerId"));
  const ownerUserId = parseOwnerUserId(readOwnValue(value, "ownerUserId"));
  const canonicalControlServerOrigin = parseOrigin(
    readOwnValue(value, "controlServerOrigin"),
  );

  return Object.freeze({
    runnerId,
    ownerUserId,
    canonicalControlServerOrigin,
  });
}

function expectedAccount(binding: RunnerCredentialBinding): string {
  return `${KEYCHAIN_ACCOUNT_PREFIX}${binding.runnerId}${KEYCHAIN_ORIGIN_ACCOUNT_MARKER}${binding.canonicalControlServerOrigin}`;
}

export function createKeychainItemIdentity(
  binding: RunnerCredentialBinding,
): KeychainItemIdentity {
  const parsed = parseServerIssuedRunnerBinding({
    status: "registered",
    runnerId: binding.runnerId,
    ownerUserId: binding.ownerUserId,
    controlServerOrigin: binding.canonicalControlServerOrigin,
  });

  return Object.freeze({
    ...parsed,
    service: KEYCHAIN_ITEM_SERVICE,
    account: expectedAccount(parsed),
  });
}

/**
 * Validate a stored identity against the latest server-issued binding. A
 * stored item is never treated as an authentication source by itself.
 */
export function parseKeychainItemIdentity(
  value: unknown,
  expectedBinding: RunnerCredentialBinding,
): KeychainItemIdentity {
  const fields = [
    "runnerId",
    "ownerUserId",
    "canonicalControlServerOrigin",
    "service",
    "account",
  ] as const;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, fields)) {
    return fail();
  }

  const binding = parseServerIssuedRunnerBinding({
    status: "registered",
    runnerId: readOwnValue(value, "runnerId"),
    ownerUserId: readOwnValue(value, "ownerUserId"),
    controlServerOrigin: readOwnValue(value, "canonicalControlServerOrigin"),
  });

  if (readOwnValue(value, "service") !== KEYCHAIN_ITEM_SERVICE) {
    return fail("CREDENTIAL_POLICY_REJECTED", "service");
  }

  const account = readOwnValue(value, "account");
  if (typeof account !== "string" || account !== expectedAccount(binding)) {
    return fail("CREDENTIAL_POLICY_REJECTED", "account");
  }

  const expected = createKeychainItemIdentity(expectedBinding);
  if (
    binding.runnerId !== expected.runnerId ||
    binding.ownerUserId !== expected.ownerUserId ||
    binding.canonicalControlServerOrigin !==
      expected.canonicalControlServerOrigin ||
    account !== expected.account
  ) {
    return fail("CREDENTIAL_POLICY_REJECTED", "policy");
  }

  return Object.freeze({
    ...binding,
    service: KEYCHAIN_ITEM_SERVICE,
    account,
  });
}

export function isKeychainAccessPolicy(value: unknown): value is KeychainAccessPolicy {
  try {
    if (!isPlainRecord(value) || !hasOnlyKeys(value, Object.keys(KEYCHAIN_ACCESS_POLICY))) {
      return false;
    }

    return Object.keys(KEYCHAIN_ACCESS_POLICY).every(
      (key) => readOwnValue(value, key) === KEYCHAIN_ACCESS_POLICY[key as keyof KeychainAccessPolicy],
    );
  } catch {
    return false;
  }
}

export function parseKeychainAccessPolicy(value: unknown): KeychainAccessPolicy {
  if (!isKeychainAccessPolicy(value)) {
    return fail("CREDENTIAL_POLICY_REJECTED", "policy");
  }
  return KEYCHAIN_ACCESS_POLICY;
}

export function isDeviceCredential(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length !== DEVICE_CREDENTIAL_LENGTH ||
    !/^[A-Za-z0-9_-]+$/u.test(value)
  ) {
    return false;
  }

  try {
    const decoded = Buffer.from(value, "base64url");
    return (
      decoded.length === DEVICE_CREDENTIAL_BYTES &&
      decoded.toString("base64url") === value
    );
  } catch {
    return false;
  }
}

export function parseDeviceCredential(value: unknown): string {
  if (!isDeviceCredential(value)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "credential");
  }
  return value;
}

function parseFiniteDate(
  value: unknown,
  field: "issuedAt" | "expiresAt",
): Date {
  if (!(value instanceof Date)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", field);
  }

  let time: number;
  try {
    time = Date.prototype.getTime.call(value);
  } catch {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", field);
  }
  if (!Number.isFinite(time)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", field);
  }
  return new Date(time);
}

export function parseDeviceCredentialMetadata(value: unknown): DeviceCredential {
  const fields = ["value", "issuedAt", "expiresAt"] as const;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, fields)) {
    return fail();
  }

  const credential = parseDeviceCredential(readOwnValue(value, "value"));
  const issuedAt = parseFiniteDate(readOwnValue(value, "issuedAt"), "issuedAt");
  const expiresAt = parseFiniteDate(readOwnValue(value, "expiresAt"), "expiresAt");
  if (
    expiresAt.getTime() !== issuedAt.getTime() + DEVICE_CREDENTIAL_TTL_MS
  ) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "expiresAt");
  }

  return Object.freeze({ value: credential, issuedAt, expiresAt });
}

export function isCredentialReasonCode(value: unknown): value is CredentialReasonCode {
  return (
    typeof value === "string" &&
    CREDENTIAL_REASON_CODES.some((reasonCode) => reasonCode === value)
  );
}

export function createCredentialAvailability(
  reasonCode?: unknown,
): CredentialAvailability {
  if (reasonCode === undefined) {
    return Object.freeze({ status: "AVAILABLE" as const });
  }
  if (!isCredentialReasonCode(reasonCode)) {
    return fail("CREDENTIAL_CONTRACT_INPUT_INVALID", "reasonCode");
  }
  return Object.freeze({ status: "PAUSED" as const, reasonCode });
}

/** Convert any internal failure to a stable, value-free external result. */
export function toSafeCredentialAvailability(
  error: unknown,
  fallback: CredentialReasonCode = "CREDENTIAL_UNAVAILABLE",
): CredentialAvailability {
  const reasonCode = error instanceof CredentialContractError &&
    error.code === "CREDENTIAL_POLICY_REJECTED"
    ? "CREDENTIAL_POLICY_REJECTED"
    : fallback;
  return createCredentialAvailability(reasonCode);
}

/**
 * Domain alias for the repository-wide redaction boundary. Callers must use
 * this before a credential-related value is considered for structured logs.
 */
export function redactCredentialLogAttributes(
  value: unknown,
): SafeLogAttributes {
  const redacted = redactLogAttributes(value);
  const forbiddenMarkers = [
    "error",
    "query",
    "raw",
    "stack",
  ];
  for (const key of Object.keys(redacted)) {
    const normalized = key.replace(/[._ -]/gu, "").toLowerCase();
    if (forbiddenMarkers.some((marker) => normalized.includes(marker))) {
      return fail("CREDENTIAL_CONTRACT_INPUT_INVALID");
    }
  }
  return redacted;
}

/** Diagnostic output is deliberately limited to status and the stable code. */
export function createCredentialDiagnostic(
  reasonCode: unknown,
): CredentialAvailability {
  return createCredentialAvailability(reasonCode);
}

import {
  CREDENTIAL_BODY_BYTES,
  CREDENTIAL_MALFORMED,
  KEYCHAIN_ACCESS_DENIED,
  KEYCHAIN_LOCKED,
  KEYCHAIN_MISSING,
  KEYCHAIN_UNAVAILABLE,
  RUNNER_CREDENTIAL_ACCESS_POLICY,
  CredentialContractError,
  assertExactKeychainItemIdentity,
  assertExactKeychainMatchCount,
  createCredentialFailureResult,
  validateKeychainAccessPolicy,
  validateKeychainItemIdentity,
  type CredentialFailureResult,
  type CredentialReasonCode,
  type KeychainAccessPolicy,
  type KeychainItemIdentity,
} from "./credential-contract.js";

/** A successful operation never carries an identity, query, or secret. */
export const KEYCHAIN_OPERATION_OK = "OK" as const;

export type KeychainStoreSuccess = Readonly<{
  ok: true;
  status: typeof KEYCHAIN_OPERATION_OK;
}>;

export type KeychainStoreFailure = CredentialFailureResult &
  Readonly<{ ok: false }>;

export type KeychainStoreOperationResult =
  | KeychainStoreSuccess
  | KeychainStoreFailure;

/**
 * The bridge owns the OS-specific implementation. It must copy `secretBytes`
 * before returning; the store wipes its call-owned copy after every operation.
 * `copyMatching` must use an exact query and return all matches so cardinality
 * can be checked here instead of silently accepting the first item.
 */
export interface KeychainCredentialBackend {
  add(
    identity: KeychainItemIdentity,
    secretBytes: Uint8Array,
    policy: KeychainAccessPolicy,
  ): void;
  copyMatching(
    identity: KeychainItemIdentity,
    policy: KeychainAccessPolicy,
  ): readonly KeychainCredentialMatch[];
  update(
    identity: KeychainItemIdentity,
    secretBytes: Uint8Array,
    policy: KeychainAccessPolicy,
  ): void;
  delete(
    identity: KeychainItemIdentity,
    policy: KeychainAccessPolicy,
  ): void;
}

/** A bridge result contains only the exact non-secret identity and bytes. */
export type KeychainCredentialMatch = Readonly<{
  identity: KeychainItemIdentity;
  secretBytes: Uint8Array;
}>;

/**
 * A bridge can classify OS failures without exposing OS status or messages.
 * Unknown errors are always normalized to KEYCHAIN_UNAVAILABLE by the store.
 */
export class KeychainCredentialBackendError extends Error {
  readonly reasonCode: CredentialReasonCode;

  constructor(reasonCode: unknown) {
    const normalizedReasonCode = isBackendReasonCode(reasonCode)
      ? reasonCode
      : KEYCHAIN_UNAVAILABLE;
    super("Runner Credential Keychain operation failed.");
    this.name = "KeychainCredentialBackendError";
    this.reasonCode = normalizedReasonCode;
  }
}

export { KeychainCredentialBackendError as KeychainBridgeError };

/**
 * The returned bytes are an owned, temporary container. Callers must dispose
 * it immediately after the one operation that needs the Credential. The class
 * is still a Uint8Array so a transport/lifecycle boundary can consume bytes
 * without converting them to a String or JSON value.
 */
export class OwnedKeychainCredentialBytes extends Uint8Array {
  #disposed = false;

  constructor(bytes: Uint8Array) {
    super(bytes);
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.fill(0);
    this.#disposed = true;
  }

  destroy(): void {
    this.dispose();
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }
}

export type KeychainStoreGetSuccess = Readonly<{
  ok: true;
  status: typeof KEYCHAIN_OPERATION_OK;
  value: OwnedKeychainCredentialBytes;
}>;

export type KeychainStoreGetResult =
  | KeychainStoreGetSuccess
  | KeychainStoreFailure;

export class KeychainCredentialStoreConfigurationError extends Error {
  readonly code = KEYCHAIN_UNAVAILABLE;

  constructor() {
    super("Runner Credential Keychain is unavailable.");
    this.name = "KeychainCredentialStoreConfigurationError";
  }
}

const BACKEND_REASON_CODES: readonly CredentialReasonCode[] = [
  KEYCHAIN_LOCKED,
  KEYCHAIN_MISSING,
  KEYCHAIN_ACCESS_DENIED,
  KEYCHAIN_UNAVAILABLE,
];

function isBackendReasonCode(value: unknown): value is CredentialReasonCode {
  return BACKEND_REASON_CODES.some((candidate) => candidate === value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

function readBackendReason(error: unknown): CredentialReasonCode | undefined {
  if (error instanceof KeychainCredentialBackendError) {
    return error.reasonCode;
  }

  if (!isPlainRecord(error)) {
    return undefined;
  }

  try {
    const reasonCode = error.reasonCode;
    return isBackendReasonCode(reasonCode) ? reasonCode : undefined;
  } catch {
    return undefined;
  }
}

function failureResult(
  error: unknown,
  fallbackCode: CredentialReasonCode = KEYCHAIN_UNAVAILABLE,
): KeychainStoreFailure {
  let reasonCode = fallbackCode;

  if (error instanceof CredentialContractError) {
    reasonCode = error.code;
  } else {
    reasonCode = readBackendReason(error) ?? fallbackCode;
  }

  return Object.freeze({
    ok: false as const,
    ...createCredentialFailureResult(reasonCode),
  });
}

function successResult(): KeychainStoreSuccess {
  return Object.freeze({ ok: true as const, status: KEYCHAIN_OPERATION_OK });
}

function wipeBytes(bytes: Uint8Array | undefined): void {
  if (bytes === undefined) {
    return;
  }

  try {
    bytes.fill(0);
  } catch {
    // A detached bridge buffer cannot be read or wiped. It is never exposed.
  }
}

function copySecretBytes(value: unknown): Uint8Array {
  if (!(value instanceof Uint8Array) || value.byteLength !== CREDENTIAL_BODY_BYTES) {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "credential");
  }

  try {
    const copy = new Uint8Array(CREDENTIAL_BODY_BYTES);
    copy.set(value);
    return copy;
  } catch {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "credential");
  }
}

function readClosedMatch(value: unknown): KeychainCredentialMatch {
  if (!isPlainRecord(value)) {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
  }

  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
  }

  if (
    keys.length !== 2 ||
    keys.some(
      (key) => key !== "identity" && key !== "secretBytes",
    )
  ) {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
  }

  const identityDescriptor = Object.getOwnPropertyDescriptor(value, "identity");
  const secretDescriptor = Object.getOwnPropertyDescriptor(value, "secretBytes");
  if (
    identityDescriptor === undefined ||
    !("value" in identityDescriptor) ||
    secretDescriptor === undefined ||
    !("value" in secretDescriptor)
  ) {
    throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
  }

  return {
    identity: validateKeychainItemIdentity(identityDescriptor.value),
    secretBytes: secretDescriptor.value as Uint8Array,
  };
}

function wipeReturnedMatches(matches: readonly unknown[] | undefined): void {
  if (matches === undefined) {
    return;
  }

  try {
    for (const value of matches) {
      try {
        if (!isPlainRecord(value)) {
          continue;
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, "secretBytes");
        if (descriptor !== undefined && "value" in descriptor) {
          const secretBytes = descriptor.value;
          if (secretBytes instanceof Uint8Array) {
            wipeBytes(secretBytes);
          }
        }
      } catch {
        // Never turn cleanup of an untrusted bridge result into a data leak.
      }
    }
  } catch {
    // A malformed result iterator must not escape through a failure path.
  }
}

function requireSingleMatch(
  matches: readonly KeychainCredentialMatch[],
  expectedIdentity: KeychainItemIdentity,
): Uint8Array {
  assertExactKeychainMatchCount(matches.length);
  const match = readClosedMatch(matches[0]);
  assertExactKeychainItemIdentity(match.identity, expectedIdentity);
  return copySecretBytes(match.secretBytes);
}

function isBackend(value: unknown): value is KeychainCredentialBackend {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  try {
    return (
      typeof Reflect.get(value, "add") === "function" &&
      typeof Reflect.get(value, "copyMatching") === "function" &&
      typeof Reflect.get(value, "update") === "function" &&
      typeof Reflect.get(value, "delete") === "function"
    );
  } catch {
    return false;
  }
}

/**
 * Narrow Keychain adapter. No filesystem, environment, child process, or
 * database fallback exists here: an unavailable bridge is a safe failure.
 */
export class KeychainCredentialStore {
  readonly #backend: KeychainCredentialBackend;
  readonly #policy: KeychainAccessPolicy;

  constructor(
    backend: unknown,
    policy: unknown = RUNNER_CREDENTIAL_ACCESS_POLICY,
  ) {
    if (!isBackend(backend)) {
      throw new KeychainCredentialStoreConfigurationError();
    }

    try {
      this.#policy = validateKeychainAccessPolicy(policy);
    } catch {
      throw new KeychainCredentialStoreConfigurationError();
    }

    this.#backend = backend;
  }

  save(identity: unknown, secretBytes: unknown): KeychainStoreOperationResult {
    let ownedBytes: Uint8Array | undefined;
    try {
      const exactIdentity = validateKeychainItemIdentity(identity);
      ownedBytes = copySecretBytes(secretBytes);
      this.#backend.add(exactIdentity, ownedBytes, this.#policy);
      return successResult();
    } catch (error: unknown) {
      return failureResult(error);
    } finally {
      wipeBytes(ownedBytes);
    }
  }

  get(identity: unknown): KeychainStoreGetResult {
    let matches: readonly KeychainCredentialMatch[] | undefined;
    let ownedBytes: Uint8Array | undefined;
    try {
      const exactIdentity = validateKeychainItemIdentity(identity);
      matches = this.#backend.copyMatching(exactIdentity, this.#policy);
      if (!Array.isArray(matches)) {
        throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
      }

      ownedBytes = requireSingleMatch(matches, exactIdentity);
      const resultValue = new OwnedKeychainCredentialBytes(ownedBytes);
      return Object.freeze({
        ok: true as const,
        status: KEYCHAIN_OPERATION_OK,
        value: resultValue,
      });
    } catch (error: unknown) {
      return failureResult(error);
    } finally {
      wipeBytes(ownedBytes);
      wipeReturnedMatches(matches);
    }
  }

  update(identity: unknown, secretBytes: unknown): KeychainStoreOperationResult {
    let matches: readonly KeychainCredentialMatch[] | undefined;
    let ownedBytes: Uint8Array | undefined;
    let replacementBytes: Uint8Array | undefined;
    try {
      const exactIdentity = validateKeychainItemIdentity(identity);
      replacementBytes = copySecretBytes(secretBytes);
      matches = this.#backend.copyMatching(exactIdentity, this.#policy);
      if (!Array.isArray(matches)) {
        throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
      }

      ownedBytes = requireSingleMatch(matches, exactIdentity);
      this.#backend.update(exactIdentity, replacementBytes, this.#policy);
      return successResult();
    } catch (error: unknown) {
      return failureResult(error);
    } finally {
      wipeBytes(ownedBytes);
      wipeBytes(replacementBytes);
      wipeReturnedMatches(matches);
    }
  }

  replace(identity: unknown, secretBytes: unknown): KeychainStoreOperationResult {
    return this.update(identity, secretBytes);
  }

  delete(identity: unknown): KeychainStoreOperationResult {
    let matches: readonly KeychainCredentialMatch[] | undefined;
    let ownedBytes: Uint8Array | undefined;
    try {
      const exactIdentity = validateKeychainItemIdentity(identity);
      matches = this.#backend.copyMatching(exactIdentity, this.#policy);
      if (!Array.isArray(matches)) {
        throw new CredentialContractError(CREDENTIAL_MALFORMED, "keychainItem");
      }

      ownedBytes = requireSingleMatch(matches, exactIdentity);
      this.#backend.delete(exactIdentity, this.#policy);
      return successResult();
    } catch (error: unknown) {
      return failureResult(error);
    } finally {
      wipeBytes(ownedBytes);
      wipeReturnedMatches(matches);
    }
  }
}

export const KeychainStore = KeychainCredentialStore;
export const createKeychainCredentialStore = (
  backend: unknown,
  policy: unknown = RUNNER_CREDENTIAL_ACCESS_POLICY,
): KeychainCredentialStore => new KeychainCredentialStore(backend, policy);

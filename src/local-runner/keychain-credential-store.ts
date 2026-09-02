import {
  KEYCHAIN_ACCESS_POLICY,
  createCredentialAvailability,
  createKeychainItemIdentity,
  parseDeviceCredential,
  parseKeychainAccessPolicy,
  parseKeychainItemIdentity,
  type CredentialAvailability,
  type CredentialReasonCode,
  type KeychainItemIdentity,
  type RunnerCredentialBinding,
} from "@/src/local-runner/credential-contract.js";
import {
  NativeKeychainBridgeProcess,
  type NativeKeychainBridgeResult,
  type NativeKeychainBridgeRunner,
  type NativeKeychainRequest,
} from "./native/keychain-bridge.js";

export const KEYCHAIN_OPERATION_OK = "OK" as const;

export type KeychainStoreSuccess = Readonly<{
  ok: true;
  status: typeof KEYCHAIN_OPERATION_OK;
}>;

export type KeychainStoreFailure = Readonly<{
  ok: false;
  status: "PAUSED";
  reasonCode: CredentialReasonCode;
}>;

export type KeychainStoreOperationResult =
  | KeychainStoreSuccess
  | KeychainStoreFailure;

export type KeychainStoreGetSuccess = Readonly<{
  ok: true;
  status: typeof KEYCHAIN_OPERATION_OK;
  value: string;
}>;

export type KeychainStoreGetResult =
  | KeychainStoreGetSuccess
  | KeychainStoreFailure;

export class KeychainCredentialStoreConfigurationError extends Error {
  readonly code = "CREDENTIAL_UNAVAILABLE" as const;

  constructor() {
    super("Runner Credential Keychain is unavailable.");
    this.name = "KeychainCredentialStoreConfigurationError";
  }
}

class NativeKeychainBridgeError extends Error {
  constructor(readonly reasonCode: CredentialReasonCode) {
    super("Runner Credential Keychain operation failed.");
    this.name = "NativeKeychainBridgeError";
  }
}

function isNativeBridgeRunner(
  value: unknown,
): value is NativeKeychainBridgeRunner {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  try {
    return typeof Reflect.get(value, "run") === "function";
  } catch {
    return false;
  }
}

function successResult(): KeychainStoreSuccess {
  return Object.freeze({ ok: true as const, status: KEYCHAIN_OPERATION_OK });
}

function failureResult(reasonCode: CredentialReasonCode): KeychainStoreFailure {
  const availability: CredentialAvailability =
    createCredentialAvailability(reasonCode);
  if (availability.status !== "PAUSED") {
    throw new Error("Credential failure must be paused.");
  }
  return Object.freeze({
    ok: false as const,
    status: availability.status,
    reasonCode: availability.reasonCode,
  });
}

function safeFailure(error: unknown): KeychainStoreFailure {
  if (error instanceof NativeKeychainBridgeError) {
    return failureResult(error.reasonCode);
  }
  return failureResult("CREDENTIAL_UNAVAILABLE");
}

function isNativeBridgeResult(
  value: unknown,
): value is NativeKeychainBridgeResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const status = Reflect.get(value, "status");
    if (
      status !== "ok" &&
      status !== "not-found" &&
      status !== "access-denied" &&
      status !== "unavailable"
    ) {
      return false;
    }

    const ownKeys = Reflect.ownKeys(value);
    if (status === "ok") {
      if (
        ownKeys.length !== 1 &&
        !(ownKeys.length === 2 && ownKeys.includes("value"))
      ) {
        return false;
      }
      const responseValue = Reflect.get(value, "value");
      return responseValue === undefined || typeof responseValue === "string";
    }

    return ownKeys.length === 1;
  } catch {
    return false;
  }
}

function nativeBridgeFailure(
  result: NativeKeychainBridgeResult,
): never {
  switch (result.status) {
    case "not-found":
      throw new NativeKeychainBridgeError("CREDENTIAL_NOT_FOUND");
    case "access-denied":
      throw new NativeKeychainBridgeError("CREDENTIAL_ACCESS_DENIED");
    case "unavailable":
      throw new NativeKeychainBridgeError("CREDENTIAL_UNAVAILABLE");
    case "ok":
      throw new NativeKeychainBridgeError("CREDENTIAL_UNAVAILABLE");
  }
}

/**
 * Narrow Data Protection Keychain adapter. All CRUD operations are performed
 * by the bundled Security.framework bridge, which fixes the Keychain
 * implementation and signed-target identity at the native boundary.
 * Credential input is sent to that bridge over stdin and is never placed in
 * argv, a file, or the environment. The binding is supplied by the server
 * registration boundary, while each operation revalidates the exact D0
 * identity against that binding.
 */
export class KeychainCredentialStore {
  readonly #binding: RunnerCredentialBinding;
  readonly #nativeRunner: NativeKeychainBridgeRunner;

  constructor(
    binding: unknown,
    policy: unknown = undefined,
    nativeRunner: unknown = new NativeKeychainBridgeProcess(),
  ) {
    if (!isNativeBridgeRunner(nativeRunner)) {
      throw new KeychainCredentialStoreConfigurationError();
    }

    try {
      const identity = createKeychainItemIdentity(binding as RunnerCredentialBinding);
      parseKeychainAccessPolicy(
        policy === undefined ? KEYCHAIN_ACCESS_POLICY : policy,
      );
      this.#binding = Object.freeze({
        runnerId: identity.runnerId,
        ownerUserId: identity.ownerUserId,
        canonicalControlServerOrigin: identity.canonicalControlServerOrigin,
      });
    } catch {
      throw new KeychainCredentialStoreConfigurationError();
    }

    this.#nativeRunner = nativeRunner;
  }

  private exactIdentity(value: unknown): KeychainItemIdentity {
    return parseKeychainItemIdentity(value, this.#binding);
  }

  private executeNative(
    request: NativeKeychainRequest,
  ): NativeKeychainBridgeResult {
    let result: unknown;
    try {
      result = this.#nativeRunner.run(request);
    } catch {
      throw new NativeKeychainBridgeError("CREDENTIAL_UNAVAILABLE");
    }

    if (!isNativeBridgeResult(result)) {
      throw new NativeKeychainBridgeError("CREDENTIAL_UNAVAILABLE");
    }
    if (result.status !== "ok") {
      return nativeBridgeFailure(result);
    }
    return result;
  }

  save(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      const value = parseDeviceCredential(credential);
      this.executeNative({
        operation: "save",
        service: exactIdentity.service,
        account: exactIdentity.account,
        credential: value,
      });
      return successResult();
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }

  get(identity: unknown): KeychainStoreGetResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      const result = this.executeNative({
        operation: "get",
        service: exactIdentity.service,
        account: exactIdentity.account,
      });
      if (result.value === undefined) {
        throw new NativeKeychainBridgeError("CREDENTIAL_UNAVAILABLE");
      }
      return Object.freeze({
        ok: true as const,
        status: KEYCHAIN_OPERATION_OK,
        value: parseDeviceCredential(result.value),
      });
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }

  update(
    identity: unknown,
    credential: unknown,
  ): KeychainStoreOperationResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      const value = parseDeviceCredential(credential);
      this.executeNative({
        operation: "update",
        service: exactIdentity.service,
        account: exactIdentity.account,
        credential: value,
      });
      return successResult();
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }

  replace(
    identity: unknown,
    credential: unknown,
  ): KeychainStoreOperationResult {
    return this.update(identity, credential);
  }

  delete(identity: unknown): KeychainStoreOperationResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      this.executeNative({
        operation: "delete",
        service: exactIdentity.service,
        account: exactIdentity.account,
      });
      return successResult();
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }
}

export const KeychainStore = KeychainCredentialStore;
export const createKeychainCredentialStore = (
  binding: unknown,
  policy?: unknown,
  nativeRunner?: unknown,
): KeychainCredentialStore =>
  new KeychainCredentialStore(binding, policy, nativeRunner);

import { spawnSync } from "node:child_process";

import {
  KEYCHAIN_ACCESS_POLICY,
  createCredentialAvailability,
  createKeychainItemIdentity,
  parseDeviceCredential,
  parseKeychainAccessPolicy,
  parseKeychainItemIdentity,
  type CredentialAvailability,
  type CredentialReasonCode,
  type KeychainAccessPolicy,
  type KeychainItemIdentity,
  type RunnerCredentialBinding,
} from "@/src/local-runner/credential-contract.js";
import {
  NativeKeychainBridgeProcess,
  type NativeKeychainBridgeResult,
  type NativeKeychainBridgeRunner,
  type NativeKeychainRequest,
} from "./native/keychain-bridge.js";

export const SECURITY_CLI_PATH = "/usr/bin/security" as const;
export const KEYCHAIN_OPERATION_OK = "OK" as const;

const LOGIN_KEYCHAIN_COMMAND = "login-keychain" as const;
const LOGIN_KEYCHAIN_DOMAIN = "user" as const;
const LOGIN_KEYCHAIN_PATH_PATTERN =
  /^\/(?:[^/\u0000-\u001f\u007f]+\/)+Library\/Keychains\/login(?:\.keychain-db|\.keychain)$/u;

type SecurityCommandResult = Readonly<{
  exitCode: number | null;
  stdout: string;
  stderr: string;
}>;

export interface SecurityCommandRunner {
  run(args: readonly string[]): SecurityCommandResult;
}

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

class SecurityCommandError extends Error {
  constructor(readonly reasonCode: CredentialReasonCode) {
    super("Runner Credential Keychain operation failed.");
    this.name = "SecurityCommandError";
  }
}

class NativeKeychainBridgeError extends Error {
  constructor(readonly reasonCode: CredentialReasonCode) {
    super("Runner Credential Keychain operation failed.");
    this.name = "NativeKeychainBridgeError";
  }
}

class SecurityCliCommandRunner implements SecurityCommandRunner {
  run(args: readonly string[]): SecurityCommandResult {
    const result = spawnSync(SECURITY_CLI_PATH, [...args], {
      encoding: "utf8",
      maxBuffer: 4096,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 5_000,
    });

    if (result.error !== undefined) {
      throw new SecurityCommandError("CREDENTIAL_UNAVAILABLE");
    }

    return {
      exitCode: result.status,
      stdout: typeof result.stdout === "string" ? result.stdout : "",
      stderr: typeof result.stderr === "string" ? result.stderr : "",
    };
  }
}

function isCommandRunner(value: unknown): value is SecurityCommandRunner {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  try {
    return typeof Reflect.get(value, "run") === "function";
  } catch {
    return false;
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

function isCommandResult(value: unknown): value is SecurityCommandResult {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  try {
    return (
      (typeof Reflect.get(value, "exitCode") === "number" ||
        Reflect.get(value, "exitCode") === null) &&
      typeof Reflect.get(value, "stdout") === "string" &&
      typeof Reflect.get(value, "stderr") === "string"
    );
  } catch {
    return false;
  }
}

function parseLoginKeychainPath(output: string): string | undefined {
  const line = output.replace(/\r?\n$/u, "");
  if (line.length === 0 || /[\r\n\u0000-\u001f\u007f]/u.test(line)) {
    return undefined;
  }

  let path = line;
  if (line.startsWith('"') || line.endsWith('"')) {
    if (!line.startsWith('"') || !line.endsWith('"') || line.length < 2) {
      return undefined;
    }
    path = line.slice(1, -1);
  }

  return LOGIN_KEYCHAIN_PATH_PATTERN.test(path) ? path : undefined;
}

function resolveLoginKeychain(
  policy: KeychainAccessPolicy,
  runner: SecurityCommandRunner,
): string {
  if (policy.keychain !== KEYCHAIN_ACCESS_POLICY.keychain) {
    throw new KeychainCredentialStoreConfigurationError();
  }

  let result: unknown;
  try {
    result = runner.run([
      LOGIN_KEYCHAIN_COMMAND,
      "-d",
      LOGIN_KEYCHAIN_DOMAIN,
    ]);
  } catch {
    throw new KeychainCredentialStoreConfigurationError();
  }

  if (
    !isCommandResult(result) ||
    result.exitCode !== 0 ||
    result.stderr.length > 0
  ) {
    throw new KeychainCredentialStoreConfigurationError();
  }

  const keychainPath = parseLoginKeychainPath(result.stdout);
  if (keychainPath === undefined) {
    throw new KeychainCredentialStoreConfigurationError();
  }
  return keychainPath;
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
  if (
    error instanceof SecurityCommandError ||
    error instanceof NativeKeychainBridgeError
  ) {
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
 * Narrow Keychain adapter. The Login Keychain is resolved once through the
 * user preference domain, then all CRUD operations are performed by the
 * bundled Security.framework bridge. Credential input is sent to that bridge
 * over stdin and is never placed in argv, a file, or the environment. The
 * binding is supplied by the server registration boundary, while each
 * operation revalidates the exact D0 identity against that binding.
 */
export class KeychainCredentialStore {
  readonly #binding: RunnerCredentialBinding;
  readonly #keychainPath: string;
  readonly #nativeRunner: NativeKeychainBridgeRunner;

  constructor(
    binding: unknown,
    runner: unknown = new SecurityCliCommandRunner(),
    policy: unknown = undefined,
    nativeRunner: unknown = new NativeKeychainBridgeProcess(),
  ) {
    if (!isCommandRunner(runner) || !isNativeBridgeRunner(nativeRunner)) {
      throw new KeychainCredentialStoreConfigurationError();
    }

    try {
      const identity = createKeychainItemIdentity(binding as RunnerCredentialBinding);
      const parsedPolicy = parseKeychainAccessPolicy(
        policy === undefined ? KEYCHAIN_ACCESS_POLICY : policy,
      );
      this.#binding = Object.freeze({
        runnerId: identity.runnerId,
        ownerUserId: identity.ownerUserId,
        canonicalControlServerOrigin: identity.canonicalControlServerOrigin,
      });
      this.#keychainPath = resolveLoginKeychain(parsedPolicy, runner);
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
        keychainPath: this.#keychainPath,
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
        keychainPath: this.#keychainPath,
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
        keychainPath: this.#keychainPath,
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
        keychainPath: this.#keychainPath,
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
  runner?: unknown,
  policy?: unknown,
  nativeRunner?: unknown,
): KeychainCredentialStore =>
  new KeychainCredentialStore(binding, runner, policy, nativeRunner);

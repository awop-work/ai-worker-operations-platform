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

export const SECURITY_CLI_PATH = "/usr/bin/security" as const;
export const KEYCHAIN_OPERATION_OK = "OK" as const;

type SecurityCommandResult = Readonly<{
  exitCode: number | null;
  stdout: string;
  stderr: string;
}>;

export interface SecurityCommandRunner {
  run(args: readonly string[], stdin?: string): SecurityCommandResult;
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

class SecurityCliCommandRunner implements SecurityCommandRunner {
  run(args: readonly string[], stdin?: string): SecurityCommandResult {
    const result = spawnSync(SECURITY_CLI_PATH, [...args], {
      encoding: "utf8",
      input: stdin,
      maxBuffer: 4096,
      stdio: ["pipe", "pipe", "pipe"],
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

function classifyFailure(stderr: unknown): CredentialReasonCode {
  if (typeof stderr !== "string") {
    return "CREDENTIAL_UNAVAILABLE";
  }

  const normalized = stderr.toLowerCase();
  if (
    normalized.includes("not found") ||
    normalized.includes("could not be found") ||
    normalized.includes("errsecitemnotfound")
  ) {
    return "CREDENTIAL_NOT_FOUND";
  }

  if (
    normalized.includes("locked") ||
    normalized.includes("access denied") ||
    normalized.includes("not allowed") ||
    normalized.includes("errsecinteractionnotallowed") ||
    normalized.includes("errsecauthfailed")
  ) {
    return "CREDENTIAL_ACCESS_DENIED";
  }

  return "CREDENTIAL_UNAVAILABLE";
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
  if (error instanceof SecurityCommandError) {
    return failureResult(error.reasonCode);
  }
  return failureResult("CREDENTIAL_UNAVAILABLE");
}

function commandSucceeded(result: SecurityCommandResult): boolean {
  return result.exitCode === 0;
}

function commandFailure(result: SecurityCommandResult): never {
  throw new SecurityCommandError(classifyFailure(result.stderr));
}

function credentialFromOutput(output: string): string {
  // `security find-generic-password -w` emits one trailing line ending. Any
  // other output is malformed and is never returned to the caller.
  const value = output.replace(/\r?\n$/u, "");
  return parseDeviceCredential(value);
}

function commandArgs(
  operation: "add" | "find" | "delete",
  identity: KeychainItemIdentity,
  update = false,
): readonly string[] {
  const base = [operation === "add" ? "add-generic-password" : `${operation}-generic-password`, "-a", identity.account, "-s", identity.service];
  if (operation === "find") {
    return [...base, "-w"];
  }
  if (operation === "delete") {
    return base;
  }
  return update ? [...base, "-U", "-w"] : [...base, "-w"];
}

/**
 * Narrow Keychain adapter. Credentials go to the macOS `security` CLI only
 * through stdin; no filesystem, environment, database, or fallback store is
 * used. The binding is supplied by the server registration boundary, while
 * each operation revalidates the exact D0 identity against that binding.
 */
export class KeychainCredentialStore {
  readonly #binding: RunnerCredentialBinding;
  readonly #policy: KeychainAccessPolicy;
  readonly #runner: SecurityCommandRunner;

  constructor(
    binding: unknown,
    runner: unknown = new SecurityCliCommandRunner(),
    policy: unknown = undefined,
  ) {
    if (!isCommandRunner(runner)) {
      throw new KeychainCredentialStoreConfigurationError();
    }

    try {
      const identity = createKeychainItemIdentity(binding as RunnerCredentialBinding);
      this.#binding = Object.freeze({
        runnerId: identity.runnerId,
        ownerUserId: identity.ownerUserId,
        canonicalControlServerOrigin: identity.canonicalControlServerOrigin,
      });
      this.#policy = parseKeychainAccessPolicy(
        policy === undefined ? KEYCHAIN_ACCESS_POLICY : policy,
      );
    } catch {
      throw new KeychainCredentialStoreConfigurationError();
    }

    this.#runner = runner;
  }

  private exactIdentity(value: unknown): KeychainItemIdentity {
    return parseKeychainItemIdentity(value, this.#binding);
  }

  private execute(
    args: readonly string[],
    stdin?: string,
  ): SecurityCommandResult {
    let result: unknown;
    try {
      result = this.#runner.run(args, stdin);
    } catch (error: unknown) {
      throw error instanceof SecurityCommandError
        ? error
        : new SecurityCommandError("CREDENTIAL_UNAVAILABLE");
    }
    if (!isCommandResult(result)) {
      throw new SecurityCommandError("CREDENTIAL_UNAVAILABLE");
    }
    if (!commandSucceeded(result)) {
      return commandFailure(result);
    }
    return result;
  }

  save(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      const value = parseDeviceCredential(credential);
      this.execute(commandArgs("add", exactIdentity), `${value}\n`);
      return successResult();
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }

  get(identity: unknown): KeychainStoreGetResult {
    try {
      const exactIdentity = this.exactIdentity(identity);
      const result = this.execute(commandArgs("find", exactIdentity));
      return Object.freeze({
        ok: true as const,
        status: KEYCHAIN_OPERATION_OK,
        value: credentialFromOutput(result.stdout),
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
      // Preflight makes a missing item fail closed. The update itself is one
      // Keychain operation (`-U`), so no delete-then-add intermediate exists.
      this.getExisting(exactIdentity);
      this.execute(commandArgs("add", exactIdentity, true), `${value}\n`);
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
      this.execute(commandArgs("delete", exactIdentity));
      return successResult();
    } catch (error: unknown) {
      return safeFailure(error);
    }
  }

  private getExisting(identity: KeychainItemIdentity): string {
    const result = this.execute(commandArgs("find", identity));
    return credentialFromOutput(result.stdout);
  }
}

export const KeychainStore = KeychainCredentialStore;
export const createKeychainCredentialStore = (
  binding: unknown,
  runner?: unknown,
  policy?: unknown,
): KeychainCredentialStore =>
  new KeychainCredentialStore(binding, runner, policy);

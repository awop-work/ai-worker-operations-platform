import {
  PairingClientError,
  createPairingClientRequest,
  parseCanonicalControlServerOrigin,
  type PairingClientRequest,
} from "@/src/awop-protocol/pairing-client";
import { readHttpOrigin } from "@/src/shared/runtime-configuration.js";
import type { RunnerRegistration } from "@/src/awop-protocol/runner-protocol-contract";

export type { RunnerRegistration } from "@/src/awop-protocol/runner-protocol-contract";

export const RUNNER_CLI_USAGE_EXIT_CODE = 2 as const;
export const RUNNER_CLI_FAILURE_EXIT_CODE = 1 as const;

export const RUNNER_CLI_INPUT_INVALID_CODE = "RUNNER_CLI_INPUT_INVALID" as const;
export const RUNNER_CLI_OPERATION_FAILED_CODE =
  "RUNNER_CLI_OPERATION_FAILED" as const;
export const RUNNER_CLI_BINDING_INVALID_CODE =
  "RUNNER_CLI_BINDING_INVALID" as const;
export const RUNNER_CLI_PAIRING_REJECTED_CODE =
  "RUNNER_CLI_PAIRING_REJECTED" as const;

export type RunnerCliCommand =
  | Readonly<{
      kind: "register";
      request: PairingClientRequest;
    }>
  | Readonly<{
      kind: "status";
    }>
  | Readonly<{
      kind: "unregister";
    }>;

export type RunnerStatus = Readonly<{
  status: "registered" | "unregistered";
  runnerId?: string;
  ownerUserId?: string;
  controlServerOrigin?: string;
}>;

export type RunnerUnregistration = Readonly<{
  status: "unregistered";
}>;

export type RunnerCliOperations = Readonly<{
  register(request: PairingClientRequest): Promise<unknown>;
  status(): Promise<unknown>;
  unregister(): Promise<unknown>;
}>;

export type RunnerCliIo = Readonly<{
  stdout(message: string): void;
  stderr(message: string): void;
}>;

type RunnerCliErrorCode =
  | typeof RUNNER_CLI_INPUT_INVALID_CODE
  | typeof RUNNER_CLI_OPERATION_FAILED_CODE
  | typeof RUNNER_CLI_BINDING_INVALID_CODE
  | typeof RUNNER_CLI_PAIRING_REJECTED_CODE;

const SAFE_ERROR_MESSAGES: Readonly<Record<RunnerCliErrorCode, string>> = {
  [RUNNER_CLI_INPUT_INVALID_CODE]: "Runner CLI input is invalid.",
  [RUNNER_CLI_OPERATION_FAILED_CODE]: "Runner operation is unavailable.",
  [RUNNER_CLI_BINDING_INVALID_CODE]:
    "Runner registration binding is invalid.",
  [RUNNER_CLI_PAIRING_REJECTED_CODE]: "Pairing Code was rejected.",
};

export class RunnerCliError extends Error {
  constructor(readonly code: RunnerCliErrorCode) {
    super(SAFE_ERROR_MESSAGES[code]);
    this.name = "RunnerCliError";
  }
}

function fail(code: RunnerCliErrorCode): never {
  throw new RunnerCliError(code);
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

function hasOnlyKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return (
    ownKeys.length === keys.length &&
    ownKeys.every((key) => typeof key === "string" && keys.includes(key))
  );
}

function readOwnString(
  value: Record<string, unknown>,
  key: string,
): string | undefined {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, key);
  } catch {
    return undefined;
  }

  if (descriptor === undefined || !("value" in descriptor)) {
    return undefined;
  }
  return typeof descriptor.value === "string" ? descriptor.value : undefined;
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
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

function parseRegistration(value: unknown): RunnerRegistration {
  if (!isPlainRecord(value)) {
    return fail(RUNNER_CLI_BINDING_INVALID_CODE);
  }

  const keys = [
    "status",
    "runnerId",
    "ownerUserId",
    "controlServerOrigin",
  ] as const;
  if (!hasOnlyKeys(value, keys)) {
    return fail(RUNNER_CLI_BINDING_INVALID_CODE);
  }

  const status = readOwnString(value, "status");
  const runnerId = readOwnString(value, "runnerId");
  const ownerUserId = readOwnString(value, "ownerUserId");
  const controlServerOrigin = readOwnString(value, "controlServerOrigin");
  if (
    status !== "registered" ||
    !isSafeOpaqueIdentifier(runnerId) ||
    !isSafeOpaqueIdentifier(ownerUserId) ||
    controlServerOrigin === undefined
  ) {
    return fail(RUNNER_CLI_BINDING_INVALID_CODE);
  }

  try {
    if (parseCanonicalControlServerOrigin(controlServerOrigin) !== controlServerOrigin) {
      return fail(RUNNER_CLI_BINDING_INVALID_CODE);
    }
  } catch {
    return fail(RUNNER_CLI_BINDING_INVALID_CODE);
  }

  return Object.freeze({
    status: "registered" as const,
    runnerId,
    ownerUserId,
    controlServerOrigin,
  });
}

function parseStatus(value: unknown): RunnerStatus {
  if (!isPlainRecord(value)) {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }

  const status = readOwnString(value, "status");
  if (status === "unregistered") {
    if (!hasOnlyKeys(value, ["status"])) {
      return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
    }
    return Object.freeze({ status: "unregistered" as const });
  }

  const keys = [
    "status",
    "runnerId",
    "ownerUserId",
    "controlServerOrigin",
  ] as const;
  if (!hasOnlyKeys(value, keys) || status !== "registered") {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }

  const runnerId = readOwnString(value, "runnerId");
  const ownerUserId = readOwnString(value, "ownerUserId");
  const controlServerOrigin = readOwnString(value, "controlServerOrigin");
  if (
    !isSafeOpaqueIdentifier(runnerId) ||
    !isSafeOpaqueIdentifier(ownerUserId) ||
    controlServerOrigin === undefined
  ) {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }

  try {
    if (parseCanonicalControlServerOrigin(controlServerOrigin) !== controlServerOrigin) {
      return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
    }
  } catch {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }

  return Object.freeze({
    status: "registered" as const,
    runnerId,
    ownerUserId,
    controlServerOrigin,
  });
}

function parseUnregistration(value: unknown): RunnerUnregistration {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, ["status"])) {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }
  if (readOwnString(value, "status") !== "unregistered") {
    return fail(RUNNER_CLI_OPERATION_FAILED_CODE);
  }
  return Object.freeze({ status: "unregistered" as const });
}

function readFlag(
  argv: readonly string[],
  flag: string,
): string | undefined {
  const index = argv.indexOf(flag);
  if (index < 0 || index + 1 >= argv.length) {
    return undefined;
  }
  return argv[index + 1];
}

/** Parse only the three supported commands and their exact argument surface. */
export function parseRunnerCliArgs(argv: readonly string[]): RunnerCliCommand {
  const [command, ...arguments_] = argv;
  if (command === "status" && arguments_.length === 0) {
    return Object.freeze({ kind: "status" as const });
  }
  if (command === "unregister" && arguments_.length === 0) {
    return Object.freeze({ kind: "unregister" as const });
  }

  if (
    command !== "register" ||
    arguments_.length !== 4 ||
    arguments_[0] !== "--server-url" ||
    arguments_[2] !== "--pairing-code"
  ) {
    return fail(RUNNER_CLI_INPUT_INVALID_CODE);
  }

  const serverUrl = readFlag(arguments_, "--server-url");
  const pairingCode = readFlag(arguments_, "--pairing-code");
  if (serverUrl === undefined || pairingCode === undefined) {
    return fail(RUNNER_CLI_INPUT_INVALID_CODE);
  }

  try {
    const canonicalServerUrl = readHttpOrigin(
      { CONTROL_SERVER_URL: serverUrl },
      "CONTROL_SERVER_URL",
    );
    return Object.freeze({
      kind: "register" as const,
      request: createPairingClientRequest(canonicalServerUrl, pairingCode),
    });
  } catch (error: unknown) {
    if (error instanceof PairingClientError) {
      return fail(RUNNER_CLI_INPUT_INVALID_CODE);
    }
    return fail(RUNNER_CLI_INPUT_INVALID_CODE);
  }
}

export const parseCliArgs = parseRunnerCliArgs;

function safeError(error: unknown): RunnerCliError {
  if (error instanceof RunnerCliError) {
    return error;
  }
  return new RunnerCliError(RUNNER_CLI_OPERATION_FAILED_CODE);
}

function writeJson(io: RunnerCliIo, value: unknown): void {
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new Error("serialization failed");
    }
    io.stdout(`${serialized}\n`);
  } catch {
    throw new RunnerCliError(RUNNER_CLI_OPERATION_FAILED_CODE);
  }
}

/** Execute exactly one injected operation; this layer never retries Pairing. */
export async function runRunnerCli(
  argv: readonly string[],
  operations: RunnerCliOperations,
  io: RunnerCliIo,
): Promise<number> {
  let command: RunnerCliCommand;
  try {
    command = parseRunnerCliArgs(argv);
  } catch (error: unknown) {
    const safe = safeError(error);
    io.stderr(`${safe.message}\n`);
    return RUNNER_CLI_USAGE_EXIT_CODE;
  }

  try {
    if (command.kind === "register") {
      const result = parseRegistration(await operations.register(command.request));
      writeJson(io, result);
      return 0;
    }

    if (command.kind === "status") {
      const result = parseStatus(await operations.status());
      writeJson(io, result);
      return 0;
    }

    const result = parseUnregistration(await operations.unregister());
    writeJson(io, result);
    return 0;
  } catch (error: unknown) {
    const safe = safeError(error);
    io.stderr(`${safe.message}\n`);
    return RUNNER_CLI_FAILURE_EXIT_CODE;
  }
}

export const executeRunnerCli = runRunnerCli;

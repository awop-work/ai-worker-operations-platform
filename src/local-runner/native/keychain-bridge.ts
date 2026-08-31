import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const NATIVE_KEYCHAIN_BRIDGE_PATH = fileURLToPath(
  new URL("./keychain-bridge", import.meta.url),
);

// The repository-wide ProcessEnv augmentation requires NODE_ENV for regular
// application processes, while the native bridge must receive no environment.
const EMPTY_BRIDGE_ENVIRONMENT = {} as NodeJS.ProcessEnv;

export type NativeKeychainRequest = Readonly<
  | {
      operation: "save" | "update";
      service: string;
      account: string;
      keychainPath: string;
      credential: string;
    }
  | {
      operation: "get" | "delete";
      service: string;
      account: string;
      keychainPath: string;
    }
>;

export type NativeKeychainBridgeResult = Readonly<{
  status: "ok" | "not-found" | "access-denied" | "unavailable";
  value?: string;
}>;

export interface NativeKeychainBridgeRunner {
  run(request: NativeKeychainRequest): NativeKeychainBridgeResult;
}

function unavailableResult(): NativeKeychainBridgeResult {
  return Object.freeze({ status: "unavailable" as const });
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

function readOwnValue(
  value: Record<string, unknown>,
  key: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function parseBridgeResponse(value: unknown): NativeKeychainBridgeResult {
  if (!isPlainRecord(value)) {
    return unavailableResult();
  }

  const status = readOwnValue(value, "status");
  if (status === "ok") {
    const hasValue = Object.prototype.hasOwnProperty.call(value, "value");
    if (!hasOnlyKeys(value, hasValue ? ["status", "value"] : ["status"])) {
      return unavailableResult();
    }
    const responseValue = hasValue ? readOwnValue(value, "value") : undefined;
    if (responseValue !== undefined && typeof responseValue !== "string") {
      return unavailableResult();
    }
    return Object.freeze({
      status: "ok" as const,
      ...(responseValue === undefined ? {} : { value: responseValue }),
    });
  }

  if (
    (status === "not-found" ||
      status === "access-denied" ||
      status === "unavailable") &&
    hasOnlyKeys(value, ["status"])
  ) {
    return Object.freeze({ status });
  }

  return unavailableResult();
}

/**
 * Runs the bundled Security.framework bridge. The executable receives no
 * argv and no inherited environment; the request is sent only over stdin.
 * The bridge writes a small, stable response to stdout and never emits OS
 * diagnostics.
 */
export class NativeKeychainBridgeProcess
  implements NativeKeychainBridgeRunner
{
  readonly #executablePath: string;

  constructor(executablePath = NATIVE_KEYCHAIN_BRIDGE_PATH) {
    this.#executablePath = executablePath;
  }

  run(request: NativeKeychainRequest): NativeKeychainBridgeResult {
    let serialized: string;
    try {
      serialized = JSON.stringify(request);
    } catch {
      return unavailableResult();
    }

    const result = spawnSync(this.#executablePath, [], {
      encoding: "utf8",
      env: EMPTY_BRIDGE_ENVIRONMENT,
      input: serialized,
      maxBuffer: 16 * 1024,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 5_000,
    });

    if (
      result.error !== undefined ||
      result.status !== 0 ||
      typeof result.stdout !== "string"
    ) {
      return unavailableResult();
    }

    try {
      return parseBridgeResponse(JSON.parse(result.stdout));
    } catch {
      return unavailableResult();
    }
  }
}

export const NativeKeychainBridgeRunner = NativeKeychainBridgeProcess;

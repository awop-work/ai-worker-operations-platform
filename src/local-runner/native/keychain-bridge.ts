import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  KEYCHAIN_ITEM_SERVICE,
  isDeviceCredential,
} from "@/src/local-runner/credential-contract.js";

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
      credential: string;
    }
  | {
      operation: "get" | "delete";
      service: string;
      account: string;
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

function isSafeAccount(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 1024 &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value) &&
    value.startsWith("runner:") &&
    value.includes(":origin:")
  );
}

function parseNativeRequest(value: unknown): NativeKeychainRequest | undefined {
  if (!isPlainRecord(value)) {
    return undefined;
  }

  const operation = readOwnValue(value, "operation");
  const service = readOwnValue(value, "service");
  const account = readOwnValue(value, "account");
  if (
    (operation !== "save" &&
      operation !== "get" &&
      operation !== "update" &&
      operation !== "delete") ||
    service !== KEYCHAIN_ITEM_SERVICE ||
    !isSafeAccount(account)
  ) {
    return undefined;
  }

  if (operation === "save" || operation === "update") {
    if (
      !hasOnlyKeys(value, ["operation", "service", "account", "credential"])
    ) {
      return undefined;
    }
    const credential = readOwnValue(value, "credential");
    return isDeviceCredential(credential)
      ? Object.freeze({
          operation,
          service,
          account,
          credential,
        })
      : undefined;
  }

  return hasOnlyKeys(value, ["operation", "service", "account"])
    ? Object.freeze({ operation, service, account })
    : undefined;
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
 * Runs the fixed native bridge for the signed Runner Host component. The
 * executable receives no argv and no inherited environment; the request is
 * sent only over stdin. The bridge fixes Data Protection Keychain access and
 * has no request field for a keychain path or access group. It writes a small,
 * stable response to stdout and never emits OS diagnostics.
 */
export class NativeKeychainBridgeProcess implements NativeKeychainBridgeRunner {
  run(request: NativeKeychainRequest): NativeKeychainBridgeResult {
    const parsedRequest = parseNativeRequest(request);
    if (parsedRequest === undefined) {
      return unavailableResult();
    }

    let serialized: string;
    try {
      serialized = JSON.stringify(parsedRequest);
    } catch {
      return unavailableResult();
    }

    const result = spawnSync(NATIVE_KEYCHAIN_BRIDGE_PATH, [], {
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

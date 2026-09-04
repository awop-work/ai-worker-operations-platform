#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  D3_HOST_BUNDLE_PATH_ENV,
  preflightD3HostBundle,
} from "./macos-d3-host-bundle.js";
import {
  d3DefaultFileSystem,
  d3DefaultProcessRunner,
  executeVerifiedHost,
  runD3HostSideAttempt as runD3HostSideAttemptInBroker,
} from "./macos-d3-host-broker.js";
import type { D3HostBrokerRuntime } from "./macos-d3-host-broker.js";

export {
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_PROTOCOL_INFO_KEY,
  D3_HOST_PROTOCOL_VERSION,
  D3_HOST_EXECUTABLE_NAME,
  D3_CHILD_EXECUTABLE_NAME,
  D3_BRIDGE_EXECUTABLE_NAME,
} from "./macos-d3-host-bundle.js";
export {
  D3_HOST_TIMEOUT_MS,
  D3_HOST_MAX_BUFFER_BYTES,
} from "./macos-d3-host-broker.js";

export const D3_ATTEMPT_TICKET_ID = "AWOP-05-03-D3" as const;
export const D3_HOST_REQUEST_SCHEMA_VERSION = 1 as const;
export const D3_HOST_OPERATION = "run-fixed-evidence" as const;
export const D3_HOST_ENVIRONMENT_KEYS = Object.freeze([
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "TMPDIR",
] as const);

const D3_HOST_ENVIRONMENT_PATH = "/usr/bin:/bin:/usr/sbin:/sbin" as const;

export const D3_BROKER_SCRIPT = fileURLToPath(
  new URL("./macos-d3-host-runner.js", import.meta.url),
);

export const D3_SAFE_STATUSES = Object.freeze([
  "PASS",
  "NOT_RUN",
  "RELEASE_BLOCKER",
] as const);
export type D3SafeStatus = (typeof D3_SAFE_STATUSES)[number];

export const D3_REASON_CODES = Object.freeze([
  "D3_EVIDENCE_CONFIRMED",
  "D3_HOST_BUNDLE_NOT_CONFIGURED",
  "D3_HOST_BUNDLE_INVALID",
  "D3_HOST_LAYOUT_INVALID",
  "D3_HOST_PROTOCOL_UNAVAILABLE",
  "D3_PROVISIONING_PROFILE_INVALID",
  "D3_SIGNATURE_INVALID",
  "D3_ENTITLEMENTS_INVALID",
  "D3_REQUEST_INVALID",
  "D3_HOST_PROCESS_FAILED",
  "D3_HOST_TIMEOUT",
  "D3_HOST_RESPONSE_INVALID",
  "D3_RESULT_MISMATCH",
  "D3_CLEANUP_FAILED",
  "D3_TEMPORARY_AREA_UNAVAILABLE",
  "D3_UNSUPPORTED_PLATFORM",
] as const);
export type D3ReasonCode = (typeof D3_REASON_CODES)[number];

export type D3HostRequest = Readonly<{
  schemaVersion: typeof D3_HOST_REQUEST_SCHEMA_VERSION;
  operation: typeof D3_HOST_OPERATION;
  requestId: string;
}>;

export type D3HostSafeResult = Readonly<{
  schemaVersion: typeof D3_HOST_REQUEST_SCHEMA_VERSION;
  status: D3SafeStatus;
  reasonCode: D3ReasonCode;
  matched: boolean;
  cleanup: D3SafeStatus;
}>;

export type D3ProcessOptions = Readonly<{
  cwd?: string;
  env: NodeJS.ProcessEnv;
  input?: string;
  timeout?: number;
  maxBuffer?: number;
  encoding: "utf8";
  stdio:
    | ["ignore", "ignore", "ignore"]
    | ["ignore", "pipe", "ignore"]
    | ["pipe", "pipe", "ignore"];
}>;

export type D3ProcessResult = Readonly<{
  status: number | null;
  stdout?: string;
  error?: unknown;
}>;

export type D3ProcessRunner = (
  command: string,
  args: readonly string[],
  options: D3ProcessOptions,
) => D3ProcessResult;

export type D3FileStat = Readonly<{
  isFile: () => boolean;
  isDirectory: () => boolean;
  mode: number;
}>;

export type D3HostFileSystem = Readonly<{
  realpath: (path: string) => string;
  stat: (path: string) => D3FileStat;
  makeTemporaryDirectory: () => string;
  writeFile: (path: string, content: string) => void;
  readFile: (path: string) => string;
  removeDirectory: (path: string) => void;
  setPrivatePermissions: (path: string) => void;
}>;

export type D3HostRunnerOptions = Readonly<{
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  arch?: string;
  processRunner?: D3ProcessRunner;
  fileSystem?: D3HostFileSystem;
  requestIdFactory?: () => string;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readOwnValue(value: Record<string, unknown>, key: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  try {
    const ownKeys = Reflect.ownKeys(value);
    return (
      ownKeys.length === keys.length &&
      ownKeys.every((key) => typeof key === "string" && keys.includes(key))
    );
  } catch {
    return false;
  }
}

function isD3SafeStatus(value: unknown): value is D3SafeStatus {
  return typeof value === "string" &&
    (D3_SAFE_STATUSES as readonly string[]).includes(value);
}

function isD3ReasonCode(value: unknown): value is D3ReasonCode {
  return typeof value === "string" &&
    (D3_REASON_CODES as readonly string[]).includes(value);
}

function safeResult(
  status: D3SafeStatus,
  reasonCode: D3ReasonCode,
  matched = false,
  cleanup: D3SafeStatus = "NOT_RUN",
): D3HostSafeResult {
  if (status === "PASS" && !matched) {
    return Object.freeze({
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "RELEASE_BLOCKER",
      reasonCode: "D3_RESULT_MISMATCH",
      matched: false,
      cleanup,
    });
  }
  if (status === "PASS" && cleanup !== "PASS") {
    return Object.freeze({
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "RELEASE_BLOCKER",
      reasonCode: "D3_CLEANUP_FAILED",
      matched: false,
      cleanup,
    });
  }
  return Object.freeze({
    schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
    status,
    reasonCode,
    matched: status === "PASS" ? matched : false,
    cleanup,
  });
}

export function parseD3HostRequest(value: unknown): D3HostRequest | null {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["schemaVersion", "operation", "requestId"])
  ) {
    return null;
  }
  const schemaVersion = readOwnValue(value, "schemaVersion");
  const operation = readOwnValue(value, "operation");
  const requestId = readOwnValue(value, "requestId");
  if (
    schemaVersion !== D3_HOST_REQUEST_SCHEMA_VERSION ||
    operation !== D3_HOST_OPERATION ||
    typeof requestId !== "string" ||
    !/^[A-Za-z0-9_-]{1,128}$/u.test(requestId)
  ) {
    return null;
  }
  return Object.freeze({
    schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
    operation: D3_HOST_OPERATION,
    requestId,
  });
}

export function parseD3HostSafeResult(value: unknown): D3HostSafeResult | null {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["schemaVersion", "status", "reasonCode", "matched", "cleanup"])
  ) {
    return null;
  }
  const schemaVersion = readOwnValue(value, "schemaVersion");
  const status = readOwnValue(value, "status");
  const reasonCode = readOwnValue(value, "reasonCode");
  const matched = readOwnValue(value, "matched");
  const cleanup = readOwnValue(value, "cleanup");
  if (
    schemaVersion !== D3_HOST_REQUEST_SCHEMA_VERSION ||
    !isD3SafeStatus(status) ||
    !isD3ReasonCode(reasonCode) ||
    typeof matched !== "boolean" ||
    !isD3SafeStatus(cleanup)
  ) {
    return null;
  }
  if (
    status === "PASS" &&
    (reasonCode !== "D3_EVIDENCE_CONFIRMED" || !matched || cleanup !== "PASS")
  ) return null;
  if (status !== "PASS" && matched) return null;
  return Object.freeze({
    schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
    status,
    reasonCode,
    matched,
    cleanup,
  });
}

export function createD3HostRequest(
  requestId = randomUUID().replaceAll("-", ""),
): D3HostRequest {
  const request = parseD3HostRequest({
    schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
    operation: D3_HOST_OPERATION,
    requestId,
  });
  if (request === null) throw new Error("D3 request id is invalid");
  return request;
}

export function isD3Attempt(ticketId: string): boolean {
  return ticketId === D3_ATTEMPT_TICKET_ID;
}

export function buildD3HostEnvironment(
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const safe: NodeJS.ProcessEnv = { PATH: D3_HOST_ENVIRONMENT_PATH };
  for (const key of D3_HOST_ENVIRONMENT_KEYS) {
    if (key === "PATH") continue;
    const value = sourceEnvironment[key];
    if (
      typeof value === "string" &&
      value.length > 0 &&
      !/[\u0000-\u001f\u007f]/u.test(value)
    ) {
      safe[key] = value;
    }
  }
  return safe;
}

export function buildD3BrokerEnvironment(
  sourceEnvironment: NodeJS.ProcessEnv,
  bundlePath: string,
): NodeJS.ProcessEnv {
  const safe = buildD3HostEnvironment(sourceEnvironment);
  safe[D3_HOST_BUNDLE_PATH_ENV] = bundlePath;
  return safe;
}

function createBrokerRuntime(options: D3HostRunnerOptions): D3HostBrokerRuntime {
  return Object.freeze({
    brokerScript: D3_BROKER_SCRIPT,
    fileSystem: options.fileSystem ?? d3DefaultFileSystem,
    processRunner: options.processRunner ?? d3DefaultProcessRunner,
    buildHostEnvironment: buildD3HostEnvironment,
    buildBrokerEnvironment: buildD3BrokerEnvironment,
    createRequest: createD3HostRequest,
    parseSafeResult: parseD3HostSafeResult,
    safeResult,
    ...(options.requestIdFactory === undefined
      ? {}
      : { requestIdFactory: options.requestIdFactory }),
  });
}

export function executeD3HostRequest(
  input: unknown,
  options: D3HostRunnerOptions = {},
): D3HostSafeResult {
  const request = parseD3HostRequest(input);
  if (request === null) return safeResult("NOT_RUN", "D3_REQUEST_INVALID");

  try {
    const environment = options.env ?? process.env;
    const runtime = createBrokerRuntime(options);
    const preflight = preflightD3HostBundle(
      environment,
      options.platform ?? process.platform,
      options.arch ?? process.arch,
      runtime.fileSystem,
      runtime.processRunner,
      buildD3HostEnvironment,
      safeResult,
    );
    if (!preflight.ok) return preflight.result;
    return executeVerifiedHost(request, preflight.layout, environment, runtime);
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
}

export function runD3HostSideAttempt(
  options: D3HostRunnerOptions = {},
  runtimeRootOverride?: string,
): D3HostSafeResult {
  return runD3HostSideAttemptInBroker(
    options,
    runtimeRootOverride,
    createBrokerRuntime(options),
  );
}

export function formatD3HostResultForWorker(result: D3HostSafeResult): string {
  return [
    "status=" + result.status,
    "reasonCode=" + result.reasonCode,
    "matched=" + String(result.matched),
    "cleanup=" + result.cleanup,
  ].join(" ");
}

function parseRequestText(input: string): unknown | null {
  if (Buffer.byteLength(input, "utf8") > 4_096) return null;
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return null;
  }
}

export function main(argv = process.argv.slice(2)): void {
  let result: D3HostSafeResult;
  if (argv.length !== 0) {
    result = safeResult("NOT_RUN", "D3_REQUEST_INVALID");
  } else {
    try {
      const input = readFileSync(0, { encoding: "utf8" });
      const parsed = parseRequestText(input);
      result = executeD3HostRequest(parsed);
    } catch {
      result = safeResult("NOT_RUN", "D3_REQUEST_INVALID");
    }
  }
  process.stdout.write(JSON.stringify(result) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

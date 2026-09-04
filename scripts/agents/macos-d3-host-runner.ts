#!/usr/bin/env node
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const D3_ATTEMPT_TICKET_ID = "AWOP-05-03-D3" as const;
export const D3_HOST_BUNDLE_PATH_ENV = "AWOP_D3_HOST_BUNDLE_PATH" as const;
export const D3_HOST_REQUEST_SCHEMA_VERSION = 1 as const;
export const D3_HOST_OPERATION = "run-fixed-evidence" as const;
export const D3_HOST_PROTOCOL_INFO_KEY = "AWOPD3HostProtocolVersion" as const;
export const D3_HOST_PROTOCOL_VERSION = "1" as const;

export const D3_HOST_EXECUTABLE_NAME = "AWOPSandboxHost" as const;
export const D3_CHILD_EXECUTABLE_NAME = "AWOPSandboxChild" as const;
export const D3_BRIDGE_EXECUTABLE_NAME = "AWOPKeychainBridge" as const;
export const D3_HOST_TIMEOUT_MS = 30_000 as const;
export const D3_HOST_MAX_BUFFER_BYTES = 16_384 as const;

export const D3_HOST_ENVIRONMENT_KEYS = Object.freeze([
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "TMPDIR",
] as const);

const D3_HOST_ENVIRONMENT_PATH = "/usr/bin:/bin:/usr/sbin:/sbin" as const;
const D3_HOST_BROKER_PREFIX = "awop-d3-host-" as const;
const D3_REQUEST_FILE = "request.json" as const;
const D3_RESPONSE_FILE = "response.json" as const;
const D3_MAX_REQUEST_BYTES = 4_096 as const;
const D3_MAX_RESPONSE_BYTES = 16_384 as const;
const D3_MAX_MACOS_VERSION_BYTES = 64 as const;
const D3_SUPPORTED_MACOS_MAJOR = 26 as const;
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

type D3BundleLayout = Readonly<{
  bundlePath: string;
  hostPath: string;
  childPath: string;
  bridgePath: string;
  profilePath: string;
  infoPath: string;
}>;

type D3Preflight =
  | Readonly<{ ok: true; layout: D3BundleLayout }>
  | Readonly<{ ok: false; result: D3HostSafeResult }>;

type D3BundleInfo = Readonly<{
  bundleIdentifier: string;
}>;

type D3ApplicationIdentity = Readonly<{
  prefix: string;
  bundleIdentifier: string;
}>;

type D3ProvisioningProfile = Readonly<{
  applicationIdentity: D3ApplicationIdentity;
  applicationIdentifierPrefix: string;
  teamIdentifier: string;
}>;

type D3PlistTag =
  | "string"
  | "array"
  | "dict"
  | "true"
  | "false"
  | "integer"
  | "real"
  | "date"
  | "data";

type D3PlistElement = Readonly<{
  tag: D3PlistTag;
  text: string;
  end: number;
}>;

const DEFAULT_FILE_SYSTEM: D3HostFileSystem = Object.freeze({
  realpath: realpathSync,
  stat: (path: string): D3FileStat => statSync(path),
  makeTemporaryDirectory: (): string => mkdtempSync(join(tmpdir(), D3_HOST_BROKER_PREFIX)),
  writeFile: (path: string, content: string): void => {
    writeFileSync(path, content, { encoding: "utf8", mode: 0o600 });
  },
  readFile: (path: string): string => readFileSync(path, { encoding: "utf8" }),
  removeDirectory: (path: string): void => {
    rmSync(path, { force: true, recursive: true });
  },
  setPrivatePermissions: (path: string): void => {
    chmodSync(path, 0o700);
  },
});

const DEFAULT_PROCESS_RUNNER: D3ProcessRunner = (
  command,
  args,
  options,
): D3ProcessResult => {
  const result = spawnSync(command, [...args], {
    cwd: options.cwd,
    env: options.env,
    input: options.input,
    timeout: options.timeout,
    maxBuffer: options.maxBuffer,
    encoding: options.encoding,
    stdio: options.stdio,
  });
  return Object.freeze({
    status: result.status,
    ...(typeof result.stdout === "string" ? { stdout: result.stdout } : {}),
    ...(result.error === undefined ? {} : { error: result.error }),
  });
};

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
    if (typeof value === "string" && value.length > 0 && !/[\u0000-\u001f\u007f]/u.test(value)) {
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

function configuredBundlePath(environment: NodeJS.ProcessEnv): string | null {
  const value = environment[D3_HOST_BUNDLE_PATH_ENV];
  if (typeof value !== "string" || value.trim() === "") return null;
  return value.trim();
}

function configuredRuntimeRoot(
  environment: NodeJS.ProcessEnv,
  override?: string,
): string | null {
  const value = override ?? environment.AWOP_RUNTIME_ROOT;
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return null;
  }
  return value.trim();
}

function pathIsWithin(parent: string, candidate: string): boolean {
  const value = relative(resolve(parent), resolve(candidate));
  return value === "" || (!value.startsWith("..") && !isAbsolute(value));
}

function safeFile(
  path: string,
  bundlePath: string,
  fileSystem: D3HostFileSystem,
  executable: boolean,
): boolean {
  try {
    const canonical = fileSystem.realpath(path);
    const stats = fileSystem.stat(canonical);
    return (
      pathIsWithin(bundlePath, canonical) &&
      stats.isFile() &&
      (!executable || (stats.mode & 0o111) !== 0)
    );
  } catch {
    return false;
  }
}

function bundleLayout(
  configuredPath: string,
  fileSystem: D3HostFileSystem,
): D3BundleLayout | null {
  if (!isAbsolute(configuredPath) || /[\u0000-\u001f\u007f]/u.test(configuredPath)) return null;
  try {
    const bundlePath = fileSystem.realpath(configuredPath);
    const bundleStats = fileSystem.stat(bundlePath);
    if (!bundleStats.isDirectory() || extname(bundlePath) !== ".app") return null;

    const contentsPath = join(bundlePath, "Contents");
    const macOsPath = join(contentsPath, "MacOS");
    const hostPath = join(macOsPath, D3_HOST_EXECUTABLE_NAME);
    const childPath = join(macOsPath, D3_CHILD_EXECUTABLE_NAME);
    const bridgePath = join(macOsPath, D3_BRIDGE_EXECUTABLE_NAME);
    const profilePath = join(contentsPath, "embedded.provisionprofile");
    const infoPath = join(contentsPath, "Info.plist");

    if (
      !safeFile(hostPath, bundlePath, fileSystem, true) ||
      !safeFile(childPath, bundlePath, fileSystem, true) ||
      !safeFile(bridgePath, bundlePath, fileSystem, true) ||
      !safeFile(profilePath, bundlePath, fileSystem, false) ||
      !safeFile(infoPath, bundlePath, fileSystem, false)
    ) {
      return null;
    }

    return Object.freeze({
      bundlePath,
      hostPath: fileSystem.realpath(hostPath),
      childPath: fileSystem.realpath(childPath),
      bridgePath: fileSystem.realpath(bridgePath),
      profilePath: fileSystem.realpath(profilePath),
      infoPath: fileSystem.realpath(infoPath),
    });
  } catch {
    return null;
  }
}

function successful(result: D3ProcessResult): boolean {
  return result.error === undefined && result.status === 0;
}

function commandOptions(
  environment: NodeJS.ProcessEnv,
  stdio:
    | ["ignore", "ignore", "ignore"]
    | ["ignore", "pipe", "ignore"]
    | ["pipe", "pipe", "ignore"],
): D3ProcessOptions {
  return {
    env: environment,
    encoding: "utf8",
    stdio,
  };
}

function hasPlistStructure(value: string): boolean {
  const text = value.trim();
  return (
    text.startsWith("<?xml") &&
    text.includes("<plist") &&
    text.includes("<dict") &&
    text.includes("</dict>") &&
    text.includes("</plist>")
  );
}

function plistElementAt(value: string, offset: number): D3PlistElement | null {
  const tail = value.slice(offset);
  const opening = tail.match(/^\s*<(string|array|dict|true|false|integer|real|date|data)(?:\s*\/>|>)/u);
  if (!opening || opening[1] === undefined) return null;
  const tag = opening[1] as D3PlistTag;
  const contentStart = offset + opening[0].length;
  const openingToken = opening[0].trimStart();
  if (tag === "true" || tag === "false") {
    return /\/>$/u.test(openingToken)
      ? Object.freeze({ tag, text: "", end: contentStart })
      : null;
  }
  if (tag !== "array" && tag !== "dict") {
    const closingTag = `</${tag}>`;
    const closing = value.indexOf(closingTag, contentStart);
    if (closing < 0) return null;
    return Object.freeze({
      tag,
      text: value.slice(contentStart, closing),
      end: closing + closingTag.length,
    });
  }

  const stack: Array<"array" | "dict"> = [tag];
  const tokenPattern = /<(\/?)((?:array)|(?:dict))(?:\s*\/>|>)/gu;
  tokenPattern.lastIndex = contentStart;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(value)) !== null) {
    const closing = match[1] === "/";
    const childTag = match[2] as "array" | "dict";
    const token = match[0];
    const selfClosing = /\/>$/u.test(token);
    if (selfClosing) continue;
    if (closing) {
      if (stack.at(-1) !== childTag) return null;
      stack.pop();
      if (stack.length === 0) {
        return Object.freeze({
          tag,
          text: value.slice(contentStart, match.index),
          end: match.index + token.length,
        });
      }
    } else {
      stack.push(childTag);
    }
  }
  return null;
}

function plistElementAfterKey(value: string, key: string): D3PlistElement | null {
  const plistOpen = value.match(/<plist(?:\s[^>]*)?>/u);
  const root = plistOpen?.index === undefined
    ? null
    : plistElementAt(value, plistOpen.index + plistOpen[0].length);
  const dictionary = plistOpen?.index === undefined
    ? value
    : root?.tag === "dict"
      ? root.text
      : null;
  if (dictionary === null) return null;

  let offset = 0;
  let found: D3PlistElement | null = null;
  while (offset < dictionary.length) {
    if (dictionary.slice(offset).trim() === "") break;
    const keyMatch = dictionary.slice(offset).match(/^\s*<key>([^<]*)<\/key>/u);
    if (!keyMatch || keyMatch[1] === undefined) return null;
    const element = plistElementAt(dictionary, offset + keyMatch[0].length);
    if (!element) return null;
    if (keyMatch[1] === key) {
      if (found !== null) return null;
      found = element;
    }
    offset = element.end;
  }
  return found;
}

function plistStringValue(value: string, key: string): string | null {
  const element = plistElementAfterKey(value, key);
  if (!element || element.tag !== "string") return null;
  const text = element.text.trim();
  return text === "" ? null : text;
}

function plistStringArray(element: D3PlistElement): readonly string[] | null {
  if (element.tag !== "array") return null;
  const values: string[] = [];
  let offset = 0;
  while (offset < element.text.length) {
    if (element.text.slice(offset).trim() === "") break;
    const child = plistElementAt(element.text, offset);
    if (!child || child.tag !== "string") return null;
    const text = child.text.trim();
    if (text === "") return null;
    values.push(text);
    offset = child.end;
  }
  return values;
}

function plistStringArrayValue(value: string, key: string): readonly string[] | null {
  const element = plistElementAfterKey(value, key);
  return element ? plistStringArray(element) : null;
}

function plistBooleanValue(value: string, key: string, expected: "true" | "false"): boolean {
  return plistElementAfterKey(value, key)?.tag === expected;
}

function validAppleIdentityComponent(value: string): boolean {
  return /^[A-Z0-9]{10}$/u.test(value);
}

function validBundleIdentifier(value: string): boolean {
  return value.length <= 255 &&
    /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*$/u.test(value);
}

function parseApplicationIdentity(value: string | null): D3ApplicationIdentity | null {
  if (value === null) return null;
  const separator = value.indexOf(".");
  if (separator <= 0 || separator === value.length - 1) return null;
  const prefix = value.slice(0, separator);
  const bundleIdentifier = value.slice(separator + 1);
  if (!validAppleIdentityComponent(prefix) || !validBundleIdentifier(bundleIdentifier)) return null;
  return Object.freeze({ prefix, bundleIdentifier });
}

function infoPlistDeclaresHostProtocol(
  path: string,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): D3BundleInfo | null {
  const result = processRunner(
    "/usr/bin/plutil",
    ["-convert", "xml1", "-o", "-", path],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_MAX_RESPONSE_BYTES,
    },
  );
  if (!successful(result) || typeof result.stdout !== "string" || !hasPlistStructure(result.stdout)) {
    return null;
  }
  if (
    plistStringValue(result.stdout, "CFBundleExecutable") !== D3_HOST_EXECUTABLE_NAME ||
    plistStringValue(result.stdout, D3_HOST_PROTOCOL_INFO_KEY) !== D3_HOST_PROTOCOL_VERSION
  ) {
    return null;
  }
  const bundleIdentifier = plistStringValue(result.stdout, "CFBundleIdentifier");
  if (bundleIdentifier === null || !validBundleIdentifier(bundleIdentifier)) return null;
  return Object.freeze({ bundleIdentifier });
}

function readEntitlements(
  path: string,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): string | null {
  const result = processRunner(
    "/usr/bin/codesign",
    ["--display", "--entitlements", "-", "--xml", path],
    commandOptions(environment, ["ignore", "pipe", "ignore"]),
  );
  if (!successful(result) || typeof result.stdout !== "string") return null;
  return result.stdout;
}

function decodeProvisioningProfile(value: string): D3ProvisioningProfile | null {
  if (!hasPlistStructure(value)) return null;
  const entitlements = plistElementAfterKey(value, "Entitlements");
  if (!entitlements || entitlements.tag !== "dict") return null;
  const applicationIdentity = parseApplicationIdentity(
    plistStringValue(entitlements.text, "com.apple.application-identifier"),
  );
  const teamIdentifier = plistStringValue(
    entitlements.text,
    "com.apple.developer.team-identifier",
  );
  const profileTeams = plistStringArrayValue(value, "TeamIdentifier");
  const applicationPrefixes = plistStringArrayValue(value, "ApplicationIdentifierPrefix");
  const profileTeamIdentifier = profileTeams?.[0] ?? null;
  const applicationIdentifierPrefix = applicationPrefixes?.[0] ?? null;
  if (
    !applicationIdentity ||
    teamIdentifier === null ||
    !validAppleIdentityComponent(teamIdentifier) ||
    profileTeams === null ||
    profileTeams.length !== 1 ||
    profileTeamIdentifier === null ||
    !validAppleIdentityComponent(profileTeamIdentifier) ||
    applicationPrefixes === null ||
    applicationPrefixes.length !== 1 ||
    applicationIdentifierPrefix === null ||
    !validAppleIdentityComponent(applicationIdentifierPrefix) ||
    profileTeamIdentifier !== teamIdentifier ||
    applicationIdentity.prefix !== applicationIdentifierPrefix
  ) {
    return null;
  }
  return Object.freeze({
    applicationIdentity,
    applicationIdentifierPrefix,
    teamIdentifier,
  });
}

function signedComponentIdentity(
  value: string,
  expected: D3ProvisioningProfile,
): boolean {
  const identity = parseApplicationIdentity(
    plistStringValue(value, "com.apple.application-identifier"),
  );
  return identity !== null &&
    identity.prefix === expected.applicationIdentifierPrefix &&
    identity.bundleIdentifier === expected.applicationIdentity.bundleIdentifier &&
    plistStringValue(value, "com.apple.developer.team-identifier") === expected.teamIdentifier;
}

function macOsVersionIsSupported(
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): boolean {
  const result = processRunner(
    "/usr/bin/sw_vers",
    ["-productVersion"],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_MAX_MACOS_VERSION_BYTES,
    },
  );
  if (!successful(result) || typeof result.stdout !== "string") return false;
  const version = result.stdout.trim();
  return new RegExp(
    `^${String(D3_SUPPORTED_MACOS_MAJOR)}\\.\\d+(?:\\.\\d+)?$`,
    "u",
  ).test(version);
}

function verifyBundle(
  layout: D3BundleLayout,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): D3HostSafeResult | null {
  const signature = processRunner(
    "/usr/bin/codesign",
    ["--verify", "--deep", "--strict", layout.bundlePath],
    commandOptions(environment, ["ignore", "ignore", "ignore"]),
  );
  if (!successful(signature)) return safeResult("NOT_RUN", "D3_SIGNATURE_INVALID");

  for (const path of [layout.hostPath, layout.childPath, layout.bridgePath]) {
    const individualSignature = processRunner(
      "/usr/bin/codesign",
      ["--verify", "--strict", path],
      commandOptions(environment, ["ignore", "ignore", "ignore"]),
    );
    if (!successful(individualSignature)) return safeResult("NOT_RUN", "D3_SIGNATURE_INVALID");
  }

  const profile = processRunner(
    "/usr/bin/security",
    ["cms", "-D", "-i", layout.profilePath],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_MAX_RESPONSE_BYTES,
    },
  );
  if (!successful(profile) || typeof profile.stdout !== "string") {
    return safeResult("NOT_RUN", "D3_PROVISIONING_PROFILE_INVALID");
  }
  const decodedProfile = decodeProvisioningProfile(profile.stdout);
  const info = infoPlistDeclaresHostProtocol(layout.infoPath, environment, processRunner);
  if (info === null) return safeResult("NOT_RUN", "D3_HOST_PROTOCOL_UNAVAILABLE");
  if (
    decodedProfile === null ||
    decodedProfile.applicationIdentity.bundleIdentifier !== info.bundleIdentifier
  ) {
    return safeResult("NOT_RUN", "D3_PROVISIONING_PROFILE_INVALID");
  }

  const hostEntitlements = readEntitlements(layout.hostPath, environment, processRunner);
  const childEntitlements = readEntitlements(layout.childPath, environment, processRunner);
  const bridgeEntitlements = readEntitlements(layout.bridgePath, environment, processRunner);
  if (
    hostEntitlements === null ||
    childEntitlements === null ||
    bridgeEntitlements === null ||
    !hasPlistStructure(hostEntitlements) ||
    !hasPlistStructure(childEntitlements) ||
    !hasPlistStructure(bridgeEntitlements) ||
    !plistBooleanValue(hostEntitlements, "com.apple.security.app-sandbox", "true") ||
    !plistBooleanValue(childEntitlements, "com.apple.security.app-sandbox", "true") ||
    !plistBooleanValue(childEntitlements, "com.apple.security.inherit", "true") ||
    !plistBooleanValue(bridgeEntitlements, "com.apple.security.app-sandbox", "true") ||
    !signedComponentIdentity(hostEntitlements, decodedProfile) ||
    !signedComponentIdentity(childEntitlements, decodedProfile) ||
    !signedComponentIdentity(bridgeEntitlements, decodedProfile)
  ) {
    return safeResult("NOT_RUN", "D3_ENTITLEMENTS_INVALID");
  }

  return null;
}

function preflightD3HostBundle(
  environment: NodeJS.ProcessEnv,
  platform: NodeJS.Platform,
  arch: string,
  fileSystem: D3HostFileSystem,
  processRunner: D3ProcessRunner,
): D3Preflight {
  if (platform !== "darwin" || arch !== "arm64") {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM"),
    });
  }

  const configuredPath = configuredBundlePath(environment);
  if (configuredPath === null) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_HOST_BUNDLE_NOT_CONFIGURED"),
    });
  }
  const layout = bundleLayout(configuredPath, fileSystem);
  if (layout === null) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_HOST_LAYOUT_INVALID"),
    });
  }
  if (!macOsVersionIsSupported(buildD3HostEnvironment(environment), processRunner)) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM"),
    });
  }
  const verificationFailure = verifyBundle(layout, buildD3HostEnvironment(environment), processRunner);
  if (verificationFailure !== null) {
    return Object.freeze({ ok: false, result: verificationFailure });
  }
  return Object.freeze({ ok: true, layout });
}

function errorCode(error: unknown): string | undefined {
  if (!isRecord(error)) return undefined;
  const code = readOwnValue(error, "code");
  return typeof code === "string" ? code : undefined;
}

function executeVerifiedHost(
  request: D3HostRequest,
  layout: D3BundleLayout,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): D3HostSafeResult {
  const result = processRunner(
    layout.hostPath,
    [],
    {
      ...commandOptions(buildD3HostEnvironment(environment), ["pipe", "pipe", "ignore"]),
      input: `${JSON.stringify(request)}\n`,
      timeout: D3_HOST_TIMEOUT_MS,
      maxBuffer: D3_HOST_MAX_BUFFER_BYTES,
    },
  );
  if (errorCode(result.error) === "ETIMEDOUT") {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_TIMEOUT");
  }
  if (!successful(result) || typeof result.stdout !== "string") {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
  if (Buffer.byteLength(result.stdout, "utf8") > D3_MAX_RESPONSE_BYTES) {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
  try {
    const parsed: unknown = JSON.parse(result.stdout);
    const response = parseD3HostSafeResult(parsed);
    return response ?? safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
}

export function executeD3HostRequest(
  input: unknown,
  options: D3HostRunnerOptions = {},
): D3HostSafeResult {
  const request = parseD3HostRequest(input);
  if (request === null) return safeResult("NOT_RUN", "D3_REQUEST_INVALID");

  try {
    const environment = options.env ?? process.env;
    const fileSystem = options.fileSystem ?? DEFAULT_FILE_SYSTEM;
    const processRunner = options.processRunner ?? DEFAULT_PROCESS_RUNNER;
    const preflight = preflightD3HostBundle(
      environment,
      options.platform ?? process.platform,
      options.arch ?? process.arch,
      fileSystem,
      processRunner,
    );
    if (!preflight.ok) return preflight.result;
    return executeVerifiedHost(request, preflight.layout, environment, processRunner);
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
}

function parseRequestText(input: string): unknown | null {
  if (Buffer.byteLength(input, "utf8") > D3_MAX_REQUEST_BYTES) return null;
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return null;
  }
}

function brokerResultFromProcess(result: D3ProcessResult): D3HostSafeResult {
  if (errorCode(result.error) === "ETIMEDOUT") {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_TIMEOUT");
  }
  if (result.error !== undefined || result.status !== 0) {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
  if (typeof result.stdout !== "string" || Buffer.byteLength(result.stdout, "utf8") > D3_MAX_RESPONSE_BYTES) {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
  try {
    return parseD3HostSafeResult(JSON.parse(result.stdout)) ??
      safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
}

function withTemporaryCleanup(
  result: D3HostSafeResult,
  fileSystem: D3HostFileSystem,
  directory: string,
): D3HostSafeResult {
  try {
    fileSystem.removeDirectory(directory);
    return result;
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_CLEANUP_FAILED", false, "RELEASE_BLOCKER");
  }
}

function isTemporaryDirectoryOutsideRuntimeRoot(
  directory: string,
  runtimeRoot: string | null,
  fileSystem: D3HostFileSystem,
): boolean {
  if (runtimeRoot === null) return false;
  try {
    const canonicalDirectory = fileSystem.realpath(directory);
    const canonicalRuntimeRoot = fileSystem.realpath(runtimeRoot);
    const directoryStats = fileSystem.stat(canonicalDirectory);
    const runtimeRootStats = fileSystem.stat(canonicalRuntimeRoot);
    return (
      directoryStats.isDirectory() &&
      runtimeRootStats.isDirectory() &&
      !pathIsWithin(canonicalRuntimeRoot, canonicalDirectory)
    );
  } catch {
    return false;
  }
}

export function runD3HostSideAttempt(
  options: D3HostRunnerOptions = {},
  runtimeRootOverride?: string,
): D3HostSafeResult {
  const environment = options.env ?? process.env;
  if ((options.platform ?? process.platform) !== "darwin" || (options.arch ?? process.arch) !== "arm64") {
    return safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM");
  }
  const configuredPath = configuredBundlePath(environment);
  if (configuredPath === null) return safeResult("NOT_RUN", "D3_HOST_BUNDLE_NOT_CONFIGURED");
  if (!isAbsolute(configuredPath) || /[\u0000-\u001f\u007f]/u.test(configuredPath)) {
    return safeResult("NOT_RUN", "D3_HOST_BUNDLE_INVALID");
  }

  const fileSystem = options.fileSystem ?? DEFAULT_FILE_SYSTEM;
  const runtimeRoot = configuredRuntimeRoot(environment, runtimeRootOverride);
  let directory: string | undefined;
  try {
    directory = fileSystem.makeTemporaryDirectory();
    fileSystem.setPrivatePermissions(directory);
  } catch {
    if (directory !== undefined) {
      try {
        fileSystem.removeDirectory(directory);
      } catch {
        // The safe result below remains a blocker even when cleanup cannot be confirmed.
      }
    }
    return safeResult("RELEASE_BLOCKER", "D3_TEMPORARY_AREA_UNAVAILABLE");
  }

  let result: D3HostSafeResult = safeResult("RELEASE_BLOCKER", "D3_TEMPORARY_AREA_UNAVAILABLE");
  try {
    if (!isTemporaryDirectoryOutsideRuntimeRoot(directory, runtimeRoot, fileSystem)) {
      return withTemporaryCleanup(result, fileSystem, directory);
    }

    const requestIdFactory = options.requestIdFactory ?? (() => randomUUID().replaceAll("-", ""));
    const request = createD3HostRequest(requestIdFactory());
    const requestText = `${JSON.stringify(request)}\n`;
    fileSystem.writeFile(join(directory, D3_REQUEST_FILE), requestText);

    const processRunner = options.processRunner ?? DEFAULT_PROCESS_RUNNER;
    const brokerResult = processRunner(
      process.execPath,
      [D3_BROKER_SCRIPT],
      {
        ...commandOptions(buildD3BrokerEnvironment(environment, configuredPath), ["pipe", "pipe", "ignore"]),
        input: requestText,
        timeout: D3_HOST_TIMEOUT_MS,
        maxBuffer: D3_HOST_MAX_BUFFER_BYTES,
      },
    );
    result = brokerResultFromProcess(brokerResult);
    fileSystem.writeFile(
      join(directory, D3_RESPONSE_FILE),
      `${JSON.stringify(result)}\n`,
    );
    const persisted = parseD3HostSafeResult(
      JSON.parse(fileSystem.readFile(join(directory, D3_RESPONSE_FILE))) as unknown,
    );
    if (persisted === null) result = safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
    else result = persisted;
  } catch {
    result = safeResult("RELEASE_BLOCKER", "D3_TEMPORARY_AREA_UNAVAILABLE");
  }
  return withTemporaryCleanup(result, fileSystem, directory);
}

export function formatD3HostResultForWorker(result: D3HostSafeResult): string {
  return [
    `status=${result.status}`,
    `reasonCode=${result.reasonCode}`,
    `matched=${String(result.matched)}`,
    `cleanup=${result.cleanup}`,
  ].join(" ");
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
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

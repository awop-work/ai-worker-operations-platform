import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promises as nodeFileSystem } from "node:fs";
import { homedir } from "node:os";
import {
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";

/**
 * LaunchAgent is deliberately a user-scoped lifecycle boundary. The stable
 * `current` path is what the plist launches; the lifecycle verifies that it
 * resolves to the requested version before registering it. This lets an
 * atomic current-version switch take effect on the next login or restart
 * without rewriting a plist with an old version path.
 */
export const LAUNCH_AGENT_LABEL = "com.awop.local-runner" as const;
export const LAUNCH_AGENT_PLIST_VERSION = "1.0" as const;
export const LAUNCH_AGENT_EXECUTABLE_RELATIVE_PATH =
  "bin/awop-runner" as const;
export const LAUNCH_AGENT_DEFAULT_THROTTLE_INTERVAL_SECONDS = 5 as const;
export const LAUNCH_AGENT_SESSION_TYPE = "Aqua" as const;
export const LAUNCH_AGENT_PATH_COMPONENT = "Library/LaunchAgents" as const;
export const LAUNCH_AGENT_INSTALL_DIRECTORY =
  "Library/Application Support/AWOP/Runner" as const;
export const LAUNCHCTL_PATH = "/bin/launchctl" as const;

export const LAUNCH_AGENT_CONFIGURATION_INVALID_CODE =
  "LAUNCH_AGENT_CONFIGURATION_INVALID" as const;
export const LAUNCH_AGENT_USER_SCOPE_INVALID_CODE =
  "LAUNCH_AGENT_USER_SCOPE_INVALID" as const;
export const LAUNCH_AGENT_VERSION_INVALID_CODE =
  "LAUNCH_AGENT_VERSION_INVALID" as const;
export const LAUNCH_AGENT_CURRENT_VERSION_INVALID_CODE =
  "LAUNCH_AGENT_CURRENT_VERSION_INVALID" as const;
export const LAUNCH_AGENT_EXECUTABLE_MISSING_CODE =
  "LAUNCH_AGENT_EXECUTABLE_MISSING" as const;
export const LAUNCH_AGENT_PLIST_INVALID_CODE =
  "LAUNCH_AGENT_PLIST_INVALID" as const;
export const LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE =
  "LAUNCH_AGENT_FILE_OPERATION_FAILED" as const;
export const LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE =
  "LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE" as const;
export const LAUNCH_AGENT_LAUNCHCTL_FAILED_CODE =
  "LAUNCH_AGENT_LAUNCHCTL_FAILED" as const;

export type LaunchAgentErrorCode =
  | typeof LAUNCH_AGENT_CONFIGURATION_INVALID_CODE
  | typeof LAUNCH_AGENT_USER_SCOPE_INVALID_CODE
  | typeof LAUNCH_AGENT_VERSION_INVALID_CODE
  | typeof LAUNCH_AGENT_CURRENT_VERSION_INVALID_CODE
  | typeof LAUNCH_AGENT_EXECUTABLE_MISSING_CODE
  | typeof LAUNCH_AGENT_PLIST_INVALID_CODE
  | typeof LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE
  | typeof LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE
  | typeof LAUNCH_AGENT_LAUNCHCTL_FAILED_CODE;

const SAFE_ERROR_MESSAGES: Readonly<Record<LaunchAgentErrorCode, string>> = {
  [LAUNCH_AGENT_CONFIGURATION_INVALID_CODE]:
    "LaunchAgent configuration is invalid.",
  [LAUNCH_AGENT_USER_SCOPE_INVALID_CODE]:
    "LaunchAgent must use the current user's session.",
  [LAUNCH_AGENT_VERSION_INVALID_CODE]: "LaunchAgent version is invalid.",
  [LAUNCH_AGENT_CURRENT_VERSION_INVALID_CODE]:
    "The current Runner version is unavailable.",
  [LAUNCH_AGENT_EXECUTABLE_MISSING_CODE]:
    "The current Runner executable is unavailable.",
  [LAUNCH_AGENT_PLIST_INVALID_CODE]: "LaunchAgent plist is invalid.",
  [LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE]:
    "LaunchAgent file operation failed.",
  [LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE]:
    "LaunchAgent service control is unavailable.",
  [LAUNCH_AGENT_LAUNCHCTL_FAILED_CODE]:
    "LaunchAgent service control failed.",
};

/** Errors intentionally do not include paths, command output, or OS details. */
export class LaunchAgentError extends Error {
  constructor(readonly code: LaunchAgentErrorCode) {
    super(SAFE_ERROR_MESSAGES[code]);
    this.name = "LaunchAgentError";
  }
}

export type LaunchAgentFileStat = Readonly<{
  mode: number;
  isFile(): boolean;
}>;

export interface LaunchAgentFileSystem {
  readFile(path: string): Promise<string>;
  writeFile(
    path: string,
    data: string,
    options: Readonly<{ flag?: string; mode?: number }>,
  ): Promise<void>;
  mkdir(path: string, options: Readonly<{ recursive: true }>): Promise<unknown>;
  rename(oldPath: string, newPath: string): Promise<void>;
  unlink(path: string): Promise<void>;
  stat(path: string): Promise<LaunchAgentFileStat>;
  realpath(path: string): Promise<string>;
}

const fileSystem: LaunchAgentFileSystem = {
  readFile: (path) => nodeFileSystem.readFile(path, { encoding: "utf8" }),
  writeFile: (path, data, options) =>
    nodeFileSystem
      .writeFile(path, data, {
        encoding: "utf8",
        flag: options.flag,
        mode: options.mode,
      })
      .then(() => undefined),
  mkdir: (path, options) => nodeFileSystem.mkdir(path, options),
  rename: (oldPath, newPath) => nodeFileSystem.rename(oldPath, newPath),
  unlink: (path) => nodeFileSystem.unlink(path),
  stat: (path) => nodeFileSystem.stat(path),
  realpath: (path) => nodeFileSystem.realpath(path),
};

export type LaunchctlCommandResult = Readonly<{
  exitCode: number | null;
}>;

export interface LaunchctlCommandRunner {
  run(args: readonly string[]): Promise<LaunchctlCommandResult>;
}

class SystemLaunchctlCommandRunner implements LaunchctlCommandRunner {
  run(args: readonly string[]): Promise<LaunchctlCommandResult> {
    return new Promise((resolveResult) => {
      execFile(
        LAUNCHCTL_PATH,
        [...args],
        {
          encoding: "utf8",
          maxBuffer: 4096,
          timeout: 5_000,
          windowsHide: true,
        },
        (error: Error & { code?: unknown } | null) => {
          if (error === null) {
            resolveResult({ exitCode: 0 });
            return;
          }

          const possibleCode =
            typeof error === "object" &&
            error !== null &&
            "code" in error
              ? error.code
              : undefined;
          resolveResult({
            exitCode:
              typeof possibleCode === "number" ? possibleCode : null,
          });
        },
      );
    });
  }
}

const systemLaunchctl = new SystemLaunchctlCommandRunner();

type PlistPrimitive = string | number | boolean;
interface PlistArray {
  readonly [index: number]: PlistValue;
  readonly length: number;
}
interface PlistDictionary {
  readonly [key: string]: PlistValue;
}
type PlistValue = PlistPrimitive | PlistArray | PlistDictionary;

export type LaunchAgentPlistConfiguration = Readonly<{
  label: string;
  programArguments: readonly string[];
  runAtLoad: true;
  keepAlive: true;
  throttleInterval: number;
  limitLoadToSessionType: typeof LAUNCH_AGENT_SESSION_TYPE;
}>;

export type LaunchAgentPlistOptions = Readonly<{
  label?: string;
  executablePath: string;
  additionalArguments?: readonly string[];
}>;

export type LaunchAgentPaths = Readonly<{
  homeDirectory: string;
  installRoot: string;
  versionsDirectory: string;
  version: string;
  versionDirectory: string;
  currentDirectory: string;
  executableRelativePath: string;
  versionExecutable: string;
  currentExecutable: string;
  launchAgentsDirectory: string;
  plistPath: string;
  launchctlDomain: string;
}>;

export type LaunchAgentLifecycleOptions = Readonly<{
  version: string;
  homeDirectory?: string;
  installRoot?: string;
  /** Alias accepted for callers that call the AWOP-owned root runnerRoot. */
  runnerRoot?: string;
  executablePath?: string;
  executableRelativePath?: string;
  additionalArguments?: readonly string[];
  label?: string;
  userId?: number;
  fileSystem?: LaunchAgentFileSystem;
  launchctl?: LaunchctlCommandRunner;
}>;

export type LaunchAgentRegistration = Readonly<{
  status: "registered";
  label: string;
  userId: number;
  currentVersion: string;
  runAtLogin: true;
  restartAfterCrash: true;
}>;

export type LaunchAgentUnregistration = Readonly<{
  status: "unregistered";
  label: string;
  userId: number;
}>;

export type LaunchAgentInspection = Readonly<
  | {
      status: "registered";
      label: string;
      currentVersion: string;
      runAtLogin: true;
      restartAfterCrash: true;
    }
  | {
      status: "unregistered";
      label: string;
    }
>;

type NormalizedLaunchAgentConfiguration = Readonly<{
  paths: LaunchAgentPaths;
  label: string;
  userId: number;
  additionalArguments: readonly string[];
  fileSystem: LaunchAgentFileSystem;
  launchctl: LaunchctlCommandRunner;
}>;

const PLIST_HEADER =
  '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">';

function fail(code: LaunchAgentErrorCode): never {
  throw new LaunchAgentError(code);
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

function isSafeText(value: unknown, maxLength = 1024): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ud800-\udfff]/u.test(
      value,
    )
  );
}

function isSafeLabel(value: unknown): value is string {
  return (
    isSafeText(value, 128) &&
    /^[A-Za-z0-9][A-Za-z0-9.-]{0,127}$/u.test(value) &&
    !value.endsWith(".")
  );
}

function isSafeVersion(value: unknown): value is string {
  return (
    isSafeText(value, 64) &&
    /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63})$/u.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.endsWith(".")
  );
}

function normalizedPath(value: unknown): string | undefined {
  if (
    !isSafeText(value, 4096) ||
    !isAbsolute(value) ||
    value.includes("\\") ||
    /[\r\n]/u.test(value)
  ) {
    return undefined;
  }

  const components = value.split(sep);
  if (components.some((component) => component === "..")) {
    return undefined;
  }

  return resolve(value);
}

function isPathWithin(
  child: string,
  parent: string,
  allowEqual = false,
): boolean {
  const childPath = resolve(child);
  const parentPath = resolve(parent);
  const relativePath = relative(parentPath, childPath);
  if (relativePath.length === 0) {
    return allowEqual;
  }

  return (
    !relativePath.startsWith(`..${sep}`) &&
    relativePath !== ".." &&
    !isAbsolute(relativePath)
  );
}

function safeRelativePath(value: unknown): string | undefined {
  if (
    !isSafeText(value, 512) ||
    isAbsolute(value) ||
    value.includes("\\") ||
    value.split(sep).some((component) => component === ".." || component === "")
  ) {
    return undefined;
  }

  const result = resolve("/awop-relative-root", value);
  const relativePath = relative("/awop-relative-root", result);
  return relativePath === value && relativePath.length > 0 ? value : undefined;
}

function resolveUserId(value: unknown): number {
  const userId = value === undefined ? process.getuid?.() : value;
  if (
    typeof userId !== "number" ||
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    return fail(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
  }
  return userId;
}

function resolveInstallRoot(
  homeDirectory: string,
  options: LaunchAgentLifecycleOptions,
): string {
  if (
    options.installRoot !== undefined &&
    options.runnerRoot !== undefined &&
    options.installRoot !== options.runnerRoot
  ) {
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }

  const requestedRoot =
    options.installRoot ??
    options.runnerRoot ??
    join(homeDirectory, LAUNCH_AGENT_INSTALL_DIRECTORY);
  const installRoot = normalizedPath(requestedRoot);
  if (
    installRoot === undefined ||
    !isPathWithin(installRoot, homeDirectory) ||
    installRoot === homeDirectory
  ) {
    return fail(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
  }
  return installRoot;
}

function resolveExecutableRelativePath(
  versionDirectory: string,
  currentDirectory: string,
  options: LaunchAgentLifecycleOptions,
): string {
  const optionRelative = options.executableRelativePath;
  const optionAbsolute = options.executablePath;
  if (optionRelative !== undefined && safeRelativePath(optionRelative) === undefined) {
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }

  if (optionAbsolute !== undefined) {
    const executablePath = normalizedPath(optionAbsolute);
    if (executablePath === undefined) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }

    const relativeToVersion = relative(versionDirectory, executablePath);
    const relativeToCurrent = relative(currentDirectory, executablePath);
    const candidate =
      isPathWithin(executablePath, versionDirectory) &&
      relativeToVersion.length > 0
        ? relativeToVersion
        : isPathWithin(executablePath, currentDirectory) &&
            relativeToCurrent.length > 0
          ? relativeToCurrent
          : undefined;
    if (candidate === undefined || safeRelativePath(candidate) === undefined) {
      return fail(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
    }
    if (optionRelative !== undefined && optionRelative !== candidate) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    return candidate;
  }

  return optionRelative ?? LAUNCH_AGENT_EXECUTABLE_RELATIVE_PATH;
}

function createPaths(
  options: LaunchAgentLifecycleOptions,
  homeDirectory: string,
  installRoot: string,
  userId: number,
): LaunchAgentPaths {
  if (!isSafeVersion(options.version)) {
    return fail(LAUNCH_AGENT_VERSION_INVALID_CODE);
  }

  const version = options.version;
  const versionsDirectory = join(installRoot, "versions");
  const versionDirectory = join(versionsDirectory, version);
  const currentDirectory = join(installRoot, "current");
  const executableRelativePath = resolveExecutableRelativePath(
    versionDirectory,
    currentDirectory,
    options,
  );
  const label = options.label ?? LAUNCH_AGENT_LABEL;
  if (!isSafeLabel(label)) {
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }

  const launchAgentsDirectory = join(homeDirectory, LAUNCH_AGENT_PATH_COMPONENT);
  const plistPath = join(launchAgentsDirectory, `${label}.plist`);
  return Object.freeze({
    homeDirectory,
    installRoot,
    versionsDirectory,
    version,
    versionDirectory,
    currentDirectory,
    executableRelativePath,
    versionExecutable: join(versionDirectory, executableRelativePath),
    currentExecutable: join(currentDirectory, executableRelativePath),
    launchAgentsDirectory,
    plistPath,
    launchctlDomain: `gui/${userId}`,
  });
}

function resolveOptions(
  options: LaunchAgentLifecycleOptions,
): NormalizedLaunchAgentConfiguration {
  if (!isPlainRecord(options)) {
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }

  try {
    const requestedHome = options.homeDirectory ?? homedir();
    const homeDirectory = normalizedPath(requestedHome);
    if (
      homeDirectory === undefined ||
      homeDirectory === resolve(dirname(homeDirectory))
    ) {
      return fail(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
    }

    const userId = resolveUserId(options.userId);
    const installRoot = resolveInstallRoot(homeDirectory, options);
    const paths = createPaths(options, homeDirectory, installRoot, userId);
    const additionalArguments = options.additionalArguments;
    if (
      additionalArguments !== undefined &&
      (!Array.isArray(additionalArguments) ||
        additionalArguments.some((argument) => !isSafeText(argument, 1024)))
    ) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }

    const configuredFileSystem = options.fileSystem ?? fileSystem;
    const configuredLaunchctl = options.launchctl ?? systemLaunchctl;
    if (!isFileSystem(configuredFileSystem) || !isLaunchctl(configuredLaunchctl)) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }

    return Object.freeze({
      paths,
      label: options.label ?? LAUNCH_AGENT_LABEL,
      userId,
      additionalArguments: Object.freeze([...(additionalArguments ?? [])]),
      fileSystem: configuredFileSystem,
      launchctl: configuredLaunchctl,
    });
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) {
      throw error;
    }
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }
}

function isFileSystem(value: unknown): value is LaunchAgentFileSystem {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "readFile") === "function" &&
      typeof Reflect.get(value, "writeFile") === "function" &&
      typeof Reflect.get(value, "mkdir") === "function" &&
      typeof Reflect.get(value, "rename") === "function" &&
      typeof Reflect.get(value, "unlink") === "function" &&
      typeof Reflect.get(value, "stat") === "function" &&
      typeof Reflect.get(value, "realpath") === "function"
    );
  } catch {
    return false;
  }
}

function isLaunchctl(value: unknown): value is LaunchctlCommandRunner {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "run") === "function";
  } catch {
    return false;
  }
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

function serializePlistString(value: string): string {
  if (!isSafeText(value, 4096)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  return `<string>${xmlEscape(value)}</string>`;
}

function serializeLaunchAgentPlist(
  configuration: LaunchAgentPlistConfiguration,
): string {
  const argumentsXml = configuration.programArguments
    .map((argument) => `    ${serializePlistString(argument)}`)
    .join("\n");
  return [
    PLIST_HEADER,
    `<plist version="${LAUNCH_AGENT_PLIST_VERSION}">`,
    "  <dict>",
    `    <key>Label</key>${serializePlistString(configuration.label)}`,
    "    <key>ProgramArguments</key>",
    "    <array>",
    argumentsXml,
    "    </array>",
    "    <key>RunAtLoad</key>",
    "    <true/>",
    "    <key>KeepAlive</key>",
    "    <true/>",
    "    <key>ThrottleInterval</key>",
    `    <integer>${configuration.throttleInterval}</integer>`,
    "    <key>LimitLoadToSessionType</key>",
    `    ${serializePlistString(configuration.limitLoadToSessionType)}`,
    "  </dict>",
    "</plist>",
    "",
  ].join("\n");
}

function validProgramArguments(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((argument) => isSafeText(argument, 4096))
  );
}

function validateParsedPlist(value: unknown): LaunchAgentPlistConfiguration {
  if (!isPlainRecord(value)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  const keys = [
    "Label",
    "ProgramArguments",
    "RunAtLoad",
    "KeepAlive",
    "ThrottleInterval",
    "LimitLoadToSessionType",
  ] as const;
  if (!hasOnlyKeys(value, keys)) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  const label = value.Label;
  const programArguments = value.ProgramArguments;
  const throttleInterval = value.ThrottleInterval;
  if (
    !isSafeLabel(label) ||
    !validProgramArguments(programArguments) ||
    value.RunAtLoad !== true ||
    value.KeepAlive !== true ||
    typeof throttleInterval !== "number" ||
    !Number.isSafeInteger(throttleInterval) ||
    throttleInterval <= 0 ||
    value.LimitLoadToSessionType !== LAUNCH_AGENT_SESSION_TYPE
  ) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  return Object.freeze({
    label,
    programArguments: Object.freeze([...programArguments]),
    runAtLoad: true,
    keepAlive: true,
    throttleInterval,
    limitLoadToSessionType: LAUNCH_AGENT_SESSION_TYPE,
  });
}

function decodeXmlEntities(value: string): string {
  let result = "";
  let cursor = 0;
  while (cursor < value.length) {
    const ampersand = value.indexOf("&", cursor);
    if (ampersand < 0) {
      result += value.slice(cursor);
      break;
    }
    result += value.slice(cursor, ampersand);
    const semicolon = value.indexOf(";", ampersand + 1);
    if (semicolon < 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const entity = value.slice(ampersand + 1, semicolon);
    let decoded: string;
    if (entity === "amp") decoded = "&";
    else if (entity === "lt") decoded = "<";
    else if (entity === "gt") decoded = ">";
    else if (entity === "quot") decoded = '"';
    else if (entity === "apos") decoded = "'";
    else if (/^#x[0-9A-Fa-f]+$/u.test(entity)) {
      decoded = String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    } else if (/^#[0-9]+$/u.test(entity)) {
      decoded = String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    } else {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    if (!isSafeText(decoded, 4096)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    result += decoded;
    cursor = semicolon + 1;
  }
  return result;
}

type OpeningTag = Readonly<{
  name: string;
  attributes: Readonly<Record<string, string>>;
  selfClosing: boolean;
}>;

class PlistXmlParser {
  #position = 0;

  constructor(private readonly input: string) {}

  parse(): PlistValue {
    this.skipTrivia();
    const value = this.parseElement();
    this.skipTrivia();
    if (this.#position !== this.input.length) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return value;
  }

  private skipTrivia(): void {
    while (this.#position < this.input.length) {
      const rest = this.input.slice(this.#position);
      if (/^\s/u.test(rest)) {
        this.#position += 1;
        continue;
      }
      if (rest.startsWith("<?xml")) {
        const end = this.input.indexOf("?>", this.#position + 5);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        this.#position = end + 2;
        continue;
      }
      if (rest.startsWith("<!--")) {
        const end = this.input.indexOf("-->", this.#position + 4);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        this.#position = end + 3;
        continue;
      }
      if (rest.startsWith("<!DOCTYPE")) {
        const end = this.input.indexOf(">", this.#position + 9);
        if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        const declaration = this.input.slice(this.#position, end + 1);
        if (declaration !== `${PLIST_HEADER.split("\n")[1]}`) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        this.#position = end + 1;
        continue;
      }
      break;
    }
  }

  private parseElement(): PlistValue {
    const opening = this.readOpeningTag();
    switch (opening.name) {
      case "plist":
        return this.parsePlist(opening);
      case "dict":
        return this.parseDictionary(opening);
      case "array":
        return this.parseArray(opening);
      case "string":
        return this.parseTextValue(opening, "string");
      case "integer":
        return this.parseInteger(opening);
      case "true":
        if (!opening.selfClosing || Object.keys(opening.attributes).length > 0) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        return true;
      case "false":
        if (!opening.selfClosing || Object.keys(opening.attributes).length > 0) {
          return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
        }
        return false;
      default:
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
  }

  private parsePlist(opening: OpeningTag): PlistValue {
    if (
      opening.selfClosing ||
      Object.keys(opening.attributes).length !== 1 ||
      opening.attributes.version !== LAUNCH_AGENT_PLIST_VERSION
    ) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.skipTrivia();
    const value = this.parseElement();
    this.skipTrivia();
    this.readClosingTag("plist");
    if (!isPlainRecord(value)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return value;
  }

  private parseDictionary(opening: OpeningTag): PlistValue {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const dictionary: Record<string, PlistValue> = {};
    this.skipTrivia();
    while (!this.peekClosing("dict")) {
      const keyOpening = this.readOpeningTag();
      if (
        keyOpening.name !== "key" ||
        keyOpening.selfClosing ||
        Object.keys(keyOpening.attributes).length > 0
      ) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      const key = this.readText();
      this.readClosingTag("key");
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.skipTrivia();
      dictionary[key] = this.parseElement();
      this.skipTrivia();
    }
    this.readClosingTag("dict");
    return dictionary;
  }

  private parseArray(opening: OpeningTag): PlistValue {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const values: PlistValue[] = [];
    this.skipTrivia();
    while (!this.peekClosing("array")) {
      values.push(this.parseElement());
      this.skipTrivia();
    }
    this.readClosingTag("array");
    return values;
  }

  private parseTextValue(opening: OpeningTag, name: string): string {
    if (opening.selfClosing || Object.keys(opening.attributes).length > 0) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const value = this.readText();
    this.readClosingTag(name);
    return value;
  }

  private parseInteger(opening: OpeningTag): number {
    const value = this.parseTextValue(opening, "integer");
    if (!/^-?[0-9]+$/u.test(value)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    const number = Number(value);
    if (!Number.isSafeInteger(number)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    return number;
  }

  private readOpeningTag(): OpeningTag {
    if (this.input[this.#position] !== "<") {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position += 1;
    const name = this.readName();
    const attributes: Record<string, string> = {};
    while (this.#position < this.input.length) {
      this.skipSpaces();
      if (this.input.startsWith("/>", this.#position)) {
        this.#position += 2;
        return { name, attributes, selfClosing: true };
      }
      if (this.input[this.#position] === ">") {
        this.#position += 1;
        return { name, attributes, selfClosing: false };
      }
      const attributeName = this.readName();
      this.skipSpaces();
      if (this.input[this.#position] !== "=") {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.#position += 1;
      this.skipSpaces();
      const quote = this.input[this.#position];
      if (quote !== '"' && quote !== "'") {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      this.#position += 1;
      const valueStart = this.#position;
      const quoteEnd = this.input.indexOf(quote, valueStart);
      if (quoteEnd < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      if (Object.prototype.hasOwnProperty.call(attributes, attributeName)) {
        return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
      attributes[attributeName] = decodeXmlEntities(
        this.input.slice(valueStart, quoteEnd),
      );
      this.#position = quoteEnd + 1;
    }
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }

  private readClosingTag(name: string): void {
    const expected = `</${name}>`;
    if (!this.input.startsWith(expected, this.#position)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position += expected.length;
  }

  private readName(): string {
    const match = /^[A-Za-z][A-Za-z0-9._-]*/u.exec(
      this.input.slice(this.#position),
    );
    if (match === null) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    this.#position += match[0].length;
    return match[0];
  }

  private readText(): string {
    const end = this.input.indexOf("<", this.#position);
    if (end < 0) return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    const value = decodeXmlEntities(this.input.slice(this.#position, end));
    if (!isSafeText(value, 4096)) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
    this.#position = end;
    return value;
  }

  private skipSpaces(): void {
    while (/\s/u.test(this.input[this.#position] ?? "")) {
      this.#position += 1;
    }
  }

  private peekClosing(name: string): boolean {
    return this.input.startsWith(`</${name}>`, this.#position);
  }
}

/** Parse and validate the exact LaunchAgent plist contract used by AWOP. */
export function parseLaunchAgentPlist(value: unknown): LaunchAgentPlistConfiguration {
  if (typeof value !== "string" || value.length === 0 || value.length > 64 * 1024) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  try {
    const parsed = new PlistXmlParser(value).parse();
    return validateParsedPlist(parsed);
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) {
      throw error;
    }
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
}

export const validateLaunchAgentPlist = parseLaunchAgentPlist;

/** Return false for malformed or unsafe plist input without exposing details. */
export function isValidLaunchAgentPlist(value: unknown): value is string {
  try {
    parseLaunchAgentPlist(value);
    return true;
  } catch {
    return false;
  }
}

/** Generate a deterministic user LaunchAgent plist. */
export function createLaunchAgentPlist(
  options: LaunchAgentPlistOptions,
): string {
  try {
    if (!isPlainRecord(options)) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const label = options.label ?? LAUNCH_AGENT_LABEL;
    if (!isSafeLabel(label)) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const executablePath = normalizedPath(options.executablePath);
    if (executablePath === undefined) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const additionalArguments = options.additionalArguments ?? [];
    if (
      !Array.isArray(additionalArguments) ||
      additionalArguments.some((argument) => !isSafeText(argument, 1024))
    ) {
      return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
    }
    const configuration: LaunchAgentPlistConfiguration = Object.freeze({
      label,
      programArguments: Object.freeze([executablePath, ...additionalArguments]),
      runAtLoad: true,
      keepAlive: true,
      throttleInterval: LAUNCH_AGENT_DEFAULT_THROTTLE_INTERVAL_SECONDS,
      limitLoadToSessionType: LAUNCH_AGENT_SESSION_TYPE,
    });
    const serialized = serializeLaunchAgentPlist(configuration);
    parseLaunchAgentPlist(serialized);
    return serialized;
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) throw error;
    return fail(LAUNCH_AGENT_CONFIGURATION_INVALID_CODE);
  }
}

export const generateLaunchAgentPlist = createLaunchAgentPlist;
export const buildLaunchAgentPlist = createLaunchAgentPlist;

export function resolveLaunchAgentPaths(
  options: LaunchAgentLifecycleOptions,
): LaunchAgentPaths {
  return resolveOptions(options).paths;
}

export const getLaunchAgentPaths = resolveLaunchAgentPaths;

function expectedPlist(
  configuration: NormalizedLaunchAgentConfiguration,
): string {
  return createLaunchAgentPlist({
    label: configuration.label,
    executablePath: configuration.paths.currentExecutable,
    additionalArguments: configuration.additionalArguments,
  });
}

function assertExpectedPlist(
  plist: LaunchAgentPlistConfiguration,
  configuration: NormalizedLaunchAgentConfiguration,
): void {
  if (
    plist.label !== configuration.label ||
    plist.programArguments[0] !== configuration.paths.currentExecutable ||
    plist.programArguments.length !== configuration.additionalArguments.length + 1
  ) {
    return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
  }
  for (const [index, argument] of configuration.additionalArguments.entries()) {
    if (plist.programArguments[index + 1] !== argument) {
      return fail(LAUNCH_AGENT_PLIST_INVALID_CODE);
    }
  }
}

function errorCode(error: unknown): unknown {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    return Reflect.get(error, "code");
  } catch {
    return undefined;
  }
}

async function readOptional(
  system: LaunchAgentFileSystem,
  path: string,
): Promise<string | undefined> {
  try {
    return await system.readFile(path);
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") return undefined;
    throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
  }
}

async function assertCurrentVersion(
  configuration: NormalizedLaunchAgentConfiguration,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  let homeTarget: string;
  let installTarget: string;
  let versionsTarget: string;
  let versionTarget: string;
  let currentTarget: string;
  try {
    homeTarget = await system.realpath(paths.homeDirectory);
    installTarget = await system.realpath(paths.installRoot);
    versionsTarget = await system.realpath(paths.versionsDirectory);
    versionTarget = await system.realpath(paths.versionDirectory);
    currentTarget = await system.realpath(paths.currentDirectory);
  } catch {
    throw new LaunchAgentError(LAUNCH_AGENT_CURRENT_VERSION_INVALID_CODE);
  }

  if (
    !isPathWithin(installTarget, homeTarget) ||
    !isPathWithin(versionsTarget, installTarget) ||
    !isPathWithin(versionTarget, versionsTarget) ||
    currentTarget !== versionTarget
  ) {
    throw new LaunchAgentError(LAUNCH_AGENT_CURRENT_VERSION_INVALID_CODE);
  }

  let executableTarget: string;
  let executableStat: LaunchAgentFileStat;
  try {
    executableTarget = await system.realpath(paths.currentExecutable);
    executableStat = await system.stat(paths.currentExecutable);
  } catch {
    throw new LaunchAgentError(LAUNCH_AGENT_EXECUTABLE_MISSING_CODE);
  }
  if (
    !isPathWithin(executableTarget, versionTarget) ||
    !executableStat.isFile() ||
    (executableStat.mode & 0o111) === 0
  ) {
    throw new LaunchAgentError(LAUNCH_AGENT_EXECUTABLE_MISSING_CODE);
  }
}

async function assertLaunchAgentPathBoundary(
  configuration: NormalizedLaunchAgentConfiguration,
  createDirectory: boolean,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  let homeTarget: string;
  let launchAgentsTarget: string;
  try {
    homeTarget = await system.realpath(paths.homeDirectory);
    if (createDirectory) {
      try {
        const parentTarget = await system.realpath(dirname(paths.launchAgentsDirectory));
        if (
          parentTarget === homeTarget ||
          !isPathWithin(parentTarget, homeTarget)
        ) {
          throw new LaunchAgentError(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
        }
      } catch (error: unknown) {
        if (error instanceof LaunchAgentError) throw error;
        if (errorCode(error) !== "ENOENT") {
          throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
        }
      }
      await system.mkdir(paths.launchAgentsDirectory, { recursive: true });
    }
    launchAgentsTarget = await system.realpath(paths.launchAgentsDirectory);
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) throw error;
    if (!createDirectory && errorCode(error) === "ENOENT") return;
    throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
  }

  if (
    launchAgentsTarget === homeTarget ||
    !isPathWithin(launchAgentsTarget, homeTarget)
  ) {
    throw new LaunchAgentError(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
  }

  try {
    const plistTarget = await system.realpath(paths.plistPath);
    if (!isPathWithin(plistTarget, launchAgentsTarget)) {
      throw new LaunchAgentError(LAUNCH_AGENT_USER_SCOPE_INVALID_CODE);
    }
  } catch (error: unknown) {
    if (error instanceof LaunchAgentError) throw error;
    if (errorCode(error) === "ENOENT") return;
    throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
  }
}

async function writeAtomic(
  system: LaunchAgentFileSystem,
  destination: string,
  contents: string,
): Promise<void> {
  const temporaryPath = join(
    dirname(destination),
    `.${LAUNCH_AGENT_LABEL}.${process.pid}.${randomUUID()}.tmp`,
  );
  try {
    await system.writeFile(temporaryPath, contents, {
      flag: "wx",
      mode: 0o600,
    });
    await system.rename(temporaryPath, destination);
  } catch {
    try {
      await system.unlink(temporaryPath);
    } catch {
      // The primary failure is intentionally the only externally visible one.
    }
    throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
  }
}

async function restoreOrRemove(
  system: LaunchAgentFileSystem,
  destination: string,
  previousContents: string | undefined,
): Promise<void> {
  try {
    if (previousContents === undefined) {
      await system.unlink(destination);
      return;
    }
    await writeAtomic(system, destination, previousContents);
  } catch (error: unknown) {
    if (previousContents === undefined && errorCode(error) === "ENOENT") return;
    throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
  }
}

function assertCommandResult(value: unknown): asserts value is LaunchctlCommandResult {
  if (typeof value !== "object" || value === null) {
    throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE);
  }
  const exitCode = Reflect.get(value, "exitCode");
  if (
    exitCode !== null &&
    (typeof exitCode !== "number" ||
      !Number.isSafeInteger(exitCode) ||
      exitCode < 0)
  ) {
    throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE);
  }
}

export class LaunchAgentLifecycle {
  readonly #configuration: NormalizedLaunchAgentConfiguration;

  constructor(options: LaunchAgentLifecycleOptions) {
    this.#configuration = resolveOptions(options);
  }

  get paths(): LaunchAgentPaths {
    return this.#configuration.paths;
  }

  get label(): string {
    return this.#configuration.label;
  }

  get userId(): number {
    return this.#configuration.userId;
  }

  /** Build the plist without changing the filesystem or launchctl state. */
  createPlist(): string {
    return expectedPlist(this.#configuration);
  }

  async register(): Promise<LaunchAgentRegistration> {
    const configuration = this.#configuration;
    const { fileSystem: system, paths } = configuration;
    await assertCurrentVersion(configuration);
    await assertLaunchAgentPathBoundary(configuration, true);
    const contents = this.createPlist();
    const previousContents = await readOptional(system, paths.plistPath);
    if (previousContents !== undefined) {
      const previousPlist = parseLaunchAgentPlist(previousContents);
      if (previousPlist.label !== configuration.label) {
        throw new LaunchAgentError(LAUNCH_AGENT_PLIST_INVALID_CODE);
      }
    }

    try {
      await writeAtomic(system, paths.plistPath, contents);
    } catch (error: unknown) {
      if (error instanceof LaunchAgentError) throw error;
      throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
    }

    let result: unknown;
    try {
      result = await configuration.launchctl.run([
        "bootstrap",
        paths.launchctlDomain,
        paths.plistPath,
      ]);
      assertCommandResult(result);
      if (result.exitCode !== 0) {
        throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_FAILED_CODE);
      }
    } catch (error: unknown) {
      await restoreOrRemove(system, paths.plistPath, previousContents);
      if (error instanceof LaunchAgentError) throw error;
      throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE);
    }

    return Object.freeze({
      status: "registered" as const,
      label: configuration.label,
      userId: configuration.userId,
      currentVersion: paths.version,
      runAtLogin: true as const,
      restartAfterCrash: true as const,
    });
  }

  async unregister(): Promise<LaunchAgentUnregistration> {
    const configuration = this.#configuration;
    const { fileSystem: system, paths } = configuration;
    await assertLaunchAgentPathBoundary(configuration, false);
    let result: unknown;
    try {
      result = await configuration.launchctl.run([
        "bootout",
        `${paths.launchctlDomain}/${configuration.label}`,
      ]);
      assertCommandResult(result);
      if (result.exitCode !== 0 && result.exitCode !== 3) {
        throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_FAILED_CODE);
      }
    } catch (error: unknown) {
      if (error instanceof LaunchAgentError) throw error;
      throw new LaunchAgentError(LAUNCH_AGENT_LAUNCHCTL_UNAVAILABLE_CODE);
    }

    try {
      const existing = await readOptional(system, paths.plistPath);
      if (existing !== undefined) {
        await system.unlink(paths.plistPath);
      }
      if ((await readOptional(system, paths.plistPath)) !== undefined) {
        throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
      }
    } catch (error: unknown) {
      if (error instanceof LaunchAgentError) throw error;
      throw new LaunchAgentError(LAUNCH_AGENT_FILE_OPERATION_FAILED_CODE);
    }

    return Object.freeze({
      status: "unregistered" as const,
      label: configuration.label,
      userId: configuration.userId,
    });
  }

  async inspect(): Promise<LaunchAgentInspection> {
    const configuration = this.#configuration;
    await assertLaunchAgentPathBoundary(configuration, false);
    const existing = await readOptional(
      configuration.fileSystem,
      configuration.paths.plistPath,
    );
    if (existing === undefined) {
      return Object.freeze({
        status: "unregistered" as const,
        label: configuration.label,
      });
    }

    const parsed = parseLaunchAgentPlist(existing);
    assertExpectedPlist(parsed, configuration);
    await assertCurrentVersion(configuration);
    return Object.freeze({
      status: "registered" as const,
      label: configuration.label,
      currentVersion: configuration.paths.version,
      runAtLogin: true as const,
      restartAfterCrash: true as const,
    });
  }
}

export const LaunchAgentManager = LaunchAgentLifecycle;

export function createLaunchAgentLifecycle(
  options: LaunchAgentLifecycleOptions,
): LaunchAgentLifecycle {
  return new LaunchAgentLifecycle(options);
}

export const createLaunchAgentManager = createLaunchAgentLifecycle;

export async function registerLaunchAgent(
  options: LaunchAgentLifecycleOptions,
): Promise<LaunchAgentRegistration> {
  return createLaunchAgentLifecycle(options).register();
}

export async function unregisterLaunchAgent(
  options: LaunchAgentLifecycleOptions,
): Promise<LaunchAgentUnregistration> {
  return createLaunchAgentLifecycle(options).unregister();
}

export async function inspectLaunchAgent(
  options: LaunchAgentLifecycleOptions,
): Promise<LaunchAgentInspection> {
  return createLaunchAgentLifecycle(options).inspect();
}

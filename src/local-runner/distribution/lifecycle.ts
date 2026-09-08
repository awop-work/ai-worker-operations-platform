import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promises as nodeFileSystem } from "node:fs";
import { homedir } from "node:os";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";

import {
  LaunchAgentError,
  LaunchAgentLifecycle,
  LAUNCH_AGENT_INSTALL_DIRECTORY,
  type LaunchAgentLifecycleOptions,
} from "@/src/local-runner/launch-agent.js";
import {
  createRunnerLocalState,
  migrateRunnerLocalState,
  parseRunnerLocalState,
  resetRunnerLocalState,
  serializeRunnerLocalState,
  type RunnerLocalState,
} from "./local-state.js";
import {
  parseRunnerDistributionEnvironment,
  parseRunnerDistributionManifest,
  RunnerDistributionError,
  type RunnerDistributionEnvironment,
  type RunnerDistributionManifest,
} from "./manifest.js";
import {
  LocalRunnerDistributionVerifier,
  verifyRunnerDistribution,
  type RunnerDistributionArtifactVerifier,
  type RunnerDistributionVerificationResult,
} from "./verifier.js";

export const RUNNER_DISTRIBUTION_STATE_FILENAME = "local-state.json" as const;
export const RUNNER_DISTRIBUTION_VERSIONS_DIRECTORY = "versions" as const;
export const RUNNER_DISTRIBUTION_CURRENT_DIRECTORY = "current" as const;
export const RUNNER_DISTRIBUTION_RELEASE_STATUS_READY = "READY" as const;
export const RUNNER_DISTRIBUTION_RELEASE_STATUS_BLOCKER =
  "RELEASE_BLOCKER" as const;
export const RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED = "PAUSED" as const;

export type RunnerDistributionFileStat = Readonly<{
  mode: number;
  isFile(): boolean;
  isDirectory(): boolean;
  isSymbolicLink(): boolean;
}>;

export interface RunnerDistributionFileSystem {
  readFile(path: string): Promise<string>;
  writeFile(
    path: string,
    data: string,
    options: Readonly<{ flag?: string; mode?: number }>,
  ): Promise<void>;
  mkdir(path: string, options: Readonly<{ recursive: true }>): Promise<unknown>;
  rename(oldPath: string, newPath: string): Promise<void>;
  unlink(path: string): Promise<void>;
  rm(
    path: string,
    options: Readonly<{ recursive: true; force: true }>,
  ): Promise<void>;
  stat(path: string): Promise<RunnerDistributionFileStat>;
  lstat(path: string): Promise<RunnerDistributionFileStat>;
  realpath(path: string): Promise<string>;
  symlink(target: string, path: string, type: "dir"): Promise<void>;
}

const fileSystem: RunnerDistributionFileSystem = {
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
  rm: (path, options) => nodeFileSystem.rm(path, options),
  stat: (path) => nodeFileSystem.stat(path),
  lstat: (path) => nodeFileSystem.lstat(path),
  realpath: (path) => nodeFileSystem.realpath(path),
  symlink: (target, path, type) => nodeFileSystem.symlink(target, path, type),
};

export type RunnerDistributionPaths = Readonly<{
  homeDirectory: string;
  installRoot: string;
  versionsDirectory: string;
  currentDirectory: string;
  statePath: string;
}>;

export type RunnerDistributionLaunchAgent = Readonly<{
  register(): Promise<unknown>;
  unregister(): Promise<unknown>;
}>;

export type RunnerDistributionLaunchAgentFactory = (
  options: LaunchAgentLifecycleOptions,
) => RunnerDistributionLaunchAgent;

export type RunnerDistributionArchiveExtractionRequest = Readonly<{
  archivePath: string;
  destinationDirectory: string;
  manifest: RunnerDistributionManifest;
}>;

export interface RunnerDistributionArchiveExtractor {
  extract(request: RunnerDistributionArchiveExtractionRequest): Promise<void>;
}

export type RunnerDistributionRevocationChecker = Readonly<{
  isRevoked(): Promise<boolean>;
}>;

export type RunnerDistributionCredentialRemover = Readonly<{
  remove(): Promise<void>;
}>;

export type RunnerDistributionLifecycleOptions = Readonly<{
  homeDirectory?: string;
  installRoot?: string;
  /** Alias accepted by the existing LaunchAgent contract. */
  runnerRoot?: string;
  userId?: number;
  label?: string;
  executableRelativePath?: string;
  additionalArguments?: readonly string[];
  fileSystem?: RunnerDistributionFileSystem;
  verifier?: RunnerDistributionArtifactVerifier;
  archiveExtractor?: RunnerDistributionArchiveExtractor;
  launchAgentFactory?: RunnerDistributionLaunchAgentFactory;
  revocationChecker?: RunnerDistributionRevocationChecker;
  credentialRemover?: RunnerDistributionCredentialRemover;
}>;

export type RunnerDistributionPackageInput = Readonly<{
  artifactPath: unknown;
  manifest: unknown;
  environment: unknown;
}>;

export type RunnerDistributionUninstallInput = Readonly<{
  revocationChecker?: unknown;
  credentialRemover?: unknown;
}>;

export type RunnerDistributionLifecycleResult = Readonly<{
  status: "installed" | "updated" | "uninstalled";
  releaseStatus: typeof RUNNER_DISTRIBUTION_RELEASE_STATUS_READY;
  runnerStatus: typeof RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED;
  version?: string;
}>;

export type RunnerDistributionInspection = Readonly<{
  status: "installed" | "uninstalled";
  currentVersion?: string;
  state?: RunnerLocalState;
}>;

type NormalizedOptions = Readonly<{
  paths: RunnerDistributionPaths;
  userId: number;
  label: string | undefined;
  executableRelativePath: string | undefined;
  additionalArguments: readonly string[];
  fileSystem: RunnerDistributionFileSystem;
  verifier: RunnerDistributionArtifactVerifier;
  archiveExtractor: RunnerDistributionArchiveExtractor | undefined;
  launchAgentFactory: RunnerDistributionLaunchAgentFactory;
  revocationChecker: RunnerDistributionRevocationChecker | undefined;
  credentialRemover: RunnerDistributionCredentialRemover | undefined;
}>;

type PreparedPackage = Readonly<{
  artifactPath: string;
  manifest: RunnerDistributionManifest;
  environment: RunnerDistributionEnvironment;
  verification: RunnerDistributionVerificationResult;
}>;

type CurrentVersionSnapshot = Readonly<{
  version: string | undefined;
  target: string | undefined;
}>;

function fail(
  code: ConstructorParameters<typeof RunnerDistributionError>[0],
): never {
  throw new RunnerDistributionError(code);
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

function readOwnValue(value: Record<string, unknown>, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasExactDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  try {
    const keys = Reflect.ownKeys(value);
    if (
      keys.length !== fields.length ||
      keys.some((key) => typeof key !== "string" || !fields.includes(key))
    ) {
      return false;
    }
    return fields.every((field) => {
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    });
  } catch {
    return false;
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

function normalizedPath(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    !isAbsolute(value) ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f\r\n]/u.test(value)
  ) {
    return undefined;
  }
  if (value.split(sep).some((component) => component === "..")) {
    return undefined;
  }
  return resolve(value);
}

function safeVersion(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    value === value.trim() &&
    /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63})$/u.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.endsWith(".")
  );
}

function isPathWithin(child: string, parent: string, allowEqual = false): boolean {
  const childPath = resolve(child);
  const parentPath = resolve(parent);
  const childRelative = relative(parentPath, childPath);
  if (childRelative.length === 0) return allowEqual;
  return (
    !childRelative.startsWith(`..${sep}`) &&
    childRelative !== ".." &&
    !isAbsolute(childRelative)
  );
}

function safeRelativePath(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    isAbsolute(value) ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f\r\n]/u.test(value)
  ) {
    return false;
  }
  return !value.split(sep).some((component) => component === ".." || component === "");
}

function isFileSystem(value: unknown): value is RunnerDistributionFileSystem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return [
      "readFile",
      "writeFile",
      "mkdir",
      "rename",
      "unlink",
      "rm",
      "stat",
      "lstat",
      "realpath",
      "symlink",
    ].every((field) => typeof Reflect.get(value, field) === "function");
  } catch {
    return false;
  }
}

function isArchiveExtractor(
  value: unknown,
): value is RunnerDistributionArchiveExtractor {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "extract") === "function";
  } catch {
    return false;
  }
}

function isRevocationChecker(
  value: unknown,
): value is RunnerDistributionRevocationChecker {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "isRevoked") === "function";
  } catch {
    return false;
  }
}

function isCredentialRemover(
  value: unknown,
): value is RunnerDistributionCredentialRemover {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "remove") === "function";
  } catch {
    return false;
  }
}

function isLaunchAgentFactory(
  value: unknown,
): value is RunnerDistributionLaunchAgentFactory {
  return typeof value === "function";
}

function isLaunchAgent(value: unknown): value is RunnerDistributionLaunchAgent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "register") === "function" &&
      typeof Reflect.get(value, "unregister") === "function"
    );
  } catch {
    return false;
  }
}

async function nearestExistingAncestor(
  system: RunnerDistributionFileSystem,
  path: string,
): Promise<string> {
  let candidate = resolve(path);
  while (true) {
    try {
      return await system.realpath(candidate);
    } catch (error: unknown) {
      if (errorCode(error) !== "ENOENT") {
        throw new RunnerDistributionError(
          "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
        );
      }
      const parent = dirname(candidate);
      if (parent === candidate) {
        throw new RunnerDistributionError(
          "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
        );
      }
      candidate = parent;
    }
  }
}

async function pathExists(
  system: RunnerDistributionFileSystem,
  path: string,
): Promise<boolean> {
  try {
    await system.lstat(path);
    return true;
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") return false;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function readOptional(
  system: RunnerDistributionFileSystem,
  path: string,
): Promise<string | undefined> {
  try {
    return await system.readFile(path);
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") return undefined;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function writeAtomic(
  system: RunnerDistributionFileSystem,
  destination: string,
  contents: string,
): Promise<void> {
  const temporaryPath = join(
    dirname(destination),
    `.awop-runner-state.${process.pid}.${randomUUID()}.tmp`,
  );
  try {
    await system.writeFile(temporaryPath, contents, { flag: "wx", mode: 0o600 });
    await system.rename(temporaryPath, destination);
  } catch {
    try {
      await system.unlink(temporaryPath);
    } catch {
      // Keep the externally visible error independent of cleanup details.
    }
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function restoreText(
  system: RunnerDistributionFileSystem,
  destination: string,
  previous: string | undefined,
): Promise<void> {
  if (previous === undefined) {
    try {
      await system.unlink(destination);
    } catch (error: unknown) {
      if (errorCode(error) !== "ENOENT") {
        throw new RunnerDistributionError(
          "RUNNER_DISTRIBUTION_ROLLBACK_FAILED",
        );
      }
    }
    return;
  }
  await writeAtomic(system, destination, previous);
}

async function removeOwnedSymlink(
  system: RunnerDistributionFileSystem,
  currentPath: string,
  versionsDirectory: string,
): Promise<void> {
  let stat: RunnerDistributionFileStat;
  try {
    stat = await system.lstat(currentPath);
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") return;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (!stat.isSymbolicLink()) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  let target: string;
  try {
    target = await system.realpath(currentPath);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  let versionsTarget: string;
  try {
    versionsTarget = await system.realpath(versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  if (!isPathWithin(target, versionsTarget)) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }
  await system.unlink(currentPath);
}

async function switchCurrent(
  system: RunnerDistributionFileSystem,
  currentPath: string,
  targetDirectory: string,
  versionsDirectory: string,
): Promise<void> {
  let target: string;
  try {
    target = await system.realpath(targetDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  let versionsTarget: string;
  try {
    versionsTarget = await system.realpath(versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  if (!isPathWithin(target, versionsTarget)) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }

  const temporaryPath = join(
    dirname(currentPath),
    `.current.${process.pid}.${randomUUID()}`,
  );
  try {
    await system.symlink(targetDirectory, temporaryPath, "dir");
    await system.rename(temporaryPath, currentPath);
  } catch {
    try {
      await system.unlink(temporaryPath);
    } catch {
      // The operation remains fail-closed even if a temporary path is gone.
    }
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function removeOwnedVersionDirectory(
  system: RunnerDistributionFileSystem,
  versionDirectory: string,
  versionsDirectory: string,
): Promise<void> {
  if (!(await pathExists(system, versionDirectory))) return;
  let stat: RunnerDistributionFileStat;
  try {
    stat = await system.lstat(versionDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }
  let target: string;
  try {
    target = await system.realpath(versionDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  let versionsTarget: string;
  try {
    versionsTarget = await system.realpath(versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (!isPathWithin(target, versionsTarget)) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }
  await system.rm(versionDirectory, { recursive: true, force: true });
}

async function parsePersistedState(
  raw: string,
  migrate: boolean,
): Promise<RunnerLocalState> {
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch {
    throw new RunnerDistributionError(
      migrate
        ? "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED"
        : "RUNNER_DISTRIBUTION_STATE_INVALID",
    );
  }
  try {
    return migrate ? migrateRunnerLocalState(value) : parseRunnerLocalState(value);
  } catch {
    throw new RunnerDistributionError(
      migrate
        ? "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED"
        : "RUNNER_DISTRIBUTION_STATE_INVALID",
    );
  }
}

/** Local archive extraction adapter using macOS's argument-safe `ditto`. */
export class LocalRunnerDistributionArchiveExtractor
  implements RunnerDistributionArchiveExtractor
{
  async extract(
    request: RunnerDistributionArchiveExtractionRequest,
  ): Promise<void> {
    if (process.platform !== "darwin") {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE",
      );
    }
    await new Promise<void>((resolvePromise, rejectPromise) => {
      execFile(
        "/usr/bin/ditto",
        ["-x", "-k", request.archivePath, request.destinationDirectory],
        {
          encoding: "utf8",
          maxBuffer: 4096,
          timeout: 30_000,
        },
        (error: Error | null) => {
          if (error === null) {
            resolvePromise();
            return;
          }
          rejectPromise(
            new RunnerDistributionError(
              "RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE",
            ),
          );
        },
      );
    });
  }
}

function defaultLaunchAgentFactory(
  options: LaunchAgentLifecycleOptions,
): RunnerDistributionLaunchAgent {
  const lifecycle = new LaunchAgentLifecycle(options);
  return Object.freeze({
    register: () => lifecycle.register(),
    unregister: () => lifecycle.unregister(),
  });
}

function normalizeOptions(
  options: RunnerDistributionLifecycleOptions,
): NormalizedOptions {
  try {
    return normalizeOptionsUnchecked(options);
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
}

function normalizeOptionsUnchecked(
  options: RunnerDistributionLifecycleOptions,
): NormalizedOptions {
  if (!isPlainRecord(options)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const homeDirectory = normalizedPath(options.homeDirectory ?? homedir());
  if (
    homeDirectory === undefined ||
    homeDirectory === resolve(dirname(homeDirectory))
  ) {
    return fail("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }

  if (
    options.installRoot !== undefined &&
    options.runnerRoot !== undefined &&
    options.installRoot !== options.runnerRoot
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const requestedRoot =
    options.installRoot ??
    options.runnerRoot ??
    join(homeDirectory, LAUNCH_AGENT_INSTALL_DIRECTORY);
  const installRoot = normalizedPath(requestedRoot);
  if (
    installRoot === undefined ||
    installRoot === homeDirectory ||
    !isPathWithin(installRoot, homeDirectory)
  ) {
    return fail("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }

  const userId = options.userId ?? process.getuid?.();
  if (
    typeof userId !== "number" ||
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    return fail("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }

  const fileSystemOption = options.fileSystem ?? fileSystem;
  if (!isFileSystem(fileSystemOption)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const verifier = options.verifier ?? new LocalRunnerDistributionVerifier();
  if (!isArtifactVerifier(verifier)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const archiveExtractor =
    options.archiveExtractor ?? new LocalRunnerDistributionArchiveExtractor();
  if (!isArchiveExtractor(archiveExtractor)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const launchAgentFactory = options.launchAgentFactory ?? defaultLaunchAgentFactory;
  if (!isLaunchAgentFactory(launchAgentFactory)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const revocationChecker = options.revocationChecker;
  if (revocationChecker !== undefined && !isRevocationChecker(revocationChecker)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const credentialRemover = options.credentialRemover;
  if (credentialRemover !== undefined && !isCredentialRemover(credentialRemover)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const executableRelativePath = options.executableRelativePath;
  if (
    executableRelativePath !== undefined &&
    !safeRelativePath(executableRelativePath)
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const additionalArguments = options.additionalArguments;
  if (
    additionalArguments !== undefined &&
    (!Array.isArray(additionalArguments) ||
      additionalArguments.some(
        (argument) =>
          typeof argument !== "string" ||
          argument.length === 0 ||
          argument.length > 1024 ||
          /[\u0000-\u001f\u007f\r\n]/u.test(argument),
      ))
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }

  const versionsDirectory = join(installRoot, RUNNER_DISTRIBUTION_VERSIONS_DIRECTORY);
  const currentDirectory = join(installRoot, RUNNER_DISTRIBUTION_CURRENT_DIRECTORY);
  const statePath = join(installRoot, RUNNER_DISTRIBUTION_STATE_FILENAME);
  return Object.freeze({
    paths: Object.freeze({
      homeDirectory,
      installRoot,
      versionsDirectory,
      currentDirectory,
      statePath,
    }),
    userId,
    label: options.label,
    executableRelativePath,
    additionalArguments: Object.freeze([...(additionalArguments ?? [])]),
    fileSystem: fileSystemOption,
    verifier,
    archiveExtractor,
    launchAgentFactory,
    revocationChecker,
    credentialRemover,
  });
}

async function assertInstallRoot(
  configuration: NormalizedOptions,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  const homeTarget = await system.realpath(paths.homeDirectory).catch(() => {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  });
  const parentTarget = await nearestExistingAncestor(
    system,
    dirname(paths.installRoot),
  );
  if (
    !isPathWithin(parentTarget, homeTarget, true) ||
    parentTarget === resolve(dirname(paths.homeDirectory))
  ) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }
  try {
    const existingRoot = await system.lstat(paths.installRoot);
    if (existingRoot.isSymbolicLink() || !existingRoot.isDirectory()) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
  } catch (error: unknown) {
    if (errorCode(error) !== "ENOENT") {
      if (error instanceof RunnerDistributionError) throw error;
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
      );
    }
  }
  try {
    await system.mkdir(paths.installRoot, { recursive: true });
    const installTarget = await system.realpath(paths.installRoot);
    if (
      installTarget === homeTarget ||
      !isPathWithin(installTarget, homeTarget)
    ) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function assertVersionsDirectory(
  configuration: NormalizedOptions,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  try {
    await system.mkdir(paths.versionsDirectory, { recursive: true });
    const versionsStat = await system.lstat(paths.versionsDirectory);
    if (versionsStat.isSymbolicLink() || !versionsStat.isDirectory()) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
    const installTarget = await system.realpath(paths.installRoot);
    const versionsTarget = await system.realpath(paths.versionsDirectory);
    if (
      versionsTarget === installTarget ||
      !isPathWithin(versionsTarget, installTarget)
    ) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function currentSnapshot(
  configuration: NormalizedOptions,
): Promise<CurrentVersionSnapshot> {
  const { fileSystem: system, paths } = configuration;
  let currentStat: RunnerDistributionFileStat;
  try {
    currentStat = await system.lstat(paths.currentDirectory);
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") {
      return Object.freeze({ version: undefined, target: undefined });
    }
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (!currentStat.isSymbolicLink()) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }

  let currentTarget: string;
  let versionsTarget: string;
  try {
    currentTarget = await system.realpath(paths.currentDirectory);
    versionsTarget = await system.realpath(paths.versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  if (
    !isPathWithin(currentTarget, versionsTarget) ||
    dirname(currentTarget) !== resolve(versionsTarget)
  ) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  const version = basename(currentTarget);
  if (!safeVersion(version)) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
    );
  }
  return Object.freeze({ version, target: currentTarget });
}

async function assertVersionContents(
  configuration: NormalizedOptions,
  stageDirectory: string,
  manifest: RunnerDistributionManifest,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  let stageTarget: string;
  let versionsTarget: string;
  try {
    stageTarget = await system.realpath(stageDirectory);
    versionsTarget = await system.realpath(paths.versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (
    !isPathWithin(stageTarget, versionsTarget) ||
    stageTarget === versionsTarget
  ) {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
    );
  }

  const requiredPaths = [
    {
      relativePath: manifest.runnerHostBundleRelativePath,
      kind: "directory" as const,
    },
    {
      relativePath: manifest.runnerExecutableRelativePath,
      kind: "executable" as const,
    },
    {
      relativePath: manifest.nodeRuntimeRelativePath,
      kind: "executable" as const,
    },
  ];
  for (const required of requiredPaths) {
    const candidate = join(stageDirectory, required.relativePath);
    if (!safeRelativePath(required.relativePath)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_INPUT_INVALID",
      );
    }
    let candidateTarget: string;
    let stat: RunnerDistributionFileStat;
    try {
      candidateTarget = await system.realpath(candidate);
      stat = await system.stat(candidate);
    } catch {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
      );
    }
    if (!isPathWithin(candidateTarget, stageTarget)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
    if (
      (required.kind === "directory" && !stat.isDirectory()) ||
      (required.kind === "executable" &&
        (!stat.isFile() || (stat.mode & 0o111) === 0))
    ) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
      );
    }
  }
}

function isArtifactVerifier(
  value: unknown,
): value is RunnerDistributionArtifactVerifier {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "verifyChecksum") === "function" &&
      typeof Reflect.get(value, "verifySignature") === "function" &&
      typeof Reflect.get(value, "verifyNotarization") === "function"
    );
  } catch {
    return false;
  }
}

function safeArtifactPath(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    !isAbsolute(value) ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f\r\n]/u.test(value)
  ) {
    return undefined;
  }
  if (value.split(sep).some((component) => component === "..")) {
    return undefined;
  }
  return resolve(value);
}

function parsePackageInput(value: unknown): Readonly<{
  artifactPath: string;
  manifest: RunnerDistributionManifest;
  environment: RunnerDistributionEnvironment;
}> {
  const fields = ["artifactPath", "manifest", "environment"] as const;
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, fields)
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const artifactPath = safeArtifactPath(readOwnValue(value, "artifactPath"));
  if (artifactPath === undefined) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  let manifest: RunnerDistributionManifest;
  let environment: RunnerDistributionEnvironment;
  try {
    manifest = parseRunnerDistributionManifest(
      readOwnValue(value, "manifest"),
    );
    environment = parseRunnerDistributionEnvironment(
      readOwnValue(value, "environment"),
    );
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  return Object.freeze({ artifactPath, manifest, environment });
}

async function preparePackage(
  configuration: NormalizedOptions,
  value: unknown,
): Promise<PreparedPackage> {
  const input = parsePackageInput(value);
  const verification = await verifyRunnerDistribution(
    input,
    configuration.verifier,
  );
  if (verification.status !== "VERIFIED") {
    throw new RunnerDistributionError(
      verification.reasonCode ?? "RUNNER_DISTRIBUTION_INPUT_INVALID",
    );
  }
  return Object.freeze({ ...input, verification });
}

async function stagePackage(
  configuration: NormalizedOptions,
  prepared: PreparedPackage,
): Promise<string> {
  const { fileSystem: system, paths } = configuration;
  const extractor = configuration.archiveExtractor;
  if (extractor === undefined) {
    return fail("RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE");
  }

  await assertVersionsDirectory(configuration);
  const finalDirectory = join(paths.versionsDirectory, prepared.manifest.version);
  if (await pathExists(system, finalDirectory)) {
    return fail("RUNNER_DISTRIBUTION_VERSION_ALREADY_EXISTS");
  }

  const stageDirectory = join(
    paths.versionsDirectory,
    `.staging-${prepared.manifest.version}-${process.pid}-${randomUUID()}`,
  );
  try {
    await system.mkdir(stageDirectory, { recursive: true });
    await extractor.extract({
      archivePath: prepared.artifactPath,
      destinationDirectory: stageDirectory,
      manifest: prepared.manifest,
    });
    await assertVersionContents(
      configuration,
      stageDirectory,
      prepared.manifest,
    );
    await system.rename(stageDirectory, finalDirectory);
    return finalDirectory;
  } catch (error: unknown) {
    try {
      await removeOwnedVersionDirectory(
        system,
        stageDirectory,
        paths.versionsDirectory,
      );
    } catch {
      // Preserve the original safe error; the caller reports rollback failure
      // only when the lifecycle state itself cannot be restored.
    }
    if (error instanceof RunnerDistributionError) throw error;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE",
    );
  }
}

async function restoreCurrentSnapshot(
  configuration: NormalizedOptions,
  snapshot: CurrentVersionSnapshot,
): Promise<void> {
  const current = await currentSnapshot(configuration);
  if (snapshot.target === undefined) {
    if (current.target !== undefined) {
      await removeOwnedSymlink(
        configuration.fileSystem,
        configuration.paths.currentDirectory,
        configuration.paths.versionsDirectory,
      );
    }
    return;
  }
  if (current.target !== snapshot.target) {
    await switchCurrent(
      configuration.fileSystem,
      configuration.paths.currentDirectory,
      snapshot.target,
      configuration.paths.versionsDirectory,
    );
  }
}

function distributionError(
  error: unknown,
  fallback: ConstructorParameters<typeof RunnerDistributionError>[0],
): RunnerDistributionError {
  if (error instanceof RunnerDistributionError) return error;
  if (error instanceof LaunchAgentError) {
    return new RunnerDistributionError("RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED");
  }
  return new RunnerDistributionError(fallback);
}

async function assertOwnedState(
  system: RunnerDistributionFileSystem,
  statePath: string,
  installRoot: string,
): Promise<void> {
  let stat: RunnerDistributionFileStat;
  try {
    stat = await system.lstat(statePath);
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") return;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }
  let target: string;
  try {
    target = await system.realpath(statePath);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  let installTarget: string;
  try {
    installTarget = await system.realpath(installRoot);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (!isPathWithin(target, installTarget)) {
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }
}

async function removeOwnedState(
  system: RunnerDistributionFileSystem,
  statePath: string,
  installRoot: string,
): Promise<void> {
  await assertOwnedState(system, statePath, installRoot);
  if (!(await pathExists(system, statePath))) return;
  await system.unlink(statePath);
}

async function assertOwnedVersionsDirectory(
  configuration: NormalizedOptions,
): Promise<void> {
  const { fileSystem: system, paths } = configuration;
  if (!(await pathExists(system, paths.versionsDirectory))) return;
  let stat: RunnerDistributionFileStat;
  try {
    stat = await system.lstat(paths.versionsDirectory);
  } catch {
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_USER_SCOPE_INVALID");
  }
  let target: string;
  try {
    target = await system.realpath(paths.versionsDirectory);
    const rootTarget = await system.realpath(paths.installRoot);
    if (!isPathWithin(target, rootTarget)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
      );
    }
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    throw new RunnerDistributionError(
      "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
    );
  }
}

async function removeOwnedVersionsDirectory(
  configuration: NormalizedOptions,
): Promise<void> {
  await assertOwnedVersionsDirectory(configuration);
  const { fileSystem: system, paths } = configuration;
  if (!(await pathExists(system, paths.versionsDirectory))) return;
  await system.rm(paths.versionsDirectory, { recursive: true, force: true });
}

async function parseUninstallInput(
  value: unknown,
): Promise<Readonly<{
  revocationChecker: RunnerDistributionRevocationChecker | undefined;
  credentialRemover: RunnerDistributionCredentialRemover | undefined;
}>> {
  if (value === undefined) {
    return Object.freeze({
      revocationChecker: undefined,
      credentialRemover: undefined,
    });
  }
  if (!isPlainRecord(value)) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const fields = ["revocationChecker", "credentialRemover"] as const;
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  if (
    keys.some(
      (key) =>
        typeof key !== "string" ||
        !(fields as readonly string[]).includes(key),
    )
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  const revocationValue = readOwnValue(value, "revocationChecker");
  const credentialValue = readOwnValue(value, "credentialRemover");
  if (
    revocationValue !== undefined &&
    !isRevocationChecker(revocationValue)
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  if (
    credentialValue !== undefined &&
    !isCredentialRemover(credentialValue)
  ) {
    return fail("RUNNER_DISTRIBUTION_INPUT_INVALID");
  }
  return Object.freeze({
    revocationChecker:
      revocationValue === undefined
        ? undefined
        : (revocationValue as RunnerDistributionRevocationChecker),
    credentialRemover:
      credentialValue === undefined
        ? undefined
        : (credentialValue as RunnerDistributionCredentialRemover),
  });
}

function launchAgentOptions(
  configuration: NormalizedOptions,
  version: string,
): LaunchAgentLifecycleOptions {
  return {
    version,
    homeDirectory: configuration.paths.homeDirectory,
    installRoot: configuration.paths.installRoot,
    userId: configuration.userId,
    fileSystem: configuration.fileSystem,
    ...(configuration.label === undefined
      ? {}
      : { label: configuration.label }),
    ...(configuration.executableRelativePath === undefined
      ? {}
      : { executableRelativePath: configuration.executableRelativePath }),
    additionalArguments: configuration.additionalArguments,
  };
}

function createLaunchAgent(
  configuration: NormalizedOptions,
  version: string,
): RunnerDistributionLaunchAgent {
  try {
    const launchAgent = configuration.launchAgentFactory(
      launchAgentOptions(configuration, version),
    );
    if (!isLaunchAgent(launchAgent)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED",
      );
    }
    return launchAgent;
  } catch (error: unknown) {
    if (error instanceof RunnerDistributionError) throw error;
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED");
  }
}

async function registerLaunchAgent(
  launchAgent: RunnerDistributionLaunchAgent,
): Promise<void> {
  try {
    await launchAgent.register();
  } catch {
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED");
  }
}

async function unregisterLaunchAgent(
  launchAgent: RunnerDistributionLaunchAgent,
): Promise<void> {
  try {
    await launchAgent.unregister();
  } catch {
    throw new RunnerDistributionError("RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED");
  }
}

export class RunnerDistributionLifecycle {
  readonly #configuration: NormalizedOptions;

  constructor(options: RunnerDistributionLifecycleOptions = {}) {
    this.#configuration = normalizeOptions(options);
  }

  get paths(): RunnerDistributionPaths {
    return this.#configuration.paths;
  }

  get userId(): number {
    return this.#configuration.userId;
  }

  /** Verify metadata and all artifact gates without installing anything. */
  async verify(
    value: RunnerDistributionPackageInput,
  ): Promise<RunnerDistributionVerificationResult> {
    const input = parsePackageInput(value);
    return verifyRunnerDistribution(input, this.#configuration.verifier);
  }

  async inspect(): Promise<RunnerDistributionInspection> {
    const { fileSystem: system, paths } = this.#configuration;
    if (!(await pathExists(system, paths.installRoot))) {
      return Object.freeze({ status: "uninstalled" as const });
    }
    await assertInstallRoot(this.#configuration);
    await assertOwnedVersionsDirectory(this.#configuration);
    await assertOwnedState(system, paths.statePath, paths.installRoot);
    const current = await currentSnapshot(this.#configuration);
    const rawState = await readOptional(system, paths.statePath);
    const state =
      rawState === undefined ? undefined : await parsePersistedState(rawState, false);
    if (
      current.version !== undefined &&
      state !== undefined &&
      current.version !== state.installedVersion
    ) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
      );
    }
    if (current.version === undefined && state === undefined) {
      return Object.freeze({ status: "uninstalled" as const });
    }
    return Object.freeze({
      status: "installed" as const,
      ...(current.version === undefined ? {} : { currentVersion: current.version }),
      ...(state === undefined ? {} : { state }),
    });
  }

  async install(
    value: RunnerDistributionPackageInput,
  ): Promise<RunnerDistributionLifecycleResult> {
    const prepared = await preparePackage(this.#configuration, value);
    const configuration = this.#configuration;
    const { fileSystem: system, paths } = configuration;
    await assertInstallRoot(configuration);
    await assertVersionsDirectory(configuration);
    await assertOwnedState(system, paths.statePath, paths.installRoot);

    const current = await currentSnapshot(configuration);
    const existingState = await readOptional(system, paths.statePath);
    if (current.target !== undefined || existingState !== undefined) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_VERSION_ALREADY_EXISTS",
      );
    }

    const versionDirectory = await stagePackage(configuration, prepared);
    const state = createRunnerLocalState(prepared.manifest.version);
    let launchAgent: RunnerDistributionLaunchAgent | undefined;
    let launchRegistrationAttempted = false;
    let currentSwitchAttempted = false;
    try {
      launchAgent = createLaunchAgent(
        configuration,
        prepared.manifest.version,
      );
      currentSwitchAttempted = true;
      await switchCurrent(
        system,
        paths.currentDirectory,
        versionDirectory,
        paths.versionsDirectory,
      );
      await writeAtomic(
        system,
        paths.statePath,
        serializeRunnerLocalState(state),
      );
      launchRegistrationAttempted = true;
      await registerLaunchAgent(launchAgent);
      return Object.freeze({
        status: "installed" as const,
        releaseStatus: RUNNER_DISTRIBUTION_RELEASE_STATUS_READY,
        runnerStatus: RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED,
        version: prepared.manifest.version,
      });
    } catch (error: unknown) {
      let rollbackFailed = false;
      if (launchRegistrationAttempted && launchAgent !== undefined) {
        try {
          await unregisterLaunchAgent(launchAgent);
        } catch {
          rollbackFailed = true;
        }
      }
      try {
        if (currentSwitchAttempted) {
          await restoreCurrentSnapshot(
            configuration,
            Object.freeze({ version: undefined, target: undefined }),
          );
        }
        await restoreText(system, paths.statePath, undefined);
        await removeOwnedVersionDirectory(
          system,
          versionDirectory,
          paths.versionsDirectory,
        );
      } catch {
        rollbackFailed = true;
      }
      if (rollbackFailed) {
        throw new RunnerDistributionError(
          "RUNNER_DISTRIBUTION_ROLLBACK_FAILED",
        );
      }
      throw distributionError(
        error,
        "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
      );
    }
  }

  async update(
    value: RunnerDistributionPackageInput,
  ): Promise<RunnerDistributionLifecycleResult> {
    const prepared = await preparePackage(this.#configuration, value);
    const configuration = this.#configuration;
    const { fileSystem: system, paths } = configuration;
    await assertInstallRoot(configuration);
    await assertVersionsDirectory(configuration);
    await assertOwnedState(system, paths.statePath, paths.installRoot);
    const previousCurrent = await currentSnapshot(configuration);
    if (previousCurrent.version === undefined || previousCurrent.target === undefined) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
      );
    }
    const previousStateRaw = await readOptional(system, paths.statePath);
    if (previousStateRaw === undefined) {
      throw new RunnerDistributionError("RUNNER_DISTRIBUTION_STATE_INVALID");
    }
    const previousState = await parsePersistedState(previousStateRaw, true);
    if (previousState.installedVersion !== previousCurrent.version) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
      );
    }
    if (prepared.manifest.version === previousCurrent.version) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_VERSION_ALREADY_EXISTS",
      );
    }

    const versionDirectory = await stagePackage(configuration, prepared);
    const nextState = resetRunnerLocalState(
      previousState,
      prepared.manifest.version,
    );
    let oldLaunchAgent: RunnerDistributionLaunchAgent | undefined;
    let newLaunchAgent: RunnerDistributionLaunchAgent | undefined;
    let oldStopAttempted = false;
    let newRegistrationAttempted = false;
    let currentSwitchAttempted = false;
    try {
      oldLaunchAgent = createLaunchAgent(
        configuration,
        previousCurrent.version,
      );
      newLaunchAgent = createLaunchAgent(
        configuration,
        prepared.manifest.version,
      );
      oldStopAttempted = true;
      await unregisterLaunchAgent(oldLaunchAgent);
      currentSwitchAttempted = true;
      await switchCurrent(
        system,
        paths.currentDirectory,
        versionDirectory,
        paths.versionsDirectory,
      );
      await writeAtomic(
        system,
        paths.statePath,
        serializeRunnerLocalState(nextState),
      );
      newRegistrationAttempted = true;
      await registerLaunchAgent(newLaunchAgent);
      return Object.freeze({
        status: "updated" as const,
        releaseStatus: RUNNER_DISTRIBUTION_RELEASE_STATUS_READY,
        runnerStatus: RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED,
        version: prepared.manifest.version,
      });
    } catch (error: unknown) {
      let rollbackFailed = false;
      if (newRegistrationAttempted && newLaunchAgent !== undefined) {
        try {
          await unregisterLaunchAgent(newLaunchAgent);
        } catch {
          rollbackFailed = true;
        }
      }
      try {
        if (currentSwitchAttempted) {
          await restoreCurrentSnapshot(configuration, previousCurrent);
        }
        await restoreText(system, paths.statePath, previousStateRaw);
        await removeOwnedVersionDirectory(
          system,
          versionDirectory,
          paths.versionsDirectory,
        );
      } catch {
        rollbackFailed = true;
      }
      if (oldStopAttempted && oldLaunchAgent !== undefined) {
        try {
          await registerLaunchAgent(oldLaunchAgent);
        } catch {
          rollbackFailed = true;
        }
      }
      if (rollbackFailed) {
        throw new RunnerDistributionError(
          "RUNNER_DISTRIBUTION_ROLLBACK_FAILED",
        );
      }
      throw distributionError(error, "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED");
    }
  }

  async uninstall(
    value: RunnerDistributionUninstallInput = {},
  ): Promise<RunnerDistributionLifecycleResult> {
    const requested = await parseUninstallInput(value);
    const configuration = this.#configuration;
    const { fileSystem: system, paths } = configuration;
    if (!(await pathExists(system, paths.installRoot))) {
      return Object.freeze({
        status: "uninstalled" as const,
        releaseStatus: RUNNER_DISTRIBUTION_RELEASE_STATUS_READY,
        runnerStatus: RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED,
      });
    }
    await assertInstallRoot(configuration);

    const hasVersions = await pathExists(system, paths.versionsDirectory);
    const current = await currentSnapshot(configuration);
    await assertOwnedVersionsDirectory(configuration);
    await assertOwnedState(system, paths.statePath, paths.installRoot);
    const stateRaw = await readOptional(system, paths.statePath);
    if (stateRaw !== undefined) {
      await parsePersistedState(stateRaw, false);
    }
    if (
      current.target === undefined &&
      stateRaw === undefined &&
      !hasVersions
    ) {
      return Object.freeze({
        status: "uninstalled" as const,
        releaseStatus: RUNNER_DISTRIBUTION_RELEASE_STATUS_READY,
        runnerStatus: RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED,
      });
    }

    const launchAgent = createLaunchAgent(
      configuration,
      current.version ?? "uninstall",
    );
    try {
      await unregisterLaunchAgent(launchAgent);
    } catch (error: unknown) {
      throw distributionError(error, "RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED");
    }

    const revocationChecker =
      requested.revocationChecker ?? configuration.revocationChecker;
    if (!isRevocationChecker(revocationChecker)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE",
      );
    }
    let revoked = false;
    try {
      revoked = (await revocationChecker.isRevoked()) === true;
    } catch {
      revoked = false;
    }
    if (!revoked) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE",
      );
    }

    const credentialRemover =
      requested.credentialRemover ?? configuration.credentialRemover;
    if (!isCredentialRemover(credentialRemover)) {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_CREDENTIAL_REMOVAL_FAILED",
      );
    }
    try {
      await credentialRemover.remove();
    } catch {
      throw new RunnerDistributionError(
        "RUNNER_DISTRIBUTION_CREDENTIAL_REMOVAL_FAILED",
      );
    }

    try {
      if (current.target !== undefined) {
        await removeOwnedSymlink(
          system,
          paths.currentDirectory,
          paths.versionsDirectory,
        );
      }
      await removeOwnedVersionsDirectory(configuration);
      await removeOwnedState(system, paths.statePath, paths.installRoot);
    } catch (error: unknown) {
      throw distributionError(error, "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED");
    }

    return Object.freeze({
      status: "uninstalled" as const,
      releaseStatus: RUNNER_DISTRIBUTION_RELEASE_STATUS_READY,
      runnerStatus: RUNNER_DISTRIBUTION_RUNNER_STATUS_PAUSED,
    });
  }
}

export const RunnerDistributionManager = RunnerDistributionLifecycle;

export function createRunnerDistributionLifecycle(
  options: RunnerDistributionLifecycleOptions = {},
): RunnerDistributionLifecycle {
  return new RunnerDistributionLifecycle(options);
}

export const createRunnerDistributionManager = createRunnerDistributionLifecycle;

export async function installRunnerDistribution(
  value: RunnerDistributionPackageInput,
  options: RunnerDistributionLifecycleOptions = {},
): Promise<RunnerDistributionLifecycleResult> {
  return createRunnerDistributionLifecycle(options).install(value);
}

export async function updateRunnerDistribution(
  value: RunnerDistributionPackageInput,
  options: RunnerDistributionLifecycleOptions = {},
): Promise<RunnerDistributionLifecycleResult> {
  return createRunnerDistributionLifecycle(options).update(value);
}

export async function uninstallRunnerDistribution(
  value: RunnerDistributionUninstallInput = {},
  options: RunnerDistributionLifecycleOptions = {},
): Promise<RunnerDistributionLifecycleResult> {
  return createRunnerDistributionLifecycle(options).uninstall(value);
}

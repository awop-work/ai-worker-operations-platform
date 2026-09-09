import { randomUUID } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
  symlink,
} from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import { homedir } from "node:os";

import {
  registerLaunchAgent,
  resolveLaunchAgentPaths,
  unregisterLaunchAgent,
  type LaunchAgentLifecycleOptions,
} from "./launch-agent.js";
import {
  verifyRunnerDistribution,
  type RunnerReleaseManifest,
} from "./packaging/release.js";

export const RUNNER_INSTALL_ERROR_CODES = [
  "RUNNER_INSTALL_CONFIGURATION_INVALID",
  "RUNNER_INSTALL_DISTRIBUTION_INVALID",
  "RUNNER_INSTALL_ALREADY_INSTALLED",
  "RUNNER_INSTALL_NOT_INSTALLED",
  "RUNNER_INSTALL_VERSION_EXISTS",
  "RUNNER_INSTALL_STATE_MIGRATION_FAILED",
  "RUNNER_INSTALL_SWITCH_FAILED",
  "RUNNER_INSTALL_LAUNCH_AGENT_FAILED",
  "RUNNER_INSTALL_UNINSTALL_FAILED",
] as const;

export type RunnerInstallErrorCode =
  (typeof RUNNER_INSTALL_ERROR_CODES)[number];

export class RunnerInstallError extends Error {
  constructor(readonly code: RunnerInstallErrorCode) {
    super(code);
    this.name = "RunnerInstallError";
  }
}

export type RunnerStateMigrationInput = Readonly<{
  fromVersion: string;
  toVersion: string;
  installRoot: string;
  stateDirectory: string;
}>;

export interface RunnerStateMigrator {
  migrate(input: RunnerStateMigrationInput): Promise<void>;
}

export interface RunnerUninstallCredentialPort {
  removeDeviceCredential(): Promise<void>;
}

export interface RunnerUninstallServerPort {
  revokeRunner(): Promise<boolean>;
}

export type RunnerInstallOptions = Readonly<{
  distributionDirectory: string;
  homeDirectory?: string;
  installRoot?: string;
  verifyDistribution?: (
    distributionDirectory: string,
    requireSigned: boolean,
  ) => Promise<void>;
  stateMigrator?: RunnerStateMigrator;
}>;

export type RunnerInstallResult = Readonly<{
  status: "installed" | "updated";
  version: string;
  previousVersion: string | null;
  availability: "PAUSED";
}>;

export type RunnerUninstallOptions = Readonly<{
  homeDirectory?: string;
  installRoot?: string;
  credentialPort: RunnerUninstallCredentialPort;
  serverPort: RunnerUninstallServerPort;
}>;

export type RunnerUninstallResult = Readonly<{
  status: "uninstalled";
  previousVersion: string | null;
  localCredentialRemoved: true;
  serverRevocationConfirmed: boolean;
  availability: "DISABLED";
}>;

type ReleaseManifestInput = Partial<RunnerReleaseManifest>;

type ResolvedInstallation = Readonly<{
  homeDirectory: string;
  installRoot: string;
  versionsDirectory: string;
  currentDirectory: string;
  stateDirectory: string;
}>;

function fail(code: RunnerInstallErrorCode): never {
  throw new RunnerInstallError(code);
}

function isSafeVersion(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/u.test(value)
  );
}

function isWithin(child: string, parent: string, allowEqual = false): boolean {
  const result = relative(resolve(parent), resolve(child));
  if (result === "") return allowEqual;
  return (
    result !== ".." &&
    !result.startsWith(`..${sep}`) &&
    !isAbsolute(result)
  );
}

function resolveHome(value: string | undefined): string {
  const requested = resolve(value ?? homedir());
  if (requested === sep) return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  return requested;
}

function resolveInstallation(options: {
  homeDirectory?: string;
  installRoot?: string;
}): ResolvedInstallation {
  const homeDirectory = resolveHome(options.homeDirectory);
  const launchAgentPaths = resolveLaunchAgentPaths({
    version: "0.0.0",
    homeDirectory,
    ...(options.installRoot === undefined
      ? {}
      : { installRoot: options.installRoot }),
  });
  const installRoot = launchAgentPaths.installRoot;
  if (!isWithin(installRoot, homeDirectory)) {
    return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  }
  return Object.freeze({
    homeDirectory,
    installRoot,
    versionsDirectory: join(installRoot, "versions"),
    currentDirectory: join(installRoot, "current"),
    stateDirectory: join(installRoot, "state"),
  });
}

async function readManifest(
  distributionDirectory: string,
): Promise<RunnerReleaseManifest> {
  let input: ReleaseManifestInput;
  try {
    input = JSON.parse(
      await readFile(
        join(distributionDirectory, "RELEASE-MANIFEST.json"),
        "utf8",
      ),
    ) as ReleaseManifestInput;
  } catch {
    return fail("RUNNER_INSTALL_DISTRIBUTION_INVALID");
  }
  if (
    input.schemaVersion !== 1 ||
    input.product !== "AWOP Local Runner" ||
    !isSafeVersion(input.version) ||
    input.platform !== "darwin" ||
    input.architecture !== "arm64" ||
    input.launchAgentExecutable !== "bin/awop-runner" ||
    input.signed !== true ||
    input.notarized !== true
  ) {
    return fail("RUNNER_INSTALL_DISTRIBUTION_INVALID");
  }
  return input as RunnerReleaseManifest;
}

async function currentVersion(
  installation: ResolvedInstallation,
): Promise<string | null> {
  let target: string;
  try {
    target = await readlink(installation.currentDirectory);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      Reflect.get(error, "code") === "ENOENT"
    ) {
      return null;
    }
    return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  }
  const resolvedTarget = resolve(
    dirname(installation.currentDirectory),
    target,
  );
  if (!isWithin(resolvedTarget, installation.versionsDirectory)) {
    return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  }
  let canonical: string;
  try {
    canonical = await realpath(resolvedTarget);
  } catch {
    return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  }
  if (!isWithin(canonical, installation.versionsDirectory)) {
    return fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
  }
  const version = basename(canonical);
  return isSafeVersion(version)
    ? version
    : fail("RUNNER_INSTALL_CONFIGURATION_INVALID");
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      Reflect.get(error, "code") === "ENOENT"
    ) {
      return false;
    }
    throw error;
  }
}

async function stageVersion(
  distributionDirectory: string,
  version: string,
  installation: ResolvedInstallation,
): Promise<string> {
  await mkdir(installation.versionsDirectory, { recursive: true });
  const destination = join(installation.versionsDirectory, version);
  if (await pathExists(destination)) {
    return fail("RUNNER_INSTALL_VERSION_EXISTS");
  }
  const temporary = join(
    installation.versionsDirectory,
    `.staging-${version}-${randomUUID()}`,
  );
  try {
    await cp(distributionDirectory, temporary, {
      recursive: true,
      errorOnExist: true,
      force: false,
    });
    await rename(temporary, destination);
    return destination;
  } catch (error: unknown) {
    await rm(temporary, { recursive: true, force: true });
    if (error instanceof RunnerInstallError) throw error;
    return fail("RUNNER_INSTALL_DISTRIBUTION_INVALID");
  }
}

async function atomicCurrentSwitch(
  installation: ResolvedInstallation,
  version: string,
): Promise<void> {
  const temporary = join(
    installation.installRoot,
    `.current-${process.pid}-${randomUUID()}`,
  );
  const target = join("versions", version);
  try {
    await symlink(target, temporary, "dir");
    await rename(temporary, installation.currentDirectory);
  } catch {
    await rm(temporary, { force: true });
    return fail("RUNNER_INSTALL_SWITCH_FAILED");
  }
}

async function removeCurrent(
  installation: ResolvedInstallation,
): Promise<void> {
  try {
    await rm(installation.currentDirectory, { force: true });
  } catch {
    return fail("RUNNER_INSTALL_SWITCH_FAILED");
  }
}

function launchAgentOptions(
  installation: ResolvedInstallation,
  version: string,
): LaunchAgentLifecycleOptions {
  return Object.freeze({
    version,
    homeDirectory: installation.homeDirectory,
    installRoot: installation.installRoot,
  });
}

async function stopLaunchAgent(
  installation: ResolvedInstallation,
  version: string,
): Promise<void> {
  try {
    await unregisterLaunchAgent(launchAgentOptions(installation, version));
  } catch {
    return fail("RUNNER_INSTALL_LAUNCH_AGENT_FAILED");
  }
}

async function startLaunchAgentPaused(
  installation: ResolvedInstallation,
  version: string,
): Promise<void> {
  try {
    await registerLaunchAgent(launchAgentOptions(installation, version));
  } catch {
    return fail("RUNNER_INSTALL_LAUNCH_AGENT_FAILED");
  }
}

async function migrateState(
  installation: ResolvedInstallation,
  migrator: RunnerStateMigrator | undefined,
  fromVersion: string,
  toVersion: string,
): Promise<void> {
  if (fromVersion === toVersion) return;
  if (migrator === undefined) {
    return fail("RUNNER_INSTALL_STATE_MIGRATION_FAILED");
  }
  await mkdir(installation.stateDirectory, { recursive: true });
  try {
    await migrator.migrate({
      fromVersion,
      toVersion,
      installRoot: installation.installRoot,
      stateDirectory: installation.stateDirectory,
    });
  } catch {
    return fail("RUNNER_INSTALL_STATE_MIGRATION_FAILED");
  }
}

async function prepareDistribution(
  options: RunnerInstallOptions,
): Promise<
  Readonly<{
    installation: ResolvedInstallation;
    manifest: RunnerReleaseManifest;
    source: string;
  }>
> {
  const installation = resolveInstallation(options);
  let source: string;
  try {
    source = await realpath(options.distributionDirectory);
  } catch {
    return fail("RUNNER_INSTALL_DISTRIBUTION_INVALID");
  }
  const verifier = options.verifyDistribution ?? verifyRunnerDistribution;
  try {
    await verifier(source, true);
  } catch {
    return fail("RUNNER_INSTALL_DISTRIBUTION_INVALID");
  }
  const manifest = await readManifest(source);
  return Object.freeze({ installation, manifest, source });
}

export async function installRunnerDistribution(
  options: RunnerInstallOptions,
): Promise<RunnerInstallResult> {
  const prepared = await prepareDistribution(options);
  const { installation, manifest, source } = prepared;
  if ((await currentVersion(installation)) !== null) {
    return fail("RUNNER_INSTALL_ALREADY_INSTALLED");
  }

  await mkdir(installation.installRoot, { recursive: true });
  const versionDirectory = await stageVersion(
    source,
    manifest.version,
    installation,
  );
  try {
    await atomicCurrentSwitch(installation, manifest.version);
    await startLaunchAgentPaused(installation, manifest.version);
  } catch (error: unknown) {
    await removeCurrent(installation).catch(() => undefined);
    await rm(versionDirectory, { recursive: true, force: true });
    throw error;
  }

  return Object.freeze({
    status: "installed" as const,
    version: manifest.version,
    previousVersion: null,
    availability: "PAUSED" as const,
  });
}

export async function updateRunnerDistribution(
  options: RunnerInstallOptions,
): Promise<RunnerInstallResult> {
  const prepared = await prepareDistribution(options);
  const { installation, manifest, source } = prepared;
  const previousVersion = await currentVersion(installation);
  if (previousVersion === null) {
    return fail("RUNNER_INSTALL_NOT_INSTALLED");
  }
  if (previousVersion === manifest.version) {
    return fail("RUNNER_INSTALL_VERSION_EXISTS");
  }

  const versionDirectory = await stageVersion(
    source,
    manifest.version,
    installation,
  );
  let switched = false;
  try {
    await stopLaunchAgent(installation, previousVersion);
    await migrateState(
      installation,
      options.stateMigrator,
      previousVersion,
      manifest.version,
    );
    await atomicCurrentSwitch(installation, manifest.version);
    switched = true;
    await startLaunchAgentPaused(installation, manifest.version);
  } catch (error: unknown) {
    if (switched) {
      await atomicCurrentSwitch(installation, previousVersion).catch(
        () => undefined,
      );
    }
    await rm(versionDirectory, { recursive: true, force: true });
    throw error;
  }

  return Object.freeze({
    status: "updated" as const,
    version: manifest.version,
    previousVersion,
    availability: "PAUSED" as const,
  });
}

export async function uninstallRunnerDistribution(
  options: RunnerUninstallOptions,
): Promise<RunnerUninstallResult> {
  const installation = resolveInstallation(options);
  const previousVersion = await currentVersion(installation);

  try {
    if (previousVersion !== null) {
      await stopLaunchAgent(installation, previousVersion);
    }
    await options.credentialPort.removeDeviceCredential();
  } catch {
    return fail("RUNNER_INSTALL_UNINSTALL_FAILED");
  }

  let serverRevocationConfirmed = false;
  try {
    serverRevocationConfirmed = await options.serverPort.revokeRunner();
  } catch {
    serverRevocationConfirmed = false;
  }

  try {
    await removeCurrent(installation);
    await rm(installation.versionsDirectory, { recursive: true, force: true });
    await rm(installation.stateDirectory, { recursive: true, force: true });
  } catch {
    return fail("RUNNER_INSTALL_UNINSTALL_FAILED");
  }

  return Object.freeze({
    status: "uninstalled" as const,
    previousVersion,
    localCredentialRemoved: true as const,
    serverRevocationConfirmed,
    availability: "DISABLED" as const,
  });
}

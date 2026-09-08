import { basename } from "node:path";

export const RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION = 1 as const;
export const RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM = "darwin" as const;
export const RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE = "arm64" as const;
export const RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR = 26 as const;
export const RUNNER_DISTRIBUTION_SUPPORTED_NODE_MAJOR = 24 as const;
export const RUNNER_DISTRIBUTION_DOWNLOAD_ORIGIN = "https://awop.app" as const;
export const RUNNER_DISTRIBUTION_SIGNING_IDENTITY =
  "Developer ID Application" as const;
export const RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH =
  "bin/awop-runner" as const;
export const RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH =
  "RunnerHost.app" as const;
export const RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH =
  "runtime/bin/node" as const;

export const RUNNER_DISTRIBUTION_ERROR_CODES = [
  "RUNNER_DISTRIBUTION_INPUT_INVALID",
  "RUNNER_DISTRIBUTION_ENVIRONMENT_UNSUPPORTED",
  "RUNNER_DISTRIBUTION_CHECKSUM_MISMATCH",
  "RUNNER_DISTRIBUTION_SIGNATURE_INVALID",
  "RUNNER_DISTRIBUTION_NOTARIZATION_FAILED",
  "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED",
  "RUNNER_DISTRIBUTION_USER_SCOPE_INVALID",
  "RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED",
  "RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE",
  "RUNNER_DISTRIBUTION_VERSION_ALREADY_EXISTS",
  "RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID",
  "RUNNER_DISTRIBUTION_STATE_INVALID",
  "RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE",
  "RUNNER_DISTRIBUTION_CREDENTIAL_REMOVAL_FAILED",
  "RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED",
  "RUNNER_DISTRIBUTION_ROLLBACK_FAILED",
] as const;

export type RunnerDistributionErrorCode =
  (typeof RUNNER_DISTRIBUTION_ERROR_CODES)[number];

const SAFE_ERROR_MESSAGES: Readonly<
  Record<RunnerDistributionErrorCode, string>
> = {
  RUNNER_DISTRIBUTION_INPUT_INVALID: "Runner distribution input is invalid.",
  RUNNER_DISTRIBUTION_ENVIRONMENT_UNSUPPORTED:
    "Runner distribution environment is unsupported.",
  RUNNER_DISTRIBUTION_CHECKSUM_MISMATCH:
    "Runner distribution checksum verification failed.",
  RUNNER_DISTRIBUTION_SIGNATURE_INVALID:
    "Runner distribution signature verification failed.",
  RUNNER_DISTRIBUTION_NOTARIZATION_FAILED:
    "Runner distribution notarization verification failed.",
  RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED:
    "Runner local state migration failed.",
  RUNNER_DISTRIBUTION_USER_SCOPE_INVALID:
    "Runner distribution must remain in the current user's scope.",
  RUNNER_DISTRIBUTION_FILE_OPERATION_FAILED:
    "Runner distribution file operation failed.",
  RUNNER_DISTRIBUTION_ARCHIVE_EXTRACTION_UNAVAILABLE:
    "Runner distribution archive extraction is unavailable.",
  RUNNER_DISTRIBUTION_VERSION_ALREADY_EXISTS:
    "Runner distribution version already exists.",
  RUNNER_DISTRIBUTION_CURRENT_VERSION_INVALID:
    "Runner current version is invalid.",
  RUNNER_DISTRIBUTION_STATE_INVALID: "Runner local state is invalid.",
  RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE:
    "Runner revocation could not be confirmed.",
  RUNNER_DISTRIBUTION_CREDENTIAL_REMOVAL_FAILED:
    "Runner credential removal failed.",
  RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED:
    "Runner LaunchAgent lifecycle failed.",
  RUNNER_DISTRIBUTION_ROLLBACK_FAILED:
    "Runner distribution rollback failed.",
};

/** Errors never contain an artifact path, URL, OS detail, or credential. */
export class RunnerDistributionError extends Error {
  constructor(
    readonly code: RunnerDistributionErrorCode,
    readonly field?: string,
  ) {
    super(SAFE_ERROR_MESSAGES[code]);
    this.name = "RunnerDistributionError";
  }
}

export type RunnerDistributionManifest = Readonly<{
  schemaVersion: typeof RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION;
  version: string;
  artifactName: string;
  artifactSha256: string;
  downloadUrl: string;
  platform: typeof RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM;
  architecture: typeof RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE;
  macosMajor: typeof RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR;
  nodeRuntimeVersion: string;
  runnerHostBundleRelativePath: typeof RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH;
  runnerExecutableRelativePath: typeof RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH;
  nodeRuntimeRelativePath: typeof RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH;
  signingIdentity: typeof RUNNER_DISTRIBUTION_SIGNING_IDENTITY;
  notarizationStatus: "success" | "failed";
}>;

export type RunnerDistributionManifestInput = Readonly<{
  schemaVersion?: unknown;
  version: unknown;
  artifactName: unknown;
  artifactSha256: unknown;
  downloadUrl: unknown;
  platform: unknown;
  architecture: unknown;
  macosMajor: unknown;
  nodeRuntimeVersion: unknown;
  runnerHostBundleRelativePath: unknown;
  runnerExecutableRelativePath: unknown;
  nodeRuntimeRelativePath: unknown;
  signingIdentity: unknown;
  notarizationStatus: unknown;
}>;

export type RunnerDistributionEnvironment = Readonly<{
  platform: string;
  architecture: string;
  macosVersion: string;
}>;

export type RunnerDistributionEnvironmentInput = Readonly<{
  platform: unknown;
  architecture: unknown;
  macosVersion: unknown;
}>;

function fail(
  field?: string,
  code: RunnerDistributionErrorCode = "RUNNER_DISTRIBUTION_INPUT_INVALID",
): never {
  throw new RunnerDistributionError(code, field);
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

function isSafeText(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f\ud800-\udfff]/u.test(value)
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

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^sha256:[0-9a-f]{64}$/u.test(value);
}

function parseDownloadUrl(value: unknown): string {
  if (!isSafeText(value, 2048)) return fail("downloadUrl");

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return fail("downloadUrl");
  }

  if (
    parsed.protocol !== "https:" ||
    parsed.origin !== RUNNER_DISTRIBUTION_DOWNLOAD_ORIGIN ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.hash !== "" ||
    !parsed.pathname.endsWith(".zip") ||
    parsed.pathname.split("/").some((part) => part === "..")
  ) {
    return fail("downloadUrl");
  }

  return value;
}

function parseNodeRuntimeVersion(value: unknown): string {
  if (
    !isSafeText(value, 64) ||
    !/^24\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/u.test(value)
  ) {
    return fail("nodeRuntimeVersion");
  }
  return value;
}

const MANIFEST_FIELDS = [
  "schemaVersion",
  "version",
  "artifactName",
  "artifactSha256",
  "downloadUrl",
  "platform",
  "architecture",
  "macosMajor",
  "nodeRuntimeVersion",
  "runnerHostBundleRelativePath",
  "runnerExecutableRelativePath",
  "nodeRuntimeRelativePath",
  "signingIdentity",
  "notarizationStatus",
] as const;

/** Parse the exact release manifest contract before any filesystem operation. */
export function parseRunnerDistributionManifest(
  value: unknown,
): RunnerDistributionManifest {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, MANIFEST_FIELDS)
  ) {
    return fail();
  }

  const schemaVersion = readOwnValue(value, "schemaVersion");
  if (schemaVersion !== RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION) {
    return fail("schemaVersion");
  }

  const version = readOwnValue(value, "version");
  if (!isSafeVersion(version)) return fail("version");

  const artifactName = readOwnValue(value, "artifactName");
  if (
    !isSafeText(artifactName, 256) ||
    artifactName.includes("\\") ||
    basename(artifactName) !== artifactName ||
    !artifactName.endsWith(".zip")
  ) {
    return fail("artifactName");
  }

  const artifactSha256 = readOwnValue(value, "artifactSha256");
  if (!isSha256(artifactSha256)) return fail("artifactSha256");

  const platform = readOwnValue(value, "platform");
  if (platform !== RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM) {
    return fail("platform");
  }

  const architecture = readOwnValue(value, "architecture");
  if (architecture !== RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE) {
    return fail("architecture");
  }

  const macosMajor = readOwnValue(value, "macosMajor");
  if (macosMajor !== RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR) {
    return fail("macosMajor");
  }

  const runnerHostBundleRelativePath = readOwnValue(
    value,
    "runnerHostBundleRelativePath",
  );
  if (
    runnerHostBundleRelativePath !==
    RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH
  ) {
    return fail("runnerHostBundleRelativePath");
  }

  const runnerExecutableRelativePath = readOwnValue(
    value,
    "runnerExecutableRelativePath",
  );
  if (
    runnerExecutableRelativePath !== RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH
  ) {
    return fail("runnerExecutableRelativePath");
  }

  const nodeRuntimeRelativePath = readOwnValue(
    value,
    "nodeRuntimeRelativePath",
  );
  if (
    nodeRuntimeRelativePath !== RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH
  ) {
    return fail("nodeRuntimeRelativePath");
  }

  const signingIdentity = readOwnValue(value, "signingIdentity");
  if (signingIdentity !== RUNNER_DISTRIBUTION_SIGNING_IDENTITY) {
    return fail("signingIdentity");
  }

  const notarizationStatus = readOwnValue(value, "notarizationStatus");
  if (notarizationStatus !== "success" && notarizationStatus !== "failed") {
    return fail("notarizationStatus");
  }

  return Object.freeze({
    schemaVersion: RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION,
    version,
    artifactName,
    artifactSha256,
    downloadUrl: parseDownloadUrl(readOwnValue(value, "downloadUrl")),
    platform,
    architecture,
    macosMajor,
    nodeRuntimeVersion: parseNodeRuntimeVersion(
      readOwnValue(value, "nodeRuntimeVersion"),
    ),
    runnerHostBundleRelativePath,
    runnerExecutableRelativePath,
    nodeRuntimeRelativePath,
    signingIdentity,
    notarizationStatus,
  });
}

export function createRunnerDistributionManifest(
  value: RunnerDistributionManifestInput,
): RunnerDistributionManifest {
  return parseRunnerDistributionManifest(value);
}

const ENVIRONMENT_FIELDS = [
  "platform",
  "architecture",
  "macosVersion",
] as const;

function parseMacosVersion(value: unknown): string {
  if (
    !isSafeText(value, 64) ||
    !/^\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?$/u.test(value)
  ) {
    return fail("macosVersion");
  }
  return value;
}

/** Parse host metadata supplied by a trusted preflight adapter. */
export function parseRunnerDistributionEnvironment(
  value: unknown,
): RunnerDistributionEnvironment {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, ENVIRONMENT_FIELDS)
  ) {
    return fail();
  }

  const platform = readOwnValue(value, "platform");
  const architecture = readOwnValue(value, "architecture");
  if (!isSafeText(platform, 32)) return fail("platform");
  if (!isSafeText(architecture, 32)) return fail("architecture");

  return Object.freeze({
    platform,
    architecture,
    macosVersion: parseMacosVersion(readOwnValue(value, "macosVersion")),
  });
}

export function createRunnerDistributionEnvironment(
  value: RunnerDistributionEnvironmentInput,
): RunnerDistributionEnvironment {
  return parseRunnerDistributionEnvironment(value);
}

export function macosMajorVersion(value: string): number {
  const major = Number.parseInt(value.split(".")[0] ?? "", 10);
  return Number.isSafeInteger(major) ? major : Number.NaN;
}

export function isSupportedRunnerDistributionEnvironment(
  environment: RunnerDistributionEnvironment,
): boolean {
  return (
    environment.platform === RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM &&
    environment.architecture === RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE &&
    macosMajorVersion(environment.macosVersion) ===
      RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR
  );
}

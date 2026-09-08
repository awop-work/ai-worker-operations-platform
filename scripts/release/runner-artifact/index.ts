import { createHash } from "node:crypto";
import { promises as nodeFileSystem } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";

import { Buffer } from "node:buffer";
import {
  parseRunnerDistributionManifest,
  RUNNER_DISTRIBUTION_DOWNLOAD_ORIGIN,
  RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION,
  RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_SIGNING_IDENTITY,
  RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR,
  RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE,
  RUNNER_DISTRIBUTION_SUPPORTED_NODE_MAJOR,
  RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM,
  type RunnerDistributionManifest,
} from "@/src/local-runner/distribution/manifest.js";

export const RUNNER_ARTIFACT_MANIFEST_SCHEMA_VERSION =
  RUNNER_DISTRIBUTION_MANIFEST_SCHEMA_VERSION;
export const RUNNER_ARTIFACT_RELEASE_RECORD_SCHEMA_VERSION = 1 as const;
export const RUNNER_ARTIFACT_PLATFORM = RUNNER_DISTRIBUTION_SUPPORTED_PLATFORM;
export const RUNNER_ARTIFACT_ARCHITECTURE =
  RUNNER_DISTRIBUTION_SUPPORTED_ARCHITECTURE;
export const RUNNER_ARTIFACT_MACOS_MAJOR = RUNNER_DISTRIBUTION_SUPPORTED_MACOS_MAJOR;
export const RUNNER_ARTIFACT_NODE_MAJOR = RUNNER_DISTRIBUTION_SUPPORTED_NODE_MAJOR;
export const RUNNER_ARTIFACT_DOWNLOAD_ORIGIN = RUNNER_DISTRIBUTION_DOWNLOAD_ORIGIN;
export const RUNNER_ARTIFACT_SIGNING_IDENTITY = RUNNER_DISTRIBUTION_SIGNING_IDENTITY;

export const RUNNER_ARTIFACT_REQUIRED_PATHS = Object.freeze([
  RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
] as const);

export const RUNNER_ARTIFACT_REASON_CODES = Object.freeze([
  "RUNNER_ARTIFACT_INPUT_INVALID",
  "RUNNER_ARTIFACT_ENVIRONMENT_UNSUPPORTED",
  "RUNNER_ARTIFACT_HOST_BUNDLE_MISSING",
  "RUNNER_ARTIFACT_REQUIRED_PATH_MISSING",
  "RUNNER_ARTIFACT_NODE_RUNTIME_INVALID",
  "RUNNER_ARTIFACT_VERSION_MISMATCH",
  "RUNNER_ARTIFACT_MANIFEST_MISMATCH",
  "RUNNER_ARTIFACT_CHECKSUM_MISMATCH",
  "RUNNER_ARTIFACT_SIGNATURE_NOT_VERIFIED",
  "RUNNER_ARTIFACT_NOTARIZATION_NOT_VERIFIED",
  "RUNNER_ARTIFACT_SYNTHETIC_EVIDENCE",
  "RUNNER_ARTIFACT_OUTPUT_EXISTS",
  "RUNNER_ARTIFACT_ARCHIVE_INVALID",
  "RUNNER_ARTIFACT_ASSEMBLY_FAILED",
] as const);

export type RunnerArtifactReasonCode =
  (typeof RUNNER_ARTIFACT_REASON_CODES)[number];

export type RunnerArtifactVerificationStatus =
  | "VERIFIED"
  | "FAILED"
  | "NOT_RUN";

export type RunnerArtifactVerificationSource =
  | "APPROVED_EXTERNAL"
  | "SYNTHETIC";

export type RunnerArtifactReleaseStatus = "READY" | "RELEASE_BLOCKER";

export type RunnerArtifactRunnerStatus = "ENABLED" | "DISABLED";

export type RunnerArtifactManifest = RunnerDistributionManifest;

export type RunnerArtifactAssemblyInput = Readonly<{
  version: unknown;
  artifactName?: unknown;
  downloadUrl?: unknown;
  hostBundlePath: unknown;
  runnerExecutablePath: unknown;
  nodeRuntimePath: unknown;
  nodeRuntimeVersion: unknown;
  platform: unknown;
  architecture: unknown;
  macosVersion: unknown;
  signatureStatus: unknown;
  notarizationStatus: unknown;
  verificationSource: unknown;
  outputDirectory: unknown;
  expectedArtifactSha256?: unknown;
  manifest?: unknown;
}>;

export type RunnerArtifactChecks = Readonly<{
  environment: "VERIFIED" | "FAILED";
  hostBundle: "VERIFIED" | "FAILED" | "NOT_RUN";
  runnerExecutable: "VERIFIED" | "FAILED" | "NOT_RUN";
  nodeRuntime: "VERIFIED" | "FAILED" | "NOT_RUN";
  version: "VERIFIED" | "FAILED" | "NOT_RUN";
  checksum: "VERIFIED" | "FAILED" | "NOT_RUN";
  signature: RunnerArtifactVerificationStatus;
  notarization: RunnerArtifactVerificationStatus;
}>;

export type RunnerArtifactReleaseRecord = Readonly<{
  schemaVersion: typeof RUNNER_ARTIFACT_RELEASE_RECORD_SCHEMA_VERSION;
  producer: "AWOP-05-10-R1";
  releaseStatus: RunnerArtifactReleaseStatus;
  runnerStatus: RunnerArtifactRunnerStatus;
  version: string;
  artifactName: string;
  artifactSha256: string;
  downloadUrl: string;
  environment: Readonly<{
    platform: typeof RUNNER_ARTIFACT_PLATFORM;
    architecture: typeof RUNNER_ARTIFACT_ARCHITECTURE;
    macosMajor: typeof RUNNER_ARTIFACT_MACOS_MAJOR;
  }>;
  nodeRuntimeVersion: string;
  requiredPaths: typeof RUNNER_ARTIFACT_REQUIRED_PATHS;
  signatureStatus: RunnerArtifactVerificationStatus;
  notarizationStatus: RunnerArtifactVerificationStatus;
  evidenceBoundary: "APPROVED_EXTERNAL" | "SYNTHETIC_ONLY";
  signingOperation: "NOT_PERFORMED";
  notarizationSubmission: "NOT_PERFORMED";
  uploadStatus: "NOT_PERFORMED";
}>;

export type RunnerArtifactAssemblyResult = Readonly<{
  assemblyStatus: "ASSEMBLED" | "NOT_ASSEMBLED";
  releaseStatus: RunnerArtifactReleaseStatus;
  runnerStatus: RunnerArtifactRunnerStatus;
  checks: RunnerArtifactChecks;
  reasonCode?: RunnerArtifactReasonCode;
  version?: string;
  artifactName?: string;
  artifactSha256?: string;
  manifest?: RunnerArtifactManifest;
  releaseRecord?: RunnerArtifactReleaseRecord;
  artifactPath?: string;
  checksumPath?: string;
  releaseRecordPath?: string;
  archiveEntries?: readonly string[];
}>;

export class RunnerArtifactError extends Error {
  constructor(
    readonly code: RunnerArtifactReasonCode,
    readonly field?: string,
  ) {
    super(code);
    this.name = "RunnerArtifactError";
  }
}

type NormalizedAssemblyInput = Readonly<{
  version: string;
  artifactName: string;
  downloadUrl: string;
  hostBundlePath: string;
  runnerExecutablePath: string;
  nodeRuntimePath: string;
  nodeRuntimeVersion: string;
  platform: typeof RUNNER_ARTIFACT_PLATFORM;
  architecture: typeof RUNNER_ARTIFACT_ARCHITECTURE;
  macosVersion: string;
  signatureStatus: RunnerArtifactVerificationStatus;
  notarizationStatus: RunnerArtifactVerificationStatus;
  verificationSource: RunnerArtifactVerificationSource;
  outputDirectory: string;
  expectedArtifactSha256: string | undefined;
  manifest: RunnerArtifactManifest | undefined;
}>;

type ZipEntry = Readonly<{
  archivePath: string;
  data: Buffer;
  directory: boolean;
  mode: number;
}>;

const ASSEMBLY_FIELDS = [
  "version",
  "artifactName",
  "downloadUrl",
  "hostBundlePath",
  "runnerExecutablePath",
  "nodeRuntimePath",
  "nodeRuntimeVersion",
  "platform",
  "architecture",
  "macosVersion",
  "signatureStatus",
  "notarizationStatus",
  "verificationSource",
  "outputDirectory",
  "expectedArtifactSha256",
  "manifest",
] as const;

const REQUIRED_ASSEMBLY_FIELDS = [
  "version",
  "hostBundlePath",
  "runnerExecutablePath",
  "nodeRuntimePath",
  "nodeRuntimeVersion",
  "platform",
  "architecture",
  "macosVersion",
  "signatureStatus",
  "notarizationStatus",
  "verificationSource",
  "outputDirectory",
] as const;

const CRC32_TABLE = makeCrc32Table();

function compareStrings(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function makeCrc32Table(): Uint32Array {
  const table = new Uint32Array(256);
  for (let index = 0; index < table.length; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
}

function crc32(data: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of data) {
    value = CRC32_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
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

function hasOnlyKnownDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  try {
    return Reflect.ownKeys(value).every((key) => {
      if (typeof key !== "string" || !fields.includes(key)) return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor !== undefined && "value" in descriptor;
    });
  } catch {
    return false;
  }
}

function hasOwnDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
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

function fail(
  code: RunnerArtifactReasonCode,
  field?: string,
): never {
  throw new RunnerArtifactError(code, field);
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

function parseVersion(value: unknown): string {
  if (
    !isSafeText(value, 64) ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(value) ||
    value === "." ||
    value === ".." ||
    value.endsWith(".")
  ) {
    return fail("RUNNER_ARTIFACT_VERSION_MISMATCH", "version");
  }
  return value;
}

function parseNodeVersion(value: unknown): string {
  if (
    !isSafeText(value, 64) ||
    !/^24\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/u.test(value)
  ) {
    return fail("RUNNER_ARTIFACT_NODE_RUNTIME_INVALID", "nodeRuntimeVersion");
  }
  return value;
}

function parseMacosVersion(value: unknown): string {
  if (
    !isSafeText(value, 64) ||
    !/^26\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?$/u.test(value)
  ) {
    return fail("RUNNER_ARTIFACT_ENVIRONMENT_UNSUPPORTED", "macosVersion");
  }
  return value;
}

function parseSha256(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^sha256:[0-9a-f]{64}$/u.test(value)) {
    return fail("RUNNER_ARTIFACT_CHECKSUM_MISMATCH", field);
  }
  return value;
}

function safeAbsolutePath(value: unknown, field: string): string {
  if (
    !isSafeText(value, 4096) ||
    !isAbsolute(value) ||
    value.includes("\\") ||
    value.split("/").some((part) => part === "..")
  ) {
    return fail("RUNNER_ARTIFACT_INPUT_INVALID", field);
  }
  const normalized = resolve(value);
  if (normalized === "/") return fail("RUNNER_ARTIFACT_INPUT_INVALID", field);
  return normalized;
}

function archivePath(value: string): string {
  if (
    value.length === 0 ||
    value.includes("\\") ||
    value.startsWith("/") ||
    value.split("/").some((part) => part === "" || part === "." || part === "..") ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID", "archivePath");
  }
  return value;
}

function parseVerificationStatus(
  value: unknown,
  field: string,
): RunnerArtifactVerificationStatus {
  if (value === "VERIFIED" || value === "FAILED" || value === "NOT_RUN") {
    return value;
  }
  return fail("RUNNER_ARTIFACT_INPUT_INVALID", field);
}

function parseVerificationSource(value: unknown): RunnerArtifactVerificationSource {
  if (value === "APPROVED_EXTERNAL" || value === "SYNTHETIC") return value;
  return fail("RUNNER_ARTIFACT_INPUT_INVALID", "verificationSource");
}

function expectedArtifactName(version: string): string {
  return `awop-runner-${version}-macos-arm64.zip`;
}

function expectedDownloadUrl(artifactName: string): string {
  return `${RUNNER_ARTIFACT_DOWNLOAD_ORIGIN}/runner/${artifactName}`;
}

function parseManifest(value: unknown): RunnerArtifactManifest {
  let manifest: RunnerArtifactManifest;
  try {
    manifest = parseRunnerDistributionManifest(value);
  } catch {
    return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH");
  }
  if (
    manifest.artifactName !== expectedArtifactName(manifest.version) ||
    manifest.downloadUrl !== expectedDownloadUrl(manifest.artifactName)
  ) {
    return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH");
  }
  return manifest;
}

function parseAssemblyInput(value: unknown): NormalizedAssemblyInput {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKnownDataProperties(value, ASSEMBLY_FIELDS) ||
    REQUIRED_ASSEMBLY_FIELDS.some((field) => !hasOwnDataProperty(value, field))
  ) {
    return fail("RUNNER_ARTIFACT_INPUT_INVALID");
  }

  const version = parseVersion(readOwnValue(value, "version"));
  const artifactName = hasOwnDataProperty(value, "artifactName")
    ? readOwnValue(value, "artifactName")
    : undefined;
  const normalizedArtifactName =
    artifactName === undefined
      ? expectedArtifactName(version)
      : isSafeText(artifactName, 256)
        ? artifactName
        : fail("RUNNER_ARTIFACT_VERSION_MISMATCH", "artifactName");
  const expectedName = expectedArtifactName(version);
  if (normalizedArtifactName !== expectedName) {
    return fail("RUNNER_ARTIFACT_VERSION_MISMATCH", "artifactName");
  }

  const downloadUrl = hasOwnDataProperty(value, "downloadUrl")
    ? readOwnValue(value, "downloadUrl")
    : undefined;
  const normalizedDownloadUrl =
    downloadUrl === undefined
      ? expectedDownloadUrl(normalizedArtifactName)
      : isSafeText(downloadUrl, 2048)
        ? downloadUrl
        : fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH", "downloadUrl");
  if (normalizedDownloadUrl !== expectedDownloadUrl(normalizedArtifactName)) {
    return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH", "downloadUrl");
  }

  const platform = readOwnValue(value, "platform");
  const architecture = readOwnValue(value, "architecture");
  if (platform !== RUNNER_ARTIFACT_PLATFORM || architecture !== RUNNER_ARTIFACT_ARCHITECTURE) {
    return fail("RUNNER_ARTIFACT_ENVIRONMENT_UNSUPPORTED");
  }

  const macosVersion = parseMacosVersion(readOwnValue(value, "macosVersion"));
  const nodeRuntimeVersion = parseNodeVersion(
    readOwnValue(value, "nodeRuntimeVersion"),
  );
  const signatureStatus = parseVerificationStatus(
    readOwnValue(value, "signatureStatus"),
    "signatureStatus",
  );
  const notarizationStatus = parseVerificationStatus(
    readOwnValue(value, "notarizationStatus"),
    "notarizationStatus",
  );
  const verificationSource = parseVerificationSource(
    readOwnValue(value, "verificationSource"),
  );
  const hostBundlePath = safeAbsolutePath(
    readOwnValue(value, "hostBundlePath"),
    "hostBundlePath",
  );
  const runnerExecutablePath = safeAbsolutePath(
    readOwnValue(value, "runnerExecutablePath"),
    "runnerExecutablePath",
  );
  const nodeRuntimePath = safeAbsolutePath(
    readOwnValue(value, "nodeRuntimePath"),
    "nodeRuntimePath",
  );
  const outputDirectory = safeAbsolutePath(
    readOwnValue(value, "outputDirectory"),
    "outputDirectory",
  );
  const expectedArtifactSha256 = hasOwnDataProperty(value, "expectedArtifactSha256")
    ? parseSha256(readOwnValue(value, "expectedArtifactSha256"), "expectedArtifactSha256")
    : undefined;
  const manifest = hasOwnDataProperty(value, "manifest")
    ? parseManifest(readOwnValue(value, "manifest"))
    : undefined;

  if (
    hostBundlePath === runnerExecutablePath ||
    hostBundlePath === nodeRuntimePath ||
    runnerExecutablePath === nodeRuntimePath ||
    pathIsWithin(hostBundlePath, outputDirectory) ||
    pathIsWithin(runnerExecutablePath, outputDirectory) ||
    pathIsWithin(nodeRuntimePath, outputDirectory)
  ) {
    return fail("RUNNER_ARTIFACT_INPUT_INVALID");
  }

  let normalizedExpectedSha = expectedArtifactSha256;
  if (manifest !== undefined) {
    if (
      manifest.version !== version ||
      manifest.artifactName !== normalizedArtifactName ||
      manifest.downloadUrl !== normalizedDownloadUrl ||
      manifest.platform !== platform ||
      manifest.architecture !== architecture ||
      manifest.nodeRuntimeVersion !== nodeRuntimeVersion ||
      (manifest.notarizationStatus === "success") !==
        (notarizationStatus === "VERIFIED" &&
          verificationSource === "APPROVED_EXTERNAL")
    ) {
      return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH");
    }
    if (
      normalizedExpectedSha !== undefined &&
      normalizedExpectedSha !== manifest.artifactSha256
    ) {
      return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH", "artifactSha256");
    }
    normalizedExpectedSha = manifest.artifactSha256;
  }

  return Object.freeze({
    version,
    artifactName: normalizedArtifactName,
    downloadUrl: normalizedDownloadUrl,
    hostBundlePath,
    runnerExecutablePath,
    nodeRuntimePath,
    nodeRuntimeVersion,
    platform: RUNNER_ARTIFACT_PLATFORM,
    architecture: RUNNER_ARTIFACT_ARCHITECTURE,
    macosVersion,
    signatureStatus,
    notarizationStatus,
    verificationSource,
    outputDirectory,
    expectedArtifactSha256: normalizedExpectedSha,
    manifest,
  });
}

function pathIsWithin(parent: string, candidate: string): boolean {
  const value = relative(resolve(parent), resolve(candidate));
  return value === "" || (!value.startsWith("..") && !isAbsolute(value));
}

function makeChecks(
  overrides: Partial<RunnerArtifactChecks> = {},
): RunnerArtifactChecks {
  return Object.freeze({
    environment: "FAILED" as const,
    hostBundle: "NOT_RUN" as const,
    runnerExecutable: "NOT_RUN" as const,
    nodeRuntime: "NOT_RUN" as const,
    version: "NOT_RUN" as const,
    checksum: "NOT_RUN" as const,
    signature: "NOT_RUN" as const,
    notarization: "NOT_RUN" as const,
    ...overrides,
  });
}

function blocked(
  reasonCode: RunnerArtifactReasonCode,
  checks: RunnerArtifactChecks,
  details: Readonly<{
    version?: string;
    artifactName?: string;
  }> = {},
): RunnerArtifactAssemblyResult {
  return Object.freeze({
    assemblyStatus: "NOT_ASSEMBLED" as const,
    releaseStatus: "RELEASE_BLOCKER" as const,
    runnerStatus: "DISABLED" as const,
    checks,
    reasonCode,
    ...details,
  });
}

function isMissingFileSystemEntry(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "ENOENT"
  );
}

async function lstat(path: string): Promise<Awaited<ReturnType<typeof nodeFileSystem.lstat>>> {
  try {
    return await nodeFileSystem.lstat(path);
  } catch (error: unknown) {
    if (isMissingFileSystemEntry(error)) {
      return fail("RUNNER_ARTIFACT_REQUIRED_PATH_MISSING");
    }
    throw error;
  }
}

function safeMode(mode: number, directory: boolean): number {
  const permissions = mode & 0o777;
  return directory ? 0o40000 | permissions : 0o100000 | permissions;
}

function numericMode(mode: number | bigint): number {
  return typeof mode === "bigint" ? Number(mode) : mode;
}

async function collectPath(
  sourcePath: string,
  destinationPath: string,
  entries: ZipEntry[],
): Promise<void> {
  const stats = await lstat(sourcePath);
  if (stats.isSymbolicLink()) {
    return fail("RUNNER_ARTIFACT_REQUIRED_PATH_MISSING");
  }

  if (stats.isDirectory()) {
    const destination = archivePath(destinationPath.replace(/\/$/u, "")) + "/";
    entries.push(
      Object.freeze({
        archivePath: destination,
        data: Buffer.alloc(0),
        directory: true,
        mode: safeMode(numericMode(stats.mode), true),
      }),
    );
    const children = (await nodeFileSystem.readdir(sourcePath, {
      withFileTypes: true,
    })).sort((left, right) => compareStrings(left.name, right.name));
    for (const child of children) {
      const childSource = join(sourcePath, child.name);
      const childDestination = `${destination}${child.name}`;
      await collectPath(childSource, childDestination, entries);
    }
    return;
  }

  if (!stats.isFile()) {
    return fail("RUNNER_ARTIFACT_REQUIRED_PATH_MISSING");
  }
  entries.push(
    Object.freeze({
      archivePath: archivePath(destinationPath),
      data: await nodeFileSystem.readFile(sourcePath),
      directory: false,
      mode: safeMode(numericMode(stats.mode), false),
    }),
  );
}

function ensureNoDuplicateEntries(entries: readonly ZipEntry[]): void {
  const names = new Set<string>();
  for (const entry of entries) {
    if (names.has(entry.archivePath)) return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
    names.add(entry.archivePath);
  }
}

function writeUInt16(value: number): Buffer {
  const result = Buffer.alloc(2);
  result.writeUInt16LE(value, 0);
  return result;
}

function writeUInt32(value: number): Buffer {
  const result = Buffer.alloc(4);
  result.writeUInt32LE(value >>> 0, 0);
  return result;
}

function createZipArchive(sourceEntries: readonly ZipEntry[]): Buffer {
  const entries = [...sourceEntries].sort((left, right) =>
    compareStrings(left.archivePath, right.archivePath),
  );
  ensureNoDuplicateEntries(entries);
  if (entries.length > 0xffff) return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.archivePath, "utf8");
    const checksum = crc32(entry.data);
    if (name.length > 0xffff || entry.data.length > 0xffffffff) {
      return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
    }

    const localHeader = Buffer.concat([
      writeUInt32(0x04034b50),
      writeUInt16(20),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt32(checksum),
      writeUInt32(entry.data.length),
      writeUInt32(entry.data.length),
      writeUInt16(name.length),
      writeUInt16(0),
      name,
      entry.data,
    ]);
    localParts.push(localHeader);

    const centralHeader = Buffer.concat([
      writeUInt32(0x02014b50),
      writeUInt16(0x0314),
      writeUInt16(20),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt32(checksum),
      writeUInt32(entry.data.length),
      writeUInt32(entry.data.length),
      writeUInt16(name.length),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt32(
        ((entry.mode << 16) >>> 0) | (entry.directory ? 0x10 : 0),
      ),
      writeUInt32(localOffset),
      name,
    ]);
    centralParts.push(centralHeader);
    localOffset += localHeader.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  if (localOffset > 0xffffffff || centralDirectory.length > 0xffffffff) {
    return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
  }
  const endOfCentralDirectory = Buffer.concat([
    writeUInt32(0x06054b50),
    writeUInt16(0),
    writeUInt16(0),
    writeUInt16(entries.length),
    writeUInt16(entries.length),
    writeUInt32(centralDirectory.length),
    writeUInt32(localOffset),
    writeUInt16(0),
  ]);
  return Buffer.concat([...localParts, centralDirectory, endOfCentralDirectory]);
}

function parseCentralDirectoryEntries(archive: Uint8Array): readonly string[] {
  const data = Buffer.from(archive);
  if (data.length < 22) return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
  const minimumEndOffset = Math.max(0, data.length - 0xffff - 22);
  let endOffset = -1;
  for (let offset = data.length - 22; offset >= minimumEndOffset; offset -= 1) {
    if (data.readUInt32LE(offset) === 0x06054b50) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0) return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");

  const count = data.readUInt16LE(endOffset + 10);
  const centralSize = data.readUInt32LE(endOffset + 12);
  const centralOffset = data.readUInt32LE(endOffset + 16);
  if (centralOffset + centralSize > endOffset) {
    return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
  }

  const names: string[] = [];
  let cursor = centralOffset;
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > endOffset || data.readUInt32LE(cursor) !== 0x02014b50) {
      return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
    }
    const nameLength = data.readUInt16LE(cursor + 28);
    const extraLength = data.readUInt16LE(cursor + 30);
    const commentLength = data.readUInt16LE(cursor + 32);
    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd + extraLength + commentLength > endOffset) {
      return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
    }
    names.push(data.subarray(nameStart, nameEnd).toString("utf8"));
    cursor = nameEnd + extraLength + commentLength;
  }
  if (cursor !== centralOffset + centralSize) {
    return fail("RUNNER_ARTIFACT_ARCHIVE_INVALID");
  }
  return Object.freeze(names);
}

export function listRunnerArtifactArchiveEntries(
  archive: Uint8Array,
): readonly string[] {
  return parseCentralDirectoryEntries(archive);
}

export async function readRunnerArtifactArchiveEntries(
  archivePath: string,
): Promise<readonly string[]> {
  return listRunnerArtifactArchiveEntries(await nodeFileSystem.readFile(archivePath));
}

function makeManifest(
  input: NormalizedAssemblyInput,
  artifactSha256: string,
): RunnerArtifactManifest {
  return Object.freeze({
    schemaVersion: RUNNER_ARTIFACT_MANIFEST_SCHEMA_VERSION,
    version: input.version,
    artifactName: input.artifactName,
    artifactSha256,
    downloadUrl: input.downloadUrl,
    platform: RUNNER_ARTIFACT_PLATFORM,
    architecture: RUNNER_ARTIFACT_ARCHITECTURE,
    macosMajor: RUNNER_ARTIFACT_MACOS_MAJOR,
    nodeRuntimeVersion: input.nodeRuntimeVersion,
    runnerHostBundleRelativePath: RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
    runnerExecutableRelativePath: RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
    nodeRuntimeRelativePath: RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
    signingIdentity: RUNNER_ARTIFACT_SIGNING_IDENTITY,
    notarizationStatus:
      input.notarizationStatus === "VERIFIED" &&
      input.verificationSource === "APPROVED_EXTERNAL"
        ? ("success" as const)
        : ("failed" as const),
  });
}

function releaseStatusFor(input: NormalizedAssemblyInput): RunnerArtifactReleaseStatus {
  return input.signatureStatus === "VERIFIED" &&
    input.notarizationStatus === "VERIFIED" &&
    input.verificationSource === "APPROVED_EXTERNAL"
    ? "READY"
    : "RELEASE_BLOCKER";
}

function runnerStatusFor(
  releaseStatus: RunnerArtifactReleaseStatus,
): RunnerArtifactRunnerStatus {
  return releaseStatus === "READY" ? "ENABLED" : "DISABLED";
}

function evidenceBoundaryFor(
  source: RunnerArtifactVerificationSource,
): "APPROVED_EXTERNAL" | "SYNTHETIC_ONLY" {
  return source === "APPROVED_EXTERNAL" ? "APPROVED_EXTERNAL" : "SYNTHETIC_ONLY";
}

function makeReleaseRecord(
  input: NormalizedAssemblyInput,
  manifest: RunnerArtifactManifest,
): RunnerArtifactReleaseRecord {
  const releaseStatus = releaseStatusFor(input);
  return Object.freeze({
    schemaVersion: RUNNER_ARTIFACT_RELEASE_RECORD_SCHEMA_VERSION,
    producer: "AWOP-05-10-R1",
    releaseStatus,
    runnerStatus: runnerStatusFor(releaseStatus),
    version: manifest.version,
    artifactName: manifest.artifactName,
    artifactSha256: manifest.artifactSha256,
    downloadUrl: manifest.downloadUrl,
    environment: Object.freeze({
      platform: manifest.platform,
      architecture: manifest.architecture,
      macosMajor: manifest.macosMajor,
    }),
    nodeRuntimeVersion: manifest.nodeRuntimeVersion,
    requiredPaths: RUNNER_ARTIFACT_REQUIRED_PATHS,
    signatureStatus: input.signatureStatus,
    notarizationStatus: input.notarizationStatus,
    evidenceBoundary: evidenceBoundaryFor(input.verificationSource),
    signingOperation: "NOT_PERFORMED",
    notarizationSubmission: "NOT_PERFORMED",
    uploadStatus: "NOT_PERFORMED",
  });
}

function safeJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

async function ensureOutputsDoNotExist(paths: readonly string[]): Promise<void> {
  for (const path of paths) {
    try {
      await nodeFileSystem.lstat(path);
      return fail("RUNNER_ARTIFACT_OUTPUT_EXISTS");
    } catch (error: unknown) {
      if (!isMissingFileSystemEntry(error)) throw error;
    }
  }
}

async function removeCreatedOutputs(paths: readonly string[]): Promise<void> {
  for (const path of paths) {
    try {
      await nodeFileSystem.unlink(path);
    } catch {
      // Best-effort cleanup is limited to files this invocation created.
    }
  }
}

function failureReasonForVerification(
  input: NormalizedAssemblyInput,
): RunnerArtifactReasonCode | undefined {
  if (input.signatureStatus !== "VERIFIED") {
    return "RUNNER_ARTIFACT_SIGNATURE_NOT_VERIFIED";
  }
  if (input.notarizationStatus !== "VERIFIED") {
    return "RUNNER_ARTIFACT_NOTARIZATION_NOT_VERIFIED";
  }
  if (input.verificationSource === "SYNTHETIC") {
    return "RUNNER_ARTIFACT_SYNTHETIC_EVIDENCE";
  }
  return undefined;
}

async function validateSourceLayout(
  input: NormalizedAssemblyInput,
): Promise<RunnerArtifactChecks> {
  const checks = makeChecks({
    environment: "VERIFIED",
    version: "VERIFIED",
    signature: input.signatureStatus,
    notarization: input.notarizationStatus,
  });
  const hostStats = await lstat(input.hostBundlePath);
  if (!hostStats.isDirectory() || basename(input.hostBundlePath) !== "RunnerHost.app") {
    return fail("RUNNER_ARTIFACT_HOST_BUNDLE_MISSING", "hostBundlePath");
  }
  const runnerStats = await lstat(input.runnerExecutablePath);
  if (!runnerStats.isFile() || runnerStats.isSymbolicLink()) {
    return fail("RUNNER_ARTIFACT_REQUIRED_PATH_MISSING", "runnerExecutablePath");
  }
  const nodeStats = await lstat(input.nodeRuntimePath);
  if (!nodeStats.isFile() || nodeStats.isSymbolicLink()) {
    return fail("RUNNER_ARTIFACT_NODE_RUNTIME_INVALID", "nodeRuntimePath");
  }
  return Object.freeze({
    ...checks,
    hostBundle: "VERIFIED" as const,
    runnerExecutable: "VERIFIED" as const,
    nodeRuntime: "VERIFIED" as const,
  });
}

function addDirectoryEntry(entries: ZipEntry[], path: string): void {
  entries.push(
    Object.freeze({
      archivePath: `${archivePath(path)}/`,
      data: Buffer.alloc(0),
      directory: true,
      mode: 0o40755,
    }),
  );
}

function requiredEntriesPresent(entries: readonly ZipEntry[]): boolean {
  const names = new Set(entries.map((entry) => entry.archivePath.replace(/\/$/u, "")));
  return RUNNER_ARTIFACT_REQUIRED_PATHS.every((path) => names.has(path));
}

function archiveDigest(archive: Uint8Array): string {
  return `sha256:${createHash("sha256").update(archive).digest("hex")}`;
}

function outputPaths(input: NormalizedAssemblyInput): Readonly<{
  artifactPath: string;
  checksumPath: string;
  releaseRecordPath: string;
}> {
  const artifactPath = join(input.outputDirectory, input.artifactName);
  return Object.freeze({
    artifactPath,
    checksumPath: `${artifactPath}.sha256`,
    releaseRecordPath: join(
      input.outputDirectory,
      `awop-runner-${input.version}-macos-arm64.release-record.json`,
    ),
  });
}

export function createRunnerArtifactManifest(
  value: unknown,
): RunnerArtifactManifest {
  return parseManifest(value);
}

export function validateRunnerArtifactInput(
  value: unknown,
): Readonly<{
  valid: boolean;
  reasonCode?: RunnerArtifactReasonCode;
  version?: string;
  artifactName?: string;
}> {
  try {
    const input = parseAssemblyInput(value);
    return Object.freeze({
      valid: true,
      version: input.version,
      artifactName: input.artifactName,
    });
  } catch (error: unknown) {
    const reasonCode =
      error instanceof RunnerArtifactError
        ? error.code
        : "RUNNER_ARTIFACT_INPUT_INVALID";
    return Object.freeze({ valid: false, reasonCode });
  }
}

export async function assembleRunnerArtifact(
  value: unknown,
): Promise<RunnerArtifactAssemblyResult> {
  let input: NormalizedAssemblyInput;
  try {
    input = parseAssemblyInput(value);
  } catch (error: unknown) {
    const reasonCode =
      error instanceof RunnerArtifactError
        ? error.code
        : "RUNNER_ARTIFACT_INPUT_INVALID";
    return blocked(reasonCode, makeChecks());
  }

  let checks: RunnerArtifactChecks;
  try {
    checks = await validateSourceLayout(input);
  } catch (error: unknown) {
    const reasonCode =
      error instanceof RunnerArtifactError
        ? error.code
        : "RUNNER_ARTIFACT_ASSEMBLY_FAILED";
    return blocked(reasonCode, makeChecks({
      environment: "VERIFIED",
      version: "VERIFIED",
      signature: input.signatureStatus,
      notarization: input.notarizationStatus,
    }), {
      version: input.version,
      artifactName: input.artifactName,
    });
  }

  try {
    const entries: ZipEntry[] = [];
    addDirectoryEntry(entries, "bin");
    addDirectoryEntry(entries, "runtime");
    addDirectoryEntry(entries, "runtime/bin");
    await collectPath(input.hostBundlePath, "RunnerHost.app", entries);
    await collectPath(input.runnerExecutablePath, "bin/awop-runner", entries);
    await collectPath(input.nodeRuntimePath, "runtime/bin/node", entries);
    if (!requiredEntriesPresent(entries)) {
      return blocked(
        "RUNNER_ARTIFACT_REQUIRED_PATH_MISSING",
        Object.freeze({ ...checks, checksum: "NOT_RUN" as const }),
        { version: input.version, artifactName: input.artifactName },
      );
    }

    const archive = createZipArchive(entries);
    const artifactSha256 = archiveDigest(archive);
    if (
      input.expectedArtifactSha256 !== undefined &&
      input.expectedArtifactSha256 !== artifactSha256
    ) {
      return blocked(
        "RUNNER_ARTIFACT_CHECKSUM_MISMATCH",
        Object.freeze({ ...checks, checksum: "FAILED" as const }),
        { version: input.version, artifactName: input.artifactName },
      );
    }

    const manifest = makeManifest(input, artifactSha256);
    const releaseRecord = makeReleaseRecord(input, manifest);
    const paths = outputPaths(input);
    await nodeFileSystem.mkdir(input.outputDirectory, { recursive: true });
    await ensureOutputsDoNotExist([
      paths.artifactPath,
      paths.checksumPath,
      paths.releaseRecordPath,
    ]);

    const written: string[] = [];
    try {
      await nodeFileSystem.writeFile(paths.artifactPath, archive, {
        flag: "wx",
        mode: 0o644,
      });
      written.push(paths.artifactPath);
      await nodeFileSystem.writeFile(
        paths.checksumPath,
        `${artifactSha256}  ${input.artifactName}\n`,
        { flag: "wx", mode: 0o644 },
      );
      written.push(paths.checksumPath);
      await nodeFileSystem.writeFile(paths.releaseRecordPath, safeJson(releaseRecord), {
        flag: "wx",
        mode: 0o644,
      });
      written.push(paths.releaseRecordPath);
    } catch (error: unknown) {
      await removeCreatedOutputs(written);
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "EEXIST"
      ) {
        return blocked(
          "RUNNER_ARTIFACT_OUTPUT_EXISTS",
          Object.freeze({ ...checks, checksum: "VERIFIED" as const }),
          { version: input.version, artifactName: input.artifactName },
        );
      }
      throw error;
    }

    const verificationReason = failureReasonForVerification(input);
    return Object.freeze({
      assemblyStatus: "ASSEMBLED" as const,
      releaseStatus: releaseRecord.releaseStatus,
      runnerStatus: releaseRecord.runnerStatus,
      checks: Object.freeze({ ...checks, checksum: "VERIFIED" as const }),
      ...(verificationReason === undefined ? {} : { reasonCode: verificationReason }),
      version: input.version,
      artifactName: input.artifactName,
      artifactSha256,
      manifest,
      releaseRecord,
      artifactPath: paths.artifactPath,
      checksumPath: paths.checksumPath,
      releaseRecordPath: paths.releaseRecordPath,
      archiveEntries: Object.freeze(
        [...entries]
          .sort((left, right) => compareStrings(left.archivePath, right.archivePath))
          .map((entry) => entry.archivePath),
      ),
    });
  } catch (error: unknown) {
    const reasonCode =
      error instanceof RunnerArtifactError
        ? error.code
        : "RUNNER_ARTIFACT_ASSEMBLY_FAILED";
    return blocked(
      reasonCode,
      Object.freeze({ ...checks, checksum: "NOT_RUN" as const }),
      { version: input.version, artifactName: input.artifactName },
    );
  }
}

export async function readRunnerArtifactReleaseRecord(
  releaseRecordPath: string,
): Promise<RunnerArtifactReleaseRecord> {
  const value: unknown = JSON.parse(
    await nodeFileSystem.readFile(releaseRecordPath, { encoding: "utf8" }),
  );
  if (
    !isPlainRecord(value) ||
    value.schemaVersion !== RUNNER_ARTIFACT_RELEASE_RECORD_SCHEMA_VERSION ||
    value.producer !== "AWOP-05-10-R1"
  ) {
    return fail("RUNNER_ARTIFACT_MANIFEST_MISMATCH", "releaseRecord");
  }
  return value as RunnerArtifactReleaseRecord;
}

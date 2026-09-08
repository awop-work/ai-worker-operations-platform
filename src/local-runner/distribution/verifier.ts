import { createHash } from "node:crypto";
import { isAbsolute, resolve, sep } from "node:path";
import { promises as nodeFileSystem } from "node:fs";

import {
  isSupportedRunnerDistributionEnvironment,
  parseRunnerDistributionEnvironment,
  parseRunnerDistributionManifest,
  RunnerDistributionError,
  type RunnerDistributionEnvironment,
  type RunnerDistributionErrorCode,
  type RunnerDistributionManifest,
} from "./manifest.js";

export type RunnerDistributionVerificationInput = Readonly<{
  artifactPath: unknown;
  manifest: unknown;
  environment: unknown;
}>;

export type RunnerDistributionVerificationChecks = Readonly<{
  environment: "VERIFIED" | "FAILED";
  checksum: "VERIFIED" | "FAILED" | "NOT_RUN";
  signature: "VERIFIED" | "FAILED" | "NOT_RUN";
  notarization: "VERIFIED" | "FAILED" | "NOT_RUN";
}>;

export type RunnerDistributionVerificationResult = Readonly<{
  status: "VERIFIED" | "DISABLED";
  releaseStatus: "READY" | "RELEASE_BLOCKER";
  version?: string;
  checks: RunnerDistributionVerificationChecks;
  reasonCode?: RunnerDistributionErrorCode;
}>;

const VERIFICATION_INPUT_FIELDS = [
  "artifactPath",
  "manifest",
  "environment",
] as const;

export type RunnerDistributionChecksumRequest = Readonly<{
  artifactPath: string;
  expectedSha256: string;
}>;

export type RunnerDistributionSignatureRequest = Readonly<{
  artifactPath: string;
  signingIdentity: string;
}>;

export type RunnerDistributionNotarizationRequest = Readonly<{
  artifactPath: string;
}>;

export interface RunnerDistributionArtifactVerifier {
  verifyChecksum(
    request: RunnerDistributionChecksumRequest,
  ): Promise<boolean>;
  verifySignature(
    request: RunnerDistributionSignatureRequest,
  ): Promise<boolean>;
  verifyNotarization(
    request: RunnerDistributionNotarizationRequest,
  ): Promise<boolean>;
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
  const components = value.split(sep);
  if (components.some((component) => component === "..")) return undefined;
  return resolve(value);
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

function parseVerificationInput(value: unknown): Readonly<{
  artifactPath: unknown;
  manifest: unknown;
  environment: unknown;
}> | undefined {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, VERIFICATION_INPUT_FIELDS)) {
    return undefined;
  }
  return Object.freeze({
    artifactPath: readOwnValue(value, "artifactPath"),
    manifest: readOwnValue(value, "manifest"),
    environment: readOwnValue(value, "environment"),
  });
}

function isVerifier(value: unknown): value is RunnerDistributionArtifactVerifier {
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

function disabled(
  checks: RunnerDistributionVerificationChecks,
  reasonCode: RunnerDistributionErrorCode,
  version?: string,
): RunnerDistributionVerificationResult {
  return Object.freeze({
    status: "DISABLED" as const,
    releaseStatus: "RELEASE_BLOCKER" as const,
    ...(version === undefined ? {} : { version }),
    checks: Object.freeze(checks),
    reasonCode,
  });
}

function verified(
  manifest: RunnerDistributionManifest,
  environment: RunnerDistributionEnvironment,
): RunnerDistributionVerificationResult {
  return Object.freeze({
    status: "VERIFIED" as const,
    releaseStatus: "READY" as const,
    version: manifest.version,
    checks: Object.freeze({
      environment:
        isSupportedRunnerDistributionEnvironment(environment)
          ? ("VERIFIED" as const)
          : ("FAILED" as const),
      checksum: "VERIFIED" as const,
      signature: "VERIFIED" as const,
      notarization: "VERIFIED" as const,
    }),
  });
}

/**
 * Verify a package through an injected adapter. The default adapter below
 * only computes the local checksum; signature and notarization remain false
 * until an approved, platform-specific verifier is supplied.
 */
export async function verifyRunnerDistribution(
  value: RunnerDistributionVerificationInput,
  verifier: unknown,
): Promise<RunnerDistributionVerificationResult> {
  const input = parseVerificationInput(value);
  if (input === undefined) {
    return disabled(
      {
        environment: "FAILED",
        checksum: "NOT_RUN",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_INPUT_INVALID",
    );
  }

  const artifactPath = safeArtifactPath(input.artifactPath);
  if (artifactPath === undefined) {
    return disabled(
      {
        environment: "FAILED",
        checksum: "NOT_RUN",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_INPUT_INVALID",
    );
  }

  let manifest: RunnerDistributionManifest;
  let environment: RunnerDistributionEnvironment;
  try {
    manifest = parseRunnerDistributionManifest(input.manifest);
    environment = parseRunnerDistributionEnvironment(input.environment);
  } catch (error: unknown) {
    const reasonCode =
      error instanceof RunnerDistributionError
        ? error.code
        : "RUNNER_DISTRIBUTION_INPUT_INVALID";
    return disabled(
      {
        environment: "FAILED",
        checksum: "NOT_RUN",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      reasonCode,
    );
  }

  if (!isSupportedRunnerDistributionEnvironment(environment)) {
    return disabled(
      {
        environment: "FAILED",
        checksum: "NOT_RUN",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_ENVIRONMENT_UNSUPPORTED",
      manifest.version,
    );
  }

  if (!isVerifier(verifier)) {
    return disabled(
      {
        environment: "VERIFIED",
        checksum: "NOT_RUN",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_INPUT_INVALID",
      manifest.version,
    );
  }

  let checksumVerified = false;
  try {
    checksumVerified =
      (await verifier.verifyChecksum({
        artifactPath,
        expectedSha256: manifest.artifactSha256,
      })) === true;
  } catch {
    checksumVerified = false;
  }
  if (!checksumVerified) {
    return disabled(
      {
        environment: "VERIFIED",
        checksum: "FAILED",
        signature: "NOT_RUN",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_CHECKSUM_MISMATCH",
      manifest.version,
    );
  }

  let signatureVerified = false;
  try {
    signatureVerified =
      (await verifier.verifySignature({
        artifactPath,
        signingIdentity: manifest.signingIdentity,
      })) === true;
  } catch {
    signatureVerified = false;
  }
  if (!signatureVerified) {
    return disabled(
      {
        environment: "VERIFIED",
        checksum: "VERIFIED",
        signature: "FAILED",
        notarization: "NOT_RUN",
      },
      "RUNNER_DISTRIBUTION_SIGNATURE_INVALID",
      manifest.version,
    );
  }

  let notarizationVerified = false;
  try {
    notarizationVerified =
      manifest.notarizationStatus === "success" &&
      (await verifier.verifyNotarization({ artifactPath })) === true;
  } catch {
    notarizationVerified = false;
  }
  if (!notarizationVerified) {
    return disabled(
      {
        environment: "VERIFIED",
        checksum: "VERIFIED",
        signature: "VERIFIED",
        notarization: "FAILED",
      },
      "RUNNER_DISTRIBUTION_NOTARIZATION_FAILED",
      manifest.version,
    );
  }

  return verified(manifest, environment);
}

/** A local checksum implementation; it never claims signature/notarization. */
export class LocalRunnerDistributionVerifier
  implements RunnerDistributionArtifactVerifier
{
  async verifyChecksum(
    request: RunnerDistributionChecksumRequest,
  ): Promise<boolean> {
    if (!/^sha256:[0-9a-f]{64}$/u.test(request.expectedSha256)) return false;
    try {
      const contents = await nodeFileSystem.readFile(request.artifactPath);
      const digest = createHash("sha256").update(contents).digest("hex");
      return `sha256:${digest}` === request.expectedSha256;
    } catch {
      return false;
    }
  }

  async verifySignature(
    request: RunnerDistributionSignatureRequest,
  ): Promise<boolean> {
    void request;
    return false;
  }

  async verifyNotarization(
    request: RunnerDistributionNotarizationRequest,
  ): Promise<boolean> {
    void request;
    return false;
  }
}

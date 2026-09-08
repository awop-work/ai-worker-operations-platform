import assert from "node:assert/strict";
import { test } from "node:test";

import {
  RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
  RunnerDistributionError,
  RUNNER_DISTRIBUTION_SIGNING_IDENTITY,
  createRunnerDistributionEnvironment,
  createRunnerDistributionManifest,
  createRunnerLocalState,
  migrateRunnerLocalState,
  resetRunnerLocalState,
  serializeRunnerLocalState,
  verifyRunnerDistribution,
  type RunnerDistributionArtifactVerifier,
  type RunnerDistributionManifest,
} from "@/src/local-runner/distribution/index.js";

const ARTIFACT_PATH = "/tmp/awop-runner-1.0.0-macos-arm64.zip";

function manifest(
  overrides: Partial<RunnerDistributionManifest> = {},
): RunnerDistributionManifest {
  return createRunnerDistributionManifest({
    schemaVersion: 1,
    version: "1.0.0",
    artifactName: "awop-runner-1.0.0-macos-arm64.zip",
    artifactSha256: `sha256:${"a".repeat(64)}`,
    downloadUrl:
      "https://awop.app/runner/awop-runner-1.0.0-macos-arm64.zip",
    platform: "darwin",
    architecture: "arm64",
    macosMajor: 26,
    nodeRuntimeVersion: "24.14.0",
    runnerHostBundleRelativePath: RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
    runnerExecutableRelativePath: RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
    nodeRuntimeRelativePath: RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
    signingIdentity: RUNNER_DISTRIBUTION_SIGNING_IDENTITY,
    notarizationStatus: "success",
    ...overrides,
  });
}

function environment(
  overrides: Partial<ReturnType<typeof createRunnerDistributionEnvironment>> = {},
) {
  return createRunnerDistributionEnvironment({
    platform: "darwin",
    architecture: "arm64",
    macosVersion: "26.1.0",
    ...overrides,
  });
}

function verifier(
  overrides: Partial<{
    checksum: boolean;
    signature: boolean;
    notarization: boolean;
  }> = {},
): RunnerDistributionArtifactVerifier & { calls: string[] } {
  const calls: string[] = [];
  const values = {
    checksum: true,
    signature: true,
    notarization: true,
    ...overrides,
  };
  return {
    calls,
    async verifyChecksum() {
      calls.push("checksum");
      return values.checksum;
    },
    async verifySignature() {
      calls.push("signature");
      return values.signature;
    },
    async verifyNotarization() {
      calls.push("notarization");
      return values.notarization;
    },
  };
}

test("manifest fixes the supported package, runtime, and signing contract", () => {
  const parsed = manifest();
  assert.deepEqual(parsed, {
    schemaVersion: 1,
    version: "1.0.0",
    artifactName: "awop-runner-1.0.0-macos-arm64.zip",
    artifactSha256: `sha256:${"a".repeat(64)}`,
    downloadUrl:
      "https://awop.app/runner/awop-runner-1.0.0-macos-arm64.zip",
    platform: "darwin",
    architecture: "arm64",
    macosMajor: 26,
    nodeRuntimeVersion: "24.14.0",
    runnerHostBundleRelativePath: "RunnerHost.app",
    runnerExecutableRelativePath: "bin/awop-runner",
    nodeRuntimeRelativePath: "runtime/bin/node",
    signingIdentity: "Developer ID Application",
    notarizationStatus: "success",
  });

  for (const invalid of [
    { ...parsed, artifactName: "../runner.zip" },
    { ...parsed, artifactSha256: "sha256:not-a-digest" },
    { ...parsed, nodeRuntimeVersion: "23.14.0" },
    { ...parsed, runnerExecutableRelativePath: "../bin/runner" },
    { ...parsed, signingIdentity: "Apple Development" },
    { ...parsed, downloadUrl: "http://awop.app/runner.zip" },
    { ...parsed, downloadUrl: "https://downloads.example.test/runner.zip" },
  ]) {
    assert.throws(
      () => createRunnerDistributionManifest(invalid),
      (error: unknown) =>
        error instanceof RunnerDistributionError &&
        error.code === "RUNNER_DISTRIBUTION_INPUT_INVALID",
    );
  }
});

test("all distribution verification gates must pass before a package is usable", async () => {
  const checks = verifier();
  const result = await verifyRunnerDistribution(
    {
      artifactPath: ARTIFACT_PATH,
      manifest: manifest(),
      environment: environment(),
    },
    checks,
  );

  assert.deepEqual(result, {
    status: "VERIFIED",
    releaseStatus: "READY",
    version: "1.0.0",
    checks: {
      environment: "VERIFIED",
      checksum: "VERIFIED",
      signature: "VERIFIED",
      notarization: "VERIFIED",
    },
  });
  assert.deepEqual(checks.calls, ["checksum", "signature", "notarization"]);
});

test("unsupported environment and each package gate fail closed without continuing", async () => {
  const unsupported = verifier();
  const unsupportedResult = await verifyRunnerDistribution(
    {
      artifactPath: ARTIFACT_PATH,
      manifest: manifest(),
      environment: environment({ architecture: "x64" }),
    },
    unsupported,
  );
  assert.equal(unsupportedResult.status, "DISABLED");
  assert.equal(unsupportedResult.releaseStatus, "RELEASE_BLOCKER");
  assert.equal(unsupportedResult.reasonCode, "RUNNER_DISTRIBUTION_ENVIRONMENT_UNSUPPORTED");
  assert.deepEqual(unsupported.calls, []);

  for (const [failure, code, expectedCalls] of [
    ["checksum", "RUNNER_DISTRIBUTION_CHECKSUM_MISMATCH", ["checksum"]],
    ["signature", "RUNNER_DISTRIBUTION_SIGNATURE_INVALID", ["checksum", "signature"]],
    ["notarization", "RUNNER_DISTRIBUTION_NOTARIZATION_FAILED", ["checksum", "signature", "notarization"]],
  ] as const) {
    const checks = verifier({ [failure]: false });
    const result = await verifyRunnerDistribution(
      {
        artifactPath: ARTIFACT_PATH,
        manifest: manifest(),
        environment: environment(),
      },
      checks,
    );
    assert.equal(result.status, "DISABLED");
    assert.equal(result.releaseStatus, "RELEASE_BLOCKER");
    assert.equal(result.reasonCode, code);
    assert.deepEqual(checks.calls, expectedCalls);
  }
});

test("the local default verifier never claims signing or notarization", async () => {
  const invalid = await verifyRunnerDistribution(
    {
      artifactPath: ARTIFACT_PATH,
      manifest: manifest(),
      environment: environment(),
    },
    {
      async verifyChecksum() {
        return true;
      },
      async verifySignature() {
        return false;
      },
      async verifyNotarization() {
        return true;
      },
    },
  );
  assert.equal(invalid.status, "DISABLED");
  assert.equal(invalid.reasonCode, "RUNNER_DISTRIBUTION_SIGNATURE_INVALID");
});

test("verification rejects accessor-backed input without invoking it", async () => {
  let accessed = false;
  const input = Object.defineProperties(Object.create(null), {
    artifactPath: {
      get() {
        accessed = true;
        throw new Error("must not be read");
      },
      enumerable: true,
    },
    manifest: { value: manifest(), enumerable: true },
    environment: { value: environment(), enumerable: true },
  });

  const result = await verifyRunnerDistribution(input, verifier());
  assert.equal(accessed, false);
  assert.equal(result.status, "DISABLED");
  assert.equal(result.reasonCode, "RUNNER_DISTRIBUTION_INPUT_INVALID");
});

test("local state migration is explicit and restart always returns PAUSED", () => {
  const legacy = {
    schemaVersion: 1,
    installedVersion: "1.0.0",
    status: "AVAILABLE",
  } as const;
  const migrated = migrateRunnerLocalState(legacy);
  assert.deepEqual(migrated, {
    schemaVersion: 2,
    installedVersion: "1.0.0",
    availability: "AVAILABLE",
    taskReceiptAllowed: true,
  });

  const reset = resetRunnerLocalState(migrated, "2.0.0");
  assert.deepEqual(reset, {
    schemaVersion: 2,
    installedVersion: "2.0.0",
    availability: "PAUSED",
    taskReceiptAllowed: false,
  });
  assert.equal(serializeRunnerLocalState(reset), '{"schemaVersion":2,"installedVersion":"2.0.0","availability":"PAUSED","taskReceiptAllowed":false}\n');
  assert.deepEqual(createRunnerLocalState("3.0.0"), {
    schemaVersion: 2,
    installedVersion: "3.0.0",
    availability: "PAUSED",
    taskReceiptAllowed: false,
  });

  for (const invalid of [
    { schemaVersion: 3, installedVersion: "3.0.0", availability: "PAUSED", taskReceiptAllowed: false },
    { schemaVersion: 1, installedVersion: "../outside", status: "PAUSED" },
    { schemaVersion: 2, installedVersion: "2.0.0", availability: "AVAILABLE", taskReceiptAllowed: false },
  ]) {
    assert.throws(
      () => migrateRunnerLocalState(invalid),
      (error: unknown) =>
        error instanceof RunnerDistributionError &&
        error.code === "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED",
    );
  }
});

import assert from "node:assert/strict";
import { promises as nodeFileSystem } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  assembleRunnerArtifact,
  createRunnerArtifactManifest,
  listRunnerArtifactArchiveEntries,
  readRunnerArtifactReleaseRecord,
  readRunnerArtifactArchiveEntries,
  type RunnerArtifactAssemblyInput,
} from "@/scripts/release/runner-artifact/index.js";

type Fixture = Readonly<{
  root: string;
  hostBundlePath: string;
  runnerExecutablePath: string;
  nodeRuntimePath: string;
  outputDirectory: string;
}>;

async function createFixture(): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), "awop-r1-runner-artifact-"));
  const hostBundlePath = join(root, "RunnerHost.app");
  const hostContents = join(hostBundlePath, "Contents");
  const hostMacOs = join(hostContents, "MacOS");
  const runnerExecutablePath = join(root, "runner-entrypoint");
  const nodeRuntimePath = join(root, "node");
  const outputDirectory = join(root, "release");

  await nodeFileSystem.mkdir(hostMacOs, { recursive: true });
  await nodeFileSystem.writeFile(
    join(hostContents, "Info.plist"),
    "synthetic host bundle\n",
  );
  await nodeFileSystem.writeFile(join(hostMacOs, "RunnerHost"), "host\n");
  await nodeFileSystem.writeFile(runnerExecutablePath, "#!/bin/sh\nexit 0\n");
  await nodeFileSystem.writeFile(nodeRuntimePath, "synthetic node 24\n");
  await nodeFileSystem.chmod(join(hostMacOs, "RunnerHost"), 0o755);
  await nodeFileSystem.chmod(runnerExecutablePath, 0o755);
  await nodeFileSystem.chmod(nodeRuntimePath, 0o755);

  return Object.freeze({
    root,
    hostBundlePath,
    runnerExecutablePath,
    nodeRuntimePath,
    outputDirectory,
  });
}

function input(
  fixture: Fixture,
  overrides: Partial<RunnerArtifactAssemblyInput> = {},
): RunnerArtifactAssemblyInput {
  return {
    version: "1.2.3",
    hostBundlePath: fixture.hostBundlePath,
    runnerExecutablePath: fixture.runnerExecutablePath,
    nodeRuntimePath: fixture.nodeRuntimePath,
    nodeRuntimeVersion: "24.14.0",
    platform: "darwin",
    architecture: "arm64",
    macosVersion: "26.1.0",
    signatureStatus: "VERIFIED",
    notarizationStatus: "VERIFIED",
    verificationSource: "SYNTHETIC",
    outputDirectory: fixture.outputDirectory,
    ...overrides,
  };
}

async function removeFixture(fixture: Fixture): Promise<void> {
  await nodeFileSystem.rm(fixture.root, { recursive: true, force: true });
}

test("assembles the fixed layout and keeps synthetic evidence release-blocked", async () => {
  const fixture = await createFixture();
  try {
    const result = await assembleRunnerArtifact(input(fixture));

    assert.equal(result.assemblyStatus, "ASSEMBLED");
    assert.equal(result.releaseStatus, "RELEASE_BLOCKER");
    assert.equal(result.runnerStatus, "DISABLED");
    assert.equal(result.reasonCode, "RUNNER_ARTIFACT_SYNTHETIC_EVIDENCE");
    assert.equal(result.releaseRecord?.evidenceBoundary, "SYNTHETIC_ONLY");
    assert.equal(result.releaseRecord?.signingOperation, "NOT_PERFORMED");
    assert.equal(result.releaseRecord?.notarizationSubmission, "NOT_PERFORMED");
    assert.equal(result.releaseRecord?.uploadStatus, "NOT_PERFORMED");
    assert.deepEqual(result.archiveEntries, [
      "RunnerHost.app/",
      "RunnerHost.app/Contents/",
      "RunnerHost.app/Contents/Info.plist",
      "RunnerHost.app/Contents/MacOS/",
      "RunnerHost.app/Contents/MacOS/RunnerHost",
      "bin/",
      "bin/awop-runner",
      "runtime/",
      "runtime/bin/",
      "runtime/bin/node",
    ]);

    const archive = await nodeFileSystem.readFile(result.artifactPath!);
    assert.deepEqual(listRunnerArtifactArchiveEntries(archive), result.archiveEntries);
    assert.deepEqual(
      await readRunnerArtifactArchiveEntries(result.artifactPath!),
      result.archiveEntries,
    );

    const manifest = createRunnerArtifactManifest(result.manifest);
    assert.equal(manifest.version, "1.2.3");
    assert.equal(manifest.artifactName, "awop-runner-1.2.3-macos-arm64.zip");
    assert.equal(manifest.platform, "darwin");
    assert.equal(manifest.architecture, "arm64");
    assert.equal(manifest.macosMajor, 26);
    assert.match(manifest.nodeRuntimeVersion, /^24\./u);
    assert.equal(manifest.runnerHostBundleRelativePath, "RunnerHost.app");
    assert.equal(manifest.runnerExecutableRelativePath, "bin/awop-runner");
    assert.equal(manifest.nodeRuntimeRelativePath, "runtime/bin/node");
    assert.equal(manifest.notarizationStatus, "failed");

    const checksumFile = await nodeFileSystem.readFile(result.checksumPath!, {
      encoding: "utf8",
    });
    assert.equal(
      checksumFile,
      `${result.artifactSha256}  awop-runner-1.2.3-macos-arm64.zip\n`,
    );
    const releaseRecord = await readRunnerArtifactReleaseRecord(
      result.releaseRecordPath!,
    );
    assert.deepEqual(releaseRecord.requiredPaths, [
      "bin/awop-runner",
      "RunnerHost.app",
      "runtime/bin/node",
    ]);
    assert.doesNotMatch(JSON.stringify(releaseRecord), /awop-r1-runner-artifact-/u);
  } finally {
    await removeFixture(fixture);
  }
});

test("unverified signing and notarization remain a release blocker", async () => {
  const fixture = await createFixture();
  try {
    const result = await assembleRunnerArtifact(
      input(fixture, {
        signatureStatus: "NOT_RUN",
        notarizationStatus: "NOT_RUN",
      }),
    );

    assert.equal(result.assemblyStatus, "ASSEMBLED");
    assert.equal(result.releaseStatus, "RELEASE_BLOCKER");
    assert.equal(result.runnerStatus, "DISABLED");
    assert.equal(result.reasonCode, "RUNNER_ARTIFACT_SIGNATURE_NOT_VERIFIED");
    assert.equal(result.manifest?.notarizationStatus, "failed");
    assert.equal(result.releaseRecord?.signatureStatus, "NOT_RUN");
    assert.equal(result.releaseRecord?.notarizationStatus, "NOT_RUN");
  } finally {
    await removeFixture(fixture);
  }
});

test("missing required input paths do not produce a ZIP", async () => {
  const fixture = await createFixture();
  try {
    const result = await assembleRunnerArtifact(
      input(fixture, { nodeRuntimePath: join(fixture.root, "missing-node") }),
    );

    assert.equal(result.assemblyStatus, "NOT_ASSEMBLED");
    assert.equal(result.releaseStatus, "RELEASE_BLOCKER");
    assert.equal(result.runnerStatus, "DISABLED");
    assert.equal(result.reasonCode, "RUNNER_ARTIFACT_REQUIRED_PATH_MISSING");
    assert.equal(result.artifactPath, undefined);
    await assert.rejects(nodeFileSystem.access(fixture.outputDirectory));
  } finally {
    await removeFixture(fixture);
  }
});

test("Node.js major and expected checksum mismatches fail closed", async () => {
  const nodeFixture = await createFixture();
  try {
    const invalidNode = await assembleRunnerArtifact(
      input(nodeFixture, { nodeRuntimeVersion: "23.14.0" }),
    );
    assert.equal(invalidNode.assemblyStatus, "NOT_ASSEMBLED");
    assert.equal(invalidNode.reasonCode, "RUNNER_ARTIFACT_NODE_RUNTIME_INVALID");

    const checksumFixture = await createFixture();
    try {
      const invalidChecksum = await assembleRunnerArtifact(
        input(checksumFixture, {
          expectedArtifactSha256: `sha256:${"0".repeat(64)}`,
        }),
      );
      assert.equal(invalidChecksum.assemblyStatus, "NOT_ASSEMBLED");
      assert.equal(invalidChecksum.reasonCode, "RUNNER_ARTIFACT_CHECKSUM_MISMATCH");
      await assert.rejects(nodeFileSystem.access(checksumFixture.outputDirectory));
    } finally {
      await removeFixture(checksumFixture);
    }
  } finally {
    await removeFixture(nodeFixture);
  }
});

test("manifest and version inputs cannot be used to promote a different release", async () => {
  const fixture = await createFixture();
  try {
    const result = await assembleRunnerArtifact(
      input(fixture, {
        artifactName: "awop-runner-9.9.9-macos-arm64.zip",
      }),
    );
    assert.equal(result.assemblyStatus, "NOT_ASSEMBLED");
    assert.equal(result.reasonCode, "RUNNER_ARTIFACT_VERSION_MISMATCH");

    let accessed = false;
    const unsafeInput = Object.defineProperties(Object.create(null), {
      version: { get() { accessed = true; throw new Error("must not read"); }, enumerable: true },
    });
    const validation = await assembleRunnerArtifact(unsafeInput);
    assert.equal(accessed, false);
    assert.equal(validation.reasonCode, "RUNNER_ARTIFACT_INPUT_INVALID");
  } finally {
    await removeFixture(fixture);
  }
});

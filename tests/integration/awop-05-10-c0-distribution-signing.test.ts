import assert from "node:assert/strict";
import { promises as fileSystem } from "node:fs";
import { afterEach, test } from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
  RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
  RunnerDistributionError,
  RunnerDistributionLifecycle,
  createRunnerDistributionEnvironment,
  createRunnerDistributionManifest,
  type RunnerDistributionArchiveExtractionRequest,
  type RunnerDistributionArtifactVerifier,
  type RunnerDistributionLaunchAgentFactory,
} from "@/src/local-runner/distribution/index.js";

type Fixture = Readonly<{
  homeDirectory: string;
  installRoot: string;
  artifactPath: string;
}>;

const fixtures: string[] = [];

afterEach(async () => {
  while (fixtures.length > 0) {
    const path = fixtures.pop();
    if (path !== undefined) {
      await fileSystem.rm(path, { recursive: true, force: true });
    }
  }
});

async function createFixture(): Promise<Fixture> {
  const homeDirectory = await fileSystem.mkdtemp(
    join(tmpdir(), "awop-runner-distribution-") ,
  );
  fixtures.push(homeDirectory);
  const installRoot = join(
    homeDirectory,
    "Library",
    "Application Support",
    "AWOP",
    "Runner",
  );
  const artifactPath = join(homeDirectory, "downloads", "runner.zip");
  await fileSystem.mkdir(join(homeDirectory, "downloads"), { recursive: true });
  await fileSystem.writeFile(artifactPath, "synthetic zip fixture\n");
  return { homeDirectory, installRoot, artifactPath };
}

async function createPackageSource(
  fixture: Fixture,
  version: string,
): Promise<string> {
  const source = join(fixture.homeDirectory, "package-source", version);
  await fileSystem.mkdir(
    join(source, RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH),
    { recursive: true },
  );
  await fileSystem.mkdir(
    join(source, RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH, ".."),
    { recursive: true },
  );
  await fileSystem.mkdir(
    join(source, RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH, ".."),
    { recursive: true },
  );
  await fileSystem.writeFile(
    join(source, RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH),
    "#!/bin/sh\nexit 0\n",
    { mode: 0o755 },
  );
  await fileSystem.writeFile(
    join(source, RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH),
    "#!/bin/sh\nexit 0\n",
    { mode: 0o755 },
  );
  return source;
}

function manifest(version: string) {
  return createRunnerDistributionManifest({
    schemaVersion: 1,
    version,
    artifactName: `awop-runner-${version}-macos-arm64.zip`,
    artifactSha256: `sha256:${"a".repeat(64)}`,
    downloadUrl: `https://awop.app/runner/awop-runner-${version}-macos-arm64.zip`,
    platform: "darwin",
    architecture: "arm64",
    macosMajor: 26,
    nodeRuntimeVersion: "24.14.0",
    runnerHostBundleRelativePath: RUNNER_DISTRIBUTION_HOST_BUNDLE_RELATIVE_PATH,
    runnerExecutableRelativePath: RUNNER_DISTRIBUTION_EXECUTABLE_RELATIVE_PATH,
    nodeRuntimeRelativePath: RUNNER_DISTRIBUTION_NODE_RUNTIME_RELATIVE_PATH,
    signingIdentity: "Developer ID Application",
    notarizationStatus: "success",
  });
}

function environment() {
  return createRunnerDistributionEnvironment({
    platform: "darwin",
    architecture: "arm64",
    macosVersion: "26.1.0",
  });
}

class SyntheticVerifier implements RunnerDistributionArtifactVerifier {
  readonly calls: string[] = [];
  failSignature = false;

  async verifyChecksum(): Promise<boolean> {
    this.calls.push("checksum");
    return true;
  }

  async verifySignature(): Promise<boolean> {
    this.calls.push("signature");
    return !this.failSignature;
  }

  async verifyNotarization(): Promise<boolean> {
    this.calls.push("notarization");
    return true;
  }
}

class SyntheticExtractor {
  readonly sources = new Map<string, string>();

  async extract(
    request: RunnerDistributionArchiveExtractionRequest,
  ): Promise<void> {
    const source = this.sources.get(request.manifest.version);
    if (source === undefined) throw new Error("synthetic source missing");
    await fileSystem.cp(source, request.destinationDirectory, {
      recursive: true,
    });
  }
}

class SyntheticLaunchAgent {
  readonly calls: string[] = [];
  failRegister = false;

  async register(): Promise<void> {
    this.calls.push("register");
    if (this.failRegister) throw new Error("synthetic launch failure");
  }

  async unregister(): Promise<void> {
    this.calls.push("unregister");
  }
}

function setup(
  fixture: Fixture,
  extractor: SyntheticExtractor,
  verifier: SyntheticVerifier,
  agents: SyntheticLaunchAgent[],
  failVersion?: string,
  factoryFailureVersion?: string,
) {
  const launchAgents = new Map<string, SyntheticLaunchAgent>();
  const launchAgentFactory: RunnerDistributionLaunchAgentFactory = (options) => {
    if (options.version === factoryFailureVersion) {
      throw new Error("synthetic factory failure");
    }
    const existing = launchAgents.get(options.version);
    if (existing !== undefined) return existing;
    const agent = new SyntheticLaunchAgent();
    if (options.version === failVersion) agent.failRegister = true;
    launchAgents.set(options.version, agent);
    agents.push(agent);
    return agent;
  };
  return new RunnerDistributionLifecycle({
    homeDirectory: fixture.homeDirectory,
    installRoot: fixture.installRoot,
    userId: 501,
    archiveExtractor: extractor,
    verifier,
    launchAgentFactory,
  });
}

function packageInput(fixture: Fixture, version: string) {
  return {
    artifactPath: fixture.artifactPath,
    manifest: manifest(version),
    environment: environment(),
  } as const;
}

async function currentVersion(
  lifecycle: RunnerDistributionLifecycle,
): Promise<string> {
  return fileSystem.realpath(lifecycle.paths.currentDirectory).then((path) => path.split("/").at(-1) ?? "");
}

test("clean install verifies, stages, atomically switches current, and registers PAUSED", async () => {
  const fixture = await createFixture();
  const source = await createPackageSource(fixture, "1.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents);

  assert.deepEqual(
    await lifecycle.install(packageInput(fixture, "1.0.0")),
    {
      status: "installed",
      releaseStatus: "READY",
      runnerStatus: "PAUSED",
      version: "1.0.0",
    },
  );
  assert.equal(await currentVersion(lifecycle), "1.0.0");
  assert.deepEqual(JSON.parse(await fileSystem.readFile(lifecycle.paths.statePath)), {
    schemaVersion: 2,
    installedVersion: "1.0.0",
    availability: "PAUSED",
    taskReceiptAllowed: false,
  });
  assert.deepEqual(verifier.calls, ["checksum", "signature", "notarization"]);
  assert.deepEqual(agents[0]?.calls, ["register"]);
});

test("manual update stops the old Agent, migrates state, and restarts PAUSED on the new version", async () => {
  const fixture = await createFixture();
  const source1 = await createPackageSource(fixture, "1.0.0");
  const source2 = await createPackageSource(fixture, "2.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source1);
  extractor.sources.set("2.0.0", source2);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents);
  await lifecycle.install(packageInput(fixture, "1.0.0"));
  await fileSystem.writeFile(
    lifecycle.paths.statePath,
    JSON.stringify({
      schemaVersion: 1,
      installedVersion: "1.0.0",
      status: "AVAILABLE",
    }),
  );

  assert.deepEqual(
    await lifecycle.update(packageInput(fixture, "2.0.0")),
    {
      status: "updated",
      releaseStatus: "READY",
      runnerStatus: "PAUSED",
      version: "2.0.0",
    },
  );
  assert.equal(await currentVersion(lifecycle), "2.0.0");
  assert.deepEqual(JSON.parse(await fileSystem.readFile(lifecycle.paths.statePath)), {
    schemaVersion: 2,
    installedVersion: "2.0.0",
    availability: "PAUSED",
    taskReceiptAllowed: false,
  });
  assert.deepEqual(agents[0]?.calls, ["register", "unregister"]);
  assert.deepEqual(agents[1]?.calls, ["register"]);
});

test("LaunchAgent construction failure removes the staged install", async () => {
  const fixture = await createFixture();
  const source = await createPackageSource(fixture, "1.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents, undefined, "1.0.0");

  await assert.rejects(
    lifecycle.install(packageInput(fixture, "1.0.0")),
    (error: unknown) =>
      error instanceof RunnerDistributionError &&
      error.code === "RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED",
  );
  await assert.rejects(
    fileSystem.access(join(lifecycle.paths.versionsDirectory, "1.0.0")),
  );
  await assert.rejects(fileSystem.access(lifecycle.paths.currentDirectory));
  await assert.rejects(fileSystem.access(lifecycle.paths.statePath));
  assert.equal(agents.length, 0);
});

test("migration failure is rejected before stopping and preserves the old version and state", async () => {
  const fixture = await createFixture();
  const source1 = await createPackageSource(fixture, "1.0.0");
  const source2 = await createPackageSource(fixture, "2.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source1);
  extractor.sources.set("2.0.0", source2);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents);
  await lifecycle.install(packageInput(fixture, "1.0.0"));
  const oldState = JSON.stringify({
    schemaVersion: 99,
    installedVersion: "1.0.0",
    availability: "AVAILABLE",
    taskReceiptAllowed: true,
  });
  await fileSystem.writeFile(lifecycle.paths.statePath, oldState, {
    encoding: "utf8",
  });

  await assert.rejects(
    lifecycle.update(packageInput(fixture, "2.0.0")),
    (error: unknown) =>
      error instanceof RunnerDistributionError &&
      error.code === "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED",
  );
  assert.equal(await currentVersion(lifecycle), "1.0.0");
  assert.equal(
    await fileSystem.readFile(lifecycle.paths.statePath, { encoding: "utf8" }),
    oldState,
  );
  assert.deepEqual(agents[0]?.calls, ["register"]);
  assert.equal(agents.length, 1);
});

test("new-version LaunchAgent failure rolls back current, state, and old registration", async () => {
  const fixture = await createFixture();
  const source1 = await createPackageSource(fixture, "1.0.0");
  const source2 = await createPackageSource(fixture, "2.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source1);
  extractor.sources.set("2.0.0", source2);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents, "2.0.0");
  await lifecycle.install(packageInput(fixture, "1.0.0"));
  const oldState = await fileSystem.readFile(lifecycle.paths.statePath, {
    encoding: "utf8",
  });

  await assert.rejects(
    lifecycle.update(packageInput(fixture, "2.0.0")),
    (error: unknown) =>
      error instanceof RunnerDistributionError &&
      error.code === "RUNNER_DISTRIBUTION_LAUNCH_AGENT_FAILED",
  );
  assert.equal(await currentVersion(lifecycle), "1.0.0");
  assert.equal(
    await fileSystem.readFile(lifecycle.paths.statePath, { encoding: "utf8" }),
    oldState,
  );
  await assert.rejects(
    fileSystem.access(join(lifecycle.paths.versionsDirectory, "2.0.0")),
  );
  assert.deepEqual(agents[0]?.calls, ["register", "unregister", "register"]);
  assert.deepEqual(agents[1]?.calls, ["register", "unregister"]);
});

test("uninstall removes only target AWOP state after revocation and credential removal", async () => {
  const fixture = await createFixture();
  const source = await createPackageSource(fixture, "1.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents);
  await lifecycle.install(packageInput(fixture, "1.0.0"));

  const repository = join(fixture.homeDirectory, "work", "repository");
  const worktree = join(repository, ".worktrees", "task");
  const otherRunnerState = join(
    fixture.homeDirectory,
    "Library",
    "Application Support",
    "AWOP",
    "OtherRunner",
    "local-state.json",
  );
  const credential = join(fixture.homeDirectory, "credential-helper-store");
  await fileSystem.mkdir(worktree, { recursive: true });
  await fileSystem.mkdir(join(otherRunnerState, ".."), { recursive: true });
  await fileSystem.writeFile(join(worktree, "file.txt"), "keep\n");
  await fileSystem.writeFile(otherRunnerState, "keep\n");
  await fileSystem.writeFile(credential, "keep\n");
  let credentialRemoved = 0;

  assert.deepEqual(
    await lifecycle.uninstall({
      revocationChecker: { async isRevoked() { return true; } },
      credentialRemover: { async remove() { credentialRemoved += 1; } },
    }),
    {
      status: "uninstalled",
      releaseStatus: "READY",
      runnerStatus: "PAUSED",
    },
  );
  assert.equal(credentialRemoved, 1);
  await assert.rejects(fileSystem.access(lifecycle.paths.currentDirectory));
  await assert.rejects(fileSystem.access(lifecycle.paths.versionsDirectory));
  await assert.rejects(fileSystem.access(lifecycle.paths.statePath));
  assert.equal(
    await fileSystem.readFile(join(worktree, "file.txt"), { encoding: "utf8" }),
    "keep\n",
  );
  assert.equal(
    await fileSystem.readFile(otherRunnerState, { encoding: "utf8" }),
    "keep\n",
  );
  assert.equal(
    await fileSystem.readFile(credential, { encoding: "utf8" }),
    "keep\n",
  );
  assert.deepEqual(agents[0]?.calls, ["register", "unregister"]);
});

test("uninstall with unconfirmed revocation stops the Agent but keeps state and credential untouched", async () => {
  const fixture = await createFixture();
  const source = await createPackageSource(fixture, "1.0.0");
  const extractor = new SyntheticExtractor();
  extractor.sources.set("1.0.0", source);
  const verifier = new SyntheticVerifier();
  const agents: SyntheticLaunchAgent[] = [];
  const lifecycle = setup(fixture, extractor, verifier, agents);
  await lifecycle.install(packageInput(fixture, "1.0.0"));
  let credentialRemoved = 0;

  await assert.rejects(
    lifecycle.uninstall({
      revocationChecker: { async isRevoked() { return false; } },
      credentialRemover: { async remove() { credentialRemoved += 1; } },
    }),
    (error: unknown) =>
      error instanceof RunnerDistributionError &&
      error.code === "RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE",
  );
  assert.equal(credentialRemoved, 0);
  assert.equal(await currentVersion(lifecycle), "1.0.0");
  assert.deepEqual(agents[0]?.calls, ["register", "unregister"]);
});

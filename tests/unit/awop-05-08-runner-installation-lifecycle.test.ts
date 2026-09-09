import assert from "node:assert/strict";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { parseRunnerId } from "@awop/protocol/contracts";
import {
  createRunnerInstallationComposition,
  createRunnerUninstallCredentialPort,
} from "@/src/local-runner/installation-composition.js";
import {
  installRunnerDistribution,
  RunnerInstallError,
  uninstallRunnerDistribution,
  updateRunnerDistribution,
  type RunnerInstallHostPort,
} from "@/src/local-runner/installation-lifecycle.js";

const INSTALL_ROOT_COMPONENTS = [
  "Library",
  "Application Support",
  "AWOP",
  "Runner",
] as const;

function installRoot(homeDirectory: string): string {
  return join(homeDirectory, ...INSTALL_ROOT_COMPONENTS);
}

async function createDistribution(
  homeDirectory: string,
  version: string,
): Promise<string> {
  const directory = join(homeDirectory, "downloads", `awop-runner-${version}`);
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "RELEASE-MANIFEST.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        product: "AWOP Local Runner",
        version,
        platform: "darwin",
        architecture: "arm64",
        protocolVersion: "0.1.0",
        nodeRuntime: {
          version: "24.14.0",
          archive: "node-v24.14.0-darwin-arm64.tar.gz",
          sha256:
            "a1a54f46a750d2523d628d924aab61758a51c9dad3e0238beb14141be9615dd3",
        },
        appBundle: "AWOP Runner.app",
        launchAgentExecutable: "bin/awop-runner",
        signed: true,
        notarized: true,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  await writeFile(join(directory, "payload.txt"), version, "utf8");
  return directory;
}

function createHostPort(failRegisterVersion?: string): Readonly<{
  port: RunnerInstallHostPort;
  registered: string[];
  unregistered: string[];
}> {
  const registered: string[] = [];
  const unregistered: string[] = [];
  const port: RunnerInstallHostPort = Object.freeze({
    assertSupportedPlatform() {},
    async registerLaunchAgent(
      options: Parameters<RunnerInstallHostPort["registerLaunchAgent"]>[0],
    ) {
      registered.push(options.version);
      if (options.version === failRegisterVersion) {
        throw new Error("registration failed");
      }
    },
    async unregisterLaunchAgent(
      options: Parameters<RunnerInstallHostPort["unregisterLaunchAgent"]>[0],
    ) {
      unregistered.push(options.version);
    },
  });
  return { port, registered, unregistered };
}

const verifyDistribution = async (): Promise<void> => undefined;

async function assertMissing(path: string): Promise<void> {
  await assert.rejects(access(path));
}

test("install stages a signed distribution and atomically selects it", async () => {
  const homeDirectory = await mkdtemp(join(tmpdir(), "awop-install-"));
  try {
    const distributionDirectory = await createDistribution(
      homeDirectory,
      "0.1.0",
    );
    const host = createHostPort();

    const result = await installRunnerDistribution({
      distributionDirectory,
      homeDirectory,
      verifyDistribution,
      hostPort: host.port,
    });

    assert.deepEqual(result, {
      status: "installed",
      version: "0.1.0",
      previousVersion: null,
      availability: "PAUSED",
    });
    assert.deepEqual(host.registered, ["0.1.0"]);
    assert.equal(
      await realpath(join(installRoot(homeDirectory), "current")),
      await realpath(
        join(installRoot(homeDirectory), "versions", "0.1.0"),
      ),
    );
  } finally {
    await rm(homeDirectory, { recursive: true, force: true });
  }
});

test("update restores old current and state when new LaunchAgent startup fails", async () => {
  const homeDirectory = await mkdtemp(join(tmpdir(), "awop-update-"));
  try {
    const oldDistribution = await createDistribution(homeDirectory, "0.1.0");
    const newDistribution = await createDistribution(homeDirectory, "0.2.0");
    const host = createHostPort("0.2.0");

    await installRunnerDistribution({
      distributionDirectory: oldDistribution,
      homeDirectory,
      verifyDistribution,
      hostPort: host.port,
    });

    const stateDirectory = join(installRoot(homeDirectory), "state");
    await mkdir(stateDirectory, { recursive: true });
    const stateFile = join(stateDirectory, "state.txt");
    await writeFile(stateFile, "old-state", "utf8");

    await assert.rejects(
      updateRunnerDistribution({
        distributionDirectory: newDistribution,
        homeDirectory,
        verifyDistribution,
        hostPort: host.port,
        stateMigrator: {
          async migrate({ stateDirectory: migrationStateDirectory }) {
            await writeFile(
              join(migrationStateDirectory, "state.txt"),
              "new-state",
              "utf8",
            );
          },
        },
      }),
      (error: unknown) =>
        error instanceof RunnerInstallError &&
        error.code === "RUNNER_INSTALL_LAUNCH_AGENT_FAILED",
    );

    assert.equal(await readFile(stateFile, "utf8"), "old-state");
    assert.equal(
      await realpath(join(installRoot(homeDirectory), "current")),
      await realpath(
        join(installRoot(homeDirectory), "versions", "0.1.0"),
      ),
    );
    await assertMissing(
      join(installRoot(homeDirectory), "versions", "0.2.0"),
    );
    assert.deepEqual(host.registered, ["0.1.0", "0.2.0"]);
    assert.deepEqual(host.unregistered, ["0.1.0", "0.2.0"]);
  } finally {
    await rm(homeDirectory, { recursive: true, force: true });
  }
});

test("uninstall removes only AWOP-owned install state and stays disabled when revocation is unconfirmed", async () => {
  const homeDirectory = await mkdtemp(join(tmpdir(), "awop-uninstall-"));
  try {
    const distributionDirectory = await createDistribution(
      homeDirectory,
      "0.1.0",
    );
    const host = createHostPort();
    await installRunnerDistribution({
      distributionDirectory,
      homeDirectory,
      verifyDistribution,
      hostPort: host.port,
    });

    const root = installRoot(homeDirectory);
    await mkdir(join(root, "state"), { recursive: true });
    await writeFile(join(root, "state", "local.json"), "{}", "utf8");
    const userRepository = join(homeDirectory, "repository");
    await mkdir(userRepository, { recursive: true });
    await writeFile(join(userRepository, "keep.txt"), "keep", "utf8");

    let credentialRemoved = false;
    const result = await uninstallRunnerDistribution({
      homeDirectory,
      hostPort: host.port,
      credentialPort: {
        async removeDeviceCredential() {
          credentialRemoved = true;
        },
      },
      serverPort: {
        async revokeRunner() {
          return false;
        },
      },
    });

    assert.deepEqual(result, {
      status: "uninstalled",
      previousVersion: "0.1.0",
      localCredentialRemoved: true,
      serverRevocationConfirmed: false,
      availability: "DISABLED",
    });
    assert.equal(credentialRemoved, true);
    assert.deepEqual(host.unregistered, ["0.1.0"]);
    await assertMissing(join(root, "current"));
    await assertMissing(join(root, "versions"));
    await assertMissing(join(root, "state"));
    assert.equal(
      await readFile(join(userRepository, "keep.txt"), "utf8"),
      "keep",
    );
  } finally {
    await rm(homeDirectory, { recursive: true, force: true });
  }
});

test("installation composition wires migration, target credential deletion, and server revocation", async () => {
  const homeDirectory = await mkdtemp(join(tmpdir(), "awop-composition-"));
  try {
    const oldDistribution = await createDistribution(homeDirectory, "0.1.0");
    const newDistribution = await createDistribution(homeDirectory, "0.2.0");
    const host = createHostPort();
    const binding = Object.freeze({
      runnerId: parseRunnerId("runner-installation-composition"),
      ownerUserId: "owner-installation-composition",
      canonicalControlServerOrigin: "https://awop.app",
    });
    const migrations: Array<
      Readonly<{ fromVersion: string; toVersion: string }>
    > = [];
    const deletedIdentities: unknown[] = [];
    let revocationCount = 0;

    const composition = createRunnerInstallationComposition({
      binding,
      homeDirectory,
      verifyDistribution,
      hostPort: host.port,
      stateMigrator: {
        async migrate({ fromVersion, toVersion, stateDirectory }) {
          migrations.push({ fromVersion, toVersion });
          await writeFile(
            join(stateDirectory, "migration.txt"),
            `${fromVersion}->${toVersion}`,
            "utf8",
          );
        },
      },
      serverPort: {
        async revokeRunner() {
          revocationCount += 1;
          return true;
        },
      },
      credentialStore: {
        delete(identity) {
          deletedIdentities.push(identity);
          return { ok: true as const, status: "OK" as const };
        },
      },
    });

    await composition.install(oldDistribution);
    const updateResult = await composition.update(newDistribution);
    assert.deepEqual(updateResult, {
      status: "updated",
      version: "0.2.0",
      previousVersion: "0.1.0",
      availability: "PAUSED",
    });
    assert.deepEqual(migrations, [
      { fromVersion: "0.1.0", toVersion: "0.2.0" },
    ]);
    assert.equal(
      await readFile(
        join(installRoot(homeDirectory), "state", "migration.txt"),
        "utf8",
      ),
      "0.1.0->0.2.0",
    );

    const uninstallResult = await composition.uninstall();
    assert.deepEqual(uninstallResult, {
      status: "uninstalled",
      previousVersion: "0.2.0",
      localCredentialRemoved: true,
      serverRevocationConfirmed: true,
      availability: "DISABLED",
    });
    assert.equal(revocationCount, 1);
    assert.equal(deletedIdentities.length, 1);
    assert.deepEqual(deletedIdentities[0], {
      ...binding,
      service: "awop.runner.device-credential.v1",
      account:
        "runner:runner-installation-composition:origin:https://awop.app",
    });
    assert.deepEqual(host.registered, ["0.1.0", "0.2.0"]);
    assert.deepEqual(host.unregistered, ["0.1.0", "0.2.0"]);
  } finally {
    await rm(homeDirectory, { recursive: true, force: true });
  }
});

test("credential removal accepts an already missing target but rejects Keychain access failure", async () => {
  const binding = Object.freeze({
    runnerId: parseRunnerId("runner-credential-removal"),
    ownerUserId: "owner-credential-removal",
    canonicalControlServerOrigin: "https://awop.app",
  });

  const missingPort = createRunnerUninstallCredentialPort(binding, {
    delete() {
      return {
        ok: false as const,
        status: "PAUSED" as const,
        reasonCode: "CREDENTIAL_NOT_FOUND" as const,
      };
    },
  });
  await assert.doesNotReject(missingPort.removeDeviceCredential());

  const deniedPort = createRunnerUninstallCredentialPort(binding, {
    delete() {
      return {
        ok: false as const,
        status: "PAUSED" as const,
        reasonCode: "CREDENTIAL_ACCESS_DENIED" as const,
      };
    },
  });
  await assert.rejects(
    deniedPort.removeDeviceCredential(),
    /Runner Device Credential removal failed\./u,
  );
});

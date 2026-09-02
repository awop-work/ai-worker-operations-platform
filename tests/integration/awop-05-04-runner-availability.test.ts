import assert from "node:assert/strict";
import { promises as fileSystem } from "node:fs";
import { afterEach, test } from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  LaunchAgentLifecycle,
  type LaunchAgentLifecycleOptions,
  type LaunchctlCommandResult,
  type LaunchctlCommandRunner,
} from "@/src/local-runner/launch-agent.js";
import {
  createRunnerAvailability,
  createRunnerAvailabilityCommand,
} from "@/src/local-runner/runner-availability.js";

type Fixture = Readonly<{
  homeDirectory: string;
  installRoot: string;
}>;

class FakeLaunchctl implements LaunchctlCommandRunner {
  readonly calls: string[][] = [];

  async run(args: readonly string[]): Promise<LaunchctlCommandResult> {
    this.calls.push([...args]);
    return { exitCode: 0 };
  }
}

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
    join(tmpdir(), "awop-runner-availability-integration-"),
  );
  fixtures.push(homeDirectory);
  return {
    homeDirectory,
    installRoot: join(
      homeDirectory,
      "Library",
      "Application Support",
      "AWOP",
      "Runner",
    ),
  };
}

async function createVersion(
  fixture: Fixture,
  version: string,
): Promise<string> {
  const versionDirectory = join(fixture.installRoot, "versions", version);
  const executablePath = join(versionDirectory, "bin", "awop-runner");
  await fileSystem.mkdir(join(versionDirectory, "bin"), { recursive: true });
  await fileSystem.writeFile(executablePath, "#!/bin/sh\nexit 0\n", {
    mode: 0o755,
  });
  return versionDirectory;
}

async function setCurrent(
  fixture: Fixture,
  versionDirectory: string,
): Promise<void> {
  await fileSystem.mkdir(fixture.installRoot, { recursive: true });
  const temporaryCurrent = join(fixture.installRoot, ".current-integration");
  await fileSystem.symlink(versionDirectory, temporaryCurrent, "dir");
  await fileSystem.rename(
    temporaryCurrent,
    join(fixture.installRoot, "current"),
  );
}

function launchOptions(
  fixture: Fixture,
  launchctl: LaunchctlCommandRunner,
): LaunchAgentLifecycleOptions {
  return {
    homeDirectory: fixture.homeDirectory,
    installRoot: fixture.installRoot,
    version: "1.0.0",
    executablePath: join(
      fixture.installRoot,
      "versions",
      "1.0.0",
      "bin",
      "awop-runner",
    ),
    userId: 501,
    launchctl,
  };
}

test("LaunchAgent login and restart boundaries restore PAUSED and invalidate old commands", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0");
  await setCurrent(fixture, versionDirectory);
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(launchOptions(fixture, launchctl));
  const availability = createRunnerAvailability({
    runnerId: "runner-availability-integration",
    runnerName: "Integration Runner",
    ownerUserId: "owner-availability-integration",
    ownerDisplayName: "Integration Owner",
  });

  await lifecycle.register();
  const login = availability.resetForRunnerStart();
  assert.equal(login.status, "PAUSED");
  assert.equal(login.taskReceiptAllowed, false);

  const available = availability.applyCommand(
    createRunnerAvailabilityCommand({
      commandId: "availability-integration-command-1",
      runnerId: "runner-availability-integration",
      actorUserId: "owner-availability-integration",
      expectedVersion: login.version,
      toStatus: "AVAILABLE",
    }),
  );
  assert.equal(available.status, "AVAILABLE");
  assert.equal(available.taskReceiptAllowed, true);

  await lifecycle.register();
  const restarted = availability.resetForRunnerStart();
  assert.equal(restarted.status, "PAUSED");
  assert.equal(restarted.taskReceiptAllowed, false);
  assert.equal(restarted.version > available.version, true);

  assert.throws(() => availability.applyCommand({
    commandId: "availability-integration-command-1",
    runnerId: "runner-availability-integration",
    actorUserId: "owner-availability-integration",
    expectedVersion: available.version,
    toStatus: "AVAILABLE",
  }));
  assert.equal(availability.isTaskReceiptAllowed(), false);
  assert.equal(launchctl.calls.length, 2);
  assert.deepEqual(launchctl.calls[0]?.slice(0, 2), ["bootstrap", "gui/501"]);
  assert.deepEqual(launchctl.calls[1]?.slice(0, 2), ["bootstrap", "gui/501"]);
  assert.equal("hostname" in availability.displayMetadata, false);
});

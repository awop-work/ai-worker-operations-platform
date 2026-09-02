import assert from "node:assert/strict";
import { promises as fileSystem } from "node:fs";
import { afterEach, test } from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  LAUNCH_AGENT_LABEL,
  LAUNCH_AGENT_PLIST_VERSION,
  LaunchAgentError,
  LaunchAgentLifecycle,
  parseLaunchAgentPlist,
  createLaunchAgentPlist,
  type LaunchAgentLifecycleOptions,
  type LaunchctlCommandResult,
  type LaunchctlCommandRunner,
} from "@/src/local-runner/launch-agent.js";

type Fixture = Readonly<{
  homeDirectory: string;
  installRoot: string;
}>;

class FakeLaunchctl implements LaunchctlCommandRunner {
  readonly calls: string[][] = [];
  exitCode = 0;

  async run(args: readonly string[]): Promise<LaunchctlCommandResult> {
    this.calls.push([...args]);
    return { exitCode: this.exitCode };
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
    join(tmpdir(), "awop-launchagent-unit-"),
  );
  fixtures.push(homeDirectory);
  const installRoot = join(
    homeDirectory,
    "Library",
    "Application Support",
    "AWOP",
    "Runner",
  );
  return { homeDirectory, installRoot };
}

async function createVersion(
  fixture: Fixture,
  version: string,
  executable = true,
): Promise<string> {
  const versionDirectory = join(fixture.installRoot, "versions", version);
  const executablePath = join(versionDirectory, "bin", "awop-runner");
  await fileSystem.mkdir(join(versionDirectory, "bin"), { recursive: true });
  if (executable) {
    await fileSystem.writeFile(executablePath, "#!/bin/sh\nexit 0\n", {
      mode: 0o755,
    });
  }
  return versionDirectory;
}

async function setCurrent(
  fixture: Fixture,
  versionDirectory: string,
  suffix: string,
): Promise<void> {
  await fileSystem.mkdir(fixture.installRoot, { recursive: true });
  const temporaryCurrent = join(fixture.installRoot, `.current-${suffix}`);
  await fileSystem.symlink(versionDirectory, temporaryCurrent, "dir");
  await fileSystem.rename(
    temporaryCurrent,
    join(fixture.installRoot, "current"),
  );
}

function options(
  fixture: Fixture,
  version: string,
  launchctl: LaunchctlCommandRunner,
  executablePath?: string,
): LaunchAgentLifecycleOptions {
  return {
    homeDirectory: fixture.homeDirectory,
    installRoot: fixture.installRoot,
    version,
    executablePath:
      executablePath ??
      join(fixture.installRoot, "versions", version, "bin", "awop-runner"),
    userId: 501,
    launchctl,
  };
}

test("LaunchAgent plist has login and crash recovery settings", () => {
  const plist = createLaunchAgentPlist({
    label: LAUNCH_AGENT_LABEL,
    executablePath: "/Users/example/Library/Application Support/AWOP/Runner/current/bin/awop-runner",
    additionalArguments: ["--mode=login"],
  });
  const parsed = parseLaunchAgentPlist(plist);

  assert.equal(plist.includes(`version="${LAUNCH_AGENT_PLIST_VERSION}"`), true);
  assert.deepEqual(parsed, {
    label: LAUNCH_AGENT_LABEL,
    programArguments: [
      "/Users/example/Library/Application Support/AWOP/Runner/current/bin/awop-runner",
      "--mode=login",
    ],
    runAtLoad: true,
    keepAlive: true,
    throttleInterval: 5,
    limitLoadToSessionType: "Aqua",
  });
});

test("malformed or unsafe plist input fails closed without exposing input", () => {
  for (const malformed of [
    "not a plist",
    "<?xml version=\"1.0\"?><plist version=\"1.0\"><dict><key>KeepAlive</key><false/></dict></plist>",
    "<?xml version=\"1.0\"?><plist version=\"1.0\"><dict><key>Label</key><string>com.awop.local-runner</string><key>ProgramArguments</key><array><string>/tmp/runner</string></array><key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>5</integer><key>LimitLoadToSessionType</key><string>Aqua</string><key>Unexpected</key><true/></dict></plist>",
  ]) {
    assert.throws(
      () => parseLaunchAgentPlist(malformed),
      (error: unknown) =>
        error instanceof LaunchAgentError &&
        error.code === "LAUNCH_AGENT_PLIST_INVALID" &&
        !error.message.includes(malformed),
    );
  }
});

test("registration writes a user-scoped plist for the verified current version", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0");
  await setCurrent(fixture, versionDirectory, "v1");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));

  const result = await lifecycle.register();
  const plist = parseLaunchAgentPlist(
    await fileSystem.readFile(lifecycle.paths.plistPath, { encoding: "utf8" }),
  );

  assert.deepEqual(result, {
    status: "registered",
    label: LAUNCH_AGENT_LABEL,
    userId: 501,
    currentVersion: "1.0.0",
    runAtLogin: true,
    restartAfterCrash: true,
  });
  assert.equal(plist.programArguments[0], lifecycle.paths.currentExecutable);
  assert.equal(launchctl.calls.length, 1);
  assert.deepEqual(launchctl.calls[0], [
    "bootstrap",
    "gui/501",
    lifecycle.paths.plistPath,
  ]);
  assert.equal(launchctl.calls[0]?.includes("sudo"), false);
  assert.equal(launchctl.calls[0]?.includes("system"), false);
  assert.deepEqual(await lifecycle.inspect(), {
    status: "registered",
    label: LAUNCH_AGENT_LABEL,
    currentVersion: "1.0.0",
    runAtLogin: true,
    restartAfterCrash: true,
  });
});

test("current-version switching is checked before a new LaunchAgent registration", async () => {
  const fixture = await createFixture();
  const firstVersionDirectory = await createVersion(fixture, "1.0.0");
  const secondVersionDirectory = await createVersion(fixture, "2.0.0");
  await setCurrent(fixture, firstVersionDirectory, "v1");
  const launchctl = new FakeLaunchctl();
  const first = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));
  await first.register();

  await setCurrent(fixture, secondVersionDirectory, "v2");
  const second = new LaunchAgentLifecycle(options(fixture, "2.0.0", launchctl));
  await second.register();
  const parsed = parseLaunchAgentPlist(
    await fileSystem.readFile(second.paths.plistPath, { encoding: "utf8" }),
  );

  assert.equal(parsed.programArguments[0], second.paths.currentExecutable);
  const inspection = await second.inspect();
  assert.equal(inspection.status, "registered");
  assert.equal(inspection.currentVersion, "2.0.0");
  assert.equal(launchctl.calls.length, 2);
});

test("missing executable is an explicit failure before launchctl registration", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0", false);
  await setCurrent(fixture, versionDirectory, "missing-executable");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));

  await assert.rejects(
    lifecycle.register(),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_EXECUTABLE_MISSING",
  );
  assert.deepEqual(launchctl.calls, []);
});

test("invalid existing plist is rejected without replacing it", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0");
  await setCurrent(fixture, versionDirectory, "invalid-plist");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));
  await fileSystem.mkdir(lifecycle.paths.launchAgentsDirectory, { recursive: true });
  const invalid = "<plist><dict><key>KeepAlive</key><false/></dict></plist>";
  await fileSystem.writeFile(lifecycle.paths.plistPath, invalid, { mode: 0o600 });

  await assert.rejects(
    lifecycle.register(),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_PLIST_INVALID",
  );
  assert.equal(
    await fileSystem.readFile(lifecycle.paths.plistPath, { encoding: "utf8" }),
    invalid,
  );
  assert.deepEqual(launchctl.calls, []);
});

test("launchctl failure rolls back a previously valid plist", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0");
  await setCurrent(fixture, versionDirectory, "rollback");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));
  await lifecycle.register();
  const previous = await fileSystem.readFile(lifecycle.paths.plistPath, {
    encoding: "utf8",
  });
  launchctl.exitCode = 7;

  await assert.rejects(
    lifecycle.register(),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_LAUNCHCTL_FAILED",
  );
  assert.equal(
    await fileSystem.readFile(lifecycle.paths.plistPath, { encoding: "utf8" }),
    previous,
  );
});

test("unregister boots out only the current user's label and removes the plist", async () => {
  const fixture = await createFixture();
  const versionDirectory = await createVersion(fixture, "1.0.0");
  await setCurrent(fixture, versionDirectory, "unregister");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle(options(fixture, "1.0.0", launchctl));
  await lifecycle.register();

  assert.deepEqual(await lifecycle.unregister(), {
    status: "unregistered",
    label: LAUNCH_AGENT_LABEL,
    userId: 501,
  });
  assert.deepEqual(launchctl.calls[1], [
    "bootout",
    "gui/501/com.awop.local-runner",
  ]);
  await assert.rejects(
    fileSystem.access(lifecycle.paths.plistPath),
    (error: unknown) => errorCode(error) === "ENOENT",
  );
  assert.deepEqual(await lifecycle.inspect(), {
    status: "unregistered",
    label: LAUNCH_AGENT_LABEL,
  });
});

test("system-wide roots and root user IDs are rejected", async () => {
  const fixture = await createFixture();
  const launchctl = new FakeLaunchctl();
  assert.throws(
    () =>
      new LaunchAgentLifecycle({
        ...options(fixture, "1.0.0", launchctl),
        userId: 0,
      }),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_USER_SCOPE_INVALID",
  );
  assert.throws(
    () =>
      new LaunchAgentLifecycle({
        ...options(fixture, "1.0.0", launchctl),
        installRoot: join(fixture.homeDirectory, "..", "system-runner"),
      }),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_USER_SCOPE_INVALID",
  );
});

test("symlinked LaunchAgents directories outside the home are rejected", async () => {
  const fixture = await createFixture();
  const outside = await fileSystem.mkdtemp(
    join(tmpdir(), "awop-launchagent-outside-"),
  );
  fixtures.push(outside);
  const installRoot = join(fixture.homeDirectory, "Runner");
  const versionDirectory = join(installRoot, "versions", "1.0.0");
  const executablePath = join(versionDirectory, "bin", "awop-runner");
  await fileSystem.mkdir(join(versionDirectory, "bin"), { recursive: true });
  await fileSystem.writeFile(executablePath, "#!/bin/sh\nexit 0\n", {
    mode: 0o755,
  });
  await fileSystem.symlink(versionDirectory, join(installRoot, "current"), "dir");
  await fileSystem.symlink(outside, join(fixture.homeDirectory, "Library"), "dir");
  const launchctl = new FakeLaunchctl();
  const lifecycle = new LaunchAgentLifecycle({
    ...options(fixture, "1.0.0", launchctl, executablePath),
    installRoot,
    executablePath,
  });

  await assert.rejects(
    lifecycle.register(),
    (error: unknown) =>
      error instanceof LaunchAgentError &&
      error.code === "LAUNCH_AGENT_USER_SCOPE_INVALID",
  );
  assert.deepEqual(launchctl.calls, []);
});

function errorCode(error: unknown): unknown {
  if (typeof error !== "object" || error === null) return undefined;
  return "code" in error ? error.code : undefined;
}

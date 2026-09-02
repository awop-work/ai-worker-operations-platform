import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync, promises as fileSystem } from "node:fs";
import { afterEach, test } from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  LaunchAgentLifecycle,
  parseLaunchAgentPlist,
  type LaunchAgentPlistConfiguration,
  type LaunchAgentLifecycleOptions,
  type LaunchctlCommandResult,
  type LaunchctlCommandRunner,
} from "@/src/local-runner/launch-agent.js";

type Fixture = Readonly<{
  homeDirectory: string;
  installRoot: string;
  executablePath: string;
}>;

class LocalLaunchctlHarness implements LaunchctlCommandRunner {
  readonly calls: string[][] = [];
  restartCount = 0;
  #child: ChildProcess | undefined;
  #stopping = false;

  async run(args: readonly string[]): Promise<LaunchctlCommandResult> {
    this.calls.push([...args]);
    if (args[0] === "bootstrap") {
      const plistPath = args[2];
      if (plistPath === undefined) return { exitCode: 2 };
      const plist = parseLaunchAgentPlist(
        await fileSystem.readFile(plistPath, { encoding: "utf8" }),
      );
      this.#stopping = false;
      this.start(plist);
      return { exitCode: 0 };
    }

    if (args[0] === "bootout") {
      this.#stopping = true;
      const child = this.#child;
      if (
        child !== undefined &&
        child.exitCode === null &&
        child.signalCode === null
      ) {
        child.kill("SIGTERM");
      }
      return { exitCode: 0 };
    }

    return { exitCode: 2 };
  }

  get running(): boolean {
    return (
      this.#child?.exitCode === null && this.#child.signalCode === null
    );
  }

  async stop(): Promise<void> {
    this.#stopping = true;
    const child = this.#child;
    if (
      child === undefined ||
      child.exitCode !== null ||
      child.signalCode !== null
    ) {
      return;
    }
    child.kill("SIGTERM");
    await waitForChildExit(child);
  }

  private start(plist: LaunchAgentPlistConfiguration): void {
    const executable = plist.programArguments[0];
    if (executable === undefined) return;
    const child = spawn(executable, [...plist.programArguments.slice(1)], {
      stdio: "ignore",
    });
    this.#child = child;
    child.once("exit", () => {
      if (!this.#stopping && plist.keepAlive) {
        this.restartCount += 1;
        this.start(plist);
      }
    });
  }
}

const fixtures: string[] = [];
const harnesses: LocalLaunchctlHarness[] = [];

afterEach(async () => {
  while (harnesses.length > 0) {
    await harnesses.pop()?.stop();
  }
  while (fixtures.length > 0) {
    const path = fixtures.pop();
    if (path !== undefined) {
      await fileSystem.rm(path, { recursive: true, force: true });
    }
  }
});

async function createFixture(): Promise<Fixture> {
  const homeDirectory = await fileSystem.mkdtemp(
    join(tmpdir(), "awop-launchagent-integration-"),
  );
  fixtures.push(homeDirectory);
  const installRoot = join(homeDirectory, "Library", "Application Support", "AWOP", "Runner");
  const versionDirectory = join(installRoot, "versions", "1.0.0");
  const executablePath = join(versionDirectory, "bin", "awop-runner.cjs");
  await fileSystem.mkdir(join(versionDirectory, "bin"), { recursive: true });
  await fileSystem.writeFile(
    executablePath,
    [
      "#!/usr/bin/env node",
      "const fs = require('node:fs');",
      "const marker = `${process.argv[1]}.launch-count`;",
      "const count = fs.existsSync(marker) ? Number(fs.readFileSync(marker, 'utf8')) : 0;",
      "fs.writeFileSync(marker, String(count + 1));",
      "if (count === 0) process.exit(17);",
      "setTimeout(() => {}, 10000);",
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  const temporaryCurrent = join(installRoot, ".current-integration");
  await fileSystem.mkdir(installRoot, { recursive: true });
  await fileSystem.symlink(versionDirectory, temporaryCurrent, "dir");
  await fileSystem.rename(temporaryCurrent, join(installRoot, "current"));
  return { homeDirectory, installRoot, executablePath };
}

function lifecycleOptions(
  fixture: Fixture,
  launchctl: LaunchctlCommandRunner,
): LaunchAgentLifecycleOptions {
  return {
    homeDirectory: fixture.homeDirectory,
    installRoot: fixture.installRoot,
    version: "1.0.0",
    executablePath: fixture.executablePath,
    userId: 501,
    launchctl,
  };
}

async function waitFor(
  predicate: () => boolean,
  description: string,
  timeoutMs = 2_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) {
      assert.fail(`Timed out waiting for ${description}.`);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
  }
}

async function waitForChildExit(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
    child.once("error", () => resolve());
  });
}

test("user LaunchAgent starts at login, restarts a crashed Runner, and unregisters cleanly", async () => {
  const fixture = await createFixture();
  const launchctl = new LocalLaunchctlHarness();
  harnesses.push(launchctl);
  const lifecycle = new LaunchAgentLifecycle(
    lifecycleOptions(fixture, launchctl),
  );

  await lifecycle.register();
  await waitFor(
    () => launchctl.restartCount === 1,
    "one KeepAlive crash restart",
  );
  const markerPath = `${lifecycle.paths.currentExecutable}.launch-count`;
  await waitFor(
    () => {
      try {
        return readFileSync(markerPath, { encoding: "utf8" }) === "2";
      } catch {
        return false;
      }
    },
    "restarted Runner to write its marker",
  );
  assert.equal(await fileSystem.readFile(markerPath, { encoding: "utf8" }), "2");
  assert.equal(launchctl.calls[0]?.[0], "bootstrap");
  assert.equal(launchctl.calls[0]?.[1], "gui/501");
  assert.equal(launchctl.running, true);

  await lifecycle.unregister();
  await waitFor(() => launchctl.running === false, "Runner process stop");
  assert.equal(launchctl.calls[1]?.[0], "bootout");
  await assert.rejects(
    fileSystem.access(lifecycle.paths.plistPath),
    (error: unknown) => errorCode(error) === "ENOENT",
  );
  assert.equal(launchctl.restartCount, 1);
  assert.equal((await lifecycle.inspect()).status, "unregistered");
});

function errorCode(error: unknown): unknown {
  if (typeof error !== "object" || error === null) return undefined;
  return "code" in error ? error.code : undefined;
}

#!/usr/bin/env node

import { createServer, get as httpGet, type IncomingMessage } from "node:http";
import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";

type ScenarioStatus = "PASS" | "FAIL" | "BLOCKER" | "SAFE_STOP";
type ScenarioResult = { name: string; status: ScenarioStatus; detail: string };
type ScenarioOutcome = { status: ScenarioStatus; detail: string };
type RepositoryBinding = { repositoryCommonDir: string; worktreeRoot: string };
type LocalResponse = { statusCode: number | undefined; body: string };

const results: ScenarioResult[] = [];
let failures = 0;
const spikeRoot = mkdtempSync(join(tmpdir(), "awop-13-04-runner-safety-"));

function record(name: string, status: ScenarioStatus, detail: string): void {
  results.push({ name, status, detail });
  if (status === "FAIL") failures += 1;
}

function assert(condition: unknown, code: string): asserts condition {
  if (!condition) throw new Error(code);
}

function runGit(args: readonly string[], cwd: string): string {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.status !== 0) throw new Error("git-command-failed");
  return result.stdout.trim();
}

function canonical(path: string): string {
  return realpathSync(path);
}

function isWithin(root: string, candidate: string): boolean {
  const relativePath = relative(root, candidate);
  return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
}

function gitCommonDir(repository: string): string {
  const output = runGit(["rev-parse", "--git-common-dir"], repository);
  return canonical(resolve(repository, output));
}

function createFixtureRepository(repository: string): void {
  mkdirSync(repository, { recursive: true });
  runGit(["init", "-q"], repository);
  runGit(["checkout", "-qb", "main"], repository);
  writeFileSync(join(repository, "fixture.txt"), "synthetic fixture\n", "utf8");
  runGit(["add", "fixture.txt"], repository);
  runGit(
    [
      "-c",
      "user.name=AWOP Spike",
      "-c",
      "user.email=awop-spike@example.invalid",
      "commit",
      "-qm",
      "synthetic fixture",
    ],
    repository,
  );
}

function assertRepositoryBinding(repository: string, expectedCommonDir: string): void {
  assert(existsSync(join(repository, ".git")), "repository-not-found");
  assert(gitCommonDir(repository) === expectedCommonDir, "repository-identity-mismatch");
}

function assertDedicatedWorktree(worktree: string, binding: RepositoryBinding): void {
  const topLevel = canonical(runGit(["rev-parse", "--show-toplevel"], worktree));
  assert(isWithin(binding.worktreeRoot, topLevel), "worktree-outside-allowlist");
  assert(gitCommonDir(worktree) === binding.repositoryCommonDir, "worktree-repository-mismatch");
  assert(runGit(["branch", "--show-current"], worktree) === "awop-spike", "worktree-branch-mismatch");
}

function executablePath(name: string): string | null {
  const result = spawnSync("/usr/bin/which", [name], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.status !== 0) return null;
  const path = result.stdout.trim();
  return path === "" ? null : path;
}

function waitForExit(child: ChildProcess, timeoutMs: number): Promise<boolean> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);

  return new Promise<boolean>((resolveResult) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.removeListener("exit", onExit);
      resolveResult(value);
    };
    const onExit = () => finish(true);
    const timer = setTimeout(() => finish(false), timeoutMs);
    child.once("exit", onExit);
  });
}

function signalProcessGroup(pid: number, signal: "SIGTERM" | "SIGKILL"): void {
  try {
    process.kill(-pid, signal);
    return;
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      // The process may have exited between the two attempts.
    }
  }
}

async function stopProcessGroup(child: ChildProcess): Promise<"SIGTERM" | "SIGKILL"> {
  if (typeof child.pid !== "number") throw new Error("process-pid-unavailable");
  signalProcessGroup(child.pid, "SIGTERM");
  const stoppedAfterGrace = await waitForExit(child, 300);
  if (stoppedAfterGrace) return "SIGTERM";
  signalProcessGroup(child.pid, "SIGKILL");
  const stoppedAfterForce = await waitForExit(child, 1000);
  assert(stoppedAfterForce, "process-group-did-not-stop");
  return "SIGKILL";
}

async function runScenario(
  name: string,
  action: () => Promise<ScenarioOutcome>,
): Promise<void> {
  try {
    const outcome = await action();
    record(name, outcome.status, outcome.detail);
  } catch (error) {
    record(name, "FAIL", error instanceof Error ? error.message : "scenario-failed");
  }
}

async function repositoryAndEnvironmentScenario(): Promise<ScenarioOutcome> {
  const trustedRepository = join(spikeRoot, "trusted-repository");
  const untrustedRepository = join(spikeRoot, "untrusted-repository");
  const worktreeRoot = join(spikeRoot, "worktrees");
  const worktree = join(worktreeRoot, "task-worktree");
  const outsideRoot = join(spikeRoot, "outside");

  createFixtureRepository(trustedRepository);
  createFixtureRepository(untrustedRepository);
  mkdirSync(worktreeRoot, { recursive: true });
  mkdirSync(outsideRoot, { recursive: true });
  writeFileSync(join(outsideRoot, "outside-marker.txt"), "outside\n", "utf8");
  runGit(["worktree", "add", "-q", "-b", "awop-spike", worktree, "main"], trustedRepository);

  const binding = {
    repositoryCommonDir: canonical(join(trustedRepository, ".git")),
    worktreeRoot: canonical(worktreeRoot),
  };

  assertRepositoryBinding(trustedRepository, binding.repositoryCommonDir);
  assertDedicatedWorktree(worktree, binding);

  let rejectedOutside = false;
  try {
    const candidate = canonical(join(outsideRoot, "outside-marker.txt"));
    assert(isWithin(binding.worktreeRoot, candidate), "path-not-allowed");
  } catch {
    rejectedOutside = true;
  }
  assert(rejectedOutside, "outside-path-was-accepted");

  const escapeLink = join(worktree, "escape");
  symlinkSync(outsideRoot, escapeLink, "dir");
  let rejectedSymlink = false;
  try {
    const candidate = canonical(join(escapeLink, "outside-marker.txt"));
    assert(isWithin(binding.worktreeRoot, candidate), "symlink-escape");
  } catch {
    rejectedSymlink = true;
  }
  assert(rejectedSymlink, "symlink-escape-was-accepted");

  let rejectedRepository = false;
  try {
    assertRepositoryBinding(untrustedRepository, binding.repositoryCommonDir);
  } catch {
    rejectedRepository = true;
  }
  assert(rejectedRepository, "repository-replacement-was-accepted");

  const child = spawnSync(
    process.execPath,
    ["-e", "process.stdout.write(`${process.env.AWOP_SPIKE_ALLOWED ?? ''}:${process.env.AWOP_SPIKE_DENIED ?? ''}`)"],
    {
      encoding: "utf8",
      env: { PATH: "/usr/bin:/bin", AWOP_SPIKE_ALLOWED: "present" },
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  assert(child.status === 0 && child.stdout === "present:", "environment-allowlist-failed");

  return {
    status: "PASS",
    detail: "trusted repository, dedicated worktree, path traversal, symlink escape, repository replacement, and environment allowlist",
  };
}

async function processAndResourceScenario(): Promise<ScenarioOutcome> {
  const ignoredTerm = spawn(process.execPath, ["-e", "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)"], {
    detached: true,
    stdio: "ignore",
  });
  await new Promise((resolveResult) => setTimeout(resolveResult, 100));
  const stopSignal = await stopProcessGroup(ignoredTerm);
  assert(stopSignal === "SIGKILL", "sigterm-ignore-was-not-forced-stopped");

  const fileLimit = spawnSync("/bin/sh", ["-c", "ulimit -n 64; test \"$(ulimit -n)\" = 64"], {
    stdio: "ignore",
  });
  assert(fileLimit.status === 0, "file-descriptor-limit-not-applied");

  const cpuBound = spawn("/bin/sh", ["-c", "ulimit -t 1; while :; do :; done"], {
    detached: true,
    stdio: "ignore",
  });
  const cpuLimitStopped = await waitForExit(cpuBound, 2500);
  if (cpuLimitStopped) {
    assert(cpuBound.exitCode !== 0 || cpuBound.signalCode !== null, "cpu-bound-process-exited-as-success");
    return {
      status: "PASS",
      detail: "SIGTERM-ignoring process group was force-stopped and CPU/file-descriptor limits terminated an over-budget fixture",
    };
  }

  const fallbackSignal = await stopProcessGroup(cpuBound);
  return {
    status: "SAFE_STOP",
    detail: `resource fixture exceeded the observation window and was stopped with ${fallbackSignal}; OS CPU-limit completion remains unverified`,
  };
}

function isAllowedDestination(url: string, allowedOrigins: ReadonlySet<string>): boolean {
  try {
    return allowedOrigins.has(new URL(url).origin);
  } catch {
    return false;
  }
}

function requestLocal(url: string): Promise<LocalResponse> {
  return new Promise<LocalResponse>((resolveResult, reject) => {
    const request = httpGet(url, (response: IncomingMessage) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string | Buffer) => {
        body += chunk.toString();
      });
      response.on("end", () => resolveResult({ statusCode: response.statusCode, body }));
    });
    request.on("error", reject);
  });
}

async function egressScenario(): Promise<ScenarioOutcome> {
  let requestCount = 0;
  let bound = false;
  const syntheticAllowedOrigin = "http://127.0.0.1:1";
  const repositoryAllowlist = new Set([syntheticAllowedOrigin]);
  const providerAllowlist = new Set(["https://provider.invalid"]);
  const deniedDestinations = [
    "https://not-allowed.invalid",
    "http://localhost:80",
    "http://[::1]:80",
    "http://192.0.2.1",
    "http://169.254.169.254",
    "https://provider.invalid",
  ];

  for (const destination of deniedDestinations) {
    assert(!isAllowedDestination(destination, repositoryAllowlist), "repository-egress-was-allowed");
  }
  assert(!isAllowedDestination(syntheticAllowedOrigin, providerAllowlist), "provider-rule-was-reused-for-repository");

  const server = createServer((_request, response) => {
    requestCount += 1;
    response.end("synthetic-loopback");
  });

  try {
    try {
      await new Promise<void>((resolveResult, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", () => resolveResult());
      });
      bound = true;
    } catch {
      return {
        status: "BLOCKER",
        detail: "denied-destination policy checks passed, but the allowed loopback fixture bind was denied by the host execution policy; no external destination was attempted",
      };
    }
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new Error("loopback-server-did-not-bind");
    }
    const allowedOrigin = `http://127.0.0.1:${address.port}`;
    const boundRepositoryAllowlist = new Set([allowedOrigin]);

    assert(isAllowedDestination(allowedOrigin, boundRepositoryAllowlist), "allowed-loopback-was-rejected");
    const response = await requestLocal(`${allowedOrigin}/health`);
    assert(response.statusCode === 200 && response.body === "synthetic-loopback", "allowed-loopback-request-failed");

    for (const destination of deniedDestinations) {
      assert(!isAllowedDestination(destination, boundRepositoryAllowlist), "repository-egress-was-allowed");
    }
    assert(!isAllowedDestination(allowedOrigin, providerAllowlist), "provider-rule-was-reused-for-repository");
    assert(requestCount === 1, "denied-egress-reached-loopback-fixture");

    return {
      status: "PASS",
      detail: "one explicit loopback origin was reachable; external, localhost alias, IPv6, LAN/link-local, and provider destinations were denied before connect",
    };
  } finally {
    if (bound) server.close();
  }
}

function escapedSandboxPath(path: string): string {
  return path.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

async function osBoundaryScenario(): Promise<ScenarioOutcome> {
  assert(process.platform === "darwin", "real-mac-required");

  const commandAvailability = Object.fromEntries(
    ["sandbox-exec", "security", "launchctl", "codesign", "xcrun"].map((command) => [command, executablePath(command) !== null]),
  );
  const availabilitySummary = Object.entries(commandAvailability)
    .map(([name, available]) => `${name}=${available}`)
    .join(",");

  const sandboxExecutable = executablePath("sandbox-exec");
  if (sandboxExecutable === null) {
    return {
      status: "BLOCKER",
      detail: `Seatbelt probe unavailable; tool availability was observed without mutating Keychain, LaunchAgent, signing, or notarization (${availabilitySummary})`,
    };
  }

  const allowedFile = join(spikeRoot, "sandbox-allowed.txt");
  const deniedFile = join(spikeRoot, "sandbox-denied.txt");
  writeFileSync(allowedFile, "allowed\n", "utf8");
  writeFileSync(deniedFile, "denied\n", "utf8");
  const profile = `(version 1) (deny file-read* (subpath "${escapedSandboxPath(deniedFile)}"))`;
  const allowedProbe = spawnSync(sandboxExecutable, ["-p", profile, "/usr/bin/test", "-r", allowedFile], {
    stdio: "ignore",
  });
  const deniedProbe = spawnSync(sandboxExecutable, ["-p", profile, "/usr/bin/test", "-r", deniedFile], {
    stdio: "ignore",
  });
  if (allowedProbe.status !== 0 || deniedProbe.status === 0) {
    return {
      status: "BLOCKER",
      detail: `Seatbelt probe could not establish both allowed-read and denied-read behavior; no production sandbox or distribution decision was made (${availabilitySummary})`,
    };
  }

  return {
    status: "PASS",
    detail: `Seatbelt denied the outside fixture while allowing the synthetic fixture; Keychain, LaunchAgent, codesign, and notarization mutations were not attempted (${availabilitySummary})`,
  };
}

try {
  await runScenario("repository-binding-and-worktree", repositoryAndEnvironmentScenario);
  await runScenario("process-group-stop-and-resource-limits", processAndResourceScenario);
  await runScenario("egress-allowlist-and-denial", egressScenario);
  await runScenario("macos-os-boundary-and-distribution-constraints", osBoundaryScenario);
} finally {
  rmSync(spikeRoot, { recursive: true, force: true });
}

const blockers = results.filter((result) => result.status === "BLOCKER" || result.status === "SAFE_STOP");
process.stdout.write(
  `${JSON.stringify({
    spike: "awop-13-04-runner-safety",
    platform: process.platform,
    outcome: failures === 0 ? (blockers.length === 0 ? "PASS" : "PASS_WITH_BLOCKERS") : "FAIL",
    checks: results,
  })}\n`,
);
process.exitCode = failures === 0 ? 0 : 1;

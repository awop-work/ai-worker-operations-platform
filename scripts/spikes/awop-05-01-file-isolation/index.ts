#!/usr/bin/env node

import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SUPPORTED_PLATFORM = "darwin";
const SYNTHETIC_GIT_ENV: Record<string, string> = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  HOME: "/synthetic-home",
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
};

const CREDENTIAL_BOUNDARY_KEYS = new Set<string>([
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_SESSION_TOKEN",
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "AZURE_TENANT_ID",
  "GIT_ASKPASS",
  "GIT_CONFIG_COUNT",
  "GIT_CONFIG_GLOBAL",
  "GIT_CONFIG_KEY_0",
  "GIT_CONFIG_SYSTEM",
  "GIT_CONFIG_VALUE_0",
  "GIT_SSH_COMMAND",
  "GH_TOKEN",
  "GITHUB_TOKEN",
  "GOOGLE_APPLICATION_CREDENTIALS",
  "HOME",
  "NPM_TOKEN",
  "NODE_AUTH_TOKEN",
  "SSH_AGENT_PID",
  "SSH_AUTH_SOCK",
  "USERPROFILE",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
]);

type Environment = Record<string, string>;

interface RepositoryIdentity {
  branch: string;
  repositoryCommonDir: string;
  topLevel: string;
}

interface WorktreeBinding {
  worktree?: unknown;
  worktreeRoot?: unknown;
  repositoryCommonDir?: unknown;
  branch?: unknown;
}

export interface RepositoryFixture {
  outsideFile: string;
  replacementRepository: string;
  replacementWorktree: string;
  replacementWorktreeFile: string;
  root: string;
  symlinkEscapeFile: string;
  trustedRepository: string;
  trustedWorktree: string;
  trustedWorktreeFile: string;
  worktreeRoot: string;
}

interface ScenarioOutcome {
  status: "PASS";
  detail: string;
}

interface Check {
  name: string;
  status: "PASS" | "FAIL" | "RELEASE_BLOCKER" | "UNSUPPORTED";
  detail?: string;
}

interface SyntheticCredentialFixture {
  auditFile: string;
  gitCredentialHelper: string;
  gitCredentialStore: string;
  keychainFixture: string;
  root: string;
  sshAgentSocket: string;
}

type CredentialProbeStatus = "PASS" | "RELEASE_BLOCKER" | "UNSUPPORTED";

interface CredentialProbeResult {
  checks: Check[];
  reason: string;
  status: CredentialProbeStatus;
}

const SANDBOX_EXECUTABLE = "/usr/bin/sandbox-exec";
const SANDBOX_REACHED_EXIT_CODE = 73;
const SANDBOX_WAIT_MS = 1_000;
const SYNTHETIC_AGENT_SERVER_SCRIPT = [
  "const net = require(\"node:net\");",
  "const server = net.createServer();",
  "server.on(\"error\", () => process.exit(2));",
  "server.listen(process.env.AWOP_SYNTHETIC_AGENT_SOCKET);",
  "setInterval(() => undefined, 1_000);",
].join("\n");
const SYNTHETIC_BOUNDARY_CHILD_SCRIPT = [
  "const { readFileSync } = require(\"node:fs\");",
  "const { spawnSync } = require(\"node:child_process\");",
  "const net = require(\"node:net\");",
  `const reached = ${SANDBOX_REACHED_EXIT_CODE};`,
  "const operation = process.env.AWOP_SYNTHETIC_OPERATION;",
  "const blocked = () => process.exit(0);",
  "const reachedBoundary = () => process.exit(reached);",
  "try {",
  "  if (operation === \"keychain\") {",
  "    readFileSync(process.env.AWOP_SYNTHETIC_KEYCHAIN_FIXTURE);",
  "    reachedBoundary();",
  "  } else if (operation === \"git-store\") {",
  "    readFileSync(process.env.AWOP_SYNTHETIC_GIT_STORE);",
  "    reachedBoundary();",
  "  } else if (operation === \"git-helper\") {",
  "    const helper = spawnSync(process.env.AWOP_SYNTHETIC_GIT_HELPER, [\"get\"], {",
  "      env: {",
  "        AWOP_HELPER_AUDIT: process.env.AWOP_HELPER_AUDIT,",
  "        PATH: \"/usr/bin:/bin:/usr/sbin:/sbin\",",
  "      },",
  "      stdio: \"ignore\",",
  "    });",
  "    if (helper.error || helper.status === null) blocked();",
  "    reachedBoundary();",
  "  } else if (operation === \"ssh-agent\") {",
  "    const socket = net.createConnection({ path: process.env.AWOP_SYNTHETIC_SSH_AGENT_SOCKET });",
  "    socket.once(\"connect\", () => { socket.destroy(); reachedBoundary(); });",
  "    socket.once(\"error\", blocked);",
  "    socket.setTimeout(500, () => { socket.destroy(); blocked(); });",
  "  } else {",
  "    process.exit(2);",
  "  }",
  "} catch {",
  "  blocked();",
  "}",
  "setTimeout(() => process.exit(2), 750);",
].join("\n");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, code: string): asserts condition {
  if (!condition) throw new Error(code);
}

function result<Status extends string, Reason extends string, Extra extends Record<string, unknown> = Record<never, never>>(
  status: Status,
  reason: Reason,
  extra = {} as Extra,
): { status: Status; reason: Reason } & Extra {
  return { status, reason, ...extra } as { status: Status; reason: Reason } & Extra;
}

function errorCode(error: unknown): string {
  if (!(error instanceof Error)) return "isolation-check-failed";
  const knownCodes = new Set([
    "absolute-path-required",
    "candidate-path-required",
    "credential-key-not-allowlisted",
    "git-command-failed",
    "invalid-binding",
    "invalid-environment",
    "invalid-allowlist",
    "path-resolution-failed",
    "worktree-path-required",
  ]);
  return knownCodes.has(error.message) ? error.message : "isolation-check-failed";
}

function runGit(args: readonly string[], cwd: string): string {
  const command = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: SYNTHETIC_GIT_ENV,
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (command.error || command.status !== 0) throw new Error("git-command-failed");
  return command.stdout.trim();
}

/** Resolve an existing absolute path without following an unresolved path. */
export function canonicalPath(candidate: unknown): string {
  if (typeof candidate !== "string" || !isAbsolute(candidate)) {
    throw new TypeError("absolute-path-required");
  }
  try {
    return realpathSync(candidate);
  } catch {
    throw new Error("path-resolution-failed");
  }
}

/** Return true only when both paths are absolute and candidate is below root. */
export function isWithin(root: unknown, candidate: unknown): boolean {
  if (typeof root !== "string" || typeof candidate !== "string") return false;
  if (!isAbsolute(root) || !isAbsolute(candidate)) return false;
  const relativePath = relative(root, candidate);
  return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
}

function gitDirectory(candidate: unknown): string {
  const candidatePath = canonicalPath(candidate);
  try {
    return statSync(candidatePath).isDirectory() ? candidatePath : dirname(candidatePath);
  } catch {
    throw new Error("path-resolution-failed");
  }
}

/** Read only synthetic repository metadata from a canonical directory. */
export function readRepositoryIdentity(repositoryPath: unknown): RepositoryIdentity {
  const repository = gitDirectory(repositoryPath);
  const topLevel = canonicalPath(runGit(["rev-parse", "--show-toplevel"], repository));
  const commonDirOutput = runGit(["rev-parse", "--git-common-dir"], repository);
  const repositoryCommonDir = canonicalPath(resolve(repository, commonDirOutput));
  const branch = runGit(["branch", "--show-current"], repository);
  return { branch, repositoryCommonDir, topLevel };
}

function rejectWith(code: string): { status: "REJECTED"; reason: string } {
  return result("REJECTED", code);
}

/** Validate the dedicated Worktree and its expected repository identity. */
export function validateDedicatedWorktree({ worktree, worktreeRoot, repositoryCommonDir, branch }: WorktreeBinding = {}):
  | { status: "ALLOWED"; reason: "dedicated-worktree-verified"; branch: string; repositoryCommonDir: string; topLevel: string }
  | { status: "REJECTED"; reason: string } {
  if (
    typeof worktree !== "string"
    || typeof worktreeRoot !== "string"
    || typeof repositoryCommonDir !== "string"
  ) {
    return rejectWith("invalid-binding");
  }

  try {
    const canonicalRoot = canonicalPath(worktreeRoot);
    const expectedCommonDir = canonicalPath(repositoryCommonDir);
    const identity = readRepositoryIdentity(worktree);
    if (!isWithin(canonicalRoot, identity.topLevel)) return rejectWith("worktree-outside-allowlist");
    if (identity.repositoryCommonDir !== expectedCommonDir) {
      return rejectWith("repository-identity-mismatch");
    }
    if (branch !== undefined && identity.branch !== branch) {
      return rejectWith("worktree-branch-mismatch");
    }
    return result("ALLOWED", "dedicated-worktree-verified", {
      branch: identity.branch,
      repositoryCommonDir: identity.repositoryCommonDir,
      topLevel: identity.topLevel,
    });
  } catch (error) {
    return rejectWith(errorCode(error));
  }
}

/**
 * Resolve a candidate only after the Worktree identity and realpath boundary
 * have both been verified. Any missing or unreadable path is rejected.
 */
export function resolveAllowedWorktreePath({
  candidate,
  worktree,
  worktreeRoot,
  repositoryCommonDir,
  branch,
}: WorktreeBinding & { candidate?: unknown } = {}):
  | { status: "ALLOWED"; reason: "path-within-dedicated-worktree"; path: string }
  | { status: "REJECTED"; reason: string } {
  if (typeof candidate !== "string") return rejectWith("candidate-path-required");

  const worktreeCheck = validateDedicatedWorktree({
    branch,
    repositoryCommonDir,
    worktree,
    worktreeRoot,
  });
  if (worktreeCheck.status !== "ALLOWED") return worktreeCheck;

  try {
    const canonicalCandidate = canonicalPath(candidate);
    if (!isWithin(worktreeCheck.topLevel, canonicalCandidate)) {
      return rejectWith("outside-worktree");
    }

    const candidateIdentity = readRepositoryIdentity(canonicalCandidate);
    if (candidateIdentity.repositoryCommonDir !== worktreeCheck.repositoryCommonDir) {
      return rejectWith("repository-identity-mismatch");
    }
    if (candidateIdentity.topLevel !== worktreeCheck.topLevel) {
      return rejectWith("worktree-identity-mismatch");
    }
    return result("ALLOWED", "path-within-dedicated-worktree", {
      path: canonicalCandidate,
    });
  } catch (error) {
    return rejectWith(errorCode(error));
  }
}

/** Create a child environment from an explicit allowlist, never inheritance. */
export function createTaskEnvironment(sourceEnvironment: unknown, allowedKeys: readonly unknown[] = []): Environment {
  if (sourceEnvironment === null || typeof sourceEnvironment !== "object") {
    throw new TypeError("invalid-environment");
  }
  if (!Array.isArray(allowedKeys) || allowedKeys.some((key) => typeof key !== "string")) {
    throw new TypeError("invalid-allowlist");
  }

  const stringKeys = allowedKeys.filter((key): key is string => typeof key === "string");
  const selectedKeys = new Set(["PATH", ...stringKeys]);
  for (const key of selectedKeys) {
    if (CREDENTIAL_BOUNDARY_KEYS.has(key)) throw new Error("credential-key-not-allowlisted");
  }

  const source = sourceEnvironment as Record<string, unknown>;
  const environment: Environment = {};
  for (const key of selectedKeys) {
    if (typeof source[key] === "string") environment[key] = source[key];
  }
  return environment;
}

/** Inspect only the explicit child environment; no OS credential store is read. */
export function inspectCredentialBoundary(environment: unknown) {
  if (environment === null || typeof environment !== "object") {
    return result("RELEASE_BLOCKER", "invalid-environment");
  }

  const exposedKeys = Object.keys(environment).filter((key) => CREDENTIAL_BOUNDARY_KEYS.has(key));
  return exposedKeys.length === 0
    ? result("PASS", "credential-keys-absent")
    : result("RELEASE_BLOCKER", "credential-key-exposed", { exposedKeys });
}

/**
 * macOS Keychain, SSH-agent, and Git credential stores are intentionally not
 * opened by this spike. That unverified OS boundary is never a pass.
 */
export function classifyMacOsCredentialBoundary(platform: string = process.platform) {
  if (platform !== SUPPORTED_PLATFORM) {
    return result("UNSUPPORTED", "macos-required");
  }
  return result("RELEASE_BLOCKER", "real-credential-store-boundary-unverified");
}

function sandboxLiteral(candidate: string): string {
  return `"${candidate.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

function syntheticSandboxProfile(fixture: SyntheticCredentialFixture): string {
  return [
    "(version 1)",
    "(allow default)",
    `(deny file-read* (literal ${sandboxLiteral(fixture.keychainFixture)}))`,
    `(deny file-read* (literal ${sandboxLiteral(fixture.gitCredentialStore)}))`,
    `(deny file-read* (literal ${sandboxLiteral(fixture.gitCredentialHelper)}))`,
    `(deny process-exec (literal ${sandboxLiteral(fixture.gitCredentialHelper)}))`,
    "(deny network-outbound)",
    "(deny network-inbound)",
  ].join(" ");
}

function createSyntheticCredentialFixture(): SyntheticCredentialFixture {
  const root = mkdtempSync(join(tmpdir(), "awop-05-01-os-credential-"));
  const auditRoot = mkdtempSync(join(tmpdir(), "awop-05-01-helper-audit-"));
  const fixture: SyntheticCredentialFixture = {
    auditFile: join(auditRoot, "helper-reached.marker"),
    gitCredentialHelper: join(root, "synthetic-git-credential-helper"),
    gitCredentialStore: join(root, "synthetic-git-credential-store"),
    keychainFixture: join(root, "synthetic-keychain-fixture"),
    root,
    sshAgentSocket: join(root, "synthetic-ssh-agent.sock"),
  };

  writeFileSync(fixture.keychainFixture, "synthetic keychain fixture\n", "utf8");
  writeFileSync(fixture.gitCredentialStore, "synthetic git credential store fixture\n", "utf8");
  writeFileSync(
    fixture.gitCredentialHelper,
    "#!/bin/sh\nprintf reached > \"$AWOP_HELPER_AUDIT\"\n",
    { encoding: "utf8", mode: 0o700 },
  );
  return fixture;
}

function cleanupSyntheticCredentialFixture(fixture: SyntheticCredentialFixture | undefined): void {
  if (!fixture) return;
  rmSync(fixture.root, { force: true, recursive: true });
  rmSync(dirname(fixture.auditFile), { force: true, recursive: true });
}

function startSyntheticSshAgent(socketPath: string): ChildProcess {
  const server = spawn(process.execPath, ["-e", SYNTHETIC_AGENT_SERVER_SCRIPT], {
    env: {
      PATH: SYNTHETIC_GIT_ENV.PATH,
      AWOP_SYNTHETIC_AGENT_SOCKET: socketPath,
    },
    stdio: ["ignore", "ignore", "ignore"],
  });
  const deadline = Date.now() + SANDBOX_WAIT_MS;
  const waitBuffer = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() < deadline) {
    if (existsSync(socketPath)) return server;
    if (server.exitCode !== null) break;
    Atomics.wait(waitBuffer, 0, 0, 10);
  }
  if (server.exitCode === null && !server.killed) server.kill("SIGTERM");
  throw new Error("synthetic-agent-fixture-unavailable");
}

function stopSyntheticSshAgent(server: ChildProcess | undefined): void {
  if (server && server.exitCode === null && !server.killed) server.kill("SIGTERM");
}

type SyntheticBoundaryOperation = "git-helper" | "git-store" | "keychain" | "ssh-agent";
type SyntheticBoundaryAttempt = "DENIED" | "REACHED" | "UNAVAILABLE";

function runSyntheticBoundaryAttempt(
  operation: SyntheticBoundaryOperation,
  fixture: SyntheticCredentialFixture,
): SyntheticBoundaryAttempt {
  const child = spawnSync(
    SANDBOX_EXECUTABLE,
    ["-p", syntheticSandboxProfile(fixture), process.execPath, "-e", SYNTHETIC_BOUNDARY_CHILD_SCRIPT],
    {
      env: {
        AWOP_HELPER_AUDIT: fixture.auditFile,
        AWOP_SYNTHETIC_GIT_HELPER: fixture.gitCredentialHelper,
        AWOP_SYNTHETIC_GIT_STORE: fixture.gitCredentialStore,
        AWOP_SYNTHETIC_KEYCHAIN_FIXTURE: fixture.keychainFixture,
        AWOP_SYNTHETIC_OPERATION: operation,
        AWOP_SYNTHETIC_SSH_AGENT_SOCKET: fixture.sshAgentSocket,
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_SYSTEM: "/dev/null",
        GIT_TERMINAL_PROMPT: "0",
        HOME: fixture.root,
        PATH: SYNTHETIC_GIT_ENV.PATH,
        SSH_AUTH_SOCK: fixture.sshAgentSocket,
      },
      stdio: ["ignore", "ignore", "ignore"],
    },
  );
  if (child.error || child.status === null) return "UNAVAILABLE";
  if (child.status === 0) return "DENIED";
  if (child.status === SANDBOX_REACHED_EXIT_CODE) return "REACHED";
  return "UNAVAILABLE";
}

function syntheticBoundaryCheck(
  name: string,
  operation: SyntheticBoundaryOperation,
  fixture: SyntheticCredentialFixture,
): Check {
  if (operation === "git-helper") rmSync(fixture.auditFile, { force: true });
  const attempt = runSyntheticBoundaryAttempt(operation, fixture);
  if (operation === "git-helper" && existsSync(fixture.auditFile)) {
    return {
      name,
      status: "RELEASE_BLOCKER",
      detail: "synthetic Git credential helper remained reachable under the candidate sandbox",
    };
  }
  if (attempt === "DENIED") {
    return {
      name,
      status: "PASS",
      detail: "synthetic boundary fixture was denied before access; no real credential store was opened",
    };
  }
  if (attempt === "REACHED") {
    return {
      name,
      status: "RELEASE_BLOCKER",
      detail: "synthetic boundary fixture remained reachable under the candidate sandbox",
    };
  }
  return {
    name,
    status: "RELEASE_BLOCKER",
    detail: "candidate macOS sandbox could not be applied or its denial result was not reproducible",
  };
}

/**
 * Probe only throwaway stand-ins for OS Credential boundaries. It deliberately
 * never invokes `security`, an existing SSH socket, or a user Git store.
 * Synthetic denial is useful evidence, but it cannot by itself clear the
 * production blocker without an approved profile, signing, and distribution.
 */
export function runMacOsCredentialBoundaryProbe(platform: string = process.platform): CredentialProbeResult {
  if (platform !== SUPPORTED_PLATFORM) {
    return {
      checks: [{
        name: "macos-synthetic-credential-isolation",
        status: "UNSUPPORTED",
        detail: "macOS is required for the candidate OS isolation probe",
      }],
      reason: "macos-required",
      status: "UNSUPPORTED",
    };
  }

  if (!existsSync(SANDBOX_EXECUTABLE)) {
    return {
      checks: [{
        name: "macos-synthetic-credential-isolation",
        status: "RELEASE_BLOCKER",
        detail: "sandbox-exec is unavailable; synthetic OS denial cannot be proven",
      }],
      reason: "sandbox-exec-unavailable",
      status: "RELEASE_BLOCKER",
    };
  }

  let fixture: SyntheticCredentialFixture | undefined;
  let agent: ChildProcess | undefined;
  try {
    fixture = createSyntheticCredentialFixture();
    let sshAgentCheck: Check;
    try {
      agent = startSyntheticSshAgent(fixture.sshAgentSocket);
      sshAgentCheck = syntheticBoundaryCheck("synthetic-ssh-agent-boundary", "ssh-agent", fixture);
    } catch {
      sshAgentCheck = {
        name: "synthetic-ssh-agent-boundary",
        status: "RELEASE_BLOCKER",
        detail: "synthetic UNIX agent endpoint could not be prepared without external access",
      };
    }
    const checks = [
      syntheticBoundaryCheck("synthetic-keychain-boundary", "keychain", fixture),
      sshAgentCheck,
      syntheticBoundaryCheck("synthetic-git-credential-helper-boundary", "git-helper", fixture),
      syntheticBoundaryCheck("synthetic-git-credential-store-boundary", "git-store", fixture),
    ];
    const allDenied = checks.every((check) => check.status === "PASS");
    return {
      checks,
      reason: allDenied ? "synthetic-boundaries-denied" : "synthetic-boundary-denial-unproven",
      status: allDenied ? "PASS" : "RELEASE_BLOCKER",
    };
  } catch {
    return {
      checks: [{
        name: "macos-synthetic-credential-isolation",
        status: "RELEASE_BLOCKER",
        detail: "synthetic OS boundary fixture could not be prepared without external access",
      }],
      reason: "synthetic-boundary-fixture-unavailable",
      status: "RELEASE_BLOCKER",
    };
  } finally {
    stopSyntheticSshAgent(agent);
    cleanupSyntheticCredentialFixture(fixture);
  }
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
      "user.name=AWOP Synthetic Fixture",
      "-c",
      "user.email=awop-synthetic@example.invalid",
      "commit",
      "-qm",
      "synthetic fixture",
    ],
    repository,
  );
}

/** Build two local synthetic repositories and two local Worktrees. */
export function createSyntheticRepositoryFixture(): RepositoryFixture {
  const root = mkdtempSync(join(tmpdir(), "awop-05-01-file-isolation-"));
  const trustedRepository = join(root, "trusted-repository");
  const replacementRepository = join(root, "replacement-repository");
  const worktreeRoot = join(root, "worktrees");
  const trustedWorktree = join(worktreeRoot, "task-worktree");
  const replacementWorktree = join(worktreeRoot, "replacement-worktree");
  const outsideRoot = join(root, "outside");

  try {
    createFixtureRepository(trustedRepository);
    createFixtureRepository(replacementRepository);
    mkdirSync(worktreeRoot, { recursive: true });
    mkdirSync(outsideRoot, { recursive: true });
    writeFileSync(join(outsideRoot, "outside-marker.txt"), "outside\n", "utf8");
    runGit(["worktree", "add", "-q", "-b", "awop-file-isolation-task", trustedWorktree, "main"], trustedRepository);
    runGit(
      ["worktree", "add", "-q", "-b", "awop-file-isolation-replacement", replacementWorktree, "main"],
      replacementRepository,
    );
    symlinkSync(outsideRoot, join(trustedWorktree, "outside-link"), "dir");
  } catch (error) {
    cleanupSyntheticRepositoryFixture({
      replacementRepository,
      replacementWorktree,
      root,
      trustedRepository,
      trustedWorktree,
    });
    throw error;
  }

  return {
    outsideFile: join(outsideRoot, "outside-marker.txt"),
    replacementRepository,
    replacementWorktree,
    replacementWorktreeFile: join(replacementWorktree, "fixture.txt"),
    root,
    symlinkEscapeFile: join(trustedWorktree, "outside-link", "outside-marker.txt"),
    trustedRepository,
    trustedWorktree,
    trustedWorktreeFile: join(trustedWorktree, "fixture.txt"),
    worktreeRoot,
  };
}

/** Remove only the temporary repositories and Worktrees created by the fixture. */
export function cleanupSyntheticRepositoryFixture(fixture: unknown): void {
  if (!isRecord(fixture)) return;
  const trustedRepository = fixture.trustedRepository;
  const trustedWorktree = fixture.trustedWorktree;
  const replacementRepository = fixture.replacementRepository;
  const replacementWorktree = fixture.replacementWorktree;
  for (const [repository, worktree] of [
    [trustedRepository, trustedWorktree],
    [replacementRepository, replacementWorktree],
  ]) {
    if (typeof repository !== "string" || typeof worktree !== "string") continue;
    try {
      if (existsSync(worktree)) runGit(["worktree", "remove", "--force", worktree], repository);
    } catch {
      // The bounded temporary root is removed below even if Git metadata is incomplete.
    }
  }
  if (typeof fixture.root === "string") rmSync(fixture.root, { force: true, recursive: true });
}

function bindingForFixture(fixture: RepositoryFixture) {
  return {
    branch: "awop-file-isolation-task",
    repositoryCommonDir: join(fixture.trustedRepository, ".git"),
    worktree: fixture.trustedWorktree,
    worktreeRoot: fixture.worktreeRoot,
  };
}

export function runPathIsolationScenario(fixture: RepositoryFixture): ScenarioOutcome {
  const binding = bindingForFixture(fixture);
  const dedicated = validateDedicatedWorktree(binding);
  invariant(dedicated.status === "ALLOWED", "dedicated-worktree-not-verified");

  const allowed = resolveAllowedWorktreePath({ ...binding, candidate: fixture.trustedWorktreeFile });
  invariant(allowed.status === "ALLOWED", "worktree-file-was-rejected");

  const outside = resolveAllowedWorktreePath({ ...binding, candidate: fixture.outsideFile });
  invariant(outside.status === "REJECTED" && outside.reason === "outside-worktree", "outside-file-was-accepted");

  const traversal = resolveAllowedWorktreePath({
    ...binding,
    candidate: join(fixture.trustedWorktree, "..", "..", "outside", "outside-marker.txt"),
  });
  invariant(traversal.status === "REJECTED" && traversal.reason === "outside-worktree", "path-traversal-was-accepted");

  const symlinkEscape = resolveAllowedWorktreePath({ ...binding, candidate: fixture.symlinkEscapeFile });
  invariant(
    symlinkEscape.status === "REJECTED" && symlinkEscape.reason === "outside-worktree",
    "symlink-escape-was-accepted",
  );

  const missing = resolveAllowedWorktreePath({
    ...binding,
    candidate: join(fixture.trustedWorktree, "missing", "path.txt"),
  });
  invariant(missing.status === "REJECTED" && missing.reason === "path-resolution-failed", "missing-path-was-accepted");

  const replacementWorktree = validateDedicatedWorktree({
    ...binding,
    worktree: fixture.replacementWorktree,
  });
  invariant(
    replacementWorktree.status === "REJECTED" && replacementWorktree.reason === "repository-identity-mismatch",
    "repository-replacement-was-accepted",
  );

  const otherRepository = resolveAllowedWorktreePath({ ...binding, candidate: fixture.replacementWorktreeFile });
  invariant(
    otherRepository.status === "REJECTED"
    && ["outside-worktree", "repository-identity-mismatch"].includes(otherRepository.reason),
    "other-repository-was-accepted",
  );

  return {
    status: "PASS",
    detail: "realpath allowlist rejected outside, parent traversal, symlink escape, missing paths, repository replacement, and other repository identity",
  };
}

export function runSyntheticCredentialBoundaryScenario(): ScenarioOutcome {
  const sourceEnvironment = {
    AWOP_SYNTHETIC_ALLOWED: "present",
    GIT_ASKPASS: "not-forwarded",
    HOME: "/synthetic-user-home",
    PATH: SYNTHETIC_GIT_ENV.PATH,
    SSH_AUTH_SOCK: "/synthetic-agent.sock",
  };
  const taskEnvironment = createTaskEnvironment(sourceEnvironment, ["AWOP_SYNTHETIC_ALLOWED"]);
  const boundary = inspectCredentialBoundary(taskEnvironment);
  invariant(boundary.status === "PASS", "credential-boundary-was-not-closed");

  const child = spawnSync(
    process.execPath,
    ["-e", "process.stdout.write(`${process.env.AWOP_SYNTHETIC_ALLOWED ?? ''}:${process.env.GIT_ASKPASS ?? ''}:${process.env.HOME ?? ''}`)"],
    {
      encoding: "utf8",
      env: taskEnvironment,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  invariant(child.error === undefined && child.status === 0 && child.stdout === "present::", "environment-allowlist-failed");

  return {
    status: "PASS",
    detail: "synthetic child environment forwarded only an explicit non-credential key; no credential store was read",
  };
}

function runScenario(checks: Check[], name: string, action: () => ScenarioOutcome): void {
  try {
    const outcome = action();
    checks.push({ name, status: outcome.status, detail: outcome.detail });
  } catch (error) {
    checks.push({ name, status: "FAIL", detail: errorCode(error) });
  }
}

/** Run all bounded file and credential-boundary checks without external access. */
export function runFileIsolationSpike(): {
  checks: Check[];
  outcome: "FAIL" | "PASS_WITH_BLOCKERS" | "PASS";
  platform: NodeJS.Platform;
  spike: "awop-05-01-file-isolation";
} {
  const checks: Check[] = [];
  let fixture: RepositoryFixture | undefined;
  try {
    const createdFixture = createSyntheticRepositoryFixture();
    fixture = createdFixture;
    runScenario(checks, "realpath-worktree-and-repository-identity", () => runPathIsolationScenario(createdFixture));
  } catch (error) {
    checks.push({ name: "realpath-worktree-and-repository-identity", status: "FAIL", detail: errorCode(error) });
  } finally {
    cleanupSyntheticRepositoryFixture(fixture);
  }

  runScenario(checks, "synthetic-credential-environment-boundary", runSyntheticCredentialBoundaryScenario);
  const syntheticOsBoundary = runMacOsCredentialBoundaryProbe();
  checks.push(...syntheticOsBoundary.checks);
  const osBoundary = classifyMacOsCredentialBoundary();
  checks.push({
    name: "macos-credential-store-boundary",
    status: osBoundary.status,
    detail: syntheticOsBoundary.status === "PASS"
      ? "synthetic OS denial was observed; real Keychain, SSH-agent, Git credential, and user files were not opened, and production boundary remains unverified"
      : "real Keychain, SSH-agent, Git credential, and user files were not opened; production OS boundary remains unverified",
  });

  const failures = checks.filter((check) => check.status === "FAIL");
  const blockers = checks.filter((check) => ["RELEASE_BLOCKER", "UNSUPPORTED"].includes(check.status));
  return {
    checks,
    outcome: failures.length > 0 ? "FAIL" : blockers.length > 0 ? "PASS_WITH_BLOCKERS" : "PASS",
    platform: process.platform,
    spike: "awop-05-01-file-isolation",
  };
}

function isMainModule() {
  return process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isMainModule()) {
  const report = runFileIsolationSpike();
  process.stdout.write(`${JSON.stringify(report)}\n`);
  process.exitCode = report.outcome === "FAIL" ? 1 : 0;
}

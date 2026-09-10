import { existsSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

import {
  EXECUTION_REPOSITORY_KEYS,
  normalizeScopeList,
  type ExecutionRepositoryKey,
} from "./coordination-lib.js";
import type { TicketDefinition } from "./ticket.js";

const REPOSITORY_ENV: Readonly<Record<Exclude<ExecutionRepositoryKey, "spec">, string>> = {
  "control-plane": "AWOP_CONTROL_PLANE_REPO",
  web: "AWOP_WEB_REPO",
  runner: "AWOP_RUNNER_REPO",
  protocol: "AWOP_PROTOCOL_REPO",
};

const BASE_REF_ENV: Readonly<Record<Exclude<ExecutionRepositoryKey, "spec">, string>> = {
  "control-plane": "AWOP_CONTROL_PLANE_BASE_REF",
  web: "AWOP_WEB_BASE_REF",
  runner: "AWOP_RUNNER_BASE_REF",
  protocol: "AWOP_PROTOCOL_BASE_REF",
};

const DEFAULT_RELATIVE_ROOT: Readonly<Record<Exclude<ExecutionRepositoryKey, "spec">, string>> = {
  "control-plane": "../awop-control-plane",
  web: "../awop-web",
  runner: "../awop-runner",
  protocol: "../awop-protocol",
};

function canonicalPath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

function git(
  cwd: string,
  args: readonly string[],
  allowFailure = false,
): string {
  const result = spawnSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error || result.status !== 0) {
    if (allowFailure) return "";
    throw new Error(
      `Git command failed for execution repository: git ${args.join(" ")}`,
    );
  }
  return String(result.stdout ?? "").trim();
}

function isRepositoryKey(value: unknown): value is ExecutionRepositoryKey {
  return (
    typeof value === "string" &&
    (EXECUTION_REPOSITORY_KEYS as readonly string[]).includes(value)
  );
}

function isControlOnlyScope(scope: string): boolean {
  return (
    scope === "AGENTS.md" ||
    scope === "implementation-plan.md" ||
    scope.startsWith("implementation-tasks/") ||
    scope.startsWith("requirements/") ||
    scope.startsWith("docs/architecture/") ||
    scope.startsWith("docs/adr/") ||
    scope.startsWith(".agents/")
  );
}

function repositoryCandidateForScope(
  scope: string,
): ExecutionRepositoryKey | null {
  if (scope === "src/local-runner" || scope.startsWith("src/local-runner/")) {
    return "runner";
  }
  if (
    scope === "src/awop-protocol" ||
    scope.startsWith("src/awop-protocol/") ||
    scope === "awop-protocol" ||
    scope.startsWith("awop-protocol/")
  ) {
    return "protocol";
  }
  if (
    scope === "src/control-server" ||
    scope.startsWith("src/control-server/") ||
    scope === "src/app/api" ||
    scope.startsWith("src/app/api/") ||
    scope === "src/auth" ||
    scope.startsWith("src/auth/") ||
    scope === "prisma" ||
    scope.startsWith("prisma/")
  ) {
    return "control-plane";
  }
  if (
    scope === "src/browser" ||
    scope.startsWith("src/browser/") ||
    scope === "src/components" ||
    scope.startsWith("src/components/") ||
    (scope.startsWith("src/app/") && !scope.startsWith("src/app/api/"))
  ) {
    return "web";
  }
  if (
    scope.startsWith("docs/dev/runner") ||
    scope.startsWith("scripts/release/runner") ||
    scope.startsWith(".env.runner")
  ) {
    return "runner";
  }
  return null;
}

export function inferExecutionRepositoryKey(
  ticket: Pick<TicketDefinition, "path" | "write_scope" | "goal" | "title">,
): ExecutionRepositoryKey | null {
  const candidates = new Set<ExecutionRepositoryKey>();
  let hasRuntimeScope = false;
  for (const scope of ticket.write_scope) {
    if (isControlOnlyScope(scope)) continue;
    hasRuntimeScope = true;
    const candidate = repositoryCandidateForScope(scope);
    if (candidate) candidates.add(candidate);
  }
  if (candidates.size === 1) return [...candidates][0];
  if (candidates.size > 1) return null;
  if (!hasRuntimeScope) return "spec";

  if (ticket.path.includes("/05-local-runner/")) return "runner";
  if (
    ticket.path.includes("/02-project-access/") ||
    ticket.path.includes("/03-request-contract/") ||
    ticket.path.includes("/04-workflow/") ||
    ticket.path.includes("/06-task-assignment/") ||
    ticket.path.includes("/07-conflict-and-gates/") ||
    ticket.path.includes("/08-maps/")
  ) {
    return "control-plane";
  }
  if (ticket.path.includes("/13-decisions/")) return "spec";

  const description = `${ticket.title} ${ticket.goal}`.toLowerCase();
  const descriptiveCandidates = new Set<ExecutionRepositoryKey>();
  if (/\b(runner|local runner)\b|ローカルrunner|local runner/u.test(description)) {
    descriptiveCandidates.add("runner");
  }
  if (/\b(protocol|contract package)\b|プロトコル/u.test(description)) {
    descriptiveCandidates.add("protocol");
  }
  if (/\b(browser|frontend|web ui|ui)\b|画面|ブラウザ/u.test(description)) {
    descriptiveCandidates.add("web");
  }
  if (/\b(control server|control plane|server)\b|control server|サーバー/u.test(description)) {
    descriptiveCandidates.add("control-plane");
  }
  return descriptiveCandidates.size === 1
    ? [...descriptiveCandidates][0]
    : null;
}

export function resolveExecutionRepositoryKey(
  ticket: Pick<TicketDefinition, "path" | "write_scope" | "goal" | "title">,
  explicit?: unknown,
): ExecutionRepositoryKey {
  const requested = String(explicit ?? "").trim();
  if (requested) {
    if (!isRepositoryKey(requested)) {
      throw new Error(
        `execution repository must be one of: ${EXECUTION_REPOSITORY_KEYS.join(", ")}`,
      );
    }
    return requested;
  }
  const inferred = inferExecutionRepositoryKey(ticket);
  if (!inferred) {
    throw new Error(
      `execution repository is ambiguous for ${ticket.path}; Coordinator must pass one of: ${EXECUTION_REPOSITORY_KEYS.join(", ")}`,
    );
  }
  return inferred;
}

function mapScope(
  repositoryKey: ExecutionRepositoryKey,
  scope: string,
): string | null {
  if (repositoryKey !== "spec" && isControlOnlyScope(scope)) return null;
  if (repositoryKey === "runner") {
    if (scope === "src/local-runner") {
      throw new Error("Runner Write Scope must be narrower than src/local-runner after repository split");
    }
    if (scope.startsWith("src/local-runner/")) {
      return scope.slice("src/local-runner/".length);
    }
  }
  if (repositoryKey === "protocol") {
    if (scope === "src/awop-protocol" || scope === "awop-protocol") {
      throw new Error("Protocol Write Scope must be narrower than the repository root");
    }
    if (scope.startsWith("src/awop-protocol/")) {
      return scope.slice("src/awop-protocol/".length);
    }
    if (scope.startsWith("awop-protocol/")) {
      return scope.slice("awop-protocol/".length);
    }
  }
  return scope;
}

export function mapTicketWriteScope(
  ticket: Pick<TicketDefinition, "id" | "write_scope">,
  repositoryKey: ExecutionRepositoryKey,
): string[] {
  const mapped = ticket.write_scope.flatMap((scope) => {
    const value = mapScope(repositoryKey, scope);
    return value ? [value] : [];
  });
  if (mapped.length === 0) {
    throw new Error(
      `${ticket.id} has no writable path in execution repository ${repositoryKey}`,
    );
  }
  return normalizeScopeList(mapped);
}

export function resolveExecutionRepositoryRoot(
  repositoryKey: ExecutionRepositoryKey,
  controlRoot: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (repositoryKey === "spec") return canonicalPath(controlRoot);
  const configured = String(env[REPOSITORY_ENV[repositoryKey]] ?? "").trim();
  const candidate = configured || DEFAULT_RELATIVE_ROOT[repositoryKey];
  const absolute = canonicalPath(
    isAbsolute(candidate) ? candidate : resolve(controlRoot, candidate),
  );
  if (!existsSync(absolute)) {
    throw new Error(
      `${repositoryKey} repository was not found. Set ${REPOSITORY_ENV[repositoryKey]} or clone it beside the specification repository.`,
    );
  }
  const top = canonicalPath(git(absolute, ["rev-parse", "--show-toplevel"]));
  if (top !== absolute) {
    throw new Error(`${repositoryKey} repository path is not a Git worktree root`);
  }
  return absolute;
}

function branchExists(repositoryRoot: string, branch: string): boolean {
  const result = spawnSync(
    "git",
    ["-C", repositoryRoot, "show-ref", "--verify", "--quiet", `refs/heads/${branch}`],
    { stdio: "ignore" },
  );
  return !result.error && result.status === 0;
}

function repositoryCommonGitDir(repositoryRoot: string): string {
  const common = git(repositoryRoot, ["rev-parse", "--git-common-dir"]);
  return canonicalPath(
    isAbsolute(common) ? common : resolve(repositoryRoot, common),
  );
}

export function ensureExecutionWorktree(
  repositoryKey: ExecutionRepositoryKey,
  sourceRepositoryRoot: string,
  controlRoot: string,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (repositoryKey === "spec") return canonicalPath(controlRoot);

  const controlBranch = git(controlRoot, ["branch", "--show-current"]);
  if (!controlBranch || controlBranch === "main" || controlBranch === "master") {
    throw new Error(
      "multi-repository dispatch requires the specification repository to be on a non-main coordination branch",
    );
  }

  const worktree = canonicalPath(join(runtimeRoot, "repositories", repositoryKey));
  if (existsSync(worktree)) {
    const top = canonicalPath(git(worktree, ["rev-parse", "--show-toplevel"]));
    const branch = git(worktree, ["branch", "--show-current"]);
    if (top !== worktree || branch !== controlBranch) {
      throw new Error(
        `${repositoryKey} session worktree does not match coordination branch ${controlBranch}; stop agents and remove the stale runtime worktree before restarting`,
      );
    }
    if (
      repositoryCommonGitDir(worktree) !==
      repositoryCommonGitDir(sourceRepositoryRoot)
    ) {
      throw new Error(`${repositoryKey} session worktree belongs to another repository`);
    }
    return worktree;
  }

  git(sourceRepositoryRoot, ["worktree", "prune"]);
  const baseRef = String(env[BASE_REF_ENV[repositoryKey]] ?? "main").trim() || "main";
  const args = branchExists(sourceRepositoryRoot, controlBranch)
    ? ["worktree", "add", worktree, controlBranch]
    : ["worktree", "add", "-b", controlBranch, worktree, baseRef];
  git(sourceRepositoryRoot, args);
  return canonicalPath(worktree);
}

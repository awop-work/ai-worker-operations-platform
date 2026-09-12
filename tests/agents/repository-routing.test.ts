import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  ensureExecutionWorktree,
  inferExecutionRepositoryKey,
  mapTicketWriteScope,
  resolveExecutionRepositoryKey,
} from "../../scripts/agents/repository-routing.js";
import { deriveExecutionTarget } from "../../scripts/agents/execution-target.js";
import { preflightTaskExecutionTarget } from "../../scripts/agents/coordination-lib.js";
import type { TicketDefinition } from "../../scripts/agents/ticket.js";

function ticket(
  path: string,
  write_scope: string[],
  goal = "Implement the requested behavior",
): TicketDefinition {
  return {
    id: "AWOP-99-01",
    path,
    status: "READY",
    write_scope,
    title: "test ticket",
    dependencies: [],
    goal,
    acceptance_criteria: ["works"],
    validation: ["test"],
    constraints: [],
  };
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
}

function initRepository(path: string, branch = "main"): void {
  mkdirSync(path, { recursive: true });
  execFileSync("git", ["init", "-b", branch, path]);
  git(path, "config", "user.email", "agents-test@example.invalid");
  git(path, "config", "user.name", "Agents Test");
  writeFileSync(join(path, "README.md"), "test\n");
  git(path, "add", "README.md");
  git(path, "commit", "-m", "init");
}

test("infers stable owner repositories from formal ticket scope", () => {
  assert.equal(
    inferExecutionRepositoryKey(
      ticket("implementation-tasks/05-local-runner/tickets/AWOP-99-01.md", ["tests/unit/example.test.ts"]),
    ),
    "runner",
  );
  assert.equal(
    inferExecutionRepositoryKey(
      ticket("implementation-tasks/03-request-contract/tickets/AWOP-99-01.md", ["src/control-server/request/example.ts"]),
    ),
    "control-plane",
  );
  assert.equal(
    inferExecutionRepositoryKey(
      ticket("implementation-tasks/09-interface-and-artifacts/tickets/AWOP-99-01.md", ["src/app/dashboard/page.tsx"]),
    ),
    "web",
  );
  assert.equal(
    inferExecutionRepositoryKey(
      ticket("implementation-tasks/01-system-boundary/tickets/AWOP-99-01.md", ["src/awop-protocol/contracts.ts"]),
    ),
    "protocol",
  );
});

test("ambiguous ownership fails closed unless Coordinator selects a repository", () => {
  const ambiguous = ticket(
    "implementation-tasks/12-acceptance-scenarios/tickets/AWOP-99-01.md",
    ["tests/integration/cross-boundary.test.ts"],
    "Cross-boundary acceptance",
  );
  assert.equal(inferExecutionRepositoryKey(ambiguous), null);
  assert.throws(() => resolveExecutionRepositoryKey(ambiguous), /ambiguous/u);
  assert.equal(resolveExecutionRepositoryKey(ambiguous, "control-plane"), "control-plane");
});

test("maps legacy monorepo paths to standalone repository-relative paths", () => {
  assert.deepEqual(
    mapTicketWriteScope(
      ticket("implementation-tasks/05-local-runner/tickets/AWOP-99-01.md", [
        "src/local-runner/distribution",
        "tests/unit/runner.test.ts",
        "implementation-tasks/summaries/AWOP-99-01",
      ]),
      "runner",
    ),
    ["distribution", "tests/unit/runner.test.ts"],
  );
  assert.deepEqual(
    mapTicketWriteScope(
      ticket("implementation-tasks/01-system-boundary/tickets/AWOP-99-01.md", [
        "src/awop-protocol/common/index.ts",
      ]),
      "protocol",
    ),
    ["common/index.ts"],
  );
});

test("creates a reusable owner-repository worktree on the control coordination branch", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-agents-routing-"));
  try {
    const control = join(root, "ai-worker-operations-platform");
    const target = join(root, "awop-runner");
    const runtime = join(control, "implementation-tasks", "runtime");
    initRepository(control);
    initRepository(target);
    git(control, "switch", "-c", "coordination/test-multi-repo");

    const worktree = ensureExecutionWorktree(
      "runner",
      target,
      control,
      runtime,
    );
    assert.equal(git(worktree, "branch", "--show-current"), "coordination/test-multi-repo");
    assert.equal(
      ensureExecutionWorktree("runner", target, control, runtime),
      worktree,
    );

    const taskDefinition = {
      id: "AWOP-99-01",
      mode: "implement" as const,
      goal: "test",
      acceptance_criteria: ["works"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["distribution"],
      write_scope: ["distribution"],
      environment_profile: "none" as const,
    };
    const executionTarget = deriveExecutionTarget(taskDefinition, worktree);
    const preflight = preflightTaskExecutionTarget(
      { ...taskDefinition, execution_target: executionTarget },
      control,
    );
    assert.equal(preflight.worktree, worktree);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

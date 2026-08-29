import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

import {
  assertChangedPathsWithinScope,
  buildPaneShellCommand,
  buildRolePrompt,
  createInitialState,
  preflightTaskExecutionTarget,
  scopesOverlap,
  selectAgentCommand,
  validateReport,
  validateState,
  validateTaskDefinition,
  type CoordinationState,
  type TaskDefinition,
} from "@/scripts/agents/coordination-lib.js";
import { resolveRepositoryRoot } from "@/scripts/agents/coordination.js";
import {
  loadTicket,
  parseTicketMarkdown,
} from "@/scripts/agents/ticket.js";

const repositoryRoot = resolveRepositoryRoot();
const coordinationScript = fileURLToPath(new URL("../../scripts/agents/coordination.js", import.meta.url));

function runCoordination(runtimeRoot: string, agentId: string, args: string[]) {
  return spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
      CI: "true",
      AWOP_AGENT_ID: agentId,
      AWOP_RUNTIME_ROOT: runtimeRoot,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function task(overrides: Record<string, unknown> = {}): TaskDefinition {
  return validateTaskDefinition({
    id: "dev-task-001",
    mode: "implement",
    goal: "Add coordination behavior",
    acceptance_criteria: ["tests pass"],
    read_scope: ["scripts"],
    write_scope: ["scripts/agents"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    ...overrides,
  });
}

function ticketMarkdown(id: string, status = "BACKLOG", writeScope = "scripts/agents"): string {
  return `# ${id}: Coordination fixture

- 状態：${status}
- 優先度：P0
- 見積もり：1人日
- 対応要件：該当なし
- 対応AC：該当なし
- 依存：なし

## 目的

Formal Ticketから直接実行する。

## Write Scope

- \`${writeScope}\`

## 対象

- [ ] fixtureを実行する

## 対象外

- Scope外変更

## 受け入れ条件

- [ ] attempt結果とTicket状態が分離される

## 検証

- [ ] Unit Test
`;
}

function ticketFixtureDirectory(prefix: string): string {
  const parent = join(repositoryRoot, "implementation-tasks", "runtime");
  mkdirSync(parent, { recursive: true });
  return mkdtempSync(join(parent, prefix));
}

test("runtime state keeps only workers and Ticket attempts", () => {
  const state = createInitialState("2026-08-29T00:00:00.000Z");
  assert.equal(state.version, 2);
  assert.deepEqual(Object.keys(state.workers), ["worker-1", "worker-2", "worker-3"]);
  assert.deepEqual(state.attempts, {});
  assert.equal("tasks" in state, false);
  assert.doesNotThrow(() => validateState(state));
});

test("startup validation ignores closed and foreign worktree attempts", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-stale-ticket-runtime-"));
  const state = createInitialState("2026-08-29T00:00:00.000Z");
  state.attempts["AWOP-99-04"] = {
    ticket_id: "AWOP-99-04",
    ticket_path: "implementation-tasks/runtime/removed-closed-ticket.md",
    phase: "CLOSED",
    assigned_worker: "worker-1",
    attempt: 1,
    outcome: "completed",
    last_report: null,
    feedback: null,
    environment_profile: "none",
    created_at: "2026-08-29T00:00:00.000Z",
    updated_at: "2026-08-29T00:00:00.000Z",
  };
  state.attempts["AWOP-99-05"] = {
    ticket_id: "AWOP-99-05",
    ticket_path: "implementation-tasks/runtime/removed-foreign-ticket.md",
    phase: "REVIEW",
    assigned_worker: "worker-1",
    attempt: 1,
    outcome: "blocked",
    last_report: null,
    feedback: "foreign worktree attempt",
    environment_profile: "none",
    execution_target: {
      repository_root: "/private/tmp/awop-foreign-worktree",
      worktree: "/private/tmp/awop-foreign-worktree",
      branch: "codex/foreign-worktree",
      expected_head: "0000000000000000000000000000000000000000",
      allowed_dirty_paths: [],
    },
    created_at: "2026-08-29T00:00:00.000Z",
    updated_at: "2026-08-29T00:00:00.000Z",
  };
  writeFileSync(join(runtimeRoot, "state.json"), JSON.stringify(state), "utf8");

  try {
    const result = runCoordination(runtimeRoot, "coordinator", ["_validate"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /coordination state valid/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test("startup validation still rejects a missing Ticket for the current worktree", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-current-ticket-runtime-"));
  const state = createInitialState("2026-08-29T00:00:00.000Z");
  state.attempts["AWOP-99-06"] = {
    ticket_id: "AWOP-99-06",
    ticket_path: "implementation-tasks/runtime/removed-current-ticket.md",
    phase: "RUNNING",
    assigned_worker: "worker-1",
    attempt: 1,
    outcome: null,
    last_report: null,
    feedback: null,
    environment_profile: "none",
    execution_target: {
      repository_root: repositoryRoot,
      worktree: repositoryRoot,
      branch: git(["branch", "--show-current"], repositoryRoot) || "(detached)",
      expected_head: git(["rev-parse", "HEAD"], repositoryRoot),
      allowed_dirty_paths: [],
    },
    created_at: "2026-08-29T00:00:00.000Z",
    updated_at: "2026-08-29T00:00:00.000Z",
  };
  writeFileSync(join(runtimeRoot, "state.json"), JSON.stringify(state), "utf8");

  try {
    const result = runCoordination(runtimeRoot, "coordinator", ["_validate"]);
    assert.notEqual(result.status, 0);
    assert.match(`${result.stdout}\n${result.stderr}`, /removed-current-ticket\.md/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test("formal Ticket parser normalizes legacy TODO to BACKLOG", () => {
  const ticket = parseTicketMarkdown(
    ticketMarkdown("AWOP-99-01", "TODO", "src/example"),
    "implementation-tasks/runtime/AWOP-99-01.md",
  );
  assert.equal(ticket.status, "BACKLOG");
  assert.deepEqual(ticket.write_scope, ["src/example"]);
  assert.equal(ticket.acceptance_criteria.length, 1);
});

test("partial attempt keeps Ticket IN_PROGRESS and retry reuses the same Ticket", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-ticket-runtime-"));
  const fixtureDir = ticketFixtureDirectory("coordination-test-");
  const ticketPath = join(fixtureDir, "AWOP-99-02-ticket-first.md");
  const relativeTicketPath = relative(repositoryRoot, ticketPath).replaceAll("\\", "/");
  const partialReport = join(runtimeRoot, "partial-report.json");
  const completedReport = join(runtimeRoot, "completed-report.json");

  writeFileSync(ticketPath, ticketMarkdown("AWOP-99-02"), "utf8");
  writeFileSync(
    partialReport,
    JSON.stringify({
      ticket_id: "AWOP-99-02",
      worker_id: "worker-1",
      result: "partial",
      summary: "useful work remains",
      changed_paths: [],
      validation: [],
      findings: [],
      followup_requests: [],
      summary_ref: "",
    }),
    "utf8",
  );
  writeFileSync(
    completedReport,
    JSON.stringify({
      ticket_id: "AWOP-99-02",
      worker_id: "worker-1",
      result: "completed",
      summary: "done",
      changed_paths: [],
      validation: [{ command: "npm test", result: "success" }],
      findings: [],
      followup_requests: [],
      summary_ref: "",
    }),
    "utf8",
  );

  try {
    assert.equal(runCoordination(runtimeRoot, "coordinator", ["_ready", relativeTicketPath]).status, 0);
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "READY");

    assert.equal(runCoordination(runtimeRoot, "coordinator", ["_dispatch", relativeTicketPath]).status, 0);
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "IN_PROGRESS");
    assert.equal(runCoordination(runtimeRoot, "worker-1", ["_begin", "worker-1"]).status, 0);
    assert.equal(runCoordination(runtimeRoot, "worker-1", ["_report", "worker-1", partialReport]).status, 0);

    let state = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8")) as CoordinationState;
    assert.equal(state.attempts["AWOP-99-02"].phase, "REVIEW");
    assert.equal(state.attempts["AWOP-99-02"].outcome, "partial");
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "IN_PROGRESS");
    assert.equal("definition" in state.attempts["AWOP-99-02"], false);
    assert.ok(state.attempts["AWOP-99-02"].execution_target);

    assert.equal(
      runCoordination(runtimeRoot, "coordinator", ["_request-changes", "AWOP-99-02", "continue remaining validation"]).status,
      0,
    );
    assert.equal(runCoordination(runtimeRoot, "coordinator", ["_dispatch", relativeTicketPath]).status, 0);
    state = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8")) as CoordinationState;
    assert.equal(state.attempts["AWOP-99-02"].attempt, 2);
    assert.equal(state.attempts["AWOP-99-02"].feedback, "continue remaining validation");

    assert.equal(runCoordination(runtimeRoot, "worker-1", ["_begin", "worker-1"]).status, 0);
    assert.equal(runCoordination(runtimeRoot, "worker-1", ["_report", "worker-1", completedReport]).status, 0);
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "IN_PROGRESS");
    assert.equal(runCoordination(runtimeRoot, "coordinator", ["_accept", "AWOP-99-02"]).status, 0);
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "DONE");
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
    rmSync(fixtureDir, { recursive: true, force: true });
  }
});

test("nested repository write scopes overlap", () => {
  assert.equal(scopesOverlap(["src/shared"], ["src/shared/types"]), true);
  assert.equal(scopesOverlap(["src/web"], ["src/runner"]), false);
});

test("non-implementation tasks must stay read-only", () => {
  assert.throws(() => task({ mode: "review", write_scope: ["src"] }), /read-only/);
});

test("worker report cannot claim changes outside assigned write scope", () => {
  assert.throws(() => assertChangedPathsWithinScope(task(), ["package.json"]), /outside write_scope/);
});

test("report supports host exec_error without changing Ticket semantics", () => {
  const report = validateReport({
    ticket_id: "AWOP-99-03",
    worker_id: "worker-1",
    result: "exec_error",
    summary: "codex process failed",
    changed_paths: [],
    validation: [],
    findings: [],
    followup_requests: [],
    summary_ref: "",
  });
  assert.equal(report.ticket_id, "AWOP-99-03");
  assert.equal(report.result, "exec_error");
});

test("launcher honors explicit agent command and otherwise auto-detects", () => {
  assert.equal(selectAgentCommand("claude --model opus", ["codex"]), "claude --model opus");
  assert.equal(selectAgentCommand("", ["codex", "claude"]), "codex");
  assert.equal(selectAgentCommand(undefined, ["claude"]), "claude");
  assert.throws(() => selectAgentCommand("", []), /no Coding Agent CLI/);
});

test("pane command pins identity and working directory", () => {
  const command = buildPaneShellCommand(
    "/tmp/repo with space",
    "worker-2",
    "codex",
    "/tmp/runtime with space",
  );
  assert.match(command, /AWOP_AGENT_ID='worker-2'/);
  assert.match(command, /export AWOP_RUNTIME_ROOT='\/tmp\/runtime with space'/);
  assert.match(command, /cd '\/tmp\/repo with space'/);
  assert.match(command, /exec codex$/);
});

test("role prompts expose Ticket-first coordination to agents", () => {
  const coordinator = buildRolePrompt("coordinator", "/tmp/awop-runtime");
  const worker = buildRolePrompt("worker-1", "/tmp/awop-runtime");
  assert.match(coordinator, /Formal implementation Ticket markdown is the progress source of truth/);
  assert.match(coordinator, /_dispatch <ticket\.md>/);
  assert.match(worker, /Formal Ticket markdown is the source/);
});

function git(args: string[], cwd: string): string {
  const result = spawnSync("git", ["-C", cwd, ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  return String(result.stdout ?? "").trim();
}

function temporaryGitRepository(): string {
  const repository = mkdtempSync(join(tmpdir(), "awop-execution-target-"));
  git(["init", "-q"], repository);
  writeFileSync(join(repository, "tracked.txt"), "initial\n", "utf8");
  git(["add", "tracked.txt"], repository);
  git(
    ["-c", "user.email=awop-test@example.invalid", "-c", "user.name=AWOP Test", "commit", "-qm", "initial"],
    repository,
  );
  return repository;
}

function executionTarget(repository: string, overrides: Record<string, unknown> = {}) {
  return {
    repository_root: repository,
    worktree: repository,
    branch: git(["branch", "--show-current"], repository),
    expected_head: git(["rev-parse", "HEAD"], repository),
    allowed_dirty_paths: [],
    ...overrides,
  };
}

test("execution target preflight accepts a valid declared worktree", () => {
  const repository = temporaryGitRepository();
  try {
    const definition = task({
      id: "execution-target-valid",
      read_scope: ["tracked.txt"],
      write_scope: ["tracked.txt"],
      execution_target: executionTarget(repository),
    });
    assert.deepEqual(preflightTaskExecutionTarget(definition, repository), {
      declared: true,
      worktree: realpathSync(repository),
    });
  } finally {
    rmSync(repository, { recursive: true, force: true });
  }
});

test("execution target preflight rejects dirty paths outside the approved scope", () => {
  const repository = temporaryGitRepository();
  try {
    writeFileSync(join(repository, "tracked.txt"), "dirty\n", "utf8");
    assert.throws(
      () =>
        preflightTaskExecutionTarget(
          task({
            id: "execution-target-dirty",
            read_scope: ["tracked.txt"],
            write_scope: ["tracked.txt"],
            execution_target: executionTarget(repository),
          }),
          repository,
        ),
      /unapproved dirty paths/,
    );
  } finally {
    rmSync(repository, { recursive: true, force: true });
  }
});

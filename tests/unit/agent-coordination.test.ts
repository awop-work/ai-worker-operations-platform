import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

import {
  assertCanDispatch,
  assertChangedPathsWithinScope,
  buildPaneShellCommand,
  buildRolePrompt,
  createInitialState,
  scopesOverlap,
  selectAgentCommand,
  validateReport,
  validateState,
  validateTaskDefinition,
  preflightTaskExecutionTarget,
  type CoordinationState,
  type TaskDefinition,
} from "../../scripts/agents/coordination-lib.js";
import { resolveRepositoryRoot } from "../../scripts/agents/coordination.js";

const repositoryRoot = resolveRepositoryRoot();
const coordinationScript = fileURLToPath(new URL("../../scripts/agents/coordination.js", import.meta.url));

function runCoordination(runtimeRoot: string, agentId: string, args: string[]) {
  return spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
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

test("fixed state has one coordinator and three workers", () => {
  const state = createInitialState("2026-08-21T00:00:00.000Z");
  assert.deepEqual(Object.keys(state.workers), ["worker-1", "worker-2", "worker-3"]);
  assert.doesNotThrow(() => validateState(state));
});

test("nested repository write scopes overlap", () => {
  assert.equal(scopesOverlap(["src/shared"], ["src/shared/types"]), true);
  assert.equal(scopesOverlap(["src/web"], ["src/runner"]), false);
});

test("non-implementation tasks must stay read-only", () => {
  assert.throws(
    () => task({ mode: "review", write_scope: ["src"] }),
    /read-only/,
  );
});

test("dispatcher rejects concurrent write scope conflicts", () => {
  const state = createInitialState();
  const first = task();
  state.tasks[first.id] = {
    id: first.id,
    status: "REPORTED",
    definition: first,
    assigned_worker: null,
    attempt: 1,
    last_report: "x",
    review_note: null,
    archived_at: null,
    created_at: "x",
    updated_at: "x",
  };
  assert.throws(
    () =>
      assertCanDispatch(
        state,
        task({ id: "dev-task-002", write_scope: ["scripts/agents/lib"] }),
        "worker-2",
      ),
    /write_scope conflicts/,
  );
});

test("dispatcher requires accepted dependencies", () => {
  const state = createInitialState();
  state.tasks.dep = {
    id: "dep",
    status: "REPORTED",
    definition: task({ id: "dep", write_scope: ["src/dep"] }),
    assigned_worker: null,
    attempt: 1,
    last_report: "x",
    review_note: null,
    archived_at: null,
    created_at: "x",
    updated_at: "x",
  };
  assert.throws(
    () =>
      assertCanDispatch(
        state,
        task({ id: "dev-task-002", write_scope: ["src/next"], dependencies: ["dep"] }),
        "worker-1",
      ),
    /dependency is not ACCEPTED/,
  );
});

test("worker report cannot claim changes outside assigned write scope", () => {
  assert.throws(
    () => assertChangedPathsWithinScope(task(), ["package.json"]),
    /outside write_scope/,
  );
});

test("report identity is limited to the three workers", () => {
  assert.throws(
    () =>
      validateReport({
        task_id: "dev-task-001",
        worker_id: "worker-4",
        result: "completed",
        summary: "done",
      }),
    /worker_id/,
  );
});

test("resolves the last report from an external runtime root", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-coordination-runtime-"));
  const taskId = "runtime-report-path";
  const taskDefinitionPath = join(runtimeRoot, "task-definition.json");
  const reportPath = join(runtimeRoot, "report.json");

  writeFileSync(
    taskDefinitionPath,
    JSON.stringify({
      id: taskId,
      mode: "implement",
      goal: "exercise the runtime report path",
      acceptance_criteria: ["the stored report can be read"],
      read_scope: ["scripts/agents"],
      write_scope: ["scripts/agents"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
    }),
  );
  writeFileSync(
    reportPath,
    JSON.stringify({
      task_id: taskId,
      worker_id: "worker-2",
      result: "completed",
      summary: "report stored",
      changed_paths: ["scripts/agents/coordination.ts"],
      validation: [],
      findings: [],
      followup_requests: [],
      summary_ref: "",
    }),
  );

  try {
    assert.equal(
      runCoordination(runtimeRoot, "coordinator", [
        "_dispatch",
        "worker-2",
        taskDefinitionPath,
      ]).status,
      0,
    );
    assert.equal(runCoordination(runtimeRoot, "worker-2", ["_begin", "worker-2"]).status, 0);
    assert.equal(
      runCoordination(runtimeRoot, "worker-2", ["_report", "worker-2", reportPath]).status,
      0,
    );

    const parsed: unknown = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8"));
    assert(parsed && typeof parsed === "object" && !Array.isArray(parsed));
    const state = parsed as CoordinationState;
    const taskState = state.tasks[taskId];
    assert.equal(taskState.status, "REPORTED");
    assert.equal(taskState.last_report, `reports/${taskId}/attempt-01.json`);

    const storedReportPath = join(runtimeRoot, taskState.last_report ?? "");
    assert.equal(existsSync(storedReportPath), true);
    const stored: unknown = JSON.parse(readFileSync(storedReportPath, "utf8"));
    assert(stored && typeof stored === "object" && !Array.isArray(stored));
    assert.equal((stored as { task_id: string }).task_id, taskId);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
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

test("role prompts hide manual orchestration from the human", () => {
  const runtimeRoot = "/tmp/awop-runtime";
  const coordinator = buildRolePrompt("coordinator", runtimeRoot);
  const worker = buildRolePrompt("worker-1", runtimeRoot);
  assert.match(coordinator, /Do not ask the human to run coordination commands/);
  assert.match(coordinator, /_dispatch/);
  assert.match(worker, /_report worker-1/);
  assert.match(worker, new RegExp(`${runtimeRoot}/tasks/<task-id>\\.json`));
  assert.doesNotMatch(`${coordinator} ${worker}`, /\.agents\/runtime/);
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
    [
      "-c",
      "user.email=awop-test@example.invalid",
      "-c",
      "user.name=AWOP Test",
      "commit",
      "-qm",
      "initial",
    ],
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


test("legacy Task definitions remain valid without an execution target", () => {
  const legacy = task();
  assert.equal("execution_target" in legacy, false);
  assert.doesNotThrow(() => preflightTaskExecutionTarget(legacy, repositoryRoot));
});

test("execution target preflight rejects branch, HEAD, and worktree mismatches", () => {
  const repository = temporaryGitRepository();
  try {
    const valid = task({
      id: "execution-target-valid",
      read_scope: ["tracked.txt"],
      write_scope: ["tracked.txt"],
      execution_target: executionTarget(repository),
    });
    assert.doesNotThrow(() => preflightTaskExecutionTarget(valid, repository));
    const relativeTarget = task({
      id: "execution-target-relative-worktree",
      read_scope: ["tracked.txt"],
      write_scope: ["tracked.txt"],
      execution_target: executionTarget(repository, {
        repository_root: ".",
        worktree: ".",
      }),
    });
    assert.deepEqual(preflightTaskExecutionTarget(relativeTarget, repository), {
      declared: true,
      worktree: realpathSync(repository),
    });
    assert.throws(
      () =>
        preflightTaskExecutionTarget(
          task({
            id: "execution-target-branch-mismatch",
            read_scope: ["tracked.txt"],
            write_scope: ["tracked.txt"],
            execution_target: executionTarget(repository, { branch: "other-branch" }),
          }),
          repository,
        ),
      /branch mismatch/,
    );
    assert.throws(
      () =>
        preflightTaskExecutionTarget(
          task({
            id: "execution-target-head-mismatch",
            read_scope: ["tracked.txt"],
            write_scope: ["tracked.txt"],
            execution_target: executionTarget(repository, {
              expected_head: "1111111111111111111111111111111111111111",
            }),
          }),
          repository,
        ),
      /HEAD mismatch/,
    );
    const otherRepository = temporaryGitRepository();
    try {
      assert.throws(
        () =>
          preflightTaskExecutionTarget(
            task({
              id: "execution-target-worktree-mismatch",
              read_scope: ["tracked.txt"],
              write_scope: ["tracked.txt"],
              execution_target: executionTarget(repository, { worktree: otherRepository }),
            }),
            repository,
          ),
        /worktree mismatch|repository mismatch/,
      );
    } finally {
      rmSync(otherRepository, { recursive: true, force: true });
    }
  } finally {
    rmSync(repository, { recursive: true, force: true });
  }
});

test("execution target preflight rejects unapproved Dirty paths and unmerged index", () => {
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
    assert.doesNotThrow(() =>
      preflightTaskExecutionTarget(
        task({
          id: "execution-target-allowed-dirty",
          read_scope: ["tracked.txt"],
          write_scope: ["tracked.txt"],
          execution_target: executionTarget(repository, {
            allowed_dirty_paths: ["tracked.txt"],
          }),
        }),
        repository,
      ),
    );

    git(["checkout", "-q", "--", "tracked.txt"], repository);
    const initialBranch = git(["branch", "--show-current"], repository);
    git(["checkout", "-qb", "side-branch"], repository);
    writeFileSync(join(repository, "tracked.txt"), "side\n", "utf8");
    git(["add", "tracked.txt"], repository);
    git(
      [
        "-c",
        "user.email=awop-test@example.invalid",
        "-c",
        "user.name=AWOP Test",
        "commit",
        "-qm",
        "side",
      ],
      repository,
    );
    git(["checkout", "-q", initialBranch], repository);
    writeFileSync(join(repository, "tracked.txt"), "main\n", "utf8");
    git(["add", "tracked.txt"], repository);
    git(
      [
        "-c",
        "user.email=awop-test@example.invalid",
        "-c",
        "user.name=AWOP Test",
        "commit",
        "-qm",
        "main",
      ],
      repository,
    );
    const merge = spawnSync("git", ["-C", repository, "merge", "side-branch"], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });
    assert.notEqual(merge.status, 0);
    assert.throws(
      () =>
        preflightTaskExecutionTarget(
          task({
            id: "execution-target-unmerged",
            read_scope: ["tracked.txt"],
            write_scope: ["tracked.txt"],
            execution_target: executionTarget(repository),
          }),
          repository,
        ),
      /unmerged index entries/,
    );
  } finally {
    const status = spawnSync("git", ["-C", repository, "merge", "--abort"], {
      cwd: repositoryRoot,
      stdio: "ignore",
    });
    void status;
    rmSync(repository, { recursive: true, force: true });
  }
});

test("read-only execution target permits ordinary Dirty paths", () => {
  const repository = temporaryGitRepository();
  try {
    writeFileSync(join(repository, "tracked.txt"), "dirty\n", "utf8");
    const definition = task({
      id: "execution-target-review-dirty",
      mode: "review",
      read_scope: ["tracked.txt"],
      write_scope: [],
      execution_target: executionTarget(repository),
    });
    assert.doesNotThrow(() => preflightTaskExecutionTarget(definition, repository));
  } finally {
    rmSync(repository, { recursive: true, force: true });
  }
});

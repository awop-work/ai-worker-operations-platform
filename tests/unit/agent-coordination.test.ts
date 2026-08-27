import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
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

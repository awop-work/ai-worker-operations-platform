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
import {
  buildRiskRoutePlan,
  classifyTaskRisk,
  materializeRiskRoute,
  modelProfileForRisk,
  readRiskRouteMetadata,
  selectWorkerForRiskStage,
} from "../../scripts/agents/risk-routing.js";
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
    write_scope: ["src/example"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    risk: { level: "AUTO", factors: [] },
    ...overrides,
  });
}

function readState(runtimeRoot: string): CoordinationState {
  const parsed: unknown = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8"));
  assert(parsed && typeof parsed === "object" && !Array.isArray(parsed));
  return parsed as CoordinationState;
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
        task({ id: "dev-task-002", write_scope: ["src/example/nested"] }),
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

test("risk classification is fail-closed for hard safety factors", () => {
  const assessment = classifyTaskRisk(
    task({
      goal: "Change OAuth session persistence and database migration",
      write_scope: ["src/auth", "prisma/migrations"],
      risk: { level: "LOW", factors: [] },
    }),
  );
  assert.equal(assessment.level, "CRITICAL");
  assert.ok(assessment.factors.includes("security_boundary"));
  assert.ok(assessment.factors.includes("database_migration"));
});

test("risk levels map to one model profile without adding review or verify tasks", () => {
  assert.equal(modelProfileForRisk("LOW"), "LOW");
  assert.equal(modelProfileForRisk("MEDIUM"), "MEDIUM");
  assert.equal(modelProfileForRisk("HIGH"), "HIGH");
  assert.equal(modelProfileForRisk("CRITICAL"), "HIGH");

  for (const [level, expectedProfile] of [
    ["LOW", "LOW"],
    ["MEDIUM", "MEDIUM"],
    ["HIGH", "HIGH"],
    ["CRITICAL", "HIGH"],
  ] as const) {
    const routed = materializeRiskRoute(
      task({
        id: `risk-${level.toLowerCase()}`,
        goal: "Focused implementation task",
        write_scope: ["src/example"],
        risk: { level, factors: [] },
      }),
    );
    assert.equal(routed.length, 1);
    assert.equal(routed[0].id, `risk-${level.toLowerCase()}`);
    assert.equal(routed[0].mode, "implement");
    const metadata = readRiskRouteMetadata(routed[0]);
    assert.equal(metadata?.model_profile, expectedProfile);
    assert.equal(metadata?.total_stages, 1);
    assert.equal(metadata?.stage, "single");
  }

  const highPlan = buildRiskRoutePlan(
    task({ id: "risk-plan", risk: { level: "HIGH", factors: [] } }),
  );
  assert.equal(highPlan.stages.length, 1);
  assert.equal(highPlan.stages[0].model_profile, "HIGH");
});

test("risk model routing selects the model-profile worker only", () => {
  const state = createInitialState();
  const low = materializeRiskRoute(task({ id: "risk-low", risk: { level: "LOW", factors: [] } }))[0];
  const medium = materializeRiskRoute(task({ id: "risk-medium", risk: { level: "MEDIUM", factors: [] } }))[0];
  const high = materializeRiskRoute(task({ id: "risk-high", risk: { level: "HIGH", factors: [] } }))[0];

  assert.equal(selectWorkerForRiskStage(state, low), "worker-1");
  assert.equal(selectWorkerForRiskStage(state, medium), "worker-2");
  assert.equal(selectWorkerForRiskStage(state, high), "worker-3");

  state.workers["worker-3"] = {
    id: "worker-3",
    status: "BUSY",
    active_task: "other-task",
  };
  assert.equal(selectWorkerForRiskStage(state, high), null);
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

    const state = readState(runtimeRoot);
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

test("high-risk _route assigns exactly one task to the HIGH model worker", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-risk-route-runtime-"));
  const taskDefinitionPath = join(runtimeRoot, "risk-task.json");
  const reportPath = join(runtimeRoot, "risk-report.json");
  const taskId = "risk-route-high";

  writeFileSync(
    taskDefinitionPath,
    JSON.stringify({
      id: taskId,
      mode: "implement",
      goal: "Change authorization boundary",
      acceptance_criteria: ["authorization behavior is preserved"],
      read_scope: ["src/auth"],
      write_scope: ["src/auth"],
      dependencies: [],
      validation: ["npm test"],
      context: [],
      constraints: [],
      risk: { level: "HIGH", factors: ["security_boundary"] },
    }),
  );

  try {
    const route = runCoordination(runtimeRoot, "coordinator", ["_route", taskDefinitionPath]);
    assert.equal(route.status, 0, route.stderr);

    const routed = readState(runtimeRoot);
    assert.deepEqual(Object.keys(routed.tasks), [taskId]);
    assert.equal(routed.tasks[taskId].status, "ASSIGNED");
    assert.equal(routed.tasks[taskId].assigned_worker, "worker-3");
    assert.equal(readRiskRouteMetadata(routed.tasks[taskId].definition)?.model_profile, "HIGH");

    assert.equal(runCoordination(runtimeRoot, "worker-3", ["_begin", "worker-3"]).status, 0);
    writeFileSync(
      reportPath,
      JSON.stringify({
        task_id: taskId,
        worker_id: "worker-3",
        result: "completed",
        summary: "high-risk task completed once",
        changed_paths: ["src/auth/example.ts"],
        validation: [],
        findings: [],
        followup_requests: [],
        summary_ref: "",
      }),
    );
    assert.equal(
      runCoordination(runtimeRoot, "worker-3", ["_report", "worker-3", reportPath]).status,
      0,
    );
    assert.equal(
      runCoordination(runtimeRoot, "coordinator", ["_accept", taskId]).status,
      0,
    );
    assert.equal(readState(runtimeRoot).tasks[taskId].status, "ACCEPTED");
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
  }
});

test("launcher honors explicit agent command and otherwise auto-detects", () => {
  assert.equal(selectAgentCommand("claude", ["codex"]), "claude");
  assert.equal(selectAgentCommand("", ["codex", "claude"]), "codex");
  assert.equal(selectAgentCommand(undefined, ["claude"]), "claude");
  assert.throws(() => selectAgentCommand("", []), /no Coding Agent CLI/);
});

test("pane command pins identity and working directory", () => {
  const command = buildPaneShellCommand(
    "/tmp/repo with space",
    "worker-2",
    "codex --model gpt-5.6-terra",
    "/tmp/runtime with space",
  );
  assert.match(command, /AWOP_AGENT_ID='worker-2'/);
  assert.match(command, /export AWOP_RUNTIME_ROOT='\/tmp\/runtime with space'/);
  assert.match(command, /cd '\/tmp\/repo with space'/);
  assert.match(command, /exec codex --model gpt-5\.6-terra$/);
});

test("role prompts hide manual orchestration from the human", () => {
  const runtimeRoot = "/tmp/awop-runtime";
  const coordinator = buildRolePrompt("coordinator", runtimeRoot);
  const worker = buildRolePrompt("worker-1", runtimeRoot);
  assert.match(coordinator, /Do not ask the human to run coordination commands/);
  assert.match(worker, /_report worker-1/);
  assert.match(worker, new RegExp(`${runtimeRoot}/tasks/<task-id>\\.json`));
  assert.doesNotMatch(`${coordinator} ${worker}`, /\.agents\/runtime/);
});

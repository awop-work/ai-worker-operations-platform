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
  type WorkerId,
} from "../../scripts/agents/coordination-lib.js";
import {
  buildRiskRoutePlan,
  classifyTaskRisk,
  materializeRiskRoute,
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
    write_scope: ["scripts/agents"],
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

test("risk route scales independent stages with risk level", () => {
  const low = materializeRiskRoute(
    task({
      id: "risk-low",
      goal: "Update documentation text",
      read_scope: ["docs"],
      write_scope: ["docs"],
      risk: { level: "LOW", factors: [] },
    }),
  );
  assert.deepEqual(low.map(({ id, mode }) => ({ id, mode })), [
    { id: "risk-low", mode: "implement" },
  ]);

  const medium = materializeRiskRoute(
    task({
      id: "risk-medium",
      goal: "Update a shared contract",
      read_scope: ["src/shared"],
      write_scope: ["src/shared"],
      risk: { level: "MEDIUM", factors: ["shared_contract"] },
    }),
  );
  assert.deepEqual(medium.map(({ id, mode }) => ({ id, mode })), [
    { id: "risk-medium.implement", mode: "implement" },
    { id: "risk-medium", mode: "verify" },
  ]);

  const highPlan = buildRiskRoutePlan(
    task({
      id: "risk-high",
      goal: "Change authorization boundary",
      write_scope: ["src/auth"],
      risk: { level: "HIGH", factors: ["security_boundary"] },
    }),
  );
  assert.deepEqual(highPlan.stages.map(({ stage, mode }) => ({ stage, mode })), [
    { stage: "implement", mode: "implement" },
    { stage: "review", mode: "review" },
    { stage: "verify", mode: "verify" },
  ]);
});

test("risk routing selects a distinct worker for later stages", () => {
  const state = createInitialState();
  const route = materializeRiskRoute(
    task({
      id: "risk-separation",
      goal: "Change authorization boundary",
      write_scope: ["src/auth"],
      risk: { level: "HIGH", factors: ["security_boundary"] },
    }),
  );
  const first = route[0];
  state.tasks[first.id] = {
    id: first.id,
    status: "ACCEPTED",
    definition: first,
    assigned_worker: null,
    attempt: 1,
    last_report: "reports/risk-separation.implement/attempt-01.json",
    review_note: null,
    archived_at: null,
    created_at: "x",
    updated_at: "x",
  };
  (state.tasks[first.id] as typeof state.tasks[string] & { completed_worker?: WorkerId }).completed_worker =
    "worker-1";

  assert.equal(selectWorkerForRiskStage(state, route[1]), "worker-2");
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

test("high-risk _route automatically advances across three distinct workers", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-risk-route-runtime-"));
  const rootTaskId = "risk-route-high";
  const taskDefinitionPath = join(runtimeRoot, "risk-task.json");
  const reportPath = join(runtimeRoot, "risk-report.json");

  writeFileSync(
    taskDefinitionPath,
    JSON.stringify({
      id: rootTaskId,
      mode: "implement",
      goal: "Change authorization boundary",
      acceptance_criteria: ["authorization behavior is preserved"],
      read_scope: ["scripts/agents"],
      write_scope: ["scripts/agents"],
      dependencies: [],
      validation: ["npm test"],
      context: [],
      constraints: [],
      risk: { level: "HIGH", factors: ["security_boundary"] },
    }),
  );

  function reportAndAccept(stageId: string): WorkerId {
    const before = readState(runtimeRoot);
    const stage = before.tasks[stageId];
    assert.equal(stage.status, "ASSIGNED");
    const workerId = stage.assigned_worker;
    assert.ok(workerId);

    assert.equal(runCoordination(runtimeRoot, workerId, ["_begin", workerId]).status, 0);
    writeFileSync(
      reportPath,
      JSON.stringify({
        task_id: stageId,
        worker_id: workerId,
        result: "completed",
        summary: `${stageId} completed`,
        changed_paths:
          stage.definition.mode === "implement" ? ["scripts/agents/coordination.ts"] : [],
        validation: [],
        findings: [],
        followup_requests: [],
        summary_ref: "",
      }),
    );
    assert.equal(
      runCoordination(runtimeRoot, workerId, ["_report", workerId, reportPath]).status,
      0,
    );
    assert.equal(
      runCoordination(runtimeRoot, "coordinator", ["_accept", stageId]).status,
      0,
    );
    return workerId;
  }

  try {
    const routeResult = runCoordination(runtimeRoot, "coordinator", ["_route", taskDefinitionPath]);
    assert.equal(routeResult.status, 0, routeResult.stderr);

    const routed = readState(runtimeRoot);
    assert.equal(routed.tasks[`${rootTaskId}.implement`].status, "ASSIGNED");
    assert.equal(routed.tasks[`${rootTaskId}.review`].status, "READY");
    assert.equal(routed.tasks[rootTaskId].status, "READY");
    assert.equal(readRiskRouteMetadata(routed.tasks[rootTaskId].definition)?.risk_level, "HIGH");

    const implementWorker = reportAndAccept(`${rootTaskId}.implement`);
    const afterImplement = readState(runtimeRoot);
    assert.equal(afterImplement.tasks[`${rootTaskId}.review`].status, "ASSIGNED");
    const reviewWorker = afterImplement.tasks[`${rootTaskId}.review`].assigned_worker;
    assert.ok(reviewWorker);
    assert.notEqual(reviewWorker, implementWorker);

    const acceptedReviewWorker = reportAndAccept(`${rootTaskId}.review`);
    assert.equal(acceptedReviewWorker, reviewWorker);
    const afterReview = readState(runtimeRoot);
    assert.equal(afterReview.tasks[rootTaskId].status, "ASSIGNED");
    const verifyWorker = afterReview.tasks[rootTaskId].assigned_worker;
    assert.ok(verifyWorker);
    assert.notEqual(verifyWorker, implementWorker);
    assert.notEqual(verifyWorker, reviewWorker);

    reportAndAccept(rootTaskId);
    const completed = readState(runtimeRoot);
    assert.equal(completed.tasks[rootTaskId].status, "ACCEPTED");
    assert.deepEqual(
      new Set([implementWorker, reviewWorker, verifyWorker]),
      new Set(["worker-1", "worker-2", "worker-3"]),
    );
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

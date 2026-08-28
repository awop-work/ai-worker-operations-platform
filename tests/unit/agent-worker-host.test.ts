import assert from "node:assert/strict";
import {
  chmodSync,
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
  buildCodexExecInvocation,
  buildWorkerResultSchema,
  buildWorkerTaskPrompt,
  executeTaskAttempt,
  resolveTaskReasoningEffort,
} from "../../scripts/agents/worker-host.js";
import {
  materializeRoutedTask,
} from "../../scripts/agents/risk-routing.js";
import {
  type CoordinationState,
  type TaskRecord,
  type WorkerId,
  validateTaskDefinition,
} from "../../scripts/agents/coordination-lib.js";

const repositoryRoot = process.cwd();
const coordinationScript = fileURLToPath(
  new URL("../../scripts/agents/coordination.js", import.meta.url),
);

function record(overrides: Record<string, unknown> = {}): TaskRecord {
  const definition = validateTaskDefinition({
    id: "worker-host-task",
    mode: "implement",
    goal: "Update a shared API contract",
    acceptance_criteria: ["targeted validation passes"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: ["src/example"],
    risk: { level: "HIGH", factors: [] },
    ...overrides,
  });
  return {
    id: definition.id,
    status: "ASSIGNED",
    definition,
    assigned_worker: "worker-2",
    attempt: 1,
    last_report: null,
    review_note: null,
    archived_at: null,
    created_at: "2026-08-28T00:00:00.000Z",
    updated_at: "2026-08-28T00:00:00.000Z",
  };
}

function dispatchTask(
  runtime: string,
  workerId: WorkerId,
  task: ReturnType<typeof validateTaskDefinition>,
): TaskRecord {
  const routed = materializeRoutedTask(task, workerId);
  const definitionPath = join(runtime, "dispatch-task.json");
  writeFileSync(definitionPath, `${JSON.stringify(routed, null, 2)}\n`, "utf8");
  const result = spawnSync(
    process.execPath,
    [coordinationScript, "_dispatch", workerId, definitionPath],
    {
      cwd: repositoryRoot,
      env: {
        ...process.env,
        AWOP_AGENT_ID: "coordinator",
        AWOP_RUNTIME_ROOT: runtime,
      },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return readState(runtime).tasks[routed.id];
}

function readState(runtime: string): CoordinationState {
  return JSON.parse(readFileSync(join(runtime, "state.json"), "utf8")) as CoordinationState;
}

function writeFakeCodex(
  directory: string,
  name: string,
  finalResult: Record<string, unknown> | null,
  exitStatus = 0,
): string {
  const path = join(directory, name);
  const json = finalResult === null ? "" : JSON.stringify(finalResult);
  const script = `#!/bin/sh
output=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --output-last-message|-o)
      output="$2"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done
${finalResult === null ? ":" : `printf '%s\\n' '${json.replaceAll("'", `'"'"'`)}' > "$output"`}
exit ${exitStatus}
`;
  writeFileSync(path, script, "utf8");
  chmodSync(path, 0o755);
  return path;
}

test("worker host runs one Task through codex exec with routed Luna effort", () => {
  const base = record();
  const routed = materializeRoutedTask(base.definition, "worker-2");
  const task = { ...base, definition: routed };
  const invocation = buildCodexExecInvocation(
    task,
    "worker-2",
    "/repo",
    "/repo/implementation-tasks/runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex-custom" },
    "/repo/result-schema.json",
    "/repo/codex-result.json",
  );

  assert.equal(invocation.command, "codex-custom");
  assert.equal(invocation.model, "gpt-5.6-luna");
  assert.equal(invocation.reasoningEffort, "high");
  assert.deepEqual(invocation.args.slice(0, 9), [
    "exec",
    "--model",
    "gpt-5.6-luna",
    "--sandbox",
    "workspace-write",
    "--cd",
    "/repo",
    "-c",
    "model_reasoning_effort=\"high\"",
  ]);
  assert.ok(invocation.args.includes("--output-schema"));
  assert.ok(invocation.args.includes("--output-last-message"));
  assert.equal(invocation.args.includes("--add-dir"), false);
  assert.match(invocation.prompt, /exactly one assigned Task/);
  assert.match(invocation.prompt, /Do not run _begin or _report/);
  assert.doesNotMatch(invocation.prompt, /npm run agents -- _report/);
});

test("worker result schema requires a machine-readable report payload", () => {
  const schema = buildWorkerResultSchema();
  assert.equal(schema.type, "object");
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, [
    "result",
    "summary",
    "changed_paths",
    "validation",
    "findings",
    "followup_requests",
    "summary_ref",
  ]);
});

test("worker host adds an external Runtime Root for Task access", () => {
  const base = record({
    id: "worker-host-external-runtime",
    goal: "Update documentation text",
    write_scope: ["docs"],
    read_scope: ["docs"],
    risk: { level: "LOW", factors: [] },
  });
  const routed = materializeRoutedTask(base.definition, "worker-2");
  const invocation = buildCodexExecInvocation(
    { ...base, definition: routed },
    "worker-2",
    "/repo",
    "/tmp/awop-runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex" },
    "/tmp/awop-runtime/schema.json",
    "/tmp/awop-runtime/output.json",
  );

  assert.equal(invocation.reasoningEffort, "low");
  const addDir = invocation.args.indexOf("--add-dir");
  assert.ok(addDir >= 0);
  assert.equal(invocation.args[addDir + 1], "/tmp/awop-runtime");
});

test("read-only Task prompt forbids repository mutation and leaves report submission to host", () => {
  const definition = validateTaskDefinition({
    id: "worker-host-review",
    mode: "review",
    goal: "Review the implementation",
    acceptance_criteria: ["findings are reported"],
    dependencies: [],
    validation: [],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: [],
    risk: { level: "MEDIUM", factors: [] },
  });
  const routed = materializeRoutedTask(definition, "worker-1");
  const task: TaskRecord = {
    id: routed.id,
    status: "IN_PROGRESS",
    definition: routed,
    assigned_worker: "worker-1",
    attempt: 2,
    last_report: null,
    review_note: null,
    archived_at: null,
    created_at: "2026-08-28T00:00:00.000Z",
    updated_at: "2026-08-28T00:00:00.000Z",
  };
  const prompt = buildWorkerTaskPrompt(
    task,
    "worker-1",
    "/repo/implementation-tasks/runtime/tasks/worker-host-review.json",
    "/repo/implementation-tasks/runtime",
  );
  assert.match(prompt, /mode review/);
  assert.match(prompt, /read-only: do not modify repository files/);
  assert.match(prompt, /Worker host owns both lifecycle transitions and report submission/);
  assert.doesNotMatch(prompt, /npm run agents -- _report/);
});

test("worker host submits structured Codex result as the coordination Report", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-report-"));
  try {
    const definition = validateTaskDefinition({
      id: "worker-host-report-success",
      mode: "implement",
      goal: "Update one focused implementation",
      acceptance_criteria: ["report is submitted"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["src/example"],
      write_scope: ["src/example"],
      risk: { level: "LOW", factors: [] },
    });
    const assigned = dispatchTask(runtime, "worker-2", definition);
    const fakeCodex = writeFakeCodex(runtime, "fake-codex-success", {
      result: "completed",
      summary: "Task completed and handed back to the host.",
      changed_paths: [],
      validation: [{ command: "npm test", result: "success" }],
      findings: [],
      followup_requests: [],
      summary_ref: "",
    });

    const status = executeTaskAttempt(assigned, "worker-2", runtime, {
      ...process.env,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
      AWOP_AGENT_ID: "worker-2",
      AWOP_RUNTIME_ROOT: runtime,
    });
    assert.equal(status, 0);

    const state = readState(runtime);
    const task = state.tasks[definition.id];
    assert.equal(task.status, "REPORTED");
    assert.equal(state.workers["worker-2"].status, "IDLE");
    assert.ok(task.last_report);
    const report = JSON.parse(
      readFileSync(join(runtime, task.last_report ?? ""), "utf8"),
    ) as { result: string; summary: string };
    assert.equal(report.result, "completed");
    assert.match(report.summary, /handed back to the host/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});

test("worker host converts missing Codex final output into a BLOCKED Report instead of leaving it unreported", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-missing-report-"));
  try {
    const definition = validateTaskDefinition({
      id: "worker-host-report-missing",
      mode: "implement",
      goal: "Exercise a missing final report",
      acceptance_criteria: ["host reports the failure"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["src/example"],
      write_scope: ["src/example"],
      risk: { level: "LOW", factors: [] },
    });
    const assigned = dispatchTask(runtime, "worker-1", definition);
    const fakeCodex = writeFakeCodex(runtime, "fake-codex-no-output", null, 0);

    const status = executeTaskAttempt(assigned, "worker-1", runtime, {
      ...process.env,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
      AWOP_AGENT_ID: "worker-1",
      AWOP_RUNTIME_ROOT: runtime,
    });
    assert.equal(status, 0);

    const state = readState(runtime);
    const task = state.tasks[definition.id];
    assert.equal(task.status, "BLOCKED");
    assert.notEqual(task.status, "CANCELED");
    assert.equal(state.workers["worker-1"].status, "IDLE");
    assert.ok(task.last_report);
    const report = JSON.parse(
      readFileSync(join(runtime, task.last_report ?? ""), "utf8"),
    ) as { result: string; summary: string; findings: string[] };
    assert.equal(report.result, "blocked");
    assert.match(report.summary, /without a valid structured result/);
    assert.ok(report.findings.some((finding) => finding.includes("unreported changes")));
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});

test("worker host rejects routing metadata assigned to another Worker", () => {
  const base = record();
  const routed = materializeRoutedTask(base.definition, "worker-3");
  assert.throws(
    () => resolveTaskReasoningEffort(routed, "worker-2"),
    /does not match fixed host/,
  );
});

test("direct recovery Task derives complexity-aware effort without routing metadata", () => {
  const definition = validateTaskDefinition({
    id: "worker-host-direct-max",
    mode: "implement",
    goal: "Change authentication token persistence",
    acceptance_criteria: ["security checks pass"],
    dependencies: [],
    validation: [],
    context: [],
    constraints: [],
    read_scope: ["src/auth"],
    write_scope: ["src/auth"],
  });
  assert.equal(resolveTaskReasoningEffort(definition, "worker-1"), "high");
});

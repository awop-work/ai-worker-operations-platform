import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

import { resolveAgentCliInvocation } from "../../scripts/agents/agent-cli.js";
import {
  NATIVE_FORK_TURNS,
  NATIVE_MAX_CONCURRENT_THREADS,
  NATIVE_MAX_WORKERS,
  resolveRepositoryRoot,
} from "../../scripts/agents/native-subagents.js";
import { buildNativeSessionInvocation } from "../../scripts/agents/native-session.js";
import { WORKER_MODEL } from "../../scripts/agents/risk-routing.js";

const repositoryRoot = resolveRepositoryRoot();
const coordinationScript = fileURLToPath(new URL("../../scripts/agents/coordination.js", import.meta.url));
const riskDispatchScript = fileURLToPath(new URL("../../scripts/agents/risk-dispatch.js", import.meta.url));
const nativeSubagentsScript = fileURLToPath(new URL("../../scripts/agents/native-subagents.js", import.meta.url));

function coordinatorEnvironment(runtimeRoot: string, overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH ?? "/usr/bin:/bin",
    ...overrides,
    AWOP_AGENT_ID: "coordinator",
    AWOP_RUNTIME_ROOT: runtimeRoot,
  };
}

function initializeRuntime(runtimeRoot: string): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_validate"], {
    cwd: repositoryRoot,
    env: coordinatorEnvironment(runtimeRoot),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
}

function writeTaskDefinition(directory: string, id: string): string {
  const taskPath = join(directory, `${id}.json`);
  writeFileSync(
    taskPath,
    JSON.stringify({
      id,
      mode: "implement",
      goal: "Update one isolated documentation area for the Native Subagent adapter test",
      acceptance_criteria: ["the assigned task can use the AWOP report lifecycle"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["docs"],
      write_scope: ["docs/native-subagents-test"],
    }),
    "utf8",
  );
  return taskPath;
}

function dispatchTask(runtimeRoot: string, taskPath: string): void {
  const result = spawnSync(process.execPath, [riskDispatchScript, taskPath], {
    cwd: repositoryRoot,
    env: coordinatorEnvironment(runtimeRoot),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /assigned .* -> worker-1/);
}

function prepareTask(runtimeRoot: string): {
  worker_id: string;
  task_id: string;
  task_name: string;
  model: string;
  reasoning_effort: string;
  fork_turns: string;
  result_schema_path: string;
  result_path: string;
  message: string;
} {
  const result = spawnSync(process.execPath, [nativeSubagentsScript, "prepare", "worker-1"], {
    cwd: repositoryRoot,
    env: coordinatorEnvironment(runtimeRoot),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout) as ReturnType<typeof prepareTask>;
}

test("native mode keeps three logical workers but reserves one thread for the Coordinator", () => {
  assert.equal(NATIVE_MAX_WORKERS, 3);
  assert.equal(NATIVE_MAX_CONCURRENT_THREADS, 4);
  assert.equal(NATIVE_FORK_TURNS, "none");
});

test("native Coordinator invocation enables V2 model routing without changing global Codex config", () => {
  const externalRuntime = mkdtempSync(join(tmpdir(), "awop-native-runtime-"));
  try {
    const invocation = buildNativeSessionInvocation(repositoryRoot, externalRuntime, {
      PATH: process.env.PATH,
      AWOP_BASE_AGENT_COMMAND: "codex",
    });

    assert.equal(invocation.command, "codex");
    assert.equal(invocation.env.AWOP_AGENT_ID, "coordinator");
    assert.equal(invocation.env.AWOP_WORKER_EXECUTION, "native-subagents");
    assert.deepEqual(
      invocation.args.filter((arg) => arg.startsWith("features.multi_agent_v2")),
      [
        "features.multi_agent_v2.enabled=true",
        "features.multi_agent_v2.max_concurrent_threads_per_session=4",
        "features.multi_agent_v2.expose_spawn_agent_model_overrides=true",
        "features.multi_agent_v2.wait_agent_enabled=true",
      ],
    );
    assert.ok(invocation.args.includes(`agents.default_subagent_model=\"${WORKER_MODEL}\"`));
    assert.ok(invocation.args.includes('agents.default_subagent_reasoning_effort="medium"'));
    const addDirIndex = invocation.args.indexOf("--add-dir");
    assert.notEqual(addDirIndex, -1);
    assert.equal(invocation.args[addDirIndex + 1], externalRuntime);
  } finally {
    rmSync(externalRuntime, { recursive: true, force: true });
  }
});

test("agent CLI routes Native Subagent commands without replacing classic start", () => {
  assert.equal(resolveAgentCliInvocation(["start"]).kind, "launcher");
  assert.equal(resolveAgentCliInvocation(["start-native"]).kind, "native-session");

  const prepare = resolveAgentCliInvocation(["_native-prepare", "worker-2"]);
  assert.equal(prepare.kind, "native-subagents");
  assert.deepEqual(prepare.args, ["prepare", "worker-2"]);
});

test("Native Subagent result returns through the existing AWOP Report lifecycle", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-native-report-"));
  const definitions = mkdtempSync(join(tmpdir(), "awop-native-definitions-"));
  try {
    initializeRuntime(runtimeRoot);
    const taskPath = writeTaskDefinition(definitions, "native-report-test");
    dispatchTask(runtimeRoot, taskPath);

    const preparation = prepareTask(runtimeRoot);
    assert.equal(preparation.worker_id, "worker-1");
    assert.equal(preparation.task_id, "native-report-test");
    assert.equal(preparation.model, WORKER_MODEL);
    assert.equal(preparation.fork_turns, "none");
    assert.ok(["low", "medium", "high", "max"].includes(preparation.reasoning_effort));
    assert.match(preparation.message, /parent context was intentionally not forked/i);
    assert.equal(existsSync(preparation.result_schema_path), true);

    const stateAfterPrepare = JSON.parse(
      readFileSync(join(runtimeRoot, "state.json"), "utf8"),
    ) as { tasks: Record<string, { status: string }> };
    assert.equal(stateAfterPrepare.tasks["native-report-test"]?.status, "IN_PROGRESS");

    writeFileSync(
      preparation.result_path,
      `${JSON.stringify({
        result: "completed",
        summary: "Native result adapter completed",
        changed_paths: [],
        validation: [],
        findings: [],
        followup_requests: [],
        summary_ref: "",
      })}\n`,
      "utf8",
    );

    const submitted = spawnSync(process.execPath, [nativeSubagentsScript, "submit", "worker-1"], {
      cwd: repositoryRoot,
      env: coordinatorEnvironment(runtimeRoot),
      encoding: "utf8",
    });
    assert.equal(submitted.status, 0, submitted.stderr);
    assert.match(submitted.stdout, /native-report-test -> REPORTED; worker-1 is IDLE/);

    const state = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8")) as {
      workers: Record<string, { status: string; active_task: string | null }>;
      tasks: Record<string, { status: string; last_report: string | null }>;
    };
    assert.equal(state.tasks["native-report-test"]?.status, "REPORTED");
    assert.match(state.tasks["native-report-test"]?.last_report ?? "", /reports\/native-report-test/);
    assert.deepEqual(state.workers["worker-1"], {
      id: "worker-1",
      status: "IDLE",
      active_task: null,
    });
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
    rmSync(definitions, { recursive: true, force: true });
  }
});

test("Native failure can fall back to one codex exec attempt without redispatching the Task", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-native-fallback-"));
  const definitions = mkdtempSync(join(tmpdir(), "awop-native-fallback-definitions-"));
  const fakeBin = mkdtempSync(join(tmpdir(), "awop-native-fake-codex-"));
  const fakeCodex = join(fakeBin, "fake-codex");

  writeFileSync(
    fakeCodex,
    `#!/usr/bin/env node\nconst { writeFileSync } = require("node:fs");\nconst args = process.argv.slice(2);\nconst outputIndex = args.indexOf("--output-last-message");\nif (outputIndex < 0 || !args[outputIndex + 1]) process.exit(2);\nwriteFileSync(args[outputIndex + 1], JSON.stringify({ result: "completed", summary: "fallback completed", changed_paths: [], validation: [], findings: [], followup_requests: [], summary_ref: "" }) + "\\n", "utf8");\n`,
    "utf8",
  );
  chmodSync(fakeCodex, 0o755);

  try {
    initializeRuntime(runtimeRoot);
    const taskPath = writeTaskDefinition(definitions, "native-fallback-test");
    dispatchTask(runtimeRoot, taskPath);
    prepareTask(runtimeRoot);

    const fallback = spawnSync(process.execPath, [nativeSubagentsScript, "fallback", "worker-1"], {
      cwd: repositoryRoot,
      env: coordinatorEnvironment(runtimeRoot, { AWOP_BASE_AGENT_COMMAND: fakeCodex }),
      encoding: "utf8",
    });
    assert.equal(fallback.status, 0, fallback.stderr);
    assert.match(fallback.stdout, /falling back native-fallback-test\/worker-1 to codex exec/);
    assert.match(fallback.stdout, /native-fallback-test -> REPORTED; worker-1 is IDLE/);

    const state = JSON.parse(readFileSync(join(runtimeRoot, "state.json"), "utf8")) as {
      tasks: Record<string, { status: string; attempt: number }>;
    };
    assert.equal(state.tasks["native-fallback-test"]?.status, "REPORTED");
    assert.equal(state.tasks["native-fallback-test"]?.attempt, 1);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
    rmSync(definitions, { recursive: true, force: true });
    rmSync(fakeBin, { recursive: true, force: true });
  }
});

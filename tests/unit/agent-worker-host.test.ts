import assert from "node:assert/strict";
import {
  existsSync,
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
  buildCoordinationEnvironment,
  buildCodexExecInvocation,
  buildWorkerResultSchema,
  buildWorkerTaskPrompt,
  buildWorkerChildEnvironment,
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
  ENVIRONMENT_PROFILES,
  normalizeEnvironmentProfile,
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

function writeEnvironmentInspectingFakeCodex(
  directory: string,
  name: string,
  marker: string,
): string {
  const path = join(directory, name);
  const result = "{\"result\":\"completed\",\"summary\":\"environment inspected\",\"changed_paths\":[],\"validation\":[],\"findings\":[],\"followup_requests\":[],\"summary_ref\":\"\"}";
  const script = [
    "#!/bin/sh",
    "output=\"\"",
    "while [ \"$#\" -gt 0 ]; do",
    "  case \"$1\" in",
    "    --output-last-message|-o)",
    "      output=\"$2\"",
    "      shift 2",
    "      ;;",
    "    *)",
    "      shift",
    "      ;;",
    "  esac",
    "done",
    "printf '%s|%s|%s|%s|%s|%s' \"${DATABASE_URL:+set}\" \"${TEST_DATABASE_URL:+set}\" \"${HOME:+set}\" \"${DOCKER_HOST:+set}\" \"${SSH_AUTH_SOCK:+set}\" \"${GIT_ASKPASS:+set}\" > '" + marker + "'",
    "printf '%s\\n' '" + result + "' > \"$output\"",
    "exit 0",
    "",
  ].join("\n");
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
test("worker host resolves relative and absolute execution worktrees once", () => {
  const target = {
    repository_root: "/repo",
    worktree: "worktree",
    branch: "main",
    expected_head: "a".repeat(40),
    allowed_dirty_paths: [],
  };
  const relativeTask = record({
    id: "worker-host-relative-worktree",
    execution_target: target,
  });
  const relativeInvocation = buildCodexExecInvocation(
    relativeTask,
    "worker-2",
    "/repo",
    "/runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex" },
    "/runtime/schema.json",
    "/runtime/output.json",
  );
  assert.equal(relativeInvocation.args[6], "/repo/worktree");

  const absoluteInvocation = buildCodexExecInvocation(
    {
      ...relativeTask,
      definition: validateTaskDefinition({
        ...relativeTask.definition,
        id: "worker-host-absolute-worktree",
        execution_target: { ...target, worktree: "/repo/worktree" },
      }),
    },
    "worker-2",
    "/repo",
    "/runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex" },
    "/runtime/schema.json",
    "/runtime/output.json",
  );
  assert.equal(absoluteInvocation.args[6], "/repo/worktree");

  const preflightedInvocation = buildCodexExecInvocation(
    relativeTask,
    "worker-2",
    "/repo/worktree",
    "/runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex" },
    "/runtime/schema.json",
    "/runtime/output.json",
    "/repo/worktree",
  );
  assert.equal(preflightedInvocation.args[6], "/repo/worktree");
});

test("Task environment profiles normalize legacy definitions and reject unknown profiles", () => {
  assert.deepEqual(ENVIRONMENT_PROFILES, ["none", "local-test-db"]);
  assert.equal(normalizeEnvironmentProfile(undefined), "none");
  assert.equal(record().definition.environment_profile, "none");
  assert.equal(
    record({
      id: "worker-host-local-profile",
      environment_profile: " local-test-db ",
    }).definition.environment_profile,
    "local-test-db",
  );
  assert.throws(
    () => record({ id: "worker-host-invalid-profile", environment_profile: "parent" }),
    /task\.environment_profile must be one of/,
  );
  assert.throws(
    () => record({ id: "worker-host-null-profile", environment_profile: null }),
    /task\.environment_profile must be one of/,
  );
});

test("none and local-test-db rebuild child environments from an explicit allowlist", () => {
  const sourceDatabaseUrl =
    "postgresql://127.0.0.1:5432/awop_test?schema=public";
  const sourceEnvironment: NodeJS.ProcessEnv = {
    PATH: "/synthetic/bin",
    HOME: "/synthetic-home",
    DATABASE_URL: "postgresql://127.0.0.1:5432/awop_dev?schema=public",
    TEST_DATABASE_URL: sourceDatabaseUrl,
    DOCKER_HOST: "unix:///synthetic/docker.sock",
    DOCKER_CONFIG: "/synthetic/docker",
    SSH_AUTH_SOCK: "/synthetic/ssh-agent.sock",
    GIT_ASKPASS: "/synthetic/git-askpass",
    AWOP_BASE_AGENT_COMMAND: "synthetic-codex",
    AWOP_WORKER_POLL_MS: "50",
  };

  const none = buildWorkerChildEnvironment(
    record().definition,
    "worker-2",
    "/runtime",
    sourceEnvironment,
  );
  assert.deepEqual(none, {
    PATH: "/synthetic/bin",
    AWOP_AGENT_ID: "worker-2",
    AWOP_RUNTIME_ROOT: "/runtime",
  });
  assert.deepEqual(
    buildCoordinationEnvironment("/runtime", "worker-2", sourceEnvironment),
    none,
  );

  const local = buildWorkerChildEnvironment(
    record({ id: "worker-host-local-environment", environment_profile: "local-test-db" }).definition,
    "worker-2",
    "/runtime",
    sourceEnvironment,
  );
  assert.equal(local.DATABASE_URL, sourceDatabaseUrl);
  assert.equal(local.TEST_DATABASE_URL, sourceDatabaseUrl);
  assert.equal(local.HOME, undefined);
  assert.equal(local.DOCKER_HOST, undefined);
  assert.equal(local.DOCKER_CONFIG, undefined);
  assert.equal(local.SSH_AUTH_SOCK, undefined);
  assert.equal(local.GIT_ASKPASS, undefined);
  assert.equal(local.AWOP_BASE_AGENT_COMMAND, undefined);
  assert.equal(local.AWOP_WORKER_POLL_MS, undefined);
});

test("local-test-db rejects missing, non-loopback, non-dedicated, and shared database sources", () => {
  const definition = record({
    id: "worker-host-unsafe-local-environment",
    environment_profile: "local-test-db",
  }).definition;
  const developmentUrl =
    "postgresql://127.0.0.1:5432/awop_dev?schema=public";
  const cases: Array<[string, string | undefined, string]> = [
    ["missing", undefined, developmentUrl],
    [
      "external",
      "postgresql://example.invalid:5432/awop_test",
      developmentUrl,
    ],
    [
      "wrong database",
      "postgresql://127.0.0.1:5432/awop_dev",
      developmentUrl,
    ],
    [
      "same identity",
      "postgresql://localhost:5432/awop_test?schema=public",
      "postgresql://127.0.0.1:5432/awop_test?schema=public",
    ],
  ];

  for (const [name, source, databaseUrl] of cases) {
    assert.throws(
      () =>
        buildWorkerChildEnvironment(definition, "worker-2", "/runtime", {
          PATH: "/synthetic/bin",
          DATABASE_URL: databaseUrl,
          TEST_DATABASE_URL: source,
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error, name);
        assert.match(error.message, /local-test-db source/);
        return true;
      },
    );
  }
});

test("local-test-db is injected only into the Codex child and never into coordination reports", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-local-db-"));
  const sourceDatabaseUrl =
    "postgresql://127.0.0.1:5432/awop_test?schema=public";
  try {
    const definition = validateTaskDefinition({
      id: "worker-host-local-child-environment",
      mode: "implement",
      goal: "Run local database validation",
      acceptance_criteria: ["child receives the approved test database"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["src/example"],
      write_scope: ["src/example"],
      environment_profile: "local-test-db",
    });
    const assigned = dispatchTask(runtime, "worker-2", definition);
    const marker = join(runtime, "child-environment");
    const fakeCodex = writeEnvironmentInspectingFakeCodex(
      runtime,
      "fake-codex-environment",
      marker,
    );

    const status = executeTaskAttempt(assigned, "worker-2", runtime, {
      PATH: "/usr/bin:/bin",
      HOME: "/synthetic-home",
      DATABASE_URL: "postgresql://127.0.0.1:5432/awop_dev?schema=public",
      TEST_DATABASE_URL: sourceDatabaseUrl,
      DOCKER_HOST: "unix:///synthetic/docker.sock",
      SSH_AUTH_SOCK: "/synthetic/ssh-agent.sock",
      GIT_ASKPASS: "/synthetic/git-askpass",
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
    });
    assert.equal(status, 0);
    assert.equal(readFileSync(marker, "utf8"), "set|set||||");
    const storedTask = readFileSync(join(runtime, "tasks", definition.id + ".json"), "utf8");
    assert.match(storedTask, /"environment_profile": "local-test-db"/);
    assert.doesNotMatch(storedTask, /postgresql:|awop_test/);

    const state = readState(runtime);
    const task = state.tasks[definition.id];
    assert.equal(task.status, "REPORTED");
    assert.ok(task.last_report);
    const report = readFileSync(join(runtime, task.last_report ?? ""), "utf8");
    assert.doesNotMatch(report, /postgresql:|awop_test/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});

test("unsafe local-test-db source blocks before Codex starts and releases the Worker", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-local-db-blocked-"));
  try {
    const definition = validateTaskDefinition({
      id: "worker-host-local-source-blocked",
      mode: "implement",
      goal: "Run local database validation",
      acceptance_criteria: ["unsafe source is blocked"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["src/example"],
      write_scope: ["src/example"],
      environment_profile: "local-test-db",
    });
    const assigned = dispatchTask(runtime, "worker-1", definition);
    const marker = join(runtime, "codex-must-not-start");
    const fakeCodex = writeEnvironmentInspectingFakeCodex(
      runtime,
      "fake-codex-should-not-start",
      marker,
    );

    const status = executeTaskAttempt(assigned, "worker-1", runtime, {
      PATH: "/usr/bin:/bin",
      DATABASE_URL: "postgresql://127.0.0.1:5432/awop_dev",
      TEST_DATABASE_URL: undefined,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
    });
    assert.equal(status, 1);

    const state = readState(runtime);
    const task = state.tasks[definition.id];
    assert.equal(task.status, "BLOCKED");
    assert.equal(state.workers["worker-1"].status, "IDLE");
    assert.equal(existsSync(marker), false);
    assert.ok(task.last_report);
    const report = readFileSync(join(runtime, task.last_report ?? ""), "utf8");
    assert.match(report, /environment profile was blocked/);
    assert.doesNotMatch(report, /postgresql:|awop_test/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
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
test("worker host submits a BLOCKED Report without starting Codex on target preflight failure", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-preflight-"));
  try {
    const definition = validateTaskDefinition({
      id: "worker-host-preflight-failure",
      mode: "review",
      goal: "Review one focused implementation",
      acceptance_criteria: ["preflight failure is reported"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["scripts/agents"],
      write_scope: [],
      execution_target: {
        repository_root: repositoryRoot,
        worktree: repositoryRoot,
        branch: spawnSync("git", ["branch", "--show-current"], {
          cwd: repositoryRoot,
          encoding: "utf8",
        }).stdout.trim(),
        expected_head: spawnSync("git", ["rev-parse", "HEAD"], {
          cwd: repositoryRoot,
          encoding: "utf8",
        }).stdout.trim(),
        allowed_dirty_paths: [],
      },
      risk: { level: "LOW", factors: [] },
    });
    const assigned = dispatchTask(runtime, "worker-1", definition);
    const state = readState(runtime);
    (
      state.tasks[definition.id].definition as TaskRecord["definition"] & {
        execution_target: { branch: string };
      }
    ).execution_target.branch = "branch-that-does-not-exist";
    writeFileSync(join(runtime, "state.json"), `${JSON.stringify(state, null, 2)}\n`, "utf8");

    const marker = join(runtime, "codex-started");
    const fakeCodex = join(runtime, "fake-codex-should-not-run");
    writeFileSync(
      fakeCodex,
      `#!/bin/sh\nprintf started > '${marker}'\nexit 0\n`,
      "utf8",
    );
    chmodSync(fakeCodex, 0o755);

    const status = executeTaskAttempt(assigned, "worker-1", runtime, {
      ...process.env,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
      AWOP_AGENT_ID: "worker-1",
      AWOP_RUNTIME_ROOT: runtime,
    });
    assert.equal(status, 1);

    const finalState = readState(runtime);
    const task = finalState.tasks[definition.id];
    assert.equal(task.status, "BLOCKED");
    assert.equal(finalState.workers["worker-1"].status, "IDLE");
    assert.equal(existsSync(marker), false);
    assert.ok(task.last_report);
    const report = JSON.parse(
      readFileSync(join(runtime, task.last_report ?? ""), "utf8"),
    ) as { result: string; summary: string };
    assert.equal(report.result, "blocked");
    assert.match(report.summary, /preflight blocked/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});

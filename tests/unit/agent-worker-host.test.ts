import assert from "node:assert/strict";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

import {
  buildCoordinationEnvironment,
  buildCodexExecInvocation,
  buildWorkerChildEnvironment,
  buildWorkerResultSchema,
  buildWorkerTicketPrompt,
  executeTicketAttempt,
  resolveAttemptReasoningEffort,
} from "../../scripts/agents/worker-host.js";
import {
  type AttemptRecord,
  type CoordinationState,
} from "../../scripts/agents/coordination-lib.js";

const repositoryRoot = process.cwd();
const coordinationScript = fileURLToPath(
  new URL("../../scripts/agents/coordination.js", import.meta.url),
);

function ticketMarkdown(id: string): string {
  return `# ${id}: Worker host fixture

- 状態：BACKLOG
- 優先度：P0
- 見積もり：1人日
- 対応要件：該当なし
- 対応AC：該当なし
- 依存：なし

## 目的

Update a focused implementation.

## Write Scope

- \`src/example\`

## 対象

- [ ] focused implementation

## 対象外

- Scope外変更

## 受け入れ条件

- [ ] targeted validation passes

## 検証

- [ ] npm test
`;
}

function createTicketFixture(id: string): { directory: string; path: string } {
  const parent = join(repositoryRoot, "implementation-tasks", "runtime");
  mkdirSync(parent, { recursive: true });
  const directory = mkdtempSync(join(parent, "worker-host-test-"));
  const absolute = join(directory, `${id}.md`);
  writeFileSync(absolute, ticketMarkdown(id), "utf8");
  return {
    directory,
    path: relative(repositoryRoot, absolute).replaceAll("\\", "/"),
  };
}

function runCoordination(runtime: string, agentId: string, args: string[]) {
  return spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: repositoryRoot,
    env: {
      ...process.env,
      AWOP_AGENT_ID: agentId,
      AWOP_RUNTIME_ROOT: runtime,
    },
    encoding: "utf8",
  });
}

function readState(runtime: string): CoordinationState {
  return JSON.parse(readFileSync(join(runtime, "state.json"), "utf8")) as CoordinationState;
}

function dispatchTicket(runtime: string, ticketPath: string, ticketId: string): AttemptRecord {
  const ready = runCoordination(runtime, "coordinator", ["_ready", ticketPath]);
  assert.equal(ready.status, 0, ready.stderr);
  const dispatched = runCoordination(runtime, "coordinator", ["_dispatch", ticketPath]);
  assert.equal(dispatched.status, 0, dispatched.stderr);
  return readState(runtime).attempts[ticketId];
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

test("worker invocation reads a formal Ticket and uses routed Luna effort", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-invocation-"));
  const fixture = createTicketFixture("AWOP-99-11");
  try {
    const attempt = dispatchTicket(runtime, fixture.path, "AWOP-99-11");
    const invocation = buildCodexExecInvocation(
      attempt,
      "worker-1",
      repositoryRoot,
      runtime,
      { AWOP_BASE_AGENT_COMMAND: "codex-custom" },
      join(runtime, "schema.json"),
      join(runtime, "result.json"),
    );
    assert.equal(invocation.command, "codex-custom");
    assert.equal(invocation.model, "gpt-5.6-luna");
    assert.equal(invocation.reasoningEffort, "medium");
    assert.match(invocation.prompt, /formal Ticket AWOP-99-11/i);
    assert.match(invocation.prompt, new RegExp(fixture.path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.doesNotMatch(invocation.prompt, /Task record is/);
    assert.equal(invocation.args[6], repositoryRoot);
    assert.ok(attempt.execution_target);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("worker result schema keeps completed, partial, and blocked as Worker outcomes", () => {
  const schema = buildWorkerResultSchema();
  assert.equal(schema.type, "object");
  assert.equal(schema.additionalProperties, false);
  const properties = schema.properties as Record<string, unknown>;
  const result = properties.result as { enum: string[] };
  assert.deepEqual(result.enum, ["completed", "partial", "blocked"]);
});

test("retry prompt carries previous report and Coordinator feedback", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-retry-"));
  const fixture = createTicketFixture("AWOP-99-12");
  try {
    const base = dispatchTicket(runtime, fixture.path, "AWOP-99-12");
    const attempt: AttemptRecord = {
      ...base,
      attempt: 2,
      last_report: "reports/AWOP-99-12/attempt-01.json",
      feedback: "Add the missing negative case",
    };
    const prompt = buildWorkerTicketPrompt(attempt, "worker-1", runtime, repositoryRoot);
    assert.match(prompt, /attempt-01\.json/);
    assert.match(prompt, /Add the missing negative case/);
    assert.match(prompt, /Recover from the current repository state/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("completed Worker outcome moves only the attempt to REVIEW", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-completed-"));
  const fixture = createTicketFixture("AWOP-99-13");
  try {
    const attempt = dispatchTicket(runtime, fixture.path, "AWOP-99-13");
    const fakeCodex = writeFakeCodex(runtime, "fake-codex-success", {
      result: "completed",
      summary: "done",
      changed_paths: [],
      validation: [{ command: "npm test", result: "success" }],
      findings: [],
      followup_requests: [],
      summary_ref: "",
    });
    const status = executeTicketAttempt(attempt, "worker-1", runtime, {
      ...process.env,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
      AWOP_AGENT_ID: "worker-1",
      AWOP_RUNTIME_ROOT: runtime,
    });
    assert.equal(status, 0);
    const state = readState(runtime);
    assert.equal(state.attempts["AWOP-99-13"].phase, "REVIEW");
    assert.equal(state.attempts["AWOP-99-13"].outcome, "completed");
    assert.equal(state.workers["worker-1"].status, "IDLE");
    assert.match(readFileSync(join(repositoryRoot, fixture.path), "utf8"), /- 状態：IN_PROGRESS/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("missing structured output becomes exec_error without blocking the Ticket", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-exec-error-"));
  const fixture = createTicketFixture("AWOP-99-14");
  try {
    const attempt = dispatchTicket(runtime, fixture.path, "AWOP-99-14");
    const fakeCodex = writeFakeCodex(runtime, "fake-codex-no-output", null, 0);
    const status = executeTicketAttempt(attempt, "worker-1", runtime, {
      ...process.env,
      AWOP_BASE_AGENT_COMMAND: fakeCodex,
      AWOP_AGENT_ID: "worker-1",
      AWOP_RUNTIME_ROOT: runtime,
    });
    assert.equal(status, 0);
    const state = readState(runtime);
    assert.equal(state.attempts["AWOP-99-14"].phase, "REVIEW");
    assert.equal(state.attempts["AWOP-99-14"].outcome, "exec_error");
    assert.match(readFileSync(join(repositoryRoot, fixture.path), "utf8"), /- 状態：IN_PROGRESS/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("none and local-test-db child environments use an explicit allowlist", () => {
  const sourceDatabaseUrl = "postgresql://127.0.0.1:5432/awop_test?schema=public";
  const sourceEnvironment: NodeJS.ProcessEnv = {
    PATH: "/synthetic/bin",
    HOME: "/synthetic-home",
    DATABASE_URL: "postgresql://127.0.0.1:5432/awop_dev?schema=public",
    TEST_DATABASE_URL: sourceDatabaseUrl,
    SSH_AUTH_SOCK: "/synthetic/ssh-agent.sock",
  };
  const none = buildWorkerChildEnvironment("none", "worker-2", "/runtime", sourceEnvironment);
  assert.deepEqual(none, {
    PATH: "/synthetic/bin",
    AWOP_AGENT_ID: "worker-2",
    AWOP_RUNTIME_ROOT: "/runtime",
  });
  assert.deepEqual(buildCoordinationEnvironment("/runtime", "worker-2", sourceEnvironment), none);

  const local = buildWorkerChildEnvironment("local-test-db", "worker-2", "/runtime", sourceEnvironment);
  assert.equal(local.DATABASE_URL, sourceDatabaseUrl);
  assert.equal(local.TEST_DATABASE_URL, sourceDatabaseUrl);
  assert.equal(local.HOME, undefined);
  assert.equal(local.SSH_AUTH_SOCK, undefined);
});

test("attempt reasoning uses stored final routing metadata", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-worker-effort-"));
  const fixture = createTicketFixture("AWOP-99-15");
  try {
    const attempt = dispatchTicket(runtime, fixture.path, "AWOP-99-15");
    assert.equal(resolveAttemptReasoningEffort(attempt, "worker-1", repositoryRoot), "medium");
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

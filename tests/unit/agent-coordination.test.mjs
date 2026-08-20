import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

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
} from "../../scripts/agents/coordination-lib.mjs";

function task(overrides = {}) {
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
    () => assertCanDispatch(state, task({ id: "dev-task-002", write_scope: ["scripts/agents/lib"] }), "worker-2"),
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
    () => assertCanDispatch(state, task({ id: "dev-task-002", write_scope: ["src/next"], dependencies: ["dep"] }), "worker-1"),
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
    () => validateReport({ task_id: "dev-task-001", worker_id: "worker-4", result: "completed", summary: "done" }),
    /worker_id/,
  );
});

test("launcher honors explicit agent command and otherwise auto-detects", () => {
  assert.equal(selectAgentCommand("claude --model opus", ["codex"]), "claude --model opus");
  assert.equal(selectAgentCommand("", ["codex", "claude"]), "codex");
  assert.equal(selectAgentCommand(undefined, ["claude"]), "claude");
  assert.throws(() => selectAgentCommand("", []), /no Coding Agent CLI/);
});

test("pane command pins identity and working directory", () => {
  const command = buildPaneShellCommand("/tmp/repo with space", "worker-2", "codex");
  assert.match(command, /AWOP_AGENT_ID='worker-2'/);
  assert.match(command, /cd '\/tmp\/repo with space'/);
  assert.match(command, /exec codex$/);
});

test("role prompts hide manual orchestration from the human", () => {
  const coordinator = buildRolePrompt("coordinator");
  const worker = buildRolePrompt("worker-1");
  assert.match(coordinator, /Do not ask the human to run coordination commands/);
  assert.match(coordinator, /_dispatch/);
  assert.match(worker, /_report worker-1/);
});

test("start/status/stop launcher manages four panes through tmux", () => {
  const repositoryRoot = resolve(import.meta.dirname, "../..");
  const runtime = join(repositoryRoot, ".agents/runtime");
  const fakeRoot = mkdtempSync(join(tmpdir(), "awop-agent-launcher-"));
  const fakeBin = join(fakeRoot, "bin");
  const fakeState = join(fakeRoot, "running");
  const fakeCounter = join(fakeRoot, "counter");
  mkdirSync(fakeBin, { recursive: true });

  const tmuxScript = `#!/bin/sh
state='${fakeState}'
counter='${fakeCounter}'
cmd="$1"; shift || true
case "$cmd" in
  has-session) [ -f "$state" ] && exit 0 || exit 1 ;;
  new-session) touch "$state"; echo 0 > "$counter"; exit 0 ;;
  display-message) echo '%0'; exit 0 ;;
  split-window) n=$(cat "$counter"); n=$((n+1)); echo "$n" > "$counter"; echo "%$n"; exit 0 ;;
  select-layout|select-pane|send-keys) exit 0 ;;
  kill-session) rm -f "$state"; exit 0 ;;
  switch-client|attach-session) exit 0 ;;
  *) exit 0 ;;
esac
`;
  writeFileSync(join(fakeBin, "tmux"), tmuxScript, "utf8");
  writeFileSync(join(fakeBin, "codex"), "#!/bin/sh\nexit 0\n", "utf8");
  chmodSync(join(fakeBin, "tmux"), 0o755);
  chmodSync(join(fakeBin, "codex"), 0o755);

  const env = {
    ...process.env,
    PATH: `${fakeBin}:${process.env.PATH}`,
    AWOP_AGENTS_NO_ATTACH: "1",
    AWOP_AGENT_BOOT_DELAY_MS: "0",
    AWOP_AGENT_SESSION: `awop-test-${process.pid}`,
  };
  const run = (...args) => spawnSync(process.execPath, ["scripts/agents/coordination.mjs", ...args], {
    cwd: repositoryRoot,
    env,
    encoding: "utf8",
  });

  rmSync(runtime, { recursive: true, force: true });
  try {
    const started = run("start");
    assert.equal(started.status, 0, started.stderr);
    assert.match(started.stdout, /started Coordinator \+ 3 Workers/);

    const status = run("status");
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /Session: RUNNING/);
    assert.match(status.stdout, /worker-3: IDLE/);

    const stopped = run("stop");
    assert.equal(stopped.status, 0, stopped.stderr);
    assert.match(stopped.stdout, /stopped agent session/);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fakeRoot, { recursive: true, force: true });
  }
});

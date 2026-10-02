import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  buildAgentInvocation,
  resolveCoordinatorNotificationCommand,
} from "./agent-entry.js";
import {
  buildWezTermMessageInputs,
} from "./launcher.js";
import {
  buildRolePrompt,
} from "./coordination-lib.js";
import {
  buildCoordinationEnvironment,
  buildNotificationEnvironment,
  buildWorkerChildEnvironment,
  buildCodexExecInvocation,
} from "./worker-host.js";
import { type AttemptRecord } from "./coordination-lib.js";

test("Worker exec maps Luna max to Sol medium and preserves other selected efforts", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "awop-worker-model-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, "ticket.md"), `# AWOP-00-00: Model routing fixture
- 状態：READY
- 依存：なし
## 目的
Implement a standard change.
## Write Scope
- src/example.ts
## 受け入れ条件
- [ ] The change works.
`);
  const attempt: AttemptRecord = {
    ticket_id: "AWOP-00-00", ticket_path: "ticket.md", phase: "ASSIGNED",
    assigned_worker: "worker-1", attempt: 1, outcome: null, last_report: null,
    feedback: null, environment_profile: "none", created_at: "", updated_at: "",
    routing: {
      strategy: "reasoning-effort", model: "gpt-6-luna", reasoning_effort: "max",
      reason: "extreme-cross-cutting", worker_id: "worker-1",
    },
  };
  const build = (override?: "low" | "medium" | "high" | "max") => buildCodexExecInvocation(
    attempt, "worker-1", directory, directory, {},
    join(directory, "schema.json"), join(directory, "result.json"), directory,
    undefined, override,
  );
  const invocation = build();
  assert.equal(invocation.model, "gpt-6.1-sol");
  assert.equal(invocation.reasoningEffort, "medium");
  assert.equal(invocation.args[invocation.args.indexOf("--model") + 1], "gpt-6.1-sol");
  assert.equal(invocation.args[invocation.args.indexOf("-c") + 1], 'model_reasoning_effort="medium"');
  assert.match(invocation.prompt, /with gpt-6\.1-sol\/medium\./u);
  for (const effort of ["low", "medium", "high"] as const) {
    const unchanged = build(effort);
    assert.equal(unchanged.model, "gpt-6-luna");
    assert.equal(unchanged.reasoningEffort, effort);
    assert.match(unchanged.prompt, new RegExp(`with gpt-6-luna/${effort}\\.`));
  }
});

test("Coordinator starts Codex with the role prompt as the initial prompt argument", () => {
  const runtimeRoot = "/tmp/awop-agent-runtime";
  const invocation = buildAgentInvocation("coordinator", {
    AWOP_BASE_AGENT_COMMAND: "codex",
    AWOP_RUNTIME_ROOT: runtimeRoot,
  });

  assert.equal(invocation.kind, "coordinator");
  assert.equal(invocation.command, "codex");
  assert.deepEqual(invocation.args, [
    buildRolePrompt("coordinator", runtimeRoot),
  ]);
});

test("Worker host invocation remains non-interactive and does not receive a role prompt argument", () => {
  const invocation = buildAgentInvocation("worker-1", {
    AWOP_BASE_AGENT_COMMAND: "codex",
    AWOP_RUNTIME_ROOT: "/tmp/awop-agent-runtime",
  });

  assert.equal(invocation.kind, "worker-host");
  assert.equal(invocation.command, process.execPath);
  assert.equal(invocation.args.length, 1);
});

test("notification subprocess keeps only the WezTerm mux socket in addition to coordination-safe values", () => {
  const sourceEnvironment: NodeJS.ProcessEnv = {
    PATH: "/synthetic/bin",
    HOME: "/synthetic/home",
    OPENAI_API_KEY: "must-not-propagate",
    WEZTERM_UNIX_SOCKET: "  /tmp/wezterm-gui.sock  ",
    WEZTERM_PANE: "42",
  };

  assert.deepEqual(
    buildCoordinationEnvironment(
      "/runtime",
      "worker-2",
      sourceEnvironment,
    ),
    {
      PATH: "/synthetic/bin",
      AWOP_AGENT_ID: "worker-2",
      AWOP_RUNTIME_ROOT: "/runtime",
    },
  );

  assert.deepEqual(
    buildNotificationEnvironment(
      "/runtime",
      "worker-2",
      sourceEnvironment,
    ),
    {
      PATH: "/synthetic/bin",
      AWOP_AGENT_ID: "worker-2",
      AWOP_RUNTIME_ROOT: "/runtime",
      WEZTERM_UNIX_SOCKET: "/tmp/wezterm-gui.sock",
    },
  );
});

test("Codex Worker child environment does not inherit WezTerm transport metadata", () => {
  const child = buildWorkerChildEnvironment(
    "none",
    "worker-3",
    "/runtime",
    {
      PATH: "/synthetic/bin",
      WEZTERM_UNIX_SOCKET: "/tmp/wezterm-gui.sock",
      WEZTERM_PANE: "43",
      OPENAI_API_KEY: "must-not-propagate",
    },
  );

  assert.deepEqual(child, {
    PATH: "/synthetic/bin",
    AWOP_AGENT_ID: "worker-3",
    AWOP_RUNTIME_ROOT: "/runtime",
  });
});


test("Codex Coordinator notifications submit with a kitty keyboard Enter event", () => {
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", "codex"),
    ["worker finished", "\x1b[13u"],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", "/usr/local/bin/codex"),
    ["worker finished", "\x1b[13u"],
  );
});

test("agent-entry Coordinator notifications use the wrapped Codex command", () => {
  const command = resolveCoordinatorNotificationCommand(
    "node dist/repository-agents/scripts/agents/agent-entry.js",
    {},
  );

  assert.equal(command, "codex");
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", command),
    ["worker finished", "\x1b[13u"],
  );
});

test("agent-entry Coordinator notifications honor a non-Codex base command override", () => {
  const command = resolveCoordinatorNotificationCommand(
    "node dist/repository-agents/scripts/agents/agent-entry.js",
    { AWOP_BASE_AGENT_COMMAND: "claude" },
  );

  assert.equal(command, "claude");
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", command),
    ["worker finished", "\r"],
  );
});

test("direct Agent commands take precedence over the wrapper-only base command setting", () => {
  const codexCommand = resolveCoordinatorNotificationCommand("/usr/local/bin/codex", {
    AWOP_BASE_AGENT_COMMAND: "claude",
  });
  const claudeCommand = resolveCoordinatorNotificationCommand("claude", {
    AWOP_BASE_AGENT_COMMAND: "codex",
  });

  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", codexCommand),
    ["worker finished", "\x1b[13u"],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", claudeCommand),
    ["worker finished", "\r"],
  );
});

test("non-Codex Coordinator notifications retain the legacy carriage-return submit", () => {
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", "claude"),
    ["worker finished", "\r"],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", undefined),
    ["worker finished", "\r"],
  );
});

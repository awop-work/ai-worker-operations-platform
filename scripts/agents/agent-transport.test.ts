import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAgentInvocation,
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
} from "./worker-host.js";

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

import assert from "node:assert/strict";
import test from "node:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildAgents } from "./agent-cli.js";

import {
  buildAgentInvocation,
  resolveCoordinatorNotificationCommand,
} from "./agent-entry.js";
import {
  buildWezTermMessageInputs,
  sendWezTermMessage,
} from "./launcher.js";
import {
  buildRolePrompt,
} from "./coordination-lib.js";
import {
  buildCoordinationEnvironment,
  buildNotificationEnvironment,
  buildWorkerChildEnvironment,
  buildCodexExecInvocation,
  notifyReportReady,
  prepareAttemptArtifacts,
  finalizeAttemptReport,
  resolveRepositoryRoot,
  retryPendingNotifications,
} from "./worker-host.js";
import { createInitialState, type AttemptRecord } from "./coordination-lib.js";

function hostAttempt(): AttemptRecord {
  return {
    ticket_id: "AWOP-00-00", ticket_path: "ticket.md", phase: "ASSIGNED",
    assigned_worker: "worker-1", attempt: 1, outcome: null, last_report: null,
    feedback: null, environment_profile: "none", created_at: "", updated_at: "",
  };
}

async function isolatedHost(fixture: string): Promise<typeof import("./worker-host.js")> {
  cpSync(dirname(fileURLToPath(import.meta.url)), join(fixture, "scripts", "agents"), { recursive: true });
  writeFileSync(join(fixture, "package.json"), '{"type":"module"}');
  writeFileSync(join(fixture, "ticket.md"), `# AWOP-00-00: Host failure fixture
- 状態：IN_PROGRESS
- 依存：なし
## 目的
Verify Host execution failure recovery.
## Write Scope
- fixture.ts
## 受け入れ条件
- [ ] Execution failure remains recoverable.
`);
  return import(pathToFileURL(join(fixture, "scripts", "agents", "worker-host.js")).href);
}

test("begin failure preserves an exec_error report, assignment, Ticket, and undelivered notification", async (t) => {
  const fixture = mkdtempSync(join(tmpdir(), "awop-begin-failure-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const host = await isolatedHost(fixture);
  const runtime = join(fixture, "runtime");
  mkdirSync(runtime);
  const attempt = hostAttempt();
  const state = createInitialState();
  state.attempts[attempt.ticket_id] = attempt;
  state.workers["worker-1"] = { id: "worker-1", status: "BUSY", active_ticket: attempt.ticket_id };
  // Reproduce the legacy build window: Host is loaded but its begin entry disappears.
  rmSync(join(fixture, "scripts", "agents", "coordination.js"));
  writeFileSync(join(runtime, "state.json"), JSON.stringify(state));
  const before = readFileSync(join(runtime, "state.json"), "utf8");
  const ticketBefore = readFileSync(join(fixture, "ticket.md"), "utf8");
  assert.equal(await host.executeTicketAttempt(attempt, "worker-1", runtime, {
    PATH: process.env.PATH, OPENAI_API_KEY: "secret-marker", HOME: "secret-marker",
  }), 1);
  const artifacts = prepareAttemptArtifacts(runtime, "worker-1", attempt);
  const report = JSON.parse(readFileSync(artifacts.reportPath, "utf8"));
  assert.equal(report.result, "exec_error");
  assert.match(report.summary, /begin-exit-1/u);
  assert.equal(report.summary_ref, "");
  assert.equal(readFileSync(join(runtime, "state.json"), "utf8"), before);
  assert.equal(readFileSync(join(fixture, "ticket.md"), "utf8"), ticketBefore);
  const delivery = readFileSync(join(artifacts.directory, "notification.json"), "utf8");
  assert.equal(JSON.parse(delivery).delivered, false);
  assert.doesNotMatch(JSON.stringify(report) + delivery, /secret-marker|ERROR:|\/Users\/|\/private\//u);
  // Restart recovery reads the same Report without starting begin/Codex again.
  assert.equal(await host.executeTicketAttempt(attempt, "worker-1", runtime, {}), 1);
  assert.equal(readFileSync(join(runtime, "state.json"), "utf8"), before);
});

test("Codex spawn failure saves a sanitized exec_error report without changing the running attempt", async (t) => {
  const fixture = mkdtempSync(join(tmpdir(), "awop-spawn-failure-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const host = await isolatedHost(fixture);
  const runtime = join(fixture, "runtime");
  mkdirSync(runtime);
  const attempt = hostAttempt();
  attempt.phase = "RUNNING";
  const state = createInitialState();
  state.attempts[attempt.ticket_id] = attempt;
  state.workers["worker-1"] = { id: "worker-1", status: "BUSY", active_ticket: attempt.ticket_id };
  writeFileSync(join(runtime, "state.json"), JSON.stringify(state));
  assert.equal(await host.executeTicketAttempt(attempt, "worker-1", runtime, {
    AWOP_BASE_AGENT_COMMAND: "awop-missing-executable-fixture", OPENAI_API_KEY: "secret-marker",
  }), 1);
  const artifacts = host.prepareAttemptArtifacts(runtime, "worker-1", attempt);
  const reportText = readFileSync(artifacts.reportPath, "utf8");
  assert.equal(JSON.parse(reportText).result, "exec_error");
  assert.match(reportText, /codex-spawn-failed/u);
  assert.doesNotMatch(reportText, /secret-marker|ENOENT|\/Users\/|\/private\//u);
  assert.equal(JSON.parse(readFileSync(join(runtime, "state.json"), "utf8")).attempts[attempt.ticket_id].phase, "RUNNING");
});

test("report notification retries are bounded, retain failures, and recover through the safe transport", (t) => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-notify-retry-"));
  t.after(() => rmSync(runtime, { recursive: true, force: true }));
  const attempt = hostAttempt();
  const artifacts = prepareAttemptArtifacts(runtime, "worker-1", attempt);
  const report = finalizeAttemptReport(attempt, "worker-1", 1, artifacts.outputPath, artifacts.reportPath);
  const state = createInitialState();
  state.attempts[attempt.ticket_id] = attempt;
  state.workers["worker-1"] = { id: "worker-1", status: "BUSY", active_ticket: attempt.ticket_id };
  writeFileSync(join(runtime, "state.json"), JSON.stringify(state));
  const deliveryPath = join(artifacts.directory, "notification.json");
  let calls = 0;
  const send = (message: string, environment: NodeJS.ProcessEnv) => {
    calls++;
    assert.deepEqual(environment, {
      PATH: "/fixture/bin", AWOP_AGENT_ID: "worker-1", AWOP_RUNTIME_ROOT: runtime,
      WEZTERM_UNIX_SOCKET: "/fixture/mux.sock",
    });
    assert.doesNotMatch(message, /secret-marker/u);
    return calls === 2;
  };
  const environment = {
    PATH: "/fixture/bin", WEZTERM_UNIX_SOCKET: "/fixture/mux.sock", OPENAI_API_KEY: "secret-marker",
  };
  const notify = (transport = send) => notifyReportReady(attempt, report, artifacts.reportPath, runtime, "worker-1", environment, transport);
  const allowRetry = () => {
    const delivery = JSON.parse(readFileSync(deliveryPath, "utf8"));
    writeFileSync(deliveryPath, JSON.stringify({ ...delivery, next_retry_at: 0 }));
  };
  notify();
  retryPendingNotifications(runtime, "worker-1", environment, send);
  assert.equal(calls, 1); // Polls before the delay do not resend.
  allowRetry();
  retryPendingNotifications(runtime, "worker-1", environment, send);
  assert.equal(JSON.parse(readFileSync(deliveryPath, "utf8")).delivered, true);
  notify();
  assert.equal(calls, 2);
  rmSync(deliveryPath);
  let failedCalls = 0;
  for (let index = 0; index < 5; index++) {
    notify(() => { failedCalls++; throw new Error("secret-marker raw transport log"); });
    allowRetry();
  }
  assert.equal(failedCalls, 3);
  assert.equal(JSON.parse(readFileSync(deliveryPath, "utf8")).delivered, false);
  assert.doesNotMatch(readFileSync(deliveryPath, "utf8"), /secret-marker/u);
  assert.ok(existsSync(artifacts.reportPath));
});

test("invalid structured output does not leak parser excerpts into the Host report", (t) => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-output-failure-"));
  t.after(() => rmSync(runtime, { recursive: true, force: true }));
  const attempt = hostAttempt();
  const artifacts = prepareAttemptArtifacts(runtime, "worker-1", attempt);
  writeFileSync(artifacts.outputPath, "secret-marker malformed JSON");
  const report = finalizeAttemptReport(attempt, "worker-1", 0, artifacts.outputPath, artifacts.reportPath);
  assert.equal(report.result, "exec_error");
  assert.doesNotMatch(JSON.stringify(report), /secret-marker/u);
});

test("CLI builds without native TypeScript support and publishes complete generations while Host imports remain executable", async (t) => {
  const fixture = mkdtempSync(join(tmpdir(), "awop-build-race-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const root = resolveRepositoryRoot();
  symlinkSync(join(root, "node_modules"), join(fixture, "node_modules"));
  mkdirSync(join(fixture, "scripts", "agents"), { recursive: true });
  cpSync(join(root, "scripts", "agents", "agent-cli.ts"), join(fixture, "scripts", "agents", "agent-cli.ts"));
  cpSync(join(root, "tsconfig.agents-bootstrap.json"), join(fixture, "tsconfig.agents-bootstrap.json"));
  const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    scripts: Record<string, string>;
  };
  writeFileSync(join(fixture, "package.json"), JSON.stringify({
    type: "module", scripts: { "agents:build": packageJson.scripts["agents:build"] },
  }));
  writeFileSync(join(fixture, "tsconfig.agents.json"), JSON.stringify({
    compilerOptions: { module: "NodeNext", target: "ES2022", types: ["node"], skipLibCheck: true, rootDir: ".", noEmitOnError: true },
    include: ["scripts/agents/**/*.ts"],
  }));
  writeFileSync(join(fixture, "scripts", "agents", "dependency.ts"), 'export const version = "first";');
  writeFileSync(join(fixture, "scripts", "agents", "launcher.ts"),
    'import { version } from "./dependency.js"; console.log(version);');
  // Exercise the npm entrypoint even on Node versions that normally strip types.
  const initialBuild = spawnSync("npm", ["run", "agents:build", "--silent"], {
    cwd: fixture,
    env: { ...process.env, NODE_OPTIONS: "--no-experimental-strip-types" },
    encoding: "utf8",
  });
  assert.equal(initialBuild.status, 0, initialBuild.stdout + initialBuild.stderr);
  const pointer = join(fixture, "dist", "repository-agents-current");
  const oldGeneration = realpathSync(pointer);
  const oldEntry = join(oldGeneration, "scripts", "agents", "launcher.js");
  // Reproduce the old build's missing-entry window in an isolated legacy tree.
  const legacy = join(fixture, "dist", "repository-agents");
  cpSync(oldGeneration, legacy, { recursive: true });
  assert.equal(spawnSync(process.execPath, [join(legacy, "scripts", "agents", "launcher.js")], { stdio: "ignore" }).status, 0);
  rmSync(legacy, { recursive: true });
  assert.notEqual(spawnSync(process.execPath, [join(legacy, "scripts", "agents", "launcher.js")], { stdio: "ignore" }).status, 0);
  writeFileSync(join(fixture, "scripts", "agents", "dependency.ts"), 'export const version = "second";');
  const cli = fileURLToPath(new URL("./agent-cli.js", import.meta.url));
  const child = spawn(process.execPath, [cli, "_build"], { cwd: fixture, stdio: "ignore" });
  const completed = new Promise<number | null>((resolve, reject) => {
    child.once("error", reject); child.once("exit", resolve);
  });
  const runningHost = spawnSync(process.execPath, [oldEntry], { encoding: "utf8" });
  assert.equal(runningHost.status, 0);
  assert.equal(runningHost.stdout.trim(), "first");
  assert.equal(await completed, 0);
  assert.notEqual(realpathSync(pointer), oldGeneration);
  assert.equal(spawnSync(process.execPath, [oldEntry], { encoding: "utf8" }).stdout.trim(), "first");
  assert.equal(spawnSync(process.execPath, [join(pointer, "scripts", "agents", "launcher.js")], { encoding: "utf8" }).stdout.trim(), "second");
  const symlinkCli = spawnSync(process.execPath, [join(pointer, "scripts", "agents", "agent-cli.js"), "--help"], { encoding: "utf8" });
  assert.equal(symlinkCli.status, 0);
  assert.equal(symlinkCli.stdout.trim(), "second");
  // A failed compile must preserve the last usable entry.
  writeFileSync(join(fixture, "scripts", "agents", "dependency.ts"), 'export const version: string = 123;');
  const lastGood = realpathSync(pointer);
  assert.notEqual(buildAgents(fixture), 0);
  assert.equal(realpathSync(pointer), lastGood);
});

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
    [
      { text: "worker finished", paste: true },
      { text: "\x1b[13u", paste: false },
    ],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", "/usr/local/bin/codex"),
    [
      { text: "worker finished", paste: true },
      { text: "\x1b[13u", paste: false },
    ],
  );
});

test("Codex notification sends the body as paste before a separate Kitty Enter key", () => {
  const calls: string[][] = [];
  const sent = sendWezTermMessage(
    "wezterm",
    "42",
    "worker finished",
    "codex",
    (args) => {
      calls.push(args);
      return { status: 0 };
    },
  );

  assert.equal(sent, true);
  assert.deepEqual(calls, [
    ["cli", "send-text", "--pane-id", "42", "worker finished"],
    ["cli", "send-text", "--pane-id", "42", "--no-paste", "\x1b[13u"],
  ]);
});

test("Codex notification stops after a body failure and reports either send failure", () => {
  let bodyCalls = 0;
  const bodyFailed = sendWezTermMessage(
    "wezterm",
    "42",
    "worker finished",
    "codex",
    () => {
      bodyCalls += 1;
      return { status: 1 };
    },
  );
  assert.equal(bodyFailed, false);
  assert.equal(bodyCalls, 1);

  const calls: string[][] = [];
  const enterFailed = sendWezTermMessage(
    "wezterm",
    "42",
    "worker finished",
    "codex",
    (args) => {
      calls.push(args);
      return { status: calls.length === 1 ? 0 : 1 };
    },
  );
  assert.equal(enterFailed, false);
  assert.equal(calls.length, 2);
});

test("agent-entry Coordinator notifications use the wrapped Codex command", () => {
  const command = resolveCoordinatorNotificationCommand(
    "node dist/repository-agents/scripts/agents/agent-entry.js",
    {},
  );

  assert.equal(command, "codex");
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", command),
    [
      { text: "worker finished", paste: true },
      { text: "\x1b[13u", paste: false },
    ],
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
    [
      { text: "worker finished", paste: false },
      { text: "\r", paste: false },
    ],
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
    [
      { text: "worker finished", paste: true },
      { text: "\x1b[13u", paste: false },
    ],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", claudeCommand),
    [
      { text: "worker finished", paste: false },
      { text: "\r", paste: false },
    ],
  );
});

test("non-Codex Coordinator notifications retain the legacy carriage-return submit", () => {
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", "claude"),
    [
      { text: "worker finished", paste: false },
      { text: "\r", paste: false },
    ],
  );
  assert.deepEqual(
    buildWezTermMessageInputs("worker finished", undefined),
    [
      { text: "worker finished", paste: false },
      { text: "\r", paste: false },
    ],
  );
});

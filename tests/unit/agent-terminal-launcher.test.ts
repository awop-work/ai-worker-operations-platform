import assert from "node:assert/strict";
import test from "node:test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import {
  WORKER_MODEL,
  buildModelAgentCommand,
  resolveRepositoryRoot,
  resolveRuntimeRoot,
  resolveWezTermCommand,
} from "../../scripts/agents/launcher.js";

test("runtime root defaults to the repository and accepts a test override", () => {
  const repositoryRoot = resolveRepositoryRoot();
  assert.equal(resolveRuntimeRoot(""), join(repositoryRoot, ".agents/runtime"));

  const testRuntime = mkdtempSync(join(tmpdir(), "awop-runtime-root-"));
  try {
    assert.equal(resolveRuntimeRoot(testRuntime), testRuntime);
  } finally {
    rmSync(testRuntime, { recursive: true, force: true });
  }
});

test("explicit WezTerm command wins", () => {
  assert.equal(
    resolveWezTermCommand({
      configured: "/custom/wezterm",
      pathAvailable: true,
      macAppExists: true,
    }),
    "/custom/wezterm",
  );
});

test("PATH WezTerm is preferred over the macOS app fallback", () => {
  assert.equal(
    resolveWezTermCommand({
      configured: "",
      pathAvailable: true,
      macAppExists: true,
    }),
    "wezterm",
  );
});

test("macOS app path is used when WezTerm is not on PATH", () => {
  assert.equal(
    resolveWezTermCommand({
      configured: "",
      pathAvailable: false,
      macAppExists: true,
    }),
    "/Applications/WezTerm.app/Contents/MacOS/wezterm",
  );
});

test("all workers use the fixed Luna model command", () => {
  assert.equal(WORKER_MODEL, "gpt-5.6-luna");
  assert.equal(
    buildModelAgentCommand("codex"),
    "codex --model 'gpt-5.6-luna'",
  );
  assert.equal(
    buildModelAgentCommand("custom --selected {model}"),
    "custom --selected 'gpt-5.6-luna'",
  );
  assert.throws(
    () => buildModelAgentCommand("codex --model gpt-5.6-sol"),
    /must not pin --model/,
  );
});

test("start/status/stop manages four native WezTerm panes with Luna workers", () => {
  const repositoryRoot = resolveRepositoryRoot();
  const launcherScript = fileURLToPath(new URL("../../scripts/agents/launcher.js", import.meta.url));
  const coordinationScript = fileURLToPath(new URL("../../scripts/agents/coordination.js", import.meta.url));
  const fakeRoot = mkdtempSync(join(tmpdir(), "awop-wezterm-launcher-"));
  const runtime = mkdtempSync(join(tmpdir(), "awop-agent-runtime-"));
  const fakeBin = join(fakeRoot, "bin");
  const paneState = join(fakeRoot, "panes");
  const counter = join(fakeRoot, "counter");
  const log = join(fakeRoot, "wezterm.log");
  const taskDefinitionPath = join(fakeRoot, "dispatch-task.json");
  mkdirSync(fakeBin, { recursive: true });

  const weztermScript = `#!/bin/sh
state='${paneState}'
counter='${counter}'
log='${log}'
printf '%s\n' "$*" >> "$log"

if [ "$1" != "cli" ]; then exit 2; fi
cmd="$2"
shift 2

case "$cmd" in
  list)
    if [ ! -f "$state" ]; then
      printf '[]\n'
      exit 0
    fi
    ids=$(cat "$state")
    printf '['
    first=1
    for id in $ids; do
      if [ $first -eq 0 ]; then printf ','; fi
      printf '{"pane_id":%s}' "$id"
      first=0
    done
    printf ']\n'
    ;;
  spawn)
    echo 1 > "$counter"
    echo 1 > "$state"
    echo 1
    ;;
  split-pane)
    n=$(cat "$counter")
    n=$((n+1))
    echo "$n" > "$counter"
    printf ' %s' "$n" >> "$state"
    echo "$n"
    ;;
  send-text|set-tab-title|activate-pane)
    exit 0
    ;;
  kill-pane)
    target=""
    while [ $# -gt 0 ]; do
      if [ "$1" = "--pane-id" ]; then
        target="$2"
        shift 2
      else
        shift
      fi
    done
    if [ -f "$state" ]; then
      kept=""
      for id in $(cat "$state"); do
        [ "$id" = "$target" ] || kept="$kept $id"
      done
      printf '%s\n' "$kept" > "$state"
    fi
    ;;
  *)
    exit 2
    ;;
esac
`;
  writeFileSync(join(fakeBin, "wezterm"), weztermScript, "utf8");
  writeFileSync(join(fakeBin, "codex"), "#!/bin/sh\nexit 0\n", "utf8");
  chmodSync(join(fakeBin, "wezterm"), 0o755);
  chmodSync(join(fakeBin, "codex"), 0o755);
  writeFileSync(
    taskDefinitionPath,
    JSON.stringify({
      id: "runtime-propagation",
      mode: "implement",
      goal: "exercise runtime propagation",
      acceptance_criteria: ["the Runtime Root remains consistent"],
      read_scope: ["scripts/agents"],
      write_scope: ["scripts/agents"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
    }),
    "utf8",
  );

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
    AWOP_WEZTERM_COMMAND: join(fakeBin, "wezterm"),
    AWOP_RUNTIME_ROOT: runtime,
    AWOP_AGENTS_NO_ATTACH: "1",
    AWOP_AGENT_BOOT_DELAY_MS: "0",
    AWOP_AGENT_SESSION: `awop-test-${process.pid}`,
  };

  const run = (...args: string[]) =>
    spawnSync(process.execPath, [launcherScript, ...args], {
      cwd: repositoryRoot,
      env,
      encoding: "utf8",
    });

  try {
    const started = run("start");
    assert.equal(started.status, 0, started.stderr);
    assert.match(started.stdout, /started Coordinator \+ 3 Workers/);
    assert.match(started.stdout, /worker-1: model=gpt-5\.6-luna/);
    assert.match(started.stdout, /worker-2: model=gpt-5\.6-luna/);
    assert.match(started.stdout, /worker-3: model=gpt-5\.6-luna/);

    const startupLines = readFileSync(log, "utf8").split("\n").filter(Boolean);
    const paneCommands = startupLines.filter(
      (line) => line.includes("cli spawn") || line.includes("cli split-pane"),
    );
    assert.equal(paneCommands.length, 4);
    for (const line of paneCommands) {
      assert.ok(line.includes(`export AWOP_RUNTIME_ROOT='${runtime}'`));
      assert.doesNotMatch(line, /\.agents\/runtime/);
    }
    assert.equal(paneCommands.filter((line) => line.includes("gpt-5.6-luna")).length, 3);
    assert.equal(paneCommands.some((line) => line.includes("gpt-5.6-terra")), false);
    assert.equal(paneCommands.some((line) => line.includes("gpt-5.6-sol")), false);

    const promptLines = startupLines.filter((line) => line.includes("cli send-text"));
    assert.ok(promptLines.length >= 7);
    assert.equal(
      promptLines.filter((line) => line.includes("pinned to model gpt-5.6-luna")).length,
      3,
    );

    const dispatched = spawnSync(
      process.execPath,
      [coordinationScript, "_dispatch", "worker-1", taskDefinitionPath],
      {
        cwd: repositoryRoot,
        env: { ...env, AWOP_AGENT_ID: "coordinator" },
        encoding: "utf8",
      },
    );
    assert.equal(dispatched.status, 0, dispatched.stderr);

    const dispatchLine = readFileSync(log, "utf8")
      .split("\n")
      .find((line) => line.includes("cli send-text") && line.includes("Coordinator assigned"));
    assert.ok(dispatchLine);
    if (!dispatchLine) throw new Error("dispatch notification was not logged");
    assert.ok(dispatchLine.includes(runtime));
    assert.doesNotMatch(dispatchLine, /\.agents\/runtime/);

    const status = run("status");
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /Session: RUNNING \(WezTerm\)/);
    assert.match(status.stdout, /worker-1 model=gpt-5\.6-luna/);
    assert.match(status.stdout, /worker-2 model=gpt-5\.6-luna/);
    assert.match(status.stdout, /worker-3 model=gpt-5\.6-luna/);

    const stopped = run("stop");
    assert.equal(stopped.status, 0, stopped.stderr);
    assert.match(stopped.stdout, /stopped agent session/);

    const weztermLog = readFileSync(log, "utf8");
    assert.match(weztermLog, /cli spawn/);
    assert.match(weztermLog, /cli split-pane/);
    assert.match(weztermLog, /cli send-text/);
    assert.match(weztermLog, /cli kill-pane/);
    assert.equal(existsSync(join(runtime, "state.json")), true);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fakeRoot, { recursive: true, force: true });
  }
});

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
  resolveRepositoryRoot,
  resolveRuntimeRoot,
  resolveWezTermCommand,
} from "../../scripts/agents/launcher.js";

test("runtime root defaults to the repository and accepts a test override", () => {
  const repositoryRoot = resolveRepositoryRoot();
  assert.equal(resolveRuntimeRoot(""), join(repositoryRoot, "implementation-tasks/runtime"));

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
    resolveWezTermCommand({ configured: "", pathAvailable: true, macAppExists: true }),
    "wezterm",
  );
});

test("macOS app path is used when WezTerm is not on PATH", () => {
  assert.equal(
    resolveWezTermCommand({ configured: "", pathAvailable: false, macAppExists: true }),
    "/Applications/WezTerm.app/Contents/MacOS/wezterm",
  );
});

test("start/status/stop keeps four fixed panes across Task dispatch", () => {
  const repositoryRoot = resolveRepositoryRoot();
  const launcherScript = fileURLToPath(new URL("../../scripts/agents/launcher.js", import.meta.url));
  const riskDispatchScript = fileURLToPath(new URL("../../scripts/agents/risk-dispatch.js", import.meta.url));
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
    if [ ! -f "$state" ]; then printf '[]\n'; exit 0; fi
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
      if [ "$1" = "--pane-id" ]; then target="$2"; shift 2; else shift; fi
    done
    if [ -f "$state" ]; then
      kept=""
      for id in $(cat "$state"); do [ "$id" = "$target" ] || kept="$kept $id"; done
      printf '%s\n' "$kept" > "$state"
    fi
    ;;
  *) exit 2 ;;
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
      goal: "change authentication boundary to exercise MAX routing",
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
    assert.match(started.stdout, /started Coordinator \+ 3 fixed Worker hosts/);
    assert.match(started.stdout, /codex exec/);

    const startupLines = readFileSync(log, "utf8").split("\n").filter(Boolean);
    const paneCommands = startupLines.filter(
      (line) => line.includes("cli spawn") || line.includes("cli split-pane"),
    );
    assert.equal(paneCommands.length, 4);
    for (const line of paneCommands) {
      assert.ok(line.includes(`export AWOP_RUNTIME_ROOT='${runtime}'`));
      assert.doesNotMatch(line, /\.agents\/runtime/);
      assert.doesNotMatch(line, /--effort/);
    }

    const dispatched = spawnSync(process.execPath, [riskDispatchScript, taskDefinitionPath], {
      cwd: repositoryRoot,
      env: { ...env, AWOP_AGENT_ID: "coordinator" },
      encoding: "utf8",
    });
    assert.equal(dispatched.status, 0, dispatched.stderr);
    assert.match(dispatched.stdout, /risk=MAX complexity=STANDARD/);
    assert.match(dispatched.stdout, /effort=high/);

    const afterDispatch = readFileSync(log, "utf8").split("\n").filter(Boolean);
    const afterPaneCommands = afterDispatch.filter(
      (line) => line.includes("cli spawn") || line.includes("cli split-pane"),
    );
    assert.equal(afterPaneCommands.length, 4);
    assert.equal(afterDispatch.some((line) => line.includes("kill-pane")), false);
    assert.equal(
      afterDispatch.some((line) => line.includes("send-text") && line.includes("Coordinator assigned")),
      false,
    );

    const status = run("status");
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /Session: RUNNING \(WezTerm\)/);
    assert.match(status.stdout, /worker-1: host=RUNNING model=gpt-5\.6-luna execution=codex-exec/);
    assert.match(status.stdout, /worker-1: BUSY \(runtime-propagation\)/);
    assert.match(status.stdout, /worker-3: IDLE/);

    const stopped = run("stop");
    assert.equal(stopped.status, 0, stopped.stderr);
    assert.match(stopped.stdout, /stopped agent session/);
    assert.equal(existsSync(join(runtime, "state.json")), true);
  } finally {
    rmSync(runtime, { recursive: true, force: true });
    rmSync(fakeRoot, { recursive: true, force: true });
  }
});

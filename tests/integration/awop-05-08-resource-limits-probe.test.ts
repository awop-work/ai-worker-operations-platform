import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import { test } from "node:test";

import {
  RESOURCE_LIMITS_DISABLED_CODE,
  ResourceLimitsError,
  createResourceLimitGate,
  createResourcePolicy,
  probeResourceLimits,
  runResourceLimitedProcessGroup,
  startResourceLimitedProcessGroup,
  type ResourceLimitResult,
} from "@/src/local-runner/resource-limits.js";
import {
  waitForProcessGroupExit,
} from "@/src/local-runner/process-group.js";

const macOnly = process.platform !== "darwin"
  ? "requires macOS resource controls"
  : false;
const resourceNames = [
  "cpu-limit",
  "memory-limit",
  "execution-time-limit",
] as const;
const acceptedStatuses = new Set(["APPLIED", "MEASURED"]);

function collectOutput(child: ChildProcess): Promise<string> {
  const stdout = child.stdout;
  if (stdout === null) return Promise.reject(new Error("child-output-unavailable"));
  stdout.setEncoding("utf8");
  return new Promise<string>((resolveResult, rejectResult) => {
    let output = "";
    const onData = (chunk: Buffer | string) => {
      output += chunk.toString();
    };
    const onError = () => {
      stdout.removeListener("data", onData);
      rejectResult(new Error("child-output-failed"));
    };
    const onClose = () => {
      stdout.removeListener("data", onData);
      stdout.removeListener("error", onError);
      resolveResult(output);
    };
    stdout.on("data", onData);
    stdout.once("error", onError);
    child.once("close", onClose);
  });
}

function assertResourceError(
  error: unknown,
  blockedCheck: string,
): void {
  assert.ok(error instanceof ResourceLimitsError);
  assert.equal(error.code, RESOURCE_LIMITS_DISABLED_CODE);
  assert.ok(error.blockedChecks.includes(blockedCheck));
  assert.equal(error.message.includes("/") || error.message.includes("="), false);
}

function assertChecks(
  checks: readonly ResourceLimitResult[],
): void {
  assert.deepEqual(checks.map(({ name }) => name), resourceNames);
  for (const check of checks) {
    assert.equal(acceptedStatuses.has(check.status), true, `${check.name}:${check.reason}`);
  }
}

test("macOS startup probe reports all required resource controls and never uses external connections", {
  skip: macOnly,
}, async () => {
  const checks = await probeResourceLimits(createResourcePolicy());
  assertChecks(checks);
});

test("resource policy is inherited by a child and grandchild process", {
  skip: macOnly,
}, async () => {
  const gate = await createResourceLimitGate(createResourcePolicy());
  if (gate.status !== "ENABLED") {
    assert.ok(gate.decision.blockedChecks.length > 0);
    assert.throws(
      () => startResourceLimitedProcessGroup(process.execPath, ["-e", ""], gate),
      (error: unknown) => {
        assertResourceError(error, gate.decision.blockedChecks[0] ?? "cpu-limit");
        return true;
      },
    );
    return;
  }

  const grandchildScript = [
    "const { spawnSync } = require('node:child_process');",
    "const result = spawnSync('/bin/sh', ['-c', 'ulimit -t'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });",
    "process.stdout.write(JSON.stringify({ limit: result.stdout.trim() }));",
  ].join(" ");
  const childScript = [
    "const { spawnSync } = require('node:child_process');",
    "const readLimit = () => spawnSync('/bin/sh', ['-c', 'ulimit -t'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).stdout.trim();",
    `const grandchild = spawnSync(process.execPath, ['-e', ${JSON.stringify(grandchildScript)}], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });`,
    "process.stdout.write(JSON.stringify({ child: readLimit(), grandchild: JSON.parse(grandchild.stdout).limit }));",
  ].join(" ");
  const child = startResourceLimitedProcessGroup(
    process.execPath,
    ["-e", childScript],
    gate,
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  const output = await collectOutput(child);
  assert.equal(child.exitCode, 0);
  assert.deepEqual(JSON.parse(output), { child: "1", grandchild: "1" });
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
});

test("execution timeout stops the complete resource-limited process group", {
  skip: macOnly,
}, async () => {
  const gate = await createResourceLimitGate(createResourcePolicy());
  if (gate.status !== "ENABLED") {
    assert.throws(
      () => startResourceLimitedProcessGroup(process.execPath, ["-e", ""], gate),
      (error: unknown) => {
        assertResourceError(error, gate.decision.blockedChecks[0] ?? "cpu-limit");
        return true;
      },
    );
    return;
  }

  const result = await runResourceLimitedProcessGroup(
    process.execPath,
    ["-e", "setInterval(() => {}, 10_000)"],
    gate,
    { stdio: "ignore" },
    {
      descendantObservationProvider: () => ({
        status: "COMPLETE",
        pids: [],
      }),
    },
  );
  assert.equal(result.status, "TIMED_OUT");
  assert.equal(result.timedOut, true);
  assert.equal(result.stop?.status, "SAFE_STOP");
});

test("task timeout remains fail-closed without a complete descendant observation", {
  skip: macOnly,
}, async () => {
  const gate = await createResourceLimitGate(createResourcePolicy());
  if (gate.status !== "ENABLED") {
    assert.throws(
      () => startResourceLimitedProcessGroup(process.execPath, ["-e", ""], gate),
      (error: unknown) => {
        assertResourceError(error, gate.decision.blockedChecks[0] ?? "cpu-limit");
        return true;
      },
    );
    return;
  }

  const omitted = await runResourceLimitedProcessGroup(
    process.execPath,
    ["-e", "setInterval(() => {}, 10_000)"],
    gate,
    { stdio: "ignore" },
  );
  assert.equal(omitted.status, "RELEASE_BLOCKER");
  assert.equal(omitted.timedOut, true);
  assert.deepEqual(omitted.stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-unavailable",
    signal: omitted.stop?.signal,
  });

  const incomplete = await runResourceLimitedProcessGroup(
    process.execPath,
    ["-e", "setInterval(() => {}, 10_000)"],
    gate,
    { stdio: "ignore" },
    {
      descendantObservationProvider: () => ({
        status: "INCOMPLETE",
        pids: [],
      }),
    },
  );
  assert.equal(incomplete.status, "RELEASE_BLOCKER");
  assert.equal(incomplete.timedOut, true);
  assert.deepEqual(incomplete.stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-incomplete",
    signal: incomplete.stop?.signal,
  });
});

test("an unverified resource probe prevents task start and exposes the missing boundary", async () => {
  const disabledGate = await createResourceLimitGate(
    createResourcePolicy({ cpuObservationMs: 250 }),
  );
  assert.equal(disabledGate.status, "DISABLED");
  assert.ok(disabledGate.decision.blockedChecks.includes("cpu-limit"));
  assert.throws(
    () => startResourceLimitedProcessGroup(
      process.execPath,
      ["-e", "process.exit(99)"],
      disabledGate,
    ),
    (error: unknown) => {
      assertResourceError(error, "cpu-limit");
      return true;
    },
  );
});

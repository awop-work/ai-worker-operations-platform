import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { runResourceAndEnvironmentSpike } from "../../../scripts/spikes/awop-05-01-resource-and-environment-limits/index.js";

type ResourceReport = {
  outcome: "PASS" | "DISABLED";
  externalConnections: number;
  syntheticFixture: boolean;
  checks: Array<{ name: string; reason: string; status: string }>;
};

const spikePath = fileURLToPath(new URL(
  "../../../scripts/spikes/awop-05-01-resource-and-environment-limits/index.js",
  import.meta.url,
));
const expectedChecks = [
  "cpu-limit",
  "memory-limit",
  "file-descriptor-limit",
  "execution-time-limit",
  "environment-allowlist",
];
const allowedStatuses = new Set(["APPLIED", "MEASURED", "UNAVAILABLE", "RELEASE_BLOCKER"]);

test("resource probes distinguish limits and disable receipt when any required control is unverified", async () => {
  const result = await runResourceAndEnvironmentSpike();
  const checks = new Map(result.checks.map(({ name, status }) => [name, status]));
  const memoryCheck = result.checks.find(({ name }) => name === "memory-limit");

  assert.equal(result.externalConnections, 0);
  assert.equal(result.syntheticFixture, true);
  assert.ok(memoryCheck);
  assert.deepEqual([...checks.keys()], expectedChecks);
  assert.equal(checks.get("environment-allowlist"), "APPLIED");
  for (const status of checks.values()) assert.equal(allowedStatuses.has(status), true);
  assert.equal(result.outcome, result.runnerDecision.status === "ENABLED" ? "PASS" : "DISABLED");
  if (result.runnerDecision.status === "DISABLED") {
    assert.ok(result.runnerDecision.blockedChecks.length > 0);
    assert.equal(result.outcome, "DISABLED");
  }
  if (process.platform !== "darwin") {
    assert.equal(result.outcome, "DISABLED");
    assert.deepEqual(result.checks.slice(0, 4).map(({ status }) => status), [
      "UNAVAILABLE",
      "UNAVAILABLE",
      "UNAVAILABLE",
      "UNAVAILABLE",
    ]);
  }
  if (process.platform === "darwin" && memoryCheck.status !== "APPLIED" && memoryCheck.status !== "MEASURED") {
    assert.ok([
      "memory-policy-unavailable",
      "memory-overrun-not-terminated",
      "memory-overrun-observation-timeout",
      "memory-limit-not-proven",
      "memory-probe-failed",
    ].includes(memoryCheck.reason));
  }
  if (memoryCheck.status === "APPLIED") {
    assert.equal(memoryCheck.reason, "memory-overrun-terminated");
  }
});

test("standalone resource spike emits safe JSON without external access", () => {
  const child = spawnSync(process.execPath, [spikePath], {
    encoding: "utf8",
    env: {
      HOME: "/synthetic-home",
      PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  assert.equal(child.status, 0);
  assert.equal(child.error, undefined);
  assert.equal(child.stderr, "");
  const report = JSON.parse(child.stdout) as ResourceReport;
  assert.ok(["PASS", "DISABLED"].includes(report.outcome));
  assert.equal(report.externalConnections, 0);
  assert.equal(report.syntheticFixture, true);
  const environmentCheck = report.checks.find(
    ({ name }) => name === "environment-allowlist",
  );
  assert.ok(environmentCheck);
  assert.equal(environmentCheck.status, "APPLIED");
  assert.equal(JSON.stringify(report).includes(process.cwd()), false);
});

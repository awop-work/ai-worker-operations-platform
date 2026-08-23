import assert from "node:assert/strict";
import { test } from "node:test";

import { runEgressSpike } from "../../../scripts/spikes/awop-05-01-egress-control/index.js";

test("synthetic egress probe keeps provider and repository controls separate", async () => {
  const result = await runEgressSpike();

  if (result.status === "RELEASE_BLOCKER") {
    assert.deepEqual(result, {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason: "macos-required",
      checks: [],
    });
    return;
  }

  assert.ok(["PASS", "PASS_WITH_BLOCKERS"].includes(result.status));
  assert.equal(result.externalConnections, 0);
  assert.equal(result.checks.some(({ status }) => status === "FAIL"), false);

  const checks = new Map(result.checks.map(({ name, status }) => [name, status]));
  assert.equal(checks.get("repository-default-deny-host-classes"), "PASS");
  assert.equal(checks.get("provider-repository-allowlist-separation"), "PASS");
  assert.equal(checks.get("dns-name-pre-connect-deny"), "PASS");
  assert.equal(checks.get("lan-and-link-local-pre-connect-deny"), "PASS");

  const ipv4Status = checks.get("ipv4-loopback-synthetic-probe");
  if (ipv4Status === "RELEASE_BLOCKER") {
    assert.equal(result.status, "PASS_WITH_BLOCKERS");
    assert.equal(result.allCoreChecksPassed, false);
  } else {
    assert.equal(ipv4Status, "PASS");
    assert.equal(result.allCoreChecksPassed, true);
  }

  const ipv6Status = checks.get("ipv6-loopback-synthetic-probe");
  assert.ok(ipv6Status);
  assert.ok(["PASS", "RELEASE_BLOCKER"].includes(ipv6Status));
  if (ipv6Status === "RELEASE_BLOCKER") {
    assert.equal(result.status, "PASS_WITH_BLOCKERS");
  }
});

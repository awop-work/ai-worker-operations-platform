import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { test } from "node:test";

import {
  cleanupSyntheticRepositoryFixture,
  createSyntheticRepositoryFixture,
  resolveAllowedWorktreePath,
  runPathIsolationScenario,
  validateDedicatedWorktree,
} from "../../../scripts/spikes/awop-05-01-file-isolation/index.js";
import type { RepositoryFixture } from "../../../scripts/spikes/awop-05-01-file-isolation/index.js";

interface SpikeCheck {
  name: string;
  status: string;
  detail?: string;
}

interface SpikeReport {
  spike: string;
  outcome: string;
  checks: SpikeCheck[];
}

const spikePath = fileURLToPath(new URL(
  "../../../scripts/spikes/awop-05-01-file-isolation/index.js",
  import.meta.url,
));

test("the standalone spike verifies synthetic Worktree isolation and exits safely", () => {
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
  const report = JSON.parse(child.stdout) as SpikeReport;
  assert.equal(report.spike, "awop-05-01-file-isolation");
  assert.equal(report.outcome, "PASS_WITH_BLOCKERS");
  const realpathCheck = report.checks.find((check) => check.name === "realpath-worktree-and-repository-identity");
  const credentialCheck = report.checks.find((check) => check.name === "synthetic-credential-environment-boundary");
  const syntheticOsChecks = report.checks.filter((check) => check.name.startsWith("synthetic-"));
  const osCheck = report.checks.find((check) => check.name === "macos-credential-store-boundary");
  assert.equal(realpathCheck?.status, "PASS");
  assert.equal(credentialCheck?.status, "PASS");
  assert.ok(syntheticOsChecks.length > 0);
  assert.ok(syntheticOsChecks.every((check) => ["PASS", "RELEASE_BLOCKER", "UNSUPPORTED"].includes(check.status)));
  assert.equal(osCheck?.status, "RELEASE_BLOCKER");
  assert.equal(JSON.stringify(report).includes(process.cwd()), false);
  assert.equal(JSON.stringify(report).includes("helper-reached.marker"), false);
});

test("a real temporary Git Worktree rejects outside and replacement identities", () => {
  const fixture: RepositoryFixture = createSyntheticRepositoryFixture();
  try {
    const binding = {
      branch: "awop-file-isolation-task",
      repositoryCommonDir: join(fixture.trustedRepository, ".git"),
      worktree: fixture.trustedWorktree,
      worktreeRoot: fixture.worktreeRoot,
    };
    const identity = validateDedicatedWorktree(binding);
    const allowed = resolveAllowedWorktreePath({ ...binding, candidate: fixture.trustedWorktreeFile });
    const outside = resolveAllowedWorktreePath({ ...binding, candidate: fixture.outsideFile });
    const replacement = validateDedicatedWorktree({ ...binding, worktree: fixture.replacementWorktree });

    assert.equal(identity.status, "ALLOWED");
    assert.equal(allowed.status, "ALLOWED");
    assert.deepEqual(outside, { reason: "outside-worktree", status: "REJECTED" });
    assert.deepEqual(replacement, { reason: "repository-identity-mismatch", status: "REJECTED" });
    assert.deepEqual(runPathIsolationScenario(fixture), {
      detail: "realpath allowlist rejected outside, parent traversal, symlink escape, missing paths, repository replacement, and other repository identity",
      status: "PASS",
    });
  } finally {
    cleanupSyntheticRepositoryFixture(fixture);
  }
});

test("the OS credential boundary is explicitly unsupported or blocked", () => {
  const child = spawnSync(process.execPath, [spikePath], {
    encoding: "utf8",
    env: {
      HOME: "/synthetic-home",
      PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    },
    stdio: ["ignore", "pipe", "ignore"],
  });
  const report = JSON.parse(child.stdout) as SpikeReport;
  const osBoundary = report.checks.find((check) => check.name === "macos-credential-store-boundary");

  assert.ok(osBoundary);
  assert.equal(osBoundary.status, process.platform === "darwin" ? "RELEASE_BLOCKER" : "UNSUPPORTED");
  assert.ok(osBoundary.detail);
  assert.match(osBoundary.detail, /not opened|unverified/);
});

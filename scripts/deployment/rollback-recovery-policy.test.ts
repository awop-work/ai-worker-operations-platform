import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  decideRecovery,
  meetsIncompatibleMigrationBackupGate,
  type IncompatibleMigrationBackup,
  type RecoveryDecisionInput,
} from "./rollback-recovery-policy.js";

const safeBase: RecoveryDecisionInput = {
  migrationState: "known",
  priorReleaseCompatibility: "compatible",
  applicationOnlyFailure: true,
  dataPreservingForwardFixPossible: false,
  restoreCandidateVerified: false,
  restoreRequired: false,
};

const validBackup: IncompatibleMigrationBackup = {
  generationId: "generation-42",
  targetRelease: "control-plane-release-42",
  migrationVersion: "20260929000000_incompatible_change",
  status: "SUCCEEDED",
  integrityVerified: true,
  restoreCandidate: true,
  databaseSnapshot: true,
  artifactPayload: true,
  checksum: true,
  deletionRecord: true,
  sameConsistencyPoint: true,
  synthetic: false,
};

test("keeps the system stopped when migration state or compatibility is unknown", () => {
  assert.deepEqual(decideRecovery({ ...safeBase, migrationState: "unknown" }), {
    action: "continue-stopped",
    reason: "migration-state-unknown",
  });
  assert.deepEqual(decideRecovery({ ...safeBase, priorReleaseCompatibility: "unknown" }), {
    action: "continue-stopped",
    reason: "compatibility-unknown",
  });
});

test("rolls back only an application-only failure when the prior release is compatible", () => {
  assert.deepEqual(decideRecovery(safeBase), {
    action: "application-rollback",
    reason: "prior-release-compatible",
  });
  assert.deepEqual(decideRecovery({ ...safeBase, applicationOnlyFailure: false }), {
    action: "continue-stopped",
    reason: "no-safe-recovery",
  });
});

test("prefers a data-preserving forward fix, and restores only when required and verified", () => {
  const incompatible = { ...safeBase, priorReleaseCompatibility: "incompatible" as const };
  assert.deepEqual(decideRecovery({ ...incompatible, dataPreservingForwardFixPossible: true }), {
    action: "forward-fix",
    reason: "preserve-data",
  });
  assert.deepEqual(decideRecovery({ ...incompatible, restoreCandidateVerified: true, restoreRequired: true }), {
    action: "backup-restore",
    reason: "verified-restore-required",
  });
  assert.deepEqual(decideRecovery({ ...incompatible, restoreCandidateVerified: false, restoreRequired: true }), {
    action: "continue-stopped",
    reason: "no-safe-recovery",
  });
});

test("requires a complete verified same-point Backup generation before incompatible Migration", () => {
  assert.equal(meetsIncompatibleMigrationBackupGate(validBackup), true);

  for (const incomplete of [
    { status: "FAILED" as const },
    { integrityVerified: false },
    { restoreCandidate: false },
    { databaseSnapshot: false },
    { artifactPayload: false },
    { checksum: false },
    { deletionRecord: false },
    { sameConsistencyPoint: false },
    { synthetic: true },
    { generationId: "  " },
    { targetRelease: "  " },
    { migrationVersion: "  " },
  ]) {
    assert.equal(meetsIncompatibleMigrationBackupGate({ ...validBackup, ...incomplete }), false);
  }
});

test("Production deploy keeps incompatible Migration declarations fail closed", () => {
  const root = process.cwd();
  const preflight = readFileSync(join(root, "deployment/production/preflight.sh"), "utf8");
  const remoteDeploy = readFileSync(join(root, "deployment/production/remote-deploy.sh"), "utf8");
  const releaseValidator = readFileSync(join(root, "deployment/production/validate-release.sh"), "utf8");

  assert.match(preflight, /migration_compatibility" != "expand-compatible"/u);
  assert.match(remoteDeploy, /manifest\.migrationCompatibility !== "expand-compatible"/u);
  assert.match(releaseValidator, /release\.controlPlane\.migrationCompatibility !== "expand-compatible"/u);
});


test("Production preflight pins the split Safety Worker runtime values", () => {
  const root = process.cwd();
  const remotePreflight = readFileSync(
    join(root, "deployment/production/remote-preflight.sh"),
    "utf8",
  );
  const expected = [
    "AWOP_LIVENESS_CONCURRENCY=2",
    "AWOP_LIVENESS_BATCH_SIZE=50",
    "AWOP_CANCEL_CONCURRENCY=2",
    "AWOP_CANCEL_BATCH_SIZE=10",
    "AWOP_RESULT_CONCURRENCY=2",
    "AWOP_RESULT_BATCH_SIZE=20",
    "AWOP_SAFETY_POLL_INTERVAL_MS=100",
  ] as const;

  assert.match(
    remotePreflight,
    /Production Safety Worker configuration is missing or drifted/u,
  );
  assert.ok(remotePreflight.includes('grep -Fxq "$setting" "$env_file"'));
  for (const setting of expected) {
    assert.ok(
      remotePreflight.includes(`'${setting}'`),
      `remote preflight must require ${setting}`,
    );
  }
  for (const legacy of [
    "AWOP_SAFETY_QUEUE_CAPACITY",
    "AWOP_SAFETY_QUEUE_RETRY_AFTER_MS",
    "AWOP_SAFETY_QUEUE_POLL_INTERVAL_MS",
  ]) {
    assert.equal(
      remotePreflight.includes(legacy),
      false,
      `remote preflight must not accept legacy ${legacy}`,
    );
  }
});

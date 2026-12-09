import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

test("Staging preflight and deploy validate the Migration declaration", () => {
  const root = process.cwd();
  const preflight = readFileSync(join(root, "deployment/staging/preflight.sh"), "utf8");
  const remoteDeploy = readFileSync(join(root, "deployment/staging/remote-deploy.sh"), "utf8");
  const releaseValidator = readFileSync(join(root, "deployment/staging/validate-release.sh"), "utf8");

  assert.match(preflight, /migration_compatibility" != "expand-compatible"/u);
  assert.match(remoteDeploy, /verify-control-plane-deploy-input staging "\$incoming_directory"/u);
  assert.match(releaseValidator, /scripts\/awop-ops" validate-release-config staging/u);
});


test("Staging preflight pins the split Safety Worker runtime values", () => {
  const root = process.cwd();
  const remotePreflight = readFileSync(
    join(root, "deployment/staging/remote-preflight.sh"),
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
    /Staging Safety Worker configuration is missing or drifted/u,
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

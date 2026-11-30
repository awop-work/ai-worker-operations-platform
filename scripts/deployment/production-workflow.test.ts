import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const production = readFileSync(join(root, ".github/workflows/deploy-production.yml"), "utf8");
const staging = readFileSync(join(root, ".github/workflows/deploy-staging.yml"), "utf8");

test("production workflow is prepared but disabled until the explicit cutover gate", () => {
  assert.match(production, /environment: production/u);
  assert.match(production, /github\.ref == 'refs\/heads\/main'/u);
  assert.match(production, /vars\.AWOP_PRODUCTION_DEPLOY_ENABLED == 'true'/u);
  assert.match(production, /deployment\/production\/release\.json/u);
  assert.match(production, /APP_BASE_URL=https:\/\/awop\.app/u);
  assert.match(production, /AWOP_PRODUCTION_HOST/u);
  assert.match(production, /fetch-depth: 0/u);
  assert.match(production, /merge-base --is-ancestor "\$commit" "\$main_sha"/u);
});

test("current staging deploy remains active while production is prepared", () => {
  assert.match(staging, /name: Deploy Staging/u);
  assert.match(staging, /workflow_dispatch:/u);
  assert.match(staging, /environment: staging/u);
  assert.match(staging, /deployment\/staging\/deploy\.sh/u);
  assert.match(staging, /AWOP_STAGING_HOST/u);
});

test("component and merge SHA select the Rust build without a runtime input", () => {
  for (const [environment, workflow] of [["staging", staging], ["production", production]] as const) {
    const step = workflow.split("      - name: Build Rust Control Plane release on Linux amd64\n")[1]?.split("      - name:")[0];
    assert.ok(step);
    const condition = environment === "production"
      ? "matrix.target == 'control-plane' && inputs.staging_rust_run == ''"
      : "steps.release.outputs.runtime == 'rust'";
    assert.ok(step.includes("if: ${{ " + condition + " }}"));
    assert.ok(step.includes("uses: ./.github/actions/build-rust-control-plane"));
    assert.ok(step.includes("environment: " + environment));
    assert.ok(step.includes("commit: ${{ steps.resolved.outputs.application_sha }}"));
    const web = workflow.split("      - name: Package target release\n")[1]?.split("      - name:")[0];
    const nodeCondition = environment === "production" ? "matrix.target == 'web'" : "steps.release.outputs.runtime == 'node'";
    assert.ok(web?.includes("if: ${{ " + nodeCondition + " }}"));
  }
});

test("Staging resolves G1-A to one pinned Node build and keeps merge deployments on Rust", () => {
  function runStep(step: string, env: NodeJS.ProcessEnv) {
    const body = staging.split(`      - name: ${step}\n`)[1]?.split("      - name:")[0];
    const code = body?.match(/<<'NODE'[^\n]*\n([\s\S]*?)\n          NODE/u)?.[1];
    assert.ok(code, step);
    return spawnSync(process.execPath, ["--input-type=module", "-"], { input: code, env, encoding: "utf8" });
  }
  const bootstrap = runStep("Resolve deploy targets", { DEPLOY_TARGET: "g1-a" });
  assert.equal(bootstrap.status, 0, bootstrap.stderr);
  assert.equal(bootstrap.stdout.trim(), 'targets=["control-plane"]');
  const select = (requested: string, component: string, sha = "") => runStep("Resolve target source", {
    DEPLOY_TARGET: component, REQUESTED_TARGET: requested, SOURCE_SHA: sha,
    SOURCE_REPOSITORY: sha ? "awop-work/awop-control-plane" : "",
  });
  const pinned = select("g1-a", "control-plane");
  assert.equal(pinned.status, 0, pinned.stderr);
  assert.match(pinned.stdout, /^runtime=node$/mu);
  assert.match(pinned.stdout, /^ref=c19e46df24b8c4e3fd3fe1fe3c016cc68a52ed99$/mu);
  assert.notEqual(select("g1-a", "control-plane", "a".repeat(40)).status, 0);
  const normal = select("control-plane", "control-plane", "a".repeat(40));
  assert.equal(normal.status, 0, normal.stderr);
  assert.match(normal.stdout, /^runtime=rust$/mu);
  assert.match(normal.stdout, /^ref=a{40}$/mu);
  assert.match(select("web", "web").stdout, /^runtime=node$/mu);
});

test("Staging uploads a Rust promotion artifact only when requested", () => {
  const input = staging.match(/^      retain_for_promotion:\n((?:        [^\n]+\n)+)/mu)?.[1];
  assert.ok(input);
  assert.match(input, /^        type: boolean$/mu);
  assert.match(input, /^        default: false$/mu);
  const promotion = staging.split("      - name: Retain accepted Rust Control Plane artifact for promotion\n")[1]?.split("      - name:")[0];
  assert.ok(promotion?.includes("if: ${{ steps.release.outputs.runtime == 'rust' && inputs.retain_for_promotion }}"));
  assert.ok(promotion.includes("uses: actions/upload-artifact@"));
});

for (const [environment, workflow] of [["staging", staging], ["production", production]] as const) {
  test(`Protocol credential is removed before ${environment} npm lifecycle runs`, () => {
    const fetchStart = workflow.indexOf("- name: Fetch Protocol mirror and remove credential");
    const installStart = workflow.indexOf("- name: Install target dependencies and validate Control Plane schema");
    const installEnd = workflow.indexOf("      - name:", installStart + 1);
    assert.ok(fetchStart >= 0 && installStart > fetchStart && installEnd > installStart);
    const fetchBlock = workflow.slice(fetchStart, workflow.indexOf("      - name:", fetchStart + 1));
    const installBlock = workflow.slice(installStart, installEnd);
    assert.match(fetchBlock, /trap 'rm -f "\$key" "\$known_hosts".*' EXIT/u);
    assert.match(fetchBlock, /git clone --mirror/u);
    assert.match(installBlock, /:\/run\/awop-protocol\.git:ro/u);
    assert.match(installBlock, /npm ci .*--no-audit --no-fund/u);
    assert.doesNotMatch(installBlock, /GIT_SSH_COMMAND|github-known-hosts|--volume "\$RUNNER_TEMP\/awop-protocol:/u);
  });
}

test("manual production dispatch remains pinned to main", () => {
  const dispatch = readFileSync(join(root, "deployment/production/dispatch.sh"), "utf8");
  assert.match(dispatch, /ref="main"/u);
  assert.doesNotMatch(dispatch, /AWOP_DEPLOY_REF/u);
});

test("production uses the current host layout rather than a second stack", () => {
  const webUnit = readFileSync(join(root, "deployment/production/systemd/awop-web.service"), "utf8");
  const controlUnit = readFileSync(join(root, "deployment/production/systemd/awop-control-plane.service"), "utf8");
  const remote = readFileSync(join(root, "deployment/production/remote-deploy.sh"), "utf8");

  assert.match(webUnit, /WorkingDirectory=\/opt\/awop\/web/u);
  assert.match(webUnit, /-p 3000/u);
  assert.match(controlUnit, /WorkingDirectory=\/opt\/awop\/control-plane/u);
  assert.match(controlUnit, /-p 3001/u);
  assert.match(remote, /\/var\/lib\/awop\/deployments/u);
  assert.doesNotMatch(remote, /\/opt\/awop-production|\/etc\/awop-production|\/var\/lib\/awop-production|127\.0\.0\.1:310[01]/u);
});

for (const environment of ["staging", "production"] as const) {
  const remote = readFileSync(join(root, `deployment/${environment}/remote-deploy.sh`), "utf8");
  // Execute only the record readers, never the surrounding deployment shell.
  const preflightValidator = /"\$bootstrap_node" --input-type=module -e '\n([\s\S]*?)\n    ' "\$manifest"/u.exec(remote)?.[1];
  const priorReleaseValidator = /"\$bootstrap_node" --input-type=module - "\$prior_record"[^\n]* <<'NODE'\n([\s\S]*?)\nNODE/u.exec(remote)?.[1];
  assert.ok(preflightValidator);
  assert.ok(priorReleaseValidator);

  test(`${environment} preflight requires a matching attempt and unique safe Migration names`, (t) => {
    const directory = mkdtempSync(join(tmpdir(), "awop-preflight-record-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const manifestPath = join(directory, "manifest.json");
    const manifest = {
      sourceReleaseId: "control-plane-aaaaaaaaaaaa",
      target: "control-plane",
      application: { commit: "a".repeat(40) },
      workflowRunId: "123",
      workflowRunAttempt: "2",
    };
    writeFileSync(manifestPath, JSON.stringify(manifest));
    const preflight = {
      ...manifest,
      status: "preflight-succeeded",
      migration: { pendingMigrations: [], preMigrationStatus: "up-to-date" },
    };
    const cases = [
      { name: "legacy record without environment or stages", record: preflight, accepted: true },
      { name: "pending forward Migration", record: { ...preflight, migration: {
        pendingMigrations: ["20261024_forward-1"], preMigrationStatus: "pending-forward-migrations",
      } }, accepted: true },
      { name: "stale attempt", record: { ...preflight, workflowRunAttempt: "1" }, accepted: false },
      { name: "failed preflight", record: { ...preflight, status: "failed" }, accepted: false },
      { name: "missing Migration names", record: { ...preflight, migration: {} }, accepted: false },
      { name: "non-array Migration names", record: { ...preflight, migration: { pendingMigrations: "forward" } }, accepted: false },
      { name: "unsafe Migration name", record: { ...preflight, migration: { pendingMigrations: ["../forward"] } }, accepted: false },
      { name: "non-string Migration name", record: { ...preflight, migration: { pendingMigrations: [1] } }, accepted: false },
      { name: "duplicate Migration names", record: { ...preflight, migration: { pendingMigrations: ["forward", "forward"] } }, accepted: false },
    ];
    for (const { name, record, accepted } of cases) {
      const result: SpawnSyncReturns<string> = spawnSync(process.execPath, ["--input-type=module", "-e", preflightValidator, manifestPath], {
        input: JSON.stringify(record), encoding: "utf8",
      });
      assert.equal(result.status, accepted ? 0 : 1, `${name}: ${result.stderr}`);
      if (accepted) {
        assert.deepEqual(JSON.parse(result.stdout), { ...record.migration });
      } else {
        const label = environment === "staging" ? "Staging" : "Production";
        assert.ok(result.stderr.includes(`No matching successful ${label} preflight record.`), result.stderr);
        assert.equal(result.stdout, "");
      }
    }
  });

  test(`${environment} rollback requires successful provenance and preserves legacy Migration evidence`, (t) => {
    const directory = mkdtempSync(join(tmpdir(), "awop-prior-record-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const recordPath = join(directory, "prior.json");
    const commit = "a".repeat(40);
    const artifactDigest = "b".repeat(64);
    const sourceReleaseId = "control-plane-aaaaaaaaaaaa";
    const releaseId = `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
    const record = {
      environment, status: "succeeded", currentStage: "release-success",
      releaseId, sourceReleaseId, artifactDigest, target: "control-plane",
      application: { commit }, stages: { "release-success": "succeeded" },
      migration: { postMigrationStatus: "up-to-date", appliedMigrations: { status: "none", names: [] } },
    };
    const cases = [
      { name: "successful legacy provenance without schemaVersion", record, compatible: "true", accepted: true },
      { name: "successful Rust provenance", record: { ...record, runtime: "rust" }, compatible: "true", accepted: true },
      { name: "unknown runtime", record: { ...record, runtime: "other" }, compatible: "true", accepted: false },
      { name: "legacy applied names need only be an array", record: { ...record, migration: {
        postMigrationStatus: "up-to-date", appliedMigrations: { status: "applied", names: [1, 1] },
      } }, compatible: "true", accepted: true },
      { name: "wrong environment", record: { ...record, environment: "other" }, compatible: "true", accepted: false },
      { name: "failed attempt", record: { ...record, status: "failed" }, compatible: "true", accepted: false },
      { name: "incomplete stage", record: { ...record, stages: {} }, compatible: "true", accepted: false },
      { name: "different source", record: { ...record, application: { commit: "c".repeat(40) } }, compatible: "true", accepted: false },
      { name: "different Artifact", record: { ...record, artifactDigest: "c".repeat(64) }, compatible: "true", accepted: false },
      { name: "unverified compatibility", record, compatible: "false", accepted: false },
      { name: "unknown Migration state", record: { ...record, migration: {
        postMigrationStatus: "up-to-date", appliedMigrations: { status: "unknown", names: [] },
      } }, compatible: "true", accepted: false },
      { name: "missing applied names", record: { ...record, migration: {
        postMigrationStatus: "up-to-date", appliedMigrations: { status: "none" },
      } }, compatible: "true", accepted: false },
    ];
    for (const { name, record: candidate, compatible, accepted } of cases) {
      writeFileSync(recordPath, JSON.stringify(candidate));
      const result: SpawnSyncReturns<string> = spawnSync(process.execPath, ["--input-type=module", "-", recordPath, releaseId, "control-plane", compatible], {
        input: priorReleaseValidator, encoding: "utf8",
      });
      assert.equal(result.status, accepted ? 0 : 1, `${name}: ${result.stderr}`);
      const runtime = "runtime" in candidate ? candidate.runtime : "node";
      assert.equal(result.stdout, accepted ? `${runtime}\n` : "");
      assert.equal(result.stderr, "");
    }
  });
}

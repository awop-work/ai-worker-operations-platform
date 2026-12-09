import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

test("the staging workflow builds Web with npm and Control Plane with Rust", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");
  const web = workflow.split("      - name: Build target for Linux amd64\n")[1]?.split("      - name:")[0];
  assert.ok(web);
  assert.match(
    web,
    /if: .*steps\.release\.outputs\.runtime == 'node'/u,
  );
  assert.match(web, /docker run[\s\S]*?npm run build\b/u);
  assert.doesNotMatch(web, /build:web|control-plane/u);
  const controlPlane = workflow.split("      - name: Build Rust Control Plane release on Linux amd64\n")[1]?.split("      - name:")[0];
  assert.match(controlPlane ?? "", /uses: \.\/\.github\/actions\/build-rust-control-plane/u);
});

test("Control Plane staging gates include GitHub OAuth credentials", () => {
  for (const path of [
    "deployment/staging/remote-preflight.sh",
    "deployment/staging/remote-deploy.sh",
  ]) {
    const script = readFileSync(join(process.cwd(), path), "utf8");
    assert.match(script, /github-oauth-client-id/u);
    assert.match(script, /github-oauth-client-secret/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret/u);
  }
});

test("the staging workflow separates source identity from artifact identity", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");

  assert.match(workflow, /const sourceReleaseId =/u);
  assert.match(workflow, /artifactDigest/u);
  assert.ok(
    workflow.includes(
      'releaseId: `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`',
    ),
  );
});

test("the Control Plane release is verified before the service-user migration plan", () => {
  const deploy = readFileSync(join(process.cwd(), "deployment/staging/remote-deploy.sh"), "utf8");
  const privilegedTreeCheck = deploy.indexOf('verify-control-plane-archive application.tar.gz');
  const serviceUserValidation = deploy.indexOf('sudo -u awop-control-plane "$bootstrap_ops" verify-control-plane-files');
  const migrationPlan = deploy.indexOf('run_rust_db "$release_root" plan-local');

  assert.ok(privilegedTreeCheck >= 0);
  assert.ok(serviceUserValidation > privilegedTreeCheck);
  assert.ok(migrationPlan > serviceUserValidation);
  assert.doesNotMatch(deploy, /node_modules\/\.bin\/prisma/u);
});

test("the staging workflow uses the Rust Control Plane preflight", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");
  assert.match(workflow, /Build Rust Control Plane preflight binary[\s\S]*?phase: preflight/u);
  assert.match(workflow, /bash deployment\/staging\/preflight\.sh[\s\S]*?awop-db/u);
  assert.doesNotMatch(workflow, /prisma validate/u);
});

test("the staging workflow deploys the verified release directly without a large Artifact round trip", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");
  const packageStep = workflow.indexOf("- name: Package target release");
  const deployStep = workflow.indexOf("- name: Deploy Staging release");
  const cleanupStep = workflow.indexOf("- name: Clean build runtime");

  assert.ok(packageStep >= 0);
  assert.ok(deployStep > packageStep);
  assert.ok(cleanupStep > deployStep);
  assert.match(
    workflow,
    /bash deployment\/staging\/deploy\.sh "\$RUNNER_TEMP\/awop-release-build-\$DEPLOY_TARGET"/u,
  );
  assert.doesNotMatch(workflow, /release-bundle\.tar\.gz/u);
  assert.doesNotMatch(workflow, /actions\/download-artifact@/u);
  assert.doesNotMatch(workflow, /awop-release-artifact/u);
  assert.doesNotMatch(workflow, /^  deploy:\s*$/mu);
});

test("remote Control Plane validation passes the migration directory to awop-db", () => {
  const remoteDeploy = readFileSync(join(process.cwd(), "deployment/staging/remote-deploy.sh"), "utf8");
  assert.match(remoteDeploy, /run_rust_db "\$release_root" (?:plan-local|check-local) "\$release_root\/prisma\/migrations"/u);
  assert.match(remoteDeploy, /run_rust_db "\$prior_release_root" check-local "\$prior_release_root\/prisma\/migrations"/u);
  assert.doesNotMatch(remoteDeploy, /prisma\/schema\.prisma/u);
});

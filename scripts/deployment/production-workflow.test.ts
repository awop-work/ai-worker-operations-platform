import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const production = readFileSync(join(root, ".github/workflows/deploy-production.yml"), "utf8");
const staging = readFileSync(join(root, ".github/workflows/deploy-staging.yml"), "utf8");

test("production workflow is prepared but disabled until the explicit cutover gate", () => {
  assert.match(production, /^    environment: staging$/mu);
  assert.doesNotMatch(production, /^    environment: production$/mu);
  assert.match(production, /github\.ref == 'refs\/heads\/main'/u);
  assert.match(production, /vars\.AWOP_PRODUCTION_DEPLOY_ENABLED == 'true'/u);
  assert.match(production, /deployment\/production\/release\.json/u);
  assert.match(production, /APP_BASE_URL=https:\/\/awop\.app/u);
  assert.match(production, /AWOP_PRODUCTION_HOST/u);
  // Production keeps its own deploy variable names while reading the existing
  // Staging Environment SSH secrets for this same-VPS promotion.
  for (const secretName of [
    "AWOP_STAGING_HOST",
    "AWOP_STAGING_SSH_PRIVATE_KEY",
    "AWOP_STAGING_KNOWN_HOSTS",
  ]) {
    assert.equal(production.split(`secrets.${secretName}`).length - 1, 2);
  }
  assert.doesNotMatch(
    production,
    /secrets\.AWOP_PRODUCTION_(?:HOST|SSH_PRIVATE_KEY|KNOWN_HOSTS)/u,
  );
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

test("Protocol credential is removed before production npm lifecycle runs", () => {
  const fetchStart = production.indexOf("- name: Fetch Protocol mirror and remove credential");
  const installStart = production.indexOf("- name: Install target dependencies and validate Control Plane schema");
  const installEnd = production.indexOf("- name: Prepare Production SSH credential for preflight", installStart);
  assert.ok(fetchStart >= 0 && installStart > fetchStart && installEnd > installStart);

  const fetchBlock = production.slice(fetchStart, installStart);
  const installBlock = production.slice(installStart, installEnd);
  assert.match(fetchBlock, /trap 'rm -f "\$key" "\$known_hosts"' EXIT/u);
  assert.match(fetchBlock, /git clone --mirror/u);
  assert.match(installBlock, /awop-production-protocol\.git:\/run\/awop-protocol\.git:ro/u);
  assert.match(installBlock, /npm ci --no-audit --no-fund/u);
  assert.doesNotMatch(installBlock, /GIT_SSH_COMMAND|github-known-hosts|--volume "\$RUNNER_TEMP\/awop-protocol:/u);
});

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

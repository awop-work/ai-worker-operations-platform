import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const workflow = readFileSync(join(root, ".github/workflows/deploy-production.yml"), "utf8");
const retired = readFileSync(join(root, ".github/workflows/deploy-staging.yml"), "utf8");

test("production workflow deploys main history to the promoted current host", () => {
  assert.match(workflow, /environment: production/u);
  assert.match(workflow, /github\.ref == \'refs\/heads\/main\'/u);
  assert.match(workflow, /deployment\/production\/release\.json/u);
  assert.match(workflow, /APP_BASE_URL=https:\/\/awop\.app/u);
  assert.match(workflow, /AWOP_PRODUCTION_HOST/u);
  assert.match(workflow, /fetch-depth: 0/u);
  assert.match(workflow, /merge-base --is-ancestor "\$commit" "\$main_sha"/u);
  assert.match(workflow, /git -C sources\/application checkout --detach "\$commit"/u);
});

test("Protocol credential is removed before npm lifecycle runs", () => {
  const fetchStart = workflow.indexOf("- name: Fetch Protocol mirror and remove credential");
  const installStart = workflow.indexOf("- name: Install target dependencies and validate Control Plane schema");
  const installEnd = workflow.indexOf("- name: Prepare Production SSH credential for preflight", installStart);
  assert.ok(fetchStart >= 0 && installStart > fetchStart && installEnd > installStart);

  const fetchBlock = workflow.slice(fetchStart, installStart);
  const installBlock = workflow.slice(installStart, installEnd);
  assert.match(fetchBlock, /trap 'rm -f "\$key" "\$known_hosts"' EXIT/u);
  assert.match(fetchBlock, /git clone --mirror/u);
  assert.match(installBlock, /awop-production-protocol\.git:\/run\/awop-protocol\.git:ro/u);
  assert.match(installBlock, /npm ci --no-audit --no-fund/u);
  assert.doesNotMatch(installBlock, /GIT_SSH_COMMAND|github-known-hosts|--volume "\$RUNNER_TEMP\/awop-protocol:/u);
});

test("retired staging workflow cannot be dispatched", () => {
  assert.match(retired, /Deploy Staging \(Retired\)/u);
  assert.doesNotMatch(retired, /workflow_dispatch:/u);
  assert.doesNotMatch(retired, /deployment\/staging\/deploy\.sh/u);
});

test("manual production dispatch is pinned to main", () => {
  const dispatch = readFileSync(join(root, "deployment/production/dispatch.sh"), "utf8");
  assert.match(dispatch, /ref="main"/u);
  assert.doesNotMatch(dispatch, /AWOP_DEPLOY_REF/u);
});

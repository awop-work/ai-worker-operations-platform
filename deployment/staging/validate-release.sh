#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_file="$repository_root/deployment/staging/release.json"

node --input-type=module - "$release_file" <<'NODE'
import { readFileSync } from "node:fs";

const [releaseFile] = process.argv.slice(2);
const release = JSON.parse(readFileSync(releaseFile, "utf8"));

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (release.schemaVersion !== 1) {
  fail("deployment/staging/release.json schemaVersion must be 1.");
}
if (release.environment !== "staging") {
  fail("deployment/staging/release.json environment must be staging.");
}
if (release.publicBaseUrl !== "https://stg.awop.app") {
  fail("deployment/staging/release.json publicBaseUrl must be https://stg.awop.app.");
}
if (!["initial-clean-deploy", "expand-compatible"].includes(release.migrationCompatibility)) {
  fail("migrationCompatibility must be initial-clean-deploy or expand-compatible.");
}

const expectedRepositories = new Map([
  ["web", "awop-work/awop-web"],
  ["controlPlane", "awop-work/awop-control-plane"],
]);
for (const [key, repository] of expectedRepositories) {
  const entry = release[key];
  if (entry?.repository !== repository) {
    fail(`${key}.repository must be ${repository}.`);
  }
  if (!/^[0-9a-f]{40}$/u.test(entry?.commit ?? "")) {
    fail(`${key}.commit must be a full 40-character Git commit SHA.`);
  }
}
NODE

bash -n "$repository_root/deployment/staging/dispatch.sh"
bash -n "$repository_root/deployment/staging/deploy.sh"
bash -n "$repository_root/deployment/staging/remote-deploy.sh"

echo "Staging deployment configuration is valid."

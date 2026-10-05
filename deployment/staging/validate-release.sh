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

if (release.schemaVersion !== 2) {
  fail("deployment/staging/release.json schemaVersion must be 2.");
}
if (release.environment !== "staging") {
  fail("deployment/staging/release.json environment must be staging.");
}
if (release.publicBaseUrl !== "https://stg.awop.app") {
  fail("deployment/staging/release.json publicBaseUrl must be https://stg.awop.app.");
}

const expected = [
  ["web", release.web, "awop-work/awop-web"],
  ["controlPlane", release.controlPlane, "awop-work/awop-control-plane"],
];
for (const [key, entry, repository] of expected) {
  if (entry?.repository !== repository) {
    fail(`${key}.repository must be ${repository}.`);
  }
  if (entry?.branch !== "develop") {
    fail(`${key}.branch must be develop.`);
  }
}
if (release.controlPlane.migrationCompatibility !== "expand-compatible") {
  fail("controlPlane.migrationCompatibility must be expand-compatible.");
}
NODE

for file in \
  "$repository_root/deployment/staging/systemd/awop-web.service" \
  "$repository_root/deployment/staging/systemd/awop-control-plane.service"; do
  test -f "$file"
done

bash -n "$repository_root/deployment/staging/dispatch.sh"
bash -n "$repository_root/deployment/staging/deploy.sh"
bash -n "$repository_root/deployment/staging/preflight.sh"
bash -n "$repository_root/deployment/staging/remote-preflight.sh"
bash -n "$repository_root/deployment/staging/remote-deploy.sh"

echo "Staging deployment configuration is valid."

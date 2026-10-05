#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_file="$repository_root/deployment/production/release.json"

node --input-type=module - "$release_file" <<'NODE'
import { readFileSync } from "node:fs";

const [releaseFile] = process.argv.slice(2);
const release = JSON.parse(readFileSync(releaseFile, "utf8"));

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (release.schemaVersion !== 2) {
  fail("deployment/production/release.json schemaVersion must be 2.");
}
if (release.environment !== "production") {
  fail("deployment/production/release.json environment must be production.");
}
if (release.publicBaseUrl !== "https://awop.app") {
  fail("deployment/production/release.json publicBaseUrl must be https://awop.app.");
}

const expected = [
  ["web", release.web, "awop-work/awop-web"],
  ["controlPlane", release.controlPlane, "awop-work/awop-control-plane"],
];
for (const [key, entry, repository] of expected) {
  if (entry?.repository !== repository) {
    fail(`${key}.repository must be ${repository}.`);
  }
  if (entry?.branch !== "main") {
    fail(`${key}.branch must be main.`);
  }
}
if (release.controlPlane.migrationCompatibility !== "expand-compatible") {
  fail("controlPlane.migrationCompatibility must be expand-compatible.");
}
NODE

for file in \
  "$repository_root/deployment/production/systemd/awop-web.service" \
  "$repository_root/deployment/production/systemd/awop-control-plane.service"; do
  test -f "$file"
done

bash -n "$repository_root/deployment/production/dispatch.sh"
bash -n "$repository_root/deployment/production/deploy.sh"
bash -n "$repository_root/deployment/production/preflight.sh"
bash -n "$repository_root/deployment/production/remote-preflight.sh"
bash -n "$repository_root/deployment/production/remote-deploy.sh"

echo "Production deployment configuration is valid."

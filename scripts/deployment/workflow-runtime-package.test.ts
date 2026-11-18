import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const root = resolve(process.cwd());

function workflowCommand(environment: string, name: string): string {
  const lines = readFileSync(join(root, `.github/workflows/deploy-${environment}.yml`), "utf8").split("\n");
  const step = lines.indexOf(`      - name: ${name}`);
  assert.ok(step >= 0, `missing workflow step ${name}`);
  let run = step + 1;
  while (run < lines.length && lines[run] !== "        run: |" && !lines[run].startsWith("      - name:")) run++;
  assert.equal(lines[run], "        run: |");
  const script: string[] = [];
  for (let i = run + 1; i < lines.length; i++) {
    if (lines[i] !== "" && !lines[i].startsWith("          ")) break;
    script.push(lines[i].slice(10));
  }
  return script.join("\n");
}

for (const environment of ["staging", "production"] as const) {
  test(`${environment} workflow packages its runtime with the application and rejects collisions`, () => {
    const directory = mkdtempSync(join(tmpdir(), "awop-runtime-package-"));
    try {
      const bin = join(directory, "bin");
      const workspace = join(directory, "workspace");
      const source = join(workspace, "sources/application");
      const temp = join(directory, "runner-temp");
      const fakeNode = join(directory, "image-node");
      const fakeNpm = join(directory, "image-npm");
      mkdirSync(bin);
      mkdirSync(source, { recursive: true });
      mkdirSync(temp);
      mkdirSync(join(fakeNpm, "bin"), { recursive: true });
      mkdirSync(join(workspace, `deployment/${environment}/systemd`), { recursive: true });
      writeFileSync(join(source, "index.txt"), "fixture application\n");
      writeFileSync(fakeNode, `#!/bin/sh\nexec '${process.execPath}' "$@"\n`, { mode: 0o755 });
      writeFileSync(join(fakeNpm, "bin/npm-cli.js"), "#!/usr/bin/env node\n", { mode: 0o755 });
      copyFileSync(join(root, `deployment/${environment}/systemd/awop-web.service`), join(workspace, `deployment/${environment}/systemd/awop-web.service`));
      const docker = `#!${process.execPath}
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
if (args.shift() !== "run") process.exit(90);
const mounts = {};
while (args.length) {
  const arg = args.shift();
  if (arg === "--rm") continue;
  if (["--platform", "--user", "--name", "--workdir"].includes(arg)) { args.shift(); continue; }
  if (arg === "--volume") { const [host, guest] = args.shift().split(":"); mounts[guest] = host; continue; }
  if (arg.startsWith("node:")) break;
  process.exit(91);
}
const executable = args.shift();
const flag = args.shift();
let script = args.shift();
for (const [from, to] of [["/usr/local/lib/node_modules/npm", process.env.FAKE_IMAGE_NPM], ["/usr/local/bin/node", process.env.FAKE_IMAGE_NODE], ...Object.entries(mounts)]) {
  script = script.split(from).join(to);
}
const result = spawnSync(executable, [flag, script, ...args], { stdio: "inherit", env: process.env });
process.exit(result.status ?? 92);
`;
      writeFileSync(join(bin, "docker"), docker, { mode: 0o755 });
      writeFileSync(join(bin, "cp"), '#!/bin/bash\nargs=()\nfor arg in "$@"; do [[ "$arg" == --no-preserve=ownership ]] || args+=("$arg"); done\nexec /bin/cp "${args[@]}"\n', { mode: 0o755 });
      chmodSync(join(bin, "docker"), 0o755);
      const env = {
        ...process.env,
        PATH: `${bin}:${process.env.PATH ?? ""}`,
        FAKE_IMAGE_NODE: fakeNode,
        FAKE_IMAGE_NPM: fakeNpm,
        RUNNER_TEMP: temp,
        GITHUB_WORKSPACE: workspace,
        GITHUB_RUN_ID: "1234",
        GITHUB_RUN_ATTEMPT: "1",
        DEPLOY_TARGET: "web",
        APPLICATION_REPOSITORY: "awop-work/awop-web",
        APPLICATION_BRANCH: environment === "staging" ? "develop" : "main",
        APPLICATION_SHA: "a".repeat(40),
        MIGRATION_COMPATIBILITY: "expand-compatible",
        PUBLIC_BASE_URL: environment === "staging" ? "https://stg.awop.app" : "https://awop.app",
      };
      const run = (script: string) => spawnSync("bash", ["-c", script], { cwd: workspace, env, encoding: "utf8" });
      const prepared = run(workflowCommand(environment, "Prepare AWOP Node.js runtime"));
      assert.equal(prepared.status, 0, prepared.stderr);
      const packageScript = workflowCommand(environment, "Package target release");
      const packaged = run(packageScript);
      assert.equal(packaged.status, 0, packaged.stderr);
      const release = join(temp, "awop-release-build-web");
      const unpacked = join(directory, "unpacked");
      mkdirSync(unpacked);
      const extract = spawnSync("tar", ["-xzf", join(release, "application.tar.gz"), "-C", unpacked], { encoding: "utf8" });
      assert.equal(extract.status, 0, extract.stderr);
      const digest = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
      assert.equal(digest(join(unpacked, ".awop-runtime/bin/node")), digest(join(release, "awop-node")));
      assert.equal(readFileSync(join(unpacked, ".awop-runtime-version"), "utf8").trim(), process.versions.node);
      assert.equal(readlinkSync(join(unpacked, ".awop-runtime/bin/npm")), "../lib/node_modules/npm/bin/npm-cli.js");
      assert.equal(readFileSync(join(unpacked, "index.txt"), "utf8"), "fixture application\n");

      mkdirSync(join(source, ".awop-runtime"));
      const collision = run(packageScript);
      assert.notEqual(collision.status, 0);
      assert.match(collision.stderr, /reserved AWOP runtime path/u);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
}

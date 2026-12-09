import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const root = resolve(process.cwd());

for (const environment of ["staging", "production"] as const) {
  for (const target of ["web", "control-plane"] as const) {
    test(`${environment} ${target} starts its distribution's runtime`, () => {
      const unit = readFileSync(join(root, `deployment/${environment}/systemd/awop-${target}.service`), "utf8");
      const command = /^ExecStart=:\/bin\/sh -ec '([^']+)'$/mu.exec(unit)?.[1];
      assert.ok(command, "the unit must select the release runtime with a shell");

      const directory = mkdtempSync(join(tmpdir(), "awop-runtime-unit-"));
      try {
        const hostBin = join(directory, "host-bin");
        const runtimeBin = join(directory, ".awop-runtime/bin");
        const marker = join(directory, ".awop-runtime-version");
        mkdirSync(hostBin);
        mkdirSync(runtimeBin, { recursive: true });
        writeFileSync(marker, `${process.versions.node}\n`);
        for (const [path, label] of [[join(hostBin, "node"), "host"], [join(runtimeBin, "node"), "release"]]) {
          const pathCheck = label === "release" ? 'case "$PATH" in "$PWD/.awop-runtime/bin:"*) ;; *) exit 23 ;; esac\n' : "";
          writeFileSync(path, `#!/bin/sh\n${pathCheck}printf '${label}\\n'\n`);
          chmodSync(path, 0o755);
        }
        const run = () => spawnSync("/bin/sh", ["-ec", command], {
          cwd: directory,
          env: { PATH: `${hostBin}:/usr/bin:/bin` },
          encoding: "utf8",
        });
        if (target === "web") {
          const release = run();
          assert.equal(release.status, 0, release.stderr);
          assert.equal(release.stdout.trim(), "release");
          rmSync(join(runtimeBin, "node"));
          assert.notEqual(run().status, 0, "a broken bundled runtime must not silently fall back");
          rmSync(join(directory, ".awop-runtime"), { recursive: true });
          assert.notEqual(run().status, 0, "a missing bundled runtime must not silently fall back");
          rmSync(marker);
          assert.equal(run().stdout.trim(), "host");
          return;
        }

        assert.notEqual(run().status, 0, "a former Control Plane bundle must not launch Node");
        const binary = join(directory, "bin/awop-control-plane");
        mkdirSync(join(directory, "bin"));
        writeFileSync(binary, "#!/bin/sh\nprintf '%s\\n' \"$@\"\n", { mode: 0o755 });
        const rust = run();
        assert.equal(rust.status, 0, rust.stderr);
        assert.equal(rust.stdout.trim(), "--serve");
        chmodSync(binary, 0o644);
        assert.notEqual(run().status, 0, "a broken Rust binary must not start the legacy application");
        rmSync(binary);
        symlinkSync("missing-binary", binary);
        assert.notEqual(run().status, 0, "a symlink must not select a binary outside the release");
        rmSync(binary);
        rmSync(join(directory, "bin"), { recursive: true });
        writeFileSync(join(hostBin, "awop-control-plane"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
        symlinkSync(hostBin, join(directory, "bin"));
        assert.notEqual(run().status, 0, "the Rust binary directory must belong to the release");
        rmSync(join(directory, "bin"));
        assert.notEqual(run().status, 0, "a missing Rust binary must not launch the host Node");
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
  }
}

test("Staging Control Plane selects systemd credentials over the host path", () => {
  const unit = readFileSync(join(root, "deployment/staging/systemd/awop-control-plane.service"), "utf8");
  const settings = new Set(unit.split(/\r?\n/u));
  for (const setting of [
    "User=awop-control-plane",
    "Group=awop-control-plane",
    "WorkingDirectory=/opt/awop/control-plane",
    "After=network.target postgresql.service",
    "Wants=postgresql.service",
    "Environment=NODE_ENV=production",
    "Restart=on-failure",
    "RestartSec=5s",
    "StartLimitIntervalSec=60",
    "StartLimitBurst=5",
    "TimeoutStopSec=30s",
    "KillMode=control-group",
    "NoNewPrivileges=true",
    "PrivateTmp=true",
    "PrivateDevices=true",
    "ProtectHome=true",
    "ProtectSystem=full",
    "ProtectKernelTunables=true",
    "ProtectKernelModules=true",
    "ProtectControlGroups=true",
    "RestrictSUIDSGID=true",
    "UMask=0027",
  ]) {
    assert.ok(settings.has(setting), setting);
  }
  assert.doesNotMatch(unit, /^Requires=.*\bpostgresql\.service\b|^(?:MemoryDenyWriteExecute|SystemCallFilter|PrivateNetwork)=|awop-control-plane@/mu);
  const start = /^ExecStart=:\/bin\/sh -ec '([^']+)'$/mu.exec(unit)?.[1];
  assert.ok(start);
  const dir = mkdtempSync(join(tmpdir(), "awop-unit-credentials-"));
  try {
    const injected = join(dir, "systemd-credentials");
    const original = join(dir, "host-credentials");
    const rust = join(dir, "bin/awop-control-plane");
    mkdirSync(join(dir, "bin"));
    const probe = '#!/bin/sh\nprintf "%s" "$CREDENTIALS_DIRECTORY"\n';
    writeFileSync(rust, probe, { mode: 0o755 });
    const run = () => {
      const result = spawnSync("/bin/sh", ["-ec", start.replaceAll("%d", injected)], {
        cwd: dir, env: { PATH: "/usr/bin:/bin", CREDENTIALS_DIRECTORY: original }, encoding: "utf8",
      });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    assert.equal(run(), original);
    mkdirSync(injected);
    assert.equal(run(), injected);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

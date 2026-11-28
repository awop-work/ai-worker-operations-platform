import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";

import { configureLocalEnvironment } from "./setup-local-environment.js";
import { configureLocalHttps, HTTPS_ORIGIN, readHttpsFiles, validateHttpsCertificate, type HttpsFiles } from "./configure-local-https.js";
import { localWebCommand } from "./start-local-web.js";

function workspace() {
  const directory = mkdtempSync(resolve(tmpdir(), "awop-https-test-"));
  const root = resolve(directory, "spec");
  for (const [folder, name] of [["spec", "ai-worker-operations-platform"], ["awop-control-plane", "@awop/control-plane"],
    ["awop-web", "@awop/web"], ["awop-runner", "@awop/runner"], ["awop-protocol", "@awop/protocol"]]) {
    mkdirSync(resolve(directory, folder));
    writeFileSync(resolve(directory, folder, "package.json"), JSON.stringify({ name }));
    writeFileSync(resolve(directory, folder, ".gitignore"), folder === "awop-web" ? ".env\n.env.local\n" : ".env*\n/opt/\n");
  }
  assert.equal(spawnSync("git", ["init", "--quiet"], {
    cwd: resolve(directory, "awop-web"), stdio: "ignore",
  }).status, 0, "Synthetic Web repository initialization must succeed");
  configureLocalEnvironment(root);
  mkdirSync(resolve(directory, "awop-web/node_modules/next/dist/bin"), { recursive: true });
  writeFileSync(resolve(directory, "awop-web/node_modules/next/dist/bin/next"), "fixture");
  return { root, directory };
}

function certificate(directory: string, prefix = "localhost", san = "DNS:localhost,IP:127.0.0.1,IP:::1"): HttpsFiles {
  const files = { certificate: resolve(directory, `${prefix}.pem`), key: resolve(directory, `${prefix}-key.pem`) };
  const config = resolve(directory, `${prefix}.cnf`);
  writeFileSync(config, `[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=localhost\n[ext]\nsubjectAltName=${san}\n`);
  const result = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2",
    "-keyout", files.key, "-out", files.certificate, "-config", config], { stdio: "ignore" });
  assert.equal(result.status, 0, "Synthetic certificate generation must succeed");
  chmodSync(files.key, 0o600);
  return files;
}

let normalCertificate: { certificate: Buffer; key: Buffer } | undefined;

function sharedCertificate(directory: string): HttpsFiles {
  if (!normalCertificate) {
    const source = certificate(directory, "shared-source");
    normalCertificate = { certificate: readFileSync(source.certificate), key: readFileSync(source.key) };
  }
  const files = { certificate: resolve(directory, "localhost.pem"), key: resolve(directory, "localhost-key.pem") };
  writeFileSync(files.certificate, normalCertificate.certificate);
  writeFileSync(files.key, normalCertificate.key, { mode: 0o600 });
  return files;
}

function snapshot(root: string) {
  const files = [".env.postgres.local", "../awop-control-plane/.env", "../awop-control-plane/.env.local",
    "../awop-web/.env.local", "../awop-runner/.env.runner.local", ...readdirSync(resolve(root, "../awop-control-plane/opt"))
      .map((name) => `../awop-control-plane/opt/${name}`)];
  return new Map(files.map((file) => [file, { contents: readFileSync(resolve(root, file), "utf8"), mode: statSync(resolve(root, file)).mode & 0o777 }]));
}

test("HTTPS CLI preserves safe refusals and suppresses unknown error details", () => {
  const { root, directory } = workspace();
  try {
    const command = resolve("scripts/awop-ops");
    const refused = spawnSync(command, ["local-https", "unexpected"], { cwd: root, encoding: "utf8" });
    assert.equal(refused.status, 1);
    assert.equal(refused.signal, null);
    assert.equal(refused.stdout, "");
    assert.equal(refused.stderr, "Usage: local:https [certificate-path key-path]\n");

    writeFileSync(resolve(root, "package.json"), "synthetic-private-invalid-json");
    const unknown = spawnSync(command, ["local-https"], { cwd: root, encoding: "utf8" });
    assert.equal(unknown.status, 1);
    assert.equal(unknown.signal, null);
    assert.equal(unknown.stdout, "");
    assert.equal(unknown.stderr, "HTTPS configuration failed; validate existing local configuration with make local-config.\n");
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("switches only local origins, preserves configuration and keeps HTTPS through local-config", () => {
  const { root, directory } = workspace();
  try {
    const files = sharedCertificate(directory);
    const webPath = resolve(root, "../awop-web/.env.local");
    writeFileSync(webPath, readFileSync(webPath, "utf8") + "# keep comment\nCUSTOM_VALUE='keep value'\n");
    const before = snapshot(root);
    const switchedCli = spawnSync(resolve("scripts/awop-ops"), ["local-https", files.certificate, files.key], { cwd: root, encoding: "utf8" });
    assert.equal(switchedCli.status, 0, switchedCli.stderr);
    for (const [file, previous] of before) {
      const expected = file === "../awop-control-plane/.env.local" || file === "../awop-web/.env.local"
        ? previous.contents.replace(/^APP_BASE_URL=.*$/mu, `APP_BASE_URL=${HTTPS_ORIGIN}`) : previous.contents;
      assert.equal(readFileSync(resolve(root, file), "utf8"), expected);
      assert.equal(statSync(resolve(root, file)).mode & 0o777, previous.mode);
    }
    assert.deepEqual(readHttpsFiles(root), files);
    assert.equal(statSync(resolve(root, ".env.https.local")).mode & 0o077, 0);
    assert.equal(configureLocalEnvironment(root), "validated");
    const command = localWebCommand(root);
    assert.deepEqual(command.args.slice(1), ["dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000",
      "--experimental-https", "--experimental-https-cert", files.certificate, "--experimental-https-key", files.key]);
    const switched = snapshot(root);
    configureLocalHttps(root, files);
    assert.deepEqual(snapshot(root), switched);
    rmSync(files.certificate);
    assert.throws(() => localWebCommand(root), /readable regular PEM/u);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("rejects unprotected settings before writing, including Web ignore exceptions", () => {
  const { root, directory } = workspace();
  try {
    const files = sharedCertificate(directory);
    const before = snapshot(root);
    for (const [folder, rules] of [
      ["spec", ""],
      ["awop-control-plane", "/opt/\n"],
      ["awop-web", ".env\n"],
      ["awop-web", ".env*\n!.env.local\n"],
    ]) {
      const ignorePath = resolve(directory, folder, ".gitignore");
      const previous = readFileSync(ignorePath, "utf8");
      writeFileSync(ignorePath, rules);
      assert.throws(() => configureLocalHttps(root, files), /must ignore/u);
      assert.deepEqual(snapshot(root), before);
      assert.equal(readHttpsFiles(root), undefined);
      writeFileSync(ignorePath, previous);
    }
    writeFileSync(resolve(directory, "awop-web/.gitignore"), ".env*\n");
    configureLocalHttps(root, files);
    assert.deepEqual(readHttpsFiles(root), files);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("rejects missing, invalid, expired, mismatched, and out-of-scope certificates before writing", () => {
  const { root, directory } = workspace();
  try {
    const files = certificate(directory);
    const other = certificate(directory, "other");
    const wrongSan = certificate(directory, "wrong-san", "DNS:localhost");
    const expired = resolve(directory, "expired.pem");
    const csr = resolve(directory, "expired.csr");
    const index = resolve(directory, "index.txt");
    const serial = resolve(directory, "serial");
    const caConfig = resolve(directory, "ca.cnf");
    writeFileSync(index, "");
    writeFileSync(serial, "01\n");
    writeFileSync(caConfig, `[ca]\ndefault_ca=local\n[local]\ndatabase=${index}\nserial=${serial}\nnew_certs_dir=${directory}\ndefault_md=sha256\npolicy=policy\nx509_extensions=ext\n[policy]\ncommonName=supplied\n[ext]\nsubjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1\n`);
    assert.equal(spawnSync("openssl", ["req", "-new", "-key", files.key, "-out", csr,
      "-subj", "/CN=localhost"], { stdio: "ignore" }).status, 0);
    assert.equal(spawnSync("openssl", ["ca", "-selfsign", "-batch", "-config", caConfig,
      "-keyfile", files.key, "-cert", files.certificate, "-in", csr, "-out", expired,
      "-startdate", "20000101000000Z", "-enddate", "20000102000000Z"], { stdio: "ignore" }).status, 0);
    const invalid = resolve(directory, "invalid.pem");
    writeFileSync(invalid, "invalid certificate");
    const before = snapshot(root);
    for (const [candidate, message] of [
      [{ certificate: resolve(directory, "missing.pem"), key: files.key }, /readable regular PEM/u],
      [{ certificate: invalid, key: files.key }, /readable regular PEM/u],
      [{ certificate: expired, key: files.key }, /expired or not yet valid/u],
      [{ certificate: files.certificate, key: other.key }, /does not match/u],
      [wrongSan, /SAN/u],
    ] as const) {
      assert.throws(() => configureLocalHttps(root, candidate), message);
      assert.deepEqual(snapshot(root), before);
      assert.equal(readHttpsFiles(root), undefined);
    }
    const x509 = new X509Certificate(readFileSync(files.certificate));
    assert.throws(() => validateHttpsCertificate(files, Date.parse(x509.validFrom) - 1), /not yet valid/u);
    assert.throws(() => validateHttpsCertificate(files, Date.parse(x509.validTo)), /expired/u);
    chmodSync(files.key, 0o644);
    assert.throws(() => configureLocalHttps(root, files), /permissions/u);
    chmodSync(files.key, 0o600);
    const link = resolve(directory, "key-link.pem");
    symlinkSync(files.key, link);
    assert.throws(() => configureLocalHttps(root, { ...files, key: link }), /regular PEM/u);
    assert.deepEqual(snapshot(root), before);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("restores all previous bytes and modes if a later update fails", () => {
  const { root, directory } = workspace();
  try {
    const files = sharedCertificate(directory);
    const before = snapshot(root);
    for (const [failureAt, failure] of [[2, new Error("synthetic secret")], [3, { name: "Error", message: "synthetic secret" }]] as const) {
      let calls = 0;
      assert.throws(() => configureLocalHttps(root, files, (source, target) => {
        if (++calls === failureAt) throw failure;
        renameSync(source, target);
      }), { name: "Error", message: "HTTPS configuration update failed; original configuration restored." });
      assert.deepEqual(snapshot(root), before);
      assert.equal(readHttpsFiles(root), undefined);
      assert.equal(readdirSync(root).some((name) => name.endsWith(".tmp")), false);
    }
    configureLocalHttps(root, files);
    const previousSettings = readFileSync(resolve(root, ".env.https.local"), "utf8");
    const other = certificate(directory, "replacement");
    let calls = 0;
    assert.throws(() => configureLocalHttps(root, other, (source, target) => {
      if (++calls === 3) throw new Error("Simulated write failure");
      renameSync(source, target);
    }), /restored/u);
    assert.equal(readFileSync(resolve(root, ".env.https.local"), "utf8"), previousSettings);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("rejects repository and existing origin/credential inconsistencies without updates", () => {
  const { root, directory } = workspace();
  try {
    const files = sharedCertificate(directory);
    const web = resolve(root, "../awop-web/.env.local");
    writeFileSync(web, "APP_BASE_URL=http://localhost:3000\n");
    const before = snapshot(root);
    assert.throws(() => configureLocalHttps(root, files), /must match/u);
    assert.deepEqual(snapshot(root), before);
    writeFileSync(web, "APP_BASE_URL=http://127.0.0.1:3000\n");
    const credential = resolve(root, "../awop-control-plane/opt/database-url");
    writeFileSync(credential, "unsynchronized synthetic value\n");
    assert.throws(() => configureLocalHttps(root, files), /not synchronized/u);
    assert.equal(readFileSync(credential, "utf8"), "unsynchronized synthetic value\n");
    writeFileSync(resolve(root, "../awop-web/package.json"), '{"name":"wrong-repository"}');
    assert.throws(() => configureLocalHttps(root, files), /expected/u);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

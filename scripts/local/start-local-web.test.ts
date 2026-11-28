import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { localWebCommand, startLocalWeb, startLocalWebResult } from "./start-local-web.js";

// The emitted TypeScript test file also serves as a disposable child process fixture.
function recordNextInvocation(): void {
  console.log(JSON.stringify({
    args: process.argv.slice(2),
    cwd: process.cwd(),
    port: process.env.PORT ?? null,
    origin: process.env.APP_BASE_URL ?? null,
  }));
  process.exit(7);
}
if (process.argv[2] === "child-exit") process.exit(7);
if (process.argv[2] === "child-wait") await new Promise(() => { setInterval(() => {}, 1000); });

function workspace() {
  const directory = mkdtempSync(resolve(tmpdir(), "awop-web-start-test-"));
  const root = resolve(directory, "spec");
  for (const [folder, name] of [["spec", "ai-worker-operations-platform"], ["awop-control-plane", "@awop/control-plane"],
    ["awop-web", "@awop/web"]]) {
    mkdirSync(resolve(directory, folder));
    writeFileSync(resolve(directory, folder, "package.json"), JSON.stringify({ name }));
  }
  for (const folder of ["awop-control-plane", "awop-web"]) {
    writeFileSync(resolve(directory, folder, ".env.local"), "APP_BASE_URL=http://127.0.0.1:3000\n");
  }
  const nextCommand = resolve(directory, "awop-web/node_modules/next/dist/bin/next");
  mkdirSync(resolve(nextCommand, ".."), { recursive: true });
  writeFileSync(nextCommand, "fixture");
  return { root, directory, nextCommand };
}

test("Web CLI preserves safe refusals and suppresses unknown error details", () => {
  const { root, directory } = workspace();
  try {
    for (const folder of ["awop-control-plane", "awop-web"]) {
      writeFileSync(resolve(directory, folder, ".env.local"), "APP_BASE_URL=https://127.0.0.1:3000\n");
    }
    const command = resolve("scripts/awop-ops");
    const refused = spawnSync(command, ["local-web"], { cwd: root, encoding: "utf8" });
    assert.equal(refused.status, 1);
    assert.equal(refused.signal, null);
    assert.equal(refused.stdout, "");
    assert.equal(refused.stderr, "HTTPS is not prepared; run make local-https with a valid certificate and private key.\n");

    writeFileSync(resolve(root, "package.json"), "synthetic-private-invalid-json");
    const unknown = spawnSync(command, ["local-web"], { cwd: root, encoding: "utf8" });
    assert.equal(unknown.status, 1);
    assert.equal(unknown.signal, null);
    assert.equal(unknown.stdout, "");
    assert.equal(unknown.stderr, "Web startup failed. Validate local configuration and installed Next.js with make local-config.\n");
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("HTTP startup uses installed Next.js, pins the port and preserves child exit code", async () => {
  const { root, directory, nextCommand } = workspace();
  try {
    const command = localWebCommand(root);
    assert.deepEqual(command, { cwd: resolve(directory, "awop-web"), args: [nextCommand,
      "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000"] });
    writeFileSync(nextCommand, `(${recordNextInvocation.toString()})();\n`);
    const native = spawnSync(resolve("scripts/awop-ops"), ["local-web"], {
      cwd: root,
      env: { ...process.env, PORT: "9999", APP_BASE_URL: "unused" },
      encoding: "utf8",
    });
    assert.equal(native.status, 7, native.stderr);
    assert.deepEqual(JSON.parse(native.stdout), {
      args: command.args.slice(1), cwd: realpathSync(command.cwd), port: null, origin: null,
    });
    const beforeInterrupt = process.listenerCount("SIGINT");
    const beforeTerminate = process.listenerCount("SIGTERM");
    const result = await startLocalWeb(root, (executable, args, options) => {
      assert.equal(executable, process.execPath);
      assert.deepEqual(args, command.args);
      assert.equal(options.shell, false);
      assert.equal(options.cwd, command.cwd);
      assert.equal(options.env?.APP_BASE_URL, undefined);
      assert.equal(options.env?.PORT, undefined);
      return spawn(process.execPath, [fileURLToPath(import.meta.url), "child-exit"], { stdio: "ignore" });
    });
    assert.deepEqual(result, { code: 7, signal: null });
    assert.equal(process.listenerCount("SIGINT"), beforeInterrupt);
    assert.equal(process.listenerCount("SIGTERM"), beforeTerminate);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("forwards termination and preserves the child signal", async () => {
  const { root, directory } = workspace();
  try {
    const before = process.listenerCount("SIGTERM");
    const result = await startLocalWeb(root, () => {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "child-wait"], { stdio: "ignore" });
      child.once("spawn", () => { process.emit("SIGTERM"); });
      return child;
    });
    assert.deepEqual(result, { code: null, signal: "SIGTERM" });
    assert.equal(process.listenerCount("SIGTERM"), before);
    await assert.rejects(startLocalWeb(root, () => spawn(resolve(directory, "missing-command"))), /Could not start/u);
    assert.equal(process.listenerCount("SIGTERM"), before);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("refuses incomplete HTTPS and never falls back to HTTP", () => {
  const { root, directory } = workspace();
  try {
    for (const folder of ["awop-control-plane", "awop-web"]) {
      writeFileSync(resolve(directory, folder, ".env.local"), "APP_BASE_URL=https://127.0.0.1:3000\n");
    }
    assert.throws(() => localWebCommand(root), /HTTPS is not prepared/u);
    writeFileSync(resolve(root, ".env.https.local"), "AWOP_HTTPS_CERTIFICATE=relative.pem\nAWOP_HTTPS_KEY=relative-key.pem\n");
    assert.throws(() => localWebCommand(root), /absolute certificate and key paths/u);
    for (const folder of ["awop-control-plane", "awop-web"]) {
      writeFileSync(resolve(directory, folder, ".env.local"), "APP_BASE_URL=http://127.0.0.1:3000\n");
    }
    writeFileSync(resolve(root, ".env.https.local"), `AWOP_HTTPS_CERTIFICATE=${resolve(directory, "missing.pem")}\nAWOP_HTTPS_KEY=${resolve(directory, "missing-key.pem")}\n`);
    assert.throws(() => localWebCommand(root), /matching HTTPS APP_BASE_URL/u);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});


test("startup outcomes keep child errors generic and never classify thrown values", async () => {
  const { root, directory } = workspace();
  try {
    const child = new EventEmitter() as ChildProcess;
    const result = startLocalWebResult(root, () => child);
    child.emit("error", new Error("synthetic secret"));
    assert.deepEqual(await result, { message: "Could not start the installed Next.js development command." });
    for (const failure of [new Error("synthetic secret"), { name: "Error", message: "synthetic secret" }]) {
      assert.throws(() => startLocalWebResult(root, () => { throw failure; }), (error: unknown) => error === failure);
    }
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const repositoryRoot = resolve(process.cwd());
const runbook = readFileSync(
  resolve(repositoryRoot, "docs/dev/runner-distribution-evidence.md"),
  "utf8",
);

test("macOS evidence runbook fixes the approved distribution and host gate", () => {
  for (const phrase of [
    "Apple Silicon",
    "macOS 26.x",
    "Node.js 24",
    "同一Origin",
    "SHA-256",
    "Developer ID Application",
    "Apple notarization",
    "User scope",
    "RELEASE_BLOCKER",
    "DISABLED",
  ]) {
    assert.ok(runbook.includes(phrase), `runbook must include: ${phrase}`);
  }
  assert.match(runbook, /Hostが利用できない場合も実測値を推測せず/u);
  assert.match(runbook, /外部Serviceへの接続を新たに行わない/u);
});

test("runbook covers lifecycle, reconnect timing, and B-08 measurements", () => {
  for (const phrase of [
    "PAUSED",
    "AVAILABLE",
    "migration失敗",
    "旧Versionと旧state",
    "uninstall",
    "Crash",
    "Network Fixtureを切断",
    "Heartbeat",
    "30秒",
    "60秒",
    "新しいExecution",
    "B-08の実測と判定",
    "NOT_MEASURED",
  ]) {
    assert.ok(runbook.includes(phrase), `runbook must include: ${phrase}`);
  }
  assert.match(runbook, /D-01〜D-07/u);
  assert.match(runbook, /R-01〜R-06/u);
  assert.match(runbook, /C-01〜C-04/u);
});

test("attempt 3 records synthetic-only measurements without promoting them to macOS evidence", () => {
  assert.match(runbook, /Evidence ID: AWOP-05-10-C1-A03/u);
  assert.match(runbook, /Environment: Apple Silicon \/ macOS 26\.6\.2/u);
  assert.match(runbook, /Runner release: NOT_MEASURED/u);
  assert.match(runbook, /Bundled Node\.js 24: NOT_MEASURED/u);
  assert.match(runbook, /Release status: RELEASE_BLOCKER/u);
  assert.match(runbook, /Runner status: DISABLED/u);
  assert.match(runbook, /実macOS Evidence.*NOT_MEASURED/u);
  assert.match(runbook, /実機のB-08判定は`NOT_MEASURED`/u);
  assert.match(runbook, /C1の配布runtime Gate／BlockerはHostの開発用Node\.jsバージョンではなく/u);
  assert.match(runbook, /Version付きZIP／Release Recordに同梱された固定Node\.js 24 runtimeの検証結果/u);
  assert.match(runbook, /D-01.*PASS.*NOT_MEASURED/u);
  assert.match(runbook, /R-02.*NOT_MEASURED.*NOT_MEASURED/u);
  assert.match(runbook, /C-01.*PASS.*NOT_MEASURED/u);
});

test("credential boundaries are individually named and inherited by child processes", () => {
  for (const phrase of [
    "macOS Keychain",
    "Git credential helper",
    "Git credential store",
    "SSH agent",
    "child process",
    "CREDENTIAL_ACCESS_DENIED",
    "CREDENTIAL_HELPER_DENIED",
    "CREDENTIAL_STORE_DENIED",
    "SSH_AGENT_DENIED",
    "実Credentialを作成して「拒否」を証明してはならない",
    "Credential値、Token、Pairing Code",
  ]) {
    assert.ok(runbook.includes(phrase), `runbook must include: ${phrase}`);
  }
});

test("runbook has no credential material or local absolute paths", () => {
  assert.doesNotMatch(
    runbook,
    /(?:password|secret|token|private[_ -]?key)\s*[:=]\s*\S+/iu,
  );
  assert.doesNotMatch(runbook, /(?:\/Users\/|\/home\/|[A-Za-z]:\\)/u);
  assert.match(runbook, /秘密値、Credential値、Token、Private Key、Raw Log/u);
  assert.match(runbook, /ローカル絶対Path/u);
});

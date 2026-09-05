import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const repositoryRoot = resolve(process.cwd());
const caddyfile = readFileSync(
  resolve(repositoryRoot, "deployment/staging/Caddyfile"),
  "utf8",
);
const runbook = readFileSync(
  resolve(repositoryRoot, "docs/dev/staging-https.md"),
  "utf8",
);

test("staging Caddy template has an explicit HTTP to HTTPS redirect", () => {
  assert.match(caddyfile, /auto_https disable_redirects/u);
  assert.match(caddyfile, /http:\/\/\{\$STAGING_DOMAIN\}\s*\{[\s\S]*?redir https:\/\/\{\$STAGING_DOMAIN\}\{uri\} 308/u);
  assert.doesNotMatch(caddyfile, /reverse_proxy[^\n]*:80\b/u);
});

test("staging Caddy template terminates TLS and proxies only to the local Web process", () => {
  assert.match(caddyfile, /https:\/\/\{\$STAGING_DOMAIN\}/u);
  assert.match(caddyfile, /tls internal/u);
  assert.match(caddyfile, /reverse_proxy 127\.0\.0\.1:3000/u);
  assert.doesNotMatch(caddyfile, /(?:5432|6379|9000|artifact|postgres)/iu);
});

test("template cannot accidentally target the production domain or carry credentials", () => {
  assert.match(caddyfile, /\{\$STAGING_DOMAIN\}/gu);
  assert.doesNotMatch(caddyfile, /awop\.app/iu);
  assert.doesNotMatch(caddyfile, /(?:password|secret|token|private[_ -]?key|BEGIN [A-Z ]+ KEY)/iu);
});

test("runbook records validation, TLS renewal, and external approval gates", () => {
  for (const phrase of [
    "caddy validate",
    "caddy reload",
    "tls internal",
    "Automatic HTTPS",
    "個別明示承認",
    "送信Data",
    "Rollback",
  ]) {
    assert.ok(runbook.includes(phrase), `runbook must include: ${phrase}`);
  }
  assert.match(runbook, /外部ACMEへ接続しない/u);
  assert.match(runbook, /Credentialを設定ファイルへ保存しない/u);
});

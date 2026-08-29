import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

import { resolveRepositoryRoot } from "../../scripts/agents/coordination.js";
import { loadTicket } from "../../scripts/agents/ticket.js";

const repositoryRoot = resolveRepositoryRoot();
const coordinationScript = fileURLToPath(
  new URL("../../scripts/agents/coordination.js", import.meta.url),
);

function ticketMarkdown(id: string, status: "IN_PROGRESS" | "READY"): string {
  return `# ${id}: Runtime recovery acceptance fixture

- 状態：${status}
- 優先度：P0
- 見積もり：1人日
- 対応要件：該当なし
- 対応AC：該当なし
- 依存：なし

## 目的

Runtimeを削除しても正式Ticketを正本として受け入れできることを確認する。

## Write Scope

- \`tests/recovery-fixture\`

## 対象

- [ ] Runtimeなしの受け入れを確認する

## 対象外

- Worker実装

## 受け入れ条件

- [ ] IN_PROGRESS TicketはCoordinator再検証後にDONEへできる

## 検証

- [ ] Unit Test
`;
}

function runAccept(runtimeRoot: string, ticketId: string) {
  return spawnSync(process.execPath, [coordinationScript, "_accept", ticketId], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
      AWOP_AGENT_ID: "coordinator",
      AWOP_RUNTIME_ROOT: runtimeRoot,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

test("accept recovers an IN_PROGRESS formal Ticket after Runtime reset", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-accept-runtime-"));
  const fixtureDir = mkdtempSync(join(repositoryRoot, "implementation-tasks", ".accept-recovery-"));
  const ticketPath = join(fixtureDir, "AWOP-99-98-runtime-recovery.md");
  const relativeTicketPath = relative(repositoryRoot, ticketPath).replaceAll("\\", "/");
  writeFileSync(ticketPath, ticketMarkdown("AWOP-99-98", "IN_PROGRESS"), "utf8");

  try {
    const result = runAccept(runtimeRoot, "AWOP-99-98");
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /recovered without Runtime attempt/);
    assert.equal(loadTicket(relativeTicketPath, repositoryRoot).status, "DONE");
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
    rmSync(fixtureDir, { recursive: true, force: true });
  }
});

test("accept without Runtime attempt still rejects a Ticket that is not IN_PROGRESS", () => {
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-accept-runtime-"));
  const fixtureDir = mkdtempSync(join(repositoryRoot, "implementation-tasks", ".accept-recovery-"));
  const ticketPath = join(fixtureDir, "AWOP-99-97-invalid-recovery.md");
  writeFileSync(ticketPath, ticketMarkdown("AWOP-99-97", "READY"), "utf8");

  try {
    const result = runAccept(runtimeRoot, "AWOP-99-97");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /can be accepted only from IN_PROGRESS/);
  } finally {
    rmSync(runtimeRoot, { recursive: true, force: true });
    rmSync(fixtureDir, { recursive: true, force: true });
  }
});

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import type { AttemptRecord } from "../../scripts/agents/coordination-lib.js";
import { buildCodexExecInvocation } from "../../scripts/agents/worker-host.js";

test("a runtime Worker receives central instruction paths without widening its writable repository", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-worker-context-"));
  try {
    const spec = join(root, "spec checkout");
    const worktree = join(root, "runtime worktree");
    const runtime = join(spec, "implementation-tasks", "runtime");
    const artifacts = join(runtime, "worker-host", "attempt-01");
    const ticketPath = "implementation-tasks/AWOP-99-01.md";
    mkdirSync(join(spec, "implementation-tasks"), { recursive: true });
    mkdirSync(worktree, { recursive: true });
    writeFileSync(join(spec, ticketPath), [
      "# AWOP-99-01: Update Browser behavior",
      "- 状態：IN_PROGRESS",
      "- 依存：なし",
      "## 目的",
      "Implement the assigned Browser behavior.",
      "## Write Scope",
      "- src/app/page.tsx",
      "## 受け入れ条件",
      "- [ ] The assigned behavior works.",
      "## 検証",
      "- [ ] Run the affected test.",
    ].join("\n"));
    const attempt: AttemptRecord = {
      ticket_id: "AWOP-99-01",
      ticket_path: ticketPath,
      phase: "RUNNING",
      assigned_worker: "worker-1",
      attempt: 1,
      outcome: null,
      last_report: null,
      feedback: null,
      environment_profile: "none",
      repository_key: "web",
      target_write_scope: ["src/app/page.tsx"],
      created_at: "2026-09-12T00:00:00Z",
      updated_at: "2026-09-12T00:00:00Z",
    };
    const invocation = buildCodexExecInvocation(
      attempt, "worker-1", spec, runtime, {},
      join(artifacts, "schema.json"), join(artifacts, "result.json"), worktree,
    );
    assert.equal(invocation.args[invocation.args.indexOf("--cd") + 1], worktree);
    assert.equal(invocation.args[invocation.args.indexOf("--sandbox") + 1], "workspace-write");
    const writableExtras = invocation.args.flatMap((arg, i) =>
      arg === "--add-dir" ? [invocation.args[i + 1]] : []);
    assert.deepEqual(writableExtras, [artifacts]);
    for (const path of [
      ".agents/coordination/worker.md",
      ".agents/coordination/workflows.md",
    ]) {
      assert.ok(invocation.prompt.includes(join(spec, path)));
      assert.ok(!invocation.prompt.includes(join(worktree, path)));
      assert.ok(existsSync(resolve(path)), `Central instruction must exist: ${path}`);
    }
    assert.ok(invocation.prompt.includes(join(spec, ticketPath)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

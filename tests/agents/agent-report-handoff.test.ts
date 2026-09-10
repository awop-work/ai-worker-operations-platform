import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import type { AttemptRecord } from "../../scripts/agents/coordination-lib.js";
import { finalizeAttemptReport } from "../../scripts/agents/worker-host.js";

const repositoryRoot = resolve(process.cwd());

function attempt(): AttemptRecord {
  return {
    ticket_id: "AWOP-TEST-REPORT",
    ticket_path: "implementation-tasks/test.md",
    phase: "RUNNING",
    assigned_worker: "worker-1",
    attempt: 1,
    outcome: null,
    last_report: null,
    feedback: null,
    environment_profile: "none",
    repository_key: "runner",
    target_write_scope: ["src/example.ts"],
    created_at: "2026-08-31T00:00:00.000Z",
    updated_at: "2026-08-31T00:00:00.000Z",
  } as AttemptRecord;
}

test("worker finalization writes a report artifact without submitting _report", () => {
  const directory = mkdtempSync(join(tmpdir(), "awop-agent-report-"));
  try {
    const outputPath = join(directory, "codex-result.json");
    const reportPath = join(directory, "coordination-report.json");
    writeFileSync(
      outputPath,
      `${JSON.stringify({
        result: "completed",
        summary: "done",
        changed_paths: [],
        validation: [{ command: "targeted test", result: "passed" }],
        findings: [],
        followup_requests: [],
        summary_ref: "",
      })}\n`,
      "utf8",
    );

    const report = finalizeAttemptReport(
      attempt(),
      "worker-1",
      0,
      outputPath,
      reportPath,
    );

    assert.equal(report.result, "completed");
    assert.deepEqual(JSON.parse(readFileSync(reportPath, "utf8")), report);

    const workerHostSource = readFileSync(
      join(repositoryRoot, "scripts/agents/worker-host.ts"),
      "utf8",
    );
    assert.doesNotMatch(
      workerHostSource,
      /coordinationScript,\s*"_report"/u,
    );
    assert.doesNotMatch(workerHostSource, /failed to submit report/u);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("coordinator owns collection of the ready report", () => {
  const coordinationSource = readFileSync(
    join(repositoryRoot, "scripts/agents/coordination.ts"),
    "utf8",
  );
  assert.match(coordinationSource, /case "_collect"/u);
  assert.match(coordinationSource, /report collected -> REVIEW/u);
  assert.doesNotMatch(coordinationSource, /case "_report"/u);
});

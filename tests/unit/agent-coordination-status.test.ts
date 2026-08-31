import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { shouldLoadTicketForStatus } from "@/scripts/agents/coordination.js";

test("status skips any missing Ticket path regardless of attempt phase", () => {
  const repositoryRoot = mkdtempSync(join(tmpdir(), "awop-agent-status-"));
  try {
    const missingPath = "implementation-tasks/tickets/removed-ticket.md";
    for (const phase of ["ASSIGNED", "RUNNING", "REVIEW", "CLOSED"] as const) {
      assert.equal(
        shouldLoadTicketForStatus(
          { ticket_path: missingPath },
          repositoryRoot,
        ),
        false,
        `expected missing ${phase} Ticket path to be skipped by status`,
      );
    }

    const existingPath = "implementation-tasks/tickets/existing-ticket.md";
    const absoluteExistingPath = join(repositoryRoot, existingPath);
    mkdirSync(join(repositoryRoot, "implementation-tasks", "tickets"), {
      recursive: true,
    });
    writeFileSync(absoluteExistingPath, "# ticket\n", "utf8");
    assert.equal(
      shouldLoadTicketForStatus(
        { ticket_path: existingPath },
        repositoryRoot,
      ),
      true,
    );
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});

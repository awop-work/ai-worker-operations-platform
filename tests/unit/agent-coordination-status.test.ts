import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { shouldLoadTicketForStatus } from "@/scripts/agents/coordination.js";

test("status skips a missing Ticket only for CLOSED history", () => {
  const repositoryRoot = mkdtempSync(join(tmpdir(), "awop-agent-status-"));
  try {
    const missingPath = "implementation-tasks/tickets/removed-ticket.md";
    assert.equal(
      shouldLoadTicketForStatus(
        { phase: "CLOSED", ticket_path: missingPath },
        repositoryRoot,
      ),
      false,
    );
    assert.equal(
      shouldLoadTicketForStatus(
        { phase: "RUNNING", ticket_path: missingPath },
        repositoryRoot,
      ),
      true,
    );

    const existingPath = "implementation-tasks/tickets/existing-ticket.md";
    const absoluteExistingPath = join(repositoryRoot, existingPath);
    const parent = join(repositoryRoot, "implementation-tasks", "tickets");
    const { mkdirSync } = await import("node:fs");
    mkdirSync(parent, { recursive: true });
    writeFileSync(absoluteExistingPath, "# ticket\n", "utf8");
    assert.equal(
      shouldLoadTicketForStatus(
        { phase: "CLOSED", ticket_path: existingPath },
        repositoryRoot,
      ),
      true,
    );
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});

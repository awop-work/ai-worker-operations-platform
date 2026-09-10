import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { shouldLoadTicketForStatus } from "../../scripts/agents/coordination.js";

test("status skips a missing Ticket path instead of loading it", () => {
  const repositoryRoot = mkdtempSync(join(tmpdir(), "awop-agent-status-"));
  try {
    const missingPath = "implementation-tasks/tickets/removed-ticket.md";
    assert.equal(
      shouldLoadTicketForStatus({ ticket_path: missingPath }, repositoryRoot),
      false,
    );

    const existingPath = "implementation-tasks/tickets/existing-ticket.md";
    const absoluteExistingPath = join(repositoryRoot, existingPath);
    mkdirSync(join(repositoryRoot, "implementation-tasks", "tickets"), {
      recursive: true,
    });
    writeFileSync(absoluteExistingPath, "# ticket\n", "utf8");

    assert.equal(
      shouldLoadTicketForStatus({ ticket_path: existingPath }, repositoryRoot),
      true,
    );
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});

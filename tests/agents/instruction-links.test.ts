import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { findBrokenInstructionLinks } from "../../scripts/agents/check-instruction-links.js";

test("instruction references resolve from the document, including shared central workflows", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-instruction-links-"));
  try {
    const coordination = join(root, ".agents", "coordination");
    const skill = join(root, ".agents", "skills", "review");
    mkdirSync(coordination, { recursive: true });
    mkdirSync(skill, { recursive: true });
    writeFileSync(join(skill, "SKILL.md"), "# Review\n");
    const router = join(coordination, "workflows.md");
    writeFileSync(router, [
      "[Review](../skills/review/SKILL.md#review)",
      "[Remote](https://example.invalid/reference)",
      "[Section](#local-section)",
      "```md",
      "[Example](not-an-active-reference.md)",
      "```",
    ].join("\n"));
    assert.deepEqual(findBrokenInstructionLinks([router]), []);
    rmSync(join(skill, "SKILL.md"));
    assert.deepEqual(findBrokenInstructionLinks([router]), [
      `${router}: ../skills/review/SKILL.md#review`,
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

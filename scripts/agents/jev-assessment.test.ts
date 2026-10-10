import assert from "node:assert/strict";
import { test } from "node:test";
import {
  JEV_EVIDENCE_KINDS,
  questionForAssessment,
  validateJevEvidenceState,
} from "./jev-assessment.js";

const sample = {
  ticket_id: "PR-53",
  subject_ref: "awop-runner#53 comment-123",
  snapshot: "base=abc head=def",
  summary: "A requirement appears to conflict with the implementation.",
  candidate_decision: "REQUIRED_FIX",
  evidence: [
    { source: "requirements/example.md#3", finding: "The specification requires this behavior." },
    { source: "PR#53 src/runner.ts", finding: "The implementation omits this behavior." },
  ],
};

test("all Jev evidence kinds define narrow choice questions", () => {
  for (const kind of JEV_EVIDENCE_KINDS) {
    const question = questionForAssessment(kind);
    assert.equal(question.type, "choice");
    assert.ok(Object.keys(question.criteria).length >= 3);
  }
});

test("Jev evidence validates provenance and rejects unbounded input", () => {
  assert.equal(validateJevEvidenceState(sample).ticket_id, "PR-53");
  assert.throws(() => validateJevEvidenceState({ ...sample, evidence: [] }));
  assert.throws(() => validateJevEvidenceState({ ...sample, ticket_id: "../unsafe" }));
  assert.throws(() => validateJevEvidenceState({ ...sample, summary: "x".repeat(2001) }));
  assert.throws(() => validateJevEvidenceState({ ...sample, raw_log: "unexpected" }));
});

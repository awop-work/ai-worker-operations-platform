import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { postJevChoice, classifyJevNetworkError } from "./jev-http-client.js";
import { summarizeJevRuntime } from "./jev-audit.js";
import { selectWorkerExecution } from "./reasoning-routing.js";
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

const httpInput = Object.freeze({
  url: "https://example.invalid/v1/systemone",
  apiKey: "test-only-not-a-real-key",
  model: "mock-jev",
  state: { description: "test" },
  questionName: "assessment",
  question: { type: "choice", criteria: { A: "A", B: "B" } },
  timeoutMs: 1000,
  retries: 1,
  agent: "awop-test",
});

test("transient DNS failure is retried once with safe cause classification", async () => {
  let attempts = 0;
  const response = await postJevChoice(httpInput, async () => {
    attempts += 1;
    if (attempts === 1) {
      throw Object.assign(new Error("sensitive hostname"), {
        cause: Object.assign(new Error("secret details"), { code: "EAI_AGAIN" }),
      });
    }
    return new Response('{"model":"mock-jev"}', { status: 200 });
  });
  assert.equal(attempts, 2);
  assert.equal(response.status, "ok");
  assert.equal(response.attempts, 2);
  assert.ok(!JSON.stringify(response).includes("sensitive hostname"));
  assert.equal(classifyJevNetworkError({ cause: { code: "EAI_AGAIN" } }), "dns-temporary");
});

test("permanent DNS and TLS failures never retry", async () => {
  for (const code of ["ENOTFOUND", "CERT_HAS_EXPIRED"]) {
    let attempts = 0;
    const response = await postJevChoice(httpInput, async () => {
      attempts += 1;
      throw { code, message: "private connection URL" };
    });
    assert.equal(attempts, 1);
    assert.equal(response.status, "error");
    if (response.status === "error") {
      assert.equal(response.network_code, code === "ENOTFOUND" ? "dns-not-found" : "tls-error");
    }
    assert.ok(!JSON.stringify(response).includes("private connection URL"));
  }
});

test("HTTP auth errors do not retry; temporary HTTP failures do", async () => {
  let attempts = 0;
  const unauthorized = await postJevChoice(httpInput, async () => {
    attempts += 1;
    return new Response("private raw error", { status: 401 });
  });
  assert.equal(attempts, 1);
  assert.equal(unauthorized.status, "error");
  if (unauthorized.status === "error") assert.equal(unauthorized.http_status, 401);

  attempts = 0;
  const temporary = await postJevChoice(httpInput, async () => {
    attempts += 1;
    return new Response(attempts === 1 ? "temporarily unavailable" : '{"ok":true}', {
      status: attempts === 1 ? 503 : 200,
    });
  });
  assert.equal(attempts, 2);
  assert.equal(temporary.status, "ok");
  assert.equal(temporary.attempts, 2);
});

test("timeout and invalid JSON do not retry", async () => {
  let attempts = 0;
  const timedOut = await postJevChoice({ ...httpInput, timeoutMs: 10 }, (_, init) => {
    attempts += 1;
    return new Promise<Response>((_, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
    });
  });
  assert.equal(attempts, 1);
  assert.equal(timedOut.status, "error");
  if (timedOut.status === "error") assert.equal(timedOut.reason, "timeout");

  attempts = 0;
  const invalid = await postJevChoice(httpInput, async () => {
    attempts += 1;
    return new Response("not JSON", { status: 200 });
  });
  assert.equal(attempts, 1);
  assert.equal(invalid.status, "error");
  if (invalid.status === "error") assert.equal(invalid.reason, "invalid-response");
});

test("audit separates pending reviews, closed missing outcomes, and model mapping", () => {
  const dir = mkdtempSync(join(tmpdir(), "awop-jev-audit-test-"));
  const put = (path: string, value: unknown): void => {
    mkdirSync(join(dir, ...path.split("/").slice(0, -1)), { recursive: true });
    writeFileSync(join(dir, path), JSON.stringify(value));
  };
  try {
    put("state.json", { attempts: {
      "AWOP-12-01": { attempt: 1, phase: "REVIEW" },
      "AWOP-12-02": { attempt: 2, phase: "CLOSED" },
    } });
    put("jev-shadow/AWOP-12-01/attempt-01.json", {
      ticket_id: "AWOP-12-01", attempt: 1, jev: { status: "ok", attempts: 2 },
      execution: { codex_started: true, actual_model: "gpt-6.1-sol", actual_reasoning_effort: "medium",
        route: { logical_reasoning_effort: "max", route_source: "heuristic" } },
    });
    put("jev-shadow/AWOP-12-02/attempt-02.json", {
      ticket_id: "AWOP-12-02", attempt: 2, jev: {
        status: "error", reason: "connection-error", network_code: "dns-temporary", attempts: 2 },
      execution: { codex_started: false },
    });
    put("jev-assess/invocations/test.json", { status: "helper-unavailable" });
    const audit = summarizeJevRuntime(dir);
    assert.equal(audit.shadow.total, 2);
    assert.equal(audit.shadow.decisions["pending-review"], 1);
    assert.equal(audit.shadow.decisions["closed-without-decision-record"], 1);
    assert.equal(audit.shadow.actual_routes["logical-max-to-sol-medium"], 1);
    assert.equal(audit.shadow.network["dns-temporary"], 1);
    assert.equal(audit.invocations.statuses["helper-unavailable"], 1);
    assert.deepEqual(selectWorkerExecution("max"), { model: "gpt-6.1-sol", reasoningEffort: "medium" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

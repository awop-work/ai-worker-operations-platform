#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import {
  chmodSync,
  existsSync,
  readFileSync,
  mkdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  isJevAssessmentKind,
  isJevEvidenceKind,
  validateJevEvidenceState,
  questionForAssessment,
  type JevAssessmentFailure,
  type JevAssessmentHelperEndpoint,
  type JevAssessmentRequest,
  type JevAssessmentResponse,
  type JevAssessmentResult,
  type JevAssessmentSuccess,
} from "./jev-assessment.js";

const DEFAULT_BASE_URL = "https://api.typesafe.ai";
const DEFAULT_MODEL = "jev-latest";
const DEFAULT_TIMEOUT_MS = 2_000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 10_000;
const MAX_REQUEST_BYTES = 256 * 1024;
const HOST = "127.0.0.1" as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isProbability(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function resolveRepositoryRoot(
  startDir = dirname(fileURLToPath(import.meta.url)),
): string {
  let candidate = resolve(startDir);
  while (true) {
    try {
      const parent = dirname(candidate);
      if (candidate.endsWith("/dist/repository-agents/scripts/agents")) {
        return resolve(candidate, "../../../..");
      }
      if (parent === candidate) return process.cwd();
      candidate = parent;
    } catch {
      return process.cwd();
    }
  }
}

const root = resolveRepositoryRoot();

function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

const runtimeRoot = resolveRuntimeRoot();
const helperRoot = join(runtimeRoot, "jev-assess");
const endpointPath = join(helperRoot, "helper.json");
const token = randomUUID();

function timeoutMs(): number {
  const configured = Number(process.env.AWOP_JEV_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.min(Math.max(Math.trunc(configured), MIN_TIMEOUT_MS), MAX_TIMEOUT_MS);
}

function requestedModel(): string {
  return String(process.env.TYPESAFE_DEFAULT_MODEL ?? "").trim() || DEFAULT_MODEL;
}

function baseUrl(): string {
  const configured = String(process.env.TYPESAFE_BASE_URL ?? "").trim();
  return (configured || DEFAULT_BASE_URL).replace(/\/+$/u, "");
}

function atomicWriteJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
}

function safeSegment(value: string): string {
  const normalized = value.replace(/[^A-Za-z0-9._-]+/gu, "_");
  return normalized || "unknown";
}

function artifactPath(request: JevAssessmentRequest): string {
  const timestamp = new Date().toISOString().replace(/[:.]/gu, "-");
  return join(
    helperRoot,
    safeSegment(request.ticket_id),
    `${timestamp}-${safeSegment(request.assessment)}-${safeSegment(request.request_id)}.json`,
  );
}

function artifactReference(path: string): string {
  return relative(runtimeRoot, path).replaceAll("\\", "/");
}

function validateRequest(value: unknown): JevAssessmentRequest {
  if (!isRecord(value) || value.version !== 1) {
    throw new Error("request.version must be 1");
  }
  if (typeof value.request_id !== "string" || !value.request_id.trim()) {
    throw new Error("request.request_id is required");
  }
  if (typeof value.ticket_id !== "string" || !value.ticket_id.trim()) {
    throw new Error("request.ticket_id is required");
  }
  if (!isJevAssessmentKind(value.assessment)) {
    throw new Error("request.assessment is unsupported");
  }
  if (!isRecord(value.state) || value.state.ticket_id !== value.ticket_id) {
    throw new Error("request.state is invalid");
  }
  if (isJevEvidenceKind(value.assessment)) {
    validateJevEvidenceState(value.state);
  } else if (
    !Array.isArray(value.state.acceptance_criteria) ||
    !Array.isArray(value.state.write_scope) ||
    !Array.isArray(value.state.dependencies)
  ) {
    throw new Error("Ticket assessment state is invalid");
  }
  return value as unknown as JevAssessmentRequest;
}

function parseChoiceResponse(
  value: unknown,
  criteria: Readonly<Record<string, string>>,
): Readonly<{
  model: string;
  choice: string;
  confidence: number;
  probabilities: Readonly<Record<string, number>>;
  usage: Readonly<{ input_tokens: number; output_tokens: number }>;
}> {
  if (!isRecord(value) || typeof value.model !== "string" || !value.model.trim()) {
    throw new Error("model is missing");
  }
  if (!isRecord(value.answers) || !isRecord(value.answers.assessment)) {
    throw new Error("assessment answer is missing");
  }
  const answer = value.answers.assessment;
  if (
    answer.type !== "choice" ||
    typeof answer.choice !== "string" ||
    !(answer.choice in criteria) ||
    !isProbability(answer.confidence) ||
    !isRecord(answer.probabilities)
  ) {
    throw new Error("assessment answer is invalid");
  }
  const probabilities: Record<string, number> = {};
  for (const key of Object.keys(criteria)) {
    const probability = answer.probabilities[key];
    if (!isProbability(probability)) throw new Error("assessment probabilities are invalid");
    probabilities[key] = probability;
  }
  if (
    !isRecord(value.usage) ||
    !isNonNegativeInteger(value.usage.input_tokens) ||
    !isNonNegativeInteger(value.usage.output_tokens)
  ) {
    throw new Error("usage is invalid");
  }
  return Object.freeze({
    model: value.model.trim(),
    choice: answer.choice,
    confidence: answer.confidence,
    probabilities: Object.freeze(probabilities),
    usage: Object.freeze({
      input_tokens: value.usage.input_tokens,
      output_tokens: value.usage.output_tokens,
    }),
  });
}

async function callJev(request: JevAssessmentRequest): Promise<JevAssessmentResult> {
  const apiKey = String(process.env.TYPESAFE_API_KEY ?? "").trim();
  if (!apiKey) {
    return Object.freeze({
      status: "error",
      reason: "missing-api-key",
      latency_ms: 0,
    } satisfies JevAssessmentFailure);
  }

  const question = questionForAssessment(request.assessment);
  const model = requestedModel();
  const controller = new AbortController();
  const timeout = timeoutMs();
  const timer = setTimeout(() => controller.abort(), timeout);
  const started = Date.now();
  let response: Response;

  try {
    response = await fetch(`${baseUrl()}/v1/systemone`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "awop-agent-tooling/jev-assess",
      },
      body: JSON.stringify({
        state: request.state,
        model,
        questions: {
          assessment: question,
        },
      }),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    return Object.freeze({
      status: "error",
      reason: controller.signal.aborted ? "timeout" : "connection-error",
      latency_ms: Date.now() - started,
    } satisfies JevAssessmentFailure);
  }
  clearTimeout(timer);

  if (!response.ok) {
    try {
      await response.arrayBuffer();
    } catch {
      // Raw response bodies are intentionally discarded.
    }
    return Object.freeze({
      status: "error",
      reason: "http-error",
      latency_ms: Date.now() - started,
      http_status: response.status,
    } satisfies JevAssessmentFailure);
  }

  try {
    const parsed = parseChoiceResponse(await response.json(), question.criteria);
    return Object.freeze({
      status: "ok",
      requested_model: model,
      model: parsed.model,
      choice: parsed.choice,
      confidence: parsed.confidence,
      probabilities: parsed.probabilities,
      usage: parsed.usage,
      latency_ms: Date.now() - started,
    } satisfies JevAssessmentSuccess);
  } catch {
    return Object.freeze({
      status: "error",
      reason: "invalid-response",
      latency_ms: Date.now() - started,
    } satisfies JevAssessmentFailure);
  }
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > MAX_REQUEST_BYTES) throw new Error("request is too large");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function sendJson(response: ServerResponse, statusCode: number, value: unknown): void {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(`${JSON.stringify(value)}\n`);
}

async function handleAssessment(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (request.headers["x-awop-jev-token"] !== token) {
    sendJson(response, 403, { error: "forbidden" });
    return;
  }

  let assessmentRequest: JevAssessmentRequest;
  try {
    assessmentRequest = validateRequest(JSON.parse(await readBody(request)) as unknown);
  } catch (error: unknown) {
    sendJson(response, 400, {
      error: error instanceof Error ? error.message : String(error),
    });
    return;
  }

  const question = questionForAssessment(assessmentRequest.assessment);
  const result = await callJev(assessmentRequest);
  const path = artifactPath(assessmentRequest);
  atomicWriteJson(path, {
    version: 1,
    request_id: assessmentRequest.request_id,
    ticket_id: assessmentRequest.ticket_id,
    assessment: assessmentRequest.assessment,
    captured_at: new Date().toISOString(),
    input: {
      state: assessmentRequest.state,
      question,
    },
    jev: result,
  });

  const payload: JevAssessmentResponse = Object.freeze({
    version: 1,
    request_id: assessmentRequest.request_id,
    ticket_id: assessmentRequest.ticket_id,
    assessment: assessmentRequest.assessment,
    result,
    artifact: artifactReference(path),
  });
  sendJson(response, 200, payload);
}

// Coordinator outcomes are stored separately from Jev predictions: this keeps
// the assessment immutable and makes agreement/false positives measurable.
async function handleOutcome(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.headers["x-awop-jev-token"] !== token) {
    sendJson(response, 403, { error: "forbidden" });
    return;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(await readBody(request)) as unknown;
  } catch {
    sendJson(response, 400, { error: "invalid outcome JSON" });
    return;
  }
  if (!isRecord(payload) || typeof payload.artifact !== "string" ||
      !/^jev-assess\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.json$/u.test(payload.artifact) ||
      typeof payload.final_choice !== "string" ||
      !/^[A-Za-z_]{2,40}$/u.test(payload.final_choice)) {
    sendJson(response, 400, { error: "invalid outcome fields" });
    return;
  }
  const path = resolve(runtimeRoot, payload.artifact);
  if (!path.startsWith(helperRoot + "/") || !existsSync(path)) {
    sendJson(response, 404, { error: "assessment artifact unavailable" });
    return;
  }
  try {
    const artifact: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (!isRecord(artifact) || artifact.version !== 1 ||
        typeof artifact.assessment !== "string" ||
        !isJevAssessmentKind(artifact.assessment)) {
      throw new Error("invalid assessment artifact");
    }
    const choices = questionForAssessment(artifact.assessment).criteria;
    if (!(payload.final_choice in choices)) {
      sendJson(response, 400, { error: "final choice does not match the assessment" });
      return;
    }
    // A finalized decision may not be silently overwritten; record another
    // assessment if the underlying evidence or Coordinator decision changed.
    if (artifact.coordinator_outcome) {
      sendJson(response, 409, { error: "outcome already recorded" });
      return;
    }
    const result = isRecord(artifact.jev) ? artifact.jev : {};
    atomicWriteJson(path, {
      ...artifact,
      coordinator_outcome: {
        final_choice: payload.final_choice,
        decided_at: new Date().toISOString(),
        agreed_with_jev: result.status === "ok"
          ? result.choice === payload.final_choice
          : null,
      },
    });
    sendJson(response, 200, {
      status: "recorded",
      artifact: payload.artifact,
    });
  } catch {
    sendJson(response, 500, { error: "could not record outcome" });
  }
}

const server = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    if (request.headers["x-awop-jev-token"] !== token) {
      sendJson(response, 403, { error: "forbidden" });
      return;
    }
    sendJson(response, 200, { status: "ok", pid: process.pid });
    return;
  }
  if (request.method === "POST" && request.url === "/outcome") {
    void handleOutcome(request, response).catch(() => {
      if (!response.headersSent) sendJson(response, 500, { error: "outcome failed" });
    });
    return;
  }
  if (request.method === "POST" && request.url === "/assess") {
    void handleAssessment(request, response).catch((error: unknown) => {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : String(error),
      });
    });
    return;
  }
  sendJson(response, 404, { error: "not found" });
});

function cleanupEndpoint(): void {
  rmSync(endpointPath, { force: true });
}

function shutdown(): void {
  cleanupEndpoint();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
process.on("exit", cleanupEndpoint);

mkdirSync(helperRoot, { recursive: true });
server.listen(0, HOST, () => {
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Jev helper could not resolve its loopback port");
  }
  const endpoint: JevAssessmentHelperEndpoint = Object.freeze({
    version: 1,
    pid: process.pid,
    host: HOST,
    port: address.port,
    token,
    started_at: new Date().toISOString(),
  });
  atomicWriteJson(endpointPath, endpoint);
  chmodSync(endpointPath, 0o600);
});

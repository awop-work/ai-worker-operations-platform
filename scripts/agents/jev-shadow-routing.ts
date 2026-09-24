import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  validateTaskDefinition,
  type ReportResult,
  type TaskDefinition,
  type WorkerId,
} from "./coordination-lib.js";
import {
  REASONING_EFFORTS,
  type ReasoningEffort,
  type ReasoningReason,
} from "./reasoning-routing.js";

const DEFAULT_BASE_URL = "https://api.typesafe.ai";
const DEFAULT_MODEL = "jev-latest";
const DEFAULT_TIMEOUT_MS = 2_000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 10_000;
const QUESTION_VERSION = "reasoning-effort-v1";
const DEFAULT_CANARY_MIN_CONFIDENCE = 0.8;
const MIN_CANARY_CONFIDENCE = 0.5;
const MAX_CANARY_CONFIDENCE = 1;

const REASONING_EFFORT_CRITERIA = Object.freeze({
  low: "Mechanical or very small change with narrow scope, little ambiguity, and trivial validation.",
  medium:
    "Standard localized implementation or review with clear scope and ordinary validation.",
  high:
    "Complex or sensitive work involving security or authorization, persistence or schema, concurrency, recovery, protocol or API contracts, or multiple interacting components.",
  max:
    "Extreme cross-cutting or architectural work spanning several domains, repositories, or lifecycle stages with substantial ambiguity, dependencies, or validation.",
} as const);

export type JevShadowHeuristic = Readonly<{
  reasoning_effort: ReasoningEffort;
  reason: ReasoningReason;
}>;

export type JevRoutingState = Readonly<{
  mode: TaskDefinition["mode"];
  goal: string;
  acceptance_criteria: readonly string[];
  dependencies: readonly string[];
  validation: readonly string[];
  constraints: readonly string[];
  read_scope: readonly string[];
  write_scope: readonly string[];
  environment_profile: TaskDefinition["environment_profile"];
}>;

type JevChoiceAnswer = Readonly<{
  choice: ReasoningEffort;
  confidence: number;
  probabilities: Readonly<Record<ReasoningEffort, number>>;
}>;

type JevUsage = Readonly<{
  input_tokens: number;
  output_tokens: number;
}>;

type JevSuccess = Readonly<{
  status: "ok";
  requested_model: string;
  model: string;
  reasoning_effort: ReasoningEffort;
  confidence: number;
  probabilities: Readonly<Record<ReasoningEffort, number>>;
  usage: JevUsage;
  latency_ms: number;
}>;

type JevSkipped = Readonly<{
  status: "skipped";
  reason: "missing-api-key";
}>;

type JevFailure = Readonly<{
  status: "error";
  reason:
    | "timeout"
    | "connection-error"
    | "http-error"
    | "invalid-response";
  latency_ms: number;
  http_status?: number;
}>;

export type JevShadowExecution = Readonly<{
  worker_id: WorkerId;
  retry_count: number;
  worker_started_at: string;
  worker_finished_at: string;
  duration_ms: number;
  worker_result: ReportResult;
  codex_started: boolean;
  actual_model: string | null;
  actual_reasoning_effort: ReasoningEffort | null;
}>;

export type JevShadowCoordinatorDecision = Readonly<{
  decision: "accepted" | "changes_requested" | "blocked" | "canceled";
  decided_at: string;
}>;

export type JevShadowCanaryReason =
  | "disabled"
  | "shadow-disabled"
  | "retry-attempt"
  | "heuristic-not-max"
  | "hard-max-floor"
  | "jev-unavailable"
  | "jev-not-high"
  | "confidence-below-threshold"
  | "applied";

export type JevShadowCanaryDecision = Readonly<{
  enabled: boolean;
  applied: boolean;
  reason: JevShadowCanaryReason;
  minimum_confidence: number;
  selected_reasoning_effort: ReasoningEffort | null;
}>;

export type JevShadowArtifact = Readonly<{
  version: 1;
  question_version: typeof QUESTION_VERSION;
  ticket_id: string;
  attempt: number;
  captured_at: string;
  input_hash: string;
  heuristic: JevShadowHeuristic;
  jev: JevSuccess | JevSkipped | JevFailure;
  canary?: JevShadowCanaryDecision;
  execution?: JevShadowExecution;
  coordinator_decision?: JevShadowCoordinatorDecision;
}>;

type JevShadowInput = Readonly<{
  ticketId: string;
  attempt: number;
  task: unknown;
  heuristic: JevShadowHeuristic;
}>;

type FetchLike = (
  input: string | URL,
  init?: RequestInit,
) => Promise<Response>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return (
    typeof value === "string" &&
    (REASONING_EFFORTS as readonly string[]).includes(value)
  );
}

function isProbability(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function timeoutMs(env: NodeJS.ProcessEnv): number {
  const configured = Number(env.AWOP_JEV_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.min(Math.max(Math.trunc(configured), MIN_TIMEOUT_MS), MAX_TIMEOUT_MS);
}

function baseUrl(env: NodeJS.ProcessEnv): string {
  const configured = String(env.TYPESAFE_BASE_URL ?? "").trim();
  return (configured || DEFAULT_BASE_URL).replace(/\/+$/u, "");
}

function requestedModel(env: NodeJS.ProcessEnv): string {
  return String(env.TYPESAFE_DEFAULT_MODEL ?? "").trim() || DEFAULT_MODEL;
}

export function buildJevRoutingState(taskInput: unknown): JevRoutingState {
  const task = validateTaskDefinition(taskInput);
  return Object.freeze({
    mode: task.mode,
    goal: task.goal,
    acceptance_criteria: Object.freeze([...task.acceptance_criteria]),
    dependencies: Object.freeze([...task.dependencies]),
    validation: Object.freeze([...task.validation]),
    constraints: Object.freeze([...task.constraints]),
    read_scope: Object.freeze([...task.read_scope]),
    write_scope: Object.freeze([...task.write_scope]),
    environment_profile: task.environment_profile,
  });
}

function stateHash(state: JevRoutingState): string {
  return createHash("sha256").update(JSON.stringify(state)).digest("hex");
}

function probabilitiesFrom(value: unknown): Readonly<Record<ReasoningEffort, number>> {
  if (!isRecord(value)) throw new Error("probabilities are missing");
  const entries = REASONING_EFFORTS.map((effort) => {
    const probability = value[effort];
    if (!isProbability(probability)) throw new Error("probabilities are invalid");
    return [effort, probability] as const;
  });
  return Object.freeze(Object.fromEntries(entries) as Record<ReasoningEffort, number>);
}

function parseChoiceAnswer(value: unknown): JevChoiceAnswer {
  if (!isRecord(value) || value.type !== "choice") {
    throw new Error("choice answer is missing");
  }
  if (!isReasoningEffort(value.choice) || !isProbability(value.confidence)) {
    throw new Error("choice answer is invalid");
  }
  return Object.freeze({
    choice: value.choice,
    confidence: value.confidence,
    probabilities: probabilitiesFrom(value.probabilities),
  });
}

function parseUsage(value: unknown): JevUsage {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.input_tokens) ||
    !isNonNegativeInteger(value.output_tokens)
  ) {
    throw new Error("usage is invalid");
  }
  return Object.freeze({
    input_tokens: value.input_tokens,
    output_tokens: value.output_tokens,
  });
}

function parseResponse(value: unknown): Readonly<{
  model: string;
  answer: JevChoiceAnswer;
  usage: JevUsage;
}> {
  if (!isRecord(value) || typeof value.model !== "string" || !value.model.trim()) {
    throw new Error("model is missing");
  }
  if (!isRecord(value.answers)) throw new Error("answers are missing");
  return Object.freeze({
    model: value.model.trim(),
    answer: parseChoiceAnswer(value.answers.reasoning_effort),
    usage: parseUsage(value.usage),
  });
}

function artifactPath(runtimeRoot: string, ticketId: string, attempt: number): string {
  return join(
    runtimeRoot,
    "jev-shadow",
    ticketId,
    `attempt-${String(attempt).padStart(2, "0")}.json`,
  );
}

function writeArtifact(path: string, artifact: JevShadowArtifact): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
}

function readArtifact(path: string): JevShadowArtifact | null {
  if (!existsSync(path)) return null;
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (
      !isRecord(value) ||
      value.version !== 1 ||
      typeof value.ticket_id !== "string" ||
      !isNonNegativeInteger(value.attempt)
    ) {
      return null;
    }
    return value as unknown as JevShadowArtifact;
  } catch {
    return null;
  }
}

function updateArtifact(
  runtimeRoot: string,
  ticketId: string,
  attempt: number,
  patch: Partial<Pick<JevShadowArtifact, "canary" | "execution" | "coordinator_decision">>,
): void {
  const path = artifactPath(runtimeRoot, ticketId, attempt);
  const existing = readArtifact(path);
  if (!existing) return;
  try {
    writeArtifact(path, Object.freeze({ ...existing, ...patch }));
  } catch {
    console.warn(
      `jev-shadow: ${ticketId} telemetry update could not be written; workflow is unaffected`,
    );
  }
}

function canaryMinimumConfidence(env: NodeJS.ProcessEnv): number {
  const configured = Number(env.AWOP_JEV_CANARY_MIN_CONFIDENCE ?? DEFAULT_CANARY_MIN_CONFIDENCE);
  if (!Number.isFinite(configured)) return DEFAULT_CANARY_MIN_CONFIDENCE;
  return Math.min(Math.max(configured, MIN_CANARY_CONFIDENCE), MAX_CANARY_CONFIDENCE);
}

function hasHardMaxCanaryFloor(taskInput: unknown): boolean {
  const task = validateTaskDefinition(taskInput);
  const text = [
    task.goal,
    ...task.acceptance_criteria,
    ...task.constraints,
    ...task.read_scope,
    ...task.write_scope,
    ...task.validation,
  ]
    .join("\n")
    .toLowerCase();
  return /(production|deploy|release|irreversible|destructive|external write|credential|secret|keychain|本番|デプロイ|リリース|不可逆|破壊|資格情報|秘密)/u.test(text);
}

export function selectJevReasoningCanary(
  input: Readonly<{
    attempt: number;
    task: unknown;
    heuristic: JevShadowHeuristic;
    shadow: JevShadowArtifact | null;
  }>,
  env: NodeJS.ProcessEnv = process.env,
): JevShadowCanaryDecision {
  const minimumConfidence = canaryMinimumConfidence(env);
  const result = (
    reason: JevShadowCanaryReason,
    selected: ReasoningEffort | null = null,
  ): JevShadowCanaryDecision =>
    Object.freeze({
      enabled: String(env.AWOP_JEV_CANARY ?? "").trim() === "1",
      applied: reason === "applied",
      reason,
      minimum_confidence: minimumConfidence,
      selected_reasoning_effort: selected,
    });

  if (String(env.AWOP_JEV_CANARY ?? "").trim() !== "1") return result("disabled");
  if (!isJevShadowEnabled(env)) return result("shadow-disabled");
  if (input.attempt !== 1) return result("retry-attempt");
  if (input.heuristic.reasoning_effort !== "max") return result("heuristic-not-max");
  if (hasHardMaxCanaryFloor(input.task)) return result("hard-max-floor");
  if (!input.shadow || input.shadow.jev.status !== "ok") return result("jev-unavailable");
  if (input.shadow.jev.reasoning_effort !== "high") return result("jev-not-high");
  if (input.shadow.jev.confidence < minimumConfidence) {
    return result("confidence-below-threshold");
  }
  return result("applied", "high");
}

export function recordJevShadowCanaryDecision(
  runtimeRoot: string,
  ticketId: string,
  attempt: number,
  decision: JevShadowCanaryDecision,
): void {
  updateArtifact(runtimeRoot, ticketId, attempt, {
    canary: Object.freeze({ ...decision }),
  });
  if (decision.enabled) {
    console.log(
      `jev-canary: ${ticketId} attempt=${attempt} applied=${decision.applied} reason=${decision.reason} selected=${decision.selected_reasoning_effort ?? "-"} min_confidence=${decision.minimum_confidence.toFixed(2)}`,
    );
  }
}

export function recordJevShadowExecution(
  runtimeRoot: string,
  input: Readonly<{
    ticketId: string;
    attempt: number;
    workerId: WorkerId;
    retryCount: number;
    workerStartedAt: string;
    workerFinishedAt: string;
    durationMs: number;
    workerResult: ReportResult;
    codexStarted: boolean;
    actualModel: string | null;
    actualReasoningEffort: ReasoningEffort | null;
  }>,
): void {
  updateArtifact(runtimeRoot, input.ticketId, input.attempt, {
    execution: Object.freeze({
      worker_id: input.workerId,
      retry_count: Math.max(0, Math.trunc(input.retryCount)),
      worker_started_at: input.workerStartedAt,
      worker_finished_at: input.workerFinishedAt,
      duration_ms: Math.max(0, Math.trunc(input.durationMs)),
      worker_result: input.workerResult,
      codex_started: input.codexStarted,
      actual_model: input.actualModel,
      actual_reasoning_effort: input.actualReasoningEffort,
    }),
  });
}

export function recordJevShadowCoordinatorDecision(
  runtimeRoot: string,
  ticketId: string,
  attempt: number,
  decision: JevShadowCoordinatorDecision["decision"],
  decidedAt = new Date().toISOString(),
): void {
  updateArtifact(runtimeRoot, ticketId, attempt, {
    coordinator_decision: Object.freeze({
      decision,
      decided_at: decidedAt,
    }),
  });
}

function baseArtifact(
  input: JevShadowInput,
  state: JevRoutingState,
): Omit<JevShadowArtifact, "jev"> {
  return Object.freeze({
    version: 1 as const,
    question_version: QUESTION_VERSION,
    ticket_id: input.ticketId,
    attempt: input.attempt,
    captured_at: new Date().toISOString(),
    input_hash: stateHash(state),
    heuristic: Object.freeze({ ...input.heuristic }),
  });
}

function logArtifact(artifact: JevShadowArtifact): void {
  if (artifact.jev.status === "ok") {
    console.log(
      `jev-shadow: ${artifact.ticket_id} heuristic=${artifact.heuristic.reasoning_effort} jev=${artifact.jev.reasoning_effort} confidence=${artifact.jev.confidence.toFixed(3)} latency=${artifact.jev.latency_ms}ms input_tokens=${artifact.jev.usage.input_tokens}`,
    );
    return;
  }
  if (artifact.jev.status === "skipped") {
    console.warn(
      `jev-shadow: ${artifact.ticket_id} skipped; TYPESAFE_API_KEY is not set`,
    );
    return;
  }
  console.warn(
    `jev-shadow: ${artifact.ticket_id} unavailable reason=${artifact.jev.reason}${artifact.jev.http_status ? ` status=${artifact.jev.http_status}` : ""} latency=${artifact.jev.latency_ms}ms; heuristic routing remains authoritative`,
  );
}

function persistArtifact(
  runtimeRoot: string,
  artifact: JevShadowArtifact,
): void {
  try {
    writeArtifact(
      artifactPath(runtimeRoot, artifact.ticket_id, artifact.attempt),
      artifact,
    );
  } catch {
    console.warn(
      `jev-shadow: ${artifact.ticket_id} telemetry could not be written; dispatch is unaffected`,
    );
  }
  logArtifact(artifact);
}

export function isJevShadowEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return String(env.AWOP_JEV_SHADOW ?? "").trim() === "1";
}

export async function runJevReasoningShadow(
  input: JevShadowInput,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: FetchLike = globalThis.fetch,
): Promise<JevShadowArtifact | null> {
  if (!isJevShadowEnabled(env)) return null;

  const state = buildJevRoutingState(input.task);
  const base = baseArtifact(input, state);
  const apiKey = String(env.TYPESAFE_API_KEY ?? "").trim();
  if (!apiKey) {
    const artifact: JevShadowArtifact = Object.freeze({
      ...base,
      jev: Object.freeze({ status: "skipped", reason: "missing-api-key" }),
    });
    persistArtifact(runtimeRoot, artifact);
    return artifact;
  }

  const model = requestedModel(env);
  const controller = new AbortController();
  const timeout = timeoutMs(env);
  const timer = setTimeout(() => controller.abort(), timeout);
  const started = Date.now();
  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl(env)}/v1/systemone`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "awop-agent-tooling/jev-shadow",
      },
      body: JSON.stringify({
        state,
        model,
        questions: {
          reasoning_effort: {
            type: "choice",
            instructions:
              "Select the minimum Codex reasoning effort sufficient to complete this software-development task safely and correctly. Judge semantic complexity and risk, not keyword presence. Prefer the lowest effort that is still adequate.",
            criteria: REASONING_EFFORT_CRITERIA,
          },
        },
      }),
      signal: controller.signal,
    });
  } catch (error: unknown) {
    clearTimeout(timer);
    const artifact: JevShadowArtifact = Object.freeze({
      ...base,
      jev: Object.freeze({
        status: "error",
        reason: controller.signal.aborted ? "timeout" : "connection-error",
        latency_ms: Date.now() - started,
      }),
    });
    persistArtifact(runtimeRoot, artifact);
    return artifact;
  }
  clearTimeout(timer);

  if (!response.ok) {
    try {
      await response.arrayBuffer();
    } catch {
      // The response body is intentionally discarded; only the status is retained.
    }
    const artifact: JevShadowArtifact = Object.freeze({
      ...base,
      jev: Object.freeze({
        status: "error",
        reason: "http-error",
        latency_ms: Date.now() - started,
        http_status: response.status,
      }),
    });
    persistArtifact(runtimeRoot, artifact);
    return artifact;
  }

  try {
    const parsed = parseResponse(await response.json());
    const artifact: JevShadowArtifact = Object.freeze({
      ...base,
      jev: Object.freeze({
        status: "ok",
        requested_model: model,
        model: parsed.model,
        reasoning_effort: parsed.answer.choice,
        confidence: parsed.answer.confidence,
        probabilities: parsed.answer.probabilities,
        usage: parsed.usage,
        latency_ms: Date.now() - started,
      }),
    });
    persistArtifact(runtimeRoot, artifact);
    return artifact;
  } catch {
    const artifact: JevShadowArtifact = Object.freeze({
      ...base,
      jev: Object.freeze({
        status: "error",
        reason: "invalid-response",
        latency_ms: Date.now() - started,
      }),
    });
    persistArtifact(runtimeRoot, artifact);
    return artifact;
  }
}

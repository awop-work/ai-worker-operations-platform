import {
  validateTaskDefinition,
  type TaskDefinition,
  type WorkerId,
} from "./coordination-lib.js";

export const WORKER_MODEL = "gpt-6-luna" as const;
export const MAX_REASONING_WORKER_MODEL = "gpt-6.1-sol" as const;
export const WORKER_MODEL_POLICY = `${WORKER_MODEL} low/medium/high; max routes to ${MAX_REASONING_WORKER_MODEL} medium`;
export const REASONING_EFFORTS = Object.freeze(["low", "medium", "high", "max"] as const);

export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];
export type WorkerExecutionSelection = Readonly<{
  model: typeof WORKER_MODEL | typeof MAX_REASONING_WORKER_MODEL;
  reasoningEffort: Exclude<ReasoningEffort, "max">;
}>;

export function selectWorkerExecution(effort: ReasoningEffort): WorkerExecutionSelection {
  if (effort === "max") {
    return Object.freeze({ model: MAX_REASONING_WORKER_MODEL, reasoningEffort: "medium" });
  }
  return Object.freeze({ model: WORKER_MODEL, reasoningEffort: effort });
}
export type ReasoningReason =
  | "mechanical"
  | "standard"
  | "complex-or-sensitive"
  | "extreme-cross-cutting";

export type ReasoningSelection = Readonly<{
  reasoningEffort: ReasoningEffort;
  reason: ReasoningReason;
}>;

export type ReasoningRoutingMetadata = Readonly<{
  strategy: "reasoning-effort";
  model: typeof WORKER_MODEL;
  reasoning_effort: ReasoningEffort;
  reason: ReasoningReason;
  worker_id: WorkerId;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isWorkerId(value: unknown): value is WorkerId {
  return value === "worker-1" || value === "worker-2" || value === "worker-3";
}

function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return typeof value === "string" && (REASONING_EFFORTS as readonly string[]).includes(value);
}

function isReason(value: unknown): value is ReasoningReason {
  return (
    value === "mechanical" ||
    value === "standard" ||
    value === "complex-or-sensitive" ||
    value === "extreme-cross-cutting"
  );
}

function formalTicketPath(task: TaskDefinition): string | null {
  const path = task.context.find((entry) => entry.startsWith("implementation-tasks/"));
  return path ?? null;
}

function effectiveWriteScope(task: TaskDefinition): string[] {
  const ticketPath = formalTicketPath(task);
  return task.write_scope.filter((scope) => scope !== ticketPath);
}

function effectiveReadScope(task: TaskDefinition): string[] {
  const ticketPath = formalTicketPath(task);
  return task.read_scope.filter(
    (scope) => scope !== ticketPath && scope !== "requirements",
  );
}

function searchText(task: TaskDefinition): string {
  return [
    task.goal,
    ...task.acceptance_criteria,
    ...task.context,
    ...task.constraints,
    ...effectiveReadScope(task),
    ...effectiveWriteScope(task),
    ...task.validation,
  ]
    .join("\n")
    .toLowerCase();
}

function isMechanical(task: TaskDefinition, text: string): boolean {
  return (
    /(documentation|readme|comment|wording|typo|format(?:ting)?|文書|ドキュメント|コメント|文言|表記|誤字|整形)/u.test(text) &&
    task.dependencies.length === 0 &&
    task.acceptance_criteria.length <= 2 &&
    task.validation.length <= 1 &&
    effectiveWriteScope(task).length <= 1
  );
}

function complexitySignals(task: TaskDefinition, text: string): number {
  let count = 0;
  if (task.dependencies.length >= 2) count += 1;
  if (effectiveWriteScope(task).length >= 3) count += 1;
  if (effectiveReadScope(task).length >= 4) count += 1;
  if (task.acceptance_criteria.length >= 4) count += 1;
  if (task.validation.length >= 3) count += 1;
  if (
    /(integration|end[- ]to[- ]end|\be2e\b|cross[- ](?:cutting|repository)|lifecycle|state machine|workflow|reconcile|rollback|architecture|refactor|multi[- ]repo|統合|横断|複数領域|ライフサイクル|状態機械|復旧|ロールバック|設計)/u.test(text)
  ) {
    count += 1;
  }
  return count;
}

function hasSensitiveOrComplexBoundary(text: string): boolean {
  return /(oauth|auth(?:entication|orization)?|session|csrf|credential|secret|token|keychain|migration|schema|prisma|database|postgres|cross[- ]project|tenant|restore|backup|production|deploy|release|irreversible|destructive|external write|side effect|concurr|idempot|retry|state machine|lease|lock|race|shared contract|api contract|protocol|認証|認可|資格情報|秘密|マイグレーション|スキーマ|データベース|越境|復元|本番|デプロイ|リリース|不可逆|外部書き込み|競合|再送|並行|共通契約|互換性)/u.test(text);
}

export function selectReasoningEffort(taskInput: unknown): ReasoningSelection {
  const task = validateTaskDefinition(taskInput);
  const text = searchText(task);

  if (isMechanical(task, text)) {
    return Object.freeze({ reasoningEffort: "low", reason: "mechanical" });
  }

  const signals = complexitySignals(task, text);
  if (signals >= 4) {
    return Object.freeze({ reasoningEffort: "max", reason: "extreme-cross-cutting" });
  }

  if (signals > 0 || hasSensitiveOrComplexBoundary(text)) {
    return Object.freeze({ reasoningEffort: "high", reason: "complex-or-sensitive" });
  }

  return Object.freeze({ reasoningEffort: "medium", reason: "standard" });
}

export function materializeReasoningRouting(
  taskInput: unknown,
  workerId: WorkerId,
): TaskDefinition {
  const task = validateTaskDefinition(taskInput);
  const selection = selectReasoningEffort(task);
  const routing: ReasoningRoutingMetadata = Object.freeze({
    strategy: "reasoning-effort",
    model: WORKER_MODEL,
    reasoning_effort: selection.reasoningEffort,
    reason: selection.reason,
    worker_id: workerId,
  });
  return validateTaskDefinition({ ...task, routing });
}

export function readReasoningRouting(taskInput: unknown): ReasoningRoutingMetadata | null {
  const task = validateTaskDefinition(taskInput);
  const raw = task.routing;
  if (!isRecord(raw) || raw.strategy !== "reasoning-effort") return null;
  if (
    raw.model !== WORKER_MODEL ||
    !isReasoningEffort(raw.reasoning_effort) ||
    !isReason(raw.reason) ||
    !isWorkerId(raw.worker_id)
  ) {
    throw new Error("task.routing reasoning-effort metadata is invalid");
  }
  return Object.freeze({
    strategy: "reasoning-effort",
    model: WORKER_MODEL,
    reasoning_effort: raw.reasoning_effort,
    reason: raw.reason,
    worker_id: raw.worker_id,
  });
}

export function formatReasoningRouting(taskInput: unknown): string {
  const metadata = readReasoningRouting(taskInput);
  if (metadata === null) throw new Error("reasoning routing metadata is missing");
  return `model=${metadata.model} effort=${metadata.reasoning_effort} reason=${metadata.reason} worker=${metadata.worker_id}`;
}

// Temporary API aliases keep existing callers small while the implementation and
// persisted metadata use only reasoning-effort terminology.
export type RiskRoute = ReasoningSelection;
export type RiskRoutingMetadata = ReasoningRoutingMetadata;
export const routeTaskByRisk = selectReasoningEffort;
export const materializeRoutedTask = materializeReasoningRouting;
export const readRiskRouting = readReasoningRouting;
export const formatRiskRoute = formatReasoningRouting;

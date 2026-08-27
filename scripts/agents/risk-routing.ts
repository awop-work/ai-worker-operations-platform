import {
  validateTaskDefinition,
  type TaskDefinition,
  type WorkerId,
} from "./coordination-lib.js";

export const WORKER_MODEL = "gpt-5.6-luna" as const;
export const RISK_LEVELS = Object.freeze(["LOW", "HIGH", "MAX"] as const);
export const REASONING_EFFORTS = Object.freeze(["low", "high", "max"] as const);

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

export const RISK_WORKERS: Readonly<Record<RiskLevel, WorkerId>> = Object.freeze({
  LOW: "worker-1",
  HIGH: "worker-2",
  MAX: "worker-3",
});

export const WORKER_REASONING_EFFORTS: Readonly<Record<WorkerId, ReasoningEffort>> =
  Object.freeze({
    "worker-1": "low",
    "worker-2": "high",
    "worker-3": "max",
  });

export type RiskAssessment = Readonly<{
  level: RiskLevel;
  factors: readonly string[];
}>;

export type RiskRoute = Readonly<{
  assessment: RiskAssessment;
  workerId: WorkerId;
  reasoningEffort: ReasoningEffort;
}>;

export type RiskRoutingMetadata = Readonly<{
  strategy: "risk-effort";
  model: typeof WORKER_MODEL;
  reasoning_effort: ReasoningEffort;
  risk_level: RiskLevel;
  risk_factors: readonly string[];
  worker_id: WorkerId;
}>;

const LEVEL_ORDER: Readonly<Record<RiskLevel, number>> = {
  LOW: 0,
  HIGH: 1,
  MAX: 2,
};

const HARD_RISK_FACTORS = new Set([
  "security_boundary",
  "credential_boundary",
  "database_migration",
  "project_isolation",
  "restore_recovery",
  "production_release",
  "irreversible_external_write",
]);

const HIGH_RISK_FACTORS = new Set([
  "external_side_effect",
  "concurrency_state",
  "shared_contract",
  "coordination_protocol",
  "wide_write_scope",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return (
    typeof value === "string" &&
    (RISK_LEVELS as readonly string[]).includes(value)
  );
}

function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return (
    typeof value === "string" &&
    (REASONING_EFFORTS as readonly string[]).includes(value)
  );
}

function isWorkerId(value: unknown): value is WorkerId {
  return value === "worker-1" || value === "worker-2" || value === "worker-3";
}

function normalizeFactor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase().replaceAll("-", "_");
  return /^[a-z][a-z0-9_]{1,63}$/u.test(normalized) ? normalized : null;
}

function readExplicitRisk(task: TaskDefinition): {
  level: RiskLevel | "AUTO";
  factors: string[];
} {
  const raw = task.risk;
  if (raw === undefined) return { level: "AUTO", factors: [] };
  if (!isRecord(raw)) throw new Error("task.risk must be an object");

  const rawLevel = raw.level ?? "AUTO";
  if (rawLevel !== "AUTO" && !isRiskLevel(rawLevel)) {
    throw new Error("task.risk.level must be AUTO, LOW, HIGH, or MAX");
  }

  const rawFactors = raw.factors ?? [];
  if (!Array.isArray(rawFactors)) throw new Error("task.risk.factors must be an array");
  const factors = rawFactors.map(normalizeFactor);
  if (factors.some((factor) => factor === null)) {
    throw new Error("task.risk.factors contains an invalid factor");
  }

  return {
    level: rawLevel as RiskLevel | "AUTO",
    factors: [...new Set(factors as string[])].sort(),
  };
}

function taskSearchText(task: TaskDefinition): string {
  return [
    task.goal,
    ...task.acceptance_criteria,
    ...task.context,
    ...task.constraints,
    ...task.read_scope,
    ...task.write_scope,
  ]
    .join("\n")
    .toLowerCase();
}

function inferFactors(task: TaskDefinition): string[] {
  const text = taskSearchText(task);
  const factors = new Set<string>();

  if (/(oauth|auth(?:entication|orization)?|session|csrf|認証|認可|セキュリティ)/u.test(text)) {
    factors.add("security_boundary");
  }
  if (/(credential|secret|token|keychain|ssh agent|秘密|機密|資格情報)/u.test(text)) {
    factors.add("credential_boundary");
  }
  if (/(migration|schema|prisma|database|postgres|マイグレーション|スキーマ|データベース)/u.test(text)) {
    factors.add("database_migration");
  }
  if (/(cross[- ]project|project scope|tenant|越境|project間|プロジェクト間)/u.test(text)) {
    factors.add("project_isolation");
  }
  if (/(restore|backup|recovery|復元|バックアップ|リストア)/u.test(text)) {
    factors.add("restore_recovery");
  }
  if (/(production|deploy|release gate|本番|デプロイ|リリース)/u.test(text)) {
    factors.add("production_release");
  }
  if (/(irreversible|destructive|force push|delete remote|破壊的|不可逆)/u.test(text)) {
    factors.add("irreversible_external_write");
  }
  if (/(push|merge|external write|side effect|外部書き込み|外部操作)/u.test(text)) {
    factors.add("external_side_effect");
  }
  if (/(concurr|idempot|retry|state machine|lease|lock|race|競合|再送|並行|同時実行)/u.test(text)) {
    factors.add("concurrency_state");
  }
  if (/(shared contract|api contract|protocol|compatibility|共有契約|共通契約|互換性)/u.test(text)) {
    factors.add("shared_contract");
  }
  if (
    task.write_scope.some(
      (path) =>
        path === "scripts/agents" ||
        path.startsWith("scripts/agents/") ||
        path === ".agents/coordination" ||
        path.startsWith(".agents/coordination/"),
    )
  ) {
    factors.add("coordination_protocol");
  }
  if (task.write_scope.length >= 4) factors.add("wide_write_scope");

  return [...factors].sort();
}

function maxLevel(left: RiskLevel, right: RiskLevel): RiskLevel {
  return LEVEL_ORDER[left] >= LEVEL_ORDER[right] ? left : right;
}

function inferredLevel(factors: readonly string[]): RiskLevel {
  if (factors.some((factor) => HARD_RISK_FACTORS.has(factor))) return "MAX";
  if (
    factors.some(
      (factor) => HIGH_RISK_FACTORS.has(factor) || !HARD_RISK_FACTORS.has(factor),
    )
  ) {
    return "HIGH";
  }
  return "LOW";
}

export function classifyTaskRisk(taskInput: TaskDefinition): RiskAssessment {
  const task = validateTaskDefinition(taskInput);
  const explicit = readExplicitRisk(task);
  const factors = [...new Set([...explicit.factors, ...inferFactors(task)])].sort();

  let level = inferredLevel(factors);
  if (explicit.level !== "AUTO") level = maxLevel(level, explicit.level);

  return Object.freeze({
    level,
    factors: Object.freeze(factors),
  });
}

export function routeTaskByRisk(taskInput: TaskDefinition): RiskRoute {
  const assessment = classifyTaskRisk(taskInput);
  const workerId = RISK_WORKERS[assessment.level];
  return Object.freeze({
    assessment,
    workerId,
    reasoningEffort: WORKER_REASONING_EFFORTS[workerId],
  });
}

export function materializeRoutedTask(taskInput: TaskDefinition): TaskDefinition {
  const task = validateTaskDefinition(taskInput);
  const route = routeTaskByRisk(task);
  const routing: RiskRoutingMetadata = Object.freeze({
    strategy: "risk-effort",
    model: WORKER_MODEL,
    reasoning_effort: route.reasoningEffort,
    risk_level: route.assessment.level,
    risk_factors: route.assessment.factors,
    worker_id: route.workerId,
  });

  return validateTaskDefinition({
    ...task,
    risk: {
      level: route.assessment.level,
      factors: route.assessment.factors,
    },
    routing,
  });
}

export function readRiskRouting(
  taskInput: TaskDefinition,
): RiskRoutingMetadata | null {
  const task = validateTaskDefinition(taskInput);
  const raw = task.routing;
  if (!isRecord(raw) || raw.strategy !== "risk-effort") return null;
  if (
    raw.model !== WORKER_MODEL ||
    !isReasoningEffort(raw.reasoning_effort) ||
    !isRiskLevel(raw.risk_level) ||
    !Array.isArray(raw.risk_factors) ||
    !raw.risk_factors.every((factor) => typeof factor === "string") ||
    !isWorkerId(raw.worker_id)
  ) {
    throw new Error("task.routing risk-effort metadata is invalid");
  }

  return Object.freeze({
    strategy: "risk-effort",
    model: WORKER_MODEL,
    reasoning_effort: raw.reasoning_effort,
    risk_level: raw.risk_level,
    risk_factors: Object.freeze([...raw.risk_factors] as string[]),
    worker_id: raw.worker_id,
  });
}

export function formatRiskRoute(taskInput: TaskDefinition): string {
  const routed = materializeRoutedTask(taskInput);
  const metadata = readRiskRouting(routed);
  if (metadata === null) throw new Error("risk route metadata was not materialized");
  return `risk=${metadata.risk_level} model=${metadata.model} effort=${metadata.reasoning_effort} worker=${metadata.worker_id}`;
}

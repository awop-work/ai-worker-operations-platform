import {
  validateTaskDefinition,
  type TaskDefinition,
  type WorkerId,
} from "./coordination-lib.js";

export const WORKER_MODEL = "gpt-5.6-luna" as const;
export const RISK_LEVELS = Object.freeze(["LOW", "MEDIUM", "HIGH", "MAX"] as const);
export const COMPLEXITY_LEVELS = Object.freeze([
  "SIMPLE",
  "STANDARD",
  "COMPLEX",
  "EXTREME",
] as const);
export const REASONING_EFFORTS = Object.freeze(["low", "medium", "high", "max"] as const);

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type ComplexityLevel = (typeof COMPLEXITY_LEVELS)[number];
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];
export type ReasoningRequest = "AUTO" | ReasoningEffort;

export const COMPLEXITY_REASONING_EFFORTS: Readonly<
  Record<ComplexityLevel, ReasoningEffort>
> = Object.freeze({
  SIMPLE: "low",
  STANDARD: "medium",
  COMPLEX: "high",
  EXTREME: "max",
});

export const RISK_REASONING_FLOORS: Readonly<Record<RiskLevel, ReasoningEffort>> =
  Object.freeze({
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
    MAX: "high",
  });

const LEGACY_RISK_REASONING_EFFORTS: Readonly<Record<RiskLevel, ReasoningEffort>> =
  Object.freeze({
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
    MAX: "max",
  });

export type RiskAssessment = Readonly<{
  level: RiskLevel;
  factors: readonly string[];
}>;

export type ComplexityAssessment = Readonly<{
  level: ComplexityLevel;
  factors: readonly string[];
}>;

export type RiskRoute = Readonly<{
  assessment: RiskAssessment;
  complexity: ComplexityAssessment;
  requestedReasoningEffort: ReasoningRequest;
  reasoningEffort: ReasoningEffort;
}>;

export type RiskRoutingMetadata = Readonly<{
  strategy: "risk-effort";
  routing_version: 1 | 2;
  model: typeof WORKER_MODEL;
  reasoning_effort: ReasoningEffort;
  reasoning_request: ReasoningRequest;
  risk_level: RiskLevel;
  risk_factors: readonly string[];
  complexity_level: ComplexityLevel;
  complexity_factors: readonly string[];
  worker_id: WorkerId;
}>;

const RISK_LEVEL_ORDER: Readonly<Record<RiskLevel, number>> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  MAX: 3,
};

const EFFORT_ORDER: Readonly<Record<ReasoningEffort, number>> = {
  low: 0,
  medium: 1,
  high: 2,
  max: 3,
};

const MAX_RISK_FACTORS = new Set([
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
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return typeof value === "string" && (RISK_LEVELS as readonly string[]).includes(value);
}

function isComplexityLevel(value: unknown): value is ComplexityLevel {
  return (
    typeof value === "string" &&
    (COMPLEXITY_LEVELS as readonly string[]).includes(value)
  );
}

function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return (
    typeof value === "string" &&
    (REASONING_EFFORTS as readonly string[]).includes(value)
  );
}

function isReasoningRequest(value: unknown): value is ReasoningRequest {
  return value === "AUTO" || isReasoningEffort(value);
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
    throw new Error("task.risk.level must be AUTO, LOW, MEDIUM, HIGH, or MAX");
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

function readReasoningRequest(task: TaskDefinition): ReasoningRequest {
  const raw = task.reasoning;
  if (raw === undefined) return "AUTO";
  if (!isRecord(raw)) throw new Error("task.reasoning must be an object");
  const effort = raw.effort ?? "AUTO";
  if (!isReasoningRequest(effort)) {
    throw new Error("task.reasoning.effort must be AUTO, low, medium, high, or max");
  }
  return effort;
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

function reasoningSearchText(task: TaskDefinition): string {
  return [
    task.goal,
    ...task.acceptance_criteria,
    ...task.context,
    ...task.constraints,
  ]
    .join("\n")
    .toLowerCase();
}

function inferRiskFactors(task: TaskDefinition): string[] {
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

function isClearlySimpleTask(task: TaskDefinition): boolean {
  const text = reasoningSearchText(task);
  const simpleIntent = /(documentation|readme|comment|copy|wording|typo|format(?:ting)?|文書|ドキュメント|コメント|文言|表記|誤字|整形)/u.test(
    text,
  );
  return (
    simpleIntent &&
    task.dependencies.length === 0 &&
    task.acceptance_criteria.length <= 2 &&
    task.validation.length <= 1 &&
    task.context.length <= 1 &&
    task.constraints.length <= 1 &&
    task.read_scope.length <= 1 &&
    task.write_scope.length <= 1
  );
}

function inferComplexityFactors(task: TaskDefinition): string[] {
  const text = reasoningSearchText(task);
  const factors = new Set<string>();

  if (task.dependencies.length >= 2) factors.add("multiple_dependencies");
  if (task.write_scope.length >= 3) factors.add("broad_write_scope");
  if (task.read_scope.length >= 4) factors.add("broad_read_scope");
  if (task.acceptance_criteria.length >= 4) factors.add("many_acceptance_criteria");
  if (task.validation.length >= 3) factors.add("broad_validation");
  if (task.context.length + task.constraints.length >= 5) factors.add("context_heavy");
  if (task.mode !== "implement" && task.read_scope.length >= 3) {
    factors.add("broad_read_only_analysis");
  }
  if (
    /(integration|end[- ]to[- ]end|\be2e\b|cross[- ](?:cutting|repository)|lifecycle|state machine|workflow|reconcile|migration|rollback|architecture|refactor|concurr|idempot|multi[- ]repo|統合|横断|複数領域|複数リポジトリ|ライフサイクル|状態機械|再送|復旧|移行|ロールバック|設計|再計画)/u.test(
      text,
    )
  ) {
    factors.add("cross_cutting_reasoning");
  }

  return [...factors].sort();
}

function maxRiskLevel(left: RiskLevel, right: RiskLevel): RiskLevel {
  return RISK_LEVEL_ORDER[left] >= RISK_LEVEL_ORDER[right] ? left : right;
}

function maxEffort(left: ReasoningEffort, right: ReasoningEffort): ReasoningEffort {
  return EFFORT_ORDER[left] >= EFFORT_ORDER[right] ? left : right;
}

function inferredRiskLevel(factors: readonly string[]): RiskLevel {
  if (factors.some((factor) => MAX_RISK_FACTORS.has(factor))) return "MAX";
  if (factors.some((factor) => HIGH_RISK_FACTORS.has(factor))) return "HIGH";
  if (factors.length > 0) return "MEDIUM";
  return "LOW";
}

export function classifyTaskRisk(taskInput: unknown): RiskAssessment {
  const task = validateTaskDefinition(taskInput);
  const explicit = readExplicitRisk(task);
  const factors = [...new Set([...explicit.factors, ...inferRiskFactors(task)])].sort();

  let level = inferredRiskLevel(factors);
  if (explicit.level !== "AUTO") level = maxRiskLevel(level, explicit.level);

  return Object.freeze({
    level,
    factors: Object.freeze(factors),
  });
}

export function classifyTaskComplexity(taskInput: unknown): ComplexityAssessment {
  const task = validateTaskDefinition(taskInput);
  if (isClearlySimpleTask(task)) {
    return Object.freeze({
      level: "SIMPLE",
      factors: Object.freeze(["focused_mechanical_change"]),
    });
  }

  const factors = inferComplexityFactors(task);
  const level: ComplexityLevel =
    factors.length >= 4 ? "EXTREME" : factors.length > 0 ? "COMPLEX" : "STANDARD";
  return Object.freeze({
    level,
    factors: Object.freeze(factors),
  });
}

function resolveReasoningEffort(
  riskLevel: RiskLevel,
  complexityLevel: ComplexityLevel,
  request: ReasoningRequest,
): ReasoningEffort {
  const requested =
    request === "AUTO" ? COMPLEXITY_REASONING_EFFORTS[complexityLevel] : request;
  return maxEffort(requested, RISK_REASONING_FLOORS[riskLevel]);
}

export function routeTaskByRisk(taskInput: unknown): RiskRoute {
  const task = validateTaskDefinition(taskInput);
  const assessment = classifyTaskRisk(task);
  const complexity = classifyTaskComplexity(task);
  const requestedReasoningEffort = readReasoningRequest(task);
  return Object.freeze({
    assessment,
    complexity,
    requestedReasoningEffort,
    reasoningEffort: resolveReasoningEffort(
      assessment.level,
      complexity.level,
      requestedReasoningEffort,
    ),
  });
}

export function materializeRoutedTask(taskInput: unknown, workerId: WorkerId): TaskDefinition {
  const task = validateTaskDefinition(taskInput);
  const route = routeTaskByRisk(task);
  const routing: RiskRoutingMetadata = Object.freeze({
    strategy: "risk-effort",
    routing_version: 2,
    model: WORKER_MODEL,
    reasoning_effort: route.reasoningEffort,
    reasoning_request: route.requestedReasoningEffort,
    risk_level: route.assessment.level,
    risk_factors: route.assessment.factors,
    complexity_level: route.complexity.level,
    complexity_factors: route.complexity.factors,
    worker_id: workerId,
  });

  return validateTaskDefinition({
    ...task,
    risk: {
      level: route.assessment.level,
      factors: route.assessment.factors,
    },
    reasoning: {
      effort: route.requestedReasoningEffort,
    },
    routing,
  });
}

export function readRiskRouting(taskInput: unknown): RiskRoutingMetadata | null {
  const task = validateTaskDefinition(taskInput);
  const raw = task.routing;
  if (!isRecord(raw) || raw.strategy !== "risk-effort") return null;
  if (
    raw.model !== WORKER_MODEL ||
    !isReasoningEffort(raw.reasoning_effort) ||
    !isRiskLevel(raw.risk_level) ||
    !Array.isArray(raw.risk_factors) ||
    !raw.risk_factors.every((factor) => normalizeFactor(factor) !== null) ||
    !isWorkerId(raw.worker_id)
  ) {
    throw new Error("task.routing risk-effort metadata is invalid");
  }

  const routingVersion = raw.routing_version ?? 1;
  if (routingVersion === 1) {
    if (raw.reasoning_effort !== LEGACY_RISK_REASONING_EFFORTS[raw.risk_level]) {
      throw new Error("task.routing legacy risk-effort metadata is inconsistent");
    }
    const complexity = classifyTaskComplexity(task);
    return Object.freeze({
      strategy: "risk-effort",
      routing_version: 1,
      model: WORKER_MODEL,
      reasoning_effort: raw.reasoning_effort,
      reasoning_request: "AUTO",
      risk_level: raw.risk_level,
      risk_factors: Object.freeze([...raw.risk_factors] as string[]),
      complexity_level: complexity.level,
      complexity_factors: complexity.factors,
      worker_id: raw.worker_id,
    });
  }

  if (
    routingVersion !== 2 ||
    !isReasoningRequest(raw.reasoning_request) ||
    !isComplexityLevel(raw.complexity_level) ||
    !Array.isArray(raw.complexity_factors) ||
    !raw.complexity_factors.every((factor) => normalizeFactor(factor) !== null)
  ) {
    throw new Error("task.routing risk-effort v2 metadata is invalid");
  }

  const expectedEffort = resolveReasoningEffort(
    raw.risk_level,
    raw.complexity_level,
    raw.reasoning_request,
  );
  if (raw.reasoning_effort !== expectedEffort) {
    throw new Error("task.routing risk-effort metadata is inconsistent");
  }

  return Object.freeze({
    strategy: "risk-effort",
    routing_version: 2,
    model: WORKER_MODEL,
    reasoning_effort: raw.reasoning_effort,
    reasoning_request: raw.reasoning_request,
    risk_level: raw.risk_level,
    risk_factors: Object.freeze([...raw.risk_factors] as string[]),
    complexity_level: raw.complexity_level,
    complexity_factors: Object.freeze([...raw.complexity_factors] as string[]),
    worker_id: raw.worker_id,
  });
}

export function formatRiskRoute(taskInput: unknown): string {
  const metadata = readRiskRouting(taskInput);
  if (metadata === null) throw new Error("risk route metadata is missing");
  return `risk=${metadata.risk_level} complexity=${metadata.complexity_level} model=${metadata.model} effort=${metadata.reasoning_effort} worker=${metadata.worker_id}`;
}

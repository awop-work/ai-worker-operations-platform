import {
  validateTaskDefinition,
  type CoordinationState,
  type TaskDefinition,
  type TaskMode,
  type WorkerId,
} from "./coordination-lib.js";

export const RISK_LEVELS = Object.freeze([
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const);

export const MODEL_PROFILES = Object.freeze(["LOW", "MEDIUM", "HIGH"] as const);

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type ModelProfile = (typeof MODEL_PROFILES)[number];

export const MODEL_PROFILE_WORKERS: Readonly<Record<ModelProfile, WorkerId>> = Object.freeze({
  LOW: "worker-1",
  MEDIUM: "worker-2",
  HIGH: "worker-3",
});

export const DEFAULT_CODEX_MODELS: Readonly<Record<ModelProfile, string>> = Object.freeze({
  LOW: "gpt-5.6-luna",
  MEDIUM: "gpt-5.6-terra",
  HIGH: "gpt-5.6-sol",
});

export type RiskRouteMetadata = Readonly<{
  strategy: "risk-model";
  root_task_id: string;
  stage: "single";
  stage_index: 1;
  total_stages: 1;
  risk_level: RiskLevel;
  risk_factors: readonly string[];
  model_profile: ModelProfile;
}>;

export type RiskAssessment = Readonly<{
  level: RiskLevel;
  factors: readonly string[];
  score: number;
}>;

type RiskRouteStageDefinition = Readonly<{
  id: string;
  stage: "single";
  mode: TaskMode;
  model_profile: ModelProfile;
}>;

export type RiskRoutePlan = Readonly<{
  assessment: RiskAssessment;
  stages: readonly RiskRouteStageDefinition[];
}>;

const LEVEL_ORDER: Readonly<Record<RiskLevel, number>> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  CRITICAL: 3,
};

const FACTOR_WEIGHTS: Readonly<Record<string, number>> = {
  security_boundary: 3,
  credential_boundary: 3,
  database_migration: 3,
  project_isolation: 3,
  restore_recovery: 3,
  production_release: 3,
  external_side_effect: 2,
  concurrency_state: 2,
  shared_contract: 2,
  coordination_protocol: 2,
  wide_write_scope: 1,
};

const HARD_RISK_FACTORS = new Set([
  "security_boundary",
  "credential_boundary",
  "database_migration",
  "project_isolation",
  "restore_recovery",
  "production_release",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return typeof value === "string" && (RISK_LEVELS as readonly string[]).includes(value);
}

function isModelProfile(value: unknown): value is ModelProfile {
  return typeof value === "string" && (MODEL_PROFILES as readonly string[]).includes(value);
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
    throw new Error("task.risk.level must be AUTO, LOW, MEDIUM, HIGH, or CRITICAL");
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

function levelFromScore(score: number): RiskLevel {
  if (score >= 7) return "CRITICAL";
  if (score >= 4) return "HIGH";
  if (score >= 2) return "MEDIUM";
  return "LOW";
}

function maxLevel(left: RiskLevel, right: RiskLevel): RiskLevel {
  return LEVEL_ORDER[left] >= LEVEL_ORDER[right] ? left : right;
}

export function modelProfileForRisk(level: RiskLevel): ModelProfile {
  if (level === "LOW") return "LOW";
  if (level === "MEDIUM") return "MEDIUM";
  return "HIGH";
}

export function classifyTaskRisk(taskInput: TaskDefinition): RiskAssessment {
  const task = validateTaskDefinition(taskInput);
  const explicit = readExplicitRisk(task);
  const factors = [...new Set([...explicit.factors, ...inferFactors(task)])].sort();
  const score = factors.reduce(
    (total, factor) => total + (FACTOR_WEIGHTS[factor] ?? 1),
    0,
  );
  const hardFactorCount = factors.filter((factor) =>
    HARD_RISK_FACTORS.has(factor),
  ).length;

  let level = levelFromScore(score);
  if (hardFactorCount >= 2) level = "CRITICAL";
  else if (hardFactorCount === 1) level = maxLevel(level, "HIGH");
  if (explicit.level !== "AUTO") level = maxLevel(level, explicit.level);

  return Object.freeze({
    level,
    factors: Object.freeze(factors),
    score,
  });
}

export function buildRiskRoutePlan(taskInput: TaskDefinition): RiskRoutePlan {
  const task = validateTaskDefinition(taskInput);
  const assessment = classifyTaskRisk(task);
  const modelProfile = modelProfileForRisk(assessment.level);
  return Object.freeze({
    assessment,
    stages: Object.freeze([
      Object.freeze({
        id: task.id,
        stage: "single" as const,
        mode: task.mode,
        model_profile: modelProfile,
      }),
    ]),
  });
}

export function materializeRiskRoute(
  taskInput: TaskDefinition,
): readonly TaskDefinition[] {
  const task = validateTaskDefinition(taskInput);
  const plan = buildRiskRoutePlan(task);
  const modelProfile = plan.stages[0].model_profile;
  const metadata: RiskRouteMetadata = Object.freeze({
    strategy: "risk-model",
    root_task_id: task.id,
    stage: "single",
    stage_index: 1,
    total_stages: 1,
    risk_level: plan.assessment.level,
    risk_factors: plan.assessment.factors,
    model_profile: modelProfile,
  });

  return Object.freeze([
    validateTaskDefinition({
      ...task,
      risk: {
        level: plan.assessment.level,
        factors: plan.assessment.factors,
      },
      routing: metadata,
      context: [
        ...task.context,
        `Risk model route level=${plan.assessment.level} profile=${modelProfile}`,
      ],
    }),
  ]);
}

export function readRiskRouteMetadata(
  definition: TaskDefinition,
): RiskRouteMetadata | null {
  const raw = definition.routing;
  if (!isRecord(raw) || raw.strategy !== "risk-model") return null;
  if (
    typeof raw.root_task_id !== "string" ||
    raw.stage !== "single" ||
    raw.stage_index !== 1 ||
    raw.total_stages !== 1 ||
    !isRiskLevel(raw.risk_level) ||
    !Array.isArray(raw.risk_factors) ||
    !raw.risk_factors.every((factor) => typeof factor === "string") ||
    !isModelProfile(raw.model_profile)
  ) {
    throw new Error("task.routing risk-model metadata is invalid");
  }

  return Object.freeze({
    strategy: "risk-model",
    root_task_id: raw.root_task_id,
    stage: "single",
    stage_index: 1,
    total_stages: 1,
    risk_level: raw.risk_level,
    risk_factors: Object.freeze([...raw.risk_factors] as string[]),
    model_profile: raw.model_profile,
  });
}

export function selectWorkerForRiskStage(
  state: CoordinationState,
  definition: TaskDefinition,
): WorkerId | null {
  const metadata = readRiskRouteMetadata(definition);
  if (metadata === null) return null;
  const workerId = MODEL_PROFILE_WORKERS[metadata.model_profile];
  return state.workers[workerId].status === "IDLE" ? workerId : null;
}

export function formatRiskRoute(
  definitions: readonly TaskDefinition[],
): string {
  if (definitions.length !== 1) return "risk model route: invalid";
  const metadata = readRiskRouteMetadata(definitions[0]);
  if (metadata === null) return "risk model route: missing";
  return `risk=${metadata.risk_level} model_profile=${metadata.model_profile} worker=${MODEL_PROFILE_WORKERS[metadata.model_profile]}`;
}

import {
  WORKER_IDS,
  validateTaskDefinition,
  type CoordinationState,
  type TaskDefinition,
  type TaskMode,
  type TaskRecord,
  type WorkerId,
} from "./coordination-lib.js";

export const RISK_LEVELS = Object.freeze([
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const);

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type RiskStage = "implement" | "review" | "verify" | "single";

export type RiskRouteMetadata = Readonly<{
  strategy: "risk-based";
  root_task_id: string;
  stage: RiskStage;
  stage_index: number;
  total_stages: number;
  risk_level: RiskLevel;
  risk_factors: readonly string[];
}>;

export type RiskAssessment = Readonly<{
  level: RiskLevel;
  factors: readonly string[];
  score: number;
}>;

type RiskRouteStageDefinition = Readonly<{
  id: string;
  stage: RiskStage;
  mode: TaskMode;
}>;

export type RiskRoutePlan = Readonly<{
  assessment: RiskAssessment;
  stages: readonly RiskRouteStageDefinition[];
}>;

type RoutedTaskRecord = TaskRecord & Readonly<{
  completed_worker?: WorkerId | null;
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

function isWorkerId(value: unknown): value is WorkerId {
  return typeof value === "string" && (WORKER_IDS as readonly string[]).includes(value);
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

function routeStage(
  id: string,
  stage: RiskStage,
  mode: TaskMode,
): RiskRouteStageDefinition {
  return Object.freeze({ id, stage, mode });
}

function freezeStages(
  stages: readonly RiskRouteStageDefinition[],
): readonly RiskRouteStageDefinition[] {
  return Object.freeze([...stages]);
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

  if (task.mode !== "implement") {
    level = explicit.level === "AUTO" ? "LOW" : explicit.level;
  }

  return Object.freeze({
    level,
    factors: Object.freeze(factors),
    score,
  });
}

export function buildRiskRoutePlan(taskInput: TaskDefinition): RiskRoutePlan {
  const task = validateTaskDefinition(taskInput);
  const assessment = classifyTaskRisk(task);

  if (task.mode !== "implement") {
    return Object.freeze({
      assessment,
      stages: freezeStages([routeStage(task.id, "single", task.mode)]),
    });
  }

  if (assessment.level === "LOW") {
    return Object.freeze({
      assessment,
      stages: freezeStages([routeStage(task.id, "implement", "implement")]),
    });
  }

  if (assessment.level === "MEDIUM") {
    return Object.freeze({
      assessment,
      stages: freezeStages([
        routeStage(`${task.id}.implement`, "implement", "implement"),
        routeStage(task.id, "verify", "verify"),
      ]),
    });
  }

  return Object.freeze({
    assessment,
    stages: freezeStages([
      routeStage(`${task.id}.implement`, "implement", "implement"),
      routeStage(`${task.id}.review`, "review", "review"),
      routeStage(task.id, "verify", "verify"),
    ]),
  });
}

function stageGoal(task: TaskDefinition, stage: RiskStage): string {
  if (stage === "review") {
    return `Independently review the implementation for: ${task.goal}`;
  }
  if (stage === "verify") {
    return `Independently verify the acceptance criteria for: ${task.goal}`;
  }
  return task.goal;
}

function stageConstraints(task: TaskDefinition, stage: RiskStage): string[] {
  const constraints = [...task.constraints];
  if (stage === "review") {
    constraints.push(
      "Do not modify the repository; report defects, regressions, and unresolved risks only.",
    );
  }
  if (stage === "verify") {
    constraints.push(
      "Do not modify the repository; independently execute the required validation and report results.",
    );
  }
  return constraints;
}

export function materializeRiskRoute(
  taskInput: TaskDefinition,
): readonly TaskDefinition[] {
  const task = validateTaskDefinition(taskInput);
  const plan = buildRiskRoutePlan(task);
  const readScope = [...new Set([...task.read_scope, ...task.write_scope])].sort();

  return Object.freeze(
    plan.stages.map((stage, index) => {
      const previousStage = plan.stages[index - 1];
      const metadata: RiskRouteMetadata = Object.freeze({
        strategy: "risk-based",
        root_task_id: task.id,
        stage: stage.stage,
        stage_index: index + 1,
        total_stages: plan.stages.length,
        risk_level: plan.assessment.level,
        risk_factors: plan.assessment.factors,
      });

      return validateTaskDefinition({
        ...task,
        id: stage.id,
        mode: stage.mode,
        goal: stageGoal(task, stage.stage),
        acceptance_criteria:
          stage.stage === "review"
            ? [
                ...task.acceptance_criteria,
                "No unresolved blocking finding remains after independent review.",
              ]
            : task.acceptance_criteria,
        dependencies:
          previousStage === undefined ? task.dependencies : [previousStage.id],
        validation: stage.stage === "review" ? [] : task.validation,
        context: [
          ...task.context,
          `Risk route root=${task.id} level=${plan.assessment.level} stage=${stage.stage}`,
        ],
        constraints: stageConstraints(task, stage.stage),
        read_scope: stage.mode === "implement" ? task.read_scope : readScope,
        write_scope: stage.mode === "implement" ? task.write_scope : [],
        risk: {
          level: plan.assessment.level,
          factors: plan.assessment.factors,
        },
        routing: metadata,
      });
    }),
  );
}

export function readRiskRouteMetadata(
  definition: TaskDefinition,
): RiskRouteMetadata | null {
  const raw = definition.routing;
  if (!isRecord(raw) || raw.strategy !== "risk-based") return null;
  if (
    typeof raw.root_task_id !== "string" ||
    !["implement", "review", "verify", "single"].includes(String(raw.stage)) ||
    !Number.isSafeInteger(raw.stage_index) ||
    !Number.isSafeInteger(raw.total_stages) ||
    Number(raw.stage_index) < 1 ||
    Number(raw.total_stages) < Number(raw.stage_index) ||
    !isRiskLevel(raw.risk_level) ||
    !Array.isArray(raw.risk_factors) ||
    !raw.risk_factors.every((factor) => typeof factor === "string")
  ) {
    throw new Error("task.routing risk metadata is invalid");
  }

  return Object.freeze({
    strategy: "risk-based",
    root_task_id: raw.root_task_id,
    stage: raw.stage as RiskStage,
    stage_index: Number(raw.stage_index),
    total_stages: Number(raw.total_stages),
    risk_level: raw.risk_level,
    risk_factors: Object.freeze([...raw.risk_factors] as string[]),
  });
}

function completedWorker(task: TaskRecord): WorkerId | null {
  const value = (task as RoutedTaskRecord).completed_worker;
  return isWorkerId(value) ? value : null;
}

function routeWorkers(
  state: CoordinationState,
  rootTaskId: string,
): Set<WorkerId> {
  const workers = new Set<WorkerId>();
  for (const task of Object.values(state.tasks)) {
    const metadata = readRiskRouteMetadata(task.definition);
    if (metadata?.root_task_id !== rootTaskId) continue;
    if (isWorkerId(task.assigned_worker)) workers.add(task.assigned_worker);
    const completed = completedWorker(task);
    if (completed !== null) workers.add(completed);
  }
  return workers;
}

function assignmentCount(
  state: CoordinationState,
  workerId: WorkerId,
): number {
  let count = 0;
  for (const task of Object.values(state.tasks)) {
    if (task.assigned_worker === workerId || completedWorker(task) === workerId) {
      count += 1;
    }
  }
  return count;
}

export function selectWorkerForRiskStage(
  state: CoordinationState,
  definition: TaskDefinition,
): WorkerId | null {
  const metadata = readRiskRouteMetadata(definition);
  const idleWorkers = WORKER_IDS.filter(
    (workerId) => state.workers[workerId].status === "IDLE",
  );
  if (idleWorkers.length === 0) return null;

  const usedWorkers =
    metadata === null
      ? new Set<WorkerId>()
      : routeWorkers(state, metadata.root_task_id);
  const candidates = idleWorkers.filter((workerId) => !usedWorkers.has(workerId));
  if (metadata !== null && metadata.stage_index > 1 && candidates.length === 0) {
    return null;
  }

  const pool = candidates.length > 0 ? candidates : idleWorkers;
  return [...pool].sort((left, right) => {
    const countDelta =
      assignmentCount(state, left) - assignmentCount(state, right);
    return countDelta === 0 ? left.localeCompare(right) : countDelta;
  })[0] ?? null;
}

export function findNextReadyRiskStage(
  state: CoordinationState,
  rootTaskId: string,
): TaskRecord | null {
  const candidates = Object.values(state.tasks)
    .filter((task) => {
      const metadata = readRiskRouteMetadata(task.definition);
      return (
        metadata?.root_task_id === rootTaskId &&
        task.status === "READY" &&
        task.definition.dependencies.every(
          (dependency) => state.tasks[dependency]?.status === "ACCEPTED",
        )
      );
    })
    .sort((left, right) => {
      const leftMetadata = readRiskRouteMetadata(left.definition);
      const rightMetadata = readRiskRouteMetadata(right.definition);
      return (
        (leftMetadata?.stage_index ?? 0) -
        (rightMetadata?.stage_index ?? 0)
      );
    });

  return candidates[0] ?? null;
}

export function formatRiskRoute(
  definitions: readonly TaskDefinition[],
): string {
  if (definitions.length === 0) return "risk route: empty";
  const metadata = readRiskRouteMetadata(definitions[0]);
  if (metadata === null) return "risk route: unavailable";
  return `risk=${metadata.risk_level} factors=${metadata.risk_factors.join(",") || "none"} stages=${definitions
    .map(
      (definition) =>
        readRiskRouteMetadata(definition)?.stage ?? definition.mode,
    )
    .join("->")}`;
}

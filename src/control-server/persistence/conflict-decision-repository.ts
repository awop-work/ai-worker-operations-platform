import type { Prisma, PrismaClient } from "@prisma/client";

import {
  validateConflictDecisionWithSnapshotIntegrity,
  type ConflictDecision,
  type ConflictDecisionResult,
} from "@/src/control-server/conflict/conflict-decision.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";
import {
  assertCurrentGeneration,
  GenerationFenceError,
} from "./generation-fence.js";
import {
  assertProjectContext,
  requireProjectContext,
  type ProjectContext,
} from "./project-context.js";
import { parseProjectId, parseTaskId, type ProjectId, type TaskId } from "@/src/awop-protocol/contracts";

export const CONFLICT_DECISION_REPOSITORY_INPUT_INVALID_CODE =
  "CONFLICT_DECISION_REPOSITORY_INPUT_INVALID" as const;
export const CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const CONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "CONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE" as const;
export const CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION" as const;

export type ConflictDecisionRepositoryErrorCode =
  | typeof CONFLICT_DECISION_REPOSITORY_INPUT_INVALID_CODE
  | typeof CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof CONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type ConflictDecisionRepositoryField =
  | "projectContext"
  | "decision"
  | "inputSnapshot"
  | "restoreGeneration"
  | "conflictDecisionId"
  | "taskId"
  | "result"
  | "actorId";

const ERROR_MESSAGES: Readonly<Record<ConflictDecisionRepositoryErrorCode, string>> = {
  [CONFLICT_DECISION_REPOSITORY_INPUT_INVALID_CODE]: "Invalid Conflict Decision repository input.",
  [CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]: "Conflict Decision project scope rejected.",
  [CONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE_CODE]: "Conflict Decision repository is unavailable.",
  [CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE]: "Conflict Decision persistence invariant violated.",
};

export class ConflictDecisionRepositoryError extends Error {
  constructor(
    readonly code: ConflictDecisionRepositoryErrorCode,
    readonly field?: ConflictDecisionRepositoryField,
  ) {
    super(
      code === CONFLICT_DECISION_REPOSITORY_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Conflict Decision repository input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.name = "ConflictDecisionRepositoryError";
  }
}

export type ConflictDecisionCreateInput = Readonly<{
  projectContext: unknown;
  /** Server-owned actor identity; never read from the nested Decision. */
  actorId?: unknown;
  decision?: unknown;
  conflictDecision?: unknown;
  inputSnapshot?: unknown;
  snapshot?: unknown;
  restoreGeneration?: unknown;
  [key: string]: unknown;
}>;

export type ConflictDecisionReadInput = Readonly<{
  projectContext: unknown;
  conflictDecisionId: unknown;
}>;

export type ConflictDecisionListInput = Readonly<{
  projectContext: unknown;
  taskId?: unknown;
  result?: unknown;
}>;

export type ConflictDecisionRecord = Readonly<
  ConflictDecision & {
    taskId: TaskId;
    inputSnapshot: ConflictSnapshot;
    restoreGeneration: bigint;
    createdAt: Date;
    updatedAt: Date;
  }
>;

export interface ConflictDecisionRepositoryPort {
  create(input: ConflictDecisionCreateInput): Promise<ConflictDecisionRecord>;
  read(input: ConflictDecisionReadInput): Promise<ConflictDecisionRecord | null>;
  list(input: ConflictDecisionListInput): Promise<readonly ConflictDecisionRecord[]>;
  findBySnapshot(input: Readonly<{ projectContext: unknown; inputSnapshotId: unknown }>): Promise<ConflictDecisionRecord | null>;
}

type TransactionRunner = <T>(operation: (transaction: Prisma.TransactionClient) => Promise<T>) => Promise<T>;
type DecisionRow = Readonly<{
  conflictDecisionId: string;
  projectId: string;
  taskId: string;
  schemaVersion: number;
  result: string;
  reason: string;
  releaseCondition: string;
  evidence: unknown;
  conflictingTaskIds: unknown;
  targetNodeIds: unknown;
  decidedBy: string;
  decidedAt: Date;
  inputSnapshotId: string;
  inputSnapshotHash: string;
  inputSnapshot: unknown;
  restoreGeneration: bigint;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;
type DecisionCreateData = Readonly<Record<string, unknown>>;
type DecisionWhere = Readonly<Record<string, unknown>>;
type DecisionClient = {
  conflictDecision: {
    create(input: { data: DecisionCreateData }): Promise<DecisionRow>;
    findUnique(input: { where: DecisionWhere }): Promise<DecisionRow | null>;
    findMany(input: { where: DecisionWhere; orderBy: unknown }): Promise<readonly DecisionRow[]>;
  };
};

function decisionClient(transaction: Prisma.TransactionClient): DecisionClient {
  return transaction as unknown as DecisionClient;
}

function failInput(field?: ConflictDecisionRepositoryField): never {
  throw new ConflictDecisionRepositoryError(CONFLICT_DECISION_REPOSITORY_INPUT_INVALID_CODE, field);
}

function failScope(): never {
  throw new ConflictDecisionRepositoryError(CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE);
}

function failStore(): never {
  throw new ConflictDecisionRepositoryError(CONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE_CODE);
}

function failInvariant(): never {
  throw new ConflictDecisionRepositoryError(CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function opaque(value: unknown, field: ConflictDecisionRepositoryField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
  }
  return value;
}

function projectContext(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    return failScope();
  }
}

function readProjectId(context: unknown): ProjectId {
  try {
    return projectContext(context).projectId;
  } catch (error: unknown) {
    if (error instanceof ConflictDecisionRepositoryError) throw error;
    return failScope();
  }
}

function restoreGeneration(value: unknown): bigint {
  if (typeof value === "bigint" && value >= 0n) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (typeof value === "string" && /^[0-9]+$/u.test(value)) {
    try {
      return BigInt(value);
    } catch {
      return failInput("restoreGeneration");
    }
  }
  return failInput("restoreGeneration");
}

function jsonForPrisma(value: unknown): Prisma.InputJsonValue {
  if (value === null) return null as unknown as Prisma.InputJsonValue;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => jsonForPrisma(item));
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, jsonForPrisma(item)]),
    ) as Prisma.InputJsonObject;
  }
  return failInput("decision");
}

function assertDecisionReferenceBinding(
  decision: ConflictDecision,
  snapshot: ConflictSnapshot,
  onFailure: () => never,
): void {
  const input = snapshot.input;
  const currentTaskIds = new Set<string>([
    snapshot.taskId,
    input.taskContractVersion.taskId,
  ]);
  const taskIds = new Set<string>([
    ...input.taskImpacts.map((impact) => impact.taskId),
    ...input.relatedTasks.map((task) => task.taskId),
    ...input.dependencies.flatMap((dependency) => [
      dependency.taskId,
      dependency.dependencyTaskId,
    ]),
    ...input.claims.map((claim) => claim.taskId),
    ...input.reservations.map((reservation) => reservation.taskId),
  ]);
  for (const taskId of currentTaskIds) taskIds.delete(taskId);
  if (
    decision.conflictingTaskIds.some(
      (taskId) => currentTaskIds.has(taskId) || !taskIds.has(taskId),
    )
  ) {
    return onFailure();
  }

  const mapNodeIds = new Set(
    input.taskImpacts.map((impact) => impact.mapNodeId),
  );
  if (decision.targetNodeIds.some((nodeId) => !mapNodeIds.has(nodeId))) {
    return onFailure();
  }
}

function decisionCandidate(input: ConflictDecisionCreateInput): Record<string, unknown> {
  const nested = input.decision ?? input.conflictDecision;
  if (isRecord(nested)) return { ...nested };
  const candidate: Record<string, unknown> = { ...input };
  delete candidate.projectContext;
  delete candidate.decision;
  delete candidate.conflictDecision;
  delete candidate.inputSnapshot;
  delete candidate.snapshot;
  delete candidate.restoreGeneration;
  return candidate;
}

function snapshotCandidate(input: ConflictDecisionCreateInput, decision: Record<string, unknown>): unknown {
  return input.inputSnapshot ?? input.snapshot ?? decision.inputSnapshot;
}

async function normalizeCreateInput(input: ConflictDecisionCreateInput): Promise<{
  context: ProjectContext;
  decision: ConflictDecision;
  snapshot: ConflictSnapshot;
  restoreGeneration: bigint;
  actorId: string;
}> {
  if (!isRecord(input)) return failInput();
  const snapshot = snapshotCandidate(input, decisionCandidate(input));
  if (snapshot === undefined) return failInput("inputSnapshot");
  const context = projectContext(input.projectContext);
  const candidate = decisionCandidate(input);
  let decision: ConflictDecision;
  try {
    decision = await validateConflictDecisionWithSnapshotIntegrity(candidate, snapshot);
  } catch (error: unknown) {
    if (error instanceof ConflictDecisionRepositoryError) throw error;
    return failInput("decision");
  }
  try {
    assertProjectContext(context, decision.projectId);
  } catch {
    return failScope();
  }
  const actorId = opaque(input.actorId, "actorId");
  if (decision.decidedBy !== actorId) return failInput("decision");
  assertDecisionReferenceBinding(decision, snapshot as ConflictSnapshot, () =>
    failInput("decision"),
  );
  const generation = input.restoreGeneration ?? candidate.restoreGeneration;
  return {
    context,
    decision,
    snapshot: snapshot as ConflictSnapshot,
    restoreGeneration: restoreGeneration(generation),
    actorId,
  };
}

async function toRecord(
  row: DecisionRow,
  expectedProjectId: ProjectId,
): Promise<ConflictDecisionRecord> {
  if (row.projectId !== expectedProjectId) return failScope();
  let projectId: ProjectId;
  let taskId;
  try {
    projectId = parseProjectId(row.projectId);
    taskId = parseTaskId(row.taskId);
  } catch {
    return failInvariant();
  }
  const snapshotValue = row.inputSnapshot as unknown;
  let decision: ConflictDecision;
  try {
    decision = await validateConflictDecisionWithSnapshotIntegrity(
      {
        schemaVersion: row.schemaVersion,
        conflictDecisionId: row.conflictDecisionId,
        projectId,
        result: row.result,
        reason: row.reason,
        releaseCondition: row.releaseCondition,
        evidence: row.evidence,
        conflictingTaskIds: row.conflictingTaskIds,
        targetNodeIds: row.targetNodeIds,
        decidedBy: row.decidedBy,
        decidedAt: row.decidedAt,
        inputSnapshotId: row.inputSnapshotId,
        inputSnapshotHash: row.inputSnapshotHash,
        version: row.version,
      },
      snapshotValue,
    );
  } catch {
    return failInvariant();
  }
  // The integrity validator above establishes the complete Snapshot shape.
  const snapshot = snapshotValue as ConflictSnapshot;
  if (
    decision.projectId !== projectId ||
    taskId !== snapshot.taskId ||
    !decision.conflictingTaskIds.every((id) => typeof id === "string")
  ) {
    return failInvariant();
  }
  assertDecisionReferenceBinding(decision, snapshot, () => failInvariant());
  let durableGeneration: bigint;
  try {
    durableGeneration = restoreGeneration(row.restoreGeneration);
  } catch {
    return failInvariant();
  }
  return Object.freeze({
    ...decision,
    projectId,
    taskId,
    inputSnapshot: snapshot as ConflictSnapshot,
    restoreGeneration: durableGeneration,
    createdAt: new Date(row.createdAt.getTime()),
    updatedAt: new Date(row.updatedAt.getTime()),
  });
}

function rethrow(error: unknown): never {
  if (error instanceof ConflictDecisionRepositoryError) throw error;
  if (error instanceof GenerationFenceError) throw error;
  return failStore();
}

export class ConflictDecisionRepository implements ConflictDecisionRepositoryPort {
  private readonly runInTransaction!: TransactionRunner;

  constructor(client: PrismaClient | Prisma.TransactionClient, transactionRunner?: TransactionRunner) {
    if (transactionRunner !== undefined) {
      this.runInTransaction = transactionRunner;
      return;
    }
    if (!("$transaction" in client)) return failStore();
    this.runInTransaction = <T>(operation: (transaction: Prisma.TransactionClient) => Promise<T>) =>
      client.$transaction(operation, { isolationLevel: "Serializable" });
  }

  async create(input: ConflictDecisionCreateInput): Promise<ConflictDecisionRecord> {
    const prepared = await normalizeCreateInput(input);
    try {
      const row = await this.runInTransaction(async (transaction) => {
        const fence = await assertCurrentGeneration(
          transaction,
          prepared.restoreGeneration,
        );
        return decisionClient(transaction).conflictDecision.create({
          data: {
            conflictDecisionId: prepared.decision.conflictDecisionId,
            projectId: prepared.context.projectId,
            taskId: prepared.snapshot.input.taskContractVersion.taskId,
            schemaVersion: prepared.decision.schemaVersion,
            result: prepared.decision.result,
            reason: prepared.decision.reason,
            releaseCondition: prepared.decision.releaseCondition,
            evidence: jsonForPrisma(prepared.decision.evidence),
            conflictingTaskIds: jsonForPrisma(prepared.decision.conflictingTaskIds),
            targetNodeIds: jsonForPrisma(prepared.decision.targetNodeIds),
            decidedBy: prepared.actorId,
            decidedAt: prepared.decision.decidedAt,
            inputSnapshotId: prepared.decision.inputSnapshotId,
            inputSnapshotHash: prepared.decision.inputSnapshotHash,
            inputSnapshot: jsonForPrisma(prepared.snapshot),
            restoreGeneration: BigInt(fence.generation),
            version: prepared.decision.version,
          },
        });
      });
      return await toRecord(row, prepared.context.projectId);
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async read(input: ConflictDecisionReadInput): Promise<ConflictDecisionRecord | null> {
    const projectId = readProjectId(input.projectContext);
    const conflictDecisionId = opaque(input.conflictDecisionId, "conflictDecisionId");
    try {
      const row = await this.runInTransaction((transaction) =>
        decisionClient(transaction).conflictDecision.findUnique({
          // The composite lookup intentionally makes a missing Decision and a
          // Decision owned by another Project the same external result.
          where: {
            projectId_conflictDecisionId: { projectId, conflictDecisionId },
          },
        }),
      );
      if (row === null) return null;
      return await toRecord(row, projectId);
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async findBySnapshot(input: Readonly<{ projectContext: unknown; inputSnapshotId: unknown }>): Promise<ConflictDecisionRecord | null> {
    const projectId = readProjectId(input.projectContext);
    const inputSnapshotId = opaque(input.inputSnapshotId, "conflictDecisionId");
    try {
      const row = await this.runInTransaction((transaction) =>
        decisionClient(transaction).conflictDecision.findUnique({
          where: { projectId_inputSnapshotId: { projectId, inputSnapshotId } },
        }),
      );
      return row === null ? null : await toRecord(row, projectId);
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async list(input: ConflictDecisionListInput): Promise<readonly ConflictDecisionRecord[]> {
    const projectId = readProjectId(input.projectContext);
    const where: DecisionWhere = { projectId };
    if (input.taskId !== undefined) {
      try {
      (where as Record<string, unknown>).taskId = parseTaskId(input.taskId);
      } catch {
        return failInput("taskId");
      }
    }
    if (input.result !== undefined) {
      if (typeof input.result !== "string" || !["NO_CONFLICT", "DEPENDENCY", "WAITING_FOR_TURN", "CONFIRMED_CONFLICT", "NEEDS_HUMAN_DECISION"].includes(input.result)) {
        return failInput("result");
      }
      (where as Record<string, unknown>).result = input.result as ConflictDecisionResult;
    }
    try {
      const rows = await this.runInTransaction((transaction) =>
        decisionClient(transaction).conflictDecision.findMany({
          where,
          orderBy: [{ decidedAt: "asc" }, { conflictDecisionId: "asc" }],
        }),
      );
      return Object.freeze(await Promise.all(rows.map((row) => toRecord(row, projectId))));
    } catch (error: unknown) {
      return rethrow(error);
    }
  }
}

export function createConflictDecisionRepository(client: PrismaClient): ConflictDecisionRepository {
  return new ConflictDecisionRepository(client);
}

export function createTransactionBoundConflictDecisionRepository(
  transaction: Prisma.TransactionClient,
): ConflictDecisionRepository {
  return new ConflictDecisionRepository(transaction, async (operation) => operation(transaction));
}

export { ConflictDecisionRepository as PrismaConflictDecisionRepository };

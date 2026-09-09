import {
  Prisma,
  type PrismaClient,
} from "@prisma/client";

import {
  CONFLICT_INPUT_PROJECT_SCOPE_CODE,
  ConflictInputValidationError,
  createConflictDecisionIdentity,
  validateConflictInputScope,
  type ConflictAnalysisScope,
  type ConflictDecisionIdentity,
  type ConflictInput,
  type ConflictInputHash,
  type JsonValue,
} from "@/src/control-server/conflict/conflict-input.js";
import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const CONFLICT_SNAPSHOT_INVALID_REQUEST_CODE =
  "CONFLICT_SNAPSHOT_INVALID_REQUEST" as const;
export const CONFLICT_SNAPSHOT_PROJECT_SCOPE_CODE =
  "CONFLICT_SNAPSHOT_PROJECT_SCOPE_VIOLATION" as const;
export const CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE =
  "CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING" as const;
export const CONFLICT_SNAPSHOT_READ_FAILED_CODE =
  "CONFLICT_SNAPSHOT_READ_FAILED" as const;
export const CONFLICT_SNAPSHOT_REFERENCE_MISSING_CODE =
  "CONFLICT_SNAPSHOT_REFERENCE_MISSING" as const;
export const CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE =
  "CONFLICT_SNAPSHOT_REFERENCE_DELETED" as const;
export const CONFLICT_SNAPSHOT_RELATION_INTEGRITY_CODE =
  "CONFLICT_SNAPSHOT_RELATION_INTEGRITY_VIOLATION" as const;

export type ConflictSnapshotReadErrorCode =
  | typeof CONFLICT_SNAPSHOT_INVALID_REQUEST_CODE
  | typeof CONFLICT_SNAPSHOT_PROJECT_SCOPE_CODE
  | typeof CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE
  | typeof CONFLICT_SNAPSHOT_READ_FAILED_CODE
  | typeof CONFLICT_SNAPSHOT_REFERENCE_MISSING_CODE
  | typeof CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE
  | typeof CONFLICT_SNAPSHOT_RELATION_INTEGRITY_CODE;

export type ConflictSnapshotReadField =
  | "projectId"
  | "taskId"
  | "project"
  | "task"
  | "repository"
  | "mapNode"
  | "mapVersion"
  | "taskImpact"
  | "taskContractVersion"
  | "repositories"
  | "taskImpacts"
  | "mapVersions"
  | "relatedTasks"
  | "dependencies"
  | "queue"
  | "queueEntry"
  | "claims"
  | "claim"
  | "reservations"
  | "reservation"
  | "contractVersion"
  | "evidence";

const ERROR_MESSAGES: Readonly<
  Record<ConflictSnapshotReadErrorCode, string>
> = {
  [CONFLICT_SNAPSHOT_INVALID_REQUEST_CODE]:
    "Conflict snapshot request is invalid.",
  [CONFLICT_SNAPSHOT_PROJECT_SCOPE_CODE]:
    "Conflict snapshot project scope is invalid.",
  [CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE]:
    "Conflict snapshot required version is missing.",
  [CONFLICT_SNAPSHOT_READ_FAILED_CODE]:
    "Conflict snapshot read failed.",
  [CONFLICT_SNAPSHOT_REFERENCE_MISSING_CODE]:
    "Conflict snapshot reference is missing.",
  [CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE]:
    "Conflict snapshot reference is no longer active.",
  [CONFLICT_SNAPSHOT_RELATION_INTEGRITY_CODE]:
    "Conflict snapshot reference relation is invalid.",
};

/** Snapshot errors intentionally never include database values or IDs. */
export class ConflictSnapshotReadError extends Error {
  constructor(
    readonly code: ConflictSnapshotReadErrorCode,
    readonly field?: ConflictSnapshotReadField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ConflictSnapshotReadError";
  }
}

export type ConflictSnapshotReadRequest = Readonly<{
  projectId: unknown;
  taskId: unknown;
}>;

export type ConflictSnapshotReferenceKind =
  | "PROJECT"
  | "TASK"
  | "TASK_DEPENDENCY"
  | "QUEUE_ENTRY"
  | "CLAIM"
  | "RESERVATION"
  | "REPOSITORY"
  | "CONTRACT_VERSION"
  | "MAP_VERSION"
  | "TASK_IMPACT"
  | "EVIDENCE";

export type ConflictSnapshotReference = Readonly<{
  projectId: ProjectId;
  kind: ConflictSnapshotReferenceKind;
  referenceId: string;
  revision: number;
}>;

export type ConflictSnapshot = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  input: ConflictInput;
  inputHash: ConflictInputHash;
  decisionIdentity: ConflictDecisionIdentity;
  references: readonly ConflictSnapshotReference[];
}>;

export type ConflictSnapshotComparison = Readonly<{
  changed: boolean;
  changedReferences: readonly ConflictSnapshotReference[];
  missingReferences: readonly ConflictSnapshotReference[];
}>;

type SnapshotTransaction = Prisma.TransactionClient;
type TaskRow = Readonly<{
  taskId: string;
  projectId: string;
  taskPlanId: string;
  version: number;
}>;

function invalidRequest(field: "projectId" | "taskId"): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_INVALID_REQUEST_CODE,
    field,
  );
}

function requiredVersion(field: ConflictSnapshotReadField): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE,
    field,
  );
}

function projectScope(field: ConflictSnapshotReadField): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_PROJECT_SCOPE_CODE,
    field,
  );
}

function missingReference(field: ConflictSnapshotReadField): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_REFERENCE_MISSING_CODE,
    field,
  );
}

function deletedReference(field: ConflictSnapshotReadField): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE,
    field,
  );
}

function relationIntegrity(field: ConflictSnapshotReadField): never {
  throw new ConflictSnapshotReadError(
    CONFLICT_SNAPSHOT_RELATION_INTEGRITY_CODE,
    field,
  );
}

function readIds(request: ConflictSnapshotReadRequest): {
  projectId: ProjectId;
  taskId: TaskId;
} {
  let projectId: ProjectId;
  let taskId: TaskId;
  try {
    projectId = parseProjectId(request.projectId);
  } catch {
    return invalidRequest("projectId");
  }
  try {
    taskId = parseTaskId(request.taskId);
  } catch {
    return invalidRequest("taskId");
  }
  return { projectId, taskId };
}

function assertProjectId(actual: string, expected: ProjectId): void {
  if (actual !== expected) projectScope("project");
}

function assertVersion(value: number, field: ConflictSnapshotReadField): number {
  if (!Number.isSafeInteger(value) || value < 0) return requiredVersion(field);
  return value;
}

function jsonValue(value: Prisma.JsonValue, field: ConflictSnapshotReadField): JsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return requiredVersion(field);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => jsonValue(item, field));
  }
  return Object.fromEntries(
    (Object.entries(value) as Array<[string, Prisma.JsonValue]>).map(([key, item]) => [
      key,
      jsonValue(item, field),
    ]),
  );
}

function reference(
  projectId: ProjectId,
  kind: ConflictSnapshotReferenceKind,
  referenceId: string,
  revision: number,
): ConflictSnapshotReference {
  return Object.freeze({
    projectId,
    kind,
    referenceId,
    revision: assertVersion(revision, "task"),
  });
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return [...new Set(values)];
}

function scopePaths(value: Prisma.JsonValue, repositoryId: string): readonly string[] {
  if (!Array.isArray(value)) return ["*"];
  const paths = value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return [];
    const path = entry.path;
    const scopedRepositoryId = entry.repositoryId;
    return typeof path === "string" &&
      (scopedRepositoryId === undefined || scopedRepositoryId === repositoryId)
      ? [path]
      : [];
  });
  return paths.length === 0 ? ["*"] : uniqueStrings(paths);
}

function analysisScope(
  projectId: ProjectId,
  repositoryId: string,
  scope: Prisma.JsonValue,
): ConflictAnalysisScope {
  const paths = scopePaths(scope, repositoryId);
  return Object.freeze({
    projectId,
    repositoryId,
    mode: "INITIAL",
    kind: paths.length === 1 && paths[0] === "*" ? "REPOSITORY" : "CHANGED_PATHS",
    paths: Object.freeze(paths),
  });
}

function aggregateQueueRevision(versions: readonly number[]): number {
  return assertVersion(versions.reduce((current, version) => Math.max(current, version), 0), "queue");
}

function compareReferenceKey(referenceValue: ConflictSnapshotReference): string {
  return `${referenceValue.kind}:${referenceValue.referenceId}`;
}

function mapVersionNodeKey(mapVersionId: string, mapNodeId: string): string {
  return JSON.stringify([mapVersionId, mapNodeId]);
}

function freezeSnapshot(
  projectId: ProjectId,
  taskId: TaskId,
  input: ConflictInput,
  inputHash: ConflictInputHash,
  decisionIdentity: ConflictDecisionIdentity,
  references: readonly ConflictSnapshotReference[],
): ConflictSnapshot {
  return Object.freeze({
    projectId,
    taskId,
    input,
    inputHash,
    decisionIdentity,
    references: Object.freeze([...references]),
  });
}

function assertSnapshotProject(snapshot: ConflictSnapshot): void {
  if (snapshot.projectId !== snapshot.input.projectId) projectScope("project");
  for (const item of snapshot.references) {
    if (item.projectId !== snapshot.projectId) projectScope("project");
  }
}

/** Compare the immutable input and references captured by two Conflict snapshots. */
export function compareConflictSnapshots(
  before: ConflictSnapshot,
  after: ConflictSnapshot,
): ConflictSnapshotComparison {
  assertSnapshotProject(before);
  assertSnapshotProject(after);
  if (before.projectId !== after.projectId) projectScope("project");

  const afterByKey = new Map(
    after.references.map((item) => [compareReferenceKey(item), item]),
  );
  const beforeByKey = new Map(
    before.references.map((item) => [compareReferenceKey(item), item]),
  );
  const changedReferences: ConflictSnapshotReference[] = [];
  const missingReferences: ConflictSnapshotReference[] = [];

  for (const item of before.references) {
    const current = afterByKey.get(compareReferenceKey(item));
    if (current === undefined) {
      missingReferences.push(item);
    } else if (current.revision !== item.revision) {
      changedReferences.push(current);
    }
  }
  for (const item of after.references) {
    if (!beforeByKey.has(compareReferenceKey(item))) changedReferences.push(item);
  }
  const inputChanged = before.inputHash !== after.inputHash;
  return Object.freeze({
    changed: inputChanged || changedReferences.length > 0 || missingReferences.length > 0,
    changedReferences: Object.freeze(changedReferences),
    missingReferences: Object.freeze(missingReferences),
  });
}

function validateSnapshotInput(value: unknown): ConflictInput {
  try {
    return validateConflictInputScope(value);
  } catch (error: unknown) {
    if (!(error instanceof ConflictInputValidationError)) throw error;
    if (error.code === CONFLICT_INPUT_PROJECT_SCOPE_CODE) {
      return projectScope("project");
    }
    switch (error.field) {
      case "repositories":
      case "repositoryId":
        return relationIntegrity("repositories");
      case "mapVersions":
        return relationIntegrity("mapVersions");
      case "mapNodeId":
      case "mapKind":
      case "nodeKind":
      case "identityKey":
        return relationIntegrity("mapNode");
      case "dependencies":
      case "dependencyTaskId":
        return relationIntegrity("dependencies");
      case "evidenceRefs":
      case "evidenceId":
        return relationIntegrity("evidence");
      case "taskId":
        return relationIntegrity("task");
      default:
        return relationIntegrity("taskImpact");
    }
  }
}

async function readInTransaction(
  transaction: SnapshotTransaction,
  request: ConflictSnapshotReadRequest,
): Promise<ConflictSnapshot> {
  const { projectId, taskId } = readIds(request);
  const project = await transaction.project.findUnique({
    where: { projectId },
    select: { projectId: true, version: true },
  });
  if (project === null) return requiredVersion("project");
  assertProjectId(project.projectId, projectId);

  const task = await transaction.task.findUnique({
    where: { projectId_taskId: { projectId, taskId } },
    select: { taskId: true, projectId: true, taskPlanId: true, version: true },
  });
  if (task === null) return requiredVersion("task");
  assertProjectId(task.projectId, projectId);
  const taskRow: TaskRow = task;

  const [taskPlan, taskRepositories, taskImpacts, dependencies, queueEntries, claims, reservations] =
    await Promise.all([
      transaction.taskPlan.findUnique({
        where: { projectId_taskPlanId: { projectId, taskPlanId: taskRow.taskPlanId } },
        select: { projectId: true, approvedContractVersionId: true },
      }),
      transaction.taskRepository.findMany({
        where: { projectId, taskId },
        select: { projectId: true, repositoryId: true, baseCommitSha: true, scope: true },
        orderBy: { repositoryId: "asc" },
      }),
      transaction.taskImpact.findMany({
        where: { projectId, taskId },
        select: {
          projectId: true, taskImpactId: true, taskId: true,
          mapVersionId: true, mapNodeId: true, accessMode: true, operation: true,
          beforeState: true, afterState: true, evidenceId: true, updatedAt: true,
        },
        orderBy: { taskImpactId: "asc" },
      }),
      transaction.taskDependency.findMany({
        where: { projectId },
        select: { projectId: true, taskId: true, dependsOnTaskId: true, createdAt: true },
        orderBy: [{ taskId: "asc" }, { dependsOnTaskId: "asc" }],
      }),
      transaction.taskQueueEntry.findMany({
        where: { projectId },
        select: { projectId: true, queueEntryId: true, taskId: true, version: true },
        orderBy: { queueEntryId: "asc" },
      }),
      transaction.claim.findMany({
        where: { projectId },
        select: { projectId: true, claimId: true, taskId: true, version: true },
        orderBy: { claimId: "asc" },
      }),
      transaction.changeReservation.findMany({
        where: { projectId },
        select: {
          projectId: true,
          changeReservationId: true,
          taskId: true,
          claimId: true,
          repositoryId: true,
          version: true,
        },
        orderBy: { changeReservationId: "asc" },
      }),
    ]);
  if (taskPlan === null) return requiredVersion("taskContractVersion");
  assertProjectId(taskPlan.projectId, projectId);
  for (const row of taskRepositories) assertProjectId(row.projectId, projectId);
  for (const row of taskImpacts) assertProjectId(row.projectId, projectId);
  for (const row of dependencies) assertProjectId(row.projectId, projectId);
  for (const row of queueEntries) assertProjectId(row.projectId, projectId);
  for (const row of claims) assertProjectId(row.projectId, projectId);
  for (const row of reservations) assertProjectId(row.projectId, projectId);
  if (taskRepositories.length === 0 || taskImpacts.length === 0) {
    return requiredVersion(taskRepositories.length === 0 ? "repositories" : "taskImpacts");
  }
  if (!taskImpacts.some((row) => row.taskId === taskId)) return requiredVersion("taskImpacts");
  for (const row of taskImpacts) {
    if (row.mapVersionId.length === 0 || row.mapNodeId.length === 0) {
      return missingReference("taskImpact");
    }
  }

  const contract = await transaction.contractVersion.findUnique({
    where: {
      projectId_contractVersionId: {
        projectId,
        contractVersionId: taskPlan.approvedContractVersionId,
      },
    },
    select: { projectId: true, contractVersionId: true, versionNumber: true },
  });
  if (contract === null) return requiredVersion("taskContractVersion");
  assertProjectId(contract.projectId, projectId);

  const mapVersionIds = uniqueStrings(taskImpacts.map((row) => row.mapVersionId));
  const mapVersions = await transaction.mapVersion.findMany({
    where: { projectId, mapVersionId: { in: [...mapVersionIds] } },
    select: {
      projectId: true, mapVersionId: true, repositoryId: true,
      versionNumber: true, sourceDigest: true, version: true,
    },
    orderBy: { mapVersionId: "asc" },
  });
  if (mapVersions.length !== mapVersionIds.length) return missingReference("mapVersion");
  for (const row of mapVersions) assertProjectId(row.projectId, projectId);
  const mapVersionById = new Map(mapVersions.map((row) => [row.mapVersionId, row]));

  const physicalRepositoryIds = uniqueStrings([
    ...taskRepositories.map((row) => row.repositoryId),
    ...mapVersions.map((row) => row.repositoryId),
  ]);
  const contextRepositoryIds = uniqueStrings(
    reservations.map((row) => row.repositoryId),
  );
  // Reservation repositories remain loaded for project/relation integrity and
  // snapshot references, but are not physical targets for this Task.
  const repositoryIds = uniqueStrings([
    ...physicalRepositoryIds,
    ...contextRepositoryIds,
  ]);
  const repositories = await transaction.repository.findMany({
    where: { projectId, repositoryId: { in: [...repositoryIds] } },
    select: { projectId: true, repositoryId: true, currentCommitSha: true, version: true },
    orderBy: { repositoryId: "asc" },
  });
  if (repositories.length !== repositoryIds.length) return missingReference("repository");
  for (const row of repositories) assertProjectId(row.projectId, projectId);
  const repositoryById = new Map(repositories.map((row) => [row.repositoryId, row]));
  for (const row of mapVersions) {
    if (!repositoryById.has(row.repositoryId)) return relationIntegrity("mapVersion");
  }

  const mapNodeIds = uniqueStrings(taskImpacts.map((row) => row.mapNodeId));
  const mapNodes = await transaction.mapNode.findMany({
    where: { projectId, mapNodeId: { in: [...mapNodeIds] } },
    select: {
      projectId: true,
      mapNodeId: true,
      mapKind: true,
      nodeKind: true,
      identityKey: true,
    },
  });
  if (mapNodes.length !== mapNodeIds.length) return missingReference("mapNode");
  for (const row of mapNodes) assertProjectId(row.projectId, projectId);
  const mapNodeById = new Map(mapNodes.map((row) => [row.mapNodeId, row]));

  const mapVersionNodes = await transaction.mapVersionNode.findMany({
    where: {
      projectId,
      mapVersionId: { in: [...mapVersionIds] },
      mapNodeId: { in: [...mapNodeIds] },
    },
    select: {
      projectId: true,
      mapVersionId: true,
      mapNodeId: true,
      status: true,
    },
  });
  for (const row of mapVersionNodes) assertProjectId(row.projectId, projectId);
  const mapVersionNodeByKey = new Map(
    mapVersionNodes.map((row) => [mapVersionNodeKey(row.mapVersionId, row.mapNodeId), row]),
  );
  for (const row of taskImpacts) {
    const mapVersion = mapVersionById.get(row.mapVersionId);
    if (mapVersion === undefined) return missingReference("mapVersion");
    if (!repositoryById.has(mapVersion.repositoryId)) return relationIntegrity("mapVersion");
    if (!mapNodeById.has(row.mapNodeId)) return missingReference("mapNode");
    const versionNode = mapVersionNodeByKey.get(mapVersionNodeKey(row.mapVersionId, row.mapNodeId));
    if (versionNode === undefined) return deletedReference("mapNode");
    if (["DELETED", "MERGED", "RETIRED"].includes(versionNode.status)) {
      return deletedReference("mapNode");
    }
    if (!["ACTIVE", "PROPOSED"].includes(versionNode.status)) {
      return relationIntegrity("mapNode");
    }
  }

  const allTaskIds = uniqueStrings([
    taskId,
    ...taskImpacts.map((row) => row.taskId),
    ...dependencies.flatMap((row) => [row.taskId, row.dependsOnTaskId]),
    ...queueEntries.map((row) => row.taskId),
    ...claims.map((row) => row.taskId),
    ...reservations.map((row) => row.taskId),
  ]);
  const tasks = await transaction.task.findMany({
    where: { projectId, taskId: { in: [...allTaskIds] } },
    select: { projectId: true, taskId: true, taskPlanId: true, version: true },
  });
  if (tasks.length !== allTaskIds.length) return missingReference("task");
  for (const row of tasks) assertProjectId(row.projectId, projectId);
  const taskById = new Map(tasks.map((row) => [row.taskId, row]));
  for (const row of taskImpacts) {
    if (!taskById.has(row.taskId)) return missingReference("taskImpact");
  }
  for (const row of dependencies) {
    if (!taskById.has(row.taskId) || !taskById.has(row.dependsOnTaskId)) {
      return missingReference("dependencies");
    }
  }
  for (const row of queueEntries) {
    if (!taskById.has(row.taskId)) return missingReference("queueEntry");
  }
  for (const row of claims) {
    if (!taskById.has(row.taskId)) return missingReference("claim");
  }
  for (const row of reservations) {
    if (!taskById.has(row.taskId)) return missingReference("reservation");
  }
  const claimsById = new Map(claims.map((row) => [row.claimId, row]));
  for (const row of reservations) {
    const claim = claimsById.get(row.claimId);
    if (claim === undefined || claim.taskId !== row.taskId) {
      return relationIntegrity("reservation");
    }
  }
  const relatedTaskIds = uniqueStrings([
    ...taskImpacts.map((row) => row.taskId),
    ...dependencies.flatMap((row) => [row.taskId, row.dependsOnTaskId]),
  ]).filter((id) => id !== taskId);
  const relatedContracts = await Promise.all(
    relatedTaskIds.map(async (relatedTaskId) => {
      const relatedTask = taskById.get(relatedTaskId);
      if (relatedTask === undefined) return requiredVersion("relatedTasks");
      const relatedPlan = await transaction.taskPlan.findUnique({
        where: { projectId_taskPlanId: { projectId, taskPlanId: relatedTask.taskPlanId } },
        select: { projectId: true, approvedContractVersionId: true },
      });
      if (relatedPlan === null) return requiredVersion("relatedTasks");
      const relatedContract = await transaction.contractVersion.findUnique({
        where: {
          projectId_contractVersionId: {
            projectId,
            contractVersionId: relatedPlan.approvedContractVersionId,
          },
        },
        select: { projectId: true, contractVersionId: true, versionNumber: true },
      });
      if (relatedContract === null) return requiredVersion("relatedTasks");
      assertProjectId(relatedPlan.projectId, projectId);
      assertProjectId(relatedContract.projectId, projectId);
      return { relatedTask, relatedContract };
    }),
  );

  const evidenceIds = uniqueStrings(
    taskImpacts.flatMap((row) => row.evidenceId === null ? [] : [row.evidenceId]),
  );
  const evidence = evidenceIds.length === 0
    ? []
    : await transaction.evidence.findMany({
      where: { projectId, evidenceId: { in: [...evidenceIds] } },
      select: {
        projectId: true,
        evidenceId: true,
        taskId: true,
        mapVersionId: true,
        createdAt: true,
      },
      orderBy: { evidenceId: "asc" },
    });
  if (evidence.length !== evidenceIds.length) return missingReference("evidence");
  for (const row of evidence) assertProjectId(row.projectId, projectId);
  const evidenceById = new Map(evidence.map((row) => [row.evidenceId, row]));
  for (const impact of taskImpacts) {
    if (impact.evidenceId === null) continue;
    const evidenceRow = evidenceById.get(impact.evidenceId);
    if (evidenceRow === undefined) return missingReference("evidence");
    if (evidenceRow.taskId !== impact.taskId) return relationIntegrity("evidence");
    if (
      evidenceRow.mapVersionId !== null &&
      evidenceRow.mapVersionId !== impact.mapVersionId
    ) {
      return relationIntegrity("evidence");
    }
  }

  const taskRepositoryById = new Map(taskRepositories.map((row) => [row.repositoryId, row]));
  const conflictRepositories = physicalRepositoryIds.map((repositoryId) => {
    const taskRepository = taskRepositoryById.get(repositoryId);
    const repository = repositoryById.get(repositoryId);
    if (repository === undefined) return requiredVersion("repositories");
    const baseCommitSha = taskRepository?.baseCommitSha ?? repository.currentCommitSha;
    if (baseCommitSha === null) return requiredVersion("repositories");
    return {
      projectId,
      repositoryId,
      baseCommitSha,
      revision: assertVersion(repository.version, "repositories"),
    };
  });
  const conflictImpacts = taskImpacts.map((row) => {
    const mapNode = mapNodeById.get(row.mapNodeId);
    if (mapNode === undefined) return missingReference("mapNode");
    return {
      projectId,
      taskImpactId: row.taskImpactId,
      taskId: parseTaskId(row.taskId),
      repositoryId: mapVersionById.get(row.mapVersionId)?.repositoryId ??
        requiredVersion("mapVersion"),
      mapNodeId: row.mapNodeId,
      mapKind: mapNode.mapKind,
      nodeKind: mapNode.nodeKind,
      identityKey: mapNode.identityKey,
      accessMode: row.accessMode,
      operation: row.operation,
      beforeState: jsonValue(row.beforeState, "taskImpacts"),
      afterState: jsonValue(row.afterState, "taskImpacts"),
    };
  });
  const conflictMapVersions = mapVersions.map((row) => ({
    projectId,
    mapVersionId: row.mapVersionId,
    repositoryId: row.repositoryId,
    versionNumber: assertVersion(row.versionNumber, "mapVersions"),
    sourceDigest: row.sourceDigest,
  }));
  const conflictAnalysisScopes = taskRepositories.map((row) =>
    analysisScope(projectId, row.repositoryId, row.scope),
  );
  const conflictRelatedTasks = relatedContracts.map(({ relatedTask, relatedContract }) => ({
    projectId,
    taskId: parseTaskId(relatedTask.taskId),
    contractVersionId: relatedContract.contractVersionId,
    versionNumber: assertVersion(relatedContract.versionNumber, "relatedTasks"),
    revision: assertVersion(relatedTask.version, "relatedTasks"),
  }));
  const conflictDependencies = dependencies.map((row) => {
    const source = taskById.get(row.taskId);
    const target = taskById.get(row.dependsOnTaskId);
    if (source === undefined || target === undefined) return requiredVersion("dependencies");
    return {
      projectId,
      taskId: parseTaskId(row.taskId),
      dependencyTaskId: parseTaskId(row.dependsOnTaskId),
      revision: assertVersion(Math.max(source.version, target.version), "dependencies"),
    };
  });
  const conflictClaims = claims.map((row) => ({
    projectId,
    claimId: row.claimId,
    taskId: parseTaskId(row.taskId),
    revision: assertVersion(row.version, "claims"),
  }));
  const conflictReservations = reservations.map((row) => ({
    projectId,
    reservationId: row.changeReservationId,
    taskId: parseTaskId(row.taskId),
    revision: assertVersion(row.version, "reservations"),
  }));

  const rawInput = {
    schemaVersion: 1,
    projectId,
    repositories: conflictRepositories,
    taskContractVersion: {
      projectId,
      taskId,
      contractVersionId: contract.contractVersionId,
      versionNumber: assertVersion(contract.versionNumber, "taskContractVersion"),
    },
    taskImpacts: conflictImpacts,
    mapVersions: conflictMapVersions,
    analysisScopes: conflictAnalysisScopes,
    evidenceRefs: evidence.map((row) => ({ projectId, evidenceId: row.evidenceId })),
    relatedTasks: conflictRelatedTasks,
    dependencies: conflictDependencies,
    queue: {
      projectId,
      revision: aggregateQueueRevision(queueEntries.map((row) => row.version)),
    },
    claims: conflictClaims,
    reservations: conflictReservations,
  };
  const input = validateSnapshotInput(rawInput);
  const decisionIdentity = await createConflictDecisionIdentity(input);
  const references: ConflictSnapshotReference[] = [
    reference(projectId, "PROJECT", projectId, project.version),
    reference(projectId, "TASK", taskId, taskRow.version),
    reference(projectId, "CONTRACT_VERSION", contract.contractVersionId, contract.versionNumber),
    ...repositories.map((row) => reference(projectId, "REPOSITORY", row.repositoryId, row.version)),
    ...mapVersions.map((row) => reference(projectId, "MAP_VERSION", row.mapVersionId, row.version)),
    ...taskImpacts.map((row) => reference(projectId, "TASK_IMPACT", row.taskImpactId, row.updatedAt.getTime())),
    ...dependencies.map((row) => {
      return reference(projectId, "TASK_DEPENDENCY", `${row.taskId}:${row.dependsOnTaskId}`, row.createdAt.getTime());
    }),
    ...queueEntries.map((row) => reference(projectId, "QUEUE_ENTRY", row.queueEntryId, row.version)),
    ...claims.map((row) => reference(projectId, "CLAIM", row.claimId, row.version)),
    ...reservations.map((row) => reference(projectId, "RESERVATION", row.changeReservationId, row.version)),
    ...evidence.map((row) => reference(projectId, "EVIDENCE", row.evidenceId, row.createdAt.getTime())),
  ];
  return freezeSnapshot(
    projectId,
    taskId,
    input,
    decisionIdentity.inputHash,
    decisionIdentity,
    references,
  );
}

/** Read all Conflict inputs under one repeatable-read Project-scoped transaction. */
export async function readConflictSnapshot(
  database: PrismaClient,
  request: ConflictSnapshotReadRequest,
): Promise<ConflictSnapshot> {
  try {
    return await database.$transaction(
      (transaction) => readInTransaction(transaction, request),
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  } catch (error: unknown) {
    if (error instanceof ConflictSnapshotReadError) throw error;
    throw new ConflictSnapshotReadError(CONFLICT_SNAPSHOT_READ_FAILED_CODE);
  }
}

/** Read inside an already-open transaction without creating a nested transaction. */
export async function readConflictSnapshotInTransaction(
  transaction: SnapshotTransaction,
  request: ConflictSnapshotReadRequest,
): Promise<ConflictSnapshot> {
  try {
    return await readInTransaction(transaction, request);
  } catch (error: unknown) {
    if (error instanceof ConflictSnapshotReadError) throw error;
    throw new ConflictSnapshotReadError(CONFLICT_SNAPSHOT_READ_FAILED_CODE);
  }
}

export const createConflictSnapshot = readConflictSnapshot;

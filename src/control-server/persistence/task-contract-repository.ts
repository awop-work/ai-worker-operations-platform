import type { Prisma, PrismaClient } from "@prisma/client";

import {
  TaskContractValidationError,
  type TaskContract,
} from "@/src/control-server/task-contract/task-contract-schema.js";
import type { ProjectId } from "@/src/awop-protocol/contracts";
import {
  createTaskContractRepositoryInputParser,
  type PreparedCreate,
} from "./task-contract-repository-input.js";
import {
  CONTRACT_VERSION_SELECT,
  EVIDENCE_SELECT,
  REPOSITORY_SELECT,
  REQUEST_SELECT,
  createTaskContractRepositoryMapping,
  type ContractVersionRow,
  type EvidenceLookupRow,
  type RepositoryLookupRow,
  type RequestLookupRow,
} from "./task-contract-repository-mapping.js";

export const TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE =
  "TASK_CONTRACT_REPOSITORY_INPUT_INVALID" as const;
export const TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE =
  "TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION" as const;
export const TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE =
  "TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION" as const;
export const TASK_CONTRACT_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "TASK_CONTRACT_REPOSITORY_STORE_UNAVAILABLE" as const;
export const TASK_CONTRACT_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "TASK_CONTRACT_REPOSITORY_INVARIANT_VIOLATION" as const;

/** A compatibility alias for callers that classify all child-scope failures together. */
export const TASK_CONTRACT_REPOSITORY_SCOPE_VIOLATION_CODE =
  TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE;

export type TaskContractRepositoryErrorCode =
  | typeof TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE
  | typeof TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE
  | typeof TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE
  | typeof TASK_CONTRACT_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof TASK_CONTRACT_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type TaskContractRepositoryField =
  | "projectContext"
  | "contract"
  | "projectId"
  | "contractRootId"
  | "requestId"
  | "requesterUserId"
  | "contractVersionId"
  | "versionNumber"
  | "contentDigest"
  | "scopeDigest"
  | "createdByUserId"
  | "createdAt"
  | "repositoryIds"
  | "evidenceRefs";

const ERROR_MESSAGES: Readonly<
  Record<
    Exclude<
      TaskContractRepositoryErrorCode,
      typeof TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE
    >,
    string
  >
> = {
  [TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]:
    "Task Contract project scope rejected.",
  [TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE]:
    "Task Contract Repository scope rejected.",
  [TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE]:
    "Task Contract Evidence scope rejected.",
  [TASK_CONTRACT_REPOSITORY_STORE_UNAVAILABLE_CODE]:
    "Task Contract repository is unavailable.",
  [TASK_CONTRACT_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Task Contract persistence invariant violated.",
};

/** Persistence errors never echo IDs, paths, SQL, or database error details. */
export class TaskContractRepositoryError extends Error {
  constructor(
    readonly code: TaskContractRepositoryErrorCode,
    readonly field?: TaskContractRepositoryField,
  ) {
    const message =
      code === TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Task Contract repository input field: ${field}`
        : code === TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE
          ? "Invalid Task Contract repository input."
          : ERROR_MESSAGES[
              code as Exclude<
                TaskContractRepositoryErrorCode,
                typeof TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE
              >
            ];
    super(message);
    this.name = "TaskContractRepositoryError";
  }
}

export type TaskContractCreateInput = Readonly<{
  projectContext: unknown;
  contract: unknown;
  contractRootId: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  contractVersionId: unknown;
  versionNumber: unknown;
  contentDigest: unknown;
  createdAt: unknown;
  createdByUserId?: unknown;
  /** Optional caller-supplied normalized Repository-range digest. */
  scopeDigest?: unknown;
}>;

export type TaskContractReadInput = Readonly<{
  projectContext: unknown;
  contractVersionId: unknown;
}>;

export type TaskContractRepositoryRecord = Readonly<{
  projectId: ProjectId;
  contractVersionId: string;
  repositoryId: string;
  baseBranch: string;
  baseCommitSha: string | null;
  scopeDigest: string;
}>;

export type TaskContractRecord = Readonly<{
  projectId: ProjectId;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  rootCreatedAt: Date;
  contractVersionId: string;
  versionNumber: number;
  contract: TaskContract;
  contentDigest: string;
  createdByUserId: string | null;
  createdAt: Date;
  repositories: readonly TaskContractRepositoryRecord[];
}>;

export interface TaskContractRepositoryPort {
  create(input: TaskContractCreateInput): Promise<TaskContractRecord>;
  read(input: TaskContractReadInput): Promise<TaskContractRecord | null>;
}

type TaskContractTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type TaskContractTransactionRunner = <T>(
  operation: TaskContractTransactionOperation<T>,
) => Promise<T>;

function failInput(field?: TaskContractRepositoryField): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failProjectScope(field?: TaskContractRepositoryField): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
    field,
  );
}

function failRepositoryScope(): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE,
    "repositoryIds",
  );
}

function failEvidenceScope(): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE,
    "evidenceRefs",
  );
}

function failStore(): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
}

function failInvariant(): never {
  throw new TaskContractRepositoryError(
    TASK_CONTRACT_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

const { prepareCreateInput, prepareReadInput } =
  createTaskContractRepositoryInputParser({
    input: failInput,
    projectScope: failProjectScope,
  });

const { cloneDate, toJsonValue, toTaskContractRecord } =
  createTaskContractRepositoryMapping({
    input: failInput,
    invariant: failInvariant,
  });

function rethrowKnown(error: unknown): never {
  if (
    error instanceof TaskContractRepositoryError ||
    error instanceof TaskContractValidationError
  ) {
    throw error;
  }
  return failStore();
}

async function assertRequestRequesterInProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  requestId: string,
  requesterUserId: string,
): Promise<void> {
  let row: RequestLookupRow | null;
  try {
    row = await transaction.request.findUnique({
      where: {
        projectId_requestId: {
          projectId,
          requestId,
        },
      },
      select: REQUEST_SELECT,
    });
  } catch (error: unknown) {
    return rethrowKnown(error);
  }

  if (
    row === null ||
    row.projectId !== projectId ||
    row.requestId !== requestId
  ) {
    return failProjectScope("requestId");
  }
  if (row.requesterUserId !== requesterUserId) {
    return failProjectScope("requesterUserId");
  }
}

async function assertRepositoriesInProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  repositoryIds: readonly string[],
): Promise<readonly RepositoryLookupRow[]> {
  let rows: readonly RepositoryLookupRow[];
  try {
    rows = await transaction.repository.findMany({
      where: {
        projectId,
        repositoryId: { in: [...repositoryIds] },
      },
      orderBy: { repositoryId: "asc" },
      select: REPOSITORY_SELECT,
    });
  } catch (error: unknown) {
    return rethrowKnown(error);
  }

  const declared = new Set(repositoryIds);
  const returned = new Set(rows.map((row) => row.repositoryId));
  if (
    rows.length !== repositoryIds.length ||
    returned.size !== repositoryIds.length ||
    rows.some(
      (row) =>
        row.projectId !== projectId ||
        !declared.has(row.repositoryId),
    ) ||
    [...declared].some((repositoryId) => !returned.has(repositoryId))
  ) {
    return failRepositoryScope();
  }

  return rows;
}

async function assertEvidenceInProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  evidenceRefs: readonly string[],
): Promise<void> {
  if (evidenceRefs.length === 0) return;

  let rows: readonly EvidenceLookupRow[];
  try {
    rows = await transaction.evidence.findMany({
      where: {
        projectId,
        evidenceId: { in: [...evidenceRefs] },
      },
      select: EVIDENCE_SELECT,
    });
  } catch (error: unknown) {
    return rethrowKnown(error);
  }

  const declared = new Set(evidenceRefs);
  const returned = new Set(rows.map((row) => row.evidenceId));
  if (
    rows.length !== evidenceRefs.length ||
    returned.size !== evidenceRefs.length ||
    rows.some(
      (row) => row.projectId !== projectId || !declared.has(row.evidenceId),
    ) ||
    [...declared].some((evidenceId) => !returned.has(evidenceId))
  ) {
    return failEvidenceScope();
  }
}

async function readPersistedTaskContract(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  contractVersionId: string,
): Promise<TaskContractRecord | null> {
  let row: ContractVersionRow | null;
  try {
    row = await transaction.contractVersion.findUnique({
      where: {
        projectId_contractVersionId: {
          projectId,
          contractVersionId,
        },
      },
      select: CONTRACT_VERSION_SELECT,
    });
  } catch (error: unknown) {
    return rethrowKnown(error);
  }
  if (row === null) return null;

  const record = toTaskContractRecord(row, projectId);
  await assertRequestRequesterInProject(
    transaction,
    projectId,
    record.requestId,
    record.requesterUserId,
  );
  await assertEvidenceInProject(
    transaction,
    projectId,
    record.contract.evidenceRefs,
  );
  return record;
}

async function persistTaskContract(
  transaction: Prisma.TransactionClient,
  prepared: PreparedCreate,
): Promise<TaskContractRecord> {
  await assertRequestRequesterInProject(
    transaction,
    prepared.projectId,
    prepared.requestId,
    prepared.requesterUserId,
  );
  const repositories = await assertRepositoriesInProject(
    transaction,
    prepared.projectId,
    prepared.contract.repositoryIds,
  );
  await assertEvidenceInProject(
    transaction,
    prepared.projectId,
    prepared.contract.evidenceRefs,
  );

  try {
    await transaction.contractRoot.create({
      data: {
        contractRootId: prepared.contractRootId,
        projectId: prepared.projectId,
        requestId: prepared.requestId,
        requesterUserId: prepared.requesterUserId,
        createdAt: cloneDate(prepared.createdAt),
      },
    });

    await transaction.contractVersion.create({
      data: {
        contractVersionId: prepared.contractVersionId,
        projectId: prepared.projectId,
        contractRootId: prepared.contractRootId,
        versionNumber: prepared.versionNumber,
        goal: prepared.contract.goal,
        acceptanceCriteria: toJsonValue(prepared.contract.acceptanceCriteria),
        scope: toJsonValue(prepared.contract.scope),
        forbiddenScope: toJsonValue(prepared.contract.forbiddenScope),
        constraints: toJsonValue(prepared.contract.constraints),
        nonGoals: toJsonValue(prepared.contract.nonGoals),
        validationRequirements: toJsonValue(
          prepared.contract.validationRequirements,
        ),
        knownRisks: toJsonValue(prepared.contract.knownRisks),
        humanGateConditions: toJsonValue(
          prepared.contract.humanGateConditions,
        ),
        evidenceRefs: toJsonValue(prepared.contract.evidenceRefs),
        contentDigest: prepared.contentDigest,
        createdByUserId: prepared.createdByUserId,
        createdAt: cloneDate(prepared.createdAt),
      },
    });

    const contractRepositories: Prisma.ContractRepositoryCreateManyInput[] =
      repositories.map((repository) => ({
        projectId: prepared.projectId,
        contractVersionId: prepared.contractVersionId,
        repositoryId: repository.repositoryId,
        baseBranch: repository.baseBranch,
        baseCommitSha: repository.currentCommitSha,
        // D1 carries a caller-supplied digest through. Digest generation and
        // integrity verification remain owned by AWOP-03-05-D0.
        scopeDigest: prepared.scopeDigest,
      }));
    const inserted = await transaction.contractRepository.createMany({
      data: contractRepositories,
    });
    if (inserted.count !== contractRepositories.length) return failInvariant();
  } catch (error: unknown) {
    return rethrowKnown(error);
  }

  const record = await readPersistedTaskContract(
    transaction,
    prepared.projectId,
    prepared.contractVersionId,
  );
  if (record === null) return failInvariant();
  return record;
}

/** Prisma-backed, append-only Task Contract persistence boundary. */
export class TaskContractRepository implements TaskContractRepositoryPort {
  private readonly runInTransaction!: TaskContractTransactionRunner;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    transactionRunner?: TaskContractTransactionRunner,
  ) {
    if (transactionRunner !== undefined) {
      this.runInTransaction = transactionRunner;
      return;
    }

    if (!("$transaction" in client)) return failStore();
    this.runInTransaction = <T>(
      operation: TaskContractTransactionOperation<T>,
    ): Promise<T> =>
      client.$transaction((transaction: Prisma.TransactionClient) =>
        operation(transaction),
      );
  }

  async create(input: TaskContractCreateInput): Promise<TaskContractRecord> {
    const prepared = prepareCreateInput(input);
    try {
      return await this.runInTransaction((transaction) =>
        persistTaskContract(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async read(
    input: TaskContractReadInput,
  ): Promise<TaskContractRecord | null> {
    const prepared = prepareReadInput(input);
    try {
      return await this.runInTransaction((transaction) =>
        readPersistedTaskContract(
          transaction,
          prepared.projectId,
          prepared.contractVersionId,
        ),
      );
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }
}

export { TaskContractRepository as PrismaTaskContractRepository };

export function createTaskContractRepository(
  client: PrismaClient,
): TaskContractRepository {
  return new TaskContractRepository(client);
}

/** Bind the repository to an outer transaction without opening a nested one. */
export function createTransactionBoundTaskContractRepository(
  transaction: Prisma.TransactionClient,
): TaskContractRepository {
  const runInTransaction: TaskContractTransactionRunner = async <T>(
    operation: TaskContractTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new TaskContractRepository(transaction, runInTransaction);
}

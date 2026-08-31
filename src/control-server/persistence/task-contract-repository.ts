import type {
  ContractRepository as PrismaContractRepository,
  ContractRoot as PrismaContractRoot,
  ContractVersion as PrismaContractVersion,
  Evidence as PrismaEvidence,
  Prisma,
  PrismaClient,
  Request as PrismaRequest,
  Repository as PrismaRepository,
} from "@prisma/client";

import {
  TaskContractValidationError,
  validateTaskContract,
  type TaskContract,
} from "@/src/control-server/task-contract/task-contract-schema.js";
import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";
import type { ProjectId } from "@/src/shared/contracts.js";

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

type PreparedCreate = Readonly<{
  projectId: ProjectId;
  contract: TaskContract;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string;
  versionNumber: number;
  contentDigest: string;
  scopeDigest: string;
  createdByUserId: string | null;
  createdAt: Date;
}>;

type PreparedRead = Readonly<{
  projectId: ProjectId;
  contractVersionId: string;
}>;

const CREATE_INPUT_FIELDS = [
  "projectContext",
  "contract",
  "contractRootId",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "versionNumber",
  "contentDigest",
  "createdAt",
  "createdByUserId",
  "scopeDigest",
] as const;
const CREATE_OPTIONAL_FIELDS = new Set<string>([
  "createdByUserId",
  "scopeDigest",
]);
const READ_INPUT_FIELDS = ["projectContext", "contractVersionId"] as const;

const REPOSITORY_SELECT = {
  projectId: true,
  repositoryId: true,
  baseBranch: true,
  currentCommitSha: true,
} as const satisfies Prisma.RepositorySelect;

const EVIDENCE_SELECT = {
  projectId: true,
  evidenceId: true,
} as const satisfies Prisma.EvidenceSelect;

const REQUEST_SELECT = {
  projectId: true,
  requestId: true,
  requesterUserId: true,
} as const satisfies Prisma.RequestSelect;

const CONTRACT_VERSION_SELECT = {
  contractVersionId: true,
  projectId: true,
  contractRootId: true,
  versionNumber: true,
  goal: true,
  acceptanceCriteria: true,
  scope: true,
  forbiddenScope: true,
  constraints: true,
  nonGoals: true,
  validationRequirements: true,
  knownRisks: true,
  humanGateConditions: true,
  evidenceRefs: true,
  contentDigest: true,
  createdByUserId: true,
  createdAt: true,
  root: {
    select: {
      contractRootId: true,
      projectId: true,
      requestId: true,
      requesterUserId: true,
      createdAt: true,
    },
  },
  repositories: {
    orderBy: { repositoryId: "asc" },
    select: {
      projectId: true,
      contractVersionId: true,
      repositoryId: true,
      baseBranch: true,
      baseCommitSha: true,
      scopeDigest: true,
    },
  },
} as const satisfies Prisma.ContractVersionSelect;

type ContractVersionRow = Pick<
  PrismaContractVersion,
  | "contractVersionId"
  | "projectId"
  | "contractRootId"
  | "versionNumber"
  | "goal"
  | "acceptanceCriteria"
  | "scope"
  | "forbiddenScope"
  | "constraints"
  | "nonGoals"
  | "validationRequirements"
  | "knownRisks"
  | "humanGateConditions"
  | "evidenceRefs"
  | "contentDigest"
  | "createdByUserId"
  | "createdAt"
> & {
  root: Pick<
    PrismaContractRoot,
    "contractRootId" | "projectId" | "requestId" | "requesterUserId" | "createdAt"
  >;
  repositories: Array<
    Pick<
      PrismaContractRepository,
      | "projectId"
      | "contractVersionId"
      | "repositoryId"
      | "baseBranch"
      | "baseCommitSha"
      | "scopeDigest"
    >
  >;
};

type RepositoryLookupRow = Pick<
  PrismaRepository,
  "projectId" | "repositoryId" | "baseBranch" | "currentCommitSha"
>;

type EvidenceLookupRow = Pick<PrismaEvidence, "projectId" | "evidenceId">;

type RequestLookupRow = Pick<
  PrismaRequest,
  "projectId" | "requestId" | "requesterUserId"
>;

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

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasOwn(value: Record<string, unknown>, property: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, property);
}

function readInput(
  value: unknown,
  fields: readonly string[],
  optionalFields: ReadonlySet<string> = new Set(),
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  const knownFields = new Set(fields);
  if (
    ownKeys.some(
      (key) => typeof key !== "string" || !knownFields.has(key),
    )
  ) {
    return failInput();
  }

  for (const field of fields) {
    if (!hasOwn(value, field)) {
      if (optionalFields.has(field)) continue;
      return failInput(field as TaskContractRepositoryField);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput(field as TaskContractRepositoryField);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field as TaskContractRepositoryField);
    }
  }

  return value;
}

function readRequiredInputField(
  value: Record<string, unknown>,
  field: TaskContractRepositoryField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
  } catch {
    return failInput(field);
  }
  if (
    descriptor === undefined ||
    !("value" in descriptor) ||
    descriptor.value === undefined
  ) {
    return failInput(field);
  }
  return descriptor.value;
}

function readOptionalInputField(
  value: Record<string, unknown>,
  field: TaskContractRepositoryField,
): unknown {
  if (!hasOwn(value, field)) return undefined;

  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
  } catch {
    return failInput(field);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return failInput(field);
  }
  return descriptor.value;
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseIdentifier(
  value: unknown,
  field: TaskContractRepositoryField,
): string {
  if (!isSafeOpaqueIdentifier(value)) return failInput(field);
  return value;
}

function isSafeText(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 8192 &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

function parseText(
  value: unknown,
  field: TaskContractRepositoryField,
): string {
  if (!isSafeText(value)) return failInput(field);
  return value;
}

function parseVersionNumber(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 2_147_483_647
  ) {
    return failInput("versionNumber");
  }
  return value;
}

function parseDate(
  value: unknown,
  field: TaskContractRepositoryField,
): Date {
  if (!(value instanceof Date)) return failInput(field);

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInput(field);
  }
  if (!Number.isFinite(timestamp)) return failInput(field);
  return new Date(timestamp);
}

function parseOptionalUserId(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return parseIdentifier(value, "createdByUserId");
}

function projectIdFromContext(value: unknown): ProjectId {
  try {
    return projectScopeWhere(value).projectId;
  } catch {
    return failProjectScope("projectContext");
  }
}

function parseContract(value: unknown, projectId: ProjectId): TaskContract {
  const contract = validateTaskContract(value);
  if (contract.projectId !== projectId) return failProjectScope("projectId");
  return contract;
}

function prepareCreateInput(value: unknown): PreparedCreate {
  const input = readInput(
    value,
    CREATE_INPUT_FIELDS,
    CREATE_OPTIONAL_FIELDS,
  );
  const projectId = projectIdFromContext(
    readRequiredInputField(input, "projectContext"),
  );
  const contract = parseContract(
    readRequiredInputField(input, "contract"),
    projectId,
  );
  const contentDigest = parseText(
    readRequiredInputField(input, "contentDigest"),
    "contentDigest",
  );
  const rawScopeDigest = readOptionalInputField(input, "scopeDigest");
  const scopeDigest =
    rawScopeDigest === undefined
      ? contentDigest
      : parseText(rawScopeDigest, "scopeDigest");

  return Object.freeze({
    projectId,
    contract,
    contractRootId: parseIdentifier(
      readRequiredInputField(input, "contractRootId"),
      "contractRootId",
    ),
    requestId: parseIdentifier(
      readRequiredInputField(input, "requestId"),
      "requestId",
    ),
    requesterUserId: parseIdentifier(
      readRequiredInputField(input, "requesterUserId"),
      "requesterUserId",
    ),
    contractVersionId: parseIdentifier(
      readRequiredInputField(input, "contractVersionId"),
      "contractVersionId",
    ),
    versionNumber: parseVersionNumber(
      readRequiredInputField(input, "versionNumber"),
    ),
    contentDigest,
    scopeDigest,
    createdByUserId: parseOptionalUserId(
      readOptionalInputField(input, "createdByUserId"),
    ),
    createdAt: parseDate(
      readRequiredInputField(input, "createdAt"),
      "createdAt",
    ),
  });
}

function prepareReadInput(value: unknown): PreparedRead {
  const input = readInput(value, READ_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      readRequiredInputField(input, "projectContext"),
    ),
    contractVersionId: parseIdentifier(
      readRequiredInputField(input, "contractVersionId"),
      "contractVersionId",
    ),
  });
}

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  try {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  } catch {
    return failInput("contract");
  }
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function parsePersistedIdentifier(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) return failInvariant();
  return value;
}

function parsePersistedText(value: unknown): string {
  if (!isSafeText(value)) return failInvariant();
  return value;
}

function parsePersistedDate(value: unknown): Date {
  if (!(value instanceof Date)) return failInvariant();

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) return failInvariant();
  return new Date(timestamp);
}

function parsePersistedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 2_147_483_647
  ) {
    return failInvariant();
  }
  return value;
}

function toRepositoryRecord(
  row: ContractVersionRow["repositories"][number],
  expectedProjectId: ProjectId,
  expectedContractVersionId: string,
): TaskContractRepositoryRecord {
  if (
    row.projectId !== expectedProjectId ||
    row.contractVersionId !== expectedContractVersionId
  ) {
    return failInvariant();
  }

  const repositoryId = parsePersistedIdentifier(row.repositoryId);
  const baseBranch = parsePersistedText(row.baseBranch);
  const baseCommitSha =
    row.baseCommitSha === null
      ? null
      : parsePersistedText(row.baseCommitSha);
  const scopeDigest = parsePersistedText(row.scopeDigest);

  return Object.freeze({
    projectId: expectedProjectId,
    contractVersionId: expectedContractVersionId,
    repositoryId,
    baseBranch,
    baseCommitSha,
    scopeDigest,
  });
}

function toTaskContractRecord(
  row: ContractVersionRow,
  expectedProjectId: ProjectId,
): TaskContractRecord {
  if (
    row.projectId !== expectedProjectId ||
    row.root.projectId !== expectedProjectId ||
    row.root.contractRootId !== row.contractRootId
  ) {
    return failInvariant();
  }

  const contractVersionId = parsePersistedIdentifier(row.contractVersionId);
  const contractRootId = parsePersistedIdentifier(row.contractRootId);
  const requestId = parsePersistedIdentifier(row.root.requestId);
  const requesterUserId = parsePersistedIdentifier(row.root.requesterUserId);
  const versionNumber = parsePersistedVersion(row.versionNumber);
  const contentDigest = parsePersistedText(row.contentDigest);
  const createdByUserId =
    row.createdByUserId === null
      ? null
      : parsePersistedIdentifier(row.createdByUserId);
  const rootCreatedAt = parsePersistedDate(row.root.createdAt);
  const createdAt = parsePersistedDate(row.createdAt);

  const repositories = row.repositories.map((repository) =>
    toRepositoryRecord(repository, expectedProjectId, contractVersionId),
  );
  if (repositories.length === 0) return failInvariant();

  const rawContract: Record<string, unknown> = {
    goal: row.goal,
    acceptanceCriteria: row.acceptanceCriteria,
    projectId: row.projectId,
    repositoryIds: repositories.map((repository) => repository.repositoryId),
    scope: row.scope,
    forbiddenScope: row.forbiddenScope,
    constraints: row.constraints,
    nonGoals: row.nonGoals,
    validationRequirements: row.validationRequirements,
    knownRisks: row.knownRisks,
    humanGateConditions: row.humanGateConditions,
    evidenceRefs: row.evidenceRefs,
  };

  let contract: TaskContract;
  try {
    contract = validateTaskContract(rawContract);
  } catch {
    return failInvariant();
  }
  if (contract.projectId !== expectedProjectId) return failInvariant();

  return Object.freeze({
    projectId: expectedProjectId,
    contractRootId,
    requestId,
    requesterUserId,
    rootCreatedAt: cloneDate(rootCreatedAt),
    contractVersionId,
    versionNumber,
    contract,
    contentDigest,
    createdByUserId,
    createdAt: cloneDate(createdAt),
    repositories: Object.freeze(repositories),
  });
}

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
  await assertEvidenceInProject(transaction, projectId, record.contract.evidenceRefs);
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

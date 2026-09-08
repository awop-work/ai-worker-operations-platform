import { createHash, randomUUID } from "node:crypto";

import { Prisma, type PrismaClient } from "@prisma/client";

import {
  TaskContractValidationError,
  validateTaskContract,
  type TaskContract,
} from "@/src/control-server/task-contract/task-contract-schema.js";
import {
  projectScopeWhere,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type { ProjectId } from "@/src/shared/contracts.js";

export const TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE =
  "TASK_CONTRACT_VERSION_STORE_INPUT_INVALID" as const;
export const TASK_CONTRACT_VERSION_STORE_PROJECT_SCOPE_VIOLATION_CODE =
  "TASK_CONTRACT_VERSION_STORE_PROJECT_SCOPE_VIOLATION" as const;
export const TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE =
  "TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH" as const;
export const TASK_CONTRACT_VERSION_STORE_VERSION_CONFLICT_CODE =
  "TASK_CONTRACT_VERSION_STORE_VERSION_CONFLICT" as const;
export const TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE =
  "TASK_CONTRACT_VERSION_STORE_IMMUTABLE" as const;
export const TASK_CONTRACT_VERSION_STORE_STORE_UNAVAILABLE_CODE =
  "TASK_CONTRACT_VERSION_STORE_UNAVAILABLE" as const;
export const TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE =
  "TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION" as const;

/** Short aliases keep the failure names usable by the later Approval port. */
export const TASK_CONTRACT_VERSION_CONTENT_DIGEST_MISMATCH_CODE =
  TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE;
export const TASK_CONTRACT_VERSION_IMMUTABLE_CODE =
  TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE;

export type TaskContractVersionStoreErrorCode =
  | typeof TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_PROJECT_SCOPE_VIOLATION_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_VERSION_CONFLICT_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_STORE_UNAVAILABLE_CODE
  | typeof TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE;

export type TaskContractVersionStoreField =
  | "projectContext"
  | "contract"
  | "contractRootId"
  | "requestId"
  | "requesterUserId"
  | "contractVersionId"
  | "contentDigest"
  | "createdByUserId"
  | "createdAt";

const ERROR_MESSAGES: Readonly<
  Record<
    Exclude<
      TaskContractVersionStoreErrorCode,
      typeof TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE
    >,
    string
  >
> = {
  [TASK_CONTRACT_VERSION_STORE_PROJECT_SCOPE_VIOLATION_CODE]:
    "Task Contract Version project scope rejected.",
  [TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE]:
    "Task Contract Version content digest does not match its content.",
  [TASK_CONTRACT_VERSION_STORE_VERSION_CONFLICT_CODE]:
    "Task Contract Version conflicts with an existing immutable record.",
  [TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE]:
    "Task Contract Version records are immutable.",
  [TASK_CONTRACT_VERSION_STORE_STORE_UNAVAILABLE_CODE]:
    "Task Contract Version store is unavailable.",
  [TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE]:
    "Task Contract Version persistence invariant violated.",
};

/** Store errors never echo IDs, paths, payloads, SQL, or database details. */
export class TaskContractVersionStoreError extends Error {
  constructor(
    readonly code: TaskContractVersionStoreErrorCode,
    readonly field?: TaskContractVersionStoreField,
  ) {
    const message =
      code === TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Task Contract Version input field: ${field}`
        : code === TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE
          ? "Invalid Task Contract Version input."
          : ERROR_MESSAGES[
              code as Exclude<
                TaskContractVersionStoreErrorCode,
                typeof TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE
              >
            ];
    super(message);
    this.name = "TaskContractVersionStoreError";
  }
}

export type TaskContractVersionAppendInput = Readonly<{
  /** A server-issued ProjectContext; a raw Project ID is not accepted. */
  projectContext: unknown;
  contract: unknown;
  /** Omit on the first append to let the store allocate the Root ID. */
  contractRootId?: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  /** Omit to let the store allocate the immutable Version ID. */
  contractVersionId?: unknown;
  /** When present, this is checked against the digest derived by the store. */
  contentDigest?: unknown;
  createdByUserId?: unknown;
  createdAt?: unknown;
}>;

export type TaskContractVersionReadInput = Readonly<{
  projectContext: unknown;
  contractVersionId: unknown;
}>;

export type TaskContractVersionLatestPendingReadInput = Readonly<{
  projectContext: unknown;
  /** Exactly one of contractRootId and requestId is required. */
  contractRootId?: unknown;
  requestId?: unknown;
}>;

export type TaskContractRootReadInput = Readonly<{
  projectContext: unknown;
  contractRootId: unknown;
}>;

export type TaskContractRootRecord = Readonly<{
  projectId: ProjectId;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  createdAt: Date;
}>;

export type TaskContractVersionRepositoryRecord = Readonly<{
  projectId: ProjectId;
  contractVersionId: string;
  repositoryId: string;
  baseBranch: string;
  baseCommitSha: string | null;
  scopeDigest: string;
}>;

export type TaskContractVersionRecord = Readonly<{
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
  repositories: readonly TaskContractVersionRepositoryRecord[];
}>;

export type TaskContractVersionStoreOptions = Readonly<{
  now?: () => Date;
  contractRootIdFactory?: () => string;
  contractVersionIdFactory?: () => string;
}>;

export interface TaskContractVersionStorePort {
  append(input: TaskContractVersionAppendInput): Promise<TaskContractVersionRecord>;
  create(input: TaskContractVersionAppendInput): Promise<TaskContractVersionRecord>;
  read(input: TaskContractVersionReadInput): Promise<TaskContractVersionRecord | null>;
  readLatestPending(
    input: TaskContractVersionLatestPendingReadInput,
  ): Promise<TaskContractVersionRecord | null>;
  readRoot(input: TaskContractRootReadInput): Promise<TaskContractRootRecord | null>;
  update(input: unknown): Promise<never>;
  delete(input: unknown): Promise<never>;
}

type TaskContractTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type TaskContractTransactionRunner = <T>(
  operation: TaskContractTransactionOperation<T>,
) => Promise<T>;

type PreparedAppend = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  contract: TaskContract;
  contractRootId: string | null;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string | null;
  expectedContentDigest: string | null;
  createdByUserId: string | null;
  createdAt: Date;
}>;

type PreparedVersionRead = Readonly<{
  projectId: ProjectId;
  contractVersionId: string;
}>;

type PreparedLatestPendingRead = Readonly<{
  projectId: ProjectId;
  contractRootId: string | null;
  requestId: string | null;
}>;

const APPEND_FIELDS = [
  "projectContext",
  "contract",
  "contractRootId",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "contentDigest",
  "createdByUserId",
  "createdAt",
] as const;
const APPEND_OPTIONAL_FIELDS = new Set<string>([
  "contractRootId",
  "contractVersionId",
  "contentDigest",
  "createdByUserId",
  "createdAt",
]);
const VERSION_READ_FIELDS = ["projectContext", "contractVersionId"] as const;
const LATEST_PENDING_READ_FIELDS = [
  "projectContext",
  "contractRootId",
  "requestId",
] as const;
const LATEST_PENDING_OPTIONAL_FIELDS = new Set<string>([
  "contractRootId",
  "requestId",
]);
const ROOT_READ_FIELDS = ["projectContext", "contractRootId"] as const;
const MAX_IDENTIFIER_LENGTH = 512;
const MAX_VERSION_NUMBER = 2_147_483_647;
const CONTENT_DIGEST_PATTERN = /^sha256:[0-9a-f]{64}$/u;

export const TASK_CONTRACT_VERSION_SELECT = {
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

export const TASK_CONTRACT_VERSION_LATEST_SELECT = {
  ...TASK_CONTRACT_VERSION_SELECT,
  approvals: {
    select: {
      decision: true,
    },
  },
} as const satisfies Prisma.ContractVersionSelect;

type PersistedVersionRow = Prisma.ContractVersionGetPayload<{
  select: typeof TASK_CONTRACT_VERSION_SELECT;
}>;

type PersistedLatestVersionRow = Prisma.ContractVersionGetPayload<{
  select: typeof TASK_CONTRACT_VERSION_LATEST_SELECT;
}>;

type RepositoryLookupRow = Pick<
  Prisma.RepositoryGetPayload<{
    select: {
      projectId: true;
      repositoryId: true;
      baseBranch: true;
      currentCommitSha: true;
    };
  }>,
  "projectId" | "repositoryId" | "baseBranch" | "currentCommitSha"
>;

const REPOSITORY_LOOKUP_SELECT = {
  projectId: true,
  repositoryId: true,
  baseBranch: true,
  currentCommitSha: true,
} as const satisfies Prisma.RepositorySelect;

const ROOT_SELECT = {
  contractRootId: true,
  projectId: true,
  requestId: true,
  requesterUserId: true,
  createdAt: true,
} as const satisfies Prisma.ContractRootSelect;

const REQUEST_SELECT = {
  projectId: true,
  requestId: true,
  requesterUserId: true,
} as const satisfies Prisma.RequestSelect;

function fail(
  code: TaskContractVersionStoreErrorCode,
  field?: TaskContractVersionStoreField,
): never {
  throw new TaskContractVersionStoreError(code, field);
}

function failInput(field?: TaskContractVersionStoreField): never {
  return fail(TASK_CONTRACT_VERSION_STORE_INPUT_INVALID_CODE, field);
}

function failScope(field?: TaskContractVersionStoreField): never {
  return fail(TASK_CONTRACT_VERSION_STORE_PROJECT_SCOPE_VIOLATION_CODE, field);
}

function failDigest(): never {
  return fail(TASK_CONTRACT_VERSION_STORE_CONTENT_DIGEST_MISMATCH_CODE, "contentDigest");
}

function failConflict(field?: TaskContractVersionStoreField): never {
  return fail(TASK_CONTRACT_VERSION_STORE_VERSION_CONFLICT_CODE, field);
}

function failImmutable(): never {
  return fail(TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE);
}

function failUnavailable(): never {
  return fail(TASK_CONTRACT_VERSION_STORE_STORE_UNAVAILABLE_CODE);
}

function failInvariant(): never {
  return fail(TASK_CONTRACT_VERSION_STORE_INVARIANT_VIOLATION_CODE);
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

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
  errorField?: TaskContractVersionStoreField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
  } catch {
    return failInput(errorField);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return failInput(errorField);
  }
  return descriptor.value;
}

function readExactInput(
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
      return failInput(field as TaskContractVersionStoreField);
    }
    readDataProperty(value, field, field as TaskContractVersionStoreField);
  }

  return value;
}

function readRequired(
  value: Record<string, unknown>,
  field: TaskContractVersionStoreField,
): unknown {
  if (!hasOwn(value, field)) return failInput(field);
  const result = readDataProperty(value, field, field);
  if (result === undefined) return failInput(field);
  return result;
}

function readOptional(
  value: Record<string, unknown>,
  field: TaskContractVersionStoreField,
): unknown {
  if (!hasOwn(value, field)) return undefined;
  return readDataProperty(value, field, field);
}

function parseIdentifier(
  value: unknown,
  field: TaskContractVersionStoreField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\\/]/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
  }
  return value;
}

function parseDigest(
  value: unknown,
  field: TaskContractVersionStoreField,
): string {
  if (typeof value !== "string" || !CONTENT_DIGEST_PATTERN.test(value)) {
    return failInput(field);
  }
  return value;
}

function parseDate(
  value: unknown,
  field: TaskContractVersionStoreField,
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

function parseOptionalIdentifier(
  value: unknown,
  field: TaskContractVersionStoreField,
): string | null {
  if (value === undefined || value === null) return null;
  return parseIdentifier(value, field);
}

function normalizeContract(value: unknown, projectId: ProjectId): TaskContract {
  let parsed: TaskContract;
  try {
    parsed = validateTaskContract(value);
  } catch (error: unknown) {
    if (error instanceof TaskContractValidationError) throw error;
    return failInput("contract");
  }
  if (parsed.projectId !== projectId) return failScope("contract");

  // Contract repository rows have no position column. Repository IDs are a
  // set at this persistence boundary, so canonicalize their order before
  // hashing and before writing the split association rows.
  const repositoryIds = [...parsed.repositoryIds].sort();
  if (repositoryIds.every((id, index) => id === parsed.repositoryIds[index])) {
    return parsed;
  }

  try {
    return validateTaskContract({
      goal: parsed.goal,
      acceptanceCriteria: parsed.acceptanceCriteria,
      projectId: parsed.projectId,
      repositoryIds,
      scope: parsed.scope,
      forbiddenScope: parsed.forbiddenScope,
      constraints: parsed.constraints,
      nonGoals: parsed.nonGoals,
      validationRequirements: parsed.validationRequirements,
      knownRisks: parsed.knownRisks,
      humanGateConditions: parsed.humanGateConditions,
      evidenceRefs: parsed.evidenceRefs,
    });
  } catch (error: unknown) {
    if (error instanceof TaskContractValidationError) throw error;
    return failInput("contract");
  }
}

function canonicalContractJson(contract: TaskContract): string {
  try {
    const serialized = JSON.stringify(contract);
    if (serialized === undefined) return failInvariant();
    return serialized;
  } catch {
    return failInvariant();
  }
}

function digestJson(value: unknown): string {
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
    if (serialized === undefined) return failInvariant();
  } catch {
    return failInvariant();
  }
  return `sha256:${createHash("sha256").update(serialized, "utf8").digest("hex")}`;
}

function digestContract(contract: TaskContract): string {
  return digestJson(JSON.parse(canonicalContractJson(contract)) as unknown);
}

/** Return the canonical immutable value used as the Version content. */
export function normalizeTaskContractVersionContent(
  value: unknown,
): TaskContract {
  let parsed: TaskContract;
  try {
    parsed = validateTaskContract(value);
  } catch (error: unknown) {
    if (error instanceof TaskContractValidationError) throw error;
    return failInput("contract");
  }
  return normalizeContract(parsed, parsed.projectId);
}

/** Compute the content identity that the Version Store persists. */
export function computeTaskContractContentDigest(value: unknown): string {
  return digestContract(normalizeTaskContractVersionContent(value));
}

function repositoryScopeDigest(
  contract: TaskContract,
  repositoryId: string,
): string {
  return digestJson({
    repositoryId,
    scope: contract.scope.filter((entry) => entry.repositoryId === repositoryId),
    forbiddenScope: contract.forbiddenScope.filter(
      (entry) => entry.repositoryId === repositoryId,
    ),
  });
}

function readClock(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return failUnavailable();
  }
  return parseDate(value, "createdAt");
}

function parseGeneratedIdentifier(
  factory: () => string,
  field: "contractRootId" | "contractVersionId",
): string {
  let value: string;
  try {
    value = factory();
  } catch {
    return failUnavailable();
  }
  return parseIdentifier(value, field);
}

function prepareAppend(
  value: TaskContractVersionAppendInput,
  now: () => Date,
): PreparedAppend {
  const input = readExactInput(value, APPEND_FIELDS, APPEND_OPTIONAL_FIELDS);
  let projectId: ProjectId;
  let projectContext: ProjectContext;
  try {
    projectContext = projectScopeWhere(readRequired(input, "projectContext"));
    projectId = projectContext.projectId;
  } catch {
    return failScope("projectContext");
  }

  const contract = normalizeContract(readRequired(input, "contract"), projectId);
  const contentDigest = computeTaskContractContentDigest(contract);
  const rawExpectedDigest = readOptional(input, "contentDigest");
  const expectedContentDigest =
    rawExpectedDigest === undefined
      ? null
      : parseDigest(rawExpectedDigest, "contentDigest");
  if (
    expectedContentDigest !== null &&
    expectedContentDigest !== contentDigest
  ) {
    return failDigest();
  }

  const rawCreatedAt = readOptional(input, "createdAt");
  const createdAt =
    rawCreatedAt === undefined
      ? readClock(now)
      : parseDate(rawCreatedAt, "createdAt");

  return Object.freeze({
    projectContext,
    projectId,
    contract,
    contractRootId:
      readOptional(input, "contractRootId") === undefined
        ? null
        : parseIdentifier(
            readOptional(input, "contractRootId"),
            "contractRootId",
          ),
    requestId: parseIdentifier(readRequired(input, "requestId"), "requestId"),
    requesterUserId: parseIdentifier(
      readRequired(input, "requesterUserId"),
      "requesterUserId",
    ),
    contractVersionId:
      readOptional(input, "contractVersionId") === undefined
        ? null
        : parseIdentifier(
            readOptional(input, "contractVersionId"),
            "contractVersionId",
          ),
    expectedContentDigest,
    createdByUserId: parseOptionalIdentifier(
      readOptional(input, "createdByUserId"),
      "createdByUserId",
    ),
    createdAt,
  });
}

function prepareVersionRead(value: TaskContractVersionReadInput): PreparedVersionRead {
  const input = readExactInput(value, VERSION_READ_FIELDS);
  let projectId: ProjectId;
  try {
    projectId = projectScopeWhere(readRequired(input, "projectContext")).projectId;
  } catch {
    return failScope("projectContext");
  }
  return Object.freeze({
    projectId,
    contractVersionId: parseIdentifier(
      readRequired(input, "contractVersionId"),
      "contractVersionId",
    ),
  });
}

function prepareLatestPendingRead(
  value: TaskContractVersionLatestPendingReadInput,
): PreparedLatestPendingRead {
  const input = readExactInput(
    value,
    LATEST_PENDING_READ_FIELDS,
    LATEST_PENDING_OPTIONAL_FIELDS,
  );
  let projectId: ProjectId;
  try {
    projectId = projectScopeWhere(readRequired(input, "projectContext")).projectId;
  } catch {
    return failScope("projectContext");
  }

  const hasRoot = hasOwn(input, "contractRootId");
  const hasRequest = hasOwn(input, "requestId");
  if (hasRoot === hasRequest) return failInput();

  return Object.freeze({
    projectId,
    contractRootId: hasRoot
      ? parseIdentifier(readRequired(input, "contractRootId"), "contractRootId")
      : null,
    requestId: hasRequest
      ? parseIdentifier(readRequired(input, "requestId"), "requestId")
      : null,
  });
}

function prepareRootRead(value: TaskContractRootReadInput): Readonly<{
  projectId: ProjectId;
  contractRootId: string;
}> {
  const input = readExactInput(value, ROOT_READ_FIELDS);
  let projectId: ProjectId;
  try {
    projectId = projectScopeWhere(readRequired(input, "projectContext")).projectId;
  } catch {
    return failScope("projectContext");
  }
  return Object.freeze({
    projectId,
    contractRootId: parseIdentifier(
      readRequired(input, "contractRootId"),
      "contractRootId",
    ),
  });
}

function cloneDate(value: Date): Date {
  const timestamp = value.getTime();
  if (!Number.isFinite(timestamp)) return failInvariant();
  return new Date(timestamp);
}

function parsePersistedIdentifier(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\\/]/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInvariant();
  }
  return value;
}

function parsePersistedText(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInvariant();
  }
  return value;
}

function parsePersistedDigest(value: unknown): string {
  if (typeof value !== "string" || !CONTENT_DIGEST_PATTERN.test(value)) {
    return failInvariant();
  }
  return value;
}

function parsePersistedDate(value: unknown): Date {
  if (!(value instanceof Date)) return failInvariant();
  return cloneDate(value);
}

function parsePersistedVersionNumber(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > MAX_VERSION_NUMBER
  ) {
    return failInvariant();
  }
  return value;
}

function parseJsonValue(value: unknown): Prisma.JsonValue {
  if (value === null) return null;
  if (
    typeof value === "string" ||
    typeof value === "boolean" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => parseJsonValue(item));
  }
  if (typeof value === "object") {
    const record: Record<string, Prisma.JsonValue> = {};
    for (const [key, item] of Object.entries(value)) {
      record[key] = parseJsonValue(item);
    }
    return record;
  }
  return failInvariant();
}

function toInputJsonValue(value: unknown): Prisma.InputJsonValue {
  // Task Contract fields are validated as arrays or records, so this value
  // cannot be a top-level JSON null. Keep the assertion at this Prisma input
  // boundary rather than weakening the domain contract to `any`.
  return parseJsonValue(value) as Prisma.InputJsonValue;
}

function readRootRecord(
  row: Prisma.ContractRootGetPayload<{ select: typeof ROOT_SELECT }>,
  expectedProjectId: ProjectId,
): TaskContractRootRecord {
  if (row.projectId !== expectedProjectId) return failInvariant();
  return Object.freeze({
    projectId: expectedProjectId,
    contractRootId: parsePersistedIdentifier(row.contractRootId),
    requestId: parsePersistedIdentifier(row.requestId),
    requesterUserId: parsePersistedIdentifier(row.requesterUserId),
    createdAt: parsePersistedDate(row.createdAt),
  });
}

function mapVersionRow(
  row: PersistedVersionRow | PersistedLatestVersionRow,
  expectedProjectId: ProjectId,
): TaskContractVersionRecord {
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
  const versionNumber = parsePersistedVersionNumber(row.versionNumber);
  const contentDigest = parsePersistedDigest(row.contentDigest);
  const createdByUserId =
    row.createdByUserId === null
      ? null
      : parsePersistedIdentifier(row.createdByUserId);
  const rootCreatedAt = parsePersistedDate(row.root.createdAt);
  const createdAt = parsePersistedDate(row.createdAt);

  const repositories = row.repositories.map((repository) => {
    if (
      repository.projectId !== expectedProjectId ||
      repository.contractVersionId !== contractVersionId
    ) {
      return failInvariant();
    }
    return Object.freeze({
      projectId: expectedProjectId,
      contractVersionId,
      repositoryId: parsePersistedIdentifier(repository.repositoryId),
      baseBranch: parsePersistedText(repository.baseBranch),
      baseCommitSha:
        repository.baseCommitSha === null
          ? null
          : parsePersistedText(repository.baseCommitSha),
      scopeDigest: parsePersistedDigest(repository.scopeDigest),
    });
  });
  if (repositories.length === 0) return failInvariant();

  const repositoryIds = repositories
    .map((repository) => repository.repositoryId)
    .sort();
  if (new Set(repositoryIds).size !== repositoryIds.length) return failInvariant();

  let contract: TaskContract;
  try {
    contract = normalizeContract(
      {
        goal: row.goal,
        acceptanceCriteria: parseJsonValue(row.acceptanceCriteria),
        projectId: row.projectId,
        repositoryIds,
        scope: parseJsonValue(row.scope),
        forbiddenScope: parseJsonValue(row.forbiddenScope),
        constraints: parseJsonValue(row.constraints),
        nonGoals: parseJsonValue(row.nonGoals),
        validationRequirements: parseJsonValue(row.validationRequirements),
        knownRisks: parseJsonValue(row.knownRisks),
        humanGateConditions: parseJsonValue(row.humanGateConditions),
        evidenceRefs: parseJsonValue(row.evidenceRefs),
      },
      expectedProjectId,
    );
  } catch (error: unknown) {
    if (error instanceof TaskContractVersionStoreError) throw error;
    if (error instanceof TaskContractValidationError) return failInvariant();
    return failInvariant();
  }

  if (digestContract(contract) !== contentDigest) return failInvariant();
  for (const repository of repositories) {
    if (
      repository.scopeDigest !==
      repositoryScopeDigest(contract, repository.repositoryId)
    ) {
      return failInvariant();
    }
  }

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

function isKnownPrismaUniqueConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function rethrowWrite(error: unknown): never {
  if (
    error instanceof TaskContractVersionStoreError ||
    error instanceof TaskContractValidationError
  ) {
    throw error;
  }
  if (isKnownPrismaUniqueConflict(error)) return failConflict();
  return failUnavailable();
}

function rethrowRead(error: unknown): never {
  if (
    error instanceof TaskContractVersionStoreError ||
    error instanceof TaskContractValidationError
  ) {
    throw error;
  }
  return failUnavailable();
}

async function lockProjectRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<void> {
  const raw = transaction as unknown as {
    $queryRaw?: <T>(query: unknown) => Promise<T>;
    project?: {
      findUnique?: (input: unknown) => Promise<unknown>;
    };
  };

  if (typeof raw.$queryRaw === "function") {
    let rows: unknown;
    try {
      rows = await raw.$queryRaw<unknown[]>(
        Prisma.sql`
          SELECT "project_id"
          FROM "projects"
          WHERE "project_id" = ${projectId}
          FOR UPDATE
        `,
      );
    } catch {
      return failUnavailable();
    }
    if (!Array.isArray(rows)) return failInvariant();
    if (rows.length === 0) return failScope();
    if (rows.length !== 1) return failInvariant();
    return;
  }

  if (raw.project === undefined || typeof raw.project.findUnique !== "function") {
    return failUnavailable();
  }
  let project: unknown;
  try {
    project = await raw.project.findUnique({
      where: { projectId },
      select: { projectId: true },
    });
  } catch {
    return failUnavailable();
  }
  if (project === null) return failScope();
}

async function assertRequestMatches(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  requestId: string,
  requesterUserId: string,
): Promise<void> {
  let row: Prisma.RequestGetPayload<{ select: typeof REQUEST_SELECT }> | null;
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
  } catch {
    return failUnavailable();
  }
  if (
    row === null ||
    row.projectId !== projectId ||
    row.requestId !== requestId ||
    row.requesterUserId !== requesterUserId
  ) {
    return failScope("requesterUserId");
  }
}

async function readRootByInput(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  contractRootId: string,
): Promise<TaskContractRootRecord | null> {
  let row: Prisma.ContractRootGetPayload<{ select: typeof ROOT_SELECT }> | null;
  try {
    row = await transaction.contractRoot.findUnique({
      where: {
        projectId_contractRootId: {
          projectId,
          contractRootId,
        },
      },
      select: ROOT_SELECT,
    });
  } catch {
    return failUnavailable();
  }
  return row === null ? null : readRootRecord(row, projectId);
}

async function readRootByRequest(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  requestId: string,
): Promise<TaskContractRootRecord | null> {
  let row: Prisma.ContractRootGetPayload<{ select: typeof ROOT_SELECT }> | null;
  try {
    row = await transaction.contractRoot.findUnique({
      where: {
        projectId_requestId: {
          projectId,
          requestId,
        },
      },
      select: ROOT_SELECT,
    });
  } catch {
    return failUnavailable();
  }
  return row === null ? null : readRootRecord(row, projectId);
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
      select: REPOSITORY_LOOKUP_SELECT,
    });
  } catch {
    return failUnavailable();
  }

  const declared = new Set(repositoryIds);
  const returned = new Set(rows.map((row) => row.repositoryId));
  if (
    rows.length !== repositoryIds.length ||
    returned.size !== repositoryIds.length ||
    rows.some(
      (row) => row.projectId !== projectId || !declared.has(row.repositoryId),
    )
  ) {
    return failScope("contract");
  }
  return rows;
}

async function resolveRoot(
  transaction: Prisma.TransactionClient,
  prepared: PreparedAppend,
  rootIdFactory: () => string,
): Promise<TaskContractRootRecord> {
  const existing =
    prepared.contractRootId === null
      ? await readRootByRequest(
          transaction,
          prepared.projectId,
          prepared.requestId,
        )
      : await readRootByInput(
          transaction,
          prepared.projectId,
          prepared.contractRootId,
        );

  if (existing !== null) {
    if (
      existing.requestId !== prepared.requestId ||
      existing.requesterUserId !== prepared.requesterUserId
    ) {
      return failConflict("contractRootId");
    }
    return existing;
  }

  await assertRequestMatches(
    transaction,
    prepared.projectId,
    prepared.requestId,
    prepared.requesterUserId,
  );

  const contractRootId =
    prepared.contractRootId ??
    parseGeneratedIdentifier(rootIdFactory, "contractRootId");
  let created: Prisma.ContractRootGetPayload<{ select: typeof ROOT_SELECT }>;
  try {
    created = await transaction.contractRoot.create({
      data: {
        contractRootId,
        projectId: prepared.projectId,
        requestId: prepared.requestId,
        requesterUserId: prepared.requesterUserId,
        createdAt: cloneDate(prepared.createdAt),
      },
      select: ROOT_SELECT,
    });
  } catch (error: unknown) {
    if (isKnownPrismaUniqueConflict(error)) return failConflict("contractRootId");
    return rethrowWrite(error);
  }
  return readRootRecord(created, prepared.projectId);
}

async function nextVersionNumber(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  contractRootId: string,
): Promise<number> {
  let latest: { versionNumber: number } | null;
  try {
    latest = await transaction.contractVersion.findFirst({
      where: { projectId, contractRootId },
      orderBy: [{ versionNumber: "desc" }, { createdAt: "desc" }],
      select: { versionNumber: true },
    });
  } catch {
    return failUnavailable();
  }
  if (latest === null) return 1;
  const current = parsePersistedVersionNumber(latest.versionNumber);
  if (current >= MAX_VERSION_NUMBER) return failConflict("contractVersionId");
  return current + 1;
}

async function assertVersionIdAvailable(
  transaction: Prisma.TransactionClient,
  contractVersionId: string,
): Promise<void> {
  try {
    const existing = await transaction.contractVersion.findUnique({
      where: { contractVersionId },
      select: { contractVersionId: true },
    });
    if (existing !== null) return failConflict("contractVersionId");
  } catch {
    return failUnavailable();
  }
}

async function persistAppend(
  transaction: Prisma.TransactionClient,
  prepared: PreparedAppend,
  rootIdFactory: () => string,
  versionIdFactory: () => string,
): Promise<TaskContractVersionRecord> {
  await lockProjectRow(transaction, prepared.projectId);
  const root = await resolveRoot(transaction, prepared, rootIdFactory);
  const contractVersionId =
    prepared.contractVersionId ??
    parseGeneratedIdentifier(versionIdFactory, "contractVersionId");
  await assertVersionIdAvailable(transaction, contractVersionId);
  const versionNumber = await nextVersionNumber(
    transaction,
    prepared.projectId,
    root.contractRootId,
  );
  const repositories = await assertRepositoriesInProject(
    transaction,
    prepared.projectId,
    prepared.contract.repositoryIds,
  );

  try {
    await transaction.contractVersion.create({
      data: {
        contractVersionId,
        projectId: prepared.projectId,
        contractRootId: root.contractRootId,
        versionNumber,
        goal: prepared.contract.goal,
        acceptanceCriteria: toInputJsonValue(prepared.contract.acceptanceCriteria),
        scope: toInputJsonValue(prepared.contract.scope),
        forbiddenScope: toInputJsonValue(prepared.contract.forbiddenScope),
        constraints: toInputJsonValue(prepared.contract.constraints),
        nonGoals: toInputJsonValue(prepared.contract.nonGoals),
        validationRequirements: toInputJsonValue(
          prepared.contract.validationRequirements,
        ),
        knownRisks: toInputJsonValue(prepared.contract.knownRisks),
        humanGateConditions: toInputJsonValue(
          prepared.contract.humanGateConditions,
        ),
        evidenceRefs: toInputJsonValue(prepared.contract.evidenceRefs),
        contentDigest: digestContract(prepared.contract),
        createdByUserId: prepared.createdByUserId,
        createdAt: cloneDate(prepared.createdAt),
      } satisfies Prisma.ContractVersionUncheckedCreateInput,
    });

    const associationRows: Prisma.ContractRepositoryCreateManyInput[] =
      repositories.map((repository) => ({
        projectId: prepared.projectId,
        contractVersionId,
        repositoryId: repository.repositoryId,
        baseBranch: repository.baseBranch,
        baseCommitSha: repository.currentCommitSha,
        scopeDigest: repositoryScopeDigest(
          prepared.contract,
          repository.repositoryId,
        ),
      }));
    const inserted = await transaction.contractRepository.createMany({
      data: associationRows,
    });
    if (inserted.count !== associationRows.length) return failInvariant();
  } catch (error: unknown) {
    return rethrowWrite(error);
  }

  let row: PersistedVersionRow | null;
  try {
    row = await transaction.contractVersion.findUnique({
      where: { contractVersionId },
      select: TASK_CONTRACT_VERSION_SELECT,
    });
  } catch {
    return failUnavailable();
  }
  if (row === null) return failInvariant();
  return mapVersionRow(row, prepared.projectId);
}

export class TaskContractVersionStore implements TaskContractVersionStorePort {
  private readonly now!: () => Date;
  private readonly contractRootIdFactory!: () => string;
  private readonly contractVersionIdFactory!: () => string;
  private readonly runInTransaction!: TaskContractTransactionRunner;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    options: TaskContractVersionStoreOptions = {},
    transactionRunner?: TaskContractTransactionRunner,
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function") ||
      (options.contractRootIdFactory !== undefined &&
        typeof options.contractRootIdFactory !== "function") ||
      (options.contractVersionIdFactory !== undefined &&
        typeof options.contractVersionIdFactory !== "function")
    ) {
      return failUnavailable();
    }

    this.now = options.now ?? (() => new Date());
    this.contractRootIdFactory = options.contractRootIdFactory ?? randomUUID;
    this.contractVersionIdFactory =
      options.contractVersionIdFactory ?? randomUUID;

    if (transactionRunner !== undefined) {
      if (typeof transactionRunner !== "function") return failUnavailable();
      this.runInTransaction = transactionRunner;
      return;
    }

    if (!("$transaction" in client)) return failUnavailable();
    this.runInTransaction = <T>(
      operation: TaskContractTransactionOperation<T>,
    ): Promise<T> =>
      client.$transaction((transaction: Prisma.TransactionClient) =>
        operation(transaction),
      );
  }

  async append(
    input: TaskContractVersionAppendInput,
  ): Promise<TaskContractVersionRecord> {
    const prepared = prepareAppend(input, this.now);
    try {
      return await this.runInTransaction((transaction) =>
        persistAppend(
          transaction,
          prepared,
          this.contractRootIdFactory,
          this.contractVersionIdFactory,
        ),
      );
    } catch (error: unknown) {
      return rethrowWrite(error);
    }
  }

  async create(
    input: TaskContractVersionAppendInput,
  ): Promise<TaskContractVersionRecord> {
    return this.append(input);
  }

  async read(
    input: TaskContractVersionReadInput,
  ): Promise<TaskContractVersionRecord | null> {
    const prepared = prepareVersionRead(input);
    try {
      return await this.runInTransaction(async (transaction) => {
        const row = await transaction.contractVersion.findUnique({
          where: {
            projectId_contractVersionId: {
              projectId: prepared.projectId,
              contractVersionId: prepared.contractVersionId,
            },
          },
          select: TASK_CONTRACT_VERSION_SELECT,
        });
        return row === null ? null : mapVersionRow(row, prepared.projectId);
      });
    } catch (error: unknown) {
      return rethrowRead(error);
    }
  }

  async readLatestPending(
    input: TaskContractVersionLatestPendingReadInput,
  ): Promise<TaskContractVersionRecord | null> {
    const prepared = prepareLatestPendingRead(input);
    try {
      return await this.runInTransaction(async (transaction) => {
        const root =
          prepared.contractRootId === null
            ? prepared.requestId === null
              ? failInvariant()
              : await readRootByRequest(
                  transaction,
                  prepared.projectId,
                  prepared.requestId,
                )
            : await readRootByInput(
                transaction,
                prepared.projectId,
                prepared.contractRootId,
              );
        if (root === null) return null;

        const row = await transaction.contractVersion.findFirst({
          where: {
            projectId: prepared.projectId,
            contractRootId: root.contractRootId,
          },
          orderBy: [{ versionNumber: "desc" }, { createdAt: "desc" }],
          select: TASK_CONTRACT_VERSION_LATEST_SELECT,
        });
        if (row === null) return null;

        const hasApprovedDecision = row.approvals.some(
          (approval) => approval.decision === "APPROVED",
        );
        return hasApprovedDecision ? null : mapVersionRow(row, prepared.projectId);
      });
    } catch (error: unknown) {
      return rethrowRead(error);
    }
  }

  async readRoot(
    input: TaskContractRootReadInput,
  ): Promise<TaskContractRootRecord | null> {
    const prepared = prepareRootRead(input);
    try {
      return await this.runInTransaction((transaction) =>
        readRootByInput(transaction, prepared.projectId, prepared.contractRootId),
      );
    } catch (error: unknown) {
      return rethrowRead(error);
    }
  }

  /** Contract Versions have no mutation path; revisions are new rows. */
  async update(_input: unknown): Promise<never> {
    void _input;
    return failImmutable();
  }

  /** Contract Versions have no deletion path, including approved rows. */
  async delete(_input: unknown): Promise<never> {
    void _input;
    return failImmutable();
  }

  appendVersion(input: TaskContractVersionAppendInput): Promise<TaskContractVersionRecord> {
    return this.append(input);
  }

  createVersion(input: TaskContractVersionAppendInput): Promise<TaskContractVersionRecord> {
    return this.append(input);
  }

  readVersion(input: TaskContractVersionReadInput): Promise<TaskContractVersionRecord | null> {
    return this.read(input);
  }

  readLatestPendingVersion(
    input: TaskContractVersionLatestPendingReadInput,
  ): Promise<TaskContractVersionRecord | null> {
    return this.readLatestPending(input);
  }

  updateVersion(input: unknown): Promise<never> {
    return this.update(input);
  }

  deleteVersion(input: unknown): Promise<never> {
    return this.delete(input);
  }
}

export { TaskContractVersionStore as ImmutableTaskContractVersionStore };

export function createTaskContractVersionStore(
  client: PrismaClient,
  options: TaskContractVersionStoreOptions = {},
): TaskContractVersionStore {
  return new TaskContractVersionStore(client, options);
}

/** Bind the Store to a caller-owned transaction without opening a nested one. */
export function createTransactionBoundTaskContractVersionStore(
  transaction: Prisma.TransactionClient,
  options: TaskContractVersionStoreOptions = {},
): TaskContractVersionStore {
  const runInTransaction: TaskContractTransactionRunner = async <T>(
    operation: TaskContractTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new TaskContractVersionStore(transaction, options, runInTransaction);
}

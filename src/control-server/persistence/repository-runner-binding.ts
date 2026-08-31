import { randomUUID } from "node:crypto";
import type {
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  evaluateProjectScope,
  PROJECT_SCOPE_ALLOWED_OUTCOME,
} from "@/src/control-server/authorization/project-scope.js";
import { parseProjectOperation } from "@/src/control-server/authorization/role-permissions-contract.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseRestoreGeneration } from "@/src/shared/contracts.js";
import { updateWithExpectedVersion } from "@/src/control-server/persistence/version-guard.js";

export const REPOSITORY_RUNNER_BINDING_STATUSES = [
  "ALLOWED",
  "REVOKED",
] as const;

export type RepositoryRunnerBindingStatus =
  (typeof REPOSITORY_RUNNER_BINDING_STATUSES)[number];

export const REPOSITORY_STATUSES = ["ACTIVE", "DISABLED"] as const;
export type RepositoryStatus = (typeof REPOSITORY_STATUSES)[number];

export const RUNNER_STATUSES = [
  "PAUSED",
  "AVAILABLE",
  "OFFLINE",
  "REVOKED",
] as const;
export type RunnerStatus = (typeof RUNNER_STATUSES)[number];

export const RUNNER_BINDING_STATUSES = ["ACTIVE", "REVOKED"] as const;
export type RunnerBindingStatus = (typeof RUNNER_BINDING_STATUSES)[number];

export const REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE =
  "REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT" as const;
export const REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE =
  "REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED" as const;
export const REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE =
  "REPOSITORY_RUNNER_BINDING_INPUT_INVALID" as const;
export const REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE =
  "REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID" as const;
export const REPOSITORY_RUNNER_BINDING_INVARIANT_VIOLATION_CODE =
  "REPOSITORY_RUNNER_BINDING_INVARIANT_VIOLATION" as const;
export const REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE =
  "REPOSITORY_RUNNER_BINDING_UNAVAILABLE" as const;

export type RepositoryRunnerBindingRepositoryErrorCode =
  | typeof REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE
  | typeof REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE
  | typeof REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE
  | typeof REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE
  | typeof REPOSITORY_RUNNER_BINDING_INVARIANT_VIOLATION_CODE
  | typeof REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE;

const ERROR_MESSAGES: Readonly<
  Record<RepositoryRunnerBindingRepositoryErrorCode, string>
> = {
  [REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE]:
    "Repository Runner Binding version conflict.",
  [REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE]:
    "Repository Runner Binding authorization required.",
  [REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE]:
    "Invalid Repository Runner Binding input.",
  [REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE]:
    "Repository Runner Binding configuration is invalid.",
  [REPOSITORY_RUNNER_BINDING_INVARIANT_VIOLATION_CODE]:
    "Repository Runner Binding persistence invariant violated.",
  [REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE]:
    "Repository Runner Binding persistence is unavailable.",
};

/** Binding errors never contain a repository identifier, path, credential, or database detail. */
export class RepositoryRunnerBindingRepositoryError extends Error {
  constructor(
    readonly code: RepositoryRunnerBindingRepositoryErrorCode,
    readonly field?: string,
  ) {
    super(
      code === REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE &&
        field !== undefined
        ? `Invalid Repository Runner Binding input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.name = "RepositoryRunnerBindingRepositoryError";
  }
}

export type RepositoryRunnerBindingErrorCode =
  RepositoryRunnerBindingRepositoryErrorCode;
export { RepositoryRunnerBindingRepositoryError as RepositoryRunnerBindingError };

export type RepositoryRunnerBindingAuthorizeInput = Readonly<{
  authorization: unknown;
  repositoryId: unknown;
  runnerId: unknown;
  expectedVersion?: unknown;
}>;

export type RepositoryRunnerBindingRevokeInput = Readonly<{
  authorization: unknown;
  repositoryId: unknown;
  runnerId: unknown;
  expectedVersion: unknown;
}>;

export type RepositoryRunnerBindingReadInput = Readonly<{
  projectContext: unknown;
  repositoryId: unknown;
  runnerId: unknown;
  ownerUserId?: unknown;
}>;

export type RepositoryRunnerBindingRecord = Readonly<{
  repositoryRunnerBindingId: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  authorizedByUserId: string;
  status: RepositoryRunnerBindingStatus;
  projectVersion: number;
  repositoryStatus: RepositoryStatus;
  repositoryVersion: number;
  runnerStatus: RunnerStatus;
  runnerVersion: number;
  runnerBindingStatus: RunnerBindingStatus;
  runnerBindingVersion: number;
  ownerVersion: number;
  version: number;
  authorizedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}>;

export type RepositoryRunnerBindingOptions = Readonly<{
  client: PrismaClient;
  bindingIdFactory?: () => string;
  now?: () => Date;
}>;

export interface RepositoryRunnerBindingReadPort {
  read(
    input: RepositoryRunnerBindingReadInput,
  ): Promise<RepositoryRunnerBindingRecord | null>;
}

export interface RepositoryRunnerBindingPort
  extends RepositoryRunnerBindingReadPort {
  authorize(
    input: RepositoryRunnerBindingAuthorizeInput,
  ): Promise<RepositoryRunnerBindingRecord>;
  revoke(
    input: RepositoryRunnerBindingRevokeInput,
  ): Promise<RepositoryRunnerBindingRecord>;
}

type PreparedIdentity = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  actorUserId?: string;
  ownerUserId?: string;
  expectedVersion?: number;
}>;

type PreparedAuthorization = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  actorUserId: string;
}>;

type ProjectRow = Readonly<{
  projectId: string;
  version: number;
}>;

type RepositoryRow = Readonly<{
  repositoryId: string;
  projectId: string;
  status: string;
  version: number;
}>;

type RunnerRow = Readonly<{
  runnerId: string;
  ownerUserId: string;
  status: string;
  version: number;
}>;

type RunnerBindingRow = Readonly<{
  runnerBindingId: string;
  projectId: string;
  runnerId: string;
  status: string;
  version: number;
}>;

type OwnerRow = Readonly<{
  userId: string;
  version: number;
}>;

type RepositoryRunnerBindingRow = Readonly<{
  repositoryRunnerBindingId: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  status: string;
  authorizedByUserId: string;
  authorizedAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

type BindingSnapshot = Readonly<{
  project: ProjectRow;
  repository: RepositoryRow;
  runner: RunnerRow;
  owner: OwnerRow;
  runnerBinding: RunnerBindingRow;
  repositoryRunnerBinding: RepositoryRunnerBindingRow;
}>;

const PROJECT_SELECT = {
  projectId: true,
  version: true,
} satisfies Prisma.ProjectSelect;

const REPOSITORY_SELECT = {
  repositoryId: true,
  projectId: true,
  status: true,
  version: true,
} satisfies Prisma.RepositorySelect;

const RUNNER_SELECT = {
  runnerId: true,
  ownerUserId: true,
  status: true,
  version: true,
} satisfies Prisma.RunnerSelect;

const RUNNER_BINDING_SELECT = {
  runnerBindingId: true,
  projectId: true,
  runnerId: true,
  status: true,
  version: true,
} satisfies Prisma.RunnerBindingSelect;

const OWNER_SELECT = {
  userId: true,
  version: true,
} satisfies Prisma.UserSelect;

const REPOSITORY_RUNNER_BINDING_SELECT = {
  repositoryRunnerBindingId: true,
  projectId: true,
  repositoryId: true,
  runnerId: true,
  status: true,
  authorizedByUserId: true,
  authorizedAt: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.RepositoryRunnerBindingSelect;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const SAFE_ID_PATTERN = /^[^\s\u0000-\u001f\u007f\\/]+$/u;

function isSafeOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    SAFE_ID_PATTERN.test(value)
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

function fail(
  code: RepositoryRunnerBindingRepositoryErrorCode,
  field?: string,
): never {
  throw new RepositoryRunnerBindingRepositoryError(code, field);
}

function failInput(field?: string): never {
  return fail(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE, field);
}

function failAuthorization(): never {
  return fail(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE);
}

function failInvariant(): never {
  return fail(REPOSITORY_RUNNER_BINDING_INVARIANT_VIOLATION_CODE);
}

function failUnavailable(): never {
  return fail(REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE);
}

function isAllowedField(field: string, allowedFields: ReadonlySet<string>): boolean {
  return allowedFields.has(field);
}

function readInput(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return failInput();
  }

  let keys: readonly (string | symbol)[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  for (const key of keys) {
    if (typeof key !== "string" || !isAllowedField(key, allowedFields)) {
      return failInput();
    }
  }

  return value;
}

function readOwnValue(
  input: Record<string, unknown>,
  field: string,
): { present: boolean; value?: unknown } {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return failInput(field);
  }

  if (descriptor === undefined) {
    return { present: false };
  }
  if (!("value" in descriptor) || descriptor.value === undefined) {
    return failInput(field);
  }
  return { present: true, value: descriptor.value };
}

function requireOwnValue(
  input: Record<string, unknown>,
  field: string,
): unknown {
  const result = readOwnValue(input, field);
  if (!result.present) {
    return failInput(field);
  }
  return result.value;
}

function parseIdentifier(value: unknown, field: string): string {
  if (!isSafeOpaqueIdentifier(value)) {
    return failInput(field);
  }
  return value;
}

function parseExpectedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInput("expectedVersion");
  }
  return value;
}

function parseProjectScope(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    return failInput("projectContext");
  }
}

/**
 * Accept only the ALLOWED decision shape produced by the server Project Scope
 * boundary. The actor comes from that decision's principal; mutation callers
 * cannot supply a separate ownerUserId or actor field.
 */
function parseAuthorization(value: unknown): PreparedAuthorization {
  const input = readInput(
    value,
    new Set([
      "outcome",
      "principal",
      "projectContext",
      "operationKey",
      "recordProjectId",
      "restoreGeneration",
    ]),
  );
  const outcome = requireOwnValue(input, "outcome");
  if (outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME) {
    return failAuthorization();
  }

  const principalValue = requireOwnValue(input, "principal");
  const principal = readInput(
    principalValue,
    new Set(["actorKind", "actorId"]),
  );
  const actorKind = requireOwnValue(principal, "actorKind");
  if (actorKind !== "USER") {
    return failAuthorization();
  }

  const actorUserId = parseIdentifier(
    requireOwnValue(principal, "actorId"),
    "actorId",
  );
  const projectContextValue = requireOwnValue(input, "projectContext");
  const projectContext = parseProjectScope(
    projectContextValue,
  );
  const projectId = projectScopeWhere(projectContext).projectId;
  const operationKey = requireOwnValue(input, "operationKey");
  parseProjectOperation(operationKey);
  const recordProjectId = parseIdentifier(
    requireOwnValue(input, "recordProjectId"),
    "recordProjectId",
  );
  if (recordProjectId !== projectId) {
    return failAuthorization();
  }
  const restoreGenerationValue = requireOwnValue(input, "restoreGeneration");
  parseRestoreGeneration(restoreGenerationValue);

  // The decision is an in-process capability. Re-evaluate its source fields
  // through the Project Scope boundary so a structurally identical object
  // with a copied actor ID cannot authorize a mutation.
  const revalidated = evaluateProjectScope({
    principal: principalValue,
    projectContext: projectContextValue,
    operationKey,
    record: { projectId: recordProjectId },
    restoreGeneration: restoreGenerationValue,
    currentRestoreGeneration: restoreGenerationValue,
  });
  if (
    revalidated.decision.outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME ||
    revalidated.decision.principal.actorKind !== actorKind ||
    revalidated.decision.principal.actorId !== actorUserId
  ) {
    return failAuthorization();
  }

  return Object.freeze({
    projectContext,
    projectId,
    actorUserId,
  });
}

function prepareIdentity(
  value: unknown,
  mode: "authorize" | "revoke" | "read",
): PreparedIdentity {
  const allowedFields = new Set([
    ...(mode === "read" ? ["projectContext", "ownerUserId"] : ["authorization"]),
    "repositoryId",
    "runnerId",
    ...(mode === "revoke" ? ["expectedVersion"] : []),
    ...(mode === "authorize" ? ["expectedVersion"] : []),
  ]);
  const input = readInput(value, allowedFields);
  let projectContext: ProjectContext;
  let projectId: string;
  let actorUserId: string | undefined;
  if (mode === "read") {
    projectContext = parseProjectScope(
      requireOwnValue(input, "projectContext"),
    );
    projectId = projectScopeWhere(projectContext).projectId;
  } else {
    const authorization = parseAuthorization(
      requireOwnValue(input, "authorization"),
    );
    projectContext = authorization.projectContext;
    projectId = authorization.projectId;
    actorUserId = authorization.actorUserId;
  }
  const repositoryId = parseIdentifier(
    requireOwnValue(input, "repositoryId"),
    "repositoryId",
  );
  const runnerId = parseIdentifier(
    requireOwnValue(input, "runnerId"),
    "runnerId",
  );

  const ownerField =
    mode === "read"
      ? readOwnValue(input, "ownerUserId")
      : { present: false };
  const ownerUserId =
    ownerField.present
      ? parseIdentifier(ownerField.value, "ownerUserId")
      : undefined;

  const expectedField = readOwnValue(input, "expectedVersion");
  const expectedVersion = expectedField.present
    ? parseExpectedVersion(expectedField.value)
    : undefined;
  if (mode === "revoke" && expectedVersion === undefined) {
    return failInput("expectedVersion");
  }

  return Object.freeze({
    projectContext,
    projectId,
    repositoryId,
    runnerId,
    ...(actorUserId === undefined ? {} : { actorUserId }),
    ...(ownerUserId === undefined ? {} : { ownerUserId }),
    ...(expectedVersion === undefined ? {} : { expectedVersion }),
  });
}

function parseDate(value: unknown): Date {
  if (!(value instanceof Date)) {
    return failInvariant();
  }

  let timestamp: number;
  try {
    timestamp = value.getTime();
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) {
    return failInvariant();
  }
  return new Date(timestamp);
}

function parseVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInvariant();
  }
  return value;
}

function parsePersistedIdentifier(
  value: unknown,
  expected: string,
): string {
  if (!isSafeOpaqueIdentifier(value) || value !== expected) {
    return failInvariant();
  }
  return value;
}

function parseStatus<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    return failInvariant();
  }
  return value as T;
}

function parseOptions(options: RepositoryRunnerBindingOptions): {
  client: PrismaClient;
  bindingIdFactory: () => string;
  now: () => Date;
} {
  if (
    typeof options !== "object" ||
    options === null ||
    typeof options.client !== "object" ||
    options.client === null ||
    (options.bindingIdFactory !== undefined &&
      typeof options.bindingIdFactory !== "function") ||
    (options.now !== undefined && typeof options.now !== "function")
  ) {
    return fail(REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE);
  }

  return {
    client: options.client,
    bindingIdFactory: options.bindingIdFactory ?? randomUUID,
    now: options.now ?? (() => new Date()),
  };
}

function snapshotRecord(
  snapshot: BindingSnapshot,
): RepositoryRunnerBindingRecord {
  const projectId = parsePersistedIdentifier(
    snapshot.project.projectId,
    snapshot.repositoryRunnerBinding.projectId,
  );
  const repositoryId = parsePersistedIdentifier(
    snapshot.repository.repositoryId,
    snapshot.repositoryRunnerBinding.repositoryId,
  );
  if (snapshot.repository.projectId !== projectId) {
    return failInvariant();
  }
  const runnerId = parsePersistedIdentifier(
    snapshot.runner.runnerId,
    snapshot.repositoryRunnerBinding.runnerId,
  );
  if (
    snapshot.runnerBinding.projectId !== projectId ||
    snapshot.runnerBinding.runnerId !== runnerId
  ) {
    return failInvariant();
  }

  const ownerUserId = parsePersistedIdentifier(
    snapshot.runner.ownerUserId,
    snapshot.owner.userId,
  );
  const authorizedByUserId = parsePersistedIdentifier(
    snapshot.repositoryRunnerBinding.authorizedByUserId,
    ownerUserId,
  );
  const repositoryRunnerBindingId = parsePersistedIdentifier(
    snapshot.repositoryRunnerBinding.repositoryRunnerBindingId,
    snapshot.repositoryRunnerBinding.repositoryRunnerBindingId,
  );

  return Object.freeze({
    repositoryRunnerBindingId,
    projectId,
    repositoryId,
    runnerId,
    ownerUserId,
    authorizedByUserId,
    status: parseStatus(
      snapshot.repositoryRunnerBinding.status,
      REPOSITORY_RUNNER_BINDING_STATUSES,
    ),
    projectVersion: parseVersion(snapshot.project.version),
    repositoryStatus: parseStatus(
      snapshot.repository.status,
      REPOSITORY_STATUSES,
    ),
    repositoryVersion: parseVersion(snapshot.repository.version),
    runnerStatus: parseStatus(snapshot.runner.status, RUNNER_STATUSES),
    runnerVersion: parseVersion(snapshot.runner.version),
    runnerBindingStatus: parseStatus(
      snapshot.runnerBinding.status,
      RUNNER_BINDING_STATUSES,
    ),
    runnerBindingVersion: parseVersion(snapshot.runnerBinding.version),
    ownerVersion: parseVersion(snapshot.owner.version),
    version: parseVersion(snapshot.repositoryRunnerBinding.version),
    authorizedAt: parseDate(snapshot.repositoryRunnerBinding.authorizedAt),
    createdAt: parseDate(snapshot.repositoryRunnerBinding.createdAt),
    updatedAt: parseDate(snapshot.repositoryRunnerBinding.updatedAt),
  });
}

async function loadSnapshot(
  transaction: Prisma.TransactionClient,
  identity: PreparedIdentity,
): Promise<BindingSnapshot | null> {
  const repositoryRunnerBinding =
    await transaction.repositoryRunnerBinding.findUnique({
      where: {
        projectId_repositoryId_runnerId: {
          projectId: identity.projectId,
          repositoryId: identity.repositoryId,
          runnerId: identity.runnerId,
        },
      },
      select: REPOSITORY_RUNNER_BINDING_SELECT,
    });

  if (repositoryRunnerBinding === null) {
    return null;
  }

  const project = await transaction.project.findUnique({
    where: { projectId: identity.projectId },
    select: PROJECT_SELECT,
  });
  const repository = await transaction.repository.findUnique({
    where: {
      projectId_repositoryId: {
        projectId: identity.projectId,
        repositoryId: identity.repositoryId,
      },
    },
    select: REPOSITORY_SELECT,
  });
  const runner = await transaction.runner.findUnique({
    where: { runnerId: identity.runnerId },
    select: RUNNER_SELECT,
  });
  const runnerBinding = await transaction.runnerBinding.findUnique({
    where: {
      projectId_runnerId: {
        projectId: identity.projectId,
        runnerId: identity.runnerId,
      },
    },
    select: RUNNER_BINDING_SELECT,
  });

  if (
    project === null ||
    repository === null ||
    runner === null ||
    runnerBinding === null
  ) {
    return null;
  }

  const owner = await transaction.user.findUnique({
    where: { userId: runner.ownerUserId },
    select: OWNER_SELECT,
  });
  if (owner === null) {
    return null;
  }

  return {
    project,
    repository,
    runner,
    owner,
    runnerBinding,
    repositoryRunnerBinding,
  };
}

function assertWritableSnapshot(snapshot: BindingSnapshot): void {
  const record = snapshotRecord(snapshot);
  if (
    record.repositoryStatus !== "ACTIVE" ||
    record.runnerStatus === "REVOKED" ||
    record.runnerBindingStatus !== "ACTIVE"
  ) {
    return failAuthorization();
  }
}

function assertOwner(
  snapshot: BindingSnapshot,
  actorUserId: string,
): void {
  const record = snapshotRecord(snapshot);
  if (record.ownerUserId !== actorUserId) {
    return failAuthorization();
  }
}

function validNow(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return failUnavailable();
  }
  return parseDate(value);
}

function generatedBindingId(bindingIdFactory: () => string): string {
  let value: string;
  try {
    value = bindingIdFactory();
  } catch {
    return fail(REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE);
  }
  if (!isSafeOpaqueIdentifier(value)) {
    return fail(REPOSITORY_RUNNER_BINDING_CONFIGURATION_INVALID_CODE);
  }
  return value;
}

function isPrismaCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  try {
    return (error as { code?: unknown }).code === code;
  } catch {
    return false;
  }
}

function rethrowPersistenceError(error: unknown): never {
  if (error instanceof RepositoryRunnerBindingRepositoryError) {
    throw error;
  }
  if (isPrismaCode(error, "P2002") || isPrismaCode(error, "P2034")) {
    return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
  }
  return failUnavailable();
}

async function readInTransaction(
  transaction: Prisma.TransactionClient,
  identity: PreparedIdentity,
): Promise<RepositoryRunnerBindingRecord | null> {
  const snapshot = await loadSnapshot(transaction, identity);
  if (snapshot === null) {
    return null;
  }
  const record = snapshotRecord(snapshot);
  if (
    identity.ownerUserId !== undefined &&
    record.ownerUserId !== identity.ownerUserId
  ) {
    return null;
  }
  return record;
}

/**
 * Server-side persistence for the Project-scoped Repository/Runner allow
 * record. Repository registration remains a separate Repository row; this
 * adapter only records the Runner Owner's explicit ALLOWED/REVOKED decision.
 * Every mutation re-reads the four current Project-scoped records in one
 * serializable transaction and never accepts a client Project ID as scope.
 */
export class RepositoryRunnerBindingRepository
  implements RepositoryRunnerBindingPort
{
  private readonly client: PrismaClient;
  private readonly bindingIdFactory: () => string;
  private readonly now: () => Date;

  constructor(options: RepositoryRunnerBindingOptions) {
    const parsed = parseOptions(options);
    this.client = parsed.client;
    this.bindingIdFactory = parsed.bindingIdFactory;
    this.now = parsed.now;
  }

  async read(
    input: RepositoryRunnerBindingReadInput,
  ): Promise<RepositoryRunnerBindingRecord | null> {
    const identity = prepareIdentity(input, "read");
    try {
      return await this.client.$transaction((transaction) =>
        readInTransaction(transaction, identity),
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async authorize(
    input: RepositoryRunnerBindingAuthorizeInput,
  ): Promise<RepositoryRunnerBindingRecord> {
    const identity = prepareIdentity(input, "authorize");
    const actorUserId = identity.actorUserId;
    if (actorUserId === undefined) {
      return failAuthorization();
    }

    try {
      return await this.client.$transaction(
        async (transaction) => {
          const snapshot = await loadSnapshot(transaction, identity);
          if (snapshot === null) {
            const project = await transaction.project.findUnique({
              where: { projectId: identity.projectId },
              select: PROJECT_SELECT,
            });
            const repository = await transaction.repository.findUnique({
              where: {
                projectId_repositoryId: {
                  projectId: identity.projectId,
                  repositoryId: identity.repositoryId,
                },
              },
              select: REPOSITORY_SELECT,
            });
            const runner = await transaction.runner.findUnique({
              where: { runnerId: identity.runnerId },
              select: RUNNER_SELECT,
            });
            const runnerBinding = await transaction.runnerBinding.findUnique({
              where: {
                projectId_runnerId: {
                  projectId: identity.projectId,
                  runnerId: identity.runnerId,
                },
              },
              select: RUNNER_BINDING_SELECT,
            });

            if (
              project === null ||
              repository === null ||
              runner === null ||
              runnerBinding === null
            ) {
              return failAuthorization();
            }

            const owner = await transaction.user.findUnique({
              where: { userId: runner.ownerUserId },
              select: OWNER_SELECT,
            });
            if (owner === null) {
              return failAuthorization();
            }

            const status = parseStatus(repository.status, REPOSITORY_STATUSES);
            const runnerStatus = parseStatus(runner.status, RUNNER_STATUSES);
            const runnerBindingStatus = parseStatus(
              runnerBinding.status,
              RUNNER_BINDING_STATUSES,
            );
            parsePersistedIdentifier(project.projectId, identity.projectId);
            parsePersistedIdentifier(repository.repositoryId, identity.repositoryId);
            parsePersistedIdentifier(repository.projectId, identity.projectId);
            parsePersistedIdentifier(runner.runnerId, identity.runnerId);
            parsePersistedIdentifier(runner.ownerUserId, owner.userId);
            parsePersistedIdentifier(owner.userId, runner.ownerUserId);
            parsePersistedIdentifier(runnerBinding.projectId, identity.projectId);
            parsePersistedIdentifier(runnerBinding.runnerId, identity.runnerId);
            parseVersion(project.version);
            parseVersion(repository.version);
            parseVersion(runner.version);
            parseVersion(runnerBinding.version);
            parseVersion(owner.version);
            if (
              project.projectId !== identity.projectId ||
              repository.projectId !== identity.projectId ||
              repository.repositoryId !== identity.repositoryId ||
              runner.runnerId !== identity.runnerId ||
              runnerBinding.projectId !== identity.projectId ||
              runnerBinding.runnerId !== identity.runnerId ||
              owner.userId !== runner.ownerUserId ||
              status !== "ACTIVE" ||
              runnerStatus === "REVOKED" ||
              runnerBindingStatus !== "ACTIVE" ||
              owner.userId !== actorUserId
            ) {
              return failAuthorization();
            }
            if (
              identity.expectedVersion !== undefined &&
              identity.expectedVersion !== 0
            ) {
              return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
            }

            const authorizedAt = validNow(this.now);
            const createdAt = authorizedAt;
            const updatedAt = authorizedAt;
            const repositoryRunnerBindingId = generatedBindingId(
              this.bindingIdFactory,
            );
            await transaction.repositoryRunnerBinding.create({
              data: {
                repositoryRunnerBindingId,
                projectId: identity.projectId,
                repositoryId: identity.repositoryId,
                runnerId: identity.runnerId,
                status: "ALLOWED",
                authorizedByUserId: actorUserId,
                authorizedAt,
                version: 0,
                createdAt,
                updatedAt,
              },
              select: REPOSITORY_RUNNER_BINDING_SELECT,
            });

            const created = await readInTransaction(transaction, identity);
            if (created === null || created.status !== "ALLOWED") {
              return failInvariant();
            }
            return created;
          }

          assertOwner(snapshot, actorUserId);
          assertWritableSnapshot(snapshot);
          const current = snapshotRecord(snapshot);
          if (current.status !== "ALLOWED" && current.status !== "REVOKED") {
            return failInvariant();
          }

          const expectedVersion = identity.expectedVersion;
          if (expectedVersion === undefined) {
            return fail(
              REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE,
            );
          }
          const authorizedAt = validNow(this.now);
          const guardResult = await updateWithExpectedVersion(
            async (mutation) => {
              const version = mutation.where.version;
              const updatedAt = mutation.data.updatedAt;
              if (
                typeof version !== "number" ||
                !(updatedAt instanceof Date)
              ) {
                return failInvariant();
              }
              const updated =
                await transaction.repositoryRunnerBinding.updateMany({
                  where: {
                    projectId: identity.projectId,
                    repositoryId: identity.repositoryId,
                    runnerId: identity.runnerId,
                    status: current.status,
                    version,
                  },
                  data: {
                    status: "ALLOWED",
                    authorizedByUserId: actorUserId,
                    authorizedAt,
                    version: { increment: 1 },
                    updatedAt,
                  },
                });
              return updated.count;
            },
            {
              where: {
                projectId: identity.projectId,
                repositoryId: identity.repositoryId,
                runnerId: identity.runnerId,
                status: current.status,
              },
              expectedVersion,
              data: {
                status: "ALLOWED",
                authorizedByUserId: actorUserId,
                authorizedAt,
              },
              updatedAt: authorizedAt,
            },
          );
          if (guardResult.status === "rejected") {
            return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
          }

          const updated = await readInTransaction(transaction, identity);
          if (updated === null || updated.status !== "ALLOWED") {
            return failInvariant();
          }
          return updated;
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  /** Create is an explicit alias for the first allow/re-authorize command. */
  async create(
    input: RepositoryRunnerBindingAuthorizeInput,
  ): Promise<RepositoryRunnerBindingRecord> {
    return this.authorize(input);
  }

  /** Allow is a short alias used by callers that model the state transition. */
  async allow(
    input: RepositoryRunnerBindingAuthorizeInput,
  ): Promise<RepositoryRunnerBindingRecord> {
    return this.authorize(input);
  }

  async revoke(
    input: RepositoryRunnerBindingRevokeInput,
  ): Promise<RepositoryRunnerBindingRecord> {
    const identity = prepareIdentity(input, "revoke");
    const actorUserId = identity.actorUserId;
    const expectedVersion = identity.expectedVersion;
    if (actorUserId === undefined || expectedVersion === undefined) {
      return failAuthorization();
    }

    try {
      return await this.client.$transaction(
        async (transaction) => {
          const snapshot = await loadSnapshot(transaction, identity);
          if (snapshot === null) {
            return fail(
              REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE,
            );
          }
          assertOwner(snapshot, actorUserId);
          assertWritableSnapshot(snapshot);
          const current = snapshotRecord(snapshot);
          if (current.status !== "ALLOWED") {
            return fail(
              REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE,
            );
          }

          const revokedAt = validNow(this.now);
          const guardResult = await updateWithExpectedVersion(
            async (mutation) => {
              const version = mutation.where.version;
              const updatedAt = mutation.data.updatedAt;
              if (
                typeof version !== "number" ||
                !(updatedAt instanceof Date)
              ) {
                return failInvariant();
              }
              const updated =
                await transaction.repositoryRunnerBinding.updateMany({
                  where: {
                    projectId: identity.projectId,
                    repositoryId: identity.repositoryId,
                    runnerId: identity.runnerId,
                    status: "ALLOWED",
                    version,
                  },
                  data: {
                    status: "REVOKED",
                    version: { increment: 1 },
                    updatedAt,
                  },
                });
              return updated.count;
            },
            {
              where: {
                projectId: identity.projectId,
                repositoryId: identity.repositoryId,
                runnerId: identity.runnerId,
                status: "ALLOWED",
              },
              expectedVersion,
              data: { status: "REVOKED" },
              updatedAt: revokedAt,
            },
          );
          if (guardResult.status === "rejected") {
            return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
          }

          const updated = await readInTransaction(transaction, identity);
          if (updated === null || updated.status !== "REVOKED") {
            return failInvariant();
          }
          return updated;
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }
}

export {
  RepositoryRunnerBindingRepository as PrismaRepositoryRunnerBindingStore,
  RepositoryRunnerBindingRepository as PrismaRepositoryRunnerBindingRepository,
  RepositoryRunnerBindingRepository as RepositoryRunnerBindingStore,
};

export function createRepositoryRunnerBindingRepository(
  options: RepositoryRunnerBindingOptions,
): RepositoryRunnerBindingRepository {
  return new RepositoryRunnerBindingRepository(options);
}

export const createRepositoryRunnerBindingStore =
  createRepositoryRunnerBindingRepository;

import { randomUUID } from "node:crypto";
import type {
  Prisma,
  PrismaClient,
} from "@prisma/client";

import { updateWithExpectedVersion } from "@/src/control-server/persistence/version-guard.js";
import {
  createRepositoryRunnerBindingInputParser,
  isSafeOpaqueIdentifier,
  type PreparedIdentity,
} from "./repository-runner-binding-input.js";
import {
  createRepositoryRunnerBindingMapping,
  type BindingSnapshot,
} from "./repository-runner-binding-mapping.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "./project-context.js";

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

/**
 * Project-exit invalidation is deliberately separate from the single
 * repository revoke command. It is called with a trusted ProjectContext and
 * only revokes bindings owned by the leaving user in that Project.
 */
export type ProjectRunnerBindingRevocationInput = Readonly<{
  projectContext: unknown;
  ownerUserId: unknown;
  changedByUserId?: unknown;
  revokedAt: unknown;
}>;

export type ProjectRunnerBindingRevocationResult = Readonly<{
  projectId: string;
  ownerUserId: string;
  runnerIds: readonly string[];
  runnerBindingCount: number;
  repositoryRunnerBindingCount: number;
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

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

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

const {
  prepareAuthorizeInput,
  prepareRevokeInput,
  prepareReadInput,
} = createRepositoryRunnerBindingInputParser({
  input: failInput,
  authorization: failAuthorization,
});

const {
  projectSelect: PROJECT_SELECT,
  repositorySelect: REPOSITORY_SELECT,
  runnerSelect: RUNNER_SELECT,
  runnerBindingSelect: RUNNER_BINDING_SELECT,
  ownerSelect: OWNER_SELECT,
  repositoryRunnerBindingSelect: REPOSITORY_RUNNER_BINDING_SELECT,
  parseDate,
  parseVersion,
  parsePersistedIdentifier,
  parseStatus,
  snapshotRecord,
  loadSnapshot,
} = createRepositoryRunnerBindingMapping(
  { invariant: failInvariant },
  {
    binding: REPOSITORY_RUNNER_BINDING_STATUSES,
    repository: REPOSITORY_STATUSES,
    runner: RUNNER_STATUSES,
    runnerBinding: RUNNER_BINDING_STATUSES,
  },
)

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

type PreparedProjectRunnerBindingRevocation = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  ownerUserId: string;
  changedByUserId: string | null;
  revokedAt: Date;
}>;

function readProjectRevocationInput(
  value: unknown,
): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return failInput();
  }
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }
  const allowed = new Set([
    "projectContext",
    "ownerUserId",
    "changedByUserId",
    "revokedAt",
  ]);
  for (const key of keys) {
    if (typeof key !== "string" || !allowed.has(key)) return failInput();
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return failInput();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(key);
    }
  }
  return value as Record<string, unknown>;
}

function requiredProjectRevocationInput(
  value: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(value, field) || value[field] === undefined) {
    return failInput(field);
  }
  return value[field];
}

function prepareProjectRunnerBindingRevocation(
  value: unknown,
): PreparedProjectRunnerBindingRevocation {
  const input = readProjectRevocationInput(value);
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(
      requiredProjectRevocationInput(input, "projectContext"),
    );
  } catch {
    return failInput("projectContext");
  }

  const ownerUserId = requiredProjectRevocationInput(input, "ownerUserId");
  if (!isSafeOpaqueIdentifier(ownerUserId)) return failInput("ownerUserId");

  const changedByValue = Object.prototype.hasOwnProperty.call(
    input,
    "changedByUserId",
  )
    ? input.changedByUserId
    : null;
  const changedByUserId =
    changedByValue === null || changedByValue === undefined
      ? null
      : isSafeOpaqueIdentifier(changedByValue)
        ? changedByValue
        : failInput("changedByUserId");

  const revokedAtValue = requiredProjectRevocationInput(input, "revokedAt");
  if (!(revokedAtValue instanceof Date)) return failInput("revokedAt");
  let revokedAtTimestamp: number;
  try {
    revokedAtTimestamp = revokedAtValue.getTime();
  } catch {
    return failInput("revokedAt");
  }
  if (!Number.isFinite(revokedAtTimestamp)) return failInput("revokedAt");

  return Object.freeze({
    projectContext,
    projectId: projectContext.projectId,
    ownerUserId,
    changedByUserId,
    revokedAt: new Date(revokedAtTimestamp),
  });
}

const PROJECT_EXIT_RUNNER_SELECT = {
  runnerId: true,
  ownerUserId: true,
  status: true,
  version: true,
} as const;

const PROJECT_EXIT_RUNNER_BINDING_SELECT = {
  runnerBindingId: true,
  projectId: true,
  runnerId: true,
  status: true,
  version: true,
} as const;

const PROJECT_EXIT_REPOSITORY_RUNNER_BINDING_SELECT = {
  repositoryRunnerBindingId: true,
  projectId: true,
  repositoryId: true,
  runnerId: true,
  status: true,
  version: true,
} as const;

function persistedProjectExitIdentifier(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) return failInvariant();
  return value;
}

function persistedProjectExitVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInvariant();
  }
  return value;
}

function persistedProjectExitStatus<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    return failInvariant();
  }
  return value as T;
}

/**
 * Revoke all RunnerBinding and RepositoryRunnerBinding rows owned by one
 * user in one trusted Project. Already-revoked rows are left untouched so
 * retries are idempotent and preserve their original version/timestamp.
 */
export async function revokeProjectRunnerBindingsInTransaction(
  transaction: Prisma.TransactionClient,
  value: ProjectRunnerBindingRevocationInput,
): Promise<ProjectRunnerBindingRevocationResult> {
  const prepared = prepareProjectRunnerBindingRevocation(value);
  const runners = await transaction.runner.findMany({
    where: { ownerUserId: prepared.ownerUserId },
    select: PROJECT_EXIT_RUNNER_SELECT,
  });
  if (!Array.isArray(runners)) return failInvariant();

  const runnerIds: string[] = [];
  const seenRunnerIds = new Set<string>();
  for (const runner of runners) {
    const runnerId = persistedProjectExitIdentifier(runner.runnerId);
    const ownerUserId = persistedProjectExitIdentifier(runner.ownerUserId);
    persistedProjectExitStatus(runner.status, RUNNER_STATUSES);
    persistedProjectExitVersion(runner.version);
    if (ownerUserId !== prepared.ownerUserId) return failInvariant();
    if (seenRunnerIds.has(runnerId)) return failInvariant();
    seenRunnerIds.add(runnerId);
    runnerIds.push(runnerId);
  }

  if (runnerIds.length === 0) {
    return Object.freeze({
      projectId: prepared.projectId,
      ownerUserId: prepared.ownerUserId,
      runnerIds: Object.freeze([]),
      runnerBindingCount: 0,
      repositoryRunnerBindingCount: 0,
    });
  }

  const runnerBindings = await transaction.runnerBinding.findMany({
    where: {
      projectId: prepared.projectId,
      runnerId: { in: runnerIds },
    },
    select: PROJECT_EXIT_RUNNER_BINDING_SELECT,
  });
  const repositoryRunnerBindings =
    await transaction.repositoryRunnerBinding.findMany({
      where: {
        projectId: prepared.projectId,
        runnerId: { in: runnerIds },
      },
      select: PROJECT_EXIT_REPOSITORY_RUNNER_BINDING_SELECT,
    });
  if (!Array.isArray(runnerBindings) || !Array.isArray(repositoryRunnerBindings)) {
    return failInvariant();
  }

  const seenRunnerBindings = new Set<string>();
  let runnerBindingCount = 0;
  for (const binding of runnerBindings) {
    const runnerBindingId = persistedProjectExitIdentifier(binding.runnerBindingId);
    const projectId = persistedProjectExitIdentifier(binding.projectId);
    const runnerId = persistedProjectExitIdentifier(binding.runnerId);
    const status = persistedProjectExitStatus(
      binding.status,
      RUNNER_BINDING_STATUSES,
    );
    const version = persistedProjectExitVersion(binding.version);
    if (
      projectId !== prepared.projectId ||
      !seenRunnerIds.has(runnerId) ||
      seenRunnerBindings.has(runnerBindingId)
    ) {
      return failInvariant();
    }
    seenRunnerBindings.add(runnerBindingId);
    if (status === "REVOKED") continue;
    if (version === Number.MAX_SAFE_INTEGER) return failInvariant();
    const updated = await transaction.runnerBinding.updateMany({
      where: {
        projectId: prepared.projectId,
        runnerId,
        status: "ACTIVE",
        version,
      },
      data: {
        status: "REVOKED",
        version: { increment: 1 },
        updatedAt: new Date(prepared.revokedAt.getTime()),
        changedByUserId: prepared.changedByUserId,
      },
    });
    if (updated.count !== 1) {
      return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
    }
    runnerBindingCount += 1;
  }

  const seenRepositoryBindings = new Set<string>();
  let repositoryRunnerBindingCount = 0;
  for (const binding of repositoryRunnerBindings) {
    const repositoryRunnerBindingId = persistedProjectExitIdentifier(
      binding.repositoryRunnerBindingId,
    );
    const projectId = persistedProjectExitIdentifier(binding.projectId);
    const repositoryId = persistedProjectExitIdentifier(binding.repositoryId);
    const runnerId = persistedProjectExitIdentifier(binding.runnerId);
    const status = persistedProjectExitStatus(
      binding.status,
      REPOSITORY_RUNNER_BINDING_STATUSES,
    );
    const version = persistedProjectExitVersion(binding.version);
    if (
      projectId !== prepared.projectId ||
      !seenRunnerIds.has(runnerId) ||
      seenRepositoryBindings.has(repositoryRunnerBindingId)
    ) {
      return failInvariant();
    }
    seenRepositoryBindings.add(repositoryRunnerBindingId);
    if (status === "REVOKED") continue;
    if (version === Number.MAX_SAFE_INTEGER) return failInvariant();
    const updated = await transaction.repositoryRunnerBinding.updateMany({
      where: {
        projectId: prepared.projectId,
        repositoryId,
        runnerId,
        status: "ALLOWED",
        version,
      },
      data: {
        status: "REVOKED",
        version: { increment: 1 },
        updatedAt: new Date(prepared.revokedAt.getTime()),
      },
    });
    if (updated.count !== 1) {
      return fail(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE);
    }
    repositoryRunnerBindingCount += 1;
  }

  return Object.freeze({
    projectId: prepared.projectId,
    ownerUserId: prepared.ownerUserId,
    runnerIds: Object.freeze([...runnerIds]),
    runnerBindingCount,
    repositoryRunnerBindingCount,
  });
}

/** Singular compatibility alias for callers naming one project revocation operation. */
export const revokeProjectRunnerBindingInTransaction =
  revokeProjectRunnerBindingsInTransaction;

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
    const identity = prepareReadInput(input);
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
    const identity = prepareAuthorizeInput(input);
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

  /**
   * Invalidate this owner's Project bindings without opening a nested
   * transaction. The Project Access coordinator normally calls the exported
   * transaction helper directly; this method is the standalone repository
   * entrypoint for callers that own the full exit operation.
   */
  async revokeProject(
    input: ProjectRunnerBindingRevocationInput,
  ): Promise<ProjectRunnerBindingRevocationResult> {
    try {
      return await this.client.$transaction(
        (transaction) =>
          revokeProjectRunnerBindingsInTransaction(transaction, input),
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async revokeProjectBindings(
    input: ProjectRunnerBindingRevocationInput,
  ): Promise<ProjectRunnerBindingRevocationResult> {
    return this.revokeProject(input);
  }

  async revokeForProject(
    input: ProjectRunnerBindingRevocationInput,
  ): Promise<ProjectRunnerBindingRevocationResult> {
    return this.revokeProject(input);
  }

  async revoke(
    input: RepositoryRunnerBindingRevokeInput,
  ): Promise<RepositoryRunnerBindingRecord> {
    const identity = prepareRevokeInput(input);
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

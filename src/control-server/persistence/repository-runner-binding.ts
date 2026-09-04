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

import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  parseProjectId,
} from "@/src/awop-protocol/contracts";
import type {
  ProviderPermissionAuditAppendInput,
  ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  parseProjectProviderPermissionRecord,
  parseRunnerProviderAccountPermissionRecord,
  type ProjectProviderPermissionRecord,
  type RunnerProviderAccountPermissionRecord,
} from "@/src/control-server/provider-permission.js";
import { updateWithExpectedVersion } from "./version-guard.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "./project-context.js";

export const PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE =
  "PROVIDER_PERMISSION_VERSION_CONFLICT" as const;
export const PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE =
  "PROVIDER_PERMISSION_AUTHORIZATION_REQUIRED" as const;
export const PROVIDER_PERMISSION_REPOSITORY_INPUT_INVALID_CODE =
  "PROVIDER_PERMISSION_INPUT_INVALID" as const;
export const PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE =
  "PROVIDER_PERMISSION_CONFIGURATION_INVALID" as const;
export const PROVIDER_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "PROVIDER_PERMISSION_INVARIANT_VIOLATION" as const;
export const PROVIDER_PERMISSION_REPOSITORY_UNAVAILABLE_CODE =
  "PROVIDER_PERMISSION_UNAVAILABLE" as const;

export type ProviderPermissionRepositoryErrorCode =
  | typeof PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE
  | typeof PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE
  | typeof PROVIDER_PERMISSION_REPOSITORY_INPUT_INVALID_CODE
  | typeof PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE
  | typeof PROVIDER_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE
  | typeof PROVIDER_PERMISSION_REPOSITORY_UNAVAILABLE_CODE;

export type ProviderPermissionRepositoryField =
  | "outcome"
  | "authorization"
  | "projectContext"
  | "projectId"
  | "ownerUserId"
  | "actorUserId"
  | "userId"
  | "roleKey"
  | "operationKey"
  | "providerId"
  | "adapterId"
  | "accountId"
  | "expectedVersion"
  | "permissionVersion"
  | "status";

const ERROR_MESSAGES: Readonly<
  Record<ProviderPermissionRepositoryErrorCode, string>
> = {
  [PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE]:
    "Provider permission version conflict.",
  [PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE]:
    "Provider permission authorization required.",
  [PROVIDER_PERMISSION_REPOSITORY_INPUT_INVALID_CODE]:
    "Invalid provider permission repository input.",
  [PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE]:
    "Provider permission repository configuration is invalid.",
  [PROVIDER_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Provider permission persistence invariant violated.",
  [PROVIDER_PERMISSION_REPOSITORY_UNAVAILABLE_CODE]:
    "Provider permission persistence is unavailable.",
};

export class ProviderPermissionRepositoryError extends Error {
  constructor(
    readonly code: ProviderPermissionRepositoryErrorCode,
    readonly field?: ProviderPermissionRepositoryField,
  ) {
    super(
      code === PROVIDER_PERMISSION_REPOSITORY_INPUT_INVALID_CODE &&
        field !== undefined
        ? `Invalid provider permission repository input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.name = "ProviderPermissionRepositoryError";
  }
}

export type ProjectProviderPermissionAuthorizeInput = Readonly<{
  authorization: unknown;
  providerId: unknown;
  adapterId: unknown;
  expectedVersion?: unknown;
}>;

export type ProjectProviderPermissionReadInput = Readonly<{
  projectContext: unknown;
  providerId: unknown;
  adapterId: unknown;
}>;

export type RunnerProviderAccountPermissionAuthorizeInput = Readonly<{
  projectContext: unknown;
  ownerUserId: unknown;
  actorUserId: unknown;
  providerId: unknown;
  accountId: unknown;
  expectedVersion?: unknown;
}>;

export type RunnerProviderAccountPermissionReadInput = Readonly<{
  projectContext: unknown;
  ownerUserId: unknown;
  actorUserId: unknown;
  providerId: unknown;
  accountId: unknown;
}>;

export type ProviderPermissionPairReadInput = Readonly<{
  projectContext: unknown;
  ownerUserId: unknown;
  actorUserId: unknown;
  providerId: unknown;
  adapterId: unknown;
  accountId: unknown;
}>;

export type ProjectProviderPermissionRevokeInput = Readonly<{
  authorization: unknown;
  providerId: unknown;
  adapterId: unknown;
  expectedVersion: unknown;
}>;

export type RunnerProviderAccountPermissionRevokeInput = Readonly<{
  projectContext: unknown;
  ownerUserId: unknown;
  actorUserId: unknown;
  providerId: unknown;
  accountId: unknown;
  expectedVersion: unknown;
}>;

export type ProviderPermissionPair = Readonly<{
  projectPermission: ProjectProviderPermissionRecord | null;
  runnerOwnerPermission: RunnerProviderAccountPermissionRecord | null;
}>;

export type ProviderPermissionRepositoryOptions = Readonly<{
  client: PrismaClient;
  permissionIdFactory?: () => string;
  auditEventIdFactory?: () => string;
  auditAppendPort?: ProviderPermissionAuditAppendPort;
  now?: () => Date;
}>;

export interface ProjectProviderPermissionReadPort {
  readProject(
    input: ProjectProviderPermissionReadInput,
  ): Promise<ProjectProviderPermissionRecord | null>;
}

export interface RunnerProviderAccountPermissionReadPort {
  readRunnerOwner(
    input: RunnerProviderAccountPermissionReadInput,
  ): Promise<RunnerProviderAccountPermissionRecord | null>;
}

export interface ProviderPermissionRepositoryPort
  extends ProjectProviderPermissionReadPort,
    RunnerProviderAccountPermissionReadPort {
  authorizeProject(
    input: ProjectProviderPermissionAuthorizeInput,
  ): Promise<ProjectProviderPermissionRecord>;
  authorizeRunnerOwner(
    input: RunnerProviderAccountPermissionAuthorizeInput,
  ): Promise<RunnerProviderAccountPermissionRecord>;
  revokeProject(
    input: ProjectProviderPermissionRevokeInput,
  ): Promise<ProjectProviderPermissionRecord>;
  revokeRunnerOwner(
    input: RunnerProviderAccountPermissionRevokeInput,
  ): Promise<RunnerProviderAccountPermissionRecord>;
}

type PermissionDelegate = Readonly<{
  findUnique(input: unknown): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
  updateMany(input: unknown): Promise<unknown>;
}>;

type PermissionTransaction = Readonly<{
  projectProviderPermission: PermissionDelegate;
  runnerProviderAccountPermission: PermissionDelegate;
}>;

type PermissionClient = Readonly<{
  projectProviderPermission: PermissionDelegate;
  runnerProviderAccountPermission: PermissionDelegate;
  $transaction<T>(
    callback: (transaction: PermissionTransaction) => Promise<T>,
    options?: unknown,
  ): Promise<T>;
}>;

type PreparedProjectAuthorization = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  actorUserId: string;
}>;

type PreparedProjectAuthorize = Readonly<{
  authorization: PreparedProjectAuthorization;
  providerId: string;
  adapterId: string;
  expectedVersion?: number;
}>;

type PreparedProjectRead = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  providerId: string;
  adapterId: string;
}>;

type PreparedRunnerOwner = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  ownerUserId: string;
  actorUserId: string;
  providerId: string;
  accountId: string;
  expectedVersion?: number;
}>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable",
} as const;

const PROJECT_AUTHORIZE_FIELDS = [
  "authorization",
  "providerId",
  "adapterId",
] as const;
const PROJECT_READ_FIELDS = [
  "projectContext",
  "providerId",
  "adapterId",
] as const;
const OWNER_AUTHORIZE_FIELDS = [
  "projectContext",
  "ownerUserId",
  "actorUserId",
  "providerId",
  "accountId",
] as const;
const OWNER_READ_FIELDS = [
  "projectContext",
  "ownerUserId",
  "actorUserId",
  "providerId",
  "accountId",
] as const;
const PAIR_READ_FIELDS = [
  "projectContext",
  "ownerUserId",
  "actorUserId",
  "providerId",
  "adapterId",
  "accountId",
] as const;
const PROJECT_AUTHORIZATION_FIELDS = [
  "outcome",
  "projectContext",
  "projectId",
  "userId",
  "roleKey",
  "operationKey",
  "permissionVersion",
] as const;

const PROJECT_PERMISSION_SELECT = {
  projectProviderPermissionId: true,
  projectId: true,
  providerId: true,
  adapterId: true,
  status: true,
  authorizedByUserId: true,
  authorizedAt: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

const RUNNER_OWNER_PERMISSION_SELECT = {
  runnerProviderAccountPermissionId: true,
  projectId: true,
  ownerUserId: true,
  providerId: true,
  accountId: true,
  status: true,
  authorizedAt: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

function fail(
  code: ProviderPermissionRepositoryErrorCode,
  field?: ProviderPermissionRepositoryField,
): never {
  throw new ProviderPermissionRepositoryError(code, field);
}

function failInput(field?: ProviderPermissionRepositoryField): never {
  return fail(PROVIDER_PERMISSION_REPOSITORY_INPUT_INVALID_CODE, field);
}

function failAuthorization(): never {
  return fail(PROVIDER_PERMISSION_REPOSITORY_AUTHORIZATION_REQUIRED_CODE);
}

function failConflict(): never {
  return fail(PROVIDER_PERMISSION_REPOSITORY_VERSION_CONFLICT_CODE);
}

function failInvariant(): never {
  return fail(PROVIDER_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE);
}

function failUnavailable(): never {
  return fail(PROVIDER_PERMISSION_REPOSITORY_UNAVAILABLE_CODE);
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

function readExactInput(
  value: unknown,
  requiredFields: readonly string[],
  optionalFields: readonly string[] = [],
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

  const allowedFields = new Set([...requiredFields, ...optionalFields]);
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  if (
    keys.some(
      (key) => typeof key !== "string" || !allowedFields.has(key),
    )
  ) {
    return failInput();
  }

  for (const field of requiredFields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      return failInput(field as ProviderPermissionRepositoryField);
    }
  }

  for (const field of [...requiredFields, ...optionalFields]) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) continue;
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput(field as ProviderPermissionRepositoryField);
    }
    if (
      descriptor === undefined ||
      !("value" in descriptor) ||
      descriptor.value === undefined
    ) {
      return failInput(field as ProviderPermissionRepositoryField);
    }
  }

  return value;
}

function requiredField(
  input: Record<string, unknown>,
  field: ProviderPermissionRepositoryField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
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

function optionalField(
  input: Record<string, unknown>,
  field: ProviderPermissionRepositoryField,
): unknown | undefined {
  if (!Object.prototype.hasOwnProperty.call(input, field)) return undefined;
  return requiredField(input, field);
}

function parseIdentifier(
  value: unknown,
  field: ProviderPermissionRepositoryField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\s\u0000-\u001f\u007f\\/]/u.test(value)
  ) {
    return failInput(field);
  }
  return value;
}

function parseVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInput("expectedVersion");
  }
  return value;
}

function parseOptionalVersion(
  input: Record<string, unknown>,
): number | undefined {
  return parseVersionOrUndefined(optionalField(input, "expectedVersion"));
}

function parseVersionOrUndefined(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  return parseVersion(value);
}

function parseProjectAuthorization(
  value: unknown,
): PreparedProjectAuthorization {
  try {
    const input = readExactInput(value, PROJECT_AUTHORIZATION_FIELDS);
    if (
      requiredField(input, "outcome") !== "ALLOWED"
    ) {
      return failAuthorization();
    }

    const projectContext = requireProjectContext(
      requiredField(input, "projectContext"),
    );
    const scope = projectScopeWhere(projectContext);
    const projectId = parseProjectId(requiredField(input, "projectId"));
    if (projectId !== scope.projectId) return failAuthorization();

    const actorUserId = parseIdentifier(
      requiredField(input, "userId"),
      "actorUserId",
    );
    if (requiredField(input, "roleKey") !== "PROJECT_ADMIN") {
      return failAuthorization();
    }
    if (
      requiredField(input, "operationKey") !== "PROJECT_SETTINGS_MANAGE"
    ) {
      return failAuthorization();
    }
    parseVersion(requiredField(input, "permissionVersion"));

    return Object.freeze({
      projectContext,
      projectId,
      actorUserId,
    });
  } catch {
    return failAuthorization();
  }
}

function prepareProjectAuthorizeInput(
  value: unknown,
): PreparedProjectAuthorize {
  const input = readExactInput(
    value,
    PROJECT_AUTHORIZE_FIELDS,
    ["expectedVersion"],
  );
  return Object.freeze({
    authorization: parseProjectAuthorization(
      requiredField(input, "authorization"),
    ),
    providerId: parseIdentifier(
      requiredField(input, "providerId"),
      "providerId",
    ),
    adapterId: parseIdentifier(
      requiredField(input, "adapterId"),
      "adapterId",
    ),
    expectedVersion: parseOptionalVersion(input),
  });
}

function prepareProjectRevokeInput(
  value: unknown,
): PreparedProjectAuthorize {
  const input = readExactInput(value, PROJECT_AUTHORIZE_FIELDS, [
    "expectedVersion",
  ]);
  const prepared = prepareProjectAuthorizeInput(input);
  if (prepared.expectedVersion === undefined) {
    return failInput("expectedVersion");
  }
  return prepared;
}

function prepareProjectReadInput(value: unknown): PreparedProjectRead {
  const input = readExactInput(value, PROJECT_READ_FIELDS);
  const projectContext = requireProjectContext(
    requiredField(input, "projectContext"),
  );
  const projectId = projectScopeWhere(projectContext).projectId;
  return Object.freeze({
    projectContext,
    projectId,
    providerId: parseIdentifier(
      requiredField(input, "providerId"),
      "providerId",
    ),
    adapterId: parseIdentifier(
      requiredField(input, "adapterId"),
      "adapterId",
    ),
  });
}

function prepareRunnerOwnerInput(
  value: unknown,
  authorize: boolean,
): PreparedRunnerOwner {
  const input = readExactInput(
    value,
    authorize ? OWNER_AUTHORIZE_FIELDS : OWNER_READ_FIELDS,
    authorize ? ["expectedVersion"] : [],
  );
  const projectContext = requireProjectContext(
    requiredField(input, "projectContext"),
  );
  const projectId = projectScopeWhere(projectContext).projectId;
  const ownerUserId = parseIdentifier(
    requiredField(input, "ownerUserId"),
    "ownerUserId",
  );
  const actorUserId = parseIdentifier(
    requiredField(input, "actorUserId"),
    "actorUserId",
  );
  if (ownerUserId !== actorUserId) return failAuthorization();

  return Object.freeze({
    projectContext,
    projectId,
    ownerUserId,
    actorUserId,
    providerId: parseIdentifier(
      requiredField(input, "providerId"),
      "providerId",
    ),
    accountId: parseIdentifier(requiredField(input, "accountId"), "accountId"),
    expectedVersion: authorize ? parseOptionalVersion(input) : undefined,
  });
}

function prepareRunnerOwnerRevokeInput(
  value: unknown,
): PreparedRunnerOwner {
  const input = readExactInput(value, OWNER_AUTHORIZE_FIELDS, [
    "expectedVersion",
  ]);
  const prepared = prepareRunnerOwnerInput(input, true);
  if (prepared.expectedVersion === undefined) {
    return failInput("expectedVersion");
  }
  return prepared;
}

function preparePairReadInput(value: unknown): {
  project: PreparedProjectRead;
  owner: PreparedRunnerOwner;
} {
  const input = readExactInput(value, PAIR_READ_FIELDS);
  const projectContext = requireProjectContext(
    requiredField(input, "projectContext"),
  );
  const projectId = projectScopeWhere(projectContext).projectId;
  const ownerUserId = parseIdentifier(
    requiredField(input, "ownerUserId"),
    "ownerUserId",
  );
  const actorUserId = parseIdentifier(
    requiredField(input, "actorUserId"),
    "actorUserId",
  );
  if (ownerUserId !== actorUserId) return failAuthorization();
  const providerId = parseIdentifier(
    requiredField(input, "providerId"),
    "providerId",
  );
  return {
    project: Object.freeze({
      projectContext,
      projectId,
      providerId,
      adapterId: parseIdentifier(
        requiredField(input, "adapterId"),
        "adapterId",
      ),
    }),
    owner: Object.freeze({
      projectContext,
      projectId,
      ownerUserId,
      actorUserId,
      providerId,
      accountId: parseIdentifier(
        requiredField(input, "accountId"),
        "accountId",
      ),
    }),
  };
}

function parseDate(value: unknown): Date {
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

function mapProjectPermission(
  value: unknown,
  expected: PreparedProjectRead,
): ProjectProviderPermissionRecord {
  let record: ProjectProviderPermissionRecord;
  try {
    record = parseProjectProviderPermissionRecord(value);
  } catch {
    return failInvariant();
  }
  if (
    record.projectId !== expected.projectId ||
    record.providerId !== expected.providerId ||
    record.adapterId !== expected.adapterId
  ) {
    return failInvariant();
  }
  return record;
}

function mapRunnerOwnerPermission(
  value: unknown,
  expected: PreparedRunnerOwner,
): RunnerProviderAccountPermissionRecord {
  let record: RunnerProviderAccountPermissionRecord;
  try {
    record = parseRunnerProviderAccountPermissionRecord(value);
  } catch {
    return failInvariant();
  }
  if (
    record.projectId !== expected.projectId ||
    record.ownerUserId !== expected.ownerUserId ||
    record.providerId !== expected.providerId ||
    record.accountId !== expected.accountId
  ) {
    return failInvariant();
  }
  return record;
}

function parseAffectedRows(value: unknown): number {
  if (!isPlainRecord(value)) return failInvariant();
  const count = value.count;
  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0
  ) {
    return failInvariant();
  }
  return count;
}

function isPrismaCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    return (error as { code?: unknown }).code === code;
  } catch {
    return false;
  }
}

function rethrowPersistenceError(error: unknown): never {
  if (error instanceof ProviderPermissionRepositoryError) throw error;
  if (isPrismaCode(error, "P2002") || isPrismaCode(error, "P2034")) {
    return failConflict();
  }
  return failUnavailable();
}

function generatedPermissionId(factory: () => string): string {
  let value: string;
  try {
    value = factory();
  } catch {
    return fail(PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE);
  }
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\s\u0000-\u001f\u007f\\/]/u.test(value)
  ) {
    return fail(PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE);
  }
  return value;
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

async function readProjectInTransaction(
  transaction: PermissionTransaction,
  input: PreparedProjectRead,
): Promise<ProjectProviderPermissionRecord | null> {
  const row = await transaction.projectProviderPermission.findUnique({
    where: {
      projectId_providerId_adapterId: {
        projectId: input.projectId,
        providerId: input.providerId,
        adapterId: input.adapterId,
      },
    },
    select: PROJECT_PERMISSION_SELECT,
  });
  if (row === null) return null;
  return mapProjectPermission(row, input);
}

async function readRunnerOwnerInTransaction(
  transaction: PermissionTransaction,
  input: PreparedRunnerOwner,
): Promise<RunnerProviderAccountPermissionRecord | null> {
  const row = await transaction.runnerProviderAccountPermission.findUnique({
    where: {
      projectId_ownerUserId_providerId_accountId: {
        projectId: input.projectId,
        ownerUserId: input.ownerUserId,
        providerId: input.providerId,
        accountId: input.accountId,
      },
    },
    select: RUNNER_OWNER_PERMISSION_SELECT,
  });
  if (row === null) return null;
  return mapRunnerOwnerPermission(row, input);
}

function toProjectReadInput(
  input: PreparedProjectAuthorize,
): PreparedProjectRead {
  return Object.freeze({
    projectContext: input.authorization.projectContext,
    projectId: input.authorization.projectId,
    providerId: input.providerId,
    adapterId: input.adapterId,
  });
}

function toProjectPermissionData(
  input: PreparedProjectAuthorize,
  permissionId: string,
  authorizedAt: Date,
): Record<string, unknown> {
  return {
    projectProviderPermissionId: permissionId,
    projectId: input.authorization.projectId,
    providerId: input.providerId,
    adapterId: input.adapterId,
    status: "ALLOWED",
    authorizedByUserId: input.authorization.actorUserId,
    authorizedAt,
    version: 0,
    createdAt: authorizedAt,
    updatedAt: authorizedAt,
  };
}

function toOwnerPermissionData(
  input: PreparedRunnerOwner,
  permissionId: string,
  authorizedAt: Date,
): Record<string, unknown> {
  return {
    runnerProviderAccountPermissionId: permissionId,
    projectId: input.projectId,
    ownerUserId: input.ownerUserId,
    providerId: input.providerId,
    accountId: input.accountId,
    status: "ALLOWED",
    authorizedAt,
    version: 0,
    createdAt: authorizedAt,
    updatedAt: authorizedAt,
  };
}

function updateProjectInput(
  input: PreparedProjectAuthorize,
  currentStatus: string,
): Readonly<Record<string, unknown>> {
  return {
    projectId: input.authorization.projectId,
    providerId: input.providerId,
    adapterId: input.adapterId,
    status: currentStatus,
  };
}

function updateOwnerInput(
  input: PreparedRunnerOwner,
  currentStatus: string,
): Readonly<Record<string, unknown>> {
  return {
    projectId: input.projectId,
    ownerUserId: input.ownerUserId,
    providerId: input.providerId,
    accountId: input.accountId,
    status: currentStatus,
  };
}

/**
 * Persistence for the Project Provider/Adapter permission and the Runner
 * Owner Provider/Account permission.  The two records are independent rows;
 * callers must pass both through evaluateProviderPermission before starting
 * an AI CLI.  Neither table nor this adapter accepts credential material.
 */
export class ProviderPermissionRepository
  implements ProviderPermissionRepositoryPort
{
  private readonly client: PermissionClient;
  private readonly permissionIdFactory: () => string;
  private readonly auditEventIdFactory: () => string;
  private readonly auditAppendPort: ProviderPermissionAuditAppendPort | undefined;
  private readonly now: () => Date;

  constructor(options: ProviderPermissionRepositoryOptions) {
    if (
      typeof options !== "object" ||
      options === null ||
      typeof options.client !== "object" ||
      options.client === null ||
      typeof options.client.$transaction !== "function" ||
      (options.permissionIdFactory !== undefined &&
        typeof options.permissionIdFactory !== "function") ||
      (options.auditEventIdFactory !== undefined &&
        typeof options.auditEventIdFactory !== "function") ||
      (options.auditAppendPort !== undefined &&
        (typeof options.auditAppendPort !== "object" ||
          options.auditAppendPort === null ||
          typeof options.auditAppendPort.appendProviderPermission !==
            "function")) ||
      (options.now !== undefined && typeof options.now !== "function")
    ) {
      throw new ProviderPermissionRepositoryError(
        PROVIDER_PERMISSION_REPOSITORY_CONFIGURATION_INVALID_CODE,
      );
    }
    this.client = options.client as unknown as PermissionClient;
    this.permissionIdFactory = options.permissionIdFactory ?? randomUUID;
    this.auditEventIdFactory = options.auditEventIdFactory ?? randomUUID;
    this.auditAppendPort = options.auditAppendPort;
    this.now = options.now ?? (() => new Date());
  }

  async readProject(
    input: ProjectProviderPermissionReadInput,
  ): Promise<ProjectProviderPermissionRecord | null> {
    const prepared = prepareProjectReadInput(input);
    try {
      return await this.client.$transaction((transaction) =>
        readProjectInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async readProjectInTransaction(
    transaction: Prisma.TransactionClient,
    input: ProjectProviderPermissionReadInput,
  ): Promise<ProjectProviderPermissionRecord | null> {
    const prepared = prepareProjectReadInput(input);
    try {
      return await readProjectInTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async readRunnerOwner(
    input: RunnerProviderAccountPermissionReadInput,
  ): Promise<RunnerProviderAccountPermissionRecord | null> {
    const prepared = prepareRunnerOwnerInput(input, false);
    try {
      return await this.client.$transaction((transaction) =>
        readRunnerOwnerInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async readRunnerOwnerInTransaction(
    transaction: Prisma.TransactionClient,
    input: RunnerProviderAccountPermissionReadInput,
  ): Promise<RunnerProviderAccountPermissionRecord | null> {
    const prepared = prepareRunnerOwnerInput(input, false);
    try {
      return await readRunnerOwnerInTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async readPair(input: ProviderPermissionPairReadInput): Promise<ProviderPermissionPair> {
    const prepared = preparePairReadInput(input);
    try {
      const pair = await this.client.$transaction(async (transaction) => ({
        projectPermission: await readProjectInTransaction(
          transaction,
          prepared.project,
        ),
        runnerOwnerPermission: await readRunnerOwnerInTransaction(
          transaction,
          prepared.owner,
        ),
      }));
      return Object.freeze(pair);
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async readPairInTransaction(
    transaction: Prisma.TransactionClient,
    input: ProviderPermissionPairReadInput,
  ): Promise<ProviderPermissionPair> {
    const prepared = preparePairReadInput(input);
    try {
      const permissionTransaction = transaction as unknown as PermissionTransaction;
      return Object.freeze({
        projectPermission: await readProjectInTransaction(
          permissionTransaction,
          prepared.project,
        ),
        runnerOwnerPermission: await readRunnerOwnerInTransaction(
          permissionTransaction,
          prepared.owner,
        ),
      });
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async authorizeProject(
    input: ProjectProviderPermissionAuthorizeInput,
  ): Promise<ProjectProviderPermissionRecord> {
    const prepared = prepareProjectAuthorizeInput(input);
    try {
      return await this.client.$transaction(
        (transaction) =>
          this.authorizeProjectInPermissionTransaction(
            transaction,
            prepared,
          ),
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async authorizeProjectInTransaction(
    transaction: Prisma.TransactionClient,
    input: ProjectProviderPermissionAuthorizeInput,
  ): Promise<ProjectProviderPermissionRecord> {
    const prepared = prepareProjectAuthorizeInput(input);
    try {
      return await this.authorizeProjectInPermissionTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  private async authorizeProjectInPermissionTransaction(
    transaction: PermissionTransaction,
    prepared: PreparedProjectAuthorize,
  ): Promise<ProjectProviderPermissionRecord> {
    const projectRead = toProjectReadInput(prepared);
    const current = await readProjectInTransaction(transaction, projectRead);
    if (current === null) {
      const authorizedAt = validNow(this.now);
      const created = await transaction.projectProviderPermission.create({
        data: toProjectPermissionData(
          prepared,
          generatedPermissionId(this.permissionIdFactory),
          authorizedAt,
        ),
        select: PROJECT_PERMISSION_SELECT,
      });
      const persisted = mapProjectPermission(created, projectRead);
      await this.appendPermissionAudit(transaction, {
        projectContext: prepared.authorization.projectContext,
        subjectKind: "PROJECT",
        subjectId: prepared.authorization.projectId,
        actorId: prepared.authorization.actorUserId,
        providerId: persisted.providerId,
        adapterId: persisted.adapterId,
        projectPermissionVersion: persisted.version,
        runnerOwnerPermissionVersion: 0,
        action: "AUTHORIZE",
        createdAt: authorizedAt,
      });
      return persisted;
    }

    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined || current.version !== expectedVersion) {
      return failConflict();
    }

    const authorizedAt = validNow(this.now);
    const guardResult = await updateWithExpectedVersion(
      async (mutation) => {
        const version = mutation.where.version;
        const updatedAt = mutation.data.updatedAt;
        if (typeof version !== "number" || !(updatedAt instanceof Date)) {
          return failInvariant();
        }
        return parseAffectedRows(
          await transaction.projectProviderPermission.updateMany({
            where: {
              ...updateProjectInput(prepared, current.status),
              version,
            },
            data: {
              status: "ALLOWED",
              authorizedByUserId: prepared.authorization.actorUserId,
              authorizedAt,
              version: { increment: 1 },
              updatedAt,
            },
          }),
        );
      },
      {
        where: updateProjectInput(prepared, current.status),
        expectedVersion,
        data: {
          status: "ALLOWED",
          authorizedByUserId: prepared.authorization.actorUserId,
          authorizedAt,
        },
        updatedAt: authorizedAt,
      },
    );
    if (guardResult.status === "rejected") return failConflict();

    const updated = await readProjectInTransaction(transaction, projectRead);
    if (
      updated === null ||
      updated.status !== "ALLOWED" ||
      updated.version !== expectedVersion + 1
    ) {
      return failInvariant();
    }
    await this.appendPermissionAudit(transaction, {
      projectContext: prepared.authorization.projectContext,
      subjectKind: "PROJECT",
      subjectId: prepared.authorization.projectId,
      actorId: prepared.authorization.actorUserId,
      providerId: updated.providerId,
      adapterId: updated.adapterId,
      projectPermissionVersion: updated.version,
      runnerOwnerPermissionVersion: 0,
      action: "AUTHORIZE",
      createdAt: authorizedAt,
    });
    return updated;
  }

  async authorizeRunnerOwner(
    input: RunnerProviderAccountPermissionAuthorizeInput,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const prepared = prepareRunnerOwnerInput(input, true);
    try {
      return await this.client.$transaction(
        (transaction) =>
          this.authorizeRunnerOwnerInPermissionTransaction(
            transaction,
            prepared,
          ),
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async authorizeRunnerOwnerInTransaction(
    transaction: Prisma.TransactionClient,
    input: RunnerProviderAccountPermissionAuthorizeInput,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const prepared = prepareRunnerOwnerInput(input, true);
    try {
      return await this.authorizeRunnerOwnerInPermissionTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  private async authorizeRunnerOwnerInPermissionTransaction(
    transaction: PermissionTransaction,
    prepared: PreparedRunnerOwner,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const current = await readRunnerOwnerInTransaction(transaction, prepared);
    if (current === null) {
      const authorizedAt = validNow(this.now);
      const created = await transaction.runnerProviderAccountPermission.create({
        data: toOwnerPermissionData(
          prepared,
          generatedPermissionId(this.permissionIdFactory),
          authorizedAt,
        ),
        select: RUNNER_OWNER_PERMISSION_SELECT,
      });
      const persisted = mapRunnerOwnerPermission(created, prepared);
      await this.appendPermissionAudit(transaction, {
        projectContext: prepared.projectContext,
        subjectKind: "RUNNER",
        subjectId: prepared.ownerUserId,
        actorId: prepared.actorUserId,
        providerId: persisted.providerId,
        accountId: persisted.accountId,
        projectPermissionVersion: 0,
        runnerOwnerPermissionVersion: persisted.version,
        action: "AUTHORIZE",
        createdAt: authorizedAt,
      });
      return persisted;
    }

    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined || current.version !== expectedVersion) {
      return failConflict();
    }

    const authorizedAt = validNow(this.now);
    const guardResult = await updateWithExpectedVersion(
      async (mutation) => {
        const version = mutation.where.version;
        const updatedAt = mutation.data.updatedAt;
        if (typeof version !== "number" || !(updatedAt instanceof Date)) {
          return failInvariant();
        }
        return parseAffectedRows(
          await transaction.runnerProviderAccountPermission.updateMany({
            where: {
              ...updateOwnerInput(prepared, current.status),
              version,
            },
            data: {
              status: "ALLOWED",
              authorizedAt,
              version: { increment: 1 },
              updatedAt,
            },
          }),
        );
      },
      {
        where: updateOwnerInput(prepared, current.status),
        expectedVersion,
        data: { status: "ALLOWED", authorizedAt },
        updatedAt: authorizedAt,
      },
    );
    if (guardResult.status === "rejected") return failConflict();

    const updated = await readRunnerOwnerInTransaction(transaction, prepared);
    if (
      updated === null ||
      updated.status !== "ALLOWED" ||
      updated.version !== expectedVersion + 1
    ) {
      return failInvariant();
    }
    await this.appendPermissionAudit(transaction, {
      projectContext: prepared.projectContext,
      subjectKind: "RUNNER",
      subjectId: prepared.ownerUserId,
      actorId: prepared.actorUserId,
      providerId: updated.providerId,
      accountId: updated.accountId,
      projectPermissionVersion: 0,
      runnerOwnerPermissionVersion: updated.version,
      action: "AUTHORIZE",
      createdAt: authorizedAt,
    });
    return updated;
  }

  async revokeProject(
    input: ProjectProviderPermissionRevokeInput,
  ): Promise<ProjectProviderPermissionRecord> {
    const prepared = prepareProjectRevokeInput(input);
    const projectRead = toProjectReadInput(prepared);
    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined) return failInput("expectedVersion");

    try {
      return await this.client.$transaction(
        (transaction) =>
          this.revokeProjectInPermissionTransaction(
            transaction,
            prepared,
            projectRead,
            expectedVersion,
          ),
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async revokeProjectInTransaction(
    transaction: Prisma.TransactionClient,
    input: ProjectProviderPermissionRevokeInput,
  ): Promise<ProjectProviderPermissionRecord> {
    const prepared = prepareProjectRevokeInput(input);
    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined) return failInput("expectedVersion");
    try {
      return await this.revokeProjectInPermissionTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
        toProjectReadInput(prepared),
        expectedVersion,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  private async revokeProjectInPermissionTransaction(
    transaction: PermissionTransaction,
    prepared: PreparedProjectAuthorize,
    projectRead: PreparedProjectRead,
    expectedVersion: number,
  ): Promise<ProjectProviderPermissionRecord> {
    const current = await readProjectInTransaction(transaction, projectRead);
    if (
      current === null ||
      current.status !== "ALLOWED" ||
      current.version !== expectedVersion
    ) {
      return failConflict();
    }

    const updatedAt = validNow(this.now);
    const guardResult = await updateWithExpectedVersion(
      async (mutation) => {
        const version = mutation.where.version;
        const mutationUpdatedAt = mutation.data.updatedAt;
        if (typeof version !== "number" || !(mutationUpdatedAt instanceof Date)) {
          return failInvariant();
        }
        return parseAffectedRows(
          await transaction.projectProviderPermission.updateMany({
            where: {
              ...updateProjectInput(prepared, "ALLOWED"),
              version,
            },
            data: {
              status: "REVOKED",
              version: { increment: 1 },
              updatedAt: mutationUpdatedAt,
            },
          }),
        );
      },
      {
        where: updateProjectInput(prepared, "ALLOWED"),
        expectedVersion,
        data: { status: "REVOKED" },
        updatedAt,
      },
    );
    if (guardResult.status === "rejected") return failConflict();

    const updated = await readProjectInTransaction(transaction, projectRead);
    if (
      updated === null ||
      updated.status !== "REVOKED" ||
      updated.version !== expectedVersion + 1
    ) {
      return failInvariant();
    }
    await this.appendPermissionAudit(transaction, {
      projectContext: prepared.authorization.projectContext,
      subjectKind: "PROJECT",
      subjectId: prepared.authorization.projectId,
      actorId: prepared.authorization.actorUserId,
      providerId: updated.providerId,
      adapterId: updated.adapterId,
      projectPermissionVersion: updated.version,
      runnerOwnerPermissionVersion: 0,
      action: "REVOKE",
      reason: "PROJECT_PROVIDER_PERMISSION_REVOKED",
      createdAt: updatedAt,
    });
    return updated;
  }

  async revokeRunnerOwner(
    input: RunnerProviderAccountPermissionRevokeInput,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const prepared = prepareRunnerOwnerRevokeInput(input);
    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined) return failInput("expectedVersion");

    try {
      return await this.client.$transaction(
        (transaction) =>
          this.revokeRunnerOwnerInPermissionTransaction(
            transaction,
            prepared,
            expectedVersion,
          ),
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  async revokeRunnerOwnerInTransaction(
    transaction: Prisma.TransactionClient,
    input: RunnerProviderAccountPermissionRevokeInput,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const prepared = prepareRunnerOwnerRevokeInput(input);
    const expectedVersion = prepared.expectedVersion;
    if (expectedVersion === undefined) return failInput("expectedVersion");
    try {
      return await this.revokeRunnerOwnerInPermissionTransaction(
        transaction as unknown as PermissionTransaction,
        prepared,
        expectedVersion,
      );
    } catch (error: unknown) {
      return rethrowPersistenceError(error);
    }
  }

  private async revokeRunnerOwnerInPermissionTransaction(
    transaction: PermissionTransaction,
    prepared: PreparedRunnerOwner,
    expectedVersion: number,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    const current = await readRunnerOwnerInTransaction(transaction, prepared);
    if (
      current === null ||
      current.status !== "ALLOWED" ||
      current.version !== expectedVersion
    ) {
      return failConflict();
    }

    const updatedAt = validNow(this.now);
    const guardResult = await updateWithExpectedVersion(
      async (mutation) => {
        const version = mutation.where.version;
        const mutationUpdatedAt = mutation.data.updatedAt;
        if (typeof version !== "number" || !(mutationUpdatedAt instanceof Date)) {
          return failInvariant();
        }
        return parseAffectedRows(
          await transaction.runnerProviderAccountPermission.updateMany({
            where: {
              ...updateOwnerInput(prepared, "ALLOWED"),
              version,
            },
            data: {
              status: "REVOKED",
              version: { increment: 1 },
              updatedAt: mutationUpdatedAt,
            },
          }),
        );
      },
      {
        where: updateOwnerInput(prepared, "ALLOWED"),
        expectedVersion,
        data: { status: "REVOKED" },
        updatedAt,
      },
    );
    if (guardResult.status === "rejected") return failConflict();

    const updated = await readRunnerOwnerInTransaction(transaction, prepared);
    if (
      updated === null ||
      updated.status !== "REVOKED" ||
      updated.version !== expectedVersion + 1
    ) {
      return failInvariant();
    }
    await this.appendPermissionAudit(transaction, {
      projectContext: prepared.projectContext,
      subjectKind: "RUNNER",
      subjectId: prepared.ownerUserId,
      actorId: prepared.actorUserId,
      providerId: updated.providerId,
      accountId: updated.accountId,
      projectPermissionVersion: 0,
      runnerOwnerPermissionVersion: updated.version,
      action: "REVOKE",
      reason: "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED",
      createdAt: updatedAt,
    });
    return updated;
  }

  private async appendPermissionAudit(
    transaction: PermissionTransaction,
    input: Readonly<{
      projectContext: ProjectContext;
      subjectKind: "PROJECT" | "RUNNER";
      subjectId: string;
      actorId: string;
      providerId: string;
      adapterId?: string;
      accountId?: string;
      projectPermissionVersion: number;
      runnerOwnerPermissionVersion: number;
      action: "AUTHORIZE" | "REVOKE";
      reason?: string;
      createdAt: Date;
    }>,
  ): Promise<void> {
    if (this.auditAppendPort === undefined) return failUnavailable();
    const auditEventId = generatedPermissionId(this.auditEventIdFactory);
    const safeMetadata = {
      permissionKind:
        input.subjectKind === "PROJECT"
          ? "PROJECT_PROVIDER_ADAPTER"
          : "RUNNER_OWNER_PROVIDER_ACCOUNT",
      providerId: input.providerId,
      ...(input.adapterId === undefined ? {} : { adapterId: input.adapterId }),
      ...(input.accountId === undefined ? {} : { accountId: input.accountId }),
      policyVersion: `project:${input.projectPermissionVersion};owner:${input.runnerOwnerPermissionVersion}`,
      projectPermissionVersion: input.projectPermissionVersion,
      runnerOwnerPermissionVersion: input.runnerOwnerPermissionVersion,
      action: input.action,
      ...(input.reason === undefined ? {} : { reason: input.reason }),
    };
    const auditInput: ProviderPermissionAuditAppendInput = {
      auditEventId,
      projectContext: input.projectContext,
      actorKind: "USER",
      actorId: input.actorId,
      subjectKind: input.subjectKind,
      subjectId: input.subjectId,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: `sha256:${"0".repeat(64)}`,
      safeMetadata,
      restoreGeneration: 0,
      createdAt: input.createdAt,
    };
    await this.auditAppendPort.appendProviderPermission(
      transaction as unknown as Prisma.TransactionClient,
      auditInput,
    );
  }

  async saveProjectPermission(
    input: ProjectProviderPermissionAuthorizeInput,
  ): Promise<ProjectProviderPermissionRecord> {
    return this.authorizeProject(input);
  }

  async saveRunnerProviderAccountPermission(
    input: RunnerProviderAccountPermissionAuthorizeInput,
  ): Promise<RunnerProviderAccountPermissionRecord> {
    return this.authorizeRunnerOwner(input);
  }
}

export const ProjectProviderPermissionRepository = ProviderPermissionRepository;

export function createProviderPermissionRepository(
  options: ProviderPermissionRepositoryOptions,
): ProviderPermissionRepository {
  return new ProviderPermissionRepository(options);
}

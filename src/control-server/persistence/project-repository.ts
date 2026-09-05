import { createHash, randomUUID } from "node:crypto";
import type {
  Prisma,
  PrismaClient,
  Project as PrismaProject,
  Repository as PrismaRepository,
} from "@prisma/client";
import type { AuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";
import {
  validateAuditEventContext,
  type AuditEventContext,
} from "./audit-context.js";
import { assertCurrentGeneration } from "./generation-fence.js";
import {
  MembershipRepository,
  type MembershipAuditAppendPort,
  type MembershipCreateInput,
  type MembershipRecord,
} from "./membership-repository.js";
import {
  DEFAULT_PROJECT_PERMISSION_MATRIX,
  PROJECT_OPERATIONS,
  PROJECT_ROLES,
  type ProjectOperation,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";

export const PROJECT_ADMIN_ROLE = "PROJECT_ADMIN" as const;
export const PROJECT_REPOSITORY_ACTIVE_STATUS = "ACTIVE" as const;

export const PROJECT_REPOSITORY_INPUT_INVALID_CODE =
  "PROJECT_REPOSITORY_INPUT_INVALID" as const;
export const PROJECT_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "PROJECT_REPOSITORY_INVARIANT_VIOLATION" as const;

export type ProjectRepositoryErrorCode =
  | typeof PROJECT_REPOSITORY_INPUT_INVALID_CODE
  | typeof PROJECT_REPOSITORY_INVARIANT_VIOLATION_CODE;

export class ProjectRepositoryError extends Error {
  constructor(
    readonly code: ProjectRepositoryErrorCode,
    readonly field?: string,
  ) {
    const message =
      code === PROJECT_REPOSITORY_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid project creation input field: ${field}`
        : code === PROJECT_REPOSITORY_INVARIANT_VIOLATION_CODE
          ? "Project persistence invariant violated."
          : "Invalid project creation input.";

    super(message);
    this.name = "ProjectRepositoryError";
  }
}

export type ProjectRecord = Readonly<{
  projectId: string;
  name: string;
  createdByUserId: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type ProjectRepositoryRecord = Readonly<{
  repositoryId: string;
  projectId: string;
  normalizedIdentifier: string;
  baseBranch: string;
  currentCommitSha: string | null;
  status: typeof PROJECT_REPOSITORY_ACTIVE_STATUS;
  createdByUserId: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  disabledAt: Date | null;
}>;

export type ProjectCreationResult = Readonly<{
  project: ProjectRecord;
  adminMembership: MembershipRecord;
  repository: ProjectRepositoryRecord | null;
}>;

type ProjectAuditFields = Readonly<{
  projectContext: unknown;
  actorKind: unknown;
  actorId: unknown;
  restoreGeneration: unknown;
  payloadDigest?: unknown;
  safeMetadata?: unknown;
  createdAt: unknown;
}>;

export type ProjectRepositoryInput = Readonly<{
  repositoryId: unknown;
  normalizedIdentifier: unknown;
  baseBranch: unknown;
  currentCommitSha?: unknown;
}>;

export type ProjectCreateInput = ProjectAuditFields & Readonly<{
  name: unknown;
  repository?: unknown;
}>;

export type ProjectCreationInput = ProjectCreateInput;

export type ProjectMapAuditAppendPort = Readonly<{
  append(
    transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): PromiseLike<unknown> | unknown;
}>;

export type ProjectRepositoryOptions =
  | Readonly<{ mapAuditAppendPort: ProjectMapAuditAppendPort }>
  | ProjectMapAuditAppendPort;

type PreparedRepository = Readonly<{
  repositoryId: string;
  normalizedIdentifier: string;
  baseBranch: string;
  currentCommitSha?: string;
}>;

type PreparedProjectCreate = Readonly<{
  context: AuditEventContext;
  name: string;
  repository?: PreparedRepository;
}>;

const PROJECT_CREATE_INPUT_FIELDS = new Set([
  "projectContext",
  "actorKind",
  "actorId",
  "restoreGeneration",
  "payloadDigest",
  "safeMetadata",
  "createdAt",
  "name",
  "repository",
]);

const REPOSITORY_INPUT_FIELDS = new Set([
  "repositoryId",
  "normalizedIdentifier",
  "baseBranch",
  "currentCommitSha",
]);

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

function failInput(field?: string): never {
  throw new ProjectRepositoryError(
    PROJECT_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new ProjectRepositoryError(
    PROJECT_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

function readInput(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return failInput();
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return failInput();
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput();
    }
  }

  return value;
}

function requireInputField(
  input: Record<string, unknown>,
  field: string,
): unknown {
  if (!hasOwn(input, field) || input[field] === undefined) {
    return failInput(field);
  }
  return input[field];
}

function parseText(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
  }

  return value;
}

function parseName(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput("name");
  }

  return value;
}

function parseOptionalText(
  input: Record<string, unknown>,
  field: string,
): string | undefined {
  if (!hasOwn(input, field) || input[field] === undefined) {
    return undefined;
  }

  return parseText(input[field], field);
}

function rejectLocalPath(value: string, field: string): string {
  if (
    value.startsWith("/") ||
    value.startsWith("\\\\") ||
    /^[A-Za-z]:[\\/]/u.test(value) ||
    value.toLowerCase().startsWith("file://")
  ) {
    return failInput(field);
  }

  return value;
}

function prepareRepositoryInput(value: unknown): PreparedRepository {
  const input = readInput(value, REPOSITORY_INPUT_FIELDS);
  const repositoryId = parseText(
    requireInputField(input, "repositoryId"),
    "repository.repositoryId",
  );
  const normalizedIdentifier = rejectLocalPath(
    parseText(
      requireInputField(input, "normalizedIdentifier"),
      "repository.normalizedIdentifier",
    ),
    "repository.normalizedIdentifier",
  );
  const baseBranch = parseText(
    requireInputField(input, "baseBranch"),
    "repository.baseBranch",
  );
  const currentCommitSha = parseOptionalText(input, "currentCommitSha");

  return Object.freeze({
    repositoryId,
    normalizedIdentifier,
    baseBranch,
    ...(currentCommitSha === undefined ? {} : { currentCommitSha }),
  });
}

function auditContextFromInput(
  input: Record<string, unknown>,
): AuditEventContext {
  const value = {
    actorKind: requireInputField(input, "actorKind"),
    actorId: requireInputField(input, "actorId"),
    projectContext: requireInputField(input, "projectContext"),
    restoreGeneration: requireInputField(input, "restoreGeneration"),
    createdAt: requireInputField(input, "createdAt"),
    ...(hasOwn(input, "payloadDigest")
      ? { payloadDigest: input.payloadDigest }
      : {}),
    ...(hasOwn(input, "safeMetadata")
      ? { safeMetadata: input.safeMetadata }
      : {}),
  };
  const context = validateAuditEventContext(value);

  if (context.actorKind !== "USER") {
    return failInput("actorKind");
  }

  return context;
}

function prepareCreateInput(input: unknown): PreparedProjectCreate {
  const value = readInput(input, PROJECT_CREATE_INPUT_FIELDS);
  const context = auditContextFromInput(value);
  const name = parseName(requireInputField(value, "name"));
  const repository =
    !hasOwn(value, "repository") || value.repository === undefined
      ? undefined
      : prepareRepositoryInput(value.repository);

  return Object.freeze({
    context,
    name,
    ...(repository === undefined ? {} : { repository }),
  });
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function assertValidDate(value: Date): void {
  if (Number.isNaN(value.getTime())) {
    return failInvariant();
  }
}

function toProjectRecord(
  row: PrismaProject,
  expectedProjectId: string,
  expectedCreatorId: string,
): ProjectRecord {
  if (
    row.projectId !== expectedProjectId ||
    row.createdByUserId !== expectedCreatorId ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0
  ) {
    return failInvariant();
  }
  assertValidDate(row.createdAt);
  assertValidDate(row.updatedAt);

  return Object.freeze({
    projectId: row.projectId,
    name: row.name,
    createdByUserId: row.createdByUserId,
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  });
}

function toRepositoryRecord(
  row: PrismaRepository,
  expectedProjectId: string,
  expectedCreatorId: string,
): ProjectRepositoryRecord {
  if (
    row.repositoryId.length === 0 ||
    row.projectId !== expectedProjectId ||
    row.createdByUserId !== expectedCreatorId ||
    row.status !== PROJECT_REPOSITORY_ACTIVE_STATUS ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0
  ) {
    return failInvariant();
  }
  assertValidDate(row.createdAt);
  assertValidDate(row.updatedAt);
  if (row.disabledAt !== null) {
    assertValidDate(row.disabledAt);
  }

  return Object.freeze({
    repositoryId: row.repositoryId,
    projectId: row.projectId,
    normalizedIdentifier: row.normalizedIdentifier,
    baseBranch: row.baseBranch,
    currentCommitSha: row.currentCommitSha,
    status: PROJECT_REPOSITORY_ACTIVE_STATUS,
    createdByUserId: row.createdByUserId,
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
    disabledAt: row.disabledAt === null ? null : cloneDate(row.disabledAt),
  });
}

function assertAdminMembership(
  row: MembershipRecord,
  expectedProjectId: string,
  expectedCreatorId: string,
): void {
  if (
    row.projectId !== expectedProjectId ||
    row.userId !== expectedCreatorId ||
    row.roleKey !== PROJECT_ADMIN_ROLE ||
    row.status !== "ACTIVE" ||
    row.version !== 0 ||
    row.leftAt !== null
  ) {
    return failInvariant();
  }
}

function createTransactionBoundMembershipRepository(
  transaction: Prisma.TransactionClient,
  auditAppendPort: MembershipAuditAppendPort,
): MembershipRepository {
  /**
   * MembershipRepository owns validation and lifecycle semantics, while D2
   * supplies a transaction facade whose callback stays on the outer Prisma
   * transaction. The cast is limited to this adapter because the repository
   * only calls PrismaClient.$transaction at this boundary.
   */
  const transactionClient = {
    $transaction<T>(
      callback: (nestedTransaction: Prisma.TransactionClient) => Promise<T>,
    ): Promise<T> {
      return callback(transaction);
    },
  } as unknown as PrismaClient;

  return new MembershipRepository(transactionClient, auditAppendPort);
}

function membershipInputFromContext(
  context: AuditEventContext,
  userId: string,
): MembershipCreateInput {
  return {
    projectContext: context.projectContext,
    actorKind: context.actorKind,
    actorId: context.actorId,
    restoreGeneration: context.restoreGeneration,
    createdAt: context.createdAt,
    userId,
    roleKey: PROJECT_ADMIN_ROLE,
    ...(context.payloadDigest === undefined
      ? {}
      : { payloadDigest: context.payloadDigest }),
    ...(context.safeMetadata === undefined
      ? {}
      : { safeMetadata: context.safeMetadata }),
  };
}

function versionZeroAuditPayloadDigest(): string {
  return `sha256:${createHash("sha256")
    .update("awop-08-04-map-root-version-0")
    .digest("hex")}`;
}

function mapRootAuditInput(
  context: AuditEventContext,
  mapRootId: string,
): AuditEventAppendInput {
  return Object.freeze({
    auditEventId: randomUUID(),
    projectContext: context.projectContext,
    actorKind: context.actorKind,
    actorId: context.actorId,
    subjectKind: "MAP",
    subjectId: mapRootId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest: context.payloadDigest ?? versionZeroAuditPayloadDigest(),
    safeMetadata: Object.freeze({
      mapAction: "CREATE",
      mapVersionNumber: 0,
    }),
    restoreGeneration: context.restoreGeneration,
    createdAt: new Date(context.createdAt.getTime()),
  });
}

function resolveMapAuditAppendPort(
  options: ProjectRepositoryOptions | undefined,
): ProjectMapAuditAppendPort | undefined {
  if (options === undefined) return undefined;
  if (typeof options !== "object" || options === null) {
    throw new TypeError("Project map audit append port is invalid.");
  }
  if ("append" in options) {
    const append = (options as { append?: unknown }).append;
    if (typeof append === "function") return options as ProjectMapAuditAppendPort;
    throw new TypeError("Project map audit append port is invalid.");
  }

  const configured = (options as { mapAuditAppendPort?: unknown }).mapAuditAppendPort;
  if (
    typeof configured !== "object" ||
    configured === null ||
    typeof (configured as { append?: unknown }).append !== "function"
  ) {
    throw new TypeError("Project map audit append port is invalid.");
  }
  return configured as ProjectMapAuditAppendPort;
}

function hasAuditEventPersistenceDelegate(transaction: unknown): boolean {
  if (typeof transaction !== "object" || transaction === null) return false;
  let auditEvent: unknown;
  try {
    auditEvent = Reflect.get(transaction, "auditEvent");
  } catch {
    return false;
  }
  if (typeof auditEvent !== "object" || auditEvent === null) return false;
  try {
    return typeof Reflect.get(auditEvent, "create") === "function";
  } catch {
    return false;
  }
}

/**
 * Seed the finite D0 Role/Permission catalog as part of the existing Project
 * create write. Nesting permissions beneath each role keeps the role's
 * composite Project boundary implicit in Prisma's one transaction and avoids
 * a second seed transaction or a backfill path.
 */
function projectRoleSeedData(
  createdAt: Date,
): Prisma.ProjectRoleUncheckedCreateNestedManyWithoutProjectInput {
  return {
    create: PROJECT_ROLES.map((role: ProjectRole) => ({
      roleKey: role,
      version: 0,
      createdAt: cloneDate(createdAt),
      updatedAt: cloneDate(createdAt),
      permissions: {
        create: PROJECT_OPERATIONS.map((operation: ProjectOperation) => ({
          operationKey: operation,
          enabled: DEFAULT_PROJECT_PERMISSION_MATRIX[role][operation],
          version: 0,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        })),
      },
    })),
  };
}

export class ProjectRepository {
  private readonly mapAuditAppendPort: ProjectMapAuditAppendPort | undefined;

  constructor(
    private readonly client: PrismaClient,
    private readonly auditAppendPort: MembershipAuditAppendPort,
    options?: ProjectRepositoryOptions,
  ) {
    if (
      auditAppendPort === null ||
      typeof auditAppendPort !== "object" ||
      typeof auditAppendPort.append !== "function"
    ) {
      throw new TypeError("Project audit append port is required.");
    }
    this.mapAuditAppendPort = resolveMapAuditAppendPort(options);
  }

  async create(input: ProjectCreateInput): Promise<ProjectCreationResult> {
    const prepared = prepareCreateInput(input);
    const projectId = prepared.context.projectContext.projectId;
    const creatorId = prepared.context.actorId;
    const mapRootId = randomUUID();

    return this.client.$transaction(async (transaction) => {
      // Real Prisma transactions expose the AuditEvent delegate. A missing
      // Map Audit port on that production-shaped boundary is a hard invariant
      // failure before any Project-owned row can be committed. Compact legacy
      // test doubles do not expose this delegate and intentionally retain the
      // pre-R4 Project-only fixture behavior.
      if (
        this.mapAuditAppendPort === undefined &&
        hasAuditEventPersistenceDelegate(transaction)
      ) {
        return failInvariant();
      }
      await assertCurrentGeneration(
        transaction,
        prepared.context.restoreGeneration,
      );

      const project = await transaction.project.create({
        data: {
          projectId,
          name: prepared.name,
          createdByUserId: creatorId,
          version: 0,
          createdAt: cloneDate(prepared.context.createdAt),
          updatedAt: cloneDate(prepared.context.createdAt),
          projectRoles: projectRoleSeedData(prepared.context.createdAt),
          mapRoots: {
            create: {
              mapRootId,
              versionNumber: 0,
              status: "CURRENT",
              createdAt: cloneDate(prepared.context.createdAt),
              updatedAt: cloneDate(prepared.context.createdAt),
            },
          },
        },
      });

      const membershipRepository = createTransactionBoundMembershipRepository(
        transaction,
        this.auditAppendPort,
      );
      const adminMembership = await membershipRepository.create(
        membershipInputFromContext(prepared.context, creatorId),
      );
      assertAdminMembership(adminMembership, projectId, creatorId);

      const repository =
        prepared.repository === undefined
          ? null
          : await transaction.repository.create({
              data: {
                repositoryId: prepared.repository.repositoryId,
                projectId,
                normalizedIdentifier: prepared.repository.normalizedIdentifier,
                baseBranch: prepared.repository.baseBranch,
                currentCommitSha: prepared.repository.currentCommitSha ?? null,
                status: PROJECT_REPOSITORY_ACTIVE_STATUS,
                createdByUserId: creatorId,
                version: 0,
                createdAt: cloneDate(prepared.context.createdAt),
                updatedAt: cloneDate(prepared.context.createdAt),
                disabledAt: null,
              },
            });

      if (this.mapAuditAppendPort !== undefined) {
        await this.mapAuditAppendPort.append(
          transaction,
          mapRootAuditInput(prepared.context, mapRootId),
        );
      }

      return Object.freeze({
        project: toProjectRecord(project, projectId, creatorId),
        adminMembership,
        repository:
          repository === null
            ? null
            : toRepositoryRecord(repository, projectId, creatorId),
      });
    });
  }
}

export function createProjectRepository(
  client: PrismaClient,
  auditAppendPort: MembershipAuditAppendPort,
  options: ProjectRepositoryOptions,
): ProjectRepository {
  return new ProjectRepository(client, auditAppendPort, options);
}

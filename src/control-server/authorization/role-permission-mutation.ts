import type { Prisma, PrismaClient } from "@prisma/client";

import {
  PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
  ProjectAuthorization,
  type ProjectAuthorizationAllowed,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import {
  evaluateProjectAdminSafety,
  parseProjectOperation,
  parseProjectPermissionMatrix,
  parseProjectPermissionVersion,
  parseProjectRole,
  assertProjectRolePermissionProjectScope,
  PROJECT_OPERATIONS,
  PROJECT_ROLES,
  type ProjectOperation,
  type ProjectPermissionMatrix,
  type ProjectRole,
  type ProjectRolePermissionRecord,
} from "@/src/control-server/authorization/role-permissions-contract";
import {
  validateAuditEventContext,
  type AuditEventContext,
} from "@/src/control-server/persistence/audit-context";
import { assertCurrentGeneration } from "@/src/control-server/persistence/generation-fence";
import {
  MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE,
  MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE,
  MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE,
  MEMBERSHIP_VERSION_CONFLICT_CODE,
  MembershipRepository,
  MembershipRepositoryError,
  type MembershipAuditAppendPort,
  type MembershipRecord,
  type MembershipRoleChangeInput,
} from "@/src/control-server/persistence/membership-repository";
import type { ProjectAccessMutationPort } from
  "@/src/control-server/project-access/project-access-mutation";
import {
  projectScopeWhere,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context";
import {
  parseEventId,
  parseProjectId,
  parseRestoreGeneration,
  type EventId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
} from "@/src/shared/contracts";
import type { SafeLogAttributes } from "@/src/shared/structured-logging";

export const PROJECT_PERMISSION_AUDIT_EVENT_KIND = "STATE_CHANGE" as const;
export const PROJECT_PERMISSION_AUDIT_SUBJECT_KIND =
  "PROJECT_ROLE_PERMISSION" as const;
export const PROJECT_PERMISSION_AUDIT_ACTION = "PERMISSION_CHANGE" as const;
export const PROJECT_PERMISSION_AUDIT_OUTCOME = "ACCEPTED" as const;

/**
 * Permission changes intentionally depend on a separate, narrow port. The
 * mutation boundary never knows how AuditEvent rows or sequence values are
 * stored.
 */
export type ProjectPermissionAuditAppendInput = Readonly<{
  eventKind: typeof PROJECT_PERMISSION_AUDIT_EVENT_KIND;
  subjectKind: typeof PROJECT_PERMISSION_AUDIT_SUBJECT_KIND;
  subjectId: string;
  action: typeof PROJECT_PERMISSION_AUDIT_ACTION;
  outcome: typeof PROJECT_PERMISSION_AUDIT_OUTCOME;
  actorKind: "USER";
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata: SafeLogAttributes;
  createdAt: Date;
}>;

export interface ProjectPermissionAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: ProjectPermissionAuditAppendInput,
  ): PromiseLike<void> | void;
}

export const ROLE_PERMISSION_MUTATION_ACCEPTED_OUTCOME = "ACCEPTED" as const;
export const ROLE_PERMISSION_MUTATION_DENIED_OUTCOME = "DENIED" as const;
export const ROLE_PERMISSION_MUTATION_REJECTED_OUTCOME =
  "REJECT_NO_SIDE_EFFECT" as const;
export const ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON =
  "VERSION_CONFLICT" as const;

export type RolePermissionMutationRejectionReason =
  | typeof ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON
  | "NO_ACTIVE_PROJECT_ADMIN"
  | "ADMIN_SAFETY_FLOOR"
  | "PROJECT_ACCESS_REJECTED";

export type RolePermissionMutationDecision<T> =
  | Readonly<{
      outcome: typeof ROLE_PERMISSION_MUTATION_ACCEPTED_OUTCOME;
      value: T;
    }>
  | Readonly<{
      outcome: typeof ROLE_PERMISSION_MUTATION_DENIED_OUTCOME;
    }>
  | Readonly<{
      outcome: typeof ROLE_PERMISSION_MUTATION_REJECTED_OUTCOME;
      reason: RolePermissionMutationRejectionReason;
    }>;

export const ROLE_PERMISSION_MUTATION_INPUT_INVALID_CODE =
  "ROLE_PERMISSION_MUTATION_INPUT_INVALID" as const;
export const ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE =
  "ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION" as const;
export const ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION_CODE =
  "ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION" as const;

export type RolePermissionMutationErrorCode =
  | typeof ROLE_PERMISSION_MUTATION_INPUT_INVALID_CODE
  | typeof ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE
  | typeof ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION_CODE;

export class RolePermissionMutationError extends Error {
  constructor(
    readonly code: RolePermissionMutationErrorCode,
    readonly field?: MutationInputField,
  ) {
    const message =
      code === ROLE_PERMISSION_MUTATION_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid role permission mutation input field: ${field}`
        : code === ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION_CODE
          ? "Project access mutation rejected."
        : code === ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE
          ? "Role permission mutation invariant violated."
          : "Invalid role permission mutation input.";
    super(message);
    this.name = "RolePermissionMutationError";
  }
}

type MutationInputField =
  | "session"
  | "projectId"
  | "userId"
  | "roleKey"
  | "operationKey"
  | "enabled"
  | "expectedVersion"
  | "eventId"
  | "createdAt"
  | "payloadDigest"
  | "safeMetadata";

type MutationAuditInput = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: unknown;
  createdAt: unknown;
  eventId?: unknown;
  payloadDigest?: unknown;
  safeMetadata?: unknown;
}>;

export type MembershipRoleMutationInput = MutationAuditInput &
  Readonly<{
    userId: unknown;
    roleKey: unknown;
    expectedVersion: unknown;
    eventId?: unknown;
  }>;

export type ProjectPermissionMutationInput = MutationAuditInput &
  Readonly<{
    roleKey: unknown;
    operationKey: unknown;
    enabled: unknown;
    expectedVersion: unknown;
    eventId?: unknown;
  }>;

export type RolePermissionMutationOptions = Readonly<{
  membershipAuditAppendPort: MembershipAuditAppendPort;
  projectPermissionAuditAppendPort?: ProjectPermissionAuditAppendPort;
  permissionAuditAppendPort?: ProjectPermissionAuditAppendPort;
  authorization?: ProjectAuthorizationPort;
  projectAccessMutationPort?: ProjectAccessMutationPort;
}>;

type PreparedMutationAudit = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: ProjectId;
  createdAt: unknown;
  eventId?: EventId;
  payloadDigest?: unknown;
  safeMetadata?: unknown;
}>;

type PreparedMembershipRoleMutation = PreparedMutationAudit &
  Readonly<{
    userId: string;
    roleKey: ProjectRole;
    expectedVersion: number;
  }>;

type PreparedPermissionMutation = PreparedMutationAudit &
  Readonly<{
    roleKey: ProjectRole;
    operationKey: ProjectOperation;
    enabled: boolean;
    expectedVersion: number;
  }>;

type MutationAuditContext = Readonly<{
  context: AuditEventContext;
  authorization: ProjectAuthorizationAllowed;
}>;

type ProjectAuthorizationPort = Pick<ProjectAuthorization, "authorize">;

const DENIED_DECISION: Readonly<{
  outcome: typeof ROLE_PERMISSION_MUTATION_DENIED_OUTCOME;
}> = Object.freeze({
  outcome: ROLE_PERMISSION_MUTATION_DENIED_OUTCOME,
});

const ROLE_MUTATION_FIELDS: ReadonlySet<string> = new Set([
  "session",
  "projectId",
  "userId",
  "roleKey",
  "expectedVersion",
  "eventId",
  "createdAt",
  "payloadDigest",
  "safeMetadata",
]);

const PERMISSION_MUTATION_FIELDS: ReadonlySet<string> = new Set([
  "session",
  "projectId",
  "roleKey",
  "operationKey",
  "enabled",
  "expectedVersion",
  "eventId",
  "createdAt",
  "payloadDigest",
  "safeMetadata",
]);

const PERMISSION_SELECT = {
  projectId: true,
  roleKey: true,
  operationKey: true,
  enabled: true,
  version: true,
} as const satisfies Prisma.ProjectRolePermissionSelect;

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

/** PostgreSQL serializable write conflicts are safe no-side-effect retries. */
function isTransactionConflict(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;

  try {
    return (value as { code?: unknown }).code === "P2034";
  } catch {
    return false;
  }
}

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

function failInput(field?: MutationInputField): never {
  throw new RolePermissionMutationError(
    ROLE_PERMISSION_MUTATION_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new RolePermissionMutationError(
    ROLE_PERMISSION_MUTATION_INVARIANT_VIOLATION_CODE,
  );
}

function readInput(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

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
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field as MutationInputField);
    }
  }

  return value;
}

function requiredInput(
  input: Record<string, unknown>,
  field: MutationInputField,
): unknown {
  if (!hasOwn(input, field) || input[field] === undefined) {
    return failInput(field);
  }
  return input[field];
}

function optionalInput(
  input: Record<string, unknown>,
  field: "eventId" | "payloadDigest" | "safeMetadata",
): unknown | undefined {
  if (!hasOwn(input, field)) return undefined;
  return input[field] === undefined ? undefined : input[field];
}

function parseUserId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return failInput("userId");
  }
  return value;
}

function parseEnabled(value: unknown): boolean {
  if (typeof value !== "boolean") return failInput("enabled");
  return value;
}

function parseMutationRole(value: unknown): ProjectRole {
  try {
    return parseProjectRole(value);
  } catch {
    return failInput("roleKey");
  }
}

function parseMutationOperation(value: unknown): ProjectOperation {
  try {
    return parseProjectOperation(value);
  } catch {
    return failInput("operationKey");
  }
}

function parseMutationVersion(value: unknown): number {
  try {
    return parseProjectPermissionVersion(value);
  } catch {
    return failInput("expectedVersion");
  }
}

function parseMutationEventId(value: unknown): EventId {
  try {
    return parseEventId(value);
  } catch {
    return failInput("eventId");
  }
}

function prepareMutationAudit(
  input: Record<string, unknown>,
): PreparedMutationAudit {
  let projectId: ProjectId;
  try {
    projectId = parseProjectId(requiredInput(input, "projectId"));
  } catch {
    return failInput("projectId");
  }

  return Object.freeze({
    session: requiredInput(input, "session") as ProjectAuthorizationSession,
    projectId,
    createdAt: requiredInput(input, "createdAt"),
    ...(optionalInput(input, "eventId") === undefined
      ? {}
      : { eventId: parseMutationEventId(optionalInput(input, "eventId")) }),
    ...(optionalInput(input, "payloadDigest") === undefined
      ? {}
      : { payloadDigest: optionalInput(input, "payloadDigest") }),
    ...(optionalInput(input, "safeMetadata") === undefined
      ? {}
      : { safeMetadata: optionalInput(input, "safeMetadata") }),
  });
}

function prepareRoleMutation(
  value: unknown,
): PreparedMembershipRoleMutation {
  const input = readInput(value, ROLE_MUTATION_FIELDS);
  const base = prepareMutationAudit(input);
  return Object.freeze({
    ...base,
    userId: parseUserId(requiredInput(input, "userId")),
    roleKey: parseMutationRole(requiredInput(input, "roleKey")),
    expectedVersion: parseMutationVersion(
      requiredInput(input, "expectedVersion"),
    ),
  });
}

function preparePermissionMutation(
  value: unknown,
): PreparedPermissionMutation {
  const input = readInput(value, PERMISSION_MUTATION_FIELDS);
  const base = prepareMutationAudit(input);
  return Object.freeze({
    ...base,
    roleKey: parseMutationRole(requiredInput(input, "roleKey")),
    operationKey: parseMutationOperation(
      requiredInput(input, "operationKey"),
    ),
    enabled: parseEnabled(requiredInput(input, "enabled")),
    expectedVersion: parseMutationVersion(
      requiredInput(input, "expectedVersion"),
    ),
  });
}

function sessionRestoreGeneration(
  session: ProjectAuthorizationSession,
): RestoreGeneration {
  if (
    typeof session.restoreGeneration !== "bigint" ||
    session.restoreGeneration < 0n ||
    session.restoreGeneration > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    return failInput("session");
  }

  try {
    return parseRestoreGeneration(Number(session.restoreGeneration));
  } catch {
    return failInput("session");
  }
}

function auditContextFromAuthorization(
  prepared: PreparedMutationAudit,
  authorization: ProjectAuthorizationAllowed,
): MutationAuditContext {
  let context: AuditEventContext;
  try {
    context = validateAuditEventContext({
      actorKind: "USER",
      actorId: authorization.userId,
      projectContext: authorization.projectContext,
      restoreGeneration: sessionRestoreGeneration(prepared.session),
      createdAt: prepared.createdAt,
      ...(prepared.payloadDigest === undefined
        ? {}
        : { payloadDigest: prepared.payloadDigest }),
      ...(prepared.safeMetadata === undefined
        ? {}
        : { safeMetadata: prepared.safeMetadata }),
    });
  } catch (error: unknown) {
    if (error instanceof RolePermissionMutationError) throw error;
    return failInput("createdAt");
  }

  return Object.freeze({ context, authorization });
}

function isValidAuthorizationDecision(
  decision: ProjectAuthorizationDecision,
  prepared: PreparedMutationAudit,
  requiredOperation: ProjectOperation,
): decision is ProjectAuthorizationAllowed {
  if (decision.outcome !== PROJECT_AUTHORIZATION_ALLOWED_OUTCOME) {
    return false;
  }

  let scope: ReturnType<typeof projectScopeWhere>;
  try {
    scope = projectScopeWhere(decision.projectContext);
  } catch {
    return false;
  }

  return (
    scope.projectId === prepared.projectId &&
    decision.projectId === prepared.projectId &&
    decision.userId === prepared.session.userId &&
    decision.roleKey === "PROJECT_ADMIN" &&
    decision.operationKey === requiredOperation &&
    Number.isSafeInteger(decision.permissionVersion) &&
    decision.permissionVersion >= 0
  );
}

async function authorizeAdmin(
  authorization: ProjectAuthorizationPort,
  prepared: PreparedMutationAudit,
  operationKey: ProjectOperation,
): Promise<ProjectAuthorizationAllowed | null> {
  let decision: ProjectAuthorizationDecision;
  try {
    decision = await authorization.authorize({
      session: prepared.session,
      projectId: prepared.projectId,
      operationKey,
    });
  } catch (error: unknown) {
    if (error instanceof RolePermissionMutationError) throw error;
    return failInvariant();
  }

  return isValidAuthorizationDecision(decision, prepared, operationKey)
    ? decision
    : null;
}

function accepted<T>(value: T): RolePermissionMutationDecision<T> {
  return Object.freeze({
    outcome: ROLE_PERMISSION_MUTATION_ACCEPTED_OUTCOME,
    value,
  });
}

function rejected(
  reason: RolePermissionMutationRejectionReason,
): RolePermissionMutationDecision<never> {
  return Object.freeze({
    outcome: ROLE_PERMISSION_MUTATION_REJECTED_OUTCOME,
    reason,
  });
}

function rejectedFromMembershipError(
  error: MembershipRepositoryError,
): RolePermissionMutationDecision<never> | null {
  if (error.code === MEMBERSHIP_VERSION_CONFLICT_CODE) {
    return rejected(ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON);
  }
  if (error.code === MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE) {
    return rejected("NO_ACTIVE_PROJECT_ADMIN");
  }
  if (error.code === MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE) {
    return DENIED_DECISION;
  }
  if (error.code === MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE) {
    return rejected("PROJECT_ACCESS_REJECTED");
  }
  return null;
}

function permissionAuditInput(
  context: AuditEventContext,
  roleKey: ProjectRole,
  operationKey: ProjectOperation,
  enabled: boolean,
): ProjectPermissionAuditAppendInput {
  const safeMetadata: SafeLogAttributes = Object.freeze({
    ...(context.safeMetadata ?? {}),
    permissionAction: PROJECT_PERMISSION_AUDIT_ACTION,
    roleKey,
    operationKey,
    enabled,
  });

  return Object.freeze({
    eventKind: PROJECT_PERMISSION_AUDIT_EVENT_KIND,
    subjectKind: PROJECT_PERMISSION_AUDIT_SUBJECT_KIND,
    subjectId: `${roleKey}:${operationKey}`,
    action: PROJECT_PERMISSION_AUDIT_ACTION,
    outcome: PROJECT_PERMISSION_AUDIT_OUTCOME,
    actorKind: "USER",
    actorId: context.actorId,
    projectContext: context.projectContext,
    restoreGeneration: context.restoreGeneration,
    ...(context.payloadDigest === undefined
      ? {}
      : { payloadDigest: context.payloadDigest }),
    safeMetadata,
    createdAt: new Date(context.createdAt.getTime()),
  });
}

async function readAuthorizedAdmin(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  userId: string,
): Promise<boolean> {
  const membership = await transaction.membership.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });

  return (
    membership !== null &&
    membership.projectId === projectId &&
    membership.userId === userId &&
    membership.roleKey === "PROJECT_ADMIN" &&
    membership.status === "ACTIVE" &&
    membership.leftAt === null
  );
}

async function readActiveAdminCount(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<number> {
  const membershipDelegate = transaction.membership as unknown as {
    count?: (args: {
      where: Prisma.MembershipWhereInput;
    }) => Promise<number>;
  };
  if (typeof membershipDelegate.count !== "function") return failInvariant();

  const count = await membershipDelegate.count({
    where: {
      projectId,
      roleKey: "PROJECT_ADMIN",
      status: "ACTIVE",
      leftAt: null,
    },
  });
  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0
  ) {
    return failInvariant();
  }
  return count;
}

function permissionMatrixFromRows(
  projectId: ProjectId,
  rows: unknown,
): ProjectPermissionMatrix {
  if (!Array.isArray(rows)) return failInvariant();

  const matrix = {
    PROJECT_ADMIN: {} as Record<ProjectOperation, boolean>,
    MEMBER: {} as Record<ProjectOperation, boolean>,
    VIEWER: {} as Record<ProjectOperation, boolean>,
  } satisfies Record<ProjectRole, Record<ProjectOperation, boolean>>;
  const seen = new Set<string>();

  for (const row of rows) {
    let record: ProjectRolePermissionRecord;
    try {
      record = assertProjectRolePermissionProjectScope(projectId, row);
    } catch {
      return failInvariant();
    }

    const key = `${record.roleKey}\u0000${record.operationKey}`;
    if (seen.has(key)) return failInvariant();
    seen.add(key);
    matrix[record.roleKey][record.operationKey] = record.enabled;
  }

  const expectedCount = PROJECT_ROLES.length * PROJECT_OPERATIONS.length;
  if (seen.size !== expectedCount) return failInvariant();
  for (const role of PROJECT_ROLES) {
    for (const operation of PROJECT_OPERATIONS) {
      if (!Object.prototype.hasOwnProperty.call(matrix[role], operation)) {
        return failInvariant();
      }
    }
  }

  try {
    return parseProjectPermissionMatrix(matrix);
  } catch {
    return failInvariant();
  }
}

function readUpdatedPermission(
  projectId: ProjectId,
  roleKey: ProjectRole,
  operationKey: ProjectOperation,
  expectedVersion: number,
  enabled: boolean,
  value: unknown,
): ProjectRolePermissionRecord {
  let record: ProjectRolePermissionRecord;
  try {
    record = assertProjectRolePermissionProjectScope(projectId, value);
  } catch {
    return failInvariant();
  }

  if (
    record.roleKey !== roleKey ||
    record.operationKey !== operationKey ||
    record.enabled !== enabled ||
    record.version !== expectedVersion + 1
  ) {
    return failInvariant();
  }
  return record;
}

export class RolePermissionMutation {
  private readonly authorization: ProjectAuthorizationPort;
  private readonly membershipRepository: MembershipRepository;
  private readonly permissionAuditAppendPort: ProjectPermissionAuditAppendPort;
  private readonly projectAccessMutationPort?: ProjectAccessMutationPort;

  constructor(
    private readonly client: PrismaClient,
    options: RolePermissionMutationOptions,
  ) {
    if (
      options === null ||
      typeof options !== "object" ||
      typeof options.membershipAuditAppendPort?.append !== "function"
    ) {
      throw new TypeError("Membership audit append port is required.");
    }
    const permissionAuditAppendPort =
      options.projectPermissionAuditAppendPort ??
      options.permissionAuditAppendPort;
    if (
      permissionAuditAppendPort === undefined ||
      typeof permissionAuditAppendPort.append !== "function"
    ) {
      throw new TypeError("Project permission audit append port is required.");
    }

    this.authorization =
      options.authorization ?? new ProjectAuthorization(client);
    this.projectAccessMutationPort = options.projectAccessMutationPort;
    this.membershipRepository = new MembershipRepository(
      client,
      options.membershipAuditAppendPort,
      options.projectAccessMutationPort,
    );
    this.permissionAuditAppendPort = permissionAuditAppendPort;
  }

  async changeRole(
    input: MembershipRoleMutationInput,
  ): Promise<RolePermissionMutationDecision<MembershipRecord>> {
    const prepared = prepareRoleMutation(input);
    const authorization = await authorizeAdmin(
      this.authorization,
      prepared,
      "MEMBERSHIP_MANAGE",
    );
    if (authorization === null) return DENIED_DECISION;

    const { context } = auditContextFromAuthorization(prepared, authorization);
    const repositoryInput: MembershipRoleChangeInput = {
      projectContext: context.projectContext,
      actorKind: context.actorKind,
      actorId: context.actorId,
      restoreGeneration: context.restoreGeneration,
      userId: prepared.userId,
      roleKey: prepared.roleKey,
      expectedVersion: prepared.expectedVersion,
      enforceAdminSafety: true,
      authorizedActorId: authorization.userId,
      createdAt: context.createdAt,
      ...(prepared.eventId === undefined
        ? {}
        : { eventId: prepared.eventId }),
      ...(context.payloadDigest === undefined
        ? {}
        : { payloadDigest: context.payloadDigest }),
      ...(context.safeMetadata === undefined
        ? {}
        : { safeMetadata: context.safeMetadata }),
    };

    try {
      const record = await this.membershipRepository.changeRole(repositoryInput);
      return accepted(record);
    } catch (error: unknown) {
      if (error instanceof MembershipRepositoryError) {
        const decision = rejectedFromMembershipError(error);
        if (decision !== null) return decision as RolePermissionMutationDecision<MembershipRecord>;
        return failInvariant();
      }
      if (isTransactionConflict(error)) {
        return rejected(ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON);
      }
      return failInvariant();
    }
  }

  async changePermission(
    input: ProjectPermissionMutationInput,
  ): Promise<RolePermissionMutationDecision<ProjectRolePermissionRecord>> {
    const prepared = preparePermissionMutation(input);
    const authorization = await authorizeAdmin(
      this.authorization,
      prepared,
      "ROLE_PERMISSION_MANAGE",
    );
    if (authorization === null) return DENIED_DECISION;

    const { context } = auditContextFromAuthorization(prepared, authorization);

    try {
      return await this.client.$transaction(async (transaction) => {
        await assertCurrentGeneration(
          transaction,
          context.restoreGeneration,
        );
        if (
          !(await readAuthorizedAdmin(
            transaction,
            prepared.projectId,
            authorization.userId,
          ))
        ) {
          return DENIED_DECISION;
        }

        const rows = await transaction.projectRolePermission.findMany({
          where: { projectId: prepared.projectId },
          select: PERMISSION_SELECT,
        });
        const currentMatrix = permissionMatrixFromRows(
          prepared.projectId,
          rows,
        );
        const nextMatrix = {
          PROJECT_ADMIN: { ...currentMatrix.PROJECT_ADMIN },
          MEMBER: { ...currentMatrix.MEMBER },
          VIEWER: { ...currentMatrix.VIEWER },
        };
        nextMatrix[prepared.roleKey][prepared.operationKey] = prepared.enabled;

        const activeAdminCount = await readActiveAdminCount(
          transaction,
          prepared.projectId,
        );
        const safety = evaluateProjectAdminSafety(
          activeAdminCount,
          nextMatrix,
        );
        if (safety.outcome === "REJECT_NO_SIDE_EFFECT") {
          return rejected(safety.reason);
        }

        if (prepared.expectedVersion === Number.MAX_SAFE_INTEGER) {
          return failInvariant();
        }

        const updated = await transaction.projectRolePermission.updateMany({
          where: {
            projectId: prepared.projectId,
            roleKey: prepared.roleKey,
            operationKey: prepared.operationKey,
            version: prepared.expectedVersion,
          },
          data: {
            enabled: prepared.enabled,
            version: { increment: 1 },
            updatedAt: new Date(context.createdAt.getTime()),
          },
        });
        if (updated.count === 0) {
          return rejected(ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON);
        }
        if (updated.count !== 1) return failInvariant();

        const updatedRow = await transaction.projectRolePermission.findUnique({
          where: {
            projectId_roleKey_operationKey: {
              projectId: prepared.projectId,
              roleKey: prepared.roleKey,
              operationKey: prepared.operationKey,
            },
          },
          select: PERMISSION_SELECT,
        });
        const record = readUpdatedPermission(
          prepared.projectId,
          prepared.roleKey,
          prepared.operationKey,
          prepared.expectedVersion,
          prepared.enabled,
          updatedRow,
        );
        if (this.projectAccessMutationPort?.onPermissionChange !== undefined) {
          const callbackResult =
            await this.projectAccessMutationPort.onPermissionChange(
              transaction,
              {
                projectContext: context.projectContext,
                actorKind: context.actorKind,
                actorId: context.actorId,
                restoreGeneration: context.restoreGeneration,
                createdAt: context.createdAt,
                roleKey: prepared.roleKey,
                operationKey: prepared.operationKey,
                previousEnabled: currentMatrix[prepared.roleKey][
                  prepared.operationKey
                ],
                enabled: prepared.enabled,
                expectedVersion: prepared.expectedVersion,
                ...(prepared.eventId === undefined
                  ? {}
                  : { eventId: prepared.eventId }),
                currentMatrix,
                nextMatrix: parseProjectPermissionMatrix(nextMatrix),
                ...(context.payloadDigest === undefined
                  ? {}
                  : { payloadDigest: context.payloadDigest }),
                ...(context.safeMetadata === undefined
                  ? {}
                  : { safeMetadata: context.safeMetadata }),
              },
            );
          if (callbackResult !== undefined) {
            if (callbackResult === null || typeof callbackResult !== "object") {
              return failInvariant();
            }
            const callbackOutcome = callbackResult.outcome;
            if (callbackOutcome === "REJECT_NO_SIDE_EFFECT") {
              throw new RolePermissionMutationError(
                ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION_CODE,
              );
            }
            if (
              callbackOutcome !== "CONTINUE" &&
              callbackOutcome !== "STOP_WAITING" &&
              callbackOutcome !== "REAUTH_REQUIRED" &&
              callbackOutcome !== "CANCEL"
            ) return failInvariant();
          }
        }
        await this.permissionAuditAppendPort.append(
          transaction,
          permissionAuditInput(
            context,
            prepared.roleKey,
            prepared.operationKey,
            prepared.enabled,
          ),
        );
        return accepted(record);
      }, SERIALIZABLE_TRANSACTION_OPTIONS);
    } catch (error: unknown) {
      if (error instanceof RolePermissionMutationError) {
        if (
          error.code ===
          ROLE_PERMISSION_MUTATION_PROJECT_ACCESS_REJECTION_CODE
        ) {
          return rejected("PROJECT_ACCESS_REJECTED");
        }
        throw error;
      }
      if (isTransactionConflict(error)) {
        return rejected(ROLE_PERMISSION_MUTATION_VERSION_CONFLICT_REASON);
      }
      return failInvariant();
    }
  }
}

export function createRolePermissionMutation(
  client: PrismaClient,
  options: RolePermissionMutationOptions,
): RolePermissionMutation {
  return new RolePermissionMutation(client, options);
}

export { RolePermissionMutation as ProjectRolePermissionMutation };
export { createRolePermissionMutation as createProjectRolePermissionMutation };

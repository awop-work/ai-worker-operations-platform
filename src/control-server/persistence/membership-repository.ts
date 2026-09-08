import type {
  Membership as PrismaMembership,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import {
  validateAuditEventContext,
  type AuditActorKind,
  type AuditEventContext,
} from "./audit-context.js";
import { assertCurrentGeneration } from "./generation-fence.js";
import type { ProjectContext } from "./project-context.js";
import {
  updateWithExpectedVersion,
  type VersionGuardMutation,
} from "./version-guard.js";
import {
  parseEventId,
  type PayloadDigest,
  type RestoreGeneration,
} from "@/src/shared/contracts.js";
import type { EventId } from "@/src/shared/contracts.js";
import type { SafeLogAttributes } from "@/src/shared/structured-logging.js";
import type {
  ProjectAccessMutationDecision,
  ProjectAccessMutationPort,
} from "@/src/control-server/project-access/project-access-mutation.js";

export const MEMBERSHIP_ROLES = [
  "PROJECT_ADMIN",
  "MEMBER",
  "VIEWER",
] as const;

const MEMBERSHIP_ADMIN_ROLE = "PROJECT_ADMIN" as const;

/**
 * Admin role changes read a project-wide predicate before updating one
 * membership row. Serializable isolation turns concurrent demotions into a
 * retryable transaction conflict instead of allowing write skew.
 */
const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

export const MEMBERSHIP_STATUSES = ["ACTIVE", "LEFT", "REVOKED"] as const;

export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const MEMBERSHIP_AUDIT_ACTIONS = [
  "CREATE",
  "ROLE_CHANGE",
  "LEAVE",
] as const;

export type MembershipAuditAction = (typeof MEMBERSHIP_AUDIT_ACTIONS)[number];

export const MEMBERSHIP_AUDIT_EVENT_KIND = "STATE_CHANGE" as const;
export const MEMBERSHIP_AUDIT_SUBJECT_KIND = "MEMBERSHIP" as const;
export const MEMBERSHIP_AUDIT_OUTCOME = "ACCEPTED" as const;

export const MEMBERSHIP_VERSION_CONFLICT_CODE = "MEMBERSHIP_VERSION_CONFLICT" as const;
export const MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE =
  "MEMBERSHIP_ADMIN_SAFETY_REJECTION" as const;
export const MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE =
  "MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED" as const;
export const MEMBERSHIP_INPUT_INVALID_CODE = "MEMBERSHIP_INPUT_INVALID" as const;
export const MEMBERSHIP_INVARIANT_VIOLATION_CODE = "MEMBERSHIP_INVARIANT_VIOLATION" as const;
export const MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE =
  "MEMBERSHIP_PROJECT_ACCESS_REJECTION" as const;

export type MembershipRepositoryErrorCode =
  | typeof MEMBERSHIP_VERSION_CONFLICT_CODE
  | typeof MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE
  | typeof MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE
  | typeof MEMBERSHIP_INPUT_INVALID_CODE
  | typeof MEMBERSHIP_INVARIANT_VIOLATION_CODE
  | typeof MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE;

export class MembershipRepositoryError extends Error {
  constructor(
    readonly code: MembershipRepositoryErrorCode,
    readonly field?: string,
  ) {
    const message =
      code === MEMBERSHIP_VERSION_CONFLICT_CODE
        ? "Membership version conflict."
        : code === MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE
            ? "Project Admin safety rule rejected."
            : code === MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE
              ? "Project Admin authorization required."
              : code === MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE
                ? "Project access mutation rejected."
                : code === MEMBERSHIP_INPUT_INVALID_CODE && field !== undefined
                  ? `Invalid membership input field: ${field}`
                  : code === MEMBERSHIP_INVARIANT_VIOLATION_CODE
                    ? "Membership persistence invariant violated."
                    : "Invalid membership input.";

    super(message);
    this.name = "MembershipRepositoryError";
  }
}

export type MembershipRecord = Readonly<{
  projectId: string;
  userId: string;
  roleKey: MembershipRole;
  status: MembershipStatus;
  joinedAt: Date;
  leftAt: Date | null;
  changedByUserId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

/**
 * This is the only audit shape emitted by the Membership repository. It uses
 * the existing STATE_CHANGE event kind and never exposes a raw payload or an
 * AuditEvent persistence operation to this Core-side module.
 */
export type MembershipAuditAppendInput = Readonly<{
  eventKind: typeof MEMBERSHIP_AUDIT_EVENT_KIND;
  subjectKind: typeof MEMBERSHIP_AUDIT_SUBJECT_KIND;
  subjectId: string;
  action: MembershipAuditAction;
  outcome: typeof MEMBERSHIP_AUDIT_OUTCOME;
  actorKind: AuditActorKind;
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata: SafeLogAttributes;
  createdAt: Date;
}>;

/**
 * The sink receives the caller's transaction so a future Audit adapter can
 * append through that transaction. The Membership repository itself knows
 * nothing about AuditEvent storage, sequence allocation, or querying.
 */
export interface MembershipAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): PromiseLike<void> | void;
}

type MembershipAuditFields = Readonly<{
  projectContext: unknown;
  actorKind: unknown;
  actorId: unknown;
  restoreGeneration: unknown;
  payloadDigest?: unknown;
  safeMetadata?: unknown;
  createdAt: unknown;
}>;

export type MembershipCreateInput = MembershipAuditFields & Readonly<{
  userId: unknown;
  roleKey: unknown;
}>;

export type MembershipRoleChangeInput = MembershipAuditFields & Readonly<{
  userId: unknown;
  roleKey: unknown;
  expectedVersion: unknown;
  eventId?: unknown;
  /** D2 enables the in-transaction Project Admin safety check. */
  enforceAdminSafety?: unknown;
  /** Canonical actor ID returned by ProjectAuthorization; never client role input. */
  authorizedActorId?: unknown;
}>;

export type MembershipLeaveInput = MembershipAuditFields & Readonly<{
  userId: unknown;
  expectedVersion: unknown;
  eventId?: unknown;
}>;

type PreparedAudit = Readonly<{
  context: AuditEventContext;
  userId: string;
  eventId?: EventId;
}>;

type PreparedRoleChange = PreparedAudit & Readonly<{
  roleKey: MembershipRole;
  expectedVersion: number;
  enforceAdminSafety: boolean;
  authorizedActorId?: string;
}>;

type PreparedLeave = PreparedAudit & Readonly<{
  expectedVersion: number;
}>;

const CREATE_INPUT_FIELDS = new Set([
  "projectContext",
  "actorKind",
  "actorId",
  "restoreGeneration",
  "payloadDigest",
  "safeMetadata",
  "createdAt",
  "userId",
  "roleKey",
]);

const ROLE_CHANGE_INPUT_FIELDS = new Set([
  ...CREATE_INPUT_FIELDS,
  "expectedVersion",
  "eventId",
  "enforceAdminSafety",
  "authorizedActorId",
]);

const LEAVE_INPUT_FIELDS = new Set([
  "projectContext",
  "actorKind",
  "actorId",
  "restoreGeneration",
  "payloadDigest",
  "safeMetadata",
  "createdAt",
  "userId",
  "expectedVersion",
  "eventId",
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
  throw new MembershipRepositoryError(MEMBERSHIP_INPUT_INVALID_CODE, field);
}

function failInvariant(): never {
  throw new MembershipRepositoryError(MEMBERSHIP_INVARIANT_VIOLATION_CODE);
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

function parseRole(value: unknown): MembershipRole {
  if (
    typeof value === "string" &&
    MEMBERSHIP_ROLES.some((role) => role === value)
  ) {
    return value as MembershipRole;
  }

  return failInput("roleKey");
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

function parseOptionalBoolean(
  input: Record<string, unknown>,
  field: string,
): boolean {
  if (!hasOwn(input, field)) return false;
  if (typeof input[field] !== "boolean") return failInput(field);
  return input[field];
}

function parseOptionalEventId(
  input: Record<string, unknown>,
): EventId | undefined {
  if (!hasOwn(input, "eventId") || input.eventId === undefined) {
    return undefined;
  }
  try {
    return parseEventId(input.eventId);
  } catch {
    return failInput("eventId");
  }
}

function auditFieldsFromInput(input: Record<string, unknown>): AuditEventContext {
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

  return validateAuditEventContext(value);
}

function prepareCreateInput(input: unknown): PreparedAudit & Readonly<{
  roleKey: MembershipRole;
}> {
  const value = readInput(input, CREATE_INPUT_FIELDS);
  return Object.freeze({
    context: auditFieldsFromInput(value),
    userId: parseUserId(requireInputField(value, "userId")),
    roleKey: parseRole(requireInputField(value, "roleKey")),
  });
}

function prepareRoleChangeInput(input: unknown): PreparedRoleChange {
  const value = readInput(input, ROLE_CHANGE_INPUT_FIELDS);
  return Object.freeze({
    context: auditFieldsFromInput(value),
    userId: parseUserId(requireInputField(value, "userId")),
    roleKey: parseRole(requireInputField(value, "roleKey")),
    ...(parseOptionalEventId(value) === undefined
      ? {}
      : { eventId: parseOptionalEventId(value) }),
    expectedVersion: parseExpectedVersion(
      requireInputField(value, "expectedVersion"),
    ),
    enforceAdminSafety: parseOptionalBoolean(value, "enforceAdminSafety"),
    ...(hasOwn(value, "authorizedActorId")
      ? {
          authorizedActorId: parseUserId(
            requireInputField(value, "authorizedActorId"),
          ),
        }
      : {}),
  });
}

function prepareLeaveInput(input: unknown): PreparedLeave {
  const value = readInput(input, LEAVE_INPUT_FIELDS);
  return Object.freeze({
    context: auditFieldsFromInput(value),
    userId: parseUserId(requireInputField(value, "userId")),
    ...(parseOptionalEventId(value) === undefined
      ? {}
      : { eventId: parseOptionalEventId(value) }),
    expectedVersion: parseExpectedVersion(
      requireInputField(value, "expectedVersion"),
    ),
  });
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function buildAuditInput(
  context: AuditEventContext,
  subjectId: string,
  action: MembershipAuditAction,
  generation: RestoreGeneration,
  roleKey?: MembershipRole,
): MembershipAuditAppendInput {
  const safeMetadata: SafeLogAttributes = Object.freeze({
    ...(context.safeMetadata ?? {}),
    membershipAction: action,
    ...(roleKey === undefined ? {} : { roleKey }),
  });

  return Object.freeze({
    eventKind: MEMBERSHIP_AUDIT_EVENT_KIND,
    subjectKind: MEMBERSHIP_AUDIT_SUBJECT_KIND,
    subjectId,
    action,
    outcome: MEMBERSHIP_AUDIT_OUTCOME,
    actorKind: context.actorKind,
    actorId: context.actorId,
    projectContext: context.projectContext,
    restoreGeneration: generation,
    ...(context.payloadDigest === undefined
      ? {}
      : { payloadDigest: context.payloadDigest }),
    safeMetadata,
    createdAt: cloneDate(context.createdAt),
  });
}

function changedByUserId(context: AuditEventContext): string | undefined {
  return context.actorKind === "USER" ? context.actorId : undefined;
}

function toMembershipRecord(row: PrismaMembership): MembershipRecord {
  if (
    !MEMBERSHIP_ROLES.some((role) => role === row.roleKey) ||
    !MEMBERSHIP_STATUSES.some((status) => status === row.status) ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0
  ) {
    return failInvariant();
  }

  return Object.freeze({
    projectId: row.projectId,
    userId: row.userId,
    roleKey: row.roleKey as MembershipRole,
    status: row.status as MembershipStatus,
    joinedAt: cloneDate(row.joinedAt),
    leftAt: row.leftAt === null ? null : cloneDate(row.leftAt),
    changedByUserId: row.changedByUserId,
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  });
}

function membershipWhereFromMutation(
  mutation: VersionGuardMutation,
  projectId: string,
  userId: string,
): Prisma.MembershipWhereInput {
  if (
    mutation.where.projectId !== projectId ||
    mutation.where.userId !== userId ||
    mutation.where.status !== "ACTIVE" ||
    typeof mutation.where.version !== "number"
  ) {
    return failInvariant();
  }

  return {
    projectId,
    userId,
    status: "ACTIVE",
    version: mutation.where.version,
  };
}

function membershipDataFromMutation(
  mutation: VersionGuardMutation,
  roleKey: MembershipRole | undefined,
  leftAt: Date | undefined,
  changedBy: string | undefined,
  status: "LEFT" | undefined,
): Prisma.MembershipUncheckedUpdateManyInput {
  const mutationRole = mutation.data.roleKey;
  const mutationVersion = mutation.data.version;
  const mutationUpdatedAt = mutation.data.updatedAt;
  const mutationStatus = mutation.data.status;

  if (
    (roleKey !== undefined && mutationRole !== roleKey) ||
    (roleKey === undefined && mutationRole !== undefined) ||
    (status === undefined && mutationStatus !== undefined) ||
    (status !== undefined && mutationStatus !== status) ||
    !isIncrementVersion(mutationVersion) ||
    !(mutationUpdatedAt instanceof Date) ||
    Number.isNaN(mutationUpdatedAt.getTime()) ||
    (leftAt !== undefined && mutation.data.leftAt !== leftAt)
  ) {
    return failInvariant();
  }

  const data: Prisma.MembershipUncheckedUpdateManyInput = {
    version: { increment: 1 },
    updatedAt: mutationUpdatedAt,
  };
  if (roleKey !== undefined) {
    data.roleKey = roleKey;
  }
  if (leftAt !== undefined) {
    data.leftAt = leftAt;
  }
  if (status !== undefined) {
    data.status = status;
  }
  if (changedBy !== undefined) {
    data.changedByUserId = changedBy;
  }
  return data;
}

function isIncrementVersion(value: unknown): value is { readonly increment: 1 } {
  return (
    isPlainRecord(value) &&
    value.increment === 1 &&
    Object.keys(value).length === 1
  );
}

async function assertAuthorizedProjectAdmin(
  transaction: Prisma.TransactionClient,
  projectId: string,
  actorId: string,
): Promise<void> {
  const actor = await transaction.membership.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: actorId,
      },
    },
  });

  if (
    actor === null ||
    actor.projectId !== projectId ||
    actor.userId !== actorId ||
    actor.roleKey !== MEMBERSHIP_ADMIN_ROLE ||
    actor.status !== "ACTIVE" ||
    actor.leftAt !== null
  ) {
    throw new MembershipRepositoryError(
      MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE,
    );
  }
}

async function assertActiveProjectAdminRemains(
  transaction: Prisma.TransactionClient,
  projectId: string,
  minimumActiveAdminCount = 1,
): Promise<void> {
  /**
   * D2 uses this delegate on the real Prisma transaction. The optional
   * structural check keeps the existing repository-only test adapter usable
   * when the D2 safety mode is not requested; D2 itself always requests the
   * mode and therefore fails closed when the delegate is unavailable.
   */
  const membershipDelegate = transaction.membership as unknown as {
    count?: (args: {
      where: Prisma.MembershipWhereInput;
    }) => Promise<number>;
  };
  if (typeof membershipDelegate.count !== "function") {
    throw new MembershipRepositoryError(
      MEMBERSHIP_INVARIANT_VIOLATION_CODE,
    );
  }

  const activeAdminCount = await membershipDelegate.count({
    where: {
      projectId,
      roleKey: MEMBERSHIP_ADMIN_ROLE,
      status: "ACTIVE",
      leftAt: null,
    },
  });
  if (
    typeof activeAdminCount !== "number" ||
    !Number.isSafeInteger(activeAdminCount) ||
    activeAdminCount < 0
  ) {
    throw new MembershipRepositoryError(
      MEMBERSHIP_INVARIANT_VIOLATION_CODE,
    );
  }
  if (activeAdminCount < minimumActiveAdminCount) {
    throw new MembershipRepositoryError(
      MEMBERSHIP_ADMIN_SAFETY_REJECTION_CODE,
    );
  }
}

async function assertRoleChangeSafetyBeforeUpdate(
  transaction: Prisma.TransactionClient,
  projectId: string,
  userId: string,
  nextRole: MembershipRole,
): Promise<MembershipRole | null> {
  const current = await transaction.membership.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });
  if (current === null) return null;
  if (
    current.projectId !== projectId ||
    current.userId !== userId ||
    !MEMBERSHIP_ROLES.some((role) => role === current.roleKey) ||
    !MEMBERSHIP_STATUSES.some((status) => status === current.status)
  ) {
    throw new MembershipRepositoryError(
      MEMBERSHIP_INVARIANT_VIOLATION_CODE,
    );
  }

  if (
    current.status === "ACTIVE" &&
    current.leftAt === null &&
    current.roleKey === MEMBERSHIP_ADMIN_ROLE &&
    nextRole !== MEMBERSHIP_ADMIN_ROLE
  ) {
    // The count includes the target row, so two admins are required before
    // demoting one of them. The post-update check still requires only one.
    await assertActiveProjectAdminRemains(transaction, projectId, 2);
  }
  return current.roleKey as MembershipRole;
}

function assertProjectAccessCallbackResult(
  value: ProjectAccessMutationDecision | void,
): void {
  if (value === undefined) return;
  if (value === null || typeof value !== "object") return failInvariant();
  if (
    value.outcome !== "CONTINUE" &&
    value.outcome !== "STOP_WAITING" &&
    value.outcome !== "REAUTH_REQUIRED" &&
    value.outcome !== "CANCEL" &&
    value.outcome !== "REJECT_NO_SIDE_EFFECT"
  ) {
    return failInvariant();
  }
  if (value.outcome === "REJECT_NO_SIDE_EFFECT") {
    throw new MembershipRepositoryError(
      MEMBERSHIP_PROJECT_ACCESS_REJECTION_CODE,
    );
  }
}

export class MembershipRepository {
  constructor(
    private readonly client: PrismaClient,
    private readonly auditAppendPort: MembershipAuditAppendPort,
    private readonly projectAccessMutationPort?: ProjectAccessMutationPort,
  ) {
    if (
      auditAppendPort === null ||
      typeof auditAppendPort !== "object" ||
      typeof auditAppendPort.append !== "function"
    ) {
      throw new TypeError("Membership audit append port is required.");
    }
    if (
      projectAccessMutationPort !== undefined &&
      (projectAccessMutationPort === null ||
        typeof projectAccessMutationPort !== "object" ||
        (typeof projectAccessMutationPort.onMembershipLeave !== "function" &&
          typeof projectAccessMutationPort.onRoleChange !== "function" &&
          typeof projectAccessMutationPort.onPermissionChange !== "function"))
    ) {
      throw new TypeError("Project access mutation port is invalid.");
    }
  }

  async create(input: MembershipCreateInput): Promise<MembershipRecord> {
    const prepared = prepareCreateInput(input);
    return this.client.$transaction(async (transaction) => {
      const fence = await assertCurrentGeneration(
        transaction,
        prepared.context.restoreGeneration,
      );
      const created = await transaction.membership.create({
        data: {
          projectId: prepared.context.projectContext.projectId,
          userId: prepared.userId,
          roleKey: prepared.roleKey,
          status: "ACTIVE",
          joinedAt: cloneDate(prepared.context.createdAt),
          leftAt: null,
          ...(changedByUserId(prepared.context) === undefined
            ? {}
            : { changedByUserId: changedByUserId(prepared.context) }),
          createdAt: cloneDate(prepared.context.createdAt),
          updatedAt: cloneDate(prepared.context.createdAt),
        },
      });

      const auditInput = buildAuditInput(
        prepared.context,
        prepared.userId,
        "CREATE",
        fence.generation,
        prepared.roleKey,
      );
      await this.auditAppendPort.append(transaction, auditInput);
      return toMembershipRecord(created);
    });
  }

  async changeRole(input: MembershipRoleChangeInput): Promise<MembershipRecord> {
    const prepared = prepareRoleChangeInput(input);
    const run = async (transaction: Prisma.TransactionClient) => {
      const fence = await assertCurrentGeneration(
        transaction,
        prepared.context.restoreGeneration,
      );
      let previousRole: MembershipRole | null = null;
      if (prepared.enforceAdminSafety) {
        if (
          prepared.context.actorKind !== "USER" ||
          prepared.authorizedActorId === undefined
        ) {
          throw new MembershipRepositoryError(
            MEMBERSHIP_ADMIN_AUTHORIZATION_REQUIRED_CODE,
          );
        }
        await assertAuthorizedProjectAdmin(
          transaction,
          prepared.context.projectContext.projectId,
          prepared.authorizedActorId,
        );
        previousRole = await assertRoleChangeSafetyBeforeUpdate(
          transaction,
          prepared.context.projectContext.projectId,
          prepared.userId,
          prepared.roleKey,
        );
      } else if (this.projectAccessMutationPort?.onRoleChange !== undefined) {
        previousRole = await assertRoleChangeSafetyBeforeUpdate(
          transaction,
          prepared.context.projectContext.projectId,
          prepared.userId,
          prepared.roleKey,
        );
      }
      const guardResult = await updateWithExpectedVersion(
        async (mutation) => {
          const updated = await transaction.membership.updateMany({
            where: membershipWhereFromMutation(
              mutation,
              prepared.context.projectContext.projectId,
              prepared.userId,
            ),
            data: membershipDataFromMutation(
              mutation,
              prepared.roleKey,
              undefined,
              changedByUserId(prepared.context),
              undefined,
            ),
          });
          return updated.count;
        },
        {
          where: {
            projectId: prepared.context.projectContext.projectId,
            userId: prepared.userId,
            status: "ACTIVE",
          },
          expectedVersion: prepared.expectedVersion,
          data: {
            roleKey: prepared.roleKey,
            ...(changedByUserId(prepared.context) === undefined
              ? {}
              : { changedByUserId: changedByUserId(prepared.context) }),
          },
          updatedAt: prepared.context.createdAt,
        },
      );
      if (guardResult.status === "rejected") {
        throw new MembershipRepositoryError(MEMBERSHIP_VERSION_CONFLICT_CODE);
      }

      if (prepared.enforceAdminSafety) {
        await assertActiveProjectAdminRemains(
          transaction,
          prepared.context.projectContext.projectId,
        );
      }

      const updated = await transaction.membership.findUnique({
        where: {
          projectId_userId: {
            projectId: prepared.context.projectContext.projectId,
            userId: prepared.userId,
          },
        },
      });
      if (updated === null) {
        return failInvariant();
      }

      if (this.projectAccessMutationPort?.onRoleChange !== undefined) {
        if (previousRole === null) return failInvariant();
        const callbackResult =
          await this.projectAccessMutationPort.onRoleChange(transaction, {
            projectContext: prepared.context.projectContext,
            actorKind: prepared.context.actorKind,
            actorId: prepared.context.actorId,
            restoreGeneration: fence.generation,
            createdAt: prepared.context.createdAt,
            userId: prepared.userId,
            previousRole,
            nextRole: prepared.roleKey,
            expectedVersion: prepared.expectedVersion,
            ...(prepared.eventId === undefined
              ? {}
              : { eventId: prepared.eventId }),
            ...(prepared.context.payloadDigest === undefined
              ? {}
              : { payloadDigest: prepared.context.payloadDigest }),
            ...(prepared.context.safeMetadata === undefined
              ? {}
              : { safeMetadata: prepared.context.safeMetadata }),
          });
        assertProjectAccessCallbackResult(callbackResult);
      }

      const auditInput = buildAuditInput(
        prepared.context,
        prepared.userId,
        "ROLE_CHANGE",
        fence.generation,
        prepared.roleKey,
      );
      await this.auditAppendPort.append(transaction, auditInput);
      return toMembershipRecord(updated);
    };

    return prepared.enforceAdminSafety
      ? this.client.$transaction(run, SERIALIZABLE_TRANSACTION_OPTIONS)
      : this.client.$transaction(run);
  }

  async leave(input: MembershipLeaveInput): Promise<MembershipRecord> {
    const prepared = prepareLeaveInput(input);
    return this.client.$transaction(async (transaction) => {
      const fence = await assertCurrentGeneration(
        transaction,
        prepared.context.restoreGeneration,
      );
      let previousRole: MembershipRole | undefined;
      let activeAdminCountBefore: number | undefined;
      if (this.projectAccessMutationPort?.onMembershipLeave !== undefined) {
        const current = await transaction.membership.findUnique({
          where: {
            projectId_userId: {
              projectId: prepared.context.projectContext.projectId,
              userId: prepared.userId,
            },
          },
        });
        if (current !== null) {
          if (
            current.projectId !== prepared.context.projectContext.projectId ||
            current.userId !== prepared.userId ||
            !MEMBERSHIP_ROLES.some((role) => role === current.roleKey) ||
            !MEMBERSHIP_STATUSES.some((status) => status === current.status)
          ) {
            return failInvariant();
          }
          previousRole = current.roleKey as MembershipRole;
          if (
            previousRole === MEMBERSHIP_ADMIN_ROLE &&
            prepared.context.actorKind === "USER" &&
            prepared.context.actorId === prepared.userId
          ) {
            const membershipDelegate = transaction.membership as unknown as {
              count?: (args: {
                where: Prisma.MembershipWhereInput;
              }) => Promise<number>;
            };
            if (typeof membershipDelegate.count === "function") {
              const count = await membershipDelegate.count({
                where: {
                  projectId: prepared.context.projectContext.projectId,
                  roleKey: MEMBERSHIP_ADMIN_ROLE,
                  status: "ACTIVE",
                  leftAt: null,
                },
              });
              if (
                !Number.isSafeInteger(count) ||
                count < 0
              ) {
                return failInvariant();
              }
              activeAdminCountBefore = count;
            }
          }
        }
      }
      const leftAt = cloneDate(prepared.context.createdAt);
      const guardResult = await updateWithExpectedVersion(
        async (mutation) => {
          const updated = await transaction.membership.updateMany({
            where: membershipWhereFromMutation(
              mutation,
              prepared.context.projectContext.projectId,
              prepared.userId,
            ),
            data: membershipDataFromMutation(
              mutation,
              undefined,
              leftAt,
              changedByUserId(prepared.context),
              "LEFT",
            ),
          });
          return updated.count;
        },
        {
          where: {
            projectId: prepared.context.projectContext.projectId,
            userId: prepared.userId,
            status: "ACTIVE",
          },
          expectedVersion: prepared.expectedVersion,
          data: { leftAt, status: "LEFT" },
          updatedAt: prepared.context.createdAt,
        },
      );
      if (guardResult.status === "rejected") {
        throw new MembershipRepositoryError(MEMBERSHIP_VERSION_CONFLICT_CODE);
      }

      const updated = await transaction.membership.findUnique({
        where: {
          projectId_userId: {
            projectId: prepared.context.projectContext.projectId,
            userId: prepared.userId,
          },
        },
      });
      if (updated === null) {
        return failInvariant();
      }

      if (this.projectAccessMutationPort?.onMembershipLeave !== undefined) {
        const callbackResult =
          await this.projectAccessMutationPort.onMembershipLeave(transaction, {
            projectContext: prepared.context.projectContext,
            actorKind: prepared.context.actorKind,
            actorId: prepared.context.actorId,
            restoreGeneration: fence.generation,
            createdAt: prepared.context.createdAt,
            userId: prepared.userId,
            ...(previousRole === undefined ? {} : { previousRole }),
            ...(activeAdminCountBefore === undefined
              ? {}
              : { activeAdminCountBefore }),
            expectedVersion: prepared.expectedVersion,
            ...(prepared.eventId === undefined
              ? {}
              : { eventId: prepared.eventId }),
            ...(prepared.context.payloadDigest === undefined
              ? {}
              : { payloadDigest: prepared.context.payloadDigest }),
            ...(prepared.context.safeMetadata === undefined
              ? {}
              : { safeMetadata: prepared.context.safeMetadata }),
          });
        assertProjectAccessCallbackResult(callbackResult);
      }

      const auditInput = buildAuditInput(
        prepared.context,
        prepared.userId,
        "LEAVE",
        fence.generation,
      );
      await this.auditAppendPort.append(transaction, auditInput);
      return toMembershipRecord(updated);
    });
  }
}

export function createMembershipRepository(
  client: PrismaClient,
  auditAppendPort: MembershipAuditAppendPort,
  projectAccessMutationPort?: ProjectAccessMutationPort,
): MembershipRepository {
  return new MembershipRepository(
    client,
    auditAppendPort,
    projectAccessMutationPort,
  );
}

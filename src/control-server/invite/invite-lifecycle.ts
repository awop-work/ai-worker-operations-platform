import { createHash, randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
  ProjectAuthorization,
  type ProjectAuthorizationAllowed,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import {
  parseProjectRole,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import type {
  InviteAuditAppendInput,
  InviteAuditAppendPort,
  InviteAuditEventKind,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  INVITE_STATUSES,
  isInviteAcceptableAt,
  isInviteStatus,
  normalizeInviteRecipientEmail,
  parseInviteExpectedVersion,
  parseInviteId,
  parseInviteTokenHash,
  type InviteRecord,
  type InviteStatus,
} from "@/src/control-server/invite/invite-contract.js";
import {
  createInviteRepository,
  createTransactionBoundInviteRepository,
  InviteRepositoryError,
  type InviteRepositoryOptions,
  type InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";
import {
  createProjectContext,
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  type PayloadDigest,
} from "@/src/shared/contracts.js";

export const INVITE_LIFECYCLE_ACCEPTED_OUTCOME = "ACCEPTED" as const;
export const INVITE_LIFECYCLE_DENIED_OUTCOME = "DENIED" as const;

export const INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE =
  "INVITE_LIFECYCLE_CONFIGURATION_INVALID" as const;
export const INVITE_LIFECYCLE_INPUT_INVALID_CODE =
  "INVITE_LIFECYCLE_INPUT_INVALID" as const;
export const INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE =
  "INVITE_LIFECYCLE_INVARIANT_VIOLATION" as const;
export const INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE =
  "INVITE_LIFECYCLE_PERSISTENCE_FAILED" as const;
export const INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE =
  "INVITE_LIFECYCLE_AUDIT_APPEND_FAILED" as const;
export const INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE =
  "INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED" as const;
export const INVITE_LIFECYCLE_MAIL_FAILED_CODE =
  "INVITE_LIFECYCLE_MAIL_FAILED" as const;
export const INVITE_LIFECYCLE_CONFLICT_CODE =
  "INVITE_LIFECYCLE_CONFLICT" as const;

export type InviteLifecycleErrorCode =
  | typeof INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE
  | typeof INVITE_LIFECYCLE_INPUT_INVALID_CODE
  | typeof INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE
  | typeof INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE
  | typeof INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE
  | typeof INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE
  | typeof INVITE_LIFECYCLE_MAIL_FAILED_CODE
  | typeof INVITE_LIFECYCLE_CONFLICT_CODE;

export type InviteLifecycleField =
  | "session"
  | "projectId"
  | "projectContext"
  | "recipientEmail"
  | "roleKey"
  | "inviteId"
  | "expectedVersion"
  | "tokenHash"
  | "actorId"
  | "restoreGeneration"
  | "confirmationCode";

const ERROR_MESSAGES: Readonly<Record<InviteLifecycleErrorCode, string>> = {
  [INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE]:
    "Invite lifecycle configuration is invalid.",
  [INVITE_LIFECYCLE_INPUT_INVALID_CODE]:
    "Invalid Invite lifecycle input.",
  [INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE]:
    "Invite lifecycle invariant violated.",
  [INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE]:
    "Invite lifecycle persistence failed.",
  [INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE]:
    "Invite audit append failed.",
  [INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE]:
    "Invite token issuance failed.",
  [INVITE_LIFECYCLE_MAIL_FAILED_CODE]:
    "Invite mail delivery failed.",
  [INVITE_LIFECYCLE_CONFLICT_CODE]:
    "Invite lifecycle operation conflicted.",
};

/** Lifecycle failures never include an Invite token, Project data, or store detail. */
export class InviteLifecycleError extends Error {
  constructor(
    readonly code: InviteLifecycleErrorCode,
    readonly field?: InviteLifecycleField,
  ) {
    super(
      code === INVITE_LIFECYCLE_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Invite lifecycle input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.name = "InviteLifecycleError";
  }
}

export type InviteLifecycleAccepted<T> = Readonly<{
  outcome: typeof INVITE_LIFECYCLE_ACCEPTED_OUTCOME;
  value: T;
}>;

export type InviteLifecycleDenied = Readonly<{
  outcome: typeof INVITE_LIFECYCLE_DENIED_OUTCOME;
}>;

export type InviteLifecycleDecision<T> =
  | InviteLifecycleAccepted<T>
  | InviteLifecycleDenied;

export type InviteView = Readonly<{
  inviteId: string;
  recipientEmail: string;
  roleKey: ProjectRole;
  status: InviteStatus;
  expiresAt: Date;
}>;

/** A token is retained only in memory until it is handed to the Mail port. */
export type InviteTokenMaterial = Readonly<{
  token: unknown;
  tokenHash: unknown;
}>;

export interface InviteTokenIssuer {
  issue(): InviteTokenMaterial | PromiseLike<InviteTokenMaterial>;
}

export type InviteMailPayload = Readonly<{
  recipientEmail: string;
  inviteUrl: string;
  token: string;
}>;

export type InviteConfirmationCodeMailPayload = Readonly<{
  recipientEmail: string;
  confirmationCode: string;
}>;

/**
 * The provider boundary must honor this key as its idempotency identity. The
 * key is deliberately separate from the mail payload so the provider gets no
 * Project data or additional delivery metadata in the approved fields.
 */
export type InviteMailDeliveryOptions = Readonly<{
  idempotencyKey: string;
}>;

/**
 * Mail is deliberately a narrow boundary: no Project ID, name, or payload.
 * The provider must implement idempotency for the stable key supplied in the
 * second argument. Confirmation-code delivery remains optional for
 * invitation-only providers.
 */
export interface InviteMailAdapter {
  send(
    input: InviteMailPayload,
    options: InviteMailDeliveryOptions,
  ): PromiseLike<void> | void;
  sendConfirmationCode?(
    input: InviteConfirmationCodeMailPayload,
    options: InviteMailDeliveryOptions,
  ): PromiseLike<void> | void;
}

export type InviteMailPort = InviteMailAdapter;

export const INVITE_MAIL_DELIVERY_INVITATION = "INVITATION" as const;
export const INVITE_MAIL_DELIVERY_CONFIRMATION_CODE =
  "CONFIRMATION_CODE" as const;
export const INVITE_MAIL_DELIVERY_SENT = "SENT" as const;
export const INVITE_MAIL_DELIVERY_FAILED = "FAILED" as const;

export type InviteMailDeliveryKind =
  | typeof INVITE_MAIL_DELIVERY_INVITATION
  | typeof INVITE_MAIL_DELIVERY_CONFIRMATION_CODE;

export type InviteMailDeliveryStatus =
  | typeof INVITE_MAIL_DELIVERY_SENT
  | typeof INVITE_MAIL_DELIVERY_FAILED;

/**
 * Safe delivery metadata. Token, confirmation code, URL, and Project data are
 * intentionally absent so a recorder can be backed by operational logging.
 */
export type InviteMailDeliveryAttempt = Readonly<{
  inviteId: string;
  kind: InviteMailDeliveryKind;
  status: InviteMailDeliveryStatus;
}>;

export interface InviteMailDeliveryRecorder {
  record(input: InviteMailDeliveryAttempt): PromiseLike<void> | void;
}

export type InviteUrlInput = Readonly<{
  inviteId: string;
  token: string;
}>;

export type InviteUrlBuilder = (input: InviteUrlInput) => string;

export type InviteLifecycleIssueInput = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: unknown;
  recipientEmail: unknown;
  roleKey: unknown;
}>;

export type InviteLifecycleReissueInput = InviteLifecycleIssueInput;

export type InviteLifecycleRevokeInput = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: unknown;
  inviteId: unknown;
  expectedVersion: unknown;
}>;

export type InviteLifecycleTokenActionInput = Readonly<{
  inviteId: unknown;
  tokenHash: unknown;
  expectedVersion: unknown;
  actorId?: unknown;
  restoreGeneration?: unknown;
}>;

export type InviteLifecycleExpireInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  expectedVersion: unknown;
  restoreGeneration?: unknown;
}>;

export type InviteLifecycleTokenReadInput = Readonly<{
  tokenHash: unknown;
}>;

export type InviteLifecycleConfirmationCodeMailInput = Readonly<{
  /** A server-issued ProjectContext used to read the Invite record. */
  projectContext: unknown;
  inviteId: unknown;
  /** An optional caller claim checked against the server-owned Invite only. */
  recipientEmail?: unknown;
  confirmationCode: unknown;
}>;

export type InviteTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

export type InviteTransactionRunner = <T>(
  operation: InviteTransactionOperation<T>,
  options?: Readonly<{
    isolationLevel?: Prisma.TransactionIsolationLevel;
  }>,
) => Promise<T>;

export type InviteTransactionRepositoryFactory = (
  transaction: Prisma.TransactionClient,
  options: InviteRepositoryOptions,
) => InviteRepositoryPort;

export type InviteLifecycleOptions = Readonly<{
  auditAppendPort: InviteAuditAppendPort;
  mailAdapter: InviteMailAdapter;
  tokenIssuer: InviteTokenIssuer;
  authorization?: Pick<ProjectAuthorization, "authorize">;
  inviteRepository?: InviteRepositoryPort;
  transactionRepositoryFactory?: InviteTransactionRepositoryFactory;
  transactionRunner?: InviteTransactionRunner;
  now?: () => Date;
  inviteUrlBuilder?: InviteUrlBuilder;
  mailDeliveryRecorder: InviteMailDeliveryRecorder;
  systemActorId?: unknown;
  systemRestoreGeneration?: unknown;
}>;

type PreparedAdminIssue = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: string;
  recipientEmail: string;
  roleKey: ProjectRole;
}>;

type PreparedAdminRevoke = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: string;
  inviteId: string;
  expectedVersion: number;
}>;

type PreparedTokenAction = Readonly<{
  inviteId: string;
  tokenHash: string;
  expectedVersion: number;
  actorId: string;
  actorKind: "USER" | "SYSTEM";
  restoreGeneration: number;
}>;

type PreparedExpire = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  expectedVersion: number;
  restoreGeneration: number;
}>;

type PreparedConfirmationCodeMail = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  recipientEmail?: string;
  confirmationCode: string;
}>;

type PreparedConfirmationCodeDelivery = Readonly<{
  inviteId: string;
  recipientEmail: string;
  confirmationCode: string;
}>;

type PreparedAuthorization = Readonly<{
  projectContext: ProjectContext;
  userId: string;
  restoreGeneration: number;
}>;

type TransactionContext = Readonly<{
  now: Date;
  repository: InviteRepositoryPort;
}>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const ADMIN_ISSUE_FIELDS = [
  "session",
  "projectId",
  "recipientEmail",
  "roleKey",
] as const;
const ADMIN_REVOKE_FIELDS = [
  "session",
  "projectId",
  "inviteId",
  "expectedVersion",
] as const;
const TOKEN_ACTION_FIELDS = [
  "inviteId",
  "tokenHash",
  "expectedVersion",
  "actorId",
  "restoreGeneration",
] as const;
const EXPIRE_FIELDS = [
  "projectContext",
  "inviteId",
  "expectedVersion",
  "restoreGeneration",
] as const;
const TOKEN_READ_FIELDS = ["tokenHash"] as const;
const CONFIRMATION_CODE_MAIL_FIELDS = [
  "projectContext",
  "inviteId",
  "recipientEmail",
  "confirmationCode",
] as const;
const SESSION_FIELDS = [
  "applicationSessionId",
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;

const CONFIRMATION_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CONFIRMATION_CODE_RAW_PATTERN = new RegExp(
  `^[${CONFIRMATION_CODE_ALPHABET}]{12}$`,
  "u",
);
const CONFIRMATION_CODE_DISPLAY_PATTERN = new RegExp(
  `^[${CONFIRMATION_CODE_ALPHABET}]{4}(?:-[${CONFIRMATION_CODE_ALPHABET}]{4}){2}$`,
  "u",
);

const DENIED_RESULT: InviteLifecycleDenied = Object.freeze({
  outcome: INVITE_LIFECYCLE_DENIED_OUTCOME,
});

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

function failInput(field?: InviteLifecycleField): never {
  throw new InviteLifecycleError(
    INVITE_LIFECYCLE_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new InviteLifecycleError(
    INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE,
  );
}

function readInput(
  value: unknown,
  allowedFields: readonly string[],
  requiredFields: readonly string[],
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  for (const field of fields) {
    if (
      typeof field !== "string" ||
      !allowedFields.some((allowed) => allowed === field)
    ) {
      return failInput();
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput();
    }
    if (
      descriptor === undefined ||
      !("value" in descriptor) ||
      descriptor.value === undefined
    ) {
      return failInput(field as InviteLifecycleField);
    }
  }

  for (const field of requiredFields) {
    if (!hasOwn(value, field)) return failInput(field as InviteLifecycleField);
  }

  return value;
}

function requiredInput(
  input: Record<string, unknown>,
  field: InviteLifecycleField,
): unknown {
  if (!hasOwn(input, field) || input[field] === undefined) {
    return failInput(field);
  }
  return input[field];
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
  field: "actorId" | "inviteId" | "projectId",
): string {
  if (!isSafeOpaqueIdentifier(value)) return failInput(field);
  return value;
}

function parseTimestamp(value: unknown, field: InviteLifecycleField): Date {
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

function parseSession(value: unknown): ProjectAuthorizationSession {
  const input = readInput(value, SESSION_FIELDS, SESSION_FIELDS);
  const rawApplicationSessionId = input.applicationSessionId;
  const rawUserId = input.userId;
  if (!isSafeOpaqueIdentifier(rawApplicationSessionId)) return failInput("session");
  if (!isSafeOpaqueIdentifier(rawUserId)) return failInput("session");

  const restoreGeneration = input.restoreGeneration;
  if (typeof restoreGeneration !== "bigint" || restoreGeneration < 0n) {
    return failInput("session");
  }

  const idleExpiresAt = parseTimestamp(input.idleExpiresAt, "session");
  const absoluteExpiresAt = parseTimestamp(input.absoluteExpiresAt, "session");
  if (idleExpiresAt.getTime() > absoluteExpiresAt.getTime()) {
    return failInput("session");
  }

  return Object.freeze({
    applicationSessionId: rawApplicationSessionId,
    userId: rawUserId,
    restoreGeneration,
    idleExpiresAt,
    absoluteExpiresAt,
  });
}

function sessionRestoreGeneration(
  session: ProjectAuthorizationSession,
): number {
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

function parseGeneration(value: unknown): number {
  try {
    return parseRestoreGeneration(value);
  } catch {
    return failInput("restoreGeneration");
  }
}

function parseRole(value: unknown): ProjectRole {
  try {
    return parseProjectRole(value);
  } catch {
    return failInput("roleKey");
  }
}

function parseProject(value: unknown): string {
  try {
    return parseProjectId(value);
  } catch {
    return failInput("projectId");
  }
}

function parseInviteIdentifier(value: unknown): string {
  try {
    return parseInviteId(value);
  } catch {
    return failInput("inviteId");
  }
}

function parseVersion(value: unknown): number {
  try {
    return parseInviteExpectedVersion(value);
  } catch {
    return failInput("expectedVersion");
  }
}

function parseHash(value: unknown): string {
  try {
    return parseInviteTokenHash(value);
  } catch {
    return failInput("tokenHash");
  }
}

function normalizeConfirmationCodeForMail(value: unknown): string {
  if (typeof value !== "string") return failInput("confirmationCode");

  const upper = value.toUpperCase();
  if (
    !CONFIRMATION_CODE_RAW_PATTERN.test(upper) &&
    !CONFIRMATION_CODE_DISPLAY_PATTERN.test(upper)
  ) {
    return failInput("confirmationCode");
  }
  return upper.replaceAll("-", "");
}

function parseOptionalActor(
  input: Record<string, unknown>,
  systemActorId: string,
  systemRestoreGeneration: number,
): Pick<PreparedTokenAction, "actorId" | "actorKind" | "restoreGeneration"> {
  if (!hasOwn(input, "actorId")) {
    const restoreGeneration = hasOwn(input, "restoreGeneration")
      ? parseGeneration(requiredInput(input, "restoreGeneration"))
      : systemRestoreGeneration;
    return {
      actorId: systemActorId,
      actorKind: "SYSTEM",
      restoreGeneration,
    };
  }

  const actorId = parseIdentifier(requiredInput(input, "actorId"), "actorId");
  const restoreGeneration = hasOwn(input, "restoreGeneration")
    ? parseGeneration(requiredInput(input, "restoreGeneration"))
    : systemRestoreGeneration;
  return { actorId, actorKind: "USER", restoreGeneration };
}

function parseTokenMaterial(value: unknown): Readonly<{
  token: string;
  tokenHash: string;
}> {
  const input = readInput(value, ["token", "tokenHash"], ["token", "tokenHash"]);
  const token = input.token;
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    token !== token.trim() ||
    /\s/u.test(token) ||
    /[\u0000-\u001f\u007f]/u.test(token)
  ) {
    throw new InviteLifecycleError(
      INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE,
    );
  }

  let tokenHash: string;
  try {
    tokenHash = parseInviteTokenHash(input.tokenHash);
  } catch {
    throw new InviteLifecycleError(
      INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE,
    );
  }

  return Object.freeze({ token, tokenHash });
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function readFiniteDate(value: unknown): Date | null {
  if (!(value instanceof Date)) return null;

  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function cloneView(record: InviteRecord): InviteView {
  const expiresAt = readFiniteDate(record.expiresAt);
  let recipientEmail: string;
  let roleKey: ProjectRole;
  try {
    recipientEmail = normalizeInviteRecipientEmail(record.recipientEmail);
    roleKey = parseProjectRole(record.roleKey);
  } catch {
    return failInvariant();
  }

  if (
    !isSafeOpaqueIdentifier(record.inviteId) ||
    !isSafeOpaqueIdentifier(record.projectId) ||
    !isInviteStatus(record.status) ||
    recipientEmail !== record.recipientEmail ||
    expiresAt === null
  ) {
    return failInvariant();
  }

  return Object.freeze({
    inviteId: record.inviteId,
    recipientEmail,
    roleKey,
    status: record.status,
    expiresAt: cloneDate(expiresAt),
  });
}

function accepted<T>(value: T): InviteLifecycleAccepted<T> {
  return Object.freeze({
    outcome: INVITE_LIFECYCLE_ACCEPTED_OUTCOME,
    value,
  });
}

function isTransactionConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  try {
    return Reflect.get(error, "code") === "P2034";
  } catch {
    return false;
  }
}

function inviteAuditDigest(
  eventKind: InviteAuditEventKind,
  inviteId: string,
): PayloadDigest {
  const digest = createHash("sha256")
    .update(`invite-lifecycle:${eventKind}:${inviteId}`, "utf8")
    .digest("hex");
  try {
    return parsePayloadDigest(`sha256:${digest}`);
  } catch {
    return failInvariant();
  }
}

function inviteAuditInput(
  projectContext: ProjectContext,
  actorKind: "USER" | "SYSTEM",
  actorId: string,
  restoreGeneration: number,
  inviteId: string,
  eventKind: InviteAuditEventKind,
  now: Date,
  roleKey?: ProjectRole,
  replacedInviteId?: string,
): InviteAuditAppendInput {
  const safeMetadata = {
    inviteAction: eventKind,
    ...(roleKey === undefined ? {} : { roleKey }),
    ...(replacedInviteId === undefined ? {} : { replacedInviteId }),
  };

  return Object.freeze({
    auditEventId: randomUUID(),
    projectContext,
    actorKind,
    actorId,
    inviteId,
    eventKind,
    outcome: "ACCEPTED",
    payloadDigest: inviteAuditDigest(eventKind, inviteId),
    safeMetadata: Object.freeze(safeMetadata),
    restoreGeneration,
    createdAt: cloneDate(now),
  });
}

export const INVITE_URL_ORIGIN = "https://awop.app" as const;

function defaultInviteUrl(input: InviteUrlInput): string {
  return `${INVITE_URL_ORIGIN}/invites/${encodeURIComponent(input.inviteId)}?token=${encodeURIComponent(input.token)}`;
}

function validateInviteUrl(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
  }
  if (
    parsed.origin !== INVITE_URL_ORIGIN ||
    parsed.protocol !== "https:" ||
    parsed.username.length > 0 ||
    parsed.password.length > 0
  ) {
    throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
  }
  return value;
}

function mailDeliveryKey(
  kind: InviteMailDeliveryKind,
  inviteId: string,
  material: string,
): string {
  return createHash("sha256")
    .update("awop-invite-mail-delivery:", "utf8")
    .update(kind, "utf8")
    .update("\u0000", "utf8")
    .update(inviteId, "utf8")
    .update("\u0000", "utf8")
    .update(material, "utf8")
    .digest("hex");
}

function validAuthorization(
  decision: ProjectAuthorizationDecision,
  prepared: PreparedAdminIssue | PreparedAdminRevoke,
  expectedOperation: "MEMBERSHIP_MANAGE",
): decision is ProjectAuthorizationAllowed {
  try {
    if (decision.outcome !== PROJECT_AUTHORIZATION_ALLOWED_OUTCOME) {
      return false;
    }

    const projectId = projectScopeWhere(decision.projectContext).projectId;
    return (
      projectId === prepared.projectId &&
      decision.projectId === prepared.projectId &&
      decision.userId === prepared.session.userId &&
      isSafeOpaqueIdentifier(decision.userId) &&
      decision.roleKey === "PROJECT_ADMIN" &&
      decision.operationKey === expectedOperation &&
      Number.isSafeInteger(decision.permissionVersion) &&
      decision.permissionVersion >= 0
    );
  } catch {
    return false;
  }
}

function preparedAuthorization(
  authorization: ProjectAuthorizationAllowed,
  session: ProjectAuthorizationSession,
): PreparedAuthorization {
  let projectId: string;
  try {
    projectId = projectScopeWhere(authorization.projectContext).projectId;
  } catch {
    return failInvariant();
  }

  if (
    projectId !== authorization.projectId ||
    !isSafeOpaqueIdentifier(authorization.userId) ||
    authorization.userId !== session.userId
  ) {
    return failInvariant();
  }

  return Object.freeze({
    projectContext: authorization.projectContext,
    userId: authorization.userId,
    restoreGeneration: sessionRestoreGeneration(session),
  });
}

async function readPendingInviteId(
  transaction: Prisma.TransactionClient,
  projectId: string,
  recipientEmail: string,
): Promise<string | null> {
  const delegate = transaction.invite as unknown as {
    findFirst?: (args: unknown) => Promise<unknown>;
  };
  if (typeof delegate.findFirst !== "function") return failInvariant();

  let row: unknown;
  try {
    row = await delegate.findFirst({
      where: {
        projectId,
        recipientEmail,
        status: "PENDING",
      },
      orderBy: [
        { issuedAt: "desc" },
        { inviteId: "asc" },
      ],
      select: { inviteId: true },
    });
  } catch {
    throw new InviteLifecycleError(
      INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE,
    );
  }

  if (row === null) return null;
  if (!isPlainRecord(row)) return failInvariant();
  return parseInviteIdentifier(row.inviteId);
}

export class InviteLifecycle {
  private readonly authorization: Pick<ProjectAuthorization, "authorize">;
  private readonly inviteRepository: InviteRepositoryPort;
  private readonly auditAppendPort: InviteAuditAppendPort;
  private readonly mailAdapter: InviteMailAdapter;
  private readonly tokenIssuer: InviteTokenIssuer;
  private readonly transactionRepositoryFactory: InviteTransactionRepositoryFactory;
  private readonly transactionRunner: InviteTransactionRunner;
  private readonly now: () => Date;
  private readonly inviteUrlBuilder: InviteUrlBuilder;
  private readonly mailDeliveryRecorder: InviteMailDeliveryRecorder;
  private readonly systemActorId: string;
  private readonly systemRestoreGeneration: number;

  constructor(
    private readonly client: PrismaClient,
    options: InviteLifecycleOptions,
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      typeof options.auditAppendPort?.append !== "function" ||
      typeof options.mailAdapter?.send !== "function" ||
      typeof options.tokenIssuer?.issue !== "function"
    ) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }

    const mailDeliveryRecorder = options.mailDeliveryRecorder;
    if (
      typeof mailDeliveryRecorder !== "object" ||
      mailDeliveryRecorder === null ||
      typeof mailDeliveryRecorder.record !== "function"
    ) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }

    if (options.now !== undefined && typeof options.now !== "function") {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    if (
      options.transactionRunner !== undefined &&
      typeof options.transactionRunner !== "function"
    ) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    if (
      options.transactionRepositoryFactory !== undefined &&
      typeof options.transactionRepositoryFactory !== "function"
    ) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    if (
      options.authorization !== undefined &&
      (typeof options.authorization !== "object" ||
        options.authorization === null ||
        typeof options.authorization.authorize !== "function")
    ) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    this.now = options.now ?? (() => new Date());
    this.authorization = options.authorization ?? new ProjectAuthorization(client);
    this.inviteRepository =
      options.inviteRepository ?? createInviteRepository(client, { now: this.now });
    this.auditAppendPort = options.auditAppendPort;
    this.mailAdapter = options.mailAdapter;
    this.tokenIssuer = options.tokenIssuer;
    this.inviteUrlBuilder = options.inviteUrlBuilder ?? defaultInviteUrl;
    this.mailDeliveryRecorder = mailDeliveryRecorder;
    if (typeof this.inviteUrlBuilder !== "function") {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }

    const systemActorId = options.systemActorId ?? "invite-lifecycle";
    if (!isSafeOpaqueIdentifier(systemActorId)) {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    this.systemActorId = systemActorId;
    try {
      this.systemRestoreGeneration = parseRestoreGeneration(
        options.systemRestoreGeneration ?? 0,
      );
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }

    this.transactionRepositoryFactory =
      options.transactionRepositoryFactory ??
      ((transaction, repositoryOptions) =>
        createTransactionBoundInviteRepository(transaction, repositoryOptions));
    this.transactionRunner =
      options.transactionRunner ??
      (<T>(
        operation: InviteTransactionOperation<T>,
        transactionOptions?: Readonly<{
          isolationLevel?: Prisma.TransactionIsolationLevel;
        }>,
      ): Promise<T> => this.client.$transaction(operation, transactionOptions));
  }

  async issue(
    input: InviteLifecycleIssueInput,
  ): Promise<InviteLifecycleDecision<InviteView>> {
    const prepared = this.prepareAdminIssue(input);
    const authorization = await this.authorizeAdmin(prepared);
    if (authorization === null) return DENIED_RESULT;

    const token = await this.issueToken();
    const context = preparedAuthorization(authorization, prepared.session);
    const record = await this.runTransaction(
      async (transaction, transactionContext) => {
        const created = await transactionContext.repository.issue({
          projectContext: context.projectContext,
          issuedByUserId: context.userId,
          recipientEmail: prepared.recipientEmail,
          roleKey: prepared.roleKey,
          tokenHash: token.tokenHash,
        });
        this.assertCreatedRecord(
          created,
          prepared.projectId,
          prepared.recipientEmail,
          prepared.roleKey,
          token.tokenHash,
        );
        await this.appendAudit(
          transaction,
          inviteAuditInput(
            context.projectContext,
            "USER",
            context.userId,
            context.restoreGeneration,
            created.inviteId,
            "INVITE_ISSUED",
            transactionContext.now,
            prepared.roleKey,
          ),
        );
        return created;
      },
    );

    await this.sendMail(record, token.token);
    return accepted(cloneView(record));
  }

  async reissue(
    input: InviteLifecycleReissueInput,
  ): Promise<InviteLifecycleDecision<InviteView>> {
    const prepared = this.prepareAdminIssue(input);
    const authorization = await this.authorizeAdmin(prepared);
    if (authorization === null) return DENIED_RESULT;

    const token = await this.issueToken();
    const context = preparedAuthorization(authorization, prepared.session);
    const record = await this.runTransaction(
      async (transaction, transactionContext) => {
        const pendingInviteId = await readPendingInviteId(
          transaction,
          prepared.projectId,
          prepared.recipientEmail,
        );
        let replacedInviteId: string | undefined;
        if (pendingInviteId !== null) {
          const existing = await transactionContext.repository.read({
            projectContext: context.projectContext,
            inviteId: pendingInviteId,
          });
          if (existing === null) return null;
          if (
            existing.projectId !== prepared.projectId ||
            existing.recipientEmail !== prepared.recipientEmail ||
            existing.status !== "PENDING"
          ) {
            return null;
          }

          const invalidated = isInviteAcceptableAt(
            existing,
            transactionContext.now,
          )
            ? await transactionContext.repository.revoke({
                projectContext: context.projectContext,
                inviteId: existing.inviteId,
                expectedVersion: existing.version,
              })
            : await transactionContext.repository.expire({
                projectContext: context.projectContext,
                inviteId: existing.inviteId,
                expectedVersion: existing.version,
              });
          if (invalidated === null) return null;
          replacedInviteId = invalidated.inviteId;
        }

        const replacement = await transactionContext.repository.issue({
          projectContext: context.projectContext,
          issuedByUserId: context.userId,
          recipientEmail: prepared.recipientEmail,
          roleKey: prepared.roleKey,
          tokenHash: token.tokenHash,
        });
        this.assertCreatedRecord(
          replacement,
          prepared.projectId,
          prepared.recipientEmail,
          prepared.roleKey,
          token.tokenHash,
        );
        await this.appendAudit(
          transaction,
          inviteAuditInput(
            context.projectContext,
            "USER",
            context.userId,
            context.restoreGeneration,
            replacement.inviteId,
            "INVITE_REISSUED",
            transactionContext.now,
            prepared.roleKey,
            replacedInviteId,
          ),
        );
        return replacement;
      },
    );
    if (record === null) return DENIED_RESULT;

    await this.sendMail(record, token.token);
    return accepted(cloneView(record));
  }

  /**
   * Delivers the transient code issued by ConfirmationCodeLifecycle. This is
   * mail-only: it never creates, revokes, or reactivates an Invite or Code.
   * Calling it again is therefore a delivery retry for the same code.
   */
  async sendConfirmationCode(
    input: InviteLifecycleConfirmationCodeMailInput,
  ): Promise<void> {
    const prepared = this.prepareConfirmationCodeMail(input);
    const invite = await this.readConfirmationCodeInvite(prepared);
    if (
      prepared.recipientEmail !== undefined &&
      invite.recipientEmail !== prepared.recipientEmail
    ) {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
    await this.sendConfirmationCodeMail({
      inviteId: invite.inviteId,
      recipientEmail: invite.recipientEmail,
      confirmationCode: prepared.confirmationCode,
    });
  }

  async revoke(
    input: InviteLifecycleRevokeInput,
  ): Promise<InviteLifecycleDecision<InviteView>> {
    const prepared = this.prepareAdminRevoke(input);
    const authorization = await this.authorizeAdmin(prepared);
    if (authorization === null) return DENIED_RESULT;

    const context = preparedAuthorization(authorization, prepared.session);
    const record = await this.runTransaction(
      async (transaction, transactionContext) => {
        const revoked = await transactionContext.repository.revoke({
          projectContext: context.projectContext,
          inviteId: prepared.inviteId,
          expectedVersion: prepared.expectedVersion,
        });
        if (revoked === null) return null;
        this.assertTransitionRecord(revoked, prepared.projectId, "REVOKED");
        await this.appendAudit(
          transaction,
          inviteAuditInput(
            context.projectContext,
            "USER",
            context.userId,
            context.restoreGeneration,
            revoked.inviteId,
            "INVITE_REVOKED",
            transactionContext.now,
          ),
        );
        return revoked;
      },
    );
    return record === null ? DENIED_RESULT : accepted(cloneView(record));
  }

  async decline(
    input: InviteLifecycleTokenActionInput,
  ): Promise<InviteLifecycleDecision<InviteView>> {
    const prepared = this.prepareTokenAction(input);
    const identified = await this.findInviteByTokenHash(prepared.tokenHash);
    if (identified === null || identified.inviteId !== prepared.inviteId) {
      return DENIED_RESULT;
    }

    let projectContext: ProjectContext;
    try {
      projectContext = this.createStoredProjectContext(identified.projectId);
    } catch {
      return DENIED_RESULT;
    }

    const record = await this.runTransaction(
      async (transaction, transactionContext) => {
        const declined = await transactionContext.repository.decline({
          projectContext,
          inviteId: prepared.inviteId,
          expectedVersion: prepared.expectedVersion,
          tokenHash: prepared.tokenHash,
        });
        if (declined === null) return null;
        this.assertTransitionRecord(declined, identified.projectId, "DECLINED");
        await this.appendAudit(
          transaction,
          inviteAuditInput(
            projectContext,
            prepared.actorKind,
            prepared.actorId,
            prepared.restoreGeneration,
            declined.inviteId,
            "INVITE_DECLINED",
            transactionContext.now,
          ),
        );
        return declined;
      },
    );
    return record === null ? DENIED_RESULT : accepted(cloneView(record));
  }

  async expire(
    input: InviteLifecycleExpireInput,
  ): Promise<InviteLifecycleDecision<InviteView>> {
    const prepared = this.prepareExpire(input);
    const record = await this.runTransaction(
      async (transaction, transactionContext) => {
        const expired = await transactionContext.repository.expire({
          projectContext: prepared.projectContext,
          inviteId: prepared.inviteId,
          expectedVersion: prepared.expectedVersion,
        });
        if (expired === null) return null;
        this.assertTransitionRecord(
          expired,
          prepared.projectContext.projectId,
          "EXPIRED",
        );
        await this.appendAudit(
          transaction,
          inviteAuditInput(
            prepared.projectContext,
            "SYSTEM",
            this.systemActorId,
            prepared.restoreGeneration,
            expired.inviteId,
            "INVITE_EXPIRED",
            transactionContext.now,
          ),
        );
        return expired;
      },
    );
    return record === null ? DENIED_RESULT : accepted(cloneView(record));
  }

  async readByTokenHash(
    input: InviteLifecycleTokenReadInput,
  ): Promise<InviteView | null> {
    const value = readInput(input, TOKEN_READ_FIELDS, TOKEN_READ_FIELDS);
    const tokenHash = parseHash(requiredInput(value, "tokenHash"));
    const record = await this.findInviteByTokenHash(tokenHash);
    return record === null ? null : cloneView(record);
  }

  async read(input: InviteLifecycleTokenReadInput): Promise<InviteView | null> {
    return this.readByTokenHash(input);
  }

  private prepareAdminIssue(input: unknown): PreparedAdminIssue {
    const value = readInput(input, ADMIN_ISSUE_FIELDS, ADMIN_ISSUE_FIELDS);
    const session = parseSession(requiredInput(value, "session"));
    const projectId = parseProject(requiredInput(value, "projectId"));
    let recipientEmail: string;
    try {
      recipientEmail = normalizeInviteRecipientEmail(
        requiredInput(value, "recipientEmail"),
      );
    } catch {
      return failInput("recipientEmail");
    }
    const roleKey = parseRole(requiredInput(value, "roleKey"));
    return Object.freeze({ session, projectId, recipientEmail, roleKey });
  }

  private prepareAdminRevoke(input: unknown): PreparedAdminRevoke {
    const value = readInput(input, ADMIN_REVOKE_FIELDS, ADMIN_REVOKE_FIELDS);
    return Object.freeze({
      session: parseSession(requiredInput(value, "session")),
      projectId: parseProject(requiredInput(value, "projectId")),
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      expectedVersion: parseVersion(
        requiredInput(value, "expectedVersion"),
      ),
    });
  }

  private prepareConfirmationCodeMail(
    input: unknown,
  ): PreparedConfirmationCodeMail {
    const value = readInput(
      input,
      CONFIRMATION_CODE_MAIL_FIELDS,
      ["projectContext", "inviteId", "confirmationCode"],
    );
    let recipientEmail: string | undefined;
    if (hasOwn(value, "recipientEmail")) {
      try {
        recipientEmail = normalizeInviteRecipientEmail(
          requiredInput(value, "recipientEmail"),
        );
      } catch {
        return failInput("recipientEmail");
      }
    }

    let projectContext: ProjectContext;
    try {
      projectContext = requireProjectContext(
        requiredInput(value, "projectContext"),
      );
    } catch {
      return failInput("projectContext");
    }

    let confirmationCode: string;
    try {
      confirmationCode = normalizeConfirmationCodeForMail(
        requiredInput(value, "confirmationCode"),
      );
    } catch {
      return failInput("confirmationCode");
    }

    return Object.freeze({
      projectContext,
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      recipientEmail,
      confirmationCode,
    });
  }

  private prepareTokenAction(input: unknown): PreparedTokenAction {
    const value = readInput(input, TOKEN_ACTION_FIELDS, [
      "inviteId",
      "tokenHash",
      "expectedVersion",
    ]);
    const actor = parseOptionalActor(
      value,
      this.systemActorId,
      this.systemRestoreGeneration,
    );
    return Object.freeze({
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      tokenHash: parseHash(requiredInput(value, "tokenHash")),
      expectedVersion: parseVersion(
        requiredInput(value, "expectedVersion"),
      ),
      ...actor,
    });
  }

  private prepareExpire(input: unknown): PreparedExpire {
    const value = readInput(input, EXPIRE_FIELDS, [
      "projectContext",
      "inviteId",
      "expectedVersion",
    ]);
    let projectContext: ProjectContext;
    try {
      projectContext = requireProjectContext(
        requiredInput(value, "projectContext"),
      );
    } catch {
      return failInput("projectContext");
    }
    return Object.freeze({
      projectContext,
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      expectedVersion: parseVersion(
        requiredInput(value, "expectedVersion"),
      ),
      restoreGeneration: hasOwn(value, "restoreGeneration")
        ? parseGeneration(requiredInput(value, "restoreGeneration"))
        : this.systemRestoreGeneration,
    });
  }

  private async authorizeAdmin(
    prepared: PreparedAdminIssue | PreparedAdminRevoke,
  ): Promise<ProjectAuthorizationAllowed | null> {
    let decision: ProjectAuthorizationDecision;
    try {
      decision = await this.authorization.authorize({
        session: prepared.session,
        projectId: prepared.projectId,
        operationKey: "MEMBERSHIP_MANAGE",
      });
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE,
      );
    }

    return validAuthorization(decision, prepared, "MEMBERSHIP_MANAGE")
      ? decision
      : null;
  }

  private async issueToken(): Promise<Readonly<{
    token: string;
    tokenHash: string;
  }>> {
    let material: InviteTokenMaterial;
    try {
      material = await this.tokenIssuer.issue();
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE,
      );
    }
    return parseTokenMaterial(material);
  }

  private async findInviteByTokenHash(
    tokenHash: string,
  ): Promise<InviteRecord | null> {
    try {
      return await this.inviteRepository.findByTokenHash({ tokenHash });
    } catch (error: unknown) {
      if (error instanceof InviteLifecycleError) throw error;
      if (error instanceof InviteRepositoryError) {
        throw new InviteLifecycleError(
          INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE,
        );
      }
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE,
      );
    }
  }

  private createStoredProjectContext(projectId: string): ProjectContext {
    try {
      // A token-bound Invite read has already established the Project through
      // the repository. Issue a scoped context only for that server-owned
      // record; callers cannot provide this context directly.
      return createProjectContext(parseProjectId(projectId));
    } catch {
      return failInvariant();
    }
  }

  private async runTransaction<T>(
    operation: (
      transaction: Prisma.TransactionClient,
      context: TransactionContext,
    ) => Promise<T>,
  ): Promise<T> {
    let now: Date;
    try {
      now = parseTimestamp(this.now(), "restoreGeneration");
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_INVARIANT_VIOLATION_CODE,
      );
    }

    try {
      return await this.transactionRunner(
        async (transaction) => {
          const repository = this.transactionRepositoryFactory(transaction, {
            now: () => cloneDate(now),
          });
          return operation(transaction, { now, repository });
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (error instanceof InviteLifecycleError) throw error;
      if (error instanceof InviteRepositoryError) {
        throw new InviteLifecycleError(
          INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE,
        );
      }
      if (isTransactionConflict(error)) {
        throw new InviteLifecycleError(INVITE_LIFECYCLE_CONFLICT_CODE);
      }
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_PERSISTENCE_FAILED_CODE,
      );
    }
  }

  private async readConfirmationCodeInvite(
    input: PreparedConfirmationCodeMail,
  ): Promise<InviteRecord> {
    let record: InviteRecord | null;
    try {
      record = await this.inviteRepository.read({
        projectContext: input.projectContext,
        inviteId: input.inviteId,
      });
    } catch {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }

    if (record === null) {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }

    try {
      const projectId = projectScopeWhere(input.projectContext).projectId;
      const recipientEmail = normalizeInviteRecipientEmail(
        record.recipientEmail,
      );
      const now = parseTimestamp(this.now(), "projectContext");
      if (
        record.inviteId !== input.inviteId ||
        record.projectId !== projectId ||
        recipientEmail !== record.recipientEmail ||
        !isInviteAcceptableAt(record, now)
      ) {
        throw new Error();
      }
      return record;
    } catch {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
  }

  private async appendAudit(
    transaction: Prisma.TransactionClient,
    input: InviteAuditAppendInput,
  ): Promise<void> {
    try {
      await this.auditAppendPort.append(transaction, input);
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE,
      );
    }
  }

  private async sendMail(record: InviteRecord, token: string): Promise<void> {
    const deliveryKey = mailDeliveryKey(
      INVITE_MAIL_DELIVERY_INVITATION,
      record.inviteId,
      record.tokenHash,
    );
    let inviteUrl: string;
    try {
      inviteUrl = validateInviteUrl(
        this.inviteUrlBuilder({ inviteId: record.inviteId, token }),
      );
    } catch (error: unknown) {
      await this.recordMailDelivery({
        inviteId: record.inviteId,
        kind: INVITE_MAIL_DELIVERY_INVITATION,
        status: INVITE_MAIL_DELIVERY_FAILED,
      });
      if (error instanceof InviteLifecycleError) throw error;
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }

    const payload = Object.freeze({
      recipientEmail: record.recipientEmail,
      inviteUrl,
      token,
    });
    const deliveryOptions = Object.freeze({
      idempotencyKey: deliveryKey,
    });
    try {
      await this.mailAdapter.send(payload, deliveryOptions);
    } catch {
      await this.recordMailDelivery({
        inviteId: record.inviteId,
        kind: INVITE_MAIL_DELIVERY_INVITATION,
        status: INVITE_MAIL_DELIVERY_FAILED,
      });
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
    await this.recordMailDelivery({
      inviteId: record.inviteId,
      kind: INVITE_MAIL_DELIVERY_INVITATION,
      status: INVITE_MAIL_DELIVERY_SENT,
    });
  }

  private async sendConfirmationCodeMail(
    input: PreparedConfirmationCodeDelivery,
  ): Promise<void> {
    const deliveryKey = mailDeliveryKey(
      INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      input.inviteId,
      input.confirmationCode,
    );
    let sendConfirmationCode: InviteMailAdapter["sendConfirmationCode"];
    try {
      sendConfirmationCode = this.mailAdapter.sendConfirmationCode;
    } catch {
      await this.recordMailDelivery({
        inviteId: input.inviteId,
        kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        status: INVITE_MAIL_DELIVERY_FAILED,
      });
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
    if (typeof sendConfirmationCode !== "function") {
      await this.recordMailDelivery({
        inviteId: input.inviteId,
        kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        status: INVITE_MAIL_DELIVERY_FAILED,
      });
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }

    const payload = Object.freeze({
      recipientEmail: input.recipientEmail,
      confirmationCode: input.confirmationCode,
    });
    const deliveryOptions = Object.freeze({
      idempotencyKey: deliveryKey,
    });
    try {
      await sendConfirmationCode.call(this.mailAdapter, payload, deliveryOptions);
    } catch {
      await this.recordMailDelivery({
        inviteId: input.inviteId,
        kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        status: INVITE_MAIL_DELIVERY_FAILED,
      });
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
    await this.recordMailDelivery({
      inviteId: input.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    });
  }

  private async recordMailDelivery(
    input: InviteMailDeliveryAttempt,
  ): Promise<void> {
    try {
      await this.mailDeliveryRecorder.record(Object.freeze(input));
    } catch {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
  }

  private assertCreatedRecord(
    record: InviteRecord,
    projectId: string,
    recipientEmail: string,
    roleKey: ProjectRole,
    tokenHash: string,
  ): void {
    if (
      record.projectId !== projectId ||
      record.recipientEmail !== recipientEmail ||
      record.roleKey !== roleKey ||
      record.status !== "PENDING" ||
      record.tokenHash !== tokenHash
    ) {
      return failInvariant();
    }
  }

  private assertTransitionRecord(
    record: InviteRecord,
    projectId: string,
    status: InviteStatus,
  ): void {
    if (
      record.projectId !== projectId ||
      record.status !== status ||
      !INVITE_STATUSES.some((candidate) => candidate === record.status)
    ) {
      return failInvariant();
    }
  }
}

export function createInviteLifecycle(
  client: PrismaClient,
  options: InviteLifecycleOptions,
): InviteLifecycle {
  return new InviteLifecycle(client, options);
}

export { InviteLifecycle as InviteLifecycleService };

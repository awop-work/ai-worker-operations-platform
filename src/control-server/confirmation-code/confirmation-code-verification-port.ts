import type { Prisma } from "@prisma/client";

import type { HmacKeyResolver } from "@/src/auth/application-session-store.js";
import {
  normalizeConfirmationCode,
  parseConfirmationCodeHmacEnvironment,
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeUserId,
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  ConfirmationCodeLifecycleError,
  createConfirmationCodeLifecycle,
  type ConfirmationCodeLifecycle,
  type ConfirmationCodeAuditIntent,
  type ConfirmationCodeVerificationResult as ConfirmationCodeLifecycleResult,
} from "@/src/control-server/confirmation-code/confirmation-code-lifecycle.js";
import {
  isInviteAcceptableAt,
  normalizeInviteRecipientEmail,
  parseInviteId,
  parseInviteStatus,
  parseInviteTimestamp,
  type InviteRecord,
  type InviteStatus,
} from "@/src/control-server/invite/invite-contract.js";
import {
  createTransactionBoundConfirmationCodeRepository,
  type ConfirmationCodeRepositoryOptions,
  type ConfirmationCodeRepositoryPort,
} from "@/src/control-server/persistence/confirmation-code-repository.js";
import {
  assertProjectReference,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseProjectId, type ProjectId } from "@/src/awop-protocol/contracts";

/**
 * A server-side projection of InviteRecord. Extra Invite fields are ignored;
 * in particular, no token digest or role data is read or returned here.
 */
export type ConfirmationCodeInviteContext = Readonly<
  Pick<
    InviteRecord,
    "inviteId" | "projectId" | "recipientEmail" | "status" | "expiresAt"
  >
>;

/**
 * The authenticated application-session projection needed by verification.
 * Full AuthenticatedApplicationSession and ProjectAuthorizationSession values
 * are structurally compatible with this smaller identity projection.
 */
export type ConfirmationCodeAuthenticatedIdentity = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

export type ConfirmationCodeVerificationInput = Readonly<{
  /** A server-issued ProjectContext; raw Project IDs are not accepted. */
  projectContext: unknown;
  /** A server-side InviteRecord or the minimal Invite Context projection. */
  inviteContext: unknown;
  /** The authenticated application Session projection, or null. */
  session: unknown;
  /** The browser-provided bearer value; it is normalized and never persisted. */
  code: unknown;
}>;

export type ConfirmationCodeVerificationConsumed = Readonly<{
  outcome: "CONSUMED";
  projectContext: ProjectContext;
  inviteId: string;
  userId: string;
  restoreGeneration: bigint;
  generation: number;
}>;

export type ConfirmationCodeVerificationRejected = Readonly<{
  outcome: "REJECTED";
}>;

export type ConfirmationCodeVerificationExhausted = Readonly<{
  outcome: "EXHAUSTED";
}>;

export type ConfirmationCodeVerificationDecision =
  | ConfirmationCodeVerificationConsumed
  | ConfirmationCodeVerificationRejected
  | ConfirmationCodeVerificationExhausted;

/**
 * Confirmation-code audit input is intentionally narrower than the generic
 * AuditEvent contract. An AWOP-09-10 adapter owns classification and storage;
 * this port only supplies a fixed intent and trusted transaction context.
 */
export type ConfirmationCodeAuditAppendInput = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  actorId: string;
  restoreGeneration: bigint;
  intent: ConfirmationCodeAuditIntent;
  createdAt: Date;
}>;

export interface ConfirmationCodeAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: ConfirmationCodeAuditAppendInput,
  ): PromiseLike<void> | void;
}

export type ConfirmationCodeRepositoryFactory = (
  transaction: Prisma.TransactionClient,
  options: ConfirmationCodeRepositoryOptions,
) => ConfirmationCodeRepositoryPort;

export type ConfirmationCodeVerificationPortOptions = Readonly<{
  /** Server-side HMAC namespace; it is never accepted from request input. */
  environment: unknown;
  /** Server-side key resolver; it is never accepted from request input. */
  keyResolver: HmacKeyResolver;
  auditAppendPort: ConfirmationCodeAuditAppendPort;
  now?: () => Date;
  /** Test seam and composition seam for a caller-owned transaction. */
  repositoryFactory?: ConfirmationCodeRepositoryFactory;
}>;

export const CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE =
  "CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID" as const;
export const CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE =
  "CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE" as const;
export const CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE =
  "CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE" as const;
export const CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE =
  "CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED" as const;
export const CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE =
  "CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION" as const;

export type ConfirmationCodeVerificationPortErrorCode =
  | typeof CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE
  | typeof CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE
  | typeof CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE
  | typeof CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE
  | typeof CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE;

const ERROR_MESSAGES: Readonly<
  Record<ConfirmationCodeVerificationPortErrorCode, string>
> = {
  [CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE]:
    "Invalid Confirmation Code verification input.",
  [CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE]:
    "Confirmation Code verification key is unavailable.",
  [CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE]:
    "Confirmation Code verification store is unavailable.",
  [CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE]:
    "Confirmation Code audit append failed.",
  [CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE]:
    "Confirmation Code verification invariant violated.",
};

/** No error text contains the bearer, digest, email, project, or raw input. */
export class ConfirmationCodeVerificationPortError extends Error {
  constructor(readonly code: ConfirmationCodeVerificationPortErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "ConfirmationCodeVerificationPortError";
  }
}

type PreparedInviteContext = Readonly<{
  inviteId: string;
  projectId: ProjectId;
  recipientEmail: string;
  status: InviteStatus;
  expiresAt: Date;
}>;

type PreparedRequest = Readonly<{
  projectContext: ProjectContext;
  inviteContext: PreparedInviteContext;
  identity: ConfirmationCodeAuthenticatedIdentity;
  code: string;
}>;

const REQUEST_FIELDS = [
  "projectContext",
  "inviteContext",
  "session",
  "code",
] as const;

const SESSION_FIELDS = [
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;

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

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function readFixedInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> | null {
  if (!isPlainRecord(value)) {
    return null;
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return null;
  }
  if (
    ownKeys.length !== fields.length ||
    ownKeys.some(
      (key) =>
        typeof key !== "string" || !fields.some((field) => field === key),
    )
  ) {
    return null;
  }

  for (const field of fields) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return null;
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return null;
    }
  }
  return value;
}

function readTimestamp(value: unknown): Date | null {
  if (!(value instanceof Date)) {
    return null;
  }
  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function readInviteContext(value: unknown): PreparedInviteContext | null {
  if (!isPlainRecord(value)) {
    return null;
  }

  const inviteIdValue = readDataProperty(value, "inviteId");
  const projectIdValue = readDataProperty(value, "projectId");
  const recipientEmailValue = readDataProperty(value, "recipientEmail");
  const statusValue = readDataProperty(value, "status");
  const expiresAtValue = readDataProperty(value, "expiresAt");

  try {
    return Object.freeze({
      inviteId: parseInviteId(inviteIdValue),
      projectId: parseProjectId(projectIdValue),
      recipientEmail: normalizeInviteRecipientEmail(recipientEmailValue),
      status: parseInviteStatus(statusValue),
      expiresAt: parseInviteTimestamp(expiresAtValue, "expiresAt"),
    });
  } catch {
    return null;
  }
}

function readAuthenticatedIdentity(
  value: unknown,
  now: Date,
): ConfirmationCodeAuthenticatedIdentity | null {
  if (value === null || !isPlainRecord(value)) {
    return null;
  }

  for (const field of SESSION_FIELDS) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return null;
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return null;
    }
  }

  const userIdValue = readDataProperty(value, "userId");
  const restoreGenerationValue = readDataProperty(
    value,
    "restoreGeneration",
  );
  const idleExpiresAt = readTimestamp(
    readDataProperty(value, "idleExpiresAt"),
  );
  const absoluteExpiresAt = readTimestamp(
    readDataProperty(value, "absoluteExpiresAt"),
  );

  try {
    const userId = parseConfirmationCodeUserId(userIdValue);
    const restoreGeneration = parseConfirmationCodeRestoreGeneration(
      restoreGenerationValue,
    );
    if (
      idleExpiresAt === null ||
      absoluteExpiresAt === null ||
      idleExpiresAt.getTime() > absoluteExpiresAt.getTime() ||
      now.getTime() >= idleExpiresAt.getTime() ||
      now.getTime() >= absoluteExpiresAt.getTime()
    ) {
      return null;
    }
    return Object.freeze({
      userId,
      restoreGeneration,
      idleExpiresAt,
      absoluteExpiresAt,
    });
  } catch {
    return null;
  }
}

function readNow(now: () => Date): Date {
  try {
    const value = now();
    if (!(value instanceof Date)) {
      throw new Error();
    }
    const timestamp = Date.prototype.getTime.call(value);
    if (!Number.isFinite(timestamp)) {
      throw new Error();
    }
    return new Date(timestamp);
  } catch {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE,
    );
  }
}

function parseKeyResolver(value: unknown): HmacKeyResolver {
  if (typeof value !== "object" || value === null) {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }
  try {
    if (
      typeof Reflect.get(value, "resolve") !== "function" ||
      typeof Reflect.get(value, "currentVersion") !== "function" ||
      typeof Reflect.get(value, "versions") !== "function"
    ) {
      throw new ConfirmationCodeVerificationPortError(
        CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
      );
    }
  } catch (error: unknown) {
    if (error instanceof ConfirmationCodeVerificationPortError) {
      throw error;
    }
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }
  return value as HmacKeyResolver;
}

function parseOptions(
  options: ConfirmationCodeVerificationPortOptions,
): {
  environment: string;
  keyResolver: HmacKeyResolver;
  auditAppendPort: ConfirmationCodeAuditAppendPort;
  now: () => Date;
  repositoryFactory: ConfirmationCodeRepositoryFactory;
} {
  if (
    typeof options !== "object" ||
    options === null ||
    Array.isArray(options)
  ) {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }

  let environment: string;
  try {
    environment = parseConfirmationCodeHmacEnvironment(options.environment);
  } catch {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }

  const keyResolver = parseKeyResolver(options.keyResolver);
  if (
    typeof options.auditAppendPort !== "object" ||
    options.auditAppendPort === null ||
    typeof options.auditAppendPort.append !== "function"
  ) {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }
  if (options.now !== undefined && typeof options.now !== "function") {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }
  if (
    options.repositoryFactory !== undefined &&
    typeof options.repositoryFactory !== "function"
  ) {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
    );
  }

  return {
    environment,
    keyResolver,
    auditAppendPort: options.auditAppendPort,
    now: options.now ?? (() => new Date()),
    repositoryFactory:
      options.repositoryFactory ?? createTransactionBoundConfirmationCodeRepository,
  };
}

function lifecycleFailure(error: unknown): never {
  if (error instanceof ConfirmationCodeVerificationPortError) {
    throw error;
  }
  if (error instanceof ConfirmationCodeLifecycleError) {
    switch (error.code) {
      case "CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE":
        throw new ConfirmationCodeVerificationPortError(
          CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE,
        );
      case "CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION":
        throw new ConfirmationCodeVerificationPortError(
          CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE,
        );
      case "CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID":
        throw new ConfirmationCodeVerificationPortError(
          CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
        );
      case "CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE":
        throw new ConfirmationCodeVerificationPortError(
          CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE,
        );
    }
  }
  throw new ConfirmationCodeVerificationPortError(
    CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE,
  );
}

function rejected(): ConfirmationCodeVerificationRejected {
  return Object.freeze({ outcome: "REJECTED" });
}

function prepareRequest(
  value: unknown,
  now: Date,
): PreparedRequest | null {
  const input = readFixedInput(value, REQUEST_FIELDS);
  if (input === null) {
    return null;
  }

  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(
      readDataProperty(input, "projectContext"),
    );
  } catch {
    return null;
  }

  const inviteContext = readInviteContext(
    readDataProperty(input, "inviteContext"),
  );
  if (inviteContext === null) {
    return null;
  }

  try {
    assertProjectReference(projectContext, inviteContext);
  } catch {
    return null;
  }

  const identity = readAuthenticatedIdentity(
    readDataProperty(input, "session"),
    now,
  );
  if (identity === null || !isInviteAcceptableAt(inviteContext, now)) {
    return null;
  }

  let code: string;
  try {
    code = normalizeConfirmationCode(readDataProperty(input, "code"));
  } catch {
    return null;
  }

  return Object.freeze({
    projectContext,
    inviteContext,
    identity,
    code,
  });
}

function assertConsumedRecord(
  result: Extract<ConfirmationCodeLifecycleResult, { outcome: "CONSUMED" }>,
  request: PreparedRequest,
): ConfirmationCodeRecord {
  const record = result.record;
  if (
    record.projectId !== request.projectContext.projectId ||
    record.inviteId !== request.inviteContext.inviteId ||
    record.canonicalEmail !== request.inviteContext.recipientEmail ||
    record.userId !== request.identity.userId ||
    record.restoreGeneration !== request.identity.restoreGeneration ||
    record.status !== "CONSUMED" ||
    !Number.isSafeInteger(record.generation) ||
    record.generation < 1
  ) {
    throw new ConfirmationCodeVerificationPortError(
      CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE,
    );
  }
  return record;
}

function auditInput(
  result: ConfirmationCodeLifecycleResult,
  request: PreparedRequest,
  now: Date,
): ConfirmationCodeAuditAppendInput {
  return Object.freeze({
    projectContext: request.projectContext,
    inviteId: request.inviteContext.inviteId,
    actorId: request.identity.userId,
    restoreGeneration: request.identity.restoreGeneration,
    intent: result.auditIntent,
    createdAt: new Date(now.getTime()),
  });
}

/**
 * Composes D1 with a caller-owned Prisma transaction. It never starts a
 * nested transaction, changes Invite or Membership, or returns a code record.
 */
export class ConfirmationCodeVerificationPort {
  private readonly environment: string;
  private readonly keyResolver: HmacKeyResolver;
  private readonly auditAppendPort: ConfirmationCodeAuditAppendPort;
  private readonly now: () => Date;
  private readonly repositoryFactory: ConfirmationCodeRepositoryFactory;

  constructor(options: ConfirmationCodeVerificationPortOptions) {
    const parsed = parseOptions(options);
    this.environment = parsed.environment;
    this.keyResolver = parsed.keyResolver;
    this.auditAppendPort = parsed.auditAppendPort;
    this.now = parsed.now;
    this.repositoryFactory = parsed.repositoryFactory;
  }

  async verify(
    transaction: Prisma.TransactionClient,
    value: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeVerificationDecision> {
    const now = readNow(this.now);
    const request = prepareRequest(value, now);
    if (request === null) {
      return rejected();
    }

    let lifecycle: ConfirmationCodeLifecycle;
    try {
      const repository = this.repositoryFactory(transaction, {
        now: () => new Date(now.getTime()),
        environment: this.environment,
      });
      lifecycle = createConfirmationCodeLifecycle(repository, {
        now: () => new Date(now.getTime()),
      });
    } catch (error: unknown) {
      return lifecycleFailure(error);
    }

    let result: ConfirmationCodeLifecycleResult;
    try {
      result = await lifecycle.verify({
        projectContext: request.projectContext,
        inviteId: request.inviteContext.inviteId,
        canonicalEmail: request.inviteContext.recipientEmail,
        userId: request.identity.userId,
        hmacEnvironment: this.environment,
        restoreGeneration: request.identity.restoreGeneration,
        code: request.code,
        keyResolver: this.keyResolver,
      });
    } catch (error: unknown) {
      return lifecycleFailure(error);
    }

    const consumedRecord =
      result.outcome === "CONSUMED"
        ? assertConsumedRecord(result, request)
        : undefined;

    try {
      await this.auditAppendPort.append(
        transaction,
        auditInput(result, request, now),
      );
    } catch {
      // Throw so the caller-owned transaction rolls back every D1 mutation.
      throw new ConfirmationCodeVerificationPortError(
        CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
      );
    }

    if (result.outcome === "CONSUMED") {
      if (consumedRecord === undefined) {
        throw new ConfirmationCodeVerificationPortError(
          CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE,
        );
      }
      return Object.freeze({
        outcome: "CONSUMED",
        projectContext: request.projectContext,
        inviteId: request.inviteContext.inviteId,
        userId: request.identity.userId,
        restoreGeneration: request.identity.restoreGeneration,
        generation: consumedRecord.generation,
      });
    }

    return Object.freeze({ outcome: result.outcome });
  }
}

export function createConfirmationCodeVerificationPort(
  options: ConfirmationCodeVerificationPortOptions,
): ConfirmationCodeVerificationPort {
  return new ConfirmationCodeVerificationPort(options);
}

export type ConfirmationCodeVerificationRequest = ConfirmationCodeVerificationInput;
export type ConfirmationCodeVerificationResult = ConfirmationCodeVerificationDecision;

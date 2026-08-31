import { randomBytes } from "node:crypto";

import { digestsEqual, type HmacKeyResolver } from "@/src/auth/application-session-store.js";
import {
  CONFIRMATION_CODE_MAX_GENERATIONS,
  deriveConfirmationCodeDigest,
  generateConfirmationCode,
  isConfirmationCodeUsableAt,
  parseConfirmationCodeDigest,
  parseConfirmationCodeEmail,
  parseConfirmationCodeHmacEnvironment,
  parseConfirmationCodeInviteId,
  normalizeConfirmationCode,
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeUserId,
  type ConfirmationCodeRandomBytesSource,
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import type {
  ConfirmationCodeTransactionalRepositoryPort,
  ConfirmationCodeRepositoryPort,
} from "@/src/control-server/persistence/confirmation-code-repository.js";
import { requireProjectContext } from "@/src/control-server/persistence/project-context.js";

export const CONFIRMATION_CODE_AUDIT_SUBJECT = "CONFIRMATION_CODE" as const;
export const CONFIRMATION_CODE_AUDIT_EVENTS = [
  "ISSUED",
  "REISSUED",
  "REJECTED",
  "CONSUMED",
  "EXHAUSTED",
] as const;

export type ConfirmationCodeAuditEvent =
  (typeof CONFIRMATION_CODE_AUDIT_EVENTS)[number];

/**
 * This intent is deliberately independent of the Project and Invite records.
 * D2 may append it inside its caller-owned transaction, but no bearer value,
 * email, project data, or raw request input can cross this boundary.
 */
export type ConfirmationCodeAuditIntent = Readonly<{
  subject: typeof CONFIRMATION_CODE_AUDIT_SUBJECT;
  event: ConfirmationCodeAuditEvent;
}>;

export type ConfirmationCodeLifecycleIssueInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  canonicalEmail: unknown;
  userId: unknown;
  hmacEnvironment: unknown;
  restoreGeneration: unknown;
  keyResolver: HmacKeyResolver;
}>;

export type ConfirmationCodeLifecycleVerifyInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  canonicalEmail: unknown;
  userId: unknown;
  hmacEnvironment: unknown;
  restoreGeneration: unknown;
  code: unknown;
  keyResolver: HmacKeyResolver;
}>;

export type ConfirmationCodeLifecycleOptions = Readonly<{
  now?: () => Date;
  randomBytesSource?: ConfirmationCodeRandomBytesSource;
}>;

export type IssuedConfirmationCode = Readonly<{
  outcome: "ISSUED" | "REISSUED";
  /** The bearer is returned only to the issuing server-side caller. */
  code: string;
  record: ConfirmationCodeRecord;
  auditIntent: ConfirmationCodeAuditIntent;
}>;

export type ConfirmationCodeRejected = Readonly<{
  outcome: "REJECTED";
  auditIntent: ConfirmationCodeAuditIntent;
}>;

export type ConfirmationCodeConsumed = Readonly<{
  outcome: "CONSUMED";
  record: ConfirmationCodeRecord;
  auditIntent: ConfirmationCodeAuditIntent;
}>;

export type ConfirmationCodeExhausted = Readonly<{
  outcome: "EXHAUSTED";
  record: ConfirmationCodeRecord;
  auditIntent: ConfirmationCodeAuditIntent;
}>;

export type ConfirmationCodeVerificationResult =
  | ConfirmationCodeConsumed
  | ConfirmationCodeExhausted
  | ConfirmationCodeRejected;

export const CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE =
  "CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID" as const;
export const CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE_CODE =
  "CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE" as const;
export const CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE =
  "CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE" as const;
export const CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE =
  "CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION" as const;

export type ConfirmationCodeLifecycleErrorCode =
  | typeof CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE
  | typeof CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE_CODE
  | typeof CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE
  | typeof CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE;

export type ConfirmationCodeLifecycleField =
  | "projectContext"
  | "inviteId"
  | "canonicalEmail"
  | "userId"
  | "hmacEnvironment"
  | "restoreGeneration"
  | "code"
  | "keyResolver";

const ERROR_MESSAGES: Readonly<
  Record<ConfirmationCodeLifecycleErrorCode, string>
> = {
  [CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE]:
    "Invalid Confirmation Code lifecycle input.",
  [CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE_CODE]:
    "Confirmation Code key is unavailable.",
  [CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE]:
    "Confirmation Code lifecycle store is unavailable.",
  [CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE]:
    "Confirmation Code lifecycle invariant violated.",
};

/** Errors never contain the code, digest, email, project, or raw input. */
export class ConfirmationCodeLifecycleError extends Error {
  constructor(
    readonly code: ConfirmationCodeLifecycleErrorCode,
    readonly field?: ConfirmationCodeLifecycleField,
  ) {
    const message =
      code === CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Confirmation Code lifecycle input field: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "ConfirmationCodeLifecycleError";
  }
}

type PreparedIssueInput = Readonly<{
  projectContext: unknown;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  hmacEnvironment: string;
  restoreGeneration: bigint;
  keyResolver: HmacKeyResolver;
}>;

type PreparedVerifyInput = PreparedIssueInput & Readonly<{ code: unknown }>;

const ISSUE_FIELDS = [
  "projectContext",
  "inviteId",
  "canonicalEmail",
  "userId",
  "hmacEnvironment",
  "restoreGeneration",
  "keyResolver",
] as const;

const VERIFY_FIELDS = [...ISSUE_FIELDS, "code"] as const;

function fail(
  code: ConfirmationCodeLifecycleErrorCode,
  field?: ConfirmationCodeLifecycleField,
): never {
  throw new ConfirmationCodeLifecycleError(code, field);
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

function readFixedInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  if (
    ownKeys.length !== fields.length ||
    ownKeys.some((key) => typeof key !== "string" || !fields.includes(key))
  ) {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  for (const field of fields) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(
        CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE,
        field as ConfirmationCodeLifecycleField,
      );
    }
  }

  return value;
}

function required(
  input: Record<string, unknown>,
  field: ConfirmationCodeLifecycleField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  if (
    descriptor === undefined ||
    !("value" in descriptor) ||
    descriptor.value === undefined
  ) {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  return descriptor.value;
}

function parseKeyResolver(value: unknown): HmacKeyResolver {
  if (typeof value !== "object" || value === null) {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE, "keyResolver");
  }
  try {
    if (
      typeof Reflect.get(value, "resolve") !== "function" ||
      typeof Reflect.get(value, "currentVersion") !== "function" ||
      typeof Reflect.get(value, "versions") !== "function"
    ) {
      return fail(
        CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE,
        "keyResolver",
      );
    }
  } catch {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE, "keyResolver");
  }
  return value as HmacKeyResolver;
}

function parseCommonInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  return readFixedInput(value, fields);
}

function prepareIssueInput(value: unknown): PreparedIssueInput {
  const input = parseCommonInput(value, ISSUE_FIELDS);
  const projectContext = required(input, "projectContext");
  try {
    requireProjectContext(projectContext);
  } catch {
    return fail(
      CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE,
      "projectContext",
    );
  }

  let parsed: Omit<PreparedIssueInput, "projectContext">;
  try {
    parsed = {
      inviteId: parseConfirmationCodeInviteId(required(input, "inviteId")),
      canonicalEmail: parseConfirmationCodeEmail(
        required(input, "canonicalEmail"),
      ),
      userId: parseConfirmationCodeUserId(required(input, "userId")),
      hmacEnvironment: parseConfirmationCodeHmacEnvironment(
        required(input, "hmacEnvironment"),
      ),
      restoreGeneration: parseConfirmationCodeRestoreGeneration(
        required(input, "restoreGeneration"),
      ),
      keyResolver: parseKeyResolver(required(input, "keyResolver")),
    };
  } catch (error: unknown) {
    if (error instanceof ConfirmationCodeLifecycleError) {
      throw error;
    }
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  return Object.freeze({ projectContext, ...parsed });
}

function prepareVerifyInput(value: unknown): PreparedVerifyInput {
  const input = readFixedInput(value, VERIFY_FIELDS);
  const prepared = prepareIssueInput({
    projectContext: required(input, "projectContext"),
    inviteId: required(input, "inviteId"),
    canonicalEmail: required(input, "canonicalEmail"),
    userId: required(input, "userId"),
    hmacEnvironment: required(input, "hmacEnvironment"),
    restoreGeneration: required(input, "restoreGeneration"),
    keyResolver: required(input, "keyResolver"),
  });
  let code: string;
  try {
    code = normalizeConfirmationCode(required(input, "code"));
  } catch {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE, "code");
  }
  return Object.freeze({ ...prepared, code });
}

function readNow(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
    if (!(value instanceof Date)) {
      return fail(CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE);
    }
    const timestamp = Date.prototype.getTime.call(value);
    if (!Number.isFinite(timestamp)) {
      return fail(CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE);
    }
    return new Date(timestamp);
  } catch {
    return fail(CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE);
  }
}

function auditIntent(event: ConfirmationCodeAuditEvent): ConfirmationCodeAuditIntent {
  return Object.freeze({
    subject: CONFIRMATION_CODE_AUDIT_SUBJECT,
    event,
  });
}

function rejected(): ConfirmationCodeRejected {
  return Object.freeze({
    outcome: "REJECTED",
    auditIntent: auditIntent("REJECTED"),
  });
}

function sameIdentity(
  record: ConfirmationCodeRecord,
  input: PreparedIssueInput,
): boolean {
  return (
    record.inviteId === input.inviteId &&
    record.canonicalEmail === input.canonicalEmail &&
    record.userId === input.userId &&
    record.hmacEnvironment === input.hmacEnvironment &&
    record.restoreGeneration === input.restoreGeneration
  );
}

function assertIssuedRecord(
  record: ConfirmationCodeRecord,
  input: PreparedIssueInput,
  generation: number,
  digest: string,
): ConfirmationCodeRecord {
  if (
    !sameIdentity(record, input) ||
    record.generation !== generation ||
    record.status !== "PENDING" ||
    record.attemptCount !== 0 ||
    record.consumedAt !== null ||
    record.materialDigest !== digest
  ) {
    return fail(CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE);
  }
  return record;
}

function repositoryFailure(error: unknown): never {
  if (error instanceof ConfirmationCodeLifecycleError) {
    throw error;
  }
  return fail(CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE);
}

function keyFailure(): never {
  return fail(CONFIRMATION_CODE_LIFECYCLE_KEY_UNAVAILABLE_CODE);
}

function hasTransactionCapability(
  repository: ConfirmationCodeRepositoryPort,
): repository is ConfirmationCodeTransactionalRepositoryPort {
  try {
    return typeof Reflect.get(repository, "withTransaction") === "function";
  } catch {
    return false;
  }
}

/**
 * Domain lifecycle for issuing, reissuing, comparing, and consuming codes.
 * Persistence remains behind the D0 port; D2 can bind those calls to its
 * transaction and append the returned audit intent in that same boundary.
 */
export class ConfirmationCodeLifecycle {
  private readonly now: () => Date;
  private readonly randomBytesSource: ConfirmationCodeRandomBytesSource;
  private readonly inviteLocks = new Map<string, Promise<void>>();

  constructor(
    private readonly repository: ConfirmationCodeRepositoryPort,
    options: ConfirmationCodeLifecycleOptions = {},
  ) {
    if (
      typeof repository !== "object" ||
      repository === null ||
      typeof repository.findLatest !== "function" ||
      typeof repository.issue !== "function" ||
      typeof repository.revoke !== "function" ||
      typeof repository.consume !== "function" ||
      typeof repository.recordFailedAttempt !== "function"
    ) {
      throw new ConfirmationCodeLifecycleError(
        CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE,
      );
    }
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function") ||
      (options.randomBytesSource !== undefined &&
        typeof options.randomBytesSource !== "function")
    ) {
      throw new ConfirmationCodeLifecycleError(
        CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID_CODE,
      );
    }
    this.now = options.now ?? (() => new Date());
    this.randomBytesSource = options.randomBytesSource ?? randomBytes;
  }

  async issue(
    value: ConfirmationCodeLifecycleIssueInput,
  ): Promise<IssuedConfirmationCode | ConfirmationCodeRejected> {
    const input = prepareIssueInput(value);
    return this.withInviteLock(input.inviteId, async () => {
      let latest: ConfirmationCodeRecord | null;
      try {
        latest = await this.repository.findLatest({
          projectContext: input.projectContext,
          inviteId: input.inviteId,
        });
      } catch (error: unknown) {
        return repositoryFailure(error);
      }
      if (latest !== null) {
        return rejected();
      }
      return this.issueGeneration(input, 1, "ISSUED");
    });
  }

  async reissue(
    value: ConfirmationCodeLifecycleIssueInput,
  ): Promise<IssuedConfirmationCode | ConfirmationCodeRejected> {
    const input = prepareIssueInput(value);
    return this.withInviteLock(input.inviteId, async () => {
      const repository = this.repository;
      try {
        if (!hasTransactionCapability(repository)) {
          // Reissuing without a transaction would make a failed replacement
          // issuance permanently revoke the only usable generation.
          return fail(CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE_CODE);
        }
        return await repository.withTransaction(
          (transactionRepository) =>
            this.reissueWithinRepository(input, transactionRepository),
        );
      } catch (error: unknown) {
        return repositoryFailure(error);
      }
    });
  }

  private async reissueWithinRepository(
    input: PreparedIssueInput,
    repository: ConfirmationCodeRepositoryPort,
  ): Promise<IssuedConfirmationCode | ConfirmationCodeRejected> {
    let latest: ConfirmationCodeRecord | null;
    try {
      latest = await repository.findLatest({
        projectContext: input.projectContext,
        inviteId: input.inviteId,
      });
    } catch (error: unknown) {
      return repositoryFailure(error);
    }
    if (
      latest === null ||
      !sameIdentity(latest, input) ||
      latest.generation >= CONFIRMATION_CODE_MAX_GENERATIONS
    ) {
      return rejected();
    }

    let revoked: ConfirmationCodeRecord | null;
    try {
      revoked = await repository.revoke({
        projectContext: input.projectContext,
        confirmationCodeId: latest.confirmationCodeId,
        expectedVersion: latest.version,
      });
    } catch (error: unknown) {
      return repositoryFailure(error);
    }
    if (
      revoked === null ||
      revoked.status !== "REVOKED" ||
      !sameIdentity(revoked, input) ||
      revoked.generation !== latest.generation ||
      revoked.version !== latest.version + 1
    ) {
      return rejected();
    }
    return this.issueGeneration(
      input,
      latest.generation + 1,
      "REISSUED",
      repository,
    );
  }

  async verify(
    value: ConfirmationCodeLifecycleVerifyInput,
  ): Promise<ConfirmationCodeVerificationResult> {
    const input = prepareVerifyInput(value);
    return this.withInviteLock(input.inviteId, async () => {
      let latest: ConfirmationCodeRecord | null;
      try {
        latest = await this.repository.findLatest({
          projectContext: input.projectContext,
          inviteId: input.inviteId,
        });
      } catch (error: unknown) {
        return repositoryFailure(error);
      }

      if (latest === null || !sameIdentity(latest, input)) {
        return rejected();
      }

      const now = readNow(this.now);
      if (!isConfirmationCodeUsableAt(latest, now)) {
        if (latest.status === "PENDING" && now.getTime() >= latest.expiresAt.getTime()) {
          try {
            await this.repository.expire({
              projectContext: input.projectContext,
              confirmationCodeId: latest.confirmationCodeId,
              expectedVersion: latest.version,
            });
          } catch (error: unknown) {
            return repositoryFailure(error);
          }
        }
        return rejected();
      }

      let digest: string;
      try {
        digest = deriveConfirmationCodeDigest({
          code: input.code,
          context: {
            projectId: latest.projectId,
            inviteId: latest.inviteId,
            canonicalEmail: input.canonicalEmail,
            userId: input.userId,
            generation: latest.generation,
          },
          environment: input.hmacEnvironment,
          keyResolver: input.keyResolver,
        });
        parseConfirmationCodeDigest(digest);
      } catch {
        return keyFailure();
      }

      if (digestsEqual(digest, latest.materialDigest)) {
        let consumed: ConfirmationCodeRecord | null;
        try {
          consumed = await this.repository.consume({
            projectContext: input.projectContext,
            confirmationCodeId: latest.confirmationCodeId,
            expectedVersion: latest.version,
            canonicalEmail: input.canonicalEmail,
            userId: input.userId,
            generation: latest.generation,
            materialDigest: digest,
            hmacEnvironment: input.hmacEnvironment,
          });
        } catch (error: unknown) {
          return repositoryFailure(error);
        }
        if (consumed === null) {
          return rejected();
        }
        if (
          consumed.status !== "CONSUMED" ||
          !sameIdentity(consumed, input) ||
          consumed.generation !== latest.generation ||
          consumed.attemptCount !== latest.attemptCount + 1
        ) {
          return fail(CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE);
        }
        return Object.freeze({
          outcome: "CONSUMED",
          record: consumed,
          auditIntent: auditIntent("CONSUMED"),
        });
      }

      let failed: ConfirmationCodeRecord | null;
      try {
        // The repository uses this trusted persisted digest as the row match
        // while the lifecycle performs the code comparison above.
        failed = await this.repository.recordFailedAttempt({
          projectContext: input.projectContext,
          confirmationCodeId: latest.confirmationCodeId,
          expectedVersion: latest.version,
          canonicalEmail: input.canonicalEmail,
          userId: input.userId,
          generation: latest.generation,
          materialDigest: latest.materialDigest,
          hmacEnvironment: input.hmacEnvironment,
        });
      } catch (error: unknown) {
        return repositoryFailure(error);
      }
      if (failed === null) {
        return rejected();
      }
      if (failed.status === "EXHAUSTED") {
        return Object.freeze({
          outcome: "EXHAUSTED",
          record: failed,
          auditIntent: auditIntent("EXHAUSTED"),
        });
      }
      if (failed.status !== "PENDING") {
        return fail(CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE);
      }
      return Object.freeze({
        outcome: "REJECTED",
        auditIntent: auditIntent("REJECTED"),
      });
    });
  }

  private async issueGeneration(
    input: PreparedIssueInput,
    generation: number,
    outcome: "ISSUED" | "REISSUED",
    repository: ConfirmationCodeRepositoryPort = this.repository,
  ): Promise<IssuedConfirmationCode> {
    const code = generateConfirmationCode(this.randomBytesSource);
    let digest: string;
    try {
      digest = deriveConfirmationCodeDigest({
        code,
        context: {
          projectId: requireProjectContext(input.projectContext).projectId,
          inviteId: input.inviteId,
          canonicalEmail: input.canonicalEmail,
          userId: input.userId,
          generation,
        },
        environment: input.hmacEnvironment,
        keyResolver: input.keyResolver,
      });
      parseConfirmationCodeDigest(digest);
    } catch {
      return keyFailure();
    }

    let record: ConfirmationCodeRecord;
    try {
      record = await repository.issue({
        projectContext: input.projectContext,
        inviteId: input.inviteId,
        canonicalEmail: input.canonicalEmail,
        userId: input.userId,
        generation,
        materialDigest: digest,
        hmacEnvironment: input.hmacEnvironment,
        restoreGeneration: input.restoreGeneration,
      });
    } catch (error: unknown) {
      return repositoryFailure(error);
    }

    return Object.freeze({
      outcome,
      code,
      record: assertIssuedRecord(record, input, generation, digest),
      auditIntent: auditIntent(outcome),
    });
  }

  private async withInviteLock<T>(
    inviteId: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous = this.inviteLocks.get(inviteId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.inviteLocks.set(inviteId, current);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (this.inviteLocks.get(inviteId) === current) {
        this.inviteLocks.delete(inviteId);
      }
    }
  }
}

export function createConfirmationCodeLifecycle(
  repository: ConfirmationCodeRepositoryPort,
  options: ConfirmationCodeLifecycleOptions = {},
): ConfirmationCodeLifecycle {
  return new ConfirmationCodeLifecycle(repository, options);
}

import type { Prisma, PrismaClient } from "@prisma/client";

import type {
  ConfirmationCodeVerificationDecision,
  ConfirmationCodeVerificationPort,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import {
  CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
  CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE,
  CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE,
  CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE,
  CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE,
  ConfirmationCodeVerificationPortError,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import type { InviteAuditAppendPort } from "@/src/control-server/audit/audit-event-contract.js";
import {
  parseInviteId,
  parseInviteRole,
  parseInviteStatus,
  parseInviteTokenHash,
  type InviteRecord,
} from "@/src/control-server/invite/invite-contract.js";
import {
  createTransactionBoundInviteRepository,
  InviteRepositoryError,
  type InviteRepositoryOptions,
  type InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";
import type { ProjectContext } from "@/src/control-server/persistence/project-context.js";
import type {
  MembershipCreateInput,
  MembershipRecord,
} from "@/src/control-server/persistence/membership-repository.js";
import { parseProjectId } from "@/src/awop-protocol/contracts";
import {
  createInviteAcceptanceInputParser,
} from "./invite-acceptance-input.js";
import { createInviteAcceptanceMapping } from "./invite-acceptance-mapping.js";

export const INVITE_ACCEPTANCE_ACCEPTED_OUTCOME = "ACCEPTED" as const;
export const INVITE_ACCEPTANCE_DENIED_OUTCOME = "DENIED" as const;

export const INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE =
  "INVITE_ACCEPTANCE_CONFIGURATION_INVALID" as const;
export const INVITE_ACCEPTANCE_INPUT_INVALID_CODE =
  "INVITE_ACCEPTANCE_INPUT_INVALID" as const;
export const INVITE_ACCEPTANCE_INVARIANT_VIOLATION_CODE =
  "INVITE_ACCEPTANCE_INVARIANT_VIOLATION" as const;
export const INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE =
  "INVITE_ACCEPTANCE_PERSISTENCE_FAILED" as const;
export const INVITE_ACCEPTANCE_VERIFICATION_FAILED_CODE =
  "INVITE_ACCEPTANCE_VERIFICATION_FAILED" as const;
export const INVITE_ACCEPTANCE_MEMBERSHIP_FAILED_CODE =
  "INVITE_ACCEPTANCE_MEMBERSHIP_FAILED" as const;
export const INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE =
  "INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED" as const;
export const INVITE_ACCEPTANCE_CONFLICT_CODE =
  "INVITE_ACCEPTANCE_CONFLICT" as const;

export type InviteAcceptanceErrorCode =
  | typeof INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE
  | typeof INVITE_ACCEPTANCE_INPUT_INVALID_CODE
  | typeof INVITE_ACCEPTANCE_INVARIANT_VIOLATION_CODE
  | typeof INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE
  | typeof INVITE_ACCEPTANCE_VERIFICATION_FAILED_CODE
  | typeof INVITE_ACCEPTANCE_MEMBERSHIP_FAILED_CODE
  | typeof INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE
  | typeof INVITE_ACCEPTANCE_CONFLICT_CODE;

export type InviteAcceptanceField =
  | "projectContext"
  | "inviteId"
  | "tokenHash"
  | "session"
  | "code";

const ERROR_MESSAGES: Readonly<Record<InviteAcceptanceErrorCode, string>> = {
  [INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE]:
    "Invite acceptance configuration is invalid.",
  [INVITE_ACCEPTANCE_INPUT_INVALID_CODE]: "Invalid Invite acceptance input.",
  [INVITE_ACCEPTANCE_INVARIANT_VIOLATION_CODE]:
    "Invite acceptance invariant violated.",
  [INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE]:
    "Invite acceptance persistence failed.",
  [INVITE_ACCEPTANCE_VERIFICATION_FAILED_CODE]:
    "Invite verification failed.",
  [INVITE_ACCEPTANCE_MEMBERSHIP_FAILED_CODE]:
    "Invite membership creation failed.",
  [INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE]:
    "Invite acceptance audit append failed.",
  [INVITE_ACCEPTANCE_CONFLICT_CODE]: "Invite acceptance conflicted.",
};

/** Acceptance errors never include a Token, Code, Email, or database detail. */
export class InviteAcceptanceError extends Error {
  constructor(
    readonly code: InviteAcceptanceErrorCode,
    readonly field?: InviteAcceptanceField,
  ) {
    super(
      code === INVITE_ACCEPTANCE_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Invite acceptance input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.name = "InviteAcceptanceError";
  }
}

export type InviteAcceptanceSession = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

export type InviteAcceptanceInput = Readonly<{
  /** A server-issued ProjectContext; a raw Project ID is not accepted. */
  projectContext: unknown;
  inviteId: unknown;
  /** A digest produced before entering this Domain boundary. */
  tokenHash: unknown;
  /** An authenticated Application Session projection, never an OAuth token. */
  session: unknown;
  /** The transient browser Code; it is never returned or persisted here. */
  code: unknown;
}>;

export type InviteAcceptanceValue = Readonly<{
  inviteId: string;
  projectId: string;
  userId: string;
  roleKey: InviteRecord["roleKey"];
  membershipStatus: "ACTIVE";
  confirmationGeneration: number;
}>;

export type InviteAcceptanceAccepted = Readonly<{
  outcome: typeof INVITE_ACCEPTANCE_ACCEPTED_OUTCOME;
  value: InviteAcceptanceValue;
}>;

export type InviteAcceptanceDenied = Readonly<{
  outcome: typeof INVITE_ACCEPTANCE_DENIED_OUTCOME;
}>;

export type InviteAcceptanceDecision =
  | InviteAcceptanceAccepted
  | InviteAcceptanceDenied;

/**
 * AWOP-02-03 owns the implementation of this caller-transaction Port. The
 * acceptance transaction only supplies the already validated Membership
 * create contract; it never inserts Membership rows directly.
 */
export interface InviteAcceptanceMembershipPort {
  create(
    transaction: Prisma.TransactionClient,
    input: MembershipCreateInput,
  ): PromiseLike<MembershipRecord>;
}

/**
 * The issuer check is deliberately transaction-bound. A caller may provide
 * the AWOP-02-03 authorization adapter; the default performs the same
 * canonical Membership read on the caller's transaction.
 */
export interface InviteAcceptanceIssuerAuthorizationPort {
  isCurrentProjectAdmin(
    transaction: Prisma.TransactionClient,
    input: Readonly<{
      projectContext: ProjectContext;
      userId: string;
    }>,
  ): PromiseLike<boolean>;
}

export type InviteAcceptanceTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

export type InviteAcceptanceTransactionRunner = <T>(
  operation: InviteAcceptanceTransactionOperation<T>,
  options?: Readonly<{
    isolationLevel?: Prisma.TransactionIsolationLevel;
  }>,
) => Promise<T>;

export type InviteAcceptanceRepositoryFactory = (
  transaction: Prisma.TransactionClient,
  options: InviteRepositoryOptions,
) => InviteRepositoryPort;

export type InviteAcceptanceVerificationPort = Pick<
  ConfirmationCodeVerificationPort,
  "verify"
>;

export type InviteAcceptanceOptions = Readonly<{
  confirmationCodeVerificationPort: InviteAcceptanceVerificationPort;
  membershipPort: InviteAcceptanceMembershipPort;
  auditAppendPort: InviteAuditAppendPort;
  issuerAuthorizationPort?: InviteAcceptanceIssuerAuthorizationPort;
  repositoryFactory?: InviteAcceptanceRepositoryFactory;
  transactionRunner?: InviteAcceptanceTransactionRunner;
  now?: () => Date;
}>;

type TransactionContext = Readonly<{
  now: Date;
  repository: InviteRepositoryPort;
}>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const DENIED_RESULT: InviteAcceptanceDenied = Object.freeze({
  outcome: INVITE_ACCEPTANCE_DENIED_OUTCOME,
});

function failInput(field?: InviteAcceptanceField): never {
  throw new InviteAcceptanceError(
    INVITE_ACCEPTANCE_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new InviteAcceptanceError(
    INVITE_ACCEPTANCE_INVARIANT_VIOLATION_CODE,
  );
}

const { prepareInput, readNow } = createInviteAcceptanceInputParser({
  input: failInput,
  invariant: failInvariant,
});

const {
  validateInviteRecord,
  inviteContextFromRecord,
  sessionForVerification,
  isConsumedResult,
  validateConsumedResult,
  membershipRecordIsValid,
  toMembershipGeneration,
  inviteAcceptanceAuditInput,
  constantTimeEqual,
} = createInviteAcceptanceMapping({ invariant: failInvariant });

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

async function defaultIsCurrentProjectAdmin(
  transaction: Prisma.TransactionClient,
  input: Readonly<{
    projectContext: ProjectContext;
    userId: string;
  }>,
): Promise<boolean> {
  const membership = await transaction.membership.findUnique({
    where: {
      projectId_userId: {
        projectId: input.projectContext.projectId,
        userId: input.userId,
      },
    },
    select: {
      projectId: true,
      userId: true,
      roleKey: true,
      status: true,
      leftAt: true,
    },
  });

  return (
    membership !== null &&
    membership.projectId === input.projectContext.projectId &&
    membership.userId === input.userId &&
    membership.roleKey === "PROJECT_ADMIN" &&
    membership.status === "ACTIVE" &&
    membership.leftAt === null
  );
}

function isTransactionConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    return Reflect.get(error, "code") === "P2034";
  } catch {
    return false;
  }
}

function isConfigurationObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOptions(options: InviteAcceptanceOptions): {
  confirmationCodeVerificationPort: InviteAcceptanceVerificationPort;
  membershipPort: InviteAcceptanceMembershipPort;
  auditAppendPort: InviteAuditAppendPort;
  issuerAuthorizationPort: InviteAcceptanceIssuerAuthorizationPort;
  repositoryFactory: InviteAcceptanceRepositoryFactory;
  transactionRunner?: InviteAcceptanceTransactionRunner;
  now: () => Date;
} {
  if (!isConfigurationObject(options)) {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }

  if (
    typeof options.confirmationCodeVerificationPort?.verify !== "function" ||
    typeof options.membershipPort?.create !== "function" ||
    typeof options.auditAppendPort?.append !== "function"
  ) {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }
  if (
    options.issuerAuthorizationPort !== undefined &&
    typeof options.issuerAuthorizationPort.isCurrentProjectAdmin !== "function"
  ) {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }
  if (
    options.repositoryFactory !== undefined &&
    typeof options.repositoryFactory !== "function"
  ) {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }
  if (
    options.transactionRunner !== undefined &&
    typeof options.transactionRunner !== "function"
  ) {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }
  if (options.now !== undefined && typeof options.now !== "function") {
    throw new InviteAcceptanceError(
      INVITE_ACCEPTANCE_CONFIGURATION_INVALID_CODE,
    );
  }

  const repositoryFactory =
    options.repositoryFactory ?? createTransactionBoundInviteRepository;

  return {
    confirmationCodeVerificationPort: options.confirmationCodeVerificationPort,
    membershipPort: options.membershipPort,
    auditAppendPort: options.auditAppendPort,
    issuerAuthorizationPort:
      options.issuerAuthorizationPort ?? {
        isCurrentProjectAdmin: defaultIsCurrentProjectAdmin,
      },
    repositoryFactory,
    transactionRunner: options.transactionRunner,
    now: options.now ?? (() => new Date()),
  };
}

function verificationFailure(error: unknown): never {
  if (error instanceof InviteAcceptanceError) throw error;
  if (error instanceof ConfirmationCodeVerificationPortError) {
    switch (error.code) {
      case CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE:
      case CONFIRMATION_CODE_VERIFICATION_PORT_KEY_UNAVAILABLE_CODE:
      case CONFIRMATION_CODE_VERIFICATION_PORT_STORE_UNAVAILABLE_CODE:
      case CONFIRMATION_CODE_VERIFICATION_PORT_INVARIANT_VIOLATION_CODE:
      case CONFIRMATION_CODE_VERIFICATION_PORT_INPUT_INVALID_CODE:
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_VERIFICATION_FAILED_CODE,
        );
    }
  }
  throw new InviteAcceptanceError(INVITE_ACCEPTANCE_VERIFICATION_FAILED_CODE);
}

export class InviteAcceptanceTransaction {
  private readonly confirmationCodeVerificationPort: InviteAcceptanceVerificationPort;
  private readonly membershipPort: InviteAcceptanceMembershipPort;
  private readonly auditAppendPort: InviteAuditAppendPort;
  private readonly issuerAuthorizationPort: InviteAcceptanceIssuerAuthorizationPort;
  private readonly repositoryFactory: InviteAcceptanceRepositoryFactory;
  private readonly transactionRunner: InviteAcceptanceTransactionRunner;
  private readonly now: () => Date;

  constructor(
    private readonly client: PrismaClient,
    options: InviteAcceptanceOptions,
  ) {
    const parsed = parseOptions(options);
    this.confirmationCodeVerificationPort =
      parsed.confirmationCodeVerificationPort;
    this.membershipPort = parsed.membershipPort;
    this.auditAppendPort = parsed.auditAppendPort;
    this.issuerAuthorizationPort = parsed.issuerAuthorizationPort;
    this.repositoryFactory = parsed.repositoryFactory;
    this.transactionRunner =
      parsed.transactionRunner ??
      (<T>(
        operation: InviteAcceptanceTransactionOperation<T>,
        transactionOptions?: Readonly<{
          isolationLevel?: Prisma.TransactionIsolationLevel;
        }>,
      ): Promise<T> => this.client.$transaction(operation, transactionOptions));
    this.now = parsed.now;
  }

  async accept(input: InviteAcceptanceInput): Promise<InviteAcceptanceDecision> {
    const prepared = prepareInput(input);
    const now = readNow(this.now);
    if (
      now.getTime() >= prepared.session.idleExpiresAt.getTime() ||
      now.getTime() >= prepared.session.absoluteExpiresAt.getTime()
    ) {
      return DENIED_RESULT;
    }

    return this.runTransaction(async (transaction, context) => {
      let invite: InviteRecord | null;
      try {
        invite = await context.repository.read({
          projectContext: prepared.projectContext,
          inviteId: prepared.inviteId,
        });
      } catch (error: unknown) {
        if (error instanceof InviteAcceptanceError) throw error;
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }

      const firstCheck = validateInviteRecord(invite, prepared, now);
      if (firstCheck === null) return DENIED_RESULT;

      let issuerIsAdmin: boolean;
      try {
        issuerIsAdmin = await this.issuerAuthorizationPort.isCurrentProjectAdmin(
          transaction,
          {
            projectContext: prepared.projectContext,
            userId: firstCheck.issuerUserId,
          },
        );
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }
      if (issuerIsAdmin !== true) return DENIED_RESULT;

      let verification: ConfirmationCodeVerificationDecision;
      try {
        verification = await this.confirmationCodeVerificationPort.verify(
          transaction,
          {
            projectContext: prepared.projectContext,
            inviteContext: inviteContextFromRecord(firstCheck),
            session: sessionForVerification(prepared.session),
            code: prepared.code,
          },
        );
      } catch (error: unknown) {
        return verificationFailure(error);
      }

      if (verification.outcome === "REJECTED" || verification.outcome === "EXHAUSTED") {
        return DENIED_RESULT;
      }
      if (!isConsumedResult(verification)) return failInvariant();
      const consumed = validateConsumedResult(
        verification,
        prepared,
        firstCheck,
      );

      let currentInvite: InviteRecord | null;
      try {
        currentInvite = await context.repository.read({
          projectContext: prepared.projectContext,
          inviteId: prepared.inviteId,
        });
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }
      const finalCheck = validateInviteRecord(currentInvite, prepared, now);
      if (finalCheck === null) {
        throw new InviteAcceptanceError(INVITE_ACCEPTANCE_CONFLICT_CODE);
      }
      if (
        finalCheck.record.version !== firstCheck.record.version ||
        finalCheck.issuerUserId !== firstCheck.issuerUserId ||
        finalCheck.roleKey !== firstCheck.roleKey
      ) {
        throw new InviteAcceptanceError(INVITE_ACCEPTANCE_CONFLICT_CODE);
      }

      try {
        issuerIsAdmin = await this.issuerAuthorizationPort.isCurrentProjectAdmin(
          transaction,
          {
            projectContext: prepared.projectContext,
            userId: finalCheck.issuerUserId,
          },
        );
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }
      if (issuerIsAdmin !== true) {
        throw new InviteAcceptanceError(INVITE_ACCEPTANCE_CONFLICT_CODE);
      }

      let acceptedInvite: InviteRecord | null;
      try {
        acceptedInvite = await context.repository.accept({
          projectContext: prepared.projectContext,
          inviteId: prepared.inviteId,
          expectedVersion: finalCheck.record.version,
          tokenHash: prepared.tokenHash,
        });
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }
      if (acceptedInvite === null) {
        throw new InviteAcceptanceError(INVITE_ACCEPTANCE_CONFLICT_CODE);
      }

      let acceptedRole: InviteRecord["roleKey"];
      try {
        parseInviteId(acceptedInvite.inviteId);
        parseProjectId(acceptedInvite.projectId);
        parseInviteTokenHash(acceptedInvite.tokenHash);
        parseInviteStatus(acceptedInvite.status);
        acceptedRole = parseInviteRole(acceptedInvite.roleKey);
      } catch {
        return failInvariant();
      }
      if (
        acceptedInvite.projectId !== prepared.projectContext.projectId ||
        acceptedInvite.inviteId !== prepared.inviteId ||
        acceptedInvite.status !== "ACCEPTED" ||
        acceptedRole !== finalCheck.roleKey ||
        !constantTimeEqual(acceptedInvite.tokenHash, prepared.tokenHash)
      ) {
        return failInvariant();
      }

      const membershipRestoreGeneration = toMembershipGeneration(
        consumed.restoreGeneration,
      );
      let membership: MembershipRecord;
      try {
        membership = await this.membershipPort.create(transaction, {
          projectContext: prepared.projectContext,
          actorKind: "USER",
          actorId: consumed.userId,
          restoreGeneration: membershipRestoreGeneration,
          userId: consumed.userId,
          roleKey: acceptedRole,
          safeMetadata: Object.freeze({
            source: "invite-acceptance",
          }),
          createdAt: cloneDate(now),
        });
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_MEMBERSHIP_FAILED_CODE,
        );
      }
      if (
        !membershipRecordIsValid(
          membership,
          prepared.projectContext,
          consumed.userId,
          acceptedRole,
        )
      ) {
        return failInvariant();
      }

      try {
        await this.auditAppendPort.append(
          transaction,
          inviteAcceptanceAuditInput(
            prepared.projectContext,
            prepared.inviteId,
            consumed.userId,
            membershipRestoreGeneration,
            acceptedRole,
            now,
          ),
        );
      } catch {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE,
        );
      }

      return Object.freeze({
        outcome: INVITE_ACCEPTANCE_ACCEPTED_OUTCOME,
        value: Object.freeze({
          inviteId: prepared.inviteId,
          projectId: prepared.projectContext.projectId,
          userId: consumed.userId,
          roleKey: acceptedRole,
          membershipStatus: "ACTIVE",
          confirmationGeneration: consumed.generation,
        }),
      });
    }, now);
  }

  private async runTransaction<T>(
    operation: (
      transaction: Prisma.TransactionClient,
      context: TransactionContext,
    ) => Promise<T>,
    now: Date,
  ): Promise<T> {
    try {
      return await this.transactionRunner(
        async (transaction) => {
          const repository = this.repositoryFactory(transaction, {
            now: () => cloneDate(now),
          });
          return operation(transaction, { now, repository });
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (error instanceof InviteAcceptanceError) throw error;
      if (error instanceof InviteRepositoryError) {
        throw new InviteAcceptanceError(
          INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
        );
      }
      if (isTransactionConflict(error)) {
        throw new InviteAcceptanceError(INVITE_ACCEPTANCE_CONFLICT_CODE);
      }
      throw new InviteAcceptanceError(
        INVITE_ACCEPTANCE_PERSISTENCE_FAILED_CODE,
      );
    }
  }
}

export function createInviteAcceptanceTransaction(
  client: PrismaClient,
  options: InviteAcceptanceOptions,
): InviteAcceptanceTransaction {
  return new InviteAcceptanceTransaction(client, options);
}

export type InviteAcceptanceService = InviteAcceptanceTransaction;
export { InviteAcceptanceTransaction as InviteAcceptance };

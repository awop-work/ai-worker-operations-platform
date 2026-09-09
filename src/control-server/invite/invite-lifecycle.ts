import type { Prisma, PrismaClient } from "@prisma/client";

import {
  ProjectAuthorization,
  type ProjectAuthorizationAllowed,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import {
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import type {
  InviteAuditAppendInput,
  InviteAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  INVITE_STATUSES,
  isInviteAcceptableAt,
  normalizeInviteRecipientEmail,
  parseInviteId,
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
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
} from "@/src/awop-protocol/contracts";
import {
  createInviteLifecycleInputParser,
  isPlainRecord,
  isSafeOpaqueIdentifier,
  type PreparedAdminIssue,
  type PreparedAdminRevoke,
  type PreparedConfirmationCodeMail,
  type PreparedExpire,
  type PreparedTokenAction,
} from "./invite-lifecycle-input.js";
import { createInviteLifecycleMapping } from "./invite-lifecycle-mapping.js";
import {
  createInviteMailBoundary,
  type InviteMailBoundary,
  type InviteMailConfirmationCodeInput,
  type InviteMailInvitationInput,
  type InviteMailAdapter,
  type InviteMailDeliveryRecorder,
  type InviteUrlBuilder,
} from "./invite-mail-boundary.js";

export {
  INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
  INVITE_MAIL_DELIVERY_FAILED,
  INVITE_MAIL_DELIVERY_INVITATION,
  INVITE_MAIL_DELIVERY_SENT,
  INVITE_URL_ORIGIN,
} from "./invite-mail-boundary.js";
export type {
  InviteConfirmationCodeMailPayload,
  InviteMailAdapter,
  InviteMailDeliveryAttempt,
  InviteMailDeliveryKind,
  InviteMailDeliveryRecorder,
  InviteMailDeliveryStatus,
  InviteMailPayload,
  InviteMailPort,
  InviteUrlBuilder,
  InviteUrlInput,
} from "./invite-mail-boundary.js";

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

type TransactionContext = Readonly<{
  now: Date;
  repository: InviteRepositoryPort;
}>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const DENIED_RESULT: InviteLifecycleDenied = Object.freeze({
  outcome: INVITE_LIFECYCLE_DENIED_OUTCOME,
});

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

const lifecycleInput = createInviteLifecycleInputParser({
  input: failInput,
  invariant: failInvariant,
  tokenIssuance: () => {
    throw new InviteLifecycleError(INVITE_LIFECYCLE_TOKEN_ISSUANCE_FAILED_CODE);
  },
});

const {
  cloneView,
  accepted,
  inviteAuditInput,
  validAuthorization,
  preparedAuthorization,
} = createInviteLifecycleMapping({ invariant: failInvariant });

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function isTransactionConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  try {
    return Reflect.get(error, "code") === "P2034";
  } catch {
    return false;
  }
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
  try {
    return parseInviteId(row.inviteId);
  } catch {
    return failInvariant();
  }
}

export class InviteLifecycle {
  private readonly authorization: Pick<ProjectAuthorization, "authorize">;
  private readonly inviteRepository: InviteRepositoryPort;
  private readonly auditAppendPort: InviteAuditAppendPort;
  private readonly mailBoundary: InviteMailBoundary;
  private readonly tokenIssuer: InviteTokenIssuer;
  private readonly transactionRepositoryFactory: InviteTransactionRepositoryFactory;
  private readonly transactionRunner: InviteTransactionRunner;
  private readonly now: () => Date;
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
      typeof options.tokenIssuer?.issue !== "function"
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
    this.auditAppendPort = options.auditAppendPort;
    this.tokenIssuer = options.tokenIssuer;
    try {
      this.mailBoundary = createInviteMailBoundary({
        mailAdapter: options.mailAdapter,
        mailDeliveryRecorder: options.mailDeliveryRecorder,
        inviteUrlBuilder: options.inviteUrlBuilder,
      });
    } catch {
      throw new InviteLifecycleError(
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
    }
    this.inviteRepository =
      options.inviteRepository ?? createInviteRepository(client, { now: this.now });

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
    const tokenHash = lifecycleInput.prepareTokenRead(input);
    const record = await this.findInviteByTokenHash(tokenHash);
    return record === null ? null : cloneView(record);
  }

  async read(input: InviteLifecycleTokenReadInput): Promise<InviteView | null> {
    return this.readByTokenHash(input);
  }

  private prepareAdminIssue(input: unknown): PreparedAdminIssue {
    return lifecycleInput.prepareAdminIssue(input);
  }

  private prepareAdminRevoke(input: unknown): PreparedAdminRevoke {
    return lifecycleInput.prepareAdminRevoke(input);
  }

  private prepareConfirmationCodeMail(
    input: unknown,
  ): PreparedConfirmationCodeMail {
    return lifecycleInput.prepareConfirmationCodeMail(input);
  }

  private prepareTokenAction(input: unknown): PreparedTokenAction {
    return lifecycleInput.prepareTokenAction(
      input,
      this.systemActorId,
      this.systemRestoreGeneration,
    );
  }

  private prepareExpire(input: unknown): PreparedExpire {
    return lifecycleInput.prepareExpire(input, this.systemRestoreGeneration);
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
    return lifecycleInput.parseTokenMaterial(material);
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
      now = lifecycleInput.parseTimestamp(this.now(), "restoreGeneration");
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
      const now = lifecycleInput.parseTimestamp(this.now(), "projectContext");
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
    try {
      await this.mailBoundary.sendInvitation({
        inviteId: record.inviteId,
        recipientEmail: record.recipientEmail,
        token,
      } satisfies InviteMailInvitationInput);
    } catch {
      throw new InviteLifecycleError(INVITE_LIFECYCLE_MAIL_FAILED_CODE);
    }
  }

  private async sendConfirmationCodeMail(
    input: InviteMailConfirmationCodeInput,
  ): Promise<void> {
    try {
      await this.mailBoundary.sendConfirmationCode(input);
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

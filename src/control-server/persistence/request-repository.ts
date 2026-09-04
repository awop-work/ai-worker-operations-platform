import type { Prisma, PrismaClient } from "@prisma/client";

import {
  isRequestPersistedStatus,
  transitionRequestStatus,
  type RequestPersistedStatus,
  type RequestPreApprovalStatus,
} from "@/src/control-server/request/request-state.js";
import { updateWithExpectedVersion } from "./version-guard.js";
import {
  createRequestRepositoryInputParser,
  type PreparedTransition,
} from "./request-repository-input.js";
import { createRequestRepositoryMapping } from "./request-repository-mapping.js";

export const REQUEST_REPOSITORY_INPUT_INVALID_CODE =
  "REQUEST_REPOSITORY_INPUT_INVALID" as const;
export const REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE =
  "REQUEST_REPOSITORY_STATE_TRANSITION_INVALID" as const;
export const REQUEST_REPOSITORY_VERSION_CONFLICT_CODE =
  "REQUEST_REPOSITORY_VERSION_CONFLICT" as const;
export const REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE =
  "REQUEST_REPOSITORY_REQUEST_NOT_FOUND" as const;
export const REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "REQUEST_REPOSITORY_INVARIANT_VIOLATION" as const;

export type RequestRepositoryErrorCode =
  | typeof REQUEST_REPOSITORY_INPUT_INVALID_CODE
  | typeof REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE
  | typeof REQUEST_REPOSITORY_VERSION_CONFLICT_CODE
  | typeof REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE
  | typeof REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE;

export class RequestRepositoryError extends Error {
  constructor(
    readonly code: RequestRepositoryErrorCode,
    readonly field?: string,
  ) {
    const message =
      code === REQUEST_REPOSITORY_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Request repository input field: ${field}`
        : code === REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
          ? "Request project scope rejected."
        : code === REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE
          ? "Request state transition is not allowed."
          : code === REQUEST_REPOSITORY_VERSION_CONFLICT_CODE
            ? "Request version conflict."
            : code === REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE
              ? "Request was not found."
              : code === REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE
                ? "Request persistence invariant violated."
                : "Invalid Request repository input.";
    super(message);
    this.name = "RequestRepositoryError";
  }
}

type RequestRecordFields = Readonly<{
  projectId: string;
  requestId: string;
  requesterUserId: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type ActiveRequestRecord = RequestRecordFields &
  Readonly<{
    status: RequestPersistedStatus;
    withdrawnAt: null;
    withdrawnFromStatus: null;
  }>;

export type WithdrawnRequestRecord = RequestRecordFields &
  Readonly<{
    status: "WITHDRAWN";
    withdrawnAt: Date;
    withdrawnFromStatus: RequestPreApprovalStatus;
  }>;

export type RequestRecord = ActiveRequestRecord | WithdrawnRequestRecord;

export type ConversationMessageKind = "QUESTION" | "ANSWER";

export type ConversationMessageRecord = Readonly<{
  conversationMessageId: string;
  projectId: string;
  requestId: string;
  authorUserId: string;
  sequence: bigint;
  messageKind: ConversationMessageKind;
  body: string;
  createdAt: Date;
}>;

export type RequestCreateInput = Readonly<{
  /** A server-issued ProjectContext; a raw Project ID is not accepted. */
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  createdAt?: unknown;
}>;

export type RequestReadInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
}>;

export type RequestTransitionInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  expectedVersion: unknown;
  actor: unknown;
  toStatus: unknown;
}>;

export type RequestWithdrawInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  expectedVersion: unknown;
  actor: unknown;
}>;

export type ConversationMessageCreateInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  conversationMessageId: unknown;
  authorUserId: unknown;
  sequence: unknown;
  messageKind: unknown;
  body: unknown;
  createdAt?: unknown;
}>;

export type ConversationMessageReadInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
}>;

export type RequestRepositoryOptions = Readonly<{
  now?: () => Date;
}>;

export interface RequestRepositoryPort {
  create(input: RequestCreateInput): Promise<RequestRecord>;
  read(input: RequestReadInput): Promise<RequestRecord | null>;
  transition(input: RequestTransitionInput): Promise<RequestRecord>;
  withdraw(input: RequestWithdrawInput): Promise<WithdrawnRequestRecord>;
  appendConversationMessage(
    input: ConversationMessageCreateInput,
  ): Promise<ConversationMessageRecord>;
  listConversationMessages(
    input: ConversationMessageReadInput,
  ): Promise<readonly ConversationMessageRecord[]>;
}

function failInput(field?: string): never {
  throw new RequestRepositoryError(
    REQUEST_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new RequestRepositoryError(
    REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

function failScope(): never {
  throw new RequestRepositoryError(
    REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  );
}

function failVersionConflict(): never {
  throw new RequestRepositoryError(
    REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
  );
}

function failNotFound(): never {
  throw new RequestRepositoryError(
    REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE,
  );
}

const {
  prepareCreateInput,
  prepareReadInput,
  prepareTransitionInput,
  prepareWithdrawInput,
  prepareConversationCreateInput,
} = createRequestRepositoryInputParser({
  input: failInput,
  scope: failScope,
});

const {
  cloneDate,
  toRequestRecord,
  toConversationMessageRecord,
  requestUniqueWhere,
  conversationWhere,
  requestWhereFromMutation,
  requestDataFromMutation,
} = createRequestRepositoryMapping({ invariant: failInvariant });


type RequestTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type RequestTransactionRunner = <T>(
  operation: RequestTransactionOperation<T>,
) => Promise<T>;

export class RequestRepository implements RequestRepositoryPort {
  private readonly now: () => Date;
  private readonly runTransaction: RequestTransactionRunner;

  constructor(
    private readonly client: PrismaClient,
    options: RequestRepositoryOptions = {},
    runTransaction?: RequestTransactionRunner,
  ) {
    if (options.now !== undefined && typeof options.now !== "function") {
      throw new TypeError("Request repository now option must be a function.");
    }
    this.now = options.now ?? (() => new Date());
    this.runTransaction =
      runTransaction ??
      ((operation) => this.client.$transaction(operation));
  }

  async create(input: RequestCreateInput): Promise<RequestRecord> {
    const prepared = prepareCreateInput(input, this.now);
    return this.runTransaction(async (transaction) => {
      const created = await transaction.request.create({
        data: {
          requestId: prepared.requestId,
          projectId: prepared.projectId,
          requesterUserId: prepared.requesterUserId,
          status: "REQUEST_INTAKE",
          version: 0,
          createdAt: cloneDate(prepared.createdAt),
          updatedAt: cloneDate(prepared.createdAt),
          withdrawnAt: null,
        },
      });
      return toRequestRecord(
        created,
        prepared.projectId,
        prepared.requestId,
      );
    });
  }

  async read(input: RequestReadInput): Promise<RequestRecord | null> {
    const prepared = prepareReadInput(input);
    const row = await this.client.request.findUnique({
      where: requestUniqueWhere(prepared, prepared.requestId),
    });
    return row === null
      ? null
      : toRequestRecord(row, prepared.projectId, prepared.requestId);
  }

  async transition(input: RequestTransitionInput): Promise<RequestRecord> {
    return this.runTransition(prepareTransitionInput(input, this.now));
  }

  async withdraw(input: RequestWithdrawInput): Promise<WithdrawnRequestRecord> {
    const updated = await this.runTransition(
      prepareWithdrawInput(input, this.now),
    );
    if (updated.status !== "WITHDRAWN") return failInvariant();
    return updated;
  }

  async appendConversationMessage(
    input: ConversationMessageCreateInput,
  ): Promise<ConversationMessageRecord> {
    const prepared = prepareConversationCreateInput(input, this.now);
    return this.runTransaction(async (transaction) => {
      const request = await transaction.request.findUnique({
        where: requestUniqueWhere(prepared, prepared.requestId),
      });
      if (request === null) return failNotFound();
      toRequestRecord(request, prepared.projectId, prepared.requestId);

      const created = await transaction.conversationMessage.create({
        data: {
          conversationMessageId: prepared.conversationMessageId,
          projectId: prepared.projectId,
          requestId: prepared.requestId,
          authorUserId: prepared.authorUserId,
          sequence: prepared.sequence,
          messageKind: prepared.messageKind,
          body: prepared.body,
          createdAt: cloneDate(prepared.createdAt),
        },
      });
      return toConversationMessageRecord(
        created,
        prepared.projectId,
        prepared.requestId,
      );
    });
  }

  async listConversationMessages(
    input: ConversationMessageReadInput,
  ): Promise<readonly ConversationMessageRecord[]> {
    const prepared = prepareReadInput(input);
    const rows = await this.client.conversationMessage.findMany({
      where: conversationWhere(prepared, prepared.requestId),
      orderBy: { sequence: "asc" },
    });
    return Object.freeze(
      rows.map((row) =>
        toConversationMessageRecord(
          row,
          prepared.projectId,
          prepared.requestId,
        ),
      ),
    );
  }

  private async runTransition(
    prepared: PreparedTransition,
  ): Promise<RequestRecord> {
    return this.runTransaction(async (transaction) => {
      const current = await transaction.request.findUnique({
        where: requestUniqueWhere(prepared, prepared.requestId),
      });
      if (current === null) return failVersionConflict();

      const currentRecord = toRequestRecord(
        current,
        prepared.projectId,
        prepared.requestId,
      );
      if (currentRecord.version !== prepared.expectedVersion) {
        return failVersionConflict();
      }

      const transition = transitionRequestStatus(
        currentRecord.status,
        prepared.toStatus,
        prepared.actor,
      );
      if (transition.kind === "rejected") {
        throw new RequestRepositoryError(
          REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
        );
      }

      const currentStorageStatus =
        currentRecord.withdrawnAt === null
          ? currentRecord.status
          : currentRecord.withdrawnFromStatus;
      if (!isRequestPersistedStatus(currentStorageStatus)) {
        return failInvariant();
      }

      const guardResult = await updateWithExpectedVersion(
        async (mutation) => {
          const updated = await transaction.request.updateMany({
            where: requestWhereFromMutation(
              mutation,
              prepared,
              currentStorageStatus,
            ),
            data: requestDataFromMutation(
              mutation,
              prepared.toStatus,
              prepared.updatedAt,
            ),
          });
          return updated.count;
        },
        {
          where: {
            projectId: prepared.projectId,
            requestId: prepared.requestId,
            status: currentStorageStatus,
            withdrawnAt: null,
          },
          expectedVersion: prepared.expectedVersion,
          data:
            prepared.toStatus === "WITHDRAWN"
              ? { withdrawnAt: prepared.updatedAt }
              : { status: prepared.toStatus },
          updatedAt: prepared.updatedAt,
        },
      );
      if (guardResult.status === "rejected") return failVersionConflict();

      const updated = await transaction.request.findUnique({
        where: requestUniqueWhere(prepared, prepared.requestId),
      });
      if (updated === null) return failInvariant();
      return toRequestRecord(updated, prepared.projectId, prepared.requestId);
    });
  }
}

export function createRequestRepository(
  client: PrismaClient,
  options: RequestRepositoryOptions = {},
): RequestRepository {
  return new RequestRepository(client, options);
}

/**
 * Bind Request persistence to a caller-owned transaction. This keeps the
 * repository composable for the later API/Audit integration without allowing
 * a nested transaction to escape the caller's boundary.
 */
export function createTransactionBoundRequestRepository(
  transaction: Prisma.TransactionClient,
  options: RequestRepositoryOptions = {},
): RequestRepository {
  const runInTransaction: RequestTransactionRunner = async <T>(
    operation: RequestTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new RequestRepository(
    transaction as unknown as PrismaClient,
    options,
    runInTransaction,
  );
}

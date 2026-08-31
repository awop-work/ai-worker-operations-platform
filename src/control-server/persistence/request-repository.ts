import type {
  ConversationMessage as PrismaConversationMessage,
  Prisma,
  PrismaClient,
  Request as PrismaRequest,
} from "@prisma/client";

import {
  REQUEST_STATE_INPUT_INVALID_CODE,
  isRequestPersistedStatus,
  isRequestPreApprovalStatus,
  parseRequestActor,
  parseRequestStatus,
  transitionRequestStatus,
  type RequestActor,
  type RequestPersistedStatus,
  type RequestPreApprovalStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state.js";
import { projectScopeWhere } from "./project-context.js";
import {
  updateWithExpectedVersion,
  type VersionGuardMutation,
} from "./version-guard.js";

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

type PreparedScope = Readonly<{
  projectId: string;
}>;

type PreparedCreate = PreparedScope &
  Readonly<{
    requestId: string;
    requesterUserId: string;
    createdAt: Date;
  }>;

type PreparedRead = PreparedScope &
  Readonly<{
    requestId: string;
  }>;

type PreparedTransition = PreparedRead &
  Readonly<{
    expectedVersion: number;
    actor: RequestActor;
    toStatus: RequestStatus;
    updatedAt: Date;
  }>;

type PreparedConversationCreate = PreparedRead &
  Readonly<{
    conversationMessageId: string;
    authorUserId: string;
    sequence: bigint;
    messageKind: ConversationMessageKind;
    body: string;
    createdAt: Date;
  }>;

const MAX_DATABASE_INT = 2_147_483_647;
const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;

const CREATE_INPUT_FIELDS = new Set([
  "projectContext",
  "requestId",
  "requesterUserId",
  "createdAt",
]);
const READ_INPUT_FIELDS = new Set(["projectContext", "requestId"]);
const TRANSITION_INPUT_FIELDS = new Set([
  "projectContext",
  "requestId",
  "expectedVersion",
  "actor",
  "toStatus",
]);
const WITHDRAW_INPUT_FIELDS = new Set([
  "projectContext",
  "requestId",
  "expectedVersion",
  "actor",
]);
const CONVERSATION_CREATE_INPUT_FIELDS = new Set([
  "projectContext",
  "requestId",
  "conversationMessageId",
  "authorUserId",
  "sequence",
  "messageKind",
  "body",
  "createdAt",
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

function readOptionalInputField(
  input: Record<string, unknown>,
  field: string,
): Readonly<{ present: boolean; value?: unknown }> {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return failInput(field);
  }
  if (descriptor === undefined) return { present: false };
  if (!("value" in descriptor)) return failInput(field);
  return { present: true, value: descriptor.value };
}

function parseIdentifier(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return failInput(field);
  }

  return value;
}

function parseTimestamp(value: unknown, field: string): Date {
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

function resolveTimestamp(
  input: Record<string, unknown>,
  field: "createdAt",
  now: () => Date,
): Date {
  const provided = readOptionalInputField(input, field);
  if (provided.present) {
    return parseTimestamp(provided.value, field);
  }
  return parseTimestamp(now(), field);
}

function parseExpectedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > MAX_DATABASE_INT
  ) {
    return failInput("expectedVersion");
  }
  return value;
}

function parseSequence(value: unknown): bigint {
  if (typeof value === "bigint") {
    if (value < 0n || value > MAX_POSTGRES_BIGINT) {
      return failInput("sequence");
    }
    return value;
  }
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInput("sequence");
  }
  return BigInt(value);
}

function parseMessageKind(value: unknown): ConversationMessageKind {
  if (value === "QUESTION" || value === "ANSWER") return value;
  return failInput("messageKind");
}

function parseBody(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.includes("\u0000")
  ) {
    return failInput("body");
  }
  return value;
}

function parseActor(value: unknown): RequestActor {
  try {
    return parseRequestActor(value);
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === REQUEST_STATE_INPUT_INVALID_CODE
    ) {
      return failInput("actor");
    }
    throw error;
  }
}

function parseStatus(value: unknown): RequestStatus {
  try {
    return parseRequestStatus(value);
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === REQUEST_STATE_INPUT_INVALID_CODE
    ) {
      return failInput("toStatus");
    }
    throw error;
  }
}

function parseScope(input: Record<string, unknown>): PreparedScope {
  const projectContext = requireInputField(input, "projectContext");
  try {
    const scope = projectScopeWhere(projectContext);
    return Object.freeze({ projectId: scope.projectId });
  } catch {
    return failScope();
  }
}

function prepareCreateInput(
  input: unknown,
  now: () => Date,
): PreparedCreate {
  const value = readInput(input, CREATE_INPUT_FIELDS);
  const scope = parseScope(value);
  return Object.freeze({
    ...scope,
    requestId: parseIdentifier(
      requireInputField(value, "requestId"),
      "requestId",
    ),
    requesterUserId: parseIdentifier(
      requireInputField(value, "requesterUserId"),
      "requesterUserId",
    ),
    createdAt: resolveTimestamp(value, "createdAt", now),
  });
}

function prepareReadInput(input: unknown): PreparedRead {
  const value = readInput(input, READ_INPUT_FIELDS);
  const scope = parseScope(value);
  return Object.freeze({
    ...scope,
    requestId: parseIdentifier(
      requireInputField(value, "requestId"),
      "requestId",
    ),
  });
}

function prepareTransitionInput(
  input: unknown,
  now: () => Date,
): PreparedTransition {
  const value = readInput(input, TRANSITION_INPUT_FIELDS);
  const scope = parseScope(value);
  return Object.freeze({
    ...scope,
    requestId: parseIdentifier(
      requireInputField(value, "requestId"),
      "requestId",
    ),
    expectedVersion: parseExpectedVersion(
      requireInputField(value, "expectedVersion"),
    ),
    actor: parseActor(requireInputField(value, "actor")),
    toStatus: parseStatus(requireInputField(value, "toStatus")),
    updatedAt: parseTimestamp(now(), "updatedAt"),
  });
}

function prepareWithdrawInput(
  input: unknown,
  now: () => Date,
): PreparedTransition {
  const value = readInput(input, WITHDRAW_INPUT_FIELDS);
  const scope = parseScope(value);
  return Object.freeze({
    ...scope,
    requestId: parseIdentifier(
      requireInputField(value, "requestId"),
      "requestId",
    ),
    expectedVersion: parseExpectedVersion(
      requireInputField(value, "expectedVersion"),
    ),
    actor: parseActor(requireInputField(value, "actor")),
    toStatus: "WITHDRAWN",
    updatedAt: parseTimestamp(now(), "updatedAt"),
  });
}

function prepareConversationCreateInput(
  input: unknown,
  now: () => Date,
): PreparedConversationCreate {
  const value = readInput(input, CONVERSATION_CREATE_INPUT_FIELDS);
  const scope = parseScope(value);
  return Object.freeze({
    ...scope,
    requestId: parseIdentifier(
      requireInputField(value, "requestId"),
      "requestId",
    ),
    conversationMessageId: parseIdentifier(
      requireInputField(value, "conversationMessageId"),
      "conversationMessageId",
    ),
    authorUserId: parseIdentifier(
      requireInputField(value, "authorUserId"),
      "authorUserId",
    ),
    sequence: parseSequence(requireInputField(value, "sequence")),
    messageKind: parseMessageKind(
      requireInputField(value, "messageKind"),
    ),
    body: parseBody(requireInputField(value, "body")),
    createdAt: resolveTimestamp(value, "createdAt", now),
  });
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function assertValidDate(value: Date): void {
  if (!(value instanceof Date)) return failInvariant();
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) return failInvariant();
}

function isValidStoredIdentifier(value: unknown): value is string {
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

function toRequestRecord(
  row: PrismaRequest,
  expectedProjectId: string,
  expectedRequestId: string,
): RequestRecord {
  if (
    row.projectId !== expectedProjectId ||
    row.requestId !== expectedRequestId ||
    !isValidStoredIdentifier(row.requesterUserId) ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0 ||
    row.version > MAX_DATABASE_INT ||
    !isRequestPersistedStatus(row.status)
  ) {
    return failInvariant();
  }
  assertValidDate(row.createdAt);
  assertValidDate(row.updatedAt);

  if (row.withdrawnAt === null) {
    return Object.freeze({
      projectId: row.projectId,
      requestId: row.requestId,
      requesterUserId: row.requesterUserId,
      status: row.status,
      version: row.version,
      createdAt: cloneDate(row.createdAt),
      updatedAt: cloneDate(row.updatedAt),
      withdrawnAt: null,
      withdrawnFromStatus: null,
    });
  }

  assertValidDate(row.withdrawnAt);
  if (!isRequestPreApprovalStatus(row.status)) return failInvariant();

  return Object.freeze({
    projectId: row.projectId,
    requestId: row.requestId,
    requesterUserId: row.requesterUserId,
    status: "WITHDRAWN",
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
    withdrawnAt: cloneDate(row.withdrawnAt),
    withdrawnFromStatus: row.status,
  });
}

function toConversationMessageRecord(
  row: PrismaConversationMessage,
  expectedProjectId: string,
  expectedRequestId: string,
): ConversationMessageRecord {
  if (
    row.projectId !== expectedProjectId ||
    row.requestId !== expectedRequestId ||
    !isValidStoredIdentifier(row.conversationMessageId) ||
    !isValidStoredIdentifier(row.authorUserId) ||
    typeof row.sequence !== "bigint" ||
    row.sequence < 0n ||
    row.sequence > MAX_POSTGRES_BIGINT ||
    (row.messageKind !== "QUESTION" && row.messageKind !== "ANSWER") ||
    typeof row.body !== "string" ||
    row.body.trim().length === 0 ||
    row.body.includes("\u0000")
  ) {
    return failInvariant();
  }
  assertValidDate(row.createdAt);

  return Object.freeze({
    conversationMessageId: row.conversationMessageId,
    projectId: row.projectId,
    requestId: row.requestId,
    authorUserId: row.authorUserId,
    sequence: row.sequence,
    messageKind: row.messageKind as ConversationMessageKind,
    body: row.body,
    createdAt: cloneDate(row.createdAt),
  });
}

function requestUniqueWhere(
  scope: PreparedScope,
  requestId: string,
): Prisma.RequestWhereUniqueInput {
  return {
    projectId_requestId: {
      projectId: scope.projectId,
      requestId,
    },
  };
}

function conversationWhere(
  scope: PreparedScope,
  requestId: string,
): Prisma.ConversationMessageWhereInput {
  return {
    projectId: scope.projectId,
    requestId,
  };
}

function isVersionIncrement(value: unknown): value is { increment: 1 } {
  return (
    isPlainRecord(value) &&
    value.increment === 1 &&
    Object.keys(value).length === 1
  );
}

function requestWhereFromMutation(
  mutation: VersionGuardMutation,
  prepared: PreparedTransition,
  currentStorageStatus: RequestPersistedStatus,
): Prisma.RequestWhereInput {
  if (
    mutation.where.projectId !== prepared.projectId ||
    mutation.where.requestId !== prepared.requestId ||
    mutation.where.status !== currentStorageStatus ||
    mutation.where.withdrawnAt !== null ||
    mutation.where.version !== prepared.expectedVersion
  ) {
    return failInvariant();
  }

  return {
    projectId: prepared.projectId,
    requestId: prepared.requestId,
    status: currentStorageStatus,
    withdrawnAt: null,
    version: mutation.where.version,
  };
}

function requestDataFromMutation(
  mutation: VersionGuardMutation,
  targetStatus: RequestStatus,
  withdrawnAt: Date,
): Prisma.RequestUncheckedUpdateManyInput {
  const mutationVersion = mutation.data.version;
  const mutationUpdatedAt = mutation.data.updatedAt;
  if (
    !isVersionIncrement(mutationVersion) ||
    !(mutationUpdatedAt instanceof Date) ||
    !Number.isFinite(mutationUpdatedAt.getTime())
  ) {
    return failInvariant();
  }

  const data: Prisma.RequestUncheckedUpdateManyInput = {
    version: { increment: 1 },
    updatedAt: mutationUpdatedAt,
  };

  if (targetStatus === "WITHDRAWN") {
    if (mutation.data.status !== undefined || mutation.data.withdrawnAt !== withdrawnAt) {
      return failInvariant();
    }
    data.withdrawnAt = withdrawnAt;
    return data;
  }

  if (
    mutation.data.status !== targetStatus ||
    mutation.data.withdrawnAt !== undefined
  ) {
    return failInvariant();
  }
  data.status = targetStatus;
  return data;
}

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

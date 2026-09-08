import { createHash, randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import type { AuditEventAppendPort } from
  "@/src/control-server/audit/audit-event-contract.js";
import {
  createAuditEventAppendPort,
  createAuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import {
  isRequestPreApprovalStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  createRequestRepository,
  createTransactionBoundRequestRepository,
  RequestRepositoryError,
  REQUEST_REPOSITORY_INPUT_INVALID_CODE,
  REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE,
  REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE,
  REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
  REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
  type ConversationMessageRecord,
  type RequestRecord,
  type RequestRepositoryOptions,
  type RequestRepositoryPort,
  type WithdrawnRequestRecord,
} from "@/src/control-server/persistence/request-repository.js";
import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type PayloadDigest,
  type RestoreGeneration,
} from "@/src/shared/contracts.js";
import {
  createTransactionBoundTaskContractApprovalStore,
  TaskContractApprovalError,
  TASK_CONTRACT_APPROVAL_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE,
  TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE,
  TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE,
  TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE,
  TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE,
  TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE,
  TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE,
  type RequesterApprovalResult,
  type TaskContractApprovalStoreOptions,
  type TaskContractApprovalStorePort,
} from "@/src/control-server/persistence/task-contract-approval/store.js";
import { TaskContractVersionStoreError } from
  "@/src/control-server/persistence/task-contract-version/store.js";

export const REQUEST_API_INPUT_INVALID_CODE =
  "REQUEST_API_INPUT_INVALID" as const;
export const REQUEST_API_NOT_FOUND_CODE = "REQUEST_API_NOT_FOUND" as const;
export const REQUEST_API_VERSION_CONFLICT_CODE =
  "REQUEST_API_VERSION_CONFLICT" as const;
export const REQUEST_API_STATE_TRANSITION_INVALID_CODE =
  "REQUEST_API_STATE_TRANSITION_INVALID" as const;
export const REQUEST_API_CONFLICT_CODE = "REQUEST_API_CONFLICT" as const;
export const REQUEST_API_INVARIANT_VIOLATION_CODE =
  "REQUEST_API_INVARIANT_VIOLATION" as const;

export type RequestApiErrorCode =
  | typeof REQUEST_API_INPUT_INVALID_CODE
  | typeof REQUEST_API_NOT_FOUND_CODE
  | typeof REQUEST_API_VERSION_CONFLICT_CODE
  | typeof REQUEST_API_STATE_TRANSITION_INVALID_CODE
  | typeof REQUEST_API_CONFLICT_CODE
  | typeof REQUEST_API_INVARIANT_VIOLATION_CODE;

type RequestApiErrorField =
  | "projectContext"
  | "requestId"
  | "userId"
  | "expectedVersion"
  | "toStatus"
  | "contractVersionId"
  | "sequence"
  | "body"
  | "messageKind"
  | "conversationMessageId";

/**
 * The API exposes only stable failure classes. Database messages, IDs, and
 * request contents never cross this error boundary.
 */
export class RequestApiError extends Error {
  constructor(
    readonly code: RequestApiErrorCode,
    readonly field?: RequestApiErrorField,
  ) {
    const message =
      code === REQUEST_API_INPUT_INVALID_CODE
        ? field === undefined
          ? "Request API input is invalid."
          : `Request API input field is invalid: ${field}`
        : code === REQUEST_API_NOT_FOUND_CODE
          ? "Request was not found."
          : code === REQUEST_API_VERSION_CONFLICT_CODE
            ? "Request version conflict."
            : code === REQUEST_API_STATE_TRANSITION_INVALID_CODE
              ? "Request state transition is not allowed."
              : code === REQUEST_API_CONFLICT_CODE
                ? "Request operation conflicts with existing data."
                : "Request API invariant violated.";
    super(message);
    this.name = "RequestApiError";
  }
}

export type RequestApiCreateInput = Readonly<{
  projectContext: unknown;
  requesterUserId: unknown;
  restoreGeneration: unknown;
  requestId?: unknown;
}>;

export type RequestApiReadInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
}>;

export type RequestApiTransitionInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  restoreGeneration: unknown;
  expectedVersion: unknown;
  toStatus: unknown;
}>;

export type RequestApiWithdrawInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  restoreGeneration: unknown;
  expectedVersion: unknown;
}>;

export type RequestApiApprovalInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  restoreGeneration: unknown;
  contractVersionId: unknown;
  expectedVersion: unknown;
}>;

export type RequestApiConversationAppendInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  restoreGeneration: unknown;
  conversationMessageId?: unknown;
  sequence?: unknown;
  messageKind: unknown;
  body: unknown;
}>;

export type RequestApiConversationReadInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
}>;

export interface RequestApiPort {
  create(input: RequestApiCreateInput): Promise<RequestRecord>;
  read(input: RequestApiReadInput): Promise<RequestRecord | null>;
  transition(input: RequestApiTransitionInput): Promise<RequestRecord>;
  withdraw(input: RequestApiWithdrawInput): Promise<WithdrawnRequestRecord>;
  appendConversationMessage(
    input: RequestApiConversationAppendInput,
  ): Promise<ConversationMessageRecord>;
  listConversationMessages(
    input: RequestApiConversationReadInput,
  ): Promise<readonly ConversationMessageRecord[] | null>;
  /** Optional for pre-D1 route bridges; production RequestApi implements it. */
  approve?(input: RequestApiApprovalInput): Promise<RequesterApprovalResult>;
}

export type RequestApiOptions = Readonly<{
  now?: () => Date;
  requestIdFactory?: () => string;
  conversationMessageIdFactory?: () => string;
  auditAppendPort?: AuditEventAppendPort;
  requestRepository?: RequestRepositoryPort;
  transactionRepositoryFactory?: (
    transaction: Prisma.TransactionClient,
    options: RequestRepositoryOptions,
  ) => RequestRepositoryPort;
  approvalStoreFactory?: (
    transaction: Prisma.TransactionClient,
    options: TaskContractApprovalStoreOptions,
  ) => TaskContractApprovalStorePort;
}>;

const MAX_DATABASE_INT = 2_147_483_647;
const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;

function failInput(
  field?: RequestApiErrorField,
): never {
  throw new RequestApiError(REQUEST_API_INPUT_INVALID_CODE, field);
}

function failNotFound(): never {
  throw new RequestApiError(REQUEST_API_NOT_FOUND_CODE);
}

function failStateTransition(): never {
  throw new RequestApiError(REQUEST_API_STATE_TRANSITION_INVALID_CODE);
}

function failInvariant(): never {
  throw new RequestApiError(REQUEST_API_INVARIANT_VIOLATION_CODE);
}

function parseProjectContext(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    return failInput("projectContext");
  }
}

function parseIdentifier(
  value: unknown,
  field: "requestId" | "userId" | "contractVersionId" | "conversationMessageId",
): string {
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

function parseRestoreGenerationValue(value: unknown): RestoreGeneration {
  if (typeof value === "bigint") {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failInput();
    }
    value = Number(value);
  }

  try {
    return parseRestoreGeneration(value);
  } catch {
    return failInput();
  }
}

function parseSequence(value: unknown): bigint {
  if (typeof value === "bigint") {
    if (value < 0n || value > MAX_POSTGRES_BIGINT) {
      return failInput("sequence");
    }
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) {
      return failInput("sequence");
    }
    return BigInt(value);
  }
  if (typeof value === "string" && /^\d+$/u.test(value)) {
    try {
      const parsed = BigInt(value);
      if (parsed <= MAX_POSTGRES_BIGINT) return parsed;
    } catch {
      // Fall through to the stable input error below.
    }
  }
  return failInput("sequence");
}

function parseMessageKind(value: unknown): "QUESTION" | "ANSWER" {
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

function parseNow(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return failInvariant();
  }
  if (!(value instanceof Date)) return failInvariant();

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) return failInvariant();
  return new Date(timestamp);
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function parseStatusForAudit(value: RequestStatus): RequestStatus {
  if (value === "WITHDRAWN" || isRequestPreApprovalStatus(value)) {
    return value;
  }
  if (value === "APPROVED") return value;
  return failInvariant();
}

function auditPayloadDigest(fields: Readonly<Record<string, string | number>>): PayloadDigest {
  const canonical = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("\u001f");
  const digest = createHash("sha256").update(canonical, "utf8").digest("hex");
  try {
    return parsePayloadDigest(`sha256:${digest}`);
  } catch {
    return failInvariant();
  }
}

function auditMetadata(
  action: "CREATE" | "TRANSITION" | "WITHDRAW",
  toStatus: RequestStatus,
  fromStatus?: RequestStatus,
  expectedVersion?: number,
  resultingVersion?: number,
): Readonly<Record<string, string | number>> {
  const metadata: Record<string, string | number> = {
    requestAction: action,
    toStatus: parseStatusForAudit(toStatus),
  };
  if (fromStatus !== undefined) metadata.fromStatus = parseStatusForAudit(fromStatus);
  if (expectedVersion !== undefined) metadata.expectedVersion = expectedVersion;
  if (resultingVersion !== undefined) metadata.resultingVersion = resultingVersion;
  return Object.freeze(metadata);
}

function mapRepositoryError(error: unknown): RequestApiError | null {
  if (!(error instanceof RequestRepositoryError)) return null;

  switch (error.code) {
    case REQUEST_REPOSITORY_INPUT_INVALID_CODE:
      return new RequestApiError(REQUEST_API_INPUT_INVALID_CODE);
    case REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE:
    case REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE:
      return new RequestApiError(REQUEST_API_NOT_FOUND_CODE);
    case REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE:
      return new RequestApiError(REQUEST_API_STATE_TRANSITION_INVALID_CODE);
    case REQUEST_REPOSITORY_VERSION_CONFLICT_CODE:
      return new RequestApiError(REQUEST_API_VERSION_CONFLICT_CODE);
    case REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE:
      return new RequestApiError(REQUEST_API_INVARIANT_VIOLATION_CODE);
  }

  return null;
}

function mapApprovalError(error: unknown): RequestApiError | null {
  if (!(error instanceof TaskContractApprovalError)) return null;

  switch (error.code) {
    case TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE:
      return new RequestApiError(REQUEST_API_INPUT_INVALID_CODE);
    case TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE:
    case TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE:
    case TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE:
      return new RequestApiError(REQUEST_API_NOT_FOUND_CODE);
    case TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE:
      return new RequestApiError(REQUEST_API_VERSION_CONFLICT_CODE);
    case TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE:
      return new RequestApiError(REQUEST_API_STATE_TRANSITION_INVALID_CODE);
    case TASK_CONTRACT_APPROVAL_CONFLICT_CODE:
      return new RequestApiError(REQUEST_API_CONFLICT_CODE);
    case TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE:
    case TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE:
      return new RequestApiError(REQUEST_API_INVARIANT_VIOLATION_CODE);
  }

  return null;
}

function prismaErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

function mapMutationError(error: unknown): never {
  if (error instanceof RequestApiError) throw error;
  const mapped = mapRepositoryError(error);
  if (mapped !== null) throw mapped;
  const approvalMapped = mapApprovalError(error);
  if (approvalMapped !== null) throw approvalMapped;
  if (error instanceof TaskContractVersionStoreError) {
    throw new RequestApiError(REQUEST_API_INVARIANT_VIOLATION_CODE);
  }
  if (prismaErrorCode(error) === "P2002") {
    throw new RequestApiError(REQUEST_API_CONFLICT_CODE);
  }
  throw error;
}

function mapReadError(error: unknown): never {
  if (error instanceof RequestApiError) throw error;
  const mapped = mapRepositoryError(error);
  if (mapped !== null) throw mapped;
  throw error;
}

function isPrivateRequest(record: RequestRecord): boolean {
  return (
    record.status === "WITHDRAWN" || isRequestPreApprovalStatus(record.status)
  );
}

function assertRequesterOwnsPrivateRequest(
  record: RequestRecord | null,
  requesterUserId: string,
): RequestRecord {
  if (
    record === null ||
    record.requesterUserId !== requesterUserId ||
    !isPrivateRequest(record)
  ) {
    return failNotFound();
  }
  return record;
}

/**
 * Requester-facing orchestration over the D0 repository. The API never
 * evaluates the state table itself; transitions and optimistic locking stay
 * inside the repository. Mutations and their Audit event share one outer
 * transaction so a partial state change cannot be observed.
 */
export class RequestApi implements RequestApiPort {
  private readonly now: () => Date;
  private readonly requestIdFactory: () => string;
  private readonly conversationMessageIdFactory: () => string;
  private readonly auditAppendPort: AuditEventAppendPort;
  private readonly repository: RequestRepositoryPort;
  private readonly transactionRepositoryFactory: NonNullable<
    RequestApiOptions["transactionRepositoryFactory"]
  >;
  private readonly approvalStoreFactory: NonNullable<
    RequestApiOptions["approvalStoreFactory"]
  >;

  constructor(
    private readonly client: PrismaClient,
    options: RequestApiOptions = {},
  ) {
    if (options.now !== undefined && typeof options.now !== "function") {
      throw new TypeError("Request API now option must be a function.");
    }
    if (
      options.requestIdFactory !== undefined &&
      typeof options.requestIdFactory !== "function"
    ) {
      throw new TypeError("Request API request ID factory is invalid.");
    }
    if (
      options.conversationMessageIdFactory !== undefined &&
      typeof options.conversationMessageIdFactory !== "function"
    ) {
      throw new TypeError("Request API conversation ID factory is invalid.");
    }
    if (
      options.auditAppendPort !== undefined &&
      (typeof options.auditAppendPort !== "object" ||
        options.auditAppendPort === null ||
        typeof options.auditAppendPort.append !== "function")
    ) {
      throw new TypeError("Request API Audit append port is invalid.");
    }
    if (
      options.approvalStoreFactory !== undefined &&
      typeof options.approvalStoreFactory !== "function"
    ) {
      throw new TypeError("Request API Approval store factory is invalid.");
    }

    this.now = options.now ?? (() => new Date());
    this.requestIdFactory = options.requestIdFactory ?? randomUUID;
    this.conversationMessageIdFactory =
      options.conversationMessageIdFactory ?? randomUUID;
    this.auditAppendPort =
      options.auditAppendPort ??
      createAuditEventAppendPort(createAuditEventStore(client));
    this.repository =
      options.requestRepository ??
      createRequestRepository(client, { now: this.now });
    this.transactionRepositoryFactory =
      options.transactionRepositoryFactory ??
      ((transaction, repositoryOptions) =>
        createTransactionBoundRequestRepository(transaction, repositoryOptions));
    this.approvalStoreFactory =
      options.approvalStoreFactory ??
      ((transaction, approvalOptions) =>
        createTransactionBoundTaskContractApprovalStore(transaction, {
          ...approvalOptions,
          auditAppendPort: this.auditAppendPort,
          requestRepository: this.transactionRepositoryFactory(transaction, {
            now: this.now,
          }),
        }));
  }

  async create(input: RequestApiCreateInput): Promise<RequestRecord> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const restoreGeneration = parseRestoreGenerationValue(
      input.restoreGeneration,
    );
    const requestId = parseIdentifier(
      input.requestId === undefined
        ? this.requestIdFactory()
        : input.requestId,
      "requestId",
    );
    const createdAt = parseNow(this.now);

    try {
      return await this.runMutation(async (transaction, repository) => {
        const created = await repository.create({
          projectContext,
          requestId,
          requesterUserId,
          createdAt,
        });
        await this.appendStateAudit(transaction, {
          projectContext,
          requesterUserId,
          restoreGeneration,
          requestId,
          action: "CREATE",
          toStatus: created.status,
          resultingVersion: created.version,
          createdAt,
        });
        return created;
      });
    } catch (error: unknown) {
      return mapMutationError(error);
    }
  }

  async read(input: RequestApiReadInput): Promise<RequestRecord | null> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");

    let record: RequestRecord | null;
    try {
      record = await this.repository.read({ projectContext, requestId });
    } catch (error: unknown) {
      const mapped = mapRepositoryError(error);
      if (
        mapped?.code === REQUEST_API_NOT_FOUND_CODE ||
        mapped?.code === REQUEST_API_INPUT_INVALID_CODE
      ) {
        if (mapped.code === REQUEST_API_INPUT_INVALID_CODE) throw mapped;
        return null;
      }
      return mapReadError(error);
    }

    if (
      record === null ||
      record.requesterUserId !== requesterUserId ||
      !isPrivateRequest(record)
    ) {
      return null;
    }
    return record;
  }

  async transition(input: RequestApiTransitionInput): Promise<RequestRecord> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");
    const restoreGeneration = parseRestoreGenerationValue(
      input.restoreGeneration,
    );
    const expectedVersion = parseExpectedVersion(input.expectedVersion);

    // Return-to-clarifying remains the only non-approval transition exposed
    // by this method; APPROVED is owned by the transaction below.
    if (input.toStatus !== "CLARIFYING") return failStateTransition();

    const createdAt = parseNow(this.now);
    try {
      return await this.runMutation(async (transaction, repository) => {
        const current = await repository.read({ projectContext, requestId });
        const owned = assertRequesterOwnsPrivateRequest(
          current,
          requesterUserId,
        );
        const updated = await repository.transition({
          projectContext,
          requestId,
          expectedVersion,
          actor: "REQUESTER",
          toStatus: "CLARIFYING",
        });
        await this.appendStateAudit(transaction, {
          projectContext,
          requesterUserId,
          restoreGeneration,
          requestId,
          action: "TRANSITION",
          fromStatus: owned.status,
          toStatus: updated.status,
          expectedVersion,
          resultingVersion: updated.version,
          createdAt,
        });
        return updated;
      });
    } catch (error: unknown) {
      return mapMutationError(error);
    }
  }

  async approve(input: RequestApiApprovalInput): Promise<RequesterApprovalResult> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");
    const contractVersionId = parseIdentifier(
      input.contractVersionId,
      "contractVersionId",
    );
    const restoreGeneration = parseRestoreGenerationValue(
      input.restoreGeneration,
    );
    const expectedVersion = parseExpectedVersion(input.expectedVersion);

    try {
      return await this.client.$transaction(async (transaction) => {
        const requestRepository = this.transactionRepositoryFactory(transaction, {
          now: this.now,
        });
        const approvalStore = this.approvalStoreFactory(transaction, {
          now: this.now,
          auditAppendPort: this.auditAppendPort,
          requestRepository,
        });
        return approvalStore.approve({
          projectContext,
          requestId,
          requesterUserId,
          restoreGeneration,
          contractVersionId,
          expectedVersion,
        });
      });
    } catch (error: unknown) {
      return mapMutationError(error);
    }
  }

  async withdraw(
    input: RequestApiWithdrawInput,
  ): Promise<WithdrawnRequestRecord> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");
    const restoreGeneration = parseRestoreGenerationValue(
      input.restoreGeneration,
    );
    const expectedVersion = parseExpectedVersion(input.expectedVersion);
    const createdAt = parseNow(this.now);

    try {
      return await this.runMutation(async (transaction, repository) => {
        const current = await repository.read({ projectContext, requestId });
        const owned = assertRequesterOwnsPrivateRequest(
          current,
          requesterUserId,
        );
        const withdrawn = await repository.withdraw({
          projectContext,
          requestId,
          expectedVersion,
          actor: "REQUESTER",
        });
        await this.appendStateAudit(transaction, {
          projectContext,
          requesterUserId,
          restoreGeneration,
          requestId,
          action: "WITHDRAW",
          fromStatus: owned.status,
          toStatus: withdrawn.status,
          expectedVersion,
          resultingVersion: withdrawn.version,
          createdAt,
        });
        return withdrawn;
      });
    } catch (error: unknown) {
      return mapMutationError(error);
    }
  }

  async appendConversationMessage(
    input: RequestApiConversationAppendInput,
  ): Promise<ConversationMessageRecord> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");
    const restoreGeneration = parseRestoreGenerationValue(
      input.restoreGeneration,
    );
    // The conversation mutation itself does not currently create an Audit
    // row, but its auth-bound generation is validated at the same boundary so
    // future event attachment cannot accept an untrusted value.
    void restoreGeneration;
    const conversationMessageId = parseIdentifier(
      input.conversationMessageId === undefined
        ? this.conversationMessageIdFactory()
        : input.conversationMessageId,
      "conversationMessageId",
    );
    const messageKind = parseMessageKind(input.messageKind);
    const body = parseBody(input.body);
    const requestedSequence =
      input.sequence === undefined ? undefined : parseSequence(input.sequence);
    const createdAt = parseNow(this.now);

    try {
      return await this.runMutation(async (_transaction, repository) => {
        const current = await repository.read({ projectContext, requestId });
        const owned = assertRequesterOwnsPrivateRequest(
          current,
          requesterUserId,
        );
        if (!isRequestPreApprovalStatus(owned.status)) {
          return failStateTransition();
        }

        let sequence = requestedSequence;
        if (sequence === undefined) {
          const messages = await repository.listConversationMessages({
            projectContext,
            requestId,
          });
          const latest = messages.reduce<bigint | null>(
            (maximum, message) =>
              maximum === null || message.sequence > maximum
                ? message.sequence
                : maximum,
            null,
          );
          sequence = latest === null ? 0n : latest + 1n;
          if (sequence > MAX_POSTGRES_BIGINT) return failInput("sequence");
        }

        return repository.appendConversationMessage({
          projectContext,
          requestId,
          conversationMessageId,
          authorUserId: requesterUserId,
          sequence,
          messageKind,
          body,
          createdAt,
        });
      });
    } catch (error: unknown) {
      return mapMutationError(error);
    }
  }

  async listConversationMessages(
    input: RequestApiConversationReadInput,
  ): Promise<readonly ConversationMessageRecord[] | null> {
    const projectContext = parseProjectContext(input.projectContext);
    const requesterUserId = parseIdentifier(
      input.requesterUserId,
      "userId",
    );
    const requestId = parseIdentifier(input.requestId, "requestId");

    let record: RequestRecord | null;
    try {
      record = await this.repository.read({ projectContext, requestId });
    } catch (error: unknown) {
      const mapped = mapRepositoryError(error);
      if (mapped?.code === REQUEST_API_NOT_FOUND_CODE) return null;
      return mapReadError(error);
    }
    if (
      record === null ||
      record.requesterUserId !== requesterUserId ||
      !isPrivateRequest(record)
    ) {
      return null;
    }

    try {
      return await this.repository.listConversationMessages({
        projectContext,
        requestId,
      });
    } catch (error: unknown) {
      return mapReadError(error);
    }
  }

  private async runMutation<T>(
    operation: (
      transaction: Prisma.TransactionClient,
      repository: RequestRepositoryPort,
    ) => Promise<T>,
  ): Promise<T> {
    return this.client.$transaction(async (transaction) => {
      const repository = this.transactionRepositoryFactory(transaction, {
        now: this.now,
      });
      return operation(transaction, repository);
    });
  }

  private async appendStateAudit(
    transaction: Prisma.TransactionClient,
    input: Readonly<{
      projectContext: ProjectContext;
      requesterUserId: string;
      restoreGeneration: RestoreGeneration;
      requestId: string;
      action: "CREATE" | "TRANSITION" | "WITHDRAW";
      fromStatus?: RequestStatus;
      toStatus: RequestStatus;
      expectedVersion?: number;
      resultingVersion: number;
      createdAt: Date;
    }>,
  ): Promise<void> {
    const safeMetadata = auditMetadata(
      input.action,
      input.toStatus,
      input.fromStatus,
      input.expectedVersion,
      input.resultingVersion,
    );
    const digestFields: Record<string, string | number> = {
      action: input.action,
      requestId: input.requestId,
      toStatus: input.toStatus,
      resultingVersion: input.resultingVersion,
    };
    if (input.fromStatus !== undefined) {
      digestFields.fromStatus = input.fromStatus;
    }
    if (input.expectedVersion !== undefined) {
      digestFields.expectedVersion = input.expectedVersion;
    }

    await this.auditAppendPort.append(transaction, {
      auditEventId: randomUUID(),
      projectContext: input.projectContext,
      actorKind: "USER",
      actorId: input.requesterUserId,
      subjectKind: "REQUEST",
      subjectId: input.requestId,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: auditPayloadDigest(digestFields),
      safeMetadata,
      restoreGeneration: input.restoreGeneration,
      createdAt: cloneDate(input.createdAt),
    });
  }
}

export function createRequestApi(
  client: PrismaClient,
  options: RequestApiOptions = {},
): RequestApi {
  return new RequestApi(client, options);
}

/** Compatibility name for callers that emphasize the private API boundary. */
export { RequestApi as PrivateRequestApi };

export function createPrivateRequestApi(
  client: PrismaClient,
  options: RequestApiOptions = {},
): RequestApi {
  return createRequestApi(client, options);
}

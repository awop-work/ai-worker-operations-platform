import type {
  ConversationMessage as PrismaConversationMessage,
  Prisma,
  Request as PrismaRequest,
} from "@prisma/client";

import {
  isRequestPersistedStatus,
  isRequestPreApprovalStatus,
  type RequestPersistedStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state.js";
import type {
  ConversationMessageKind,
  ConversationMessageRecord,
  RequestRecord,
} from "./request-repository.js";
import {
  isPlainRecord,
  MAX_DATABASE_INT,
  MAX_POSTGRES_BIGINT,
  type PreparedScope,
  type PreparedTransition,
} from "./request-repository-input.js";
import type { VersionGuardMutation } from "./version-guard.js";

export type RequestRepositoryMappingFailures = Readonly<{
  invariant: () => never;
}>;

export type RequestRepositoryMapping = Readonly<{
  cloneDate(value: Date): Date;
  toRequestRecord(
    row: PrismaRequest,
    expectedProjectId: string,
    expectedRequestId: string,
  ): RequestRecord;
  toConversationMessageRecord(
    row: PrismaConversationMessage,
    expectedProjectId: string,
    expectedRequestId: string,
  ): ConversationMessageRecord;
  requestUniqueWhere(
    scope: PreparedScope,
    requestId: string,
  ): Prisma.RequestWhereUniqueInput;
  conversationWhere(
    scope: PreparedScope,
    requestId: string,
  ): Prisma.ConversationMessageWhereInput;
  requestWhereFromMutation(
    mutation: VersionGuardMutation,
    prepared: PreparedTransition,
    currentStorageStatus: RequestPersistedStatus,
  ): Prisma.RequestWhereInput;
  requestDataFromMutation(
    mutation: VersionGuardMutation,
    targetStatus: RequestStatus,
    withdrawnAt: Date,
  ): Prisma.RequestUncheckedUpdateManyInput;
}>;

export function createRequestRepositoryMapping(
  failures: RequestRepositoryMappingFailures,
): RequestRepositoryMapping {
  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function assertValidDate(value: Date): void {
    if (!(value instanceof Date)) return failures.invariant();
    let timestamp: number;
    try {
      timestamp = Date.prototype.getTime.call(value);
    } catch {
      return failures.invariant();
    }
    if (!Number.isFinite(timestamp)) return failures.invariant();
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
      return failures.invariant();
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
    if (!isRequestPreApprovalStatus(row.status)) return failures.invariant();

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
      return failures.invariant();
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
      return failures.invariant();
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
      return failures.invariant();
    }

    const data: Prisma.RequestUncheckedUpdateManyInput = {
      version: { increment: 1 },
      updatedAt: mutationUpdatedAt,
    };

    if (targetStatus === "WITHDRAWN") {
      if (
        mutation.data.status !== undefined ||
        mutation.data.withdrawnAt !== withdrawnAt
      ) {
        return failures.invariant();
      }
      data.withdrawnAt = withdrawnAt;
      return data;
    }

    if (
      mutation.data.status !== targetStatus ||
      mutation.data.withdrawnAt !== undefined
    ) {
      return failures.invariant();
    }
    data.status = targetStatus;
    return data;
  }

  return Object.freeze({
    cloneDate,
    toRequestRecord,
    toConversationMessageRecord,
    requestUniqueWhere,
    conversationWhere,
    requestWhereFromMutation,
    requestDataFromMutation,
  });
}

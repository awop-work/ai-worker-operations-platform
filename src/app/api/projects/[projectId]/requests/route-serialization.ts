import {
  isRequestPreApprovalStatus,
  isRequestStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state";
import type {
  ConversationMessageRecord,
  RequestRecord,
} from "@/src/control-server/persistence/request-repository";
import type { RequestApiError } from "@/src/control-server/request/request-api";
import {
  hasExactDataKeys,
  isFiniteDate,
  isObject,
  isPlainRecord,
  isSafeOpaqueIdentifier,
  readDataProperty,
} from "@/src/app/api/projects/[projectId]/requests/route-input";

export const REQUEST_ROUTE_ACCESS_DENIED_CODE =
  "REQUEST_ACCESS_DENIED" as const;
export const REQUEST_ROUTE_REQUEST_INVALID_CODE =
  "REQUEST_REQUEST_INVALID" as const;
export const REQUEST_ROUTE_NOT_FOUND_CODE = "REQUEST_NOT_FOUND" as const;
export const REQUEST_ROUTE_VERSION_CONFLICT_CODE =
  "REQUEST_VERSION_CONFLICT" as const;
export const REQUEST_ROUTE_STATE_CONFLICT_CODE =
  "REQUEST_STATE_CONFLICT" as const;
export const REQUEST_ROUTE_CONFLICT_CODE = "REQUEST_CONFLICT" as const;
export const REQUEST_ROUTE_UNAVAILABLE_CODE =
  "REQUEST_UNAVAILABLE" as const;
export const REQUEST_ROUTE_CSRF_REJECTED_CODE =
  "AUTH_CSRF_REJECTED" as const;

export type RequestRouteErrorCode =
  | typeof REQUEST_ROUTE_ACCESS_DENIED_CODE
  | typeof REQUEST_ROUTE_REQUEST_INVALID_CODE
  | typeof REQUEST_ROUTE_NOT_FOUND_CODE
  | typeof REQUEST_ROUTE_VERSION_CONFLICT_CODE
  | typeof REQUEST_ROUTE_STATE_CONFLICT_CODE
  | typeof REQUEST_ROUTE_CONFLICT_CODE
  | typeof REQUEST_ROUTE_UNAVAILABLE_CODE
  | typeof REQUEST_ROUTE_CSRF_REJECTED_CODE;

const ACCESS_DENIED_BODY = Object.freeze({
  error: REQUEST_ROUTE_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: REQUEST_ROUTE_REQUEST_INVALID_CODE,
});
const NOT_FOUND_BODY = Object.freeze({
  error: REQUEST_ROUTE_NOT_FOUND_CODE,
});
const VERSION_CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_VERSION_CONFLICT_CODE,
});
const STATE_CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_STATE_CONFLICT_CODE,
});
const CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_CONFLICT_CODE,
});
const UNAVAILABLE_BODY = Object.freeze({
  error: REQUEST_ROUTE_UNAVAILABLE_CODE,
});
const CSRF_REJECTED_BODY = Object.freeze({
  error: REQUEST_ROUTE_CSRF_REJECTED_CODE,
});

const MAX_DATABASE_INT = 2_147_483_647;

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

export function requestResponse(
  body: Readonly<Record<string, unknown>>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function requestErrorResponse(
  code: RequestRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case REQUEST_ROUTE_ACCESS_DENIED_CODE:
      return requestResponse(ACCESS_DENIED_BODY, status);
    case REQUEST_ROUTE_REQUEST_INVALID_CODE:
      return requestResponse(REQUEST_INVALID_BODY, status);
    case REQUEST_ROUTE_NOT_FOUND_CODE:
      return requestResponse(NOT_FOUND_BODY, status);
    case REQUEST_ROUTE_VERSION_CONFLICT_CODE:
      return requestResponse(VERSION_CONFLICT_BODY, status);
    case REQUEST_ROUTE_STATE_CONFLICT_CODE:
      return requestResponse(STATE_CONFLICT_BODY, status);
    case REQUEST_ROUTE_CONFLICT_CODE:
      return requestResponse(CONFLICT_BODY, status);
    case REQUEST_ROUTE_CSRF_REJECTED_CODE:
      return requestResponse(CSRF_REJECTED_BODY, status);
    case REQUEST_ROUTE_UNAVAILABLE_CODE:
      return requestResponse(UNAVAILABLE_BODY, status);
  }

  return requestResponse(UNAVAILABLE_BODY, 503);
}

export function requestAccessDeniedResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_ACCESS_DENIED_CODE, 403);
}

export function requestInvalidResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_REQUEST_INVALID_CODE, 400);
}

export function requestNotFoundResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_NOT_FOUND_CODE, 404);
}

export function requestVersionConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_VERSION_CONFLICT_CODE, 409);
}

export function requestStateConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_STATE_CONFLICT_CODE, 409);
}

export function requestConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_CONFLICT_CODE, 409);
}

export function requestUnavailableResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_UNAVAILABLE_CODE, 503);
}

export function requestCsrfRejectedResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_CSRF_REJECTED_CODE, 403);
}

function validVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_DATABASE_INT
  );
}

function validStatus(value: unknown): value is RequestStatus {
  return isRequestStatus(value);
}

function validRecordDate(value: unknown): value is Date {
  return isFiniteDate(value);
}

function parseRequestRecord(
  value: unknown,
  expectedProjectId: string,
): RequestRecord | null {
  if (!isPlainRecord(value)) return null;
  if (
    !hasExactDataKeys(value, [
      "projectId",
      "requestId",
      "requesterUserId",
      "version",
      "createdAt",
      "updatedAt",
      "status",
      "withdrawnAt",
      "withdrawnFromStatus",
    ])
  ) {
    return null;
  }

  const projectId = readDataProperty(value, "projectId");
  const requestId = readDataProperty(value, "requestId");
  const requesterUserId = readDataProperty(value, "requesterUserId");
  const version = readDataProperty(value, "version");
  const status = readDataProperty(value, "status");
  const withdrawnAt = readDataProperty(value, "withdrawnAt");
  const withdrawnFromStatus = readDataProperty(value, "withdrawnFromStatus");
  if (
    projectId !== expectedProjectId ||
    !isSafeOpaqueIdentifier(requestId) ||
    !isSafeOpaqueIdentifier(requesterUserId) ||
    !validVersion(version) ||
    !validStatus(status) ||
    !validRecordDate(readDataProperty(value, "createdAt")) ||
    !validRecordDate(readDataProperty(value, "updatedAt"))
  ) {
    return null;
  }

  if (status === "WITHDRAWN") {
    if (
      !validRecordDate(withdrawnAt) ||
      !isRequestPreApprovalStatus(withdrawnFromStatus)
    ) {
      return null;
    }
  } else if (withdrawnAt !== null || withdrawnFromStatus !== null) {
    return null;
  }

  return Object.freeze({
    projectId,
    requestId,
    requesterUserId,
    version,
    createdAt: cloneDate(readDataProperty(value, "createdAt") as Date),
    updatedAt: cloneDate(readDataProperty(value, "updatedAt") as Date),
    status,
    withdrawnAt:
      withdrawnAt === null ? null : cloneDate(withdrawnAt as Date),
    withdrawnFromStatus:
      withdrawnFromStatus === null
        ? null
        : (withdrawnFromStatus as Extract<
            RequestStatus,
            | "REQUEST_INTAKE"
            | "CLARIFYING"
            | "CONTRACT_DRAFT"
            | "AWAITING_REQUESTER_APPROVAL"
          >),
  }) as RequestRecord;
}

export function serializeRequestRecord(
  value: unknown,
  expectedProjectId: string,
): Readonly<Record<string, unknown>> | null {
  const record = parseRequestRecord(value, expectedProjectId);
  if (record === null) return null;
  return Object.freeze({
    projectId: record.projectId,
    requestId: record.requestId,
    requesterUserId: record.requesterUserId,
    version: record.version,
    status: record.status,
    createdAt: cloneDate(record.createdAt),
    updatedAt: cloneDate(record.updatedAt),
    withdrawnAt:
      record.withdrawnAt === null ? null : cloneDate(record.withdrawnAt),
    withdrawnFromStatus: record.withdrawnFromStatus,
  });
}

function parseConversationMessage(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): ConversationMessageRecord | null {
  if (!isPlainRecord(value)) return null;
  if (
    !hasExactDataKeys(value, [
      "conversationMessageId",
      "projectId",
      "requestId",
      "authorUserId",
      "sequence",
      "messageKind",
      "body",
      "createdAt",
    ])
  ) {
    return null;
  }

  const sequence = readDataProperty(value, "sequence");
  const messageKind = readDataProperty(value, "messageKind");
  const body = readDataProperty(value, "body");
  if (
    readDataProperty(value, "projectId") !== expectedProjectId ||
    readDataProperty(value, "requestId") !== expectedRequestId ||
    !isSafeOpaqueIdentifier(readDataProperty(value, "conversationMessageId")) ||
    !isSafeOpaqueIdentifier(readDataProperty(value, "authorUserId")) ||
    (typeof sequence !== "bigint" &&
      !(typeof sequence === "number" && Number.isSafeInteger(sequence))) ||
    (typeof sequence === "bigint" && sequence < 0n) ||
    (typeof sequence === "number" && sequence < 0) ||
    (messageKind !== "QUESTION" && messageKind !== "ANSWER") ||
    typeof body !== "string" ||
    body.trim().length === 0 ||
    body.includes("\u0000") ||
    !validRecordDate(readDataProperty(value, "createdAt"))
  ) {
    return null;
  }

  return Object.freeze({
    conversationMessageId: readDataProperty(
      value,
      "conversationMessageId",
    ) as string,
    projectId: expectedProjectId,
    requestId: expectedRequestId,
    authorUserId: readDataProperty(value, "authorUserId") as string,
    sequence:
      typeof sequence === "bigint" ? sequence : BigInt(sequence as number),
    messageKind,
    body,
    createdAt: cloneDate(readDataProperty(value, "createdAt") as Date),
  });
}

export function serializeConversationMessage(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): Readonly<Record<string, unknown>> | null {
  const message = parseConversationMessage(
    value,
    expectedProjectId,
    expectedRequestId,
  );
  if (message === null) return null;
  return Object.freeze({
    conversationMessageId: message.conversationMessageId,
    requestId: message.requestId,
    authorUserId: message.authorUserId,
    sequence: message.sequence.toString(),
    messageKind: message.messageKind,
    body: message.body,
    createdAt: cloneDate(message.createdAt),
  });
}

export function serializeConversationMessages(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): readonly Readonly<Record<string, unknown>>[] | null {
  if (!Array.isArray(value)) return null;
  const serialized: Readonly<Record<string, unknown>>[] = [];
  for (const message of value) {
    const current = serializeConversationMessage(
      message,
      expectedProjectId,
      expectedRequestId,
    );
    if (current === null) return null;
    serialized.push(current);
  }
  return Object.freeze(serialized);
}

function readErrorCode(error: unknown): string | undefined {
  if (!isObject(error)) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export function requestApiErrorResponse(error: unknown): Response {
  switch (readErrorCode(error) as RequestApiError["code"] | undefined) {
    case "REQUEST_API_INPUT_INVALID":
      return requestInvalidResponse();
    case "REQUEST_API_NOT_FOUND":
      return requestNotFoundResponse();
    case "REQUEST_API_VERSION_CONFLICT":
      return requestVersionConflictResponse();
    case "REQUEST_API_STATE_TRANSITION_INVALID":
      return requestStateConflictResponse();
    case "REQUEST_API_CONFLICT":
      return requestConflictResponse();
    case "REQUEST_API_INVARIANT_VIOLATION":
      return requestUnavailableResponse();
    default:
      return requestUnavailableResponse();
  }
}

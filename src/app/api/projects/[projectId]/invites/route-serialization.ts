import type { InviteView } from "@/src/control-server/invite/invite-lifecycle";
import { parseProjectId } from "@/src/awop-protocol/contracts";
import {
  hasExactDataKeys,
  isFiniteDate,
  isPlainRecord,
  parseInviteRole,
  parseInviteStatus,
  parseInviteId,
  normalizeInviteRecipientEmail,
  readDataProperty,
  parseInviteExpectedVersion,
  cloneDate,
} from "@/src/app/api/projects/[projectId]/invites/route-input";

export const INVITE_ROUTE_ACCESS_DENIED_CODE = "INVITE_ACCESS_DENIED" as const;
export const INVITE_ROUTE_REQUEST_INVALID_CODE =
  "INVITE_REQUEST_INVALID" as const;
export const INVITE_ROUTE_NOT_AVAILABLE_CODE =
  "INVITE_NOT_AVAILABLE" as const;
export const INVITE_ROUTE_CONFLICT_CODE = "INVITE_CONFLICT" as const;
export const INVITE_ROUTE_UNAVAILABLE_CODE = "INVITE_UNAVAILABLE" as const;
export const INVITE_ROUTE_CSRF_REJECTED_CODE = "AUTH_CSRF_REJECTED" as const;

export type InviteRouteErrorCode =
  | typeof INVITE_ROUTE_ACCESS_DENIED_CODE
  | typeof INVITE_ROUTE_REQUEST_INVALID_CODE
  | typeof INVITE_ROUTE_NOT_AVAILABLE_CODE
  | typeof INVITE_ROUTE_CONFLICT_CODE
  | typeof INVITE_ROUTE_UNAVAILABLE_CODE
  | typeof INVITE_ROUTE_CSRF_REJECTED_CODE;

const ACCESS_DENIED_BODY = Object.freeze({
  error: INVITE_ROUTE_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: INVITE_ROUTE_REQUEST_INVALID_CODE,
});
const NOT_AVAILABLE_BODY = Object.freeze({
  error: INVITE_ROUTE_NOT_AVAILABLE_CODE,
});
const CONFLICT_BODY = Object.freeze({
  error: INVITE_ROUTE_CONFLICT_CODE,
});
const UNAVAILABLE_BODY = Object.freeze({
  error: INVITE_ROUTE_UNAVAILABLE_CODE,
});
const CSRF_REJECTED_BODY = Object.freeze({
  error: INVITE_ROUTE_CSRF_REJECTED_CODE,
});

const INVITE_LIFECYCLE_INPUT_INVALID_CODE =
  "INVITE_LIFECYCLE_INPUT_INVALID" as const;
const INVITE_LIFECYCLE_CONFLICT_CODE = "INVITE_LIFECYCLE_CONFLICT" as const;

function readErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export function inviteResponse(
  body: Readonly<Record<string, unknown>>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function inviteErrorResponse(
  code: InviteRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case INVITE_ROUTE_ACCESS_DENIED_CODE:
      return inviteResponse(ACCESS_DENIED_BODY, status);
    case INVITE_ROUTE_REQUEST_INVALID_CODE:
      return inviteResponse(REQUEST_INVALID_BODY, status);
    case INVITE_ROUTE_NOT_AVAILABLE_CODE:
      return inviteResponse(NOT_AVAILABLE_BODY, status);
    case INVITE_ROUTE_CONFLICT_CODE:
      return inviteResponse(CONFLICT_BODY, status);
    case INVITE_ROUTE_CSRF_REJECTED_CODE:
      return inviteResponse(CSRF_REJECTED_BODY, status);
    case INVITE_ROUTE_UNAVAILABLE_CODE:
      return inviteResponse(UNAVAILABLE_BODY, status);
  }

  return inviteResponse(UNAVAILABLE_BODY, 503);
}

export function inviteAccessDeniedResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_ACCESS_DENIED_CODE, 403);
}

export function inviteRequestInvalidResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_REQUEST_INVALID_CODE, 400);
}

export function inviteNotAvailableResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_NOT_AVAILABLE_CODE, 404);
}

export function inviteConflictResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_CONFLICT_CODE, 409);
}

export function inviteUnavailableResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_UNAVAILABLE_CODE, 503);
}

export function inviteCsrfRejectedResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_CSRF_REJECTED_CODE, 403);
}

function parseInviteView(value: unknown): InviteView | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, [
      "inviteId",
      "recipientEmail",
      "roleKey",
      "status",
      "expiresAt",
    ])
  ) {
    return null;
  }

  try {
    const inviteId = parseInviteId(readDataProperty(value, "inviteId"));
    const recipientEmail = normalizeInviteRecipientEmail(
      readDataProperty(value, "recipientEmail"),
    );
    const roleKey = parseInviteRole(readDataProperty(value, "roleKey"));
    const status = parseInviteStatus(readDataProperty(value, "status"));
    const expiresAt = readDataProperty(value, "expiresAt");
    if (!isFiniteDate(expiresAt)) return null;
    return Object.freeze({
      inviteId,
      recipientEmail,
      roleKey,
      status,
      expiresAt: cloneDate(expiresAt),
    });
  } catch {
    return null;
  }
}

export function serializeInviteView(
  value: unknown,
): Readonly<Record<string, unknown>> | null {
  const view = parseInviteView(value);
  if (view === null) return null;
  return Object.freeze({
    inviteId: view.inviteId,
    recipientEmail: view.recipientEmail,
    roleKey: view.roleKey,
    status: view.status,
    expiresAt: cloneDate(view.expiresAt),
  });
}

export function serializeInviteAdminView(
  value: unknown,
  expectedProjectId: string,
): Readonly<Record<string, unknown>> | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, [
      "projectId",
      "inviteId",
      "recipientEmail",
      "roleKey",
      "status",
      "expiresAt",
      "version",
    ])
  ) {
    return null;
  }

  const view = parseInviteView({
    inviteId: readDataProperty(value, "inviteId"),
    recipientEmail: readDataProperty(value, "recipientEmail"),
    roleKey: readDataProperty(value, "roleKey"),
    status: readDataProperty(value, "status"),
    expiresAt: readDataProperty(value, "expiresAt"),
  });
  if (view === null) return null;

  try {
    if (
      parseProjectId(readDataProperty(value, "projectId")) !==
      expectedProjectId
    ) {
      return null;
    }
    const version = parseInviteExpectedVersion(
      readDataProperty(value, "version"),
    );
    return Object.freeze({
      inviteId: view.inviteId,
      recipientEmail: view.recipientEmail,
      roleKey: view.roleKey,
      status: view.status,
      expiresAt: cloneDate(view.expiresAt),
      version,
    });
  } catch {
    return null;
  }
}

export function inviteLifecycleErrorResponse(error: unknown): Response {
  const code = readErrorCode(error);
  if (code === INVITE_LIFECYCLE_INPUT_INVALID_CODE) {
    return inviteRequestInvalidResponse();
  }
  if (code === INVITE_LIFECYCLE_CONFLICT_CODE) {
    return inviteConflictResponse();
  }
  return inviteUnavailableResponse();
}

export { readErrorCode };

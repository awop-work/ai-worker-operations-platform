import type { ProjectRolePermissionRecord } from "@/src/control-server/authorization/role-permissions-contract";
import type {
  RolePermissionMutationDecision,
} from "@/src/control-server/authorization/role-permission-mutation";
import type { MembershipRecord } from "@/src/control-server/persistence/membership-repository";
import type {
  RolePermissionRouteDependencies,
} from "@/src/app/api/projects/[projectId]/roles/route";

export const ROLE_PERMISSION_ACCESS_DENIED_CODE =
  "ROLE_PERMISSION_ACCESS_DENIED" as const;
export const ROLE_PERMISSION_REQUEST_INVALID_CODE =
  "ROLE_PERMISSION_REQUEST_INVALID" as const;
export const ROLE_PERMISSION_VERSION_CONFLICT_CODE =
  "ROLE_PERMISSION_VERSION_CONFLICT" as const;
export const ROLE_PERMISSION_SAFETY_REJECTED_CODE =
  "ROLE_PERMISSION_SAFETY_REJECTED" as const;
export const ROLE_PERMISSION_UNAVAILABLE_CODE =
  "ROLE_PERMISSION_UNAVAILABLE" as const;

export type RolePermissionRouteErrorCode =
  | typeof ROLE_PERMISSION_ACCESS_DENIED_CODE
  | typeof ROLE_PERMISSION_REQUEST_INVALID_CODE
  | typeof ROLE_PERMISSION_VERSION_CONFLICT_CODE
  | typeof ROLE_PERMISSION_SAFETY_REJECTED_CODE
  | typeof ROLE_PERMISSION_UNAVAILABLE_CODE
  | "AUTH_CSRF_REJECTED";

const ACCESS_DENIED_BODY = Object.freeze({
  error: ROLE_PERMISSION_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: ROLE_PERMISSION_REQUEST_INVALID_CODE,
});
const VERSION_CONFLICT_BODY = Object.freeze({
  error: ROLE_PERMISSION_VERSION_CONFLICT_CODE,
});
const SAFETY_REJECTED_BODY = Object.freeze({
  error: ROLE_PERMISSION_SAFETY_REJECTED_CODE,
});
const UNAVAILABLE_BODY = Object.freeze({
  error: ROLE_PERMISSION_UNAVAILABLE_CODE,
});
const CSRF_REJECTED_BODY = Object.freeze({
  error: "AUTH_CSRF_REJECTED",
});

export function responseForError(
  code: RolePermissionRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case ROLE_PERMISSION_ACCESS_DENIED_CODE:
      return Response.json(ACCESS_DENIED_BODY, { status });
    case ROLE_PERMISSION_REQUEST_INVALID_CODE:
      return Response.json(REQUEST_INVALID_BODY, { status });
    case ROLE_PERMISSION_VERSION_CONFLICT_CODE:
      return Response.json(VERSION_CONFLICT_BODY, { status });
    case ROLE_PERMISSION_SAFETY_REJECTED_CODE:
      return Response.json(SAFETY_REJECTED_BODY, { status });
    case "AUTH_CSRF_REJECTED":
      return Response.json(CSRF_REJECTED_BODY, { status });
    case ROLE_PERMISSION_UNAVAILABLE_CODE:
      return Response.json(UNAVAILABLE_BODY, { status });
  }

  return Response.json(UNAVAILABLE_BODY, { status: 503 });
}

export function accessDeniedResponse(): Response {
  return responseForError(ROLE_PERMISSION_ACCESS_DENIED_CODE, 403);
}

export function requestInvalidResponse(): Response {
  return responseForError(ROLE_PERMISSION_REQUEST_INVALID_CODE, 400);
}

export function unavailableResponse(): Response {
  return responseForError(ROLE_PERMISSION_UNAVAILABLE_CODE, 503);
}

export function csrfRejectedResponse(): Response {
  return responseForError("AUTH_CSRF_REJECTED", 403);
}

export function readErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export function mutationResponse<T>(
  decision: RolePermissionMutationDecision<T>,
  serialize: (value: T) => Record<string, unknown>,
): Response {
  switch (decision.outcome) {
    case "ACCEPTED":
      return Response.json(serialize(decision.value), { status: 200 });
    case "DENIED":
      return accessDeniedResponse();
    case "REJECT_NO_SIDE_EFFECT":
      return decision.reason === "VERSION_CONFLICT"
        ? responseForError(ROLE_PERMISSION_VERSION_CONFLICT_CODE, 409)
        : responseForError(ROLE_PERMISSION_SAFETY_REJECTED_CODE, 409);
  }

  return unavailableResponse();
}

export function serializeMembership(
  value: MembershipRecord,
): Record<string, unknown> {
  return {
    projectId: value.projectId,
    userId: value.userId,
    roleKey: value.roleKey,
    status: value.status,
    version: value.version,
  };
}

export function serializePermission(
  value: ProjectRolePermissionRecord,
): Record<string, unknown> {
  return {
    projectId: value.projectId,
    roleKey: value.roleKey,
    operationKey: value.operationKey,
    enabled: value.enabled,
    version: value.version,
  };
}

export function mutationAuditFields(
  dependencies: RolePermissionRouteDependencies,
): Readonly<{
  createdAt: Date;
  safeMetadata: Readonly<{ source: string }>;
}> | null {
  let now: Date;
  try {
    now = dependencies.now?.() ?? new Date();
  } catch {
    return null;
  }

  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return null;

  return Object.freeze({
    createdAt: new Date(now.getTime()),
    safeMetadata: Object.freeze({ source: "role-permission-api" }),
  });
}

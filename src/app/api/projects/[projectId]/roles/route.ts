import {
  CSRF_TOKEN_HEADER_NAME,
  validateCsrfRequest,
} from "../../../../../auth/csrf.js";
import {
  parseApplicationSessionCookie,
} from "../../../../../auth/session-cookie.js";
import {
  parseProjectOperation,
  parseProjectPermissionVersion,
  parseProjectRole,
  type ProjectOperation,
  type ProjectRolePermissionRecord,
  type ProjectRole,
} from "../../../../../control-server/authorization/role-permissions-contract.js";
import { parseProjectId } from "../../../../../shared/contracts.js";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "../../../../../control-server/authorization/project-authorization.js";
import type {
  MembershipRoleMutationInput,
  ProjectPermissionMutationInput,
  RolePermissionMutationDecision,
} from "../../../../../control-server/authorization/role-permission-mutation.js";
import type { MembershipRecord } from "../../../../../control-server/persistence/membership-repository.js";

export const dynamic = "force-dynamic";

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

type RolePermissionRouteErrorCode =
  | typeof ROLE_PERMISSION_ACCESS_DENIED_CODE
  | typeof ROLE_PERMISSION_REQUEST_INVALID_CODE
  | typeof ROLE_PERMISSION_VERSION_CONFLICT_CODE
  | typeof ROLE_PERMISSION_SAFETY_REJECTED_CODE
  | typeof ROLE_PERMISSION_UNAVAILABLE_CODE
  | "AUTH_CSRF_REJECTED";

export type RolePermissionRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string }>>;
}>;

export type RolePermissionRouteDependencies = Readonly<{
  /** The auth boundary must return the Application Session projection only. */
  authenticate: (
    material: string,
  ) => Promise<ProjectAuthorizationSession | null>;
  authorize: (
    input: ProjectAuthorizationRequest,
  ) => Promise<ProjectAuthorizationDecision>;
  changeRole: (
    input: MembershipRoleMutationInput,
  ) => Promise<RolePermissionMutationDecision<MembershipRecord>>;
  changePermission: (
    input: ProjectPermissionMutationInput,
  ) => Promise<RolePermissionMutationDecision<ProjectRolePermissionRecord>>;
  allowedOrigin: string;
  now?: () => Date;
}>;

type ParsedRoleMutation = Readonly<{
  kind: "role";
  userId: string;
  roleKey: ProjectRole;
  expectedVersion: number;
}>;

type ParsedPermissionMutation = Readonly<{
  kind: "permission";
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
  enabled: boolean;
  expectedVersion: number;
}>;

type ParsedMutation = ParsedRoleMutation | ParsedPermissionMutation;

type RouteObject = Record<string, unknown>;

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

function responseForError(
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
}

function accessDeniedResponse(): Response {
  return responseForError(ROLE_PERMISSION_ACCESS_DENIED_CODE, 403);
}

function requestInvalidResponse(): Response {
  return responseForError(ROLE_PERMISSION_REQUEST_INVALID_CODE, 400);
}

function unavailableResponse(): Response {
  return responseForError(ROLE_PERMISSION_UNAVAILABLE_CODE, 503);
}

function csrfRejectedResponse(): Response {
  return responseForError("AUTH_CSRF_REJECTED", 403);
}

function isPlainRecord(value: unknown): value is RouteObject {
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

function readDataProperty(value: RouteObject, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasExactDataKeys(
  value: RouteObject,
  expectedKeys: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  if (
    keys.length !== expectedKeys.length ||
    keys.some(
      (key) => typeof key !== "string" || !expectedKeys.includes(key),
    )
  ) {
    return false;
  }

  return expectedKeys.every((key) => {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor !== undefined && "value" in descriptor;
    } catch {
      return false;
    }
  });
}

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function isValidRouteDependencies(
  value: unknown,
): value is RolePermissionRouteDependencies {
  if (!isPlainRecord(value)) return false;

  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "changeRole")) &&
    isCallable(readDataProperty(value, "changePermission")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string" &&
    (readDataProperty(value, "now") === undefined ||
      isCallable(readDataProperty(value, "now")))
  );
}

function requireRouteDependencies(
  value: RolePermissionRouteDependencies,
): RolePermissionRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Role/Permission route dependencies are invalid.");
  }

  return Object.freeze(value);
}

function readProjectIdFromParams(value: unknown): string | null {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["projectId"])) {
    return null;
  }

  try {
    return parseProjectId(readDataProperty(value, "projectId"));
  } catch {
    return null;
  }
}

async function readProjectId(
  context: RolePermissionRouteContext,
): Promise<string | null> {
  try {
    return readProjectIdFromParams(await context.params);
  } catch {
    return null;
  }
}

function readSingleQueryParameter(
  request: Request,
  name: string,
): unknown {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }

  const names = [...url.searchParams.keys()];
  if (names.some((candidate) => candidate !== name)) return null;

  const values = url.searchParams.getAll(name);
  if (values.length !== 1 || values[0] === undefined) return null;
  return values[0];
}

function parseUserId(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return null;
  }

  return value;
}

function parseMutation(value: unknown): ParsedMutation | null {
  if (!isPlainRecord(value)) return null;

  const kind = readDataProperty(value, "kind");
  try {
    if (
      kind === "role" &&
      hasExactDataKeys(value, ["kind", "userId", "roleKey", "expectedVersion"])
    ) {
      const userId = parseUserId(readDataProperty(value, "userId"));
      if (userId === null) return null;
      return Object.freeze({
        kind,
        userId,
        roleKey: parseProjectRole(readDataProperty(value, "roleKey")),
        expectedVersion: parseProjectPermissionVersion(
          readDataProperty(value, "expectedVersion"),
        ),
      });
    }

    if (
      kind === "permission" &&
      hasExactDataKeys(
        value,
        ["kind", "roleKey", "operationKey", "enabled", "expectedVersion"],
      )
    ) {
      const enabled = readDataProperty(value, "enabled");
      if (typeof enabled !== "boolean") return null;
      return Object.freeze({
        kind,
        roleKey: parseProjectRole(readDataProperty(value, "roleKey")),
        operationKey: parseProjectOperation(
          readDataProperty(value, "operationKey"),
        ),
        enabled,
        expectedVersion: parseProjectPermissionVersion(
          readDataProperty(value, "expectedVersion"),
        ),
      });
    }
  } catch {
    return null;
  }

  return null;
}

function readErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

function mutationResponse<T>(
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
}

function serializeMembership(value: MembershipRecord): Record<string, unknown> {
  return {
    projectId: value.projectId,
    userId: value.userId,
    roleKey: value.roleKey,
    status: value.status,
    version: value.version,
  };
}

function serializePermission(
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

function mutationAuditFields(
  dependencies: RolePermissionRouteDependencies,
): Readonly<{ createdAt: Date; safeMetadata: Readonly<{ source: string }> }> | null {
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

async function authenticateRequest(
  request: Request,
  dependencies: RolePermissionRouteDependencies,
): Promise<
  | Readonly<{ session: ProjectAuthorizationSession }>
  | Readonly<{ response: Response }>
> {
  let material: string | null;
  try {
    material = parseApplicationSessionCookie(request.headers.get("cookie"));
  } catch {
    return { response: accessDeniedResponse() };
  }

  if (material === null) return { response: accessDeniedResponse() };

  try {
    const session = await dependencies.authenticate(material);
    return session === null ? { response: accessDeniedResponse() } : { session };
  } catch {
    return { response: unavailableResponse() };
  }
}

function mutationIsCsrfValid(
  request: Request,
  dependencies: RolePermissionRouteDependencies,
): boolean {
  try {
    return validateCsrfRequest({
      cookieHeader: request.headers.get("cookie"),
      csrfTokenHeader: request.headers.get(CSRF_TOKEN_HEADER_NAME),
      originHeader: request.headers.get("origin"),
      allowedOrigin: dependencies.allowedOrigin,
    });
  } catch {
    return false;
  }
}

async function handleGet(
  request: Request,
  context: RolePermissionRouteContext,
  dependencies: RolePermissionRouteDependencies,
): Promise<Response> {
  const projectId = await readProjectId(context);
  if (projectId === null) return requestInvalidResponse();

  const operationValue = readSingleQueryParameter(request, "operationKey");
  let operationKey: ProjectOperation;
  try {
    operationKey = parseProjectOperation(operationValue);
  } catch {
    return requestInvalidResponse();
  }

  const authenticated = await authenticateRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  let decision: ProjectAuthorizationDecision;
  try {
    decision = await dependencies.authorize({
      session: authenticated.session,
      projectId,
      operationKey,
    });
  } catch {
    return unavailableResponse();
  }

  if (decision.outcome === "DENIED") return accessDeniedResponse();

  return Response.json({
    projectId: decision.projectId,
    roleKey: decision.roleKey,
    operationKey: decision.operationKey,
    enabled: true,
    version: decision.permissionVersion,
  });
}

async function handlePatch(
  request: Request,
  context: RolePermissionRouteContext,
  dependencies: RolePermissionRouteDependencies,
): Promise<Response> {
  const projectId = await readProjectId(context);
  if (projectId === null) return requestInvalidResponse();
  if (!mutationIsCsrfValid(request, dependencies)) return csrfRejectedResponse();

  const authenticated = await authenticateRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return requestInvalidResponse();
  }

  const mutation = parseMutation(parsedBody);
  if (mutation === null) return requestInvalidResponse();

  const auditFields = mutationAuditFields(dependencies);
  if (auditFields === null) return unavailableResponse();

  try {
    if (mutation.kind === "role") {
      const decision = await dependencies.changeRole({
        session: authenticated.session,
        projectId,
        userId: mutation.userId,
        roleKey: mutation.roleKey,
        expectedVersion: mutation.expectedVersion,
        ...auditFields,
      });
      return mutationResponse(decision, serializeMembership);
    }

    const decision = await dependencies.changePermission({
      session: authenticated.session,
      projectId,
      roleKey: mutation.roleKey,
      operationKey: mutation.operationKey,
      enabled: mutation.enabled,
      expectedVersion: mutation.expectedVersion,
      ...auditFields,
    });
    return mutationResponse(decision, serializePermission);
  } catch (error: unknown) {
    const code = readErrorCode(error);
    return code === "ROLE_PERMISSION_MUTATION_INPUT_INVALID"
      ? requestInvalidResponse()
      : unavailableResponse();
  }
}

export type RolePermissionRoute = Readonly<{
  GET: (
    request: Request,
    context: RolePermissionRouteContext,
  ) => Promise<Response>;
  PATCH: (
    request: Request,
    context: RolePermissionRouteContext,
  ) => Promise<Response>;
}>;

export function createRolePermissionRoute(
  input: RolePermissionRouteDependencies,
): RolePermissionRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: RolePermissionRouteContext) =>
      handleGet(request, context, dependencies),
    PATCH: (request: Request, context: RolePermissionRouteContext) =>
      handlePatch(request, context, dependencies),
  });
}

type ProductionRouteDependencies = Readonly<{
  rolePermission?: unknown;
  allowedOrigin?: unknown;
}>;

async function readProductionRoute(): Promise<RolePermissionRoute | null> {
  try {
    const instrumentation = await import("../../../../../instrumentation.js");
    const route = instrumentation.getAuthServerRouteDependencies() as unknown as
      ProductionRouteDependencies;
    const candidate = route.rolePermission;
    if (!isPlainRecord(candidate)) return null;

    const authenticate = readDataProperty(candidate, "authenticate");
    const authorize = readDataProperty(candidate, "authorize");
    const changeRole = readDataProperty(candidate, "changeRole");
    const changePermission = readDataProperty(candidate, "changePermission");
    const candidateAllowedOrigin = readDataProperty(candidate, "allowedOrigin");
    const allowedOrigin =
      typeof candidateAllowedOrigin === "string"
        ? candidateAllowedOrigin
        : readDataProperty(route, "allowedOrigin");
    const now = readDataProperty(candidate, "now");
    if (
      !isCallable(authenticate) ||
      !isCallable(authorize) ||
      !isCallable(changeRole) ||
      !isCallable(changePermission) ||
      typeof allowedOrigin !== "string" ||
      (now !== undefined && !isCallable(now))
    ) {
      return null;
    }

    return createRolePermissionRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          ProjectAuthorizationSession | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, candidate, [input])) as
          ProjectAuthorizationDecision,
      changeRole: async (input) =>
        (await Reflect.apply(changeRole, candidate, [input])) as
          RolePermissionMutationDecision<MembershipRecord>,
      changePermission: async (input) =>
        (await Reflect.apply(changePermission, candidate, [input])) as
          RolePermissionMutationDecision<ProjectRolePermissionRecord>,
      allowedOrigin,
      ...(now === undefined
        ? {}
        : {
            now: () =>
              Reflect.apply(now, candidate, []) as Date,
          }),
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: RolePermissionRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? unavailableResponse()
    : route.GET(request, context);
}

export async function PATCH(
  request: Request,
  context: RolePermissionRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? unavailableResponse()
    : route.PATCH(request, context);
}

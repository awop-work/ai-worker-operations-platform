import {
  CSRF_TOKEN_HEADER_NAME,
  validateCsrfRequest,
} from "@/src/auth/csrf";
import {
  parseApplicationSessionCookie,
} from "@/src/auth/session-cookie";
import {
  parseProjectOperation,
  type ProjectOperation,
  type ProjectRolePermissionRecord,
} from "@/src/control-server/authorization/role-permissions-contract";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import type {
  MembershipRoleMutationInput,
  ProjectPermissionMutationInput,
  RolePermissionMutationDecision,
} from "@/src/control-server/authorization/role-permission-mutation";
import type { MembershipRecord } from "@/src/control-server/persistence/membership-repository";
import {
  isCallable,
  isPlainRecord,
  isValidRouteDependencies,
  parseMutation,
  readDataProperty,
  readProjectId,
  readSingleQueryParameter,
} from "@/src/app/api/projects/[projectId]/roles/route-input";
import {
  accessDeniedResponse,
  csrfRejectedResponse,
  mutationAuditFields,
  mutationResponse,
  readErrorCode,
  requestInvalidResponse,
  serializeMembership,
  serializePermission,
  unavailableResponse,
} from "@/src/app/api/projects/[projectId]/roles/route-serialization";

export const dynamic = "force-dynamic";

export {
  ROLE_PERMISSION_ACCESS_DENIED_CODE,
  ROLE_PERMISSION_REQUEST_INVALID_CODE,
  ROLE_PERMISSION_SAFETY_REJECTED_CODE,
  ROLE_PERMISSION_UNAVAILABLE_CODE,
  ROLE_PERMISSION_VERSION_CONFLICT_CODE,
} from "@/src/app/api/projects/[projectId]/roles/route-serialization";
export type { RolePermissionRouteErrorCode } from "@/src/app/api/projects/[projectId]/roles/route-serialization";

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

function requireRouteDependencies(
  value: RolePermissionRouteDependencies,
): RolePermissionRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Role/Permission route dependencies are invalid.");
  }

  return Object.freeze(value);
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
    const instrumentation = await import("@/src/instrumentation");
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

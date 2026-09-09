import {
  CSRF_TOKEN_HEADER_NAME,
  validateCsrfRequest,
} from "@/src/auth/csrf";
import { parseApplicationSessionCookie } from "@/src/auth/session-cookie";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import type { ProjectOperation } from
  "@/src/control-server/authorization/role-permissions-contract";
import type { RequestRecord } from
  "@/src/control-server/persistence/request-repository";
import type { RequestApiPort } from "@/src/control-server/request/request-api";
import type { ProjectContext } from
  "@/src/control-server/persistence/project-context";
import {
  type InternalApiLimitProfile,
  type InternalApiRequest,
} from "@/src/awop-protocol/internal-api-contract";
import {
  hasExactDataKeys,
  hasProjectContextShape,
  isCallable,
  isObject,
  isPlainRecord,
  isValidSession,
  readDataProperty,
  readProjectAndRequestIdParams,
  readProjectIdParam,
  readRequestJson,
  parseCreateBody,
  sessionRestoreGenerationNumber,
  type RouteObject,
} from "@/src/app/api/projects/[projectId]/requests/route-input";
import {
  requestAccessDeniedResponse,
  requestApiErrorResponse,
  requestCsrfRejectedResponse,
  requestInvalidResponse,
  requestNotFoundResponse,
  requestResponse,
  requestUnavailableResponse,
  serializeRequestRecord,
} from "@/src/app/api/projects/[projectId]/requests/route-serialization";

export {
  REQUEST_ROUTE_ACCESS_DENIED_CODE,
  REQUEST_ROUTE_CONFLICT_CODE,
  REQUEST_ROUTE_CSRF_REJECTED_CODE,
  REQUEST_ROUTE_NOT_FOUND_CODE,
  REQUEST_ROUTE_REQUEST_INVALID_CODE,
  REQUEST_ROUTE_STATE_CONFLICT_CODE,
  REQUEST_ROUTE_UNAVAILABLE_CODE,
  REQUEST_ROUTE_VERSION_CONFLICT_CODE,
  requestAccessDeniedResponse,
  requestApiErrorResponse,
  requestConflictResponse,
  requestCsrfRejectedResponse,
  requestErrorResponse,
  requestInvalidResponse,
  requestNotFoundResponse,
  requestResponse,
  requestStateConflictResponse,
  requestUnavailableResponse,
  requestVersionConflictResponse,
  serializeConversationMessage,
  serializeConversationMessages,
  serializeRequestRecord,
} from "@/src/app/api/projects/[projectId]/requests/route-serialization";
export type { RequestRouteErrorCode } from "@/src/app/api/projects/[projectId]/requests/route-serialization";

export {
  hasExactDataKeys,
  isPlainRecord,
  readDataProperty,
  readProjectAndRequestIdParams,
  readProjectIdParam,
  readRequestJson,
  readRouteParams,
  sessionRestoreGenerationNumber,
} from "@/src/app/api/projects/[projectId]/requests/route-input";

export const dynamic = "force-dynamic";

export type RequestProjectRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string }>>;
}>;

export type RequestItemRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string; requestId: string }>>;
}>;

/** Process-owned C0 and Browser Session/Project Scope boundary for production. */
export type RequestRouteInternalApiBoundary = Readonly<{
  limitProfile: InternalApiLimitProfile;
  validateRequest: <TPayload = unknown>(
    value: unknown,
  ) => InternalApiRequest<TPayload>;
}>;

export type RequestRouteDependencies = Readonly<{
  /** The auth boundary returns only its accepted Session projection. */
  authenticate: (
    material: string,
  ) => Promise<ProjectAuthorizationSession | null>;
  /** Browser/API Project Scope authorization; route code does not own roles. */
  authorize: (
    input: ProjectAuthorizationRequest,
  ) => Promise<ProjectAuthorizationDecision>;
  requestApi: RequestApiPort;
  allowedOrigin: string;
  /** Present only when the process Composition enables the C0 route path. */
  internalApiBoundary?: RequestRouteInternalApiBoundary;
}>;

export function requestMutationHasValidCsrf(
  request: Request,
  allowedOrigin: string,
): boolean {
  try {
    return validateCsrfRequest({
      cookieHeader: request.headers.get("cookie"),
      csrfTokenHeader: request.headers.get(CSRF_TOKEN_HEADER_NAME),
      originHeader: request.headers.get("origin"),
      allowedOrigin,
    });
  } catch {
    return false;
  }
}

export async function authenticateRequest(
  request: Request,
  dependencies: Pick<RequestRouteDependencies, "authenticate">,
): Promise<
  | Readonly<{ session: ProjectAuthorizationSession }>
  | Readonly<{ response: Response }>
> {
  let material: string | null;
  try {
    material = parseApplicationSessionCookie(request.headers.get("cookie"));
  } catch {
    return { response: requestAccessDeniedResponse() };
  }
  if (material === null) return { response: requestAccessDeniedResponse() };

  try {
    const session = await dependencies.authenticate(material);
    return session !== null && isValidSession(session)
      ? { session }
      : { response: requestAccessDeniedResponse() };
  } catch {
    return { response: requestUnavailableResponse() };
  }
}

type AuthorizedProject = Readonly<{
  projectId: string;
  projectContext: ProjectContext;
}>;

type RequestRouteOperation = Extract<
  ProjectOperation,
  "PROJECT_VIEW" | "REQUEST_CREATE"
>;

async function authorizeProjectOperation(
  session: ProjectAuthorizationSession,
  projectId: string,
  authorize: RequestRouteDependencies["authorize"],
  operationKey: RequestRouteOperation,
  hideDenied: boolean,
): Promise<AuthorizedProject | Readonly<{ response: Response }>> {
  let decision: ProjectAuthorizationDecision;
  try {
    decision = await authorize({
      session,
      projectId,
      operationKey,
    });
  } catch {
    return { response: requestUnavailableResponse() };
  }

  if (decision.outcome !== "ALLOWED") {
    return {
      response: hideDenied
        ? requestNotFoundResponse()
        : requestAccessDeniedResponse(),
    };
  }

  if (
    !hasProjectContextShape(decision.projectContext) ||
    decision.projectContext.projectId !== projectId ||
    decision.projectId !== projectId ||
    decision.userId !== session.userId ||
    decision.operationKey !== operationKey ||
    !Number.isSafeInteger(decision.permissionVersion) ||
    decision.permissionVersion < 0
  ) {
    return { response: requestUnavailableResponse() };
  }

  return Object.freeze({
    projectId,
    projectContext: decision.projectContext,
  });
}

export async function authorizeRequesterProject(
  session: ProjectAuthorizationSession,
  projectId: string,
  authorize: RequestRouteDependencies["authorize"],
  hideDenied: boolean,
): Promise<AuthorizedProject | Readonly<{ response: Response }>> {
  return authorizeProjectOperation(
    session,
    projectId,
    authorize,
    "REQUEST_CREATE",
    hideDenied,
  );
}

export async function authorizeProjectViewer(
  session: ProjectAuthorizationSession,
  projectId: string,
  authorize: RequestRouteDependencies["authorize"],
  hideDenied: boolean,
): Promise<AuthorizedProject | Readonly<{ response: Response }>> {
  return authorizeProjectOperation(
    session,
    projectId,
    authorize,
    "PROJECT_VIEW",
    hideDenied,
  );
}

export async function readAuthorizedRequestTarget(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<
  | Readonly<{
      projectId: string;
      requestId: string;
      session: ProjectAuthorizationSession;
      projectContext: ProjectContext;
    }>
  | Readonly<{ response: Response }>
> {
  const target = await readProjectAndRequestIdParams(context);
  if (target === null) return { response: requestInvalidResponse() };

  const authenticated = await authenticateRequest(request, dependencies);
  if ("response" in authenticated) {
    return {
      response:
        authenticated.response.status === 503
          ? authenticated.response
          : requestNotFoundResponse(),
    };
  }

  const authorized = await authorizeProjectViewer(
    authenticated.session,
    target.projectId,
    dependencies.authorize,
    true,
  );
  if ("response" in authorized) return authorized;

  return Object.freeze({
    ...target,
    session: authenticated.session,
    projectContext: authorized.projectContext,
  });
}

export async function readAuthorizedRequesterTarget(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<
  | Readonly<{
      projectId: string;
      requestId: string;
      session: ProjectAuthorizationSession;
      projectContext: ProjectContext;
    }>
  | Readonly<{ response: Response }>
> {
  const target = await readProjectAndRequestIdParams(context);
  if (target === null) return { response: requestInvalidResponse() };

  const authenticated = await authenticateRequest(request, dependencies);
  if ("response" in authenticated) {
    return {
      response:
        authenticated.response.status === 503
          ? authenticated.response
          : requestNotFoundResponse(),
    };
  }

  const authorized = await authorizeRequesterProject(
    authenticated.session,
    target.projectId,
    dependencies.authorize,
    true,
  );
  if ("response" in authorized) return authorized;

  return Object.freeze({
    ...target,
    session: authenticated.session,
    projectContext: authorized.projectContext,
  });
}

function isValidRequestApi(value: unknown): value is RequestApiPort {
  if (!isObject(value)) return false;
  return (
    isCallable(Reflect.get(value, "create")) &&
    isCallable(Reflect.get(value, "read")) &&
    isCallable(Reflect.get(value, "transition")) &&
    isCallable(Reflect.get(value, "withdraw")) &&
    isCallable(Reflect.get(value, "appendConversationMessage")) &&
    isCallable(Reflect.get(value, "listConversationMessages"))
  );
}

export function isValidRequestRouteDependencies(
  value: unknown,
): value is RequestRouteDependencies {
  const internalApiBoundary = isObjectLike(value)
    ? readDataProperty(value, "internalApiBoundary")
    : undefined;
  return (
    isPlainRecord(value) &&
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isValidRequestApi(readDataProperty(value, "requestApi")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string" &&
    (internalApiBoundary === undefined ||
      isValidRequestRouteInternalApiBoundary(internalApiBoundary))
  );
}

export function requireRequestRouteDependencies(
  value: RequestRouteDependencies,
): RequestRouteDependencies {
  if (!isValidRequestRouteDependencies(value)) {
    throw new TypeError("Request route dependencies are invalid.");
  }
  return Object.freeze(value);
}

function isObjectLike(value: unknown): value is RouteObject {
  return isObject(value) && !Array.isArray(value);
}

function isValidInternalApiLimitProfile(
  value: unknown,
): value is InternalApiLimitProfile {
  return (
    isPlainRecord(value) &&
    hasExactDataKeys(value, ["maxPayloadBytes"]) &&
    typeof readDataProperty(value, "maxPayloadBytes") === "number" &&
    Number.isSafeInteger(readDataProperty(value, "maxPayloadBytes")) &&
    (readDataProperty(value, "maxPayloadBytes") as number) > 0
  );
}

function isValidRequestRouteInternalApiBoundary(
  value: unknown,
): value is RequestRouteInternalApiBoundary {
  return (
    isObjectLike(value) &&
    isCallable(readDataProperty(value, "validateRequest")) &&
    isValidInternalApiLimitProfile(readDataProperty(value, "limitProfile"))
  );
}

/**
 * Resolve a future Composition Root bridge without importing Prisma or
 * configuration into a route module. The process owner supplies the C0
 * validator and the Request bridge together; direct route callers retain the
 * existing non-Composition path for focused domain tests.
 */
export async function readProductionRequestRouteDependencies(): Promise<
  RequestRouteDependencies | null
> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root = instrumentation.getAuthServerRouteDependencies() as unknown;
    if (!isObjectLike(root)) return null;

    const requestRoot = readDataProperty(root, "request");
    if (!isObjectLike(requestRoot)) return null;
    const nested = readDataProperty(requestRoot, "route");
    const candidate = isObjectLike(nested) ? nested : requestRoot;
    const apiValue =
      readDataProperty(candidate, "requestApi") ??
      readDataProperty(candidate, "api");
    const requestApi = isValidRequestApi(apiValue)
      ? apiValue
      : isValidRequestApi(candidate)
        ? candidate
        : null;
    const authenticate = readDataProperty(candidate, "authenticate");
    const authorize = readDataProperty(candidate, "authorize");
    const rootAllowedOrigin = readDataProperty(root, "allowedOrigin");
    const candidateAllowedOrigin = readDataProperty(candidate, "allowedOrigin");
    const browserBoundary = readDataProperty(root, "browserBoundary");
    const allowedOrigin =
      typeof candidateAllowedOrigin === "string"
        ? candidateAllowedOrigin
        : rootAllowedOrigin;
    if (
      requestApi === null ||
      !isCallable(authenticate) ||
      !isCallable(authorize) ||
      typeof allowedOrigin !== "string" ||
      !isValidRequestRouteInternalApiBoundary(browserBoundary)
    ) {
      return null;
    }

    return createRequestRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          | ProjectAuthorizationSession
          | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, candidate, [input])) as
          ProjectAuthorizationDecision,
      requestApi,
      allowedOrigin,
      internalApiBoundary: browserBoundary,
    });
  } catch {
    return null;
  }
}

async function handlePost(
  request: Request,
  context: RequestProjectRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<Response> {
  const projectId = await readProjectIdParam(context);
  if (projectId === null) return requestInvalidResponse();
  if (!requestMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return requestCsrfRejectedResponse();
  }

  let projectContext: ProjectContext;
  let requesterUserId: string;
  let restoreGeneration: number;

  if (dependencies.internalApiBoundary !== undefined) {
    let envelope: InternalApiRequest<unknown>;
    try {
      envelope = dependencies.internalApiBoundary.validateRequest(
        await readRequestJson(request),
      );
    } catch {
      return requestInvalidResponse();
    }
    if (!parseCreateBody(envelope.payload)) {
      return requestInvalidResponse();
    }

    const authenticated = await authenticateRequest(request, dependencies);
    if ("response" in authenticated) return authenticated.response;

    const authorized = await authorizeRequesterProject(
      authenticated.session,
      projectId,
      dependencies.authorize,
      false,
    );
    if ("response" in authorized) return authorized.response;

    const sessionRestoreGeneration = sessionRestoreGenerationNumber(
      authenticated.session,
    );
    if (sessionRestoreGeneration === null) return requestUnavailableResponse();

    projectContext = authorized.projectContext;
    requesterUserId = authenticated.session.userId;
    restoreGeneration = sessionRestoreGeneration;
  } else {
    const authenticated = await authenticateRequest(request, dependencies);
    if ("response" in authenticated) return authenticated.response;

    if (!parseCreateBody(await readRequestJson(request))) {
      return requestInvalidResponse();
    }

    const authorized = await authorizeRequesterProject(
      authenticated.session,
      projectId,
      dependencies.authorize,
      false,
    );
    if ("response" in authorized) return authorized.response;

    const sessionRestoreGeneration = sessionRestoreGenerationNumber(
      authenticated.session,
    );
    if (sessionRestoreGeneration === null) return requestUnavailableResponse();

    projectContext = authorized.projectContext;
    requesterUserId = authenticated.session.userId;
    restoreGeneration = sessionRestoreGeneration;
  }

  let record: RequestRecord;
  try {
    record = await dependencies.requestApi.create({
      projectContext,
      requesterUserId,
      restoreGeneration,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }

  const serialized = serializeRequestRecord(record, projectId);
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse(serialized, 201);
}

export type RequestCollectionRoute = Readonly<{
  POST: (
    request: Request,
    context: RequestProjectRouteContext,
  ) => Promise<Response>;
}>;

export function createRequestRoute(
  input: RequestRouteDependencies,
): RequestCollectionRoute & RequestRouteDependencies {
  const dependencies = requireRequestRouteDependencies(input);
  return Object.freeze({
    ...dependencies,
    POST: (request: Request, context: RequestProjectRouteContext) =>
      handlePost(request, context, dependencies),
  });
}

export const createRequestCollectionRoute = createRequestRoute;

export async function POST(
  request: Request,
  context: RequestProjectRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestRoute(dependencies).POST(request, context);
}

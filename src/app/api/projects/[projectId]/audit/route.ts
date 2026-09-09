import { parseApplicationSessionCookie } from "@/src/auth/session-cookie";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import {
  parseAuditEventSearchRequest,
  resolveAuditEventVisibility,
  serializeAuditEventView,
  type AuditEventSearchOptions,
  type AuditEventSearchRequest,
  type AuditEventVisibilityResolver,
  type AuditEventView,
} from "@/src/control-server/audit/audit-event-query";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context";
import {
  parseEventId,
  parseProjectId,
  type EventId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";

export const dynamic = "force-dynamic";

export const AUDIT_ROUTE_ACCESS_DENIED_CODE = "AUDIT_ACCESS_DENIED" as const;
export const AUDIT_ROUTE_REQUEST_INVALID_CODE =
  "AUDIT_REQUEST_INVALID" as const;
export const AUDIT_ROUTE_NOT_FOUND_CODE = "AUDIT_NOT_FOUND" as const;
export const AUDIT_ROUTE_UNAVAILABLE_CODE = "AUDIT_UNAVAILABLE" as const;

type AuditRouteErrorCode =
  | typeof AUDIT_ROUTE_ACCESS_DENIED_CODE
  | typeof AUDIT_ROUTE_REQUEST_INVALID_CODE
  | typeof AUDIT_ROUTE_NOT_FOUND_CODE
  | typeof AUDIT_ROUTE_UNAVAILABLE_CODE;

const ACCESS_DENIED_BODY = Object.freeze({
  error: AUDIT_ROUTE_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: AUDIT_ROUTE_REQUEST_INVALID_CODE,
});
const NOT_FOUND_BODY = Object.freeze({ error: AUDIT_ROUTE_NOT_FOUND_CODE });
const UNAVAILABLE_BODY = Object.freeze({
  error: AUDIT_ROUTE_UNAVAILABLE_CODE,
});

export type AuditProjectRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string }>>;
}>;

export type AuditItemRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string; auditEventId: string }>>;
}>;

export type AuditRouteAuthorizationDependencies = Readonly<{
  authenticate: (
    material: string,
  ) => Promise<ProjectAuthorizationSession | null>;
  authorize: (
    input: ProjectAuthorizationRequest,
  ) => Promise<ProjectAuthorizationDecision>;
}>;

export type AuditCollectionRouteDependencies =
  AuditRouteAuthorizationDependencies &
  Readonly<{
    search: (
      input: AuditEventSearchRequest,
      options: AuditEventSearchOptions,
    ) => Promise<readonly AuditEventView[]>;
    resolveVisibility: AuditEventVisibilityResolver;
  }>;

export type AuditRouteDependencies = AuditCollectionRouteDependencies;

type RouteObject = Record<string, unknown>;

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

function isObjectLike(value: unknown): value is object {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function readDataProperty(value: object, field: string): unknown | undefined {
  try {
    return Reflect.get(value, field);
  } catch {
    return undefined;
  }
}

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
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

export function auditResponse(
  body: Readonly<Record<string, unknown>>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function auditErrorResponse(
  code: AuditRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case AUDIT_ROUTE_ACCESS_DENIED_CODE:
      return auditResponse(ACCESS_DENIED_BODY, status);
    case AUDIT_ROUTE_REQUEST_INVALID_CODE:
      return auditResponse(REQUEST_INVALID_BODY, status);
    case AUDIT_ROUTE_NOT_FOUND_CODE:
      return auditResponse(NOT_FOUND_BODY, status);
    case AUDIT_ROUTE_UNAVAILABLE_CODE:
      return auditResponse(UNAVAILABLE_BODY, status);
  }

  return auditResponse(UNAVAILABLE_BODY, 503);
}

export function auditAccessDeniedResponse(): Response {
  return auditErrorResponse(AUDIT_ROUTE_ACCESS_DENIED_CODE, 403);
}

export function auditRequestInvalidResponse(): Response {
  return auditErrorResponse(AUDIT_ROUTE_REQUEST_INVALID_CODE, 400);
}

export function auditNotFoundResponse(): Response {
  return auditErrorResponse(AUDIT_ROUTE_NOT_FOUND_CODE, 404);
}

export function auditUnavailableResponse(): Response {
  return auditErrorResponse(AUDIT_ROUTE_UNAVAILABLE_CODE, 503);
}

export function auditEventBelongsToProject(
  value: unknown,
  projectId: string,
): boolean {
  if (!isObjectLike(value)) return false;
  try {
    return parseProjectId(readDataProperty(value, "projectId")) === projectId;
  } catch {
    return false;
  }
}

export async function readRouteParams(
  context: unknown,
  expectedKeys: readonly string[],
): Promise<RouteObject | null> {
  if (!isPlainRecord(context)) return null;
  const rawParams = readDataProperty(context, "params");

  let params: unknown;
  try {
    params = await rawParams;
  } catch {
    return null;
  }
  if (!isPlainRecord(params) || !hasExactDataKeys(params, expectedKeys)) {
    return null;
  }

  for (const key of expectedKeys) {
    if (typeof readDataProperty(params, key) !== "string") return null;
  }
  return params;
}

export async function readProjectIdParam(
  context: unknown,
): Promise<ProjectId | null> {
  const params = await readRouteParams(context, ["projectId"]);
  if (params === null) return null;

  try {
    return parseProjectId(readDataProperty(params, "projectId"));
  } catch {
    return null;
  }
}

export async function readProjectAndAuditEventIdParams(
  context: unknown,
): Promise<Readonly<{ projectId: ProjectId; auditEventId: EventId }> | null> {
  const params = await readRouteParams(context, [
    "projectId",
    "auditEventId",
  ]);
  if (params === null) return null;

  try {
    const auditEventId = parseEventId(
      readDataProperty(params, "auditEventId"),
    );
    return Object.freeze({
      projectId: parseProjectId(readDataProperty(params, "projectId")),
      auditEventId,
    });
  } catch {
    return null;
  }
}

export async function authenticateAuditRequest(
  request: Request,
  dependencies: Pick<AuditRouteDependencies, "authenticate">,
): Promise<
  | Readonly<{ session: ProjectAuthorizationSession }>
  | Readonly<{ response: Response }>
> {
  let material: string | null;
  try {
    material = parseApplicationSessionCookie(request.headers.get("cookie"));
  } catch {
    return { response: auditAccessDeniedResponse() };
  }
  if (material === null) return { response: auditAccessDeniedResponse() };

  try {
    const session = await dependencies.authenticate(material);
    return session === null
      ? { response: auditAccessDeniedResponse() }
      : { session };
  } catch {
    return { response: auditUnavailableResponse() };
  }
}

export async function authorizeAuditRead(
  session: ProjectAuthorizationSession,
  projectId: string,
  authorize: AuditRouteDependencies["authorize"],
): Promise<
  | Readonly<{ projectContext: ProjectContext }>
  | Readonly<{ response: Response }>
> {
  let decision: ProjectAuthorizationDecision;
  try {
    decision = await authorize({
      session,
      projectId,
      operationKey: "PROJECT_VIEW",
    });
  } catch {
    return { response: auditUnavailableResponse() };
  }

  if (
    !isObjectLike(decision) ||
    readDataProperty(decision, "outcome") !== "ALLOWED"
  ) {
    return { response: auditAccessDeniedResponse() };
  }

  try {
    const allowedDecision = decision as Extract<
      ProjectAuthorizationDecision,
      { outcome: "ALLOWED" }
    >;
    const projectContext = requireProjectContext(
      allowedDecision.projectContext,
    );
    if (
      projectContext.projectId !== projectId ||
      allowedDecision.projectId !== projectId ||
      allowedDecision.userId !== session.userId ||
      allowedDecision.operationKey !== "PROJECT_VIEW" ||
      !Number.isSafeInteger(allowedDecision.permissionVersion) ||
      allowedDecision.permissionVersion < 0
    ) {
      return { response: auditUnavailableResponse() };
    }
    return { projectContext };
  } catch {
    return { response: auditUnavailableResponse() };
  }
}

const SEARCH_QUERY_KEYS = new Set([
  "eventKind",
  "outcome",
  "actorKind",
  "actorId",
  "subjectKind",
  "subjectId",
  "taskId",
  "executionId",
  "operationId",
  "from",
  "to",
  "limit",
]);

export function parseAuditSearchRequest(
  request: Request,
  projectContext: ProjectContext,
): AuditEventSearchRequest | null {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }

  const input: Record<string, unknown> = { projectContext };
  for (const key of url.searchParams.keys()) {
    if (!SEARCH_QUERY_KEYS.has(key)) return null;
    const values = url.searchParams.getAll(key);
    if (values.length !== 1) return null;
    const value = values[0];
    if (key === "limit") {
      if (!/^\d+$/u.test(value)) return null;
      const limit = Number(value);
      if (!Number.isSafeInteger(limit)) return null;
      input[key] = limit;
    } else {
      input[key] = value;
    }
  }

  try {
    return parseAuditEventSearchRequest(input);
  } catch {
    return null;
  }
}

function isValidRouteDependencies(
  value: unknown,
): value is AuditCollectionRouteDependencies {
  if (!isObjectLike(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "search")) &&
    isCallable(readDataProperty(value, "resolveVisibility"))
  );
}

function requireRouteDependencies(
  value: AuditCollectionRouteDependencies,
): AuditCollectionRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Audit route dependencies are invalid.");
  }
  return Object.freeze(value);
}

async function handleGet(
  request: Request,
  context: AuditProjectRouteContext,
  dependencies: AuditRouteDependencies,
): Promise<Response> {
  const projectId = await readProjectIdParam(context);
  if (projectId === null) return auditRequestInvalidResponse();

  const authenticated = await authenticateAuditRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const authorized = await authorizeAuditRead(
    authenticated.session,
    projectId,
    dependencies.authorize,
  );
  if ("response" in authorized) return authorized.response;

  const search = parseAuditSearchRequest(request, authorized.projectContext);
  if (search === null) return auditRequestInvalidResponse();

  let events: readonly AuditEventView[];
  try {
    events = await dependencies.search(search, {
      viewerUserId: authenticated.session.userId,
      resolveVisibility: dependencies.resolveVisibility,
    });
  } catch {
    return auditUnavailableResponse();
  }
  if (!Array.isArray(events)) return auditUnavailableResponse();
  if (!events.every((event) => auditEventBelongsToProject(event, projectId))) {
    return auditUnavailableResponse();
  }

  try {
    const visibleEvents: AuditEventView[] = [];
    for (const event of events) {
      if (
        await resolveAuditEventVisibility(
          event,
          authorized.projectContext,
          authenticated.session.userId,
          dependencies.resolveVisibility,
        )
      ) {
        visibleEvents.push(event);
      }
    }
    const serialized = visibleEvents.map((event) =>
      serializeAuditEventView(event),
    );
    return auditResponse({ events: serialized });
  } catch {
    return auditUnavailableResponse();
  }
}

export type AuditCollectionRoute = Readonly<{
  GET: (
    request: Request,
    context: AuditProjectRouteContext,
  ) => Promise<Response>;
}>;

export function createAuditCollectionRoute(
  input: AuditCollectionRouteDependencies,
): AuditCollectionRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: AuditProjectRouteContext) =>
      handleGet(request, context, dependencies),
  });
}

export const createAuditEventCollectionRoute = createAuditCollectionRoute;

type ProductionRouteRoot = Readonly<{
  audit?: unknown;
  allowedOrigin?: unknown;
}>;

async function readProductionRoute(): Promise<AuditCollectionRoute | null> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root = instrumentation.getAuthServerRouteDependencies() as unknown as
      ProductionRouteRoot;
    const audit = readDataProperty(root, "audit");
    if (!isObjectLike(audit)) return null;

    const nestedQuery = readDataProperty(audit, "query");
    const query = isObjectLike(nestedQuery) ? nestedQuery : audit;
    const authenticate = readDataProperty(audit, "authenticate");
    const authorize = readDataProperty(audit, "authorize");
    const search = readDataProperty(query, "search");
    const auditResolveVisibility = readDataProperty(
      audit,
      "resolveVisibility",
    );
    const queryResolveVisibility = readDataProperty(
      query,
      "resolveVisibility",
    );
    const resolveVisibility = auditResolveVisibility ?? queryResolveVisibility;
    const visibilityOwner =
      auditResolveVisibility !== undefined ? audit : query;
    if (
      !isCallable(authenticate) ||
      !isCallable(authorize) ||
      !isCallable(search) ||
      !isCallable(resolveVisibility)
    ) {
      return null;
    }

    return createAuditCollectionRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, audit, [material])) as
          | ProjectAuthorizationSession
          | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, audit, [input])) as
          ProjectAuthorizationDecision,
      search: async (input, options) =>
        (await Reflect.apply(search, query, [input, options])) as
          readonly AuditEventView[],
      resolveVisibility: async (input) =>
        (await Reflect.apply(resolveVisibility, visibilityOwner, [input])) as
          boolean,
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: AuditProjectRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? auditUnavailableResponse()
    : route.GET(request, context);
}

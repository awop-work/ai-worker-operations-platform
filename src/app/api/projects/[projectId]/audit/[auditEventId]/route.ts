import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import {
  resolveAuditEventVisibility,
  serializeAuditEventView,
  type AuditEventDetailInput,
  type AuditEventVisibilityResolver,
  type AuditEventView,
} from "@/src/control-server/audit/audit-event-query";
import {
  auditEventBelongsToProject,
  auditNotFoundResponse,
  auditRequestInvalidResponse,
  auditResponse,
  auditUnavailableResponse,
  authenticateAuditRequest,
  authorizeAuditRead,
  readProjectAndAuditEventIdParams,
  type AuditItemRouteContext,
  type AuditRouteAuthorizationDependencies,
} from "@/src/app/api/projects/[projectId]/audit/route";

export const dynamic = "force-dynamic";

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

async function handleGet(
  request: Request,
  context: AuditItemRouteContext,
  dependencies: AuditItemRouteDependencies,
): Promise<Response> {
  const target = await readProjectAndAuditEventIdParams(context);
  if (target === null) return auditRequestInvalidResponse();

  const authenticated = await authenticateAuditRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const authorized = await authorizeAuditRead(
    authenticated.session,
    target.projectId,
    dependencies.authorize,
  );
  if ("response" in authorized) return authorized.response;

  let event: AuditEventView | null;
  try {
    event = await dependencies.read({
      projectContext: authorized.projectContext,
      auditEventId: target.auditEventId,
    } satisfies AuditEventDetailInput);
  } catch {
    return auditUnavailableResponse();
  }
  if (event === null) return auditNotFoundResponse();
  if (!auditEventBelongsToProject(event, target.projectId)) {
    return auditUnavailableResponse();
  }
  try {
    if (
      !(await resolveAuditEventVisibility(
        event,
        authorized.projectContext,
        authenticated.session.userId,
        dependencies.resolveVisibility,
      ))
    ) {
      return auditNotFoundResponse();
    }
  } catch {
    return auditUnavailableResponse();
  }

  try {
    return auditResponse(serializeAuditEventView(event));
  } catch {
    return auditUnavailableResponse();
  }
}

export type AuditItemRoute = Readonly<{
  GET: (
    request: Request,
    context: AuditItemRouteContext,
  ) => Promise<Response>;
}>;

export type AuditItemRouteDependencies = AuditRouteAuthorizationDependencies &
  Readonly<{
    read: (
      input: AuditEventDetailInput,
    ) => Promise<AuditEventView | null>;
    resolveVisibility: AuditEventVisibilityResolver;
  }>;

export function createAuditItemRoute(
  input: AuditItemRouteDependencies,
): AuditItemRoute {
  if (
    !isObjectLike(input) ||
    !isCallable(readDataProperty(input, "authenticate")) ||
    !isCallable(readDataProperty(input, "authorize")) ||
    !isCallable(readDataProperty(input, "read")) ||
    !isCallable(readDataProperty(input, "resolveVisibility"))
  ) {
    throw new TypeError("Audit item route dependencies are invalid.");
  }

  const dependencies = Object.freeze(input);
  return Object.freeze({
    GET: (request: Request, context: AuditItemRouteContext) =>
      handleGet(request, context, dependencies),
  });
}

export const createAuditEventItemRoute = createAuditItemRoute;

type ProductionRouteRoot = Readonly<{
  audit?: unknown;
}>;

async function readProductionRoute(): Promise<AuditItemRoute | null> {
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
    const read =
      readDataProperty(query, "read") ?? readDataProperty(query, "get");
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
      !isCallable(read) ||
      !isCallable(resolveVisibility)
    ) {
      return null;
    }

    return createAuditItemRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, audit, [material])) as
          | ProjectAuthorizationSession
          | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, audit, [input])) as
          ProjectAuthorizationDecision,
      read: async (input) =>
        (await Reflect.apply(read, query, [input])) as AuditEventView | null,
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
  context: AuditItemRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? auditUnavailableResponse()
    : route.GET(request, context);
}

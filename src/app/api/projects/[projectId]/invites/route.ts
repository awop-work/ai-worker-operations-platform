import {
  CSRF_TOKEN_HEADER_NAME,
  validateCsrfRequest,
} from "@/src/auth/csrf";
import type { AuthServerRouteDependencies } from "@/src/auth/server-bootstrap";
import { parseApplicationSessionCookie } from "@/src/auth/session-cookie";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import type {
  InviteLifecycleDecision,
  InviteLifecycleIssueInput,
  InviteLifecycleReissueInput,
  InviteView,
} from "@/src/control-server/invite/invite-lifecycle";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";
import {
  isCallable,
  isValidRouteDependencies,
  isPlainRecord,
  readDataProperty,
  readInviteJson,
  readProjectIdParam,
  requireProjectContext,
  parseIssueBody,
} from "@/src/app/api/projects/[projectId]/invites/route-input";
import {
  inviteAccessDeniedResponse,
  inviteCsrfRejectedResponse,
  inviteLifecycleErrorResponse,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  serializeInviteView,
} from "@/src/app/api/projects/[projectId]/invites/route-serialization";


export {
  INVITE_ROUTE_ACCESS_DENIED_CODE,
  INVITE_ROUTE_CONFLICT_CODE,
  INVITE_ROUTE_CSRF_REJECTED_CODE,
  INVITE_ROUTE_NOT_AVAILABLE_CODE,
  INVITE_ROUTE_REQUEST_INVALID_CODE,
  INVITE_ROUTE_UNAVAILABLE_CODE,
  inviteAccessDeniedResponse,
  inviteConflictResponse,
  inviteCsrfRejectedResponse,
  inviteErrorResponse,
  inviteLifecycleErrorResponse,
  inviteNotAvailableResponse,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  readErrorCode,
  serializeInviteAdminView,
  serializeInviteView,
} from "@/src/app/api/projects/[projectId]/invites/route-serialization";
export type { InviteRouteErrorCode } from "@/src/app/api/projects/[projectId]/invites/route-serialization";

export {
  deriveInviteTokenHash,
  hasExactDataKeys,
  isPlainRecord,
  readDataProperty,
  readInviteJson,
  readProjectAndInviteIdParams,
  readProjectIdParam,
  readRouteParams,
  readTokenParam,
  sessionRestoreGenerationNumber,
  toInviteAcceptanceSession,
  validateInviteAcceptanceTarget,
} from "@/src/app/api/projects/[projectId]/invites/route-input";

export const dynamic = "force-dynamic";

export type InviteProjectRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string }>>;
}>;

export type InviteItemRouteContext = Readonly<{
  params: Promise<Readonly<{ projectId: string; inviteId: string }>>;
}>;

export type InviteTokenRouteContext = Readonly<{
  params: Promise<Readonly<{ token: string }>>;
}>;

export type InviteAcceptanceTarget = Readonly<{
  /** Issued by the server after resolving the bearer hash. */
  projectContext: ProjectContext;
  inviteId: string;
  /** The current server-side version used by token transitions. */
  expectedVersion: number;
}>;

export type InviteAdminView = Readonly<
  InviteView & {
    projectId: string;
    version: number;
  }
>;

export type InviteAuthenticationDependencies = Readonly<{
  authenticate: (
    material: string,
  ) => Promise<ProjectAuthorizationSession | null>;
}>;

export type InviteCollectionRouteDependencies = Readonly<{
  authenticate: InviteAuthenticationDependencies["authenticate"];
  authorize: (
    input: ProjectAuthorizationRequest,
  ) => Promise<ProjectAuthorizationDecision>;
  issue: (
    input: InviteLifecycleIssueInput,
  ) => Promise<InviteLifecycleDecision<InviteView>>;
  reissue: (
    input: InviteLifecycleReissueInput,
  ) => Promise<InviteLifecycleDecision<InviteView>>;
  allowedOrigin: string;
}>;

export async function authenticateInviteRequest(
  request: Request,
  dependencies: InviteAuthenticationDependencies,
): Promise<
  | Readonly<{ session: ProjectAuthorizationSession }>
  | Readonly<{ response: Response }>
> {
  let material: string | null;
  try {
    material = parseApplicationSessionCookie(request.headers.get("cookie"));
  } catch {
    return { response: inviteAccessDeniedResponse() };
  }
  if (material === null) return { response: inviteAccessDeniedResponse() };

  try {
    const session = await dependencies.authenticate(material);
    return session === null
      ? { response: inviteAccessDeniedResponse() }
      : { session };
  } catch {
    return { response: inviteUnavailableResponse() };
  }
}

export function inviteMutationHasValidCsrf(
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

export async function authorizeInviteAdmin(
  session: ProjectAuthorizationSession,
  projectId: string,
  authorize: InviteCollectionRouteDependencies["authorize"],
): Promise<Readonly<{ projectContext: ProjectContext }> | Readonly<{ response: Response }>> {
  let decision: ProjectAuthorizationDecision;
  try {
    decision = await authorize({
      session,
      projectId,
      operationKey: "MEMBERSHIP_MANAGE",
    });
  } catch {
    return { response: inviteUnavailableResponse() };
  }

  if (decision.outcome !== "ALLOWED") {
    return { response: inviteAccessDeniedResponse() };
  }

  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(decision.projectContext);
    if (
      projectContext.projectId !== projectId ||
      decision.projectId !== projectId ||
      decision.userId !== session.userId ||
      !Number.isSafeInteger(decision.permissionVersion) ||
      decision.permissionVersion < 0
    ) {
      return { response: inviteUnavailableResponse() };
    }
  } catch {
    return { response: inviteUnavailableResponse() };
  }

  if (
    decision.roleKey !== "PROJECT_ADMIN" ||
    decision.operationKey !== "MEMBERSHIP_MANAGE"
  ) {
    return { response: inviteAccessDeniedResponse() };
  }

  return { projectContext };
}

function requireRouteDependencies(
  value: InviteCollectionRouteDependencies,
): InviteCollectionRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Invite collection route dependencies are invalid.");
  }
  return Object.freeze(value);
}

async function handlePost(
  request: Request,
  context: InviteProjectRouteContext,
  dependencies: InviteCollectionRouteDependencies,
): Promise<Response> {
  const projectId = await readProjectIdParam(context);
  if (projectId === null) return inviteRequestInvalidResponse();
  if (!inviteMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return inviteCsrfRejectedResponse();
  }

  const authenticated = await authenticateInviteRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const body = parseIssueBody(await readInviteJson(request));
  if (body === null) return inviteRequestInvalidResponse();

  const authorized = await authorizeInviteAdmin(
    authenticated.session,
    projectId,
    dependencies.authorize,
  );
  if ("response" in authorized) return authorized.response;

  const input = {
    session: authenticated.session,
    projectId,
    recipientEmail: body.recipientEmail,
    roleKey: body.roleKey,
  };

  let decision: InviteLifecycleDecision<InviteView>;
  try {
    decision = body.reissue
      ? await dependencies.reissue(input)
      : await dependencies.issue(input);
  } catch (error: unknown) {
    return inviteLifecycleErrorResponse(error);
  }

  if (decision.outcome !== "ACCEPTED") {
    return inviteAccessDeniedResponse();
  }
  const serialized = serializeInviteView(decision.value);
  return serialized === null
    ? inviteUnavailableResponse()
    : inviteResponse(serialized, 201);
}

export type InviteCollectionRoute = Readonly<{
  POST: (
    request: Request,
    context: InviteProjectRouteContext,
  ) => Promise<Response>;
}>;

export function createInviteCollectionRoute(
  input: InviteCollectionRouteDependencies,
): InviteCollectionRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    POST: (request: Request, context: InviteProjectRouteContext) =>
      handlePost(request, context, dependencies),
  });
}

async function readProductionRoute(): Promise<InviteCollectionRoute | null> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root: AuthServerRouteDependencies =
      instrumentation.getAuthServerRouteDependencies();
    const invite = root.invite;
    if (!isPlainRecord(invite)) return null;
    const nestedAdmin = readDataProperty(invite, "admin");
    const candidate = isPlainRecord(nestedAdmin) ? nestedAdmin : invite;
    const allowedOriginValue = readDataProperty(candidate, "allowedOrigin");
    const allowedOrigin =
      typeof allowedOriginValue === "string"
        ? allowedOriginValue
        : root.allowedOrigin;
    const authenticate = readDataProperty(candidate, "authenticate");
    const authorize = readDataProperty(candidate, "authorize");
    const issue = readDataProperty(candidate, "issue");
    const reissue = readDataProperty(candidate, "reissue");
    if (
      !isCallable(authenticate) ||
      !isCallable(authorize) ||
      !isCallable(issue) ||
      !isCallable(reissue) ||
      typeof allowedOrigin !== "string"
    ) {
      return null;
    }

    return createInviteCollectionRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          | ProjectAuthorizationSession
          | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, candidate, [input])) as
          ProjectAuthorizationDecision,
      issue: async (input) =>
        (await Reflect.apply(issue, candidate, [input])) as
          InviteLifecycleDecision<InviteView>,
      reissue: async (input) =>
        (await Reflect.apply(reissue, candidate, [input])) as
          InviteLifecycleDecision<InviteView>,
      allowedOrigin,
    });
  } catch {
    return null;
  }
}

export async function POST(
  request: Request,
  context: InviteProjectRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? inviteUnavailableResponse()
    : route.POST(request, context);
}

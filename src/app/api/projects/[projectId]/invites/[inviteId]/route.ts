import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization";
import {
  type InviteLifecycleDecision,
  type InviteLifecycleRevokeInput,
  type InviteView,
} from "@/src/control-server/invite/invite-lifecycle";
import {
  authorizeInviteAdmin,
  authenticateInviteRequest,
  hasExactDataKeys,
  inviteAccessDeniedResponse,
  inviteCsrfRejectedResponse,
  inviteLifecycleErrorResponse,
  inviteMutationHasValidCsrf,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  isPlainRecord,
  readDataProperty,
  readInviteJson,
  readProjectAndInviteIdParams,
  serializeInviteAdminView,
  serializeInviteView,
  type InviteAdminView,
  type InviteAuthenticationDependencies,
  type InviteItemRouteContext,
  type InviteCollectionRouteDependencies,
} from "@/src/app/api/projects/[projectId]/invites/route";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";

export const dynamic = "force-dynamic";

export type InviteItemRouteDependencies = Readonly<{
  authenticate: InviteAuthenticationDependencies["authenticate"];
  authorize: InviteCollectionRouteDependencies["authorize"];
  read: (
    input: Readonly<{
      projectContext: ProjectContext;
      inviteId: string;
    }>,
  ) => Promise<InviteAdminView | null>;
  revoke: (
    input: InviteLifecycleRevokeInput,
  ) => Promise<InviteLifecycleDecision<InviteView>>;
  allowedOrigin: string;
}>;

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function isValidRouteDependencies(
  value: unknown,
): value is InviteItemRouteDependencies {
  if (!isPlainRecord(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "read")) &&
    isCallable(readDataProperty(value, "revoke")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string"
  );
}

function requireRouteDependencies(
  value: InviteItemRouteDependencies,
): InviteItemRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Invite item route dependencies are invalid.");
  }
  return Object.freeze(value);
}

function parseExpectedVersionBody(value: unknown): number | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, ["expectedVersion"])
  ) {
    return null;
  }

  const expectedVersion = readDataProperty(value, "expectedVersion");
  return typeof expectedVersion === "number" &&
    Number.isSafeInteger(expectedVersion) &&
    expectedVersion >= 0 &&
    expectedVersion <= 2_147_483_647
    ? expectedVersion
    : null;
}

async function readAuthorizedTarget(
  request: Request,
  context: InviteItemRouteContext,
  dependencies: InviteItemRouteDependencies,
): Promise<
  | Readonly<{
      projectId: string;
      inviteId: string;
      session: ProjectAuthorizationSession;
      projectContext: ProjectContext;
    }>
  | Readonly<{ response: Response }>
> {
  const target = await readProjectAndInviteIdParams(context);
  if (target === null) return { response: inviteRequestInvalidResponse() };

  const authenticated = await authenticateInviteRequest(request, dependencies);
  if ("response" in authenticated) return authenticated;

  const authorized = await authorizeInviteAdmin(
    authenticated.session,
    target.projectId,
    dependencies.authorize,
  );
  if ("response" in authorized) return authorized;

  return Object.freeze({
    ...target,
    session: authenticated.session,
    projectContext: authorized.projectContext,
  });
}

async function handleGet(
  request: Request,
  context: InviteItemRouteContext,
  dependencies: InviteItemRouteDependencies,
): Promise<Response> {
  const authorized = await readAuthorizedTarget(request, context, dependencies);
  if ("response" in authorized) return authorized.response;

  let view: InviteAdminView | null;
  try {
    view = await dependencies.read({
      projectContext: authorized.projectContext,
      inviteId: authorized.inviteId,
    });
  } catch {
    return inviteUnavailableResponse();
  }
  if (view === null) return inviteAccessDeniedResponse();

  const serialized = serializeInviteAdminView(
    view,
    authorized.projectId,
  );
  return serialized === null
    ? inviteUnavailableResponse()
    : inviteResponse(serialized);
}

async function handleDelete(
  request: Request,
  context: InviteItemRouteContext,
  dependencies: InviteItemRouteDependencies,
): Promise<Response> {
  const target = await readProjectAndInviteIdParams(context);
  if (target === null) return inviteRequestInvalidResponse();
  if (!inviteMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return inviteCsrfRejectedResponse();
  }

  const authenticated = await authenticateInviteRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const expectedVersion = parseExpectedVersionBody(
    await readInviteJson(request),
  );
  if (expectedVersion === null) return inviteRequestInvalidResponse();

  const authorized = await authorizeInviteAdmin(
    authenticated.session,
    target.projectId,
    dependencies.authorize,
  );
  if ("response" in authorized) return authorized.response;

  let decision: InviteLifecycleDecision<InviteView>;
  try {
    decision = await dependencies.revoke({
      session: authenticated.session,
      projectId: target.projectId,
      inviteId: target.inviteId,
      expectedVersion,
    });
  } catch (error: unknown) {
    return inviteLifecycleErrorResponse(error);
  }

  if (decision.outcome !== "ACCEPTED") {
    return inviteAccessDeniedResponse();
  }
  const serialized = serializeInviteView(decision.value);
  return serialized === null
    ? inviteUnavailableResponse()
    : inviteResponse(serialized);
}

export type InviteItemRoute = Readonly<{
  GET: (
    request: Request,
    context: InviteItemRouteContext,
  ) => Promise<Response>;
  DELETE: (
    request: Request,
    context: InviteItemRouteContext,
  ) => Promise<Response>;
}>;

export function createInviteItemRoute(
  input: InviteItemRouteDependencies,
): InviteItemRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: InviteItemRouteContext) =>
      handleGet(request, context, dependencies),
    DELETE: (request: Request, context: InviteItemRouteContext) =>
      handleDelete(request, context, dependencies),
  });
}

type ProductionRouteDependencies = Readonly<{
  invite?: unknown;
  allowedOrigin?: unknown;
}>;

async function readProductionRoute(): Promise<InviteItemRoute | null> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root = instrumentation.getAuthServerRouteDependencies() as unknown as
      ProductionRouteDependencies;
    if (!isPlainRecord(root)) return null;
    const invite = readDataProperty(root, "invite");
    if (!isPlainRecord(invite)) return null;
    const nestedAdmin = readDataProperty(invite, "admin");
    const candidate = isPlainRecord(nestedAdmin) ? nestedAdmin : invite;
    const allowedOriginValue = readDataProperty(candidate, "allowedOrigin");
    const rootAllowedOrigin = readDataProperty(root, "allowedOrigin");
    const allowedOrigin =
      typeof allowedOriginValue === "string"
        ? allowedOriginValue
        : rootAllowedOrigin;
    const authenticate = readDataProperty(candidate, "authenticate");
    const authorize = readDataProperty(candidate, "authorize");
    const read = readDataProperty(candidate, "read");
    const revoke = readDataProperty(candidate, "revoke");
    if (
      !isCallable(authenticate) ||
      !isCallable(authorize) ||
      !isCallable(read) ||
      !isCallable(revoke) ||
      typeof allowedOrigin !== "string"
    ) {
      return null;
    }

    return createInviteItemRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          | ProjectAuthorizationSession
          | null,
      authorize: async (input) =>
        (await Reflect.apply(authorize, candidate, [input])) as
          ProjectAuthorizationDecision,
      read: async (input) =>
        (await Reflect.apply(read, candidate, [input])) as InviteAdminView | null,
      revoke: async (input) =>
        (await Reflect.apply(revoke, candidate, [input])) as
          InviteLifecycleDecision<InviteView>,
      allowedOrigin,
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: InviteItemRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? inviteUnavailableResponse()
    : route.GET(request, context);
}

export async function DELETE(
  request: Request,
  context: InviteItemRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? inviteUnavailableResponse()
    : route.DELETE(request, context);
}

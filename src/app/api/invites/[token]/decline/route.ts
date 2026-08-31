import type { ProjectAuthorizationSession } from "@/src/control-server/authorization/project-authorization";
import {
  type InviteLifecycleDecision,
  type InviteLifecycleTokenActionInput,
  type InviteView,
} from "@/src/control-server/invite/invite-lifecycle";
import {
  authenticateInviteRequest,
  deriveInviteTokenHash,
  inviteCsrfRejectedResponse,
  inviteLifecycleErrorResponse,
  inviteMutationHasValidCsrf,
  inviteNotAvailableResponse,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  isPlainRecord,
  readDataProperty,
  readTokenParam,
  sessionRestoreGenerationNumber,
  validateInviteAcceptanceTarget,
  type InviteAcceptanceTarget,
  type InviteAuthenticationDependencies,
  type InviteTokenRouteContext,
} from "@/src/app/api/projects/[projectId]/invites/route";

export const dynamic = "force-dynamic";

export type InviteDeclineRouteDependencies = Readonly<{
  authenticate: InviteAuthenticationDependencies["authenticate"];
  hashToken: (token: string) => unknown;
  resolveTarget: (
    input: Readonly<{ tokenHash: string }>,
  ) => Promise<InviteAcceptanceTarget | null>;
  decline: (
    input: InviteLifecycleTokenActionInput,
  ) => Promise<InviteLifecycleDecision<InviteView>>;
  allowedOrigin: string;
}>;

export type InviteDeclineRoute = Readonly<{
  POST: (
    request: Request,
    context: InviteTokenRouteContext,
  ) => Promise<Response>;
}>;

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function isValidRouteDependencies(
  value: unknown,
): value is InviteDeclineRouteDependencies {
  if (!isPlainRecord(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "hashToken")) &&
    isCallable(readDataProperty(value, "resolveTarget")) &&
    isCallable(readDataProperty(value, "decline")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string"
  );
}

function requireRouteDependencies(
  value: InviteDeclineRouteDependencies,
): InviteDeclineRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Invite decline route dependencies are invalid.");
  }
  return Object.freeze(value);
}

async function handlePost(
  request: Request,
  context: InviteTokenRouteContext,
  dependencies: InviteDeclineRouteDependencies,
): Promise<Response> {
  const token = await readTokenParam(context);
  if (token === null) return inviteRequestInvalidResponse();
  if (!inviteMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return inviteCsrfRejectedResponse();
  }

  const authenticated = await authenticateInviteRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const tokenHash = await deriveInviteTokenHash(token, dependencies.hashToken);
  if (tokenHash === null) return inviteUnavailableResponse();

  let resolved: InviteAcceptanceTarget | null;
  try {
    resolved = await dependencies.resolveTarget({ tokenHash });
  } catch {
    return inviteUnavailableResponse();
  }
  if (resolved === null) return inviteNotAvailableResponse();
  const target = validateInviteAcceptanceTarget(resolved);
  if (target === null) return inviteUnavailableResponse();

  const restoreGeneration = sessionRestoreGenerationNumber(
    authenticated.session,
  );
  if (restoreGeneration === null) return inviteUnavailableResponse();

  let decision: InviteLifecycleDecision<InviteView>;
  try {
    decision = await dependencies.decline({
      inviteId: target.inviteId,
      tokenHash,
      expectedVersion: target.expectedVersion,
      actorId: authenticated.session.userId,
      restoreGeneration,
    });
  } catch (error: unknown) {
    return inviteLifecycleErrorResponse(error);
  }

  if (decision.outcome !== "ACCEPTED") {
    return inviteNotAvailableResponse();
  }
  return inviteResponse({ status: "DECLINED" });
}

export function createInviteDeclineRoute(
  input: InviteDeclineRouteDependencies,
): InviteDeclineRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    POST: (request: Request, context: InviteTokenRouteContext) =>
      handlePost(request, context, dependencies),
  });
}

type ProductionRouteDependencies = Readonly<{
  invite?: unknown;
  allowedOrigin?: unknown;
}>;

async function readProductionRoute(): Promise<InviteDeclineRoute | null> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root = instrumentation.getAuthServerRouteDependencies() as unknown as
      ProductionRouteDependencies;
    if (!isPlainRecord(root)) return null;
    const invite = readDataProperty(root, "invite");
    if (!isPlainRecord(invite)) return null;
    const nestedToken = readDataProperty(invite, "token");
    const candidate = isPlainRecord(nestedToken) ? nestedToken : invite;
    const authenticate = readDataProperty(candidate, "authenticate");
    const hashToken = readDataProperty(candidate, "hashToken");
    const resolveTarget = readDataProperty(candidate, "resolveTarget");
    const decline = readDataProperty(candidate, "decline");
    const candidateAllowedOrigin = readDataProperty(candidate, "allowedOrigin");
    const rootAllowedOrigin = readDataProperty(root, "allowedOrigin");
    const allowedOrigin =
      typeof candidateAllowedOrigin === "string"
        ? candidateAllowedOrigin
        : rootAllowedOrigin;
    if (
      !isCallable(authenticate) ||
      !isCallable(hashToken) ||
      !isCallable(resolveTarget) ||
      !isCallable(decline) ||
      typeof allowedOrigin !== "string"
    ) {
      return null;
    }

    return createInviteDeclineRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          | ProjectAuthorizationSession
          | null,
      hashToken: (token) => Reflect.apply(hashToken, candidate, [token]),
      resolveTarget: async (input) =>
        (await Reflect.apply(resolveTarget, candidate, [input])) as
          | InviteAcceptanceTarget
          | null,
      decline: async (input) =>
        (await Reflect.apply(decline, candidate, [input])) as
          InviteLifecycleDecision<InviteView>,
      allowedOrigin,
    });
  } catch {
    return null;
  }
}

export async function POST(
  request: Request,
  context: InviteTokenRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? inviteUnavailableResponse()
    : route.POST(request, context);
}

import type { ProjectAuthorizationSession } from "@/src/control-server/authorization/project-authorization";
import type {
  InviteAcceptanceDecision,
  InviteAcceptanceInput,
} from "@/src/control-server/invite/invite-acceptance";
import {
  authenticateInviteRequest,
  deriveInviteTokenHash,
  hasExactDataKeys,
  inviteConflictResponse,
  inviteCsrfRejectedResponse,
  inviteMutationHasValidCsrf,
  inviteNotAvailableResponse,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  isPlainRecord,
  readDataProperty,
  readErrorCode,
  readInviteJson,
  readTokenParam,
  toInviteAcceptanceSession,
  validateInviteAcceptanceTarget,
  type InviteAcceptanceTarget,
  type InviteAuthenticationDependencies,
  type InviteTokenRouteContext,
} from "@/src/app/api/projects/[projectId]/invites/route";

export const dynamic = "force-dynamic";

const INVITE_ACCEPTANCE_INPUT_INVALID_CODE =
  "INVITE_ACCEPTANCE_INPUT_INVALID" as const;
const INVITE_ACCEPTANCE_CONFLICT_CODE = "INVITE_ACCEPTANCE_CONFLICT" as const;

export type InviteAcceptRouteDependencies = Readonly<{
  authenticate: InviteAuthenticationDependencies["authenticate"];
  hashToken: (token: string) => unknown;
  resolveTarget: (
    input: Readonly<{ tokenHash: string }>,
  ) => Promise<InviteAcceptanceTarget | null>;
  accept: (
    input: InviteAcceptanceInput,
  ) => Promise<InviteAcceptanceDecision>;
  allowedOrigin: string;
}>;

export type InviteAcceptRoute = Readonly<{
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
): value is InviteAcceptRouteDependencies {
  if (!isPlainRecord(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "hashToken")) &&
    isCallable(readDataProperty(value, "resolveTarget")) &&
    isCallable(readDataProperty(value, "accept")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string"
  );
}

function requireRouteDependencies(
  value: InviteAcceptRouteDependencies,
): InviteAcceptRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Invite accept route dependencies are invalid.");
  }
  return Object.freeze(value);
}

function parseCodeBody(value: unknown): string | null {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["code"])) {
    return null;
  }
  const code = readDataProperty(value, "code");
  if (
    typeof code !== "string" ||
    code.length === 0 ||
    code.length > 256 ||
    /[\u0000-\u001f\u007f]/u.test(code)
  ) {
    return null;
  }
  return code;
}

function acceptanceErrorResponse(error: unknown): Response {
  const code = readErrorCode(error);
  if (code === INVITE_ACCEPTANCE_INPUT_INVALID_CODE) {
    return inviteRequestInvalidResponse();
  }
  if (code === INVITE_ACCEPTANCE_CONFLICT_CODE) {
    return inviteConflictResponse();
  }
  return inviteUnavailableResponse();
}

async function handlePost(
  request: Request,
  context: InviteTokenRouteContext,
  dependencies: InviteAcceptRouteDependencies,
): Promise<Response> {
  const token = await readTokenParam(context);
  if (token === null) return inviteRequestInvalidResponse();
  if (!inviteMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return inviteCsrfRejectedResponse();
  }

  const authenticated = await authenticateInviteRequest(request, dependencies);
  if ("response" in authenticated) return authenticated.response;

  const code = parseCodeBody(await readInviteJson(request));
  if (code === null) return inviteRequestInvalidResponse();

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

  let decision: InviteAcceptanceDecision;
  try {
    decision = await dependencies.accept({
      projectContext: target.projectContext,
      inviteId: target.inviteId,
      tokenHash,
      session: toInviteAcceptanceSession(authenticated.session),
      code,
    });
  } catch (error: unknown) {
    return acceptanceErrorResponse(error);
  }

  if (decision.outcome !== "ACCEPTED") return inviteNotAvailableResponse();
  // Acceptance succeeds only after the Membership and Invite transaction has
  // committed. Keep the response independent of Project data and identity.
  return inviteResponse({ status: "ACCEPTED" });
}

export function createInviteAcceptRoute(
  input: InviteAcceptRouteDependencies,
): InviteAcceptRoute {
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

async function readProductionRoute(): Promise<InviteAcceptRoute | null> {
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
    const accept = readDataProperty(candidate, "accept");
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
      !isCallable(accept) ||
      typeof allowedOrigin !== "string"
    ) {
      return null;
    }

    return createInviteAcceptRoute({
      authenticate: async (material) =>
        (await Reflect.apply(authenticate, candidate, [material])) as
          | ProjectAuthorizationSession
          | null,
      hashToken: (token) => Reflect.apply(hashToken, candidate, [token]),
      resolveTarget: async (input) =>
        (await Reflect.apply(resolveTarget, candidate, [input])) as
          | InviteAcceptanceTarget
          | null,
      accept: async (input) =>
        (await Reflect.apply(accept, candidate, [input])) as
          InviteAcceptanceDecision,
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

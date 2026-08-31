import type { InviteView } from "@/src/control-server/invite/invite-lifecycle";
import {
  deriveInviteTokenHash,
  inviteNotAvailableResponse,
  inviteRequestInvalidResponse,
  inviteResponse,
  inviteUnavailableResponse,
  isPlainRecord,
  readDataProperty,
  readTokenParam,
  serializeInviteView,
  type InviteTokenRouteContext,
} from "@/src/app/api/projects/[projectId]/invites/route";

export const dynamic = "force-dynamic";

export type InviteTokenReadRouteDependencies = Readonly<{
  hashToken: (token: string) => unknown;
  readByTokenHash: (
    input: Readonly<{ tokenHash: string }>,
  ) => Promise<InviteView | null>;
  now?: () => Date;
}>;

export type InviteTokenReadRoute = Readonly<{
  GET: (
    request: Request,
    context: InviteTokenRouteContext,
  ) => Promise<Response>;
}>;

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function isValidRouteDependencies(
  value: unknown,
): value is InviteTokenReadRouteDependencies {
  if (!isPlainRecord(value)) return false;
  const now = readDataProperty(value, "now");
  return (
    isCallable(readDataProperty(value, "hashToken")) &&
    isCallable(readDataProperty(value, "readByTokenHash")) &&
    (now === undefined || isCallable(now))
  );
}

function requireRouteDependencies(
  value: InviteTokenReadRouteDependencies,
): InviteTokenReadRouteDependencies {
  if (!isValidRouteDependencies(value)) {
    throw new TypeError("Invite token read route dependencies are invalid.");
  }
  return Object.freeze(value);
}

function readNow(dependencies: InviteTokenReadRouteDependencies): Date | null {
  let value: Date;
  try {
    value = dependencies.now?.() ?? new Date();
  } catch {
    return null;
  }
  if (!(value instanceof Date)) return null;
  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function isInviteAcceptableAt(
  record: Readonly<{ status: unknown; expiresAt: unknown }>,
  now: Date,
): boolean {
  if (
    record.status !== "PENDING" ||
    !(record.expiresAt instanceof Date) ||
    !(now instanceof Date)
  ) {
    return false;
  }

  try {
    return (
      Number.isFinite(Date.prototype.getTime.call(now)) &&
      Number.isFinite(Date.prototype.getTime.call(record.expiresAt)) &&
      now.getTime() < record.expiresAt.getTime()
    );
  } catch {
    return false;
  }
}

async function handleGet(
  _request: Request,
  context: InviteTokenRouteContext,
  dependencies: InviteTokenReadRouteDependencies,
): Promise<Response> {
  const token = await readTokenParam(context);
  if (token === null) return inviteRequestInvalidResponse();

  const tokenHash = await deriveInviteTokenHash(token, dependencies.hashToken);
  if (tokenHash === null) return inviteUnavailableResponse();

  let value: InviteView | null;
  try {
    value = await dependencies.readByTokenHash({ tokenHash });
  } catch {
    return inviteUnavailableResponse();
  }
  const view = serializeInviteView(value);
  if (view === null) return value === null
    ? inviteNotAvailableResponse()
    : inviteUnavailableResponse();

  const now = readNow(dependencies);
  if (
    now === null ||
    view.status !== "PENDING" ||
    !isInviteAcceptableAt({
      status: view.status,
      expiresAt: view.expiresAt,
    }, now)
  ) {
    return now === null
      ? inviteUnavailableResponse()
      : inviteNotAvailableResponse();
  }

  // The token page must not become a Project or recipient lookup endpoint.
  return inviteResponse({
    status: "PENDING",
    expiresAt: view.expiresAt,
  });
}

export function createInviteTokenReadRoute(
  input: InviteTokenReadRouteDependencies,
): InviteTokenReadRoute {
  const dependencies = requireRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: InviteTokenRouteContext) =>
      handleGet(request, context, dependencies),
  });
}

type ProductionRouteDependencies = Readonly<{
  invite?: unknown;
}>;

async function readProductionRoute(): Promise<InviteTokenReadRoute | null> {
  try {
    const instrumentation = await import("@/src/instrumentation");
    const root = instrumentation.getAuthServerRouteDependencies() as unknown as
      ProductionRouteDependencies;
    if (!isPlainRecord(root)) return null;
    const invite = readDataProperty(root, "invite");
    if (!isPlainRecord(invite)) return null;
    const nestedToken = readDataProperty(invite, "token");
    const candidate = isPlainRecord(nestedToken) ? nestedToken : invite;
    const hashToken = readDataProperty(candidate, "hashToken");
    const readByTokenHash = readDataProperty(candidate, "readByTokenHash");
    const now = readDataProperty(candidate, "now");
    if (
      !isCallable(hashToken) ||
      !isCallable(readByTokenHash) ||
      (now !== undefined && !isCallable(now))
    ) {
      return null;
    }

    return createInviteTokenReadRoute({
      hashToken: (token) => Reflect.apply(hashToken, candidate, [token]),
      readByTokenHash: async (input) =>
        (await Reflect.apply(readByTokenHash, candidate, [input])) as
          | InviteView
          | null,
      ...(now === undefined
        ? {}
        : { now: () => Reflect.apply(now, candidate, []) as Date }),
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: InviteTokenRouteContext,
): Promise<Response> {
  const route = await readProductionRoute();
  return route === null
    ? inviteUnavailableResponse()
    : route.GET(request, context);
}

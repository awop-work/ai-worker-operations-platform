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
import { isProjectRole } from "@/src/control-server/authorization/role-permissions-contract";
import type {
  InviteLifecycleDecision,
  InviteLifecycleIssueInput,
  InviteLifecycleReissueInput,
  InviteView,
} from "@/src/control-server/invite/invite-lifecycle";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";
import {
  parseProjectId,
  parseRestoreGeneration,
} from "@/src/shared/contracts";

export const dynamic = "force-dynamic";

export const INVITE_ROUTE_ACCESS_DENIED_CODE = "INVITE_ACCESS_DENIED" as const;
export const INVITE_ROUTE_REQUEST_INVALID_CODE =
  "INVITE_REQUEST_INVALID" as const;
export const INVITE_ROUTE_NOT_AVAILABLE_CODE =
  "INVITE_NOT_AVAILABLE" as const;
export const INVITE_ROUTE_CONFLICT_CODE = "INVITE_CONFLICT" as const;
export const INVITE_ROUTE_UNAVAILABLE_CODE = "INVITE_UNAVAILABLE" as const;
export const INVITE_ROUTE_CSRF_REJECTED_CODE = "AUTH_CSRF_REJECTED" as const;

type InviteRouteErrorCode =
  | typeof INVITE_ROUTE_ACCESS_DENIED_CODE
  | typeof INVITE_ROUTE_REQUEST_INVALID_CODE
  | typeof INVITE_ROUTE_NOT_AVAILABLE_CODE
  | typeof INVITE_ROUTE_CONFLICT_CODE
  | typeof INVITE_ROUTE_UNAVAILABLE_CODE
  | typeof INVITE_ROUTE_CSRF_REJECTED_CODE;

const ACCESS_DENIED_BODY = Object.freeze({
  error: INVITE_ROUTE_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: INVITE_ROUTE_REQUEST_INVALID_CODE,
});
const NOT_AVAILABLE_BODY = Object.freeze({
  error: INVITE_ROUTE_NOT_AVAILABLE_CODE,
});
const CONFLICT_BODY = Object.freeze({
  error: INVITE_ROUTE_CONFLICT_CODE,
});
const UNAVAILABLE_BODY = Object.freeze({
  error: INVITE_ROUTE_UNAVAILABLE_CODE,
});
const CSRF_REJECTED_BODY = Object.freeze({
  error: INVITE_ROUTE_CSRF_REJECTED_CODE,
});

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

type RouteObject = Record<string, unknown>;

type InviteStatus = InviteView["status"];

const INVITE_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "DECLINED",
  "REVOKED",
  "EXPIRED",
] as const satisfies readonly InviteStatus[];

const INVITE_LIFECYCLE_INPUT_INVALID_CODE =
  "INVITE_LIFECYCLE_INPUT_INVALID" as const;
const INVITE_LIFECYCLE_CONFLICT_CODE = "INVITE_LIFECYCLE_CONFLICT" as const;

function parseInviteRole(value: unknown): InviteView["roleKey"] {
  if (!isProjectRole(value)) {
    throw new TypeError("Invite role is invalid.");
  }
  return value;
}

function isInviteStatus(value: unknown): value is InviteStatus {
  return (
    typeof value === "string" &&
    INVITE_STATUSES.some((status) => status === value)
  );
}

function parseInviteStatus(value: unknown): InviteStatus {
  if (!isInviteStatus(value)) {
    throw new TypeError("Invite status is invalid.");
  }
  return value;
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseInviteId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    throw new TypeError("Invite ID is invalid.");
  }
  return value;
}

function normalizeInviteRecipientEmail(value: unknown): string {
  if (typeof value !== "string") {
    throw new TypeError("Invite recipient email is invalid.");
  }

  const normalized = value.trim().toLowerCase();
  const separator = normalized.indexOf("@");
  const lastSeparator = normalized.lastIndexOf("@");
  const localPart = separator > 0 ? normalized.slice(0, separator) : "";
  const domain = separator >= 0 ? normalized.slice(separator + 1) : "";
  if (
    normalized.length < 3 ||
    normalized.length > 320 ||
    separator <= 0 ||
    separator !== lastSeparator ||
    domain.length === 0 ||
    localPart.length > 64 ||
    domain.length > 255 ||
    /\s/u.test(normalized) ||
    /[\u0000-\u001f\u007f]/u.test(normalized) ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..")
  ) {
    throw new TypeError("Invite recipient email is invalid.");
  }

  return normalized;
}

function parseInviteTokenHash(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new TypeError("Invite token hash is invalid.");
  }
  return value;
}

function parseInviteExpectedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2_147_483_647
  ) {
    throw new TypeError("Invite version is invalid.");
  }
  return value;
}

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

export function isPlainRecord(value: unknown): value is RouteObject {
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

export function readDataProperty(
  value: RouteObject,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

export function hasExactDataKeys(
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

function isIssuedProjectContext(value: unknown): value is ProjectContext {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, ["projectId"])
  ) {
    return false;
  }

  try {
    parseProjectId(readDataProperty(value, "projectId"));
    return true;
  } catch {
    return false;
  }
}

/**
 * The authorization/resolve dependencies issue this server-side context.
 * Keep its object identity so the downstream persistence boundary can perform
 * its canonical context-token check.
 */
function requireProjectContext(value: unknown): ProjectContext {
  if (!isIssuedProjectContext(value)) {
    throw new TypeError("Invite project context is invalid.");
  }
  return value;
}

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function isFiniteDate(value: unknown): value is Date {
  if (!(value instanceof Date)) return false;
  try {
    return Number.isFinite(Date.prototype.getTime.call(value));
  } catch {
    return false;
  }
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

export function inviteResponse(
  body: Readonly<Record<string, unknown>>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function inviteErrorResponse(
  code: InviteRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case INVITE_ROUTE_ACCESS_DENIED_CODE:
      return inviteResponse(ACCESS_DENIED_BODY, status);
    case INVITE_ROUTE_REQUEST_INVALID_CODE:
      return inviteResponse(REQUEST_INVALID_BODY, status);
    case INVITE_ROUTE_NOT_AVAILABLE_CODE:
      return inviteResponse(NOT_AVAILABLE_BODY, status);
    case INVITE_ROUTE_CONFLICT_CODE:
      return inviteResponse(CONFLICT_BODY, status);
    case INVITE_ROUTE_CSRF_REJECTED_CODE:
      return inviteResponse(CSRF_REJECTED_BODY, status);
    case INVITE_ROUTE_UNAVAILABLE_CODE:
      return inviteResponse(UNAVAILABLE_BODY, status);
  }

  return inviteResponse(UNAVAILABLE_BODY, 503);
}

export function inviteAccessDeniedResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_ACCESS_DENIED_CODE, 403);
}

export function inviteRequestInvalidResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_REQUEST_INVALID_CODE, 400);
}

export function inviteNotAvailableResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_NOT_AVAILABLE_CODE, 404);
}

export function inviteConflictResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_CONFLICT_CODE, 409);
}

export function inviteUnavailableResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_UNAVAILABLE_CODE, 503);
}

export function inviteCsrfRejectedResponse(): Response {
  return inviteErrorResponse(INVITE_ROUTE_CSRF_REJECTED_CODE, 403);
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
): Promise<string | null> {
  const params = await readRouteParams(context, ["projectId"]);
  if (params === null) return null;

  try {
    return parseProjectId(readDataProperty(params, "projectId"));
  } catch {
    return null;
  }
}

export async function readProjectAndInviteIdParams(
  context: unknown,
): Promise<Readonly<{ projectId: string; inviteId: string }> | null> {
  const params = await readRouteParams(context, ["projectId", "inviteId"]);
  if (params === null) return null;

  try {
    return Object.freeze({
      projectId: parseProjectId(readDataProperty(params, "projectId")),
      inviteId: parseInviteId(readDataProperty(params, "inviteId")),
    });
  } catch {
    return null;
  }
}

export async function readTokenParam(
  context: unknown,
): Promise<string | null> {
  const params = await readRouteParams(context, ["token"]);
  if (params === null) return null;
  const token = readDataProperty(params, "token");
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    token !== token.trim() ||
    /\s/u.test(token) ||
    /[\u0000-\u001f\u007f]/u.test(token) ||
    /[\\/]/u.test(token)
  ) {
    return null;
  }
  return token;
}

export async function readInviteJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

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

export function toInviteAcceptanceSession(
  session: ProjectAuthorizationSession,
): Readonly<{
  applicationSessionId: string;
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}> {
  return Object.freeze({
    applicationSessionId: session.applicationSessionId,
    userId: session.userId,
    restoreGeneration: session.restoreGeneration,
    idleExpiresAt: cloneDate(session.idleExpiresAt),
    absoluteExpiresAt: cloneDate(session.absoluteExpiresAt),
  });
}

export function sessionRestoreGenerationNumber(
  session: ProjectAuthorizationSession,
): number | null {
  if (
    typeof session.restoreGeneration !== "bigint" ||
    session.restoreGeneration < 0n ||
    session.restoreGeneration > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    return null;
  }

  try {
    return parseRestoreGeneration(Number(session.restoreGeneration));
  } catch {
    return null;
  }
}

export async function deriveInviteTokenHash(
  token: string,
  hashToken: (token: string) => unknown,
): Promise<string | null> {
  let value: unknown;
  try {
    value = await hashToken(token);
  } catch {
    return null;
  }

  try {
    if (typeof value !== "string" || value.length === 0) return null;
    if (value !== value.trim() || /\s/u.test(value)) return null;
    if (/[\u0000-\u001f\u007f]/u.test(value)) return null;
    return parseInviteTokenHash(value);
  } catch {
    return null;
  }
}

export function validateInviteAcceptanceTarget(
  value: unknown,
): InviteAcceptanceTarget | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, ["projectContext", "inviteId", "expectedVersion"])
  ) {
    return null;
  }

  try {
    return Object.freeze({
      projectContext: requireProjectContext(
        readDataProperty(value, "projectContext"),
      ),
      inviteId: parseInviteId(readDataProperty(value, "inviteId")),
      expectedVersion: parseInviteExpectedVersion(
        readDataProperty(value, "expectedVersion"),
      ),
    });
  } catch {
    return null;
  }
}

function parseInviteView(value: unknown): InviteView | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, [
      "inviteId",
      "recipientEmail",
      "roleKey",
      "status",
      "expiresAt",
    ])
  ) {
    return null;
  }

  try {
    const inviteId = parseInviteId(readDataProperty(value, "inviteId"));
    const recipientEmail = normalizeInviteRecipientEmail(
      readDataProperty(value, "recipientEmail"),
    );
    const roleKey = parseInviteRole(readDataProperty(value, "roleKey"));
    const status = parseInviteStatus(readDataProperty(value, "status"));
    const expiresAt = readDataProperty(value, "expiresAt");
    if (!isFiniteDate(expiresAt)) return null;
    return Object.freeze({
      inviteId,
      recipientEmail,
      roleKey,
      status,
      expiresAt: cloneDate(expiresAt),
    });
  } catch {
    return null;
  }
}

export function serializeInviteView(
  value: unknown,
): Readonly<Record<string, unknown>> | null {
  const view = parseInviteView(value);
  if (view === null) return null;
  return Object.freeze({
    inviteId: view.inviteId,
    recipientEmail: view.recipientEmail,
    roleKey: view.roleKey,
    status: view.status,
    expiresAt: cloneDate(view.expiresAt),
  });
}

export function serializeInviteAdminView(
  value: unknown,
  expectedProjectId: string,
): Readonly<Record<string, unknown>> | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, [
      "projectId",
      "inviteId",
      "recipientEmail",
      "roleKey",
      "status",
      "expiresAt",
      "version",
    ])
  ) {
    return null;
  }

  const view = parseInviteView({
    inviteId: readDataProperty(value, "inviteId"),
    recipientEmail: readDataProperty(value, "recipientEmail"),
    roleKey: readDataProperty(value, "roleKey"),
    status: readDataProperty(value, "status"),
    expiresAt: readDataProperty(value, "expiresAt"),
  });
  if (view === null) return null;

  try {
    if (parseProjectId(readDataProperty(value, "projectId")) !== expectedProjectId) {
      return null;
    }
    const version = parseInviteExpectedVersion(readDataProperty(value, "version"));
    return Object.freeze({
      inviteId: view.inviteId,
      recipientEmail: view.recipientEmail,
      roleKey: view.roleKey,
      status: view.status,
      expiresAt: cloneDate(view.expiresAt),
      version,
    });
  } catch {
    return null;
  }
}

export function inviteLifecycleErrorResponse(error: unknown): Response {
  const code = readErrorCode(error);
  if (code === INVITE_LIFECYCLE_INPUT_INVALID_CODE) {
    return inviteRequestInvalidResponse();
  }
  if (code === INVITE_LIFECYCLE_CONFLICT_CODE) {
    return inviteConflictResponse();
  }
  return inviteUnavailableResponse();
}

export function readErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

function parseIssueBody(value: unknown): Readonly<{
  recipientEmail: string;
  roleKey: ReturnType<typeof parseInviteRole>;
  reissue: boolean;
}> | null {
  if (!isPlainRecord(value)) return null;

  const keys = hasExactDataKeys(value, ["recipientEmail", "roleKey"])
    ? ["recipientEmail", "roleKey"]
    : hasExactDataKeys(value, ["recipientEmail", "roleKey", "reissue"])
      ? ["recipientEmail", "roleKey", "reissue"]
      : null;
  if (keys === null) return null;

  try {
    const reissue =
      keys.length === 3 ? readDataProperty(value, "reissue") : false;
    if (typeof reissue !== "boolean") return null;
    return Object.freeze({
      recipientEmail: normalizeInviteRecipientEmail(
        readDataProperty(value, "recipientEmail"),
      ),
      roleKey: parseInviteRole(readDataProperty(value, "roleKey")),
      reissue,
    });
  } catch {
    return null;
  }
}

function isValidRouteDependencies(
  value: unknown,
): value is InviteCollectionRouteDependencies {
  if (!isPlainRecord(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "issue")) &&
    isCallable(readDataProperty(value, "reissue")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string"
  );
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

type ProductionRouteDependencies = Readonly<{
  invite?: unknown;
  allowedOrigin?: unknown;
}>;

async function readProductionRoute(): Promise<InviteCollectionRoute | null> {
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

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
import {
  isRequestPreApprovalStatus,
  isRequestStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state";
import type {
  ConversationMessageRecord,
  RequestRecord,
} from "@/src/control-server/persistence/request-repository";
import type {
  RequestApiError,
  RequestApiPort,
} from "@/src/control-server/request/request-api";
import type { ProjectContext } from
  "@/src/control-server/persistence/project-context";
import {
  parseProjectId,
  parseRestoreGeneration,
} from "@/src/shared/contracts";
import {
  type InternalApiLimitProfile,
  type InternalApiRequest,
} from "@/src/shared/internal-api-contract";

export const dynamic = "force-dynamic";

export const REQUEST_ROUTE_ACCESS_DENIED_CODE =
  "REQUEST_ACCESS_DENIED" as const;
export const REQUEST_ROUTE_REQUEST_INVALID_CODE =
  "REQUEST_REQUEST_INVALID" as const;
export const REQUEST_ROUTE_NOT_FOUND_CODE = "REQUEST_NOT_FOUND" as const;
export const REQUEST_ROUTE_VERSION_CONFLICT_CODE =
  "REQUEST_VERSION_CONFLICT" as const;
export const REQUEST_ROUTE_STATE_CONFLICT_CODE =
  "REQUEST_STATE_CONFLICT" as const;
export const REQUEST_ROUTE_CONFLICT_CODE = "REQUEST_CONFLICT" as const;
export const REQUEST_ROUTE_UNAVAILABLE_CODE =
  "REQUEST_UNAVAILABLE" as const;
export const REQUEST_ROUTE_CSRF_REJECTED_CODE =
  "AUTH_CSRF_REJECTED" as const;

export type RequestRouteErrorCode =
  | typeof REQUEST_ROUTE_ACCESS_DENIED_CODE
  | typeof REQUEST_ROUTE_REQUEST_INVALID_CODE
  | typeof REQUEST_ROUTE_NOT_FOUND_CODE
  | typeof REQUEST_ROUTE_VERSION_CONFLICT_CODE
  | typeof REQUEST_ROUTE_STATE_CONFLICT_CODE
  | typeof REQUEST_ROUTE_CONFLICT_CODE
  | typeof REQUEST_ROUTE_UNAVAILABLE_CODE
  | typeof REQUEST_ROUTE_CSRF_REJECTED_CODE;

const ACCESS_DENIED_BODY = Object.freeze({
  error: REQUEST_ROUTE_ACCESS_DENIED_CODE,
});
const REQUEST_INVALID_BODY = Object.freeze({
  error: REQUEST_ROUTE_REQUEST_INVALID_CODE,
});
const NOT_FOUND_BODY = Object.freeze({
  error: REQUEST_ROUTE_NOT_FOUND_CODE,
});
const VERSION_CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_VERSION_CONFLICT_CODE,
});
const STATE_CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_STATE_CONFLICT_CODE,
});
const CONFLICT_BODY = Object.freeze({
  error: REQUEST_ROUTE_CONFLICT_CODE,
});
const UNAVAILABLE_BODY = Object.freeze({
  error: REQUEST_ROUTE_UNAVAILABLE_CODE,
});
const CSRF_REJECTED_BODY = Object.freeze({
  error: REQUEST_ROUTE_CSRF_REJECTED_CODE,
});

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

type RouteObject = Record<string, unknown>;

const MAX_DATABASE_INT = 2_147_483_647;

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

export function isPlainRecord(value: unknown): value is RouteObject {
  if (!isObject(value) || Array.isArray(value)) return false;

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

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function hasProjectContextShape(value: unknown): value is ProjectContext {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["projectId"])) {
    return false;
  }

  try {
    parseProjectId(readDataProperty(value, "projectId"));
    return true;
  } catch {
    return false;
  }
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

function parseRequestId(value: unknown): string | null {
  return isSafeOpaqueIdentifier(value) ? value : null;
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

function isValidSession(value: unknown): value is ProjectAuthorizationSession {
  if (!isPlainRecord(value)) return false;
  const applicationSessionId = readDataProperty(value, "applicationSessionId");
  const userId = readDataProperty(value, "userId");
  const restoreGeneration = readDataProperty(value, "restoreGeneration");
  const idleExpiresAt = readDataProperty(value, "idleExpiresAt");
  const absoluteExpiresAt = readDataProperty(value, "absoluteExpiresAt");
  return (
    hasExactDataKeys(value, [
      "applicationSessionId",
      "userId",
      "restoreGeneration",
      "idleExpiresAt",
      "absoluteExpiresAt",
    ]) &&
    isSafeOpaqueIdentifier(applicationSessionId) &&
    isSafeOpaqueIdentifier(userId) &&
    typeof restoreGeneration === "bigint" &&
    restoreGeneration >= 0n &&
    isFiniteDate(idleExpiresAt) &&
    isFiniteDate(absoluteExpiresAt) &&
    idleExpiresAt.getTime() <= absoluteExpiresAt.getTime()
  );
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

export function requestResponse(
  body: Readonly<Record<string, unknown>>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function requestErrorResponse(
  code: RequestRouteErrorCode,
  status: number,
): Response {
  switch (code) {
    case REQUEST_ROUTE_ACCESS_DENIED_CODE:
      return requestResponse(ACCESS_DENIED_BODY, status);
    case REQUEST_ROUTE_REQUEST_INVALID_CODE:
      return requestResponse(REQUEST_INVALID_BODY, status);
    case REQUEST_ROUTE_NOT_FOUND_CODE:
      return requestResponse(NOT_FOUND_BODY, status);
    case REQUEST_ROUTE_VERSION_CONFLICT_CODE:
      return requestResponse(VERSION_CONFLICT_BODY, status);
    case REQUEST_ROUTE_STATE_CONFLICT_CODE:
      return requestResponse(STATE_CONFLICT_BODY, status);
    case REQUEST_ROUTE_CONFLICT_CODE:
      return requestResponse(CONFLICT_BODY, status);
    case REQUEST_ROUTE_CSRF_REJECTED_CODE:
      return requestResponse(CSRF_REJECTED_BODY, status);
    case REQUEST_ROUTE_UNAVAILABLE_CODE:
      return requestResponse(UNAVAILABLE_BODY, status);
  }

  return requestResponse(UNAVAILABLE_BODY, 503);
}

export function requestAccessDeniedResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_ACCESS_DENIED_CODE, 403);
}

export function requestInvalidResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_REQUEST_INVALID_CODE, 400);
}

export function requestNotFoundResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_NOT_FOUND_CODE, 404);
}

export function requestVersionConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_VERSION_CONFLICT_CODE, 409);
}

export function requestStateConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_STATE_CONFLICT_CODE, 409);
}

export function requestConflictResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_CONFLICT_CODE, 409);
}

export function requestUnavailableResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_UNAVAILABLE_CODE, 503);
}

export function requestCsrfRejectedResponse(): Response {
  return requestErrorResponse(REQUEST_ROUTE_CSRF_REJECTED_CODE, 403);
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

export async function readProjectAndRequestIdParams(
  context: unknown,
): Promise<Readonly<{ projectId: string; requestId: string }> | null> {
  const params = await readRouteParams(context, ["projectId", "requestId"]);
  if (params === null) return null;

  try {
    const projectId = parseProjectId(readDataProperty(params, "projectId"));
    const requestId = parseRequestId(readDataProperty(params, "requestId"));
    return requestId === null ? null : Object.freeze({ projectId, requestId });
  } catch {
    return null;
  }
}

export async function readRequestJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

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

function validVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_DATABASE_INT
  );
}

function validStatus(value: unknown): value is RequestStatus {
  return isRequestStatus(value);
}

function validRecordDate(value: unknown): value is Date {
  return isFiniteDate(value);
}

function parseRequestRecord(
  value: unknown,
  expectedProjectId: string,
): RequestRecord | null {
  if (!isPlainRecord(value)) return null;
  if (
    !hasExactDataKeys(value, [
      "projectId",
      "requestId",
      "requesterUserId",
      "version",
      "createdAt",
      "updatedAt",
      "status",
      "withdrawnAt",
      "withdrawnFromStatus",
    ])
  ) {
    return null;
  }

  const projectId = readDataProperty(value, "projectId");
  const requestId = readDataProperty(value, "requestId");
  const requesterUserId = readDataProperty(value, "requesterUserId");
  const version = readDataProperty(value, "version");
  const status = readDataProperty(value, "status");
  const withdrawnAt = readDataProperty(value, "withdrawnAt");
  const withdrawnFromStatus = readDataProperty(value, "withdrawnFromStatus");
  if (
    projectId !== expectedProjectId ||
    !isSafeOpaqueIdentifier(requestId) ||
    !isSafeOpaqueIdentifier(requesterUserId) ||
    !validVersion(version) ||
    !validStatus(status) ||
    !validRecordDate(readDataProperty(value, "createdAt")) ||
    !validRecordDate(readDataProperty(value, "updatedAt"))
  ) {
    return null;
  }

  if (status === "WITHDRAWN") {
    if (
      !validRecordDate(withdrawnAt) ||
      !isRequestPreApprovalStatus(withdrawnFromStatus)
    ) {
      return null;
    }
  } else if (withdrawnAt !== null || withdrawnFromStatus !== null) {
    return null;
  }

  return Object.freeze({
    projectId,
    requestId,
    requesterUserId,
    version,
    createdAt: cloneDate(readDataProperty(value, "createdAt") as Date),
    updatedAt: cloneDate(readDataProperty(value, "updatedAt") as Date),
    status,
    withdrawnAt:
      withdrawnAt === null ? null : cloneDate(withdrawnAt as Date),
    withdrawnFromStatus:
      withdrawnFromStatus === null
        ? null
        : (withdrawnFromStatus as Extract<
            RequestStatus,
            "REQUEST_INTAKE" | "CLARIFYING" | "CONTRACT_DRAFT" | "AWAITING_REQUESTER_APPROVAL"
          >),
  }) as RequestRecord;
}

export function serializeRequestRecord(
  value: unknown,
  expectedProjectId: string,
): Readonly<Record<string, unknown>> | null {
  const record = parseRequestRecord(value, expectedProjectId);
  if (record === null) return null;
  return Object.freeze({
    projectId: record.projectId,
    requestId: record.requestId,
    requesterUserId: record.requesterUserId,
    version: record.version,
    status: record.status,
    createdAt: cloneDate(record.createdAt),
    updatedAt: cloneDate(record.updatedAt),
    withdrawnAt:
      record.withdrawnAt === null ? null : cloneDate(record.withdrawnAt),
    withdrawnFromStatus: record.withdrawnFromStatus,
  });
}

function parseConversationMessage(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): ConversationMessageRecord | null {
  if (!isPlainRecord(value)) return null;
  if (
    !hasExactDataKeys(value, [
      "conversationMessageId",
      "projectId",
      "requestId",
      "authorUserId",
      "sequence",
      "messageKind",
      "body",
      "createdAt",
    ])
  ) {
    return null;
  }

  const sequence = readDataProperty(value, "sequence");
  const messageKind = readDataProperty(value, "messageKind");
  const body = readDataProperty(value, "body");
  if (
    readDataProperty(value, "projectId") !== expectedProjectId ||
    readDataProperty(value, "requestId") !== expectedRequestId ||
    !isSafeOpaqueIdentifier(readDataProperty(value, "conversationMessageId")) ||
    !isSafeOpaqueIdentifier(readDataProperty(value, "authorUserId")) ||
    (typeof sequence !== "bigint" &&
      !(typeof sequence === "number" && Number.isSafeInteger(sequence))) ||
    (typeof sequence === "bigint" && sequence < 0n) ||
    (typeof sequence === "number" && sequence < 0) ||
    (messageKind !== "QUESTION" && messageKind !== "ANSWER") ||
    typeof body !== "string" ||
    body.trim().length === 0 ||
    body.includes("\u0000") ||
    !validRecordDate(readDataProperty(value, "createdAt"))
  ) {
    return null;
  }

  return Object.freeze({
    conversationMessageId: readDataProperty(
      value,
      "conversationMessageId",
    ) as string,
    projectId: expectedProjectId,
    requestId: expectedRequestId,
    authorUserId: readDataProperty(value, "authorUserId") as string,
    sequence:
      typeof sequence === "bigint" ? sequence : BigInt(sequence as number),
    messageKind,
    body,
    createdAt: cloneDate(readDataProperty(value, "createdAt") as Date),
  });
}

export function serializeConversationMessage(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): Readonly<Record<string, unknown>> | null {
  const message = parseConversationMessage(
    value,
    expectedProjectId,
    expectedRequestId,
  );
  if (message === null) return null;
  return Object.freeze({
    conversationMessageId: message.conversationMessageId,
    requestId: message.requestId,
    authorUserId: message.authorUserId,
    sequence: message.sequence.toString(),
    messageKind: message.messageKind,
    body: message.body,
    createdAt: cloneDate(message.createdAt),
  });
}

export function serializeConversationMessages(
  value: unknown,
  expectedProjectId: string,
  expectedRequestId: string,
): readonly Readonly<Record<string, unknown>>[] | null {
  if (!Array.isArray(value)) return null;
  const serialized: Readonly<Record<string, unknown>>[] = [];
  for (const message of value) {
    const current = serializeConversationMessage(
      message,
      expectedProjectId,
      expectedRequestId,
    );
    if (current === null) return null;
    serialized.push(current);
  }
  return Object.freeze(serialized);
}

function readErrorCode(error: unknown): string | undefined {
  if (!isObject(error)) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export function requestApiErrorResponse(error: unknown): Response {
  switch (readErrorCode(error) as RequestApiError["code"] | undefined) {
    case "REQUEST_API_INPUT_INVALID":
      return requestInvalidResponse();
    case "REQUEST_API_NOT_FOUND":
      return requestNotFoundResponse();
    case "REQUEST_API_VERSION_CONFLICT":
      return requestVersionConflictResponse();
    case "REQUEST_API_STATE_TRANSITION_INVALID":
      return requestStateConflictResponse();
    case "REQUEST_API_CONFLICT":
      return requestConflictResponse();
    case "REQUEST_API_INVARIANT_VIOLATION":
      return requestUnavailableResponse();
    default:
      return requestUnavailableResponse();
  }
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

function parseCreateBody(value: unknown): boolean {
  // Request IDs are server-owned; the public create body intentionally has no
  // identifier field.
  return isPlainRecord(value) && hasExactDataKeys(value, []);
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

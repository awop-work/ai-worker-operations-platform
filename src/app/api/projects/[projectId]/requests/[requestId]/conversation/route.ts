import type { ConversationMessageRecord } from
  "@/src/control-server/persistence/request-repository";
import {
  requestApiErrorResponse,
  readAuthorizedRequestTarget,
  readDataProperty,
  readRequestJson,
  readProjectAndRequestIdParams,
  requestCsrfRejectedResponse,
  requestInvalidResponse,
  requestMutationHasValidCsrf,
  requestNotFoundResponse,
  requestResponse,
  requestUnavailableResponse,
  requireRequestRouteDependencies,
  serializeConversationMessages,
  serializeConversationMessage,
  sessionRestoreGenerationNumber,
  hasExactDataKeys,
  isPlainRecord,
  readProductionRequestRouteDependencies,
  type RequestItemRouteContext,
  type RequestRouteDependencies,
} from "@/src/app/api/projects/[projectId]/requests/route";

export const dynamic = "force-dynamic";

type ParsedConversationBody = Readonly<{
  conversationMessageId?: string;
  sequence?: number | string;
  messageKind: "QUESTION" | "ANSWER";
  body: string;
}>;

const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;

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

function isSequence(value: unknown): value is number | string {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 0;
  }
  if (typeof value !== "string" || !/^\d+$/u.test(value)) return false;
  try {
    return BigInt(value) <= MAX_POSTGRES_BIGINT;
  } catch {
    return false;
  }
}

function parseConversationBody(
  value: unknown,
): ParsedConversationBody | null {
  if (!isPlainRecord(value)) return null;
  const keySets = [
    ["messageKind", "body"],
    ["messageKind", "body", "sequence"],
    ["messageKind", "body", "conversationMessageId"],
    ["messageKind", "body", "sequence", "conversationMessageId"],
  ] as const;
  const keys = keySets.find((candidate) => hasExactDataKeys(value, candidate));
  if (keys === undefined) return null;

  const messageKind = readDataProperty(value, "messageKind");
  const body = readDataProperty(value, "body");
  if (
    (messageKind !== "QUESTION" && messageKind !== "ANSWER") ||
    typeof body !== "string" ||
    body.trim().length === 0 ||
    body.includes("\u0000")
  ) {
    return null;
  }

  const hasConversationMessageId = Object.prototype.hasOwnProperty.call(
    value,
    "conversationMessageId",
  );
  const hasSequence = Object.prototype.hasOwnProperty.call(
    value,
    "sequence",
  );
  const conversationMessageId = hasConversationMessageId
    ? readDataProperty(value, "conversationMessageId")
    : undefined;
  const sequence = hasSequence
    ? readDataProperty(value, "sequence")
    : undefined;
  if (
    (conversationMessageId !== undefined &&
      !isSafeOpaqueIdentifier(conversationMessageId)) ||
    (sequence !== undefined && !isSequence(sequence))
  ) {
    return null;
  }

  return Object.freeze({
    ...(conversationMessageId === undefined
      ? {}
      : { conversationMessageId }),
    ...(sequence === undefined ? {} : { sequence }),
    messageKind,
    body,
  });
}

function privateResponseForAuthentication(response: Response): Response {
  return response.status === 503 ? response : requestNotFoundResponse();
}

async function handleGet(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<Response> {
  const target = await readAuthorizedRequestTarget(
    request,
    context,
    dependencies,
  );
  if ("response" in target) {
    return privateResponseForAuthentication(target.response);
  }

  let messages: readonly ConversationMessageRecord[] | null;
  try {
    messages = await dependencies.requestApi.listConversationMessages({
      projectContext: target.projectContext,
      requestId: target.requestId,
      requesterUserId: target.session.userId,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }
  if (messages === null) return requestNotFoundResponse();

  const serialized = serializeConversationMessages(
    messages,
    target.projectId,
    target.requestId,
  );
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse({ messages: serialized });
}

async function handlePost(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<Response> {
  const targetParams = await readProjectAndRequestIdParams(context);
  if (targetParams === null) return requestInvalidResponse();
  if (!requestMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return requestCsrfRejectedResponse();
  }

  const body = parseConversationBody(await readRequestJson(request));
  if (body === null) return requestInvalidResponse();

  const target = await readAuthorizedRequestTarget(
    request,
    context,
    dependencies,
  );
  if ("response" in target) {
    return privateResponseForAuthentication(target.response);
  }

  const restoreGeneration = sessionRestoreGenerationNumber(
    target.session,
  );
  if (restoreGeneration === null) return requestUnavailableResponse();

  let message: ConversationMessageRecord;
  try {
    message = await dependencies.requestApi.appendConversationMessage({
      projectContext: target.projectContext,
      requestId: target.requestId,
      requesterUserId: target.session.userId,
      restoreGeneration,
      ...(body.conversationMessageId === undefined
        ? {}
        : { conversationMessageId: body.conversationMessageId }),
      ...(body.sequence === undefined ? {} : { sequence: body.sequence }),
      messageKind: body.messageKind,
      body: body.body,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }

  const serialized = serializeConversationMessage(
    message,
    target.projectId,
    target.requestId,
  );
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse(serialized, 201);
}

export type RequestConversationRoute = Readonly<{
  GET: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
  POST: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
}>;

export function createRequestConversationRoute(
  input: RequestRouteDependencies,
): RequestConversationRoute {
  const dependencies = requireRequestRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: RequestItemRouteContext) =>
      handleGet(request, context, dependencies),
    POST: (request: Request, context: RequestItemRouteContext) =>
      handlePost(request, context, dependencies),
  });
}

export async function GET(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestConversationRoute(dependencies).GET(request, context);
}

export async function POST(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestConversationRoute(dependencies).POST(request, context);
}

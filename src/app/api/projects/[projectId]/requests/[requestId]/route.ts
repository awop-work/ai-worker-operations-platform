import {
  isRequestStatus,
  type RequestStatus,
} from "@/src/control-server/request/request-state";
import type { RequestRecord } from
  "@/src/control-server/persistence/request-repository";
import {
  requestApiErrorResponse,
  readAuthorizedRequestTarget,
  readAuthorizedRequesterTarget,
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
  serializeRequestRecord,
  sessionRestoreGenerationNumber,
  hasExactDataKeys,
  isPlainRecord,
  readProductionRequestRouteDependencies,
  type RequestItemRouteContext,
  type RequestRouteDependencies,
} from "@/src/app/api/projects/[projectId]/requests/route";

export const dynamic = "force-dynamic";

type ParsedTransition = Readonly<{
  expectedVersion: number;
  toStatus: RequestStatus;
}>;

type ParsedWithdraw = Readonly<{
  expectedVersion: number;
}>;

function validExpectedVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 2_147_483_647
  );
}

function parseTransitionBody(value: unknown): ParsedTransition | null {
  if (!isPlainRecord(value)) return null;
  const withActor = hasExactDataKeys(value, [
    "expectedVersion",
    "toStatus",
    "actor",
  ]);
  if (
    !withActor &&
    !hasExactDataKeys(value, ["expectedVersion", "toStatus"])
  ) {
    return null;
  }

  if (withActor && readDataProperty(value, "actor") !== "REQUESTER") {
    return null;
  }
  const expectedVersion = readDataProperty(value, "expectedVersion");
  const toStatus = readDataProperty(value, "toStatus");
  if (!validExpectedVersion(expectedVersion) || !isRequestStatus(toStatus)) {
    return null;
  }

  // RequestApi rejects APPROVED as a capability owned by the later Approval
  // transaction ticket. Keeping it parseable lets that rejection remain a
  // conflict rather than turning a valid state name into malformed input.
  return Object.freeze({ expectedVersion, toStatus });
}

function parseWithdrawBody(value: unknown): ParsedWithdraw | null {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["expectedVersion"])) {
    return null;
  }
  const expectedVersion = readDataProperty(value, "expectedVersion");
  return validExpectedVersion(expectedVersion)
    ? Object.freeze({ expectedVersion })
    : null;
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

  let record: RequestRecord | null;
  try {
    record = await dependencies.requestApi.read({
      projectContext: target.projectContext,
      requestId: target.requestId,
      requesterUserId: target.session.userId,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }
  if (record === null) return requestNotFoundResponse();

  const serialized = serializeRequestRecord(record, target.projectId);
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse(serialized);
}

async function handlePatch(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<Response> {
  const targetParams = await readProjectAndRequestIdParams(context);
  if (targetParams === null) return requestInvalidResponse();
  if (!requestMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return requestCsrfRejectedResponse();
  }

  const body = parseTransitionBody(await readRequestJson(request));
  if (body === null) return requestInvalidResponse();

  const target = await readAuthorizedRequesterTarget(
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

  let record: RequestRecord;
  try {
    record = await dependencies.requestApi.transition({
      projectContext: target.projectContext,
      requestId: target.requestId,
      requesterUserId: target.session.userId,
      restoreGeneration,
      expectedVersion: body.expectedVersion,
      toStatus: body.toStatus,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }

  const serialized = serializeRequestRecord(record, target.projectId);
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse(serialized);
}

async function handleDelete(
  request: Request,
  context: RequestItemRouteContext,
  dependencies: RequestRouteDependencies,
): Promise<Response> {
  const targetParams = await readProjectAndRequestIdParams(context);
  if (targetParams === null) return requestInvalidResponse();
  if (!requestMutationHasValidCsrf(request, dependencies.allowedOrigin)) {
    return requestCsrfRejectedResponse();
  }

  const body = parseWithdrawBody(await readRequestJson(request));
  if (body === null) return requestInvalidResponse();

  const target = await readAuthorizedRequesterTarget(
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

  let record: RequestRecord;
  try {
    record = await dependencies.requestApi.withdraw({
      projectContext: target.projectContext,
      requestId: target.requestId,
      requesterUserId: target.session.userId,
      restoreGeneration,
      expectedVersion: body.expectedVersion,
    });
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }

  const serialized = serializeRequestRecord(record, target.projectId);
  return serialized === null
    ? requestUnavailableResponse()
    : requestResponse(serialized);
}

export type RequestItemRoute = Readonly<{
  GET: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
  PATCH: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
  DELETE: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
}>;

export function createRequestItemRoute(
  input: RequestRouteDependencies,
): RequestItemRoute {
  const dependencies = requireRequestRouteDependencies(input);
  return Object.freeze({
    GET: (request: Request, context: RequestItemRouteContext) =>
      handleGet(request, context, dependencies),
    PATCH: (request: Request, context: RequestItemRouteContext) =>
      handlePatch(request, context, dependencies),
    DELETE: (request: Request, context: RequestItemRouteContext) =>
      handleDelete(request, context, dependencies),
  });
}

export async function GET(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestItemRoute(dependencies).GET(request, context);
}

export async function PATCH(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestItemRoute(dependencies).PATCH(request, context);
}

export async function DELETE(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestItemRoute(dependencies).DELETE(request, context);
}

import type { RequesterApprovalResult } from
  "@/src/control-server/persistence/task-contract-approval/store";
import {
  requestApiErrorResponse,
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

type ParsedApprovalBody = Readonly<{
  contractVersionId: string;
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

function validOpaqueIdentifier(value: unknown): value is string {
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

function parseApprovalBody(value: unknown): ParsedApprovalBody | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, ["contractVersionId", "expectedVersion"])
  ) {
    return null;
  }
  const contractVersionId = readDataProperty(value, "contractVersionId");
  const expectedVersion = readDataProperty(value, "expectedVersion");
  if (
    !validOpaqueIdentifier(contractVersionId) ||
    !validExpectedVersion(expectedVersion)
  ) {
    return null;
  }
  return Object.freeze({ contractVersionId, expectedVersion });
}

function privateResponseForAuthentication(response: Response): Response {
  return response.status === 503 ? response : requestNotFoundResponse();
}

function serializeApprovalRecord(
  value: unknown,
  expectedProjectId: string,
): Readonly<Record<string, unknown>> | null {
  if (!isPlainRecord(value)) return null;
  if (
    !hasExactDataKeys(value, [
      "projectId",
      "approvalId",
      "contractVersionId",
      "requesterUserId",
      "decision",
      "reason",
      "decidedAt",
    ])
  ) {
    return null;
  }
  const projectId = readDataProperty(value, "projectId");
  const approvalId = readDataProperty(value, "approvalId");
  const contractVersionId = readDataProperty(value, "contractVersionId");
  const requesterUserId = readDataProperty(value, "requesterUserId");
  const decision = readDataProperty(value, "decision");
  const reason = readDataProperty(value, "reason");
  const decidedAt = readDataProperty(value, "decidedAt");
  if (
    projectId !== expectedProjectId ||
    !validOpaqueIdentifier(approvalId) ||
    !validOpaqueIdentifier(contractVersionId) ||
    !validOpaqueIdentifier(requesterUserId) ||
    decision !== "APPROVED" ||
    (reason !== null && typeof reason !== "string") ||
    !(decidedAt instanceof Date) ||
    !Number.isFinite(decidedAt.getTime())
  ) {
    return null;
  }
  return Object.freeze({
    projectId,
    approvalId,
    contractVersionId,
    requesterUserId,
    decision,
    reason,
    decidedAt: new Date(decidedAt.getTime()),
  });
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

  const body = parseApprovalBody(await readRequestJson(request));
  if (body === null) return requestInvalidResponse();

  const target = await readAuthorizedRequesterTarget(
    request,
    context,
    dependencies,
  );
  if ("response" in target) {
    return privateResponseForAuthentication(target.response);
  }

  const restoreGeneration = sessionRestoreGenerationNumber(target.session);
  if (restoreGeneration === null) return requestUnavailableResponse();

  const approve = Reflect.get(dependencies.requestApi, "approve");
  if (typeof approve !== "function") return requestUnavailableResponse();

  let result: RequesterApprovalResult;
  try {
    result = (await Reflect.apply(approve, dependencies.requestApi, [
      {
        projectContext: target.projectContext,
        requestId: target.requestId,
        requesterUserId: target.session.userId,
        restoreGeneration,
        contractVersionId: body.contractVersionId,
        expectedVersion: body.expectedVersion,
      },
    ])) as RequesterApprovalResult;
  } catch (error: unknown) {
    return requestApiErrorResponse(error);
  }

  const serializedRequest = serializeRequestRecord(
    result.request,
    target.projectId,
  );
  const serializedApproval = serializeApprovalRecord(
    result.approval,
    target.projectId,
  );
  return serializedRequest === null || serializedApproval === null
    ? requestUnavailableResponse()
    : requestResponse({
        request: serializedRequest,
        approval: serializedApproval,
      });
}

export type RequestApprovalRoute = Readonly<{
  POST: (
    request: Request,
    context: RequestItemRouteContext,
  ) => Promise<Response>;
}>;

export function createRequestApprovalRoute(
  input: RequestRouteDependencies,
): RequestApprovalRoute {
  const dependencies = requireRequestRouteDependencies(input);
  return Object.freeze({
    POST: (request: Request, context: RequestItemRouteContext) =>
      handlePost(request, context, dependencies),
  });
}

export async function POST(
  request: Request,
  context: RequestItemRouteContext,
): Promise<Response> {
  const dependencies = await readProductionRequestRouteDependencies();
  return dependencies === null
    ? requestUnavailableResponse()
    : createRequestApprovalRoute(dependencies).POST(request, context);
}

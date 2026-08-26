import { getAuthServerRouteDependencies } from "@/src/instrumentation";
import {
  clearCsrfCookie,
  CSRF_TOKEN_HEADER_NAME,
  validateCsrfRequest,
} from "@/src/auth/csrf";
import {
  clearApplicationSessionCookie,
  parseApplicationSessionCookie,
} from "@/src/auth/session-cookie";

const CSRF_REJECTION_BODY = {
  error: "AUTH_CSRF_REJECTED",
} as const;
function csrfRejectedResponse(): Response {
  return Response.json(CSRF_REJECTION_BODY, { status: 403 });
}

function sessionStoreFailureResponse(): Response {
  return new Response(null, { status: 503 });
}

function logoutSuccessResponse(secure: boolean): Response {
  const headers = new Headers();
  headers.append("Set-Cookie", clearApplicationSessionCookie({ secure }));
  headers.append("Set-Cookie", clearCsrfCookie({ secure }));
  return new Response(null, { status: 204, headers });
}

export async function POST(request: Request): Promise<Response> {
  let routeDependencies: ReturnType<
    typeof getAuthServerRouteDependencies
  >;

  try {
    routeDependencies = getAuthServerRouteDependencies();
  } catch {
    return sessionStoreFailureResponse();
  }

  const cookieHeader = request.headers.get("cookie");
  const csrfTokenHeader = request.headers.get(CSRF_TOKEN_HEADER_NAME);
  const originHeader = request.headers.get("origin");

  if (
    !validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader,
      originHeader,
      allowedOrigin: routeDependencies.allowedOrigin,
    })
  ) {
    return csrfRejectedResponse();
  }

  const sessionMaterial = parseApplicationSessionCookie(cookieHeader);

  try {
    await routeDependencies.revoke(sessionMaterial);
    return logoutSuccessResponse(routeDependencies.secure);
  } catch {
    return sessionStoreFailureResponse();
  }
}

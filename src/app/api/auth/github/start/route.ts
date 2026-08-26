import { getAuthServerOAuthRouteDependencies } from "@/src/instrumentation";

const PROVIDER_ID = "github" as const;
const CALLBACK_ROUTE_ID = "/api/auth/github/callback" as const;
const TRANSACTION_BINDING = "github-login" as const;

const AUTH_FAILURE_BODY = {
  error: "AUTH_GITHUB_OAUTH_FAILED",
} as const;

function authFailureResponse(): Response {
  return Response.json(AUTH_FAILURE_BODY, { status: 401 });
}

export async function GET(): Promise<Response> {
  try {
    const dependencies = getAuthServerOAuthRouteDependencies();
    const issuedState = await dependencies.issueState({
      providerId: PROVIDER_ID,
      callbackRouteId: CALLBACK_ROUTE_ID,
      transactionBinding: TRANSACTION_BINDING,
    });
    const authorizationUrl = dependencies.createAuthorizationUrl(
      issuedState.material,
    );
    return Response.redirect(authorizationUrl, 302);
  } catch {
    return authFailureResponse();
  }
}

import { getAuthServerOAuthRouteDependencies } from "@/src/instrumentation";
import {
  createGitHubOAuthTransactionBinding,
  GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
} from "@/src/auth/github-oauth";

const PROVIDER_ID = "github" as const;
const CALLBACK_ROUTE_ID = "/api/auth/github/callback" as const;
const COOKIE_PATH = "/" as const;
const COOKIE_SAME_SITE = "Lax" as const;

const AUTH_FAILURE_BODY = {
  error: "AUTH_GITHUB_OAUTH_FAILED",
} as const;

function authFailureResponse(): Response {
  return Response.json(AUTH_FAILURE_BODY, { status: 401 });
}

function serializeTransactionBindingCookie(
  binding: string,
  secure: boolean,
): string {
  const attributes = [
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${binding}`,
    `Path=${COOKIE_PATH}`,
    "HttpOnly",
    `SameSite=${COOKIE_SAME_SITE}`,
  ];
  if (secure) {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export async function GET(): Promise<Response> {
  try {
    const dependencies = getAuthServerOAuthRouteDependencies();
    const transactionBinding = createGitHubOAuthTransactionBinding();
    const issuedState = await dependencies.issueState({
      providerId: PROVIDER_ID,
      callbackRouteId: CALLBACK_ROUTE_ID,
      transactionBinding,
    });
    const authorizationUrl = dependencies.createAuthorizationUrl(
      issuedState.material,
    );
    const headers = new Headers({ Location: authorizationUrl });
    headers.append(
      "Set-Cookie",
      serializeTransactionBindingCookie(transactionBinding, dependencies.secure),
    );
    return new Response(null, { status: 302, headers });
  } catch {
    return authFailureResponse();
  }
}

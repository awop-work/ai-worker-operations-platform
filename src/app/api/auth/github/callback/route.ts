import { getAuthServerOAuthRouteDependencies } from "@/src/instrumentation";
import { generateCsrfToken, serializeCsrfCookie } from "@/src/auth/csrf";
import { serializeApplicationSessionCookie } from "@/src/auth/session-cookie";

const PROVIDER_ID = "github" as const;
const CALLBACK_ROUTE_ID = "/api/auth/github/callback" as const;
const TRANSACTION_BINDING = "github-login" as const;

const AUTH_FAILURE_BODY = {
  error: "AUTH_GITHUB_OAUTH_FAILED",
} as const;

function authFailureResponse(): Response {
  return Response.json(AUTH_FAILURE_BODY, { status: 401 });
}

function readSingleQueryParameter(url: URL, name: string): string | null {
  const values = url.searchParams.getAll(name);
  if (values.length !== 1) {
    return null;
  }

  const value = values[0];
  return value === undefined || value.length === 0 ? null : value;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const dependencies = getAuthServerOAuthRouteDependencies();
    const url = new URL(request.url);
    const stateMaterial = readSingleQueryParameter(url, "state");
    if (stateMaterial === null) {
      return authFailureResponse();
    }

    const consumed = await dependencies.consumeState({
      material: stateMaterial,
      providerId: PROVIDER_ID,
      callbackRouteId: CALLBACK_ROUTE_ID,
      transactionBinding: TRANSACTION_BINDING,
    });
    if (!consumed) {
      return authFailureResponse();
    }

    if (url.searchParams.has("error")) {
      return authFailureResponse();
    }

    const code = readSingleQueryParameter(url, "code");
    if (code === null) {
      return authFailureResponse();
    }

    const identity = await dependencies.authenticate(code);
    const user = await dependencies.upsertGithubIdentity(identity);
    const session = await dependencies.issueApplicationSession(user.userId);
    const csrfToken = generateCsrfToken();

    const headers = new Headers();
    headers.append(
      "Set-Cookie",
      serializeApplicationSessionCookie(session.material, {
        secure: dependencies.secure,
        idleExpiresAt: session.idleExpiresAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
      }),
    );
    headers.append(
      "Set-Cookie",
      serializeCsrfCookie(csrfToken, { secure: dependencies.secure }),
    );

    return new Response(null, { status: 204, headers });
  } catch {
    return authFailureResponse();
  }
}

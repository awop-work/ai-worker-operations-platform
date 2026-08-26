import { getAuthServerOAuthRouteDependencies } from "@/src/instrumentation";
import { generateCsrfToken, serializeCsrfCookie } from "@/src/auth/csrf";
import { serializeApplicationSessionCookie } from "@/src/auth/session-cookie";
import {
  GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  isGitHubOAuthTransactionBinding,
} from "@/src/auth/github-oauth";

const PROVIDER_ID = "github" as const;
const CALLBACK_ROUTE_ID = "/api/auth/github/callback" as const;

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

function readTransactionBindingCookie(header: unknown): string | null {
  if (typeof header !== "string" || header.length === 0) {
    return null;
  }

  let found: string | undefined;
  for (const segment of header.split(";")) {
    const trimmedSegment = segment.trim();
    if (trimmedSegment === GITHUB_OAUTH_TRANSACTION_COOKIE_NAME) {
      return null;
    }

    const separator = trimmedSegment.indexOf("=");
    if (separator <= 0) {
      continue;
    }

    const name = trimmedSegment.slice(0, separator).trim();
    if (name !== GITHUB_OAUTH_TRANSACTION_COOKIE_NAME) {
      continue;
    }

    if (found !== undefined) {
      return null;
    }

    const binding = trimmedSegment.slice(separator + 1).trim();
    if (!isGitHubOAuthTransactionBinding(binding)) {
      return null;
    }
    found = binding;
  }

  return found ?? null;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const dependencies = getAuthServerOAuthRouteDependencies();
    const url = new URL(request.url);
    const stateMaterial = readSingleQueryParameter(url, "state");
    if (stateMaterial === null) {
      return authFailureResponse();
    }

    const transactionBinding = readTransactionBindingCookie(
      request.headers.get("cookie"),
    );
    if (transactionBinding === null) {
      return authFailureResponse();
    }

    const consumed = await dependencies.consumeState({
      material: stateMaterial,
      providerId: PROVIDER_ID,
      callbackRouteId: CALLBACK_ROUTE_ID,
      transactionBinding,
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

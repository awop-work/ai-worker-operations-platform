import { randomBytes } from "node:crypto";

export const GITHUB_AUTHORIZATION_ENDPOINT =
  "https://github.com/login/oauth/authorize" as const;
export const GITHUB_ACCESS_TOKEN_ENDPOINT =
  "https://github.com/login/oauth/access_token" as const;
export const GITHUB_USER_ENDPOINT = "https://api.github.com/user" as const;

export const GITHUB_OAUTH_AUTHENTICATION_FAILED =
  "AUTH_GITHUB_OAUTH_FAILED" as const;
export const GITHUB_OAUTH_CONFIGURATION_INVALID =
  "AUTH_GITHUB_OAUTH_CONFIGURATION_INVALID" as const;
export const GITHUB_OAUTH_TRANSACTION_COOKIE_NAME =
  "__awop_oauth_transaction" as const;
export const GITHUB_OAUTH_TRANSACTION_BINDING_BYTES = 32 as const;

const GITHUB_OAUTH_TRANSACTION_BINDING_LENGTH = Math.ceil(
  (GITHUB_OAUTH_TRANSACTION_BINDING_BYTES * 8) / 6,
);

const MAX_CLIENT_ID_LENGTH = 256;
const MAX_CLIENT_SECRET_LENGTH = 512;
const MAX_CALLBACK_URI_LENGTH = 2048;
const MAX_OAUTH_VALUE_LENGTH = 4096;
const MAX_ACCOUNT_NAME_LENGTH = 256;

export class GitHubOAuthAuthenticationError extends Error {
  readonly code = GITHUB_OAUTH_AUTHENTICATION_FAILED;

  constructor() {
    super("GitHub authentication failed.");
    this.name = "GitHubOAuthAuthenticationError";
  }
}

export class GitHubOAuthConfigurationError extends Error {
  readonly code = GITHUB_OAUTH_CONFIGURATION_INVALID;

  constructor() {
    super("GitHub OAuth configuration is invalid.");
    this.name = "GitHubOAuthConfigurationError";
  }
}

export type GitHubIdentity = Readonly<{
  githubNumericId: bigint;
  githubAccountName: string;
}>;

export type GitHubOAuthFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export type GitHubOAuthProviderConfig = Readonly<{
  clientId: unknown;
  clientSecret: unknown;
  callbackUri: unknown;
  fetch: unknown;
}>;

export type GitHubOAuthProvider = Readonly<{
  createAuthorizationUrl(state: unknown): string;
  authenticate(code: unknown): Promise<GitHubIdentity>;
}>;

export function createGitHubOAuthTransactionBinding(): string {
  return randomBytes(GITHUB_OAUTH_TRANSACTION_BINDING_BYTES).toString(
    "base64url",
  );
}

export function isGitHubOAuthTransactionBinding(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    value.length === GITHUB_OAUTH_TRANSACTION_BINDING_LENGTH &&
    /^[A-Za-z0-9_-]+$/u.test(value)
  );
}

function isSafeString(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

function requireConfigurationString(
  value: unknown,
  maxLength: number,
): string {
  if (!isSafeString(value, maxLength)) {
    throw new GitHubOAuthConfigurationError();
  }

  return value;
}

function requireCallbackUri(value: unknown): string {
  const callbackUri = requireConfigurationString(
    value,
    MAX_CALLBACK_URI_LENGTH,
  );

  try {
    const parsed = new URL(callbackUri);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username !== "" ||
      parsed.password !== "" ||
      parsed.hash !== ""
    ) {
      throw new GitHubOAuthConfigurationError();
    }
  } catch (error: unknown) {
    if (error instanceof GitHubOAuthConfigurationError) {
      throw error;
    }
    throw new GitHubOAuthConfigurationError();
  }

  return callbackUri;
}

function requireOAuthValue(value: unknown): string {
  if (
    !isSafeString(value, MAX_OAUTH_VALUE_LENGTH) ||
    value.trim().length === 0
  ) {
    throw new GitHubOAuthAuthenticationError();
  }

  return value;
}

function isGitHubOAuthFetch(value: unknown): value is GitHubOAuthFetch {
  return typeof value === "function";
}

function requireAccountName(value: unknown): string {
  if (
    !isSafeString(value, MAX_ACCOUNT_NAME_LENGTH) ||
    value.trim() !== value
  ) {
    throw new GitHubOAuthAuthenticationError();
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new GitHubOAuthAuthenticationError();
  }
}

function parseAccessToken(payload: unknown): string {
  if (!isRecord(payload)) {
    throw new GitHubOAuthAuthenticationError();
  }

  return requireOAuthValue(payload.access_token);
}

function parseIdentity(payload: unknown): GitHubIdentity {
  if (!isRecord(payload)) {
    throw new GitHubOAuthAuthenticationError();
  }

  if (
    typeof payload.id !== "number" ||
    !Number.isSafeInteger(payload.id) ||
    payload.id <= 0
  ) {
    throw new GitHubOAuthAuthenticationError();
  }

  return Object.freeze({
    githubNumericId: BigInt(payload.id),
    githubAccountName: requireAccountName(payload.login),
  });
}

function createAuthorizationUrl(
  clientId: string,
  callbackUri: string,
  state: unknown,
): string {
  const validatedState = requireOAuthValue(state);
  const url = new URL(GITHUB_AUTHORIZATION_ENDPOINT);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callbackUri);
  url.searchParams.set("state", validatedState);
  return url.toString();
}

export function createGitHubOAuthProvider(
  config: GitHubOAuthProviderConfig,
): GitHubOAuthProvider {
  if (typeof config !== "object" || config === null) {
    throw new GitHubOAuthConfigurationError();
  }

  const clientId = requireConfigurationString(
    config.clientId,
    MAX_CLIENT_ID_LENGTH,
  );
  const clientSecret = requireConfigurationString(
    config.clientSecret,
    MAX_CLIENT_SECRET_LENGTH,
  );
  const callbackUri = requireCallbackUri(config.callbackUri);
  if (!isGitHubOAuthFetch(config.fetch)) {
    throw new GitHubOAuthConfigurationError();
  }
  const fetchImpl = config.fetch;

  async function requestAccessToken(code: string): Promise<string> {
    let response: Response;
    try {
      response = await fetchImpl(GITHUB_ACCESS_TOKEN_ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: callbackUri,
        }).toString(),
      });
    } catch {
      throw new GitHubOAuthAuthenticationError();
    }

    if (response.status !== 200) {
      throw new GitHubOAuthAuthenticationError();
    }

    return parseAccessToken(await readJson(response));
  }

  async function requestIdentity(accessToken: string): Promise<GitHubIdentity> {
    let response: Response;
    try {
      response = await fetchImpl(GITHUB_USER_ENDPOINT, {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${accessToken}`,
        },
      });
    } catch {
      throw new GitHubOAuthAuthenticationError();
    }

    if (response.status !== 200) {
      throw new GitHubOAuthAuthenticationError();
    }

    return parseIdentity(await readJson(response));
  }

  async function authenticate(code: unknown): Promise<GitHubIdentity> {
    const authorizationCode = requireOAuthValue(code);
    let accessToken: string | undefined;

    try {
      accessToken = await requestAccessToken(authorizationCode);
      return await requestIdentity(accessToken);
    } catch (error: unknown) {
      if (error instanceof GitHubOAuthAuthenticationError) {
        throw error;
      }
      throw new GitHubOAuthAuthenticationError();
    } finally {
      accessToken = undefined;
    }
  }

  return Object.freeze({
    createAuthorizationUrl: (state: unknown) =>
      createAuthorizationUrl(clientId, callbackUri, state),
    authenticate,
  });
}

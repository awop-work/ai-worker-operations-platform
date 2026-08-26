import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";

import {
  GITHUB_ACCESS_TOKEN_ENDPOINT,
  GITHUB_AUTHORIZATION_ENDPOINT,
  GITHUB_USER_ENDPOINT,
  GitHubOAuthAuthenticationError,
  GitHubOAuthConfigurationError,
  createGitHubOAuthTransactionBinding,
  createGitHubOAuthProvider,
  isGitHubOAuthTransactionBinding,
  type GitHubOAuthFetch,
} from "../../src/auth/github-oauth.js";

const CLIENT_ID = "fixture-client-id";
const CALLBACK_URI = "https://app.example.test/api/auth/github/callback";

function createOpaqueFixture(): string {
  return randomBytes(32).toString("base64url");
}

function createProvider(fetchImpl: GitHubOAuthFetch) {
  return createGitHubOAuthProvider({
    clientId: CLIENT_ID,
    clientSecret: createOpaqueFixture(),
    callbackUri: CALLBACK_URI,
    fetch: fetchImpl,
  });
}

test("OAuth transaction bindings are opaque, fixed-size, and not reused", () => {
  const first = createGitHubOAuthTransactionBinding();
  const second = createGitHubOAuthTransactionBinding();

  assert.notEqual(first, second);
  assert.equal(first.length, 43);
  assert.equal(second.length, 43);
  assert.equal(isGitHubOAuthTransactionBinding(first), true);
  assert.equal(isGitHubOAuthTransactionBinding(second), true);
  assert.equal(isGitHubOAuthTransactionBinding("github-login"), false);
  assert.equal(isGitHubOAuthTransactionBinding(`${first}=`), false);
});

test("authorization URL uses fixed GitHub endpoint and no repository scope", () => {
  const provider = createProvider(async () => {
    throw new Error("unexpected provider call");
  });
  const state = createOpaqueFixture();

  const url = new URL(provider.createAuthorizationUrl(state));

  assert.equal(url.origin, new URL(GITHUB_AUTHORIZATION_ENDPOINT).origin);
  assert.equal(url.pathname, "/login/oauth/authorize");
  assert.deepEqual([...url.searchParams.entries()], [
    ["client_id", CLIENT_ID],
    ["redirect_uri", CALLBACK_URI],
    ["state", state],
  ]);
  assert.equal(url.searchParams.has("scope"), false);
});

test("authorization URL rejects missing or unsafe State without accepting redirect input", () => {
  const provider = createProvider(async () => {
    throw new Error("unexpected provider call");
  });

  assert.throws(
    () => provider.createAuthorizationUrl(""),
    (error: unknown) => error instanceof GitHubOAuthAuthenticationError,
  );
  assert.throws(
    () => provider.createAuthorizationUrl("invalid\nstate"),
    (error: unknown) => error instanceof GitHubOAuthAuthenticationError,
  );
});

test("code exchange and user response return only validated numeric identity", async () => {
  const authorizationCode = createOpaqueFixture();
  const accessToken = createOpaqueFixture();
  const calls: Array<{
    input: RequestInfo | URL;
    init: RequestInit | undefined;
  }> = [];
  const fetchImpl: GitHubOAuthFetch = async (input, init) => {
    calls.push({ input, init });
    if (calls.length === 1) {
      return Response.json({ access_token: accessToken }, { status: 200 });
    }

    return Response.json(
      { id: 123456789, login: "octocat" },
      { status: 200 },
    );
  };
  const provider = createProvider(fetchImpl);

  const identity = await provider.authenticate(authorizationCode);

  assert.deepEqual(identity, {
    githubNumericId: 123456789n,
    githubAccountName: "octocat",
  });
  assert.deepEqual(Object.keys(identity).sort(), [
    "githubAccountName",
    "githubNumericId",
  ]);
  assert.equal(calls.length, 2);

  const tokenRequest = calls[0];
  assert.equal(tokenRequest?.input, GITHUB_ACCESS_TOKEN_ENDPOINT);
  assert.equal(tokenRequest?.init?.method, "POST");
  const tokenBody = new URLSearchParams(String(tokenRequest?.init?.body));
  assert.equal(tokenBody.get("client_id"), CLIENT_ID);
  assert.equal(tokenBody.get("code"), authorizationCode);
  assert.equal(tokenBody.get("redirect_uri"), CALLBACK_URI);
  assert.equal(tokenBody.has("scope"), false);

  const userRequest = calls[1];
  assert.equal(userRequest?.input, GITHUB_USER_ENDPOINT);
  assert.equal(userRequest?.init?.method, "GET");
  assert.equal(
    new Headers(userRequest?.init?.headers).get("authorization"),
    `Bearer ${accessToken}`,
  );
});

test("provider and identity failures use one fixed safe authentication error", async () => {
  const failureCases: Array<{
    name: string;
    fetchImpl: GitHubOAuthFetch;
  }> = [
    {
      name: "token status",
      fetchImpl: async () => new Response(null, { status: 401 }),
    },
    {
      name: "token JSON shape",
      fetchImpl: async () => Response.json({ unexpected: true }, { status: 200 }),
    },
    {
      name: "token non-JSON response",
      fetchImpl: async () =>
        new Response("not-json", {
          status: 200,
          headers: { "Content-Type": "text/plain" },
        }),
    },
    {
      name: "user status",
      fetchImpl: async (input) =>
        input === GITHUB_ACCESS_TOKEN_ENDPOINT
          ? Response.json({ access_token: createOpaqueFixture() }, { status: 200 })
          : new Response(null, { status: 403 }),
    },
    {
      name: "user identity shape",
      fetchImpl: async (input) =>
        input === GITHUB_ACCESS_TOKEN_ENDPOINT
          ? Response.json({ access_token: createOpaqueFixture() }, { status: 200 })
          : Response.json({ id: "123", login: "octocat" }, { status: 200 }),
    },
    {
      name: "user missing numeric id",
      fetchImpl: async (input) =>
        input === GITHUB_ACCESS_TOKEN_ENDPOINT
          ? Response.json({ access_token: createOpaqueFixture() }, { status: 200 })
          : Response.json({ login: "octocat" }, { status: 200 }),
    },
    {
      name: "user missing account name",
      fetchImpl: async (input) =>
        input === GITHUB_ACCESS_TOKEN_ENDPOINT
          ? Response.json({ access_token: createOpaqueFixture() }, { status: 200 })
          : Response.json({ id: 123456789 }, { status: 200 }),
    },
    {
      name: "user non-JSON response",
      fetchImpl: async (input) =>
        input === GITHUB_ACCESS_TOKEN_ENDPOINT
          ? Response.json({ access_token: createOpaqueFixture() }, { status: 200 })
          : new Response("not-json", { status: 200 }),
    },
  ];

  for (const failureCase of failureCases) {
    const authorizationCode = createOpaqueFixture();
    const provider = createProvider(failureCase.fetchImpl);

    await assert.rejects(
      provider.authenticate(authorizationCode),
      (error: unknown) => {
        assert.ok(
          error instanceof GitHubOAuthAuthenticationError,
          failureCase.name,
        );
        assert.equal(error.code, "AUTH_GITHUB_OAUTH_FAILED");
        assert.equal(error.message, "GitHub authentication failed.");
        assert.doesNotMatch(error.message, new RegExp(authorizationCode));
        return true;
      },
    );
  }
});

test("invalid provider configuration is rejected without exposing values", () => {
  assert.throws(
    () =>
      createGitHubOAuthProvider({
        clientId: "",
        clientSecret: createOpaqueFixture(),
        callbackUri: CALLBACK_URI,
        fetch: async () => new Response(null, { status: 200 }),
      }),
    (error: unknown) => {
      assert.ok(error instanceof GitHubOAuthConfigurationError);
      assert.equal(error.message, "GitHub OAuth configuration is invalid.");
      return true;
    },
  );

  assert.throws(
    () =>
      createGitHubOAuthProvider({
        clientId: CLIENT_ID,
        clientSecret: createOpaqueFixture(),
        callbackUri: "javascript:alert(1)",
        fetch: async () => new Response(null, { status: 200 }),
      }),
    (error: unknown) => error instanceof GitHubOAuthConfigurationError,
  );
});

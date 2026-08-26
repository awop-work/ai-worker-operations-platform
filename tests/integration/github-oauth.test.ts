import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { before, beforeEach, test } from "node:test";

import { configureAuthServerRuntimeOwner } from "../../src/instrumentation.js";
import type {
  AuthServerOAuthRouteDependencies,
  AuthServerRouteDependencies,
} from "../../src/auth/server-bootstrap.js";
import { GITHUB_OAUTH_TRANSACTION_COOKIE_NAME } from "../../src/auth/github-oauth.js";
import { APPLICATION_SESSION_COOKIE_NAME } from "../../src/auth/session-cookie.js";
import { CSRF_COOKIE_NAME } from "../../src/auth/csrf.js";
import { GET as callback } from "../../src/app/api/auth/github/callback/route.js";
import { GET as start } from "../../src/app/api/auth/github/start/route.js";
import type { AuthServerRuntimeOwner } from "../../src/auth/server-runtime-owner.js";

const FAILURE_BODY = '{"error":"AUTH_GITHUB_OAUTH_FAILED"}';
const ALLOWED_ORIGIN = "https://app.example.test";

type Behavior = {
  runtimeUnavailable: boolean;
  issueStateFailure: boolean;
  consumeStateResult: boolean;
  authenticateFailure: boolean;
  upsertFailure: boolean;
  sessionFailure: boolean;
};

let behavior: Behavior;
let events: string[];
let stateMaterial: string;
let sessionMaterial: string;
let transactionBinding: string;
let issuedStateInputs: unknown[];
let issuedStateMaterials: string[];
let issuedStateBindings: Map<string, string>;
let oauthDependencies: AuthServerOAuthRouteDependencies;

function createOpaqueTestValue(): string {
  return randomBytes(32).toString("base64url");
}

function resetFixture(): void {
  behavior = {
    runtimeUnavailable: false,
    issueStateFailure: false,
    consumeStateResult: true,
    authenticateFailure: false,
    upsertFailure: false,
    sessionFailure: false,
  };
  events = [];
  stateMaterial = createOpaqueTestValue();
  sessionMaterial = createOpaqueTestValue();
  transactionBinding = createOpaqueTestValue();
  issuedStateInputs = [];
  issuedStateMaterials = [];
  issuedStateBindings = new Map();
  oauthDependencies = createOAuthDependencies();
}

function createOAuthDependencies(): AuthServerOAuthRouteDependencies {
  return {
    createAuthorizationUrl: (state: unknown): string => {
      events.push("authorize");
      if (typeof state !== "string") {
        throw new Error("invalid State fixture");
      }
      assert.ok(issuedStateMaterials.includes(state));
      const url = new URL("https://github.example.test/authorize");
      url.searchParams.set("state", state);
      return url.toString();
    },
    authenticate: async (code: unknown) => {
      events.push("authenticate");
      assert.equal(typeof code, "string");
      if (behavior.authenticateFailure) {
        throw new Error("provider failure");
      }
      return {
        githubNumericId: 42n,
        githubAccountName: "account",
      };
    },
    issueState: async (input) => {
      events.push("issue-state");
      issuedStateInputs.push(input);
      if (behavior.issueStateFailure) {
        throw new Error("state failure");
      }
      const material =
        issuedStateMaterials.length === 0
          ? stateMaterial
          : createOpaqueTestValue();
      issuedStateMaterials.push(material);
      issuedStateBindings.set(material, input.transactionBinding);
      return { material };
    },
    consumeState: async (input) => {
      events.push("consume");
      const material = input.material;
      if (typeof material !== "string") {
        throw new Error("invalid State fixture");
      }
      assert.equal(input.providerId, "github");
      assert.equal(input.callbackRouteId, "/api/auth/github/callback");
      const expectedBinding = issuedStateBindings.get(material);
      return (
        behavior.consumeStateResult &&
        (expectedBinding === undefined ||
          expectedBinding === input.transactionBinding)
      );
    },
    upsertGithubIdentity: async (identity) => {
      events.push("upsert");
      assert.equal(identity.githubNumericId, 42n);
      assert.equal(identity.githubAccountName, "account");
      if (behavior.upsertFailure) {
        throw new Error("identity failure");
      }
      return { userId: "user-1" };
    },
    issueApplicationSession: async (userId: string) => {
      events.push("issue-session");
      assert.equal(userId, "user-1");
      if (behavior.sessionFailure) {
        throw new Error("session failure");
      }
      return {
        material: sessionMaterial,
        idleExpiresAt: new Date("2026-08-25T03:00:00.000Z"),
        absoluteExpiresAt: new Date("2026-08-25T02:00:00.000Z"),
      };
    },
    secure: true,
  };
}

const routeDependencies: AuthServerRouteDependencies = {
  allowedOrigin: ALLOWED_ORIGIN,
  secure: true,
  revoke: async () => false,
};

const owner: AuthServerRuntimeOwner = {
  start: async () => routeDependencies,
  getRouteDependencies: () => routeDependencies,
  getOAuthRouteDependencies: () => {
    if (behavior.runtimeUnavailable) {
      throw new Error("runtime unavailable");
    }
    return oauthDependencies;
  },
  stop: async () => undefined,
  getState: () => "STARTED",
};

function createCallbackRequest(options: Readonly<{
  state?: string;
  code?: string;
  duplicateState?: string;
  error?: string;
  duplicateError?: string;
  cookieHeader?: string | null;
}> = {}): Request {
  const query = new URLSearchParams();
  if (options.state !== undefined) {
    query.append("state", options.state);
  }
  if (options.duplicateState !== undefined) {
    query.append("state", options.duplicateState);
  }
  if (options.code !== undefined) {
    query.append("code", options.code);
  }
  if (options.error !== undefined) {
    query.append("error", options.error);
  }
  if (options.duplicateError !== undefined) {
    query.append("error", options.duplicateError);
  }
  const queryString = query.toString();
  const init: RequestInit =
    options.cookieHeader === null
      ? {}
      : {
          headers: {
            cookie:
              options.cookieHeader ??
              `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${transactionBinding}`,
          },
        };
  return new Request(
    `${ALLOWED_ORIGIN}/api/auth/github/callback${
      queryString.length === 0 ? "" : `?${queryString}`
    }`,
    init,
  );
}

function setCookieHeaders(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const combined = response.headers.get("set-cookie");
  return combined === null ? [] : combined.split(/, (?=__awop_)/u);
}

function readSetCookieValue(response: Response, cookieName: string): string {
  const cookie = setCookieHeaders(response).find((candidate) =>
    candidate.startsWith(`${cookieName}=`),
  );
  if (cookie === undefined) {
    throw new Error("missing Cookie fixture");
  }
  const value = cookie.slice(cookieName.length + 1).split(";", 1)[0];
  if (value === undefined || value.length === 0) {
    throw new Error("invalid Cookie fixture");
  }
  return value;
}

async function assertFailure(response: Response): Promise<void> {
  assert.equal(response.status, 401);
  assert.equal(await response.text(), FAILURE_BODY);
  assert.equal(response.headers.get("set-cookie"), null);
}

before(() => {
  configureAuthServerRuntimeOwner(owner);
});

beforeEach(() => {
  resetFixture();
});

test("OAuth start issues a transaction-bound State and redirects to the provider", async () => {
  const response = await start();

  assert.equal(response.status, 302);
  assert.deepEqual(events, ["issue-state", "authorize"]);
  const binding = readSetCookieValue(
    response,
    GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  );
  assert.deepEqual(issuedStateInputs[0], {
    providerId: "github",
    callbackRouteId: "/api/auth/github/callback",
    transactionBinding: binding,
  });
  assert.notEqual(binding, "github-login");
  assert.match(
    setCookieHeaders(response).find((cookie) =>
      cookie.startsWith(`${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=`),
    ) ?? "",
    new RegExp(
      `^${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=[A-Za-z0-9_-]{43}; Path=/; HttpOnly; SameSite=Lax; Secure$`,
    ),
  );

  const location = response.headers.get("location");
  if (location === null) {
    throw new Error("missing authorization URL fixture");
  }
  const providerUrl = new URL(location);
  assert.equal(providerUrl.origin, "https://github.example.test");
  assert.equal(providerUrl.pathname, "/authorize");
  assert.equal(providerUrl.searchParams.get("state"), stateMaterial);
  assert.equal(providerUrl.searchParams.get("scope"), null);
  assert.equal(setCookieHeaders(response).length, 1);
});

test("Multiple OAuth starts use distinct transaction bindings and State material", async () => {
  const first = await start();
  const second = await start();
  const firstBinding = readSetCookieValue(
    first,
    GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  );
  const secondBinding = readSetCookieValue(
    second,
    GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  );
  const firstLocation = first.headers.get("location");
  const secondLocation = second.headers.get("location");

  assert.notEqual(firstBinding, secondBinding);
  assert.notEqual(firstBinding, "github-login");
  assert.notEqual(secondBinding, "github-login");
  if (firstLocation === null || secondLocation === null) {
    throw new Error("missing authorization URL fixture");
  }
  const firstState = new URL(firstLocation).searchParams.get("state");
  const secondState = new URL(secondLocation).searchParams.get("state");
  if (firstState === null || secondState === null) {
    throw new Error("missing State fixture");
  }
  assert.notEqual(firstState, secondState);
  assert.equal(issuedStateInputs.length, 2);
  assert.equal(issuedStateMaterials.length, 2);
  assert.deepEqual(events, [
    "issue-state",
    "authorize",
    "issue-state",
    "authorize",
  ]);
});

test("A callback cannot consume Browser A State with Browser B binding", async () => {
  const first = await start();
  const second = await start();
  const firstBinding = readSetCookieValue(
    first,
    GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  );
  const secondBinding = readSetCookieValue(
    second,
    GITHUB_OAUTH_TRANSACTION_COOKIE_NAME,
  );
  const firstLocation = first.headers.get("location");
  if (firstLocation === null) {
    throw new Error("missing authorization URL fixture");
  }
  const firstState = new URL(firstLocation).searchParams.get("state");
  if (firstState === null) {
    throw new Error("missing State fixture");
  }

  events = [];
  const response = await callback(
    createCallbackRequest({
      state: firstState,
      code: createOpaqueTestValue(),
      cookieHeader: `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${secondBinding}`,
    }),
  );

  await assertFailure(response);
  assert.notEqual(firstBinding, secondBinding);
  assert.deepEqual(events, ["consume"]);
});

test("OAuth callback consumes State before provider, identity, and Session work", async () => {
  const response = await callback(
    createCallbackRequest({
      state: stateMaterial,
      code: createOpaqueTestValue(),
    }),
  );

  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.deepEqual(events, [
    "consume",
    "authenticate",
    "upsert",
    "issue-session",
  ]);

  const cookies = setCookieHeaders(response);
  assert.equal(cookies.length, 2);
  const sessionCookie = cookies.find((cookie) =>
    cookie.startsWith(`${APPLICATION_SESSION_COOKIE_NAME}=`),
  );
  const csrfCookie = cookies.find((cookie) =>
    cookie.startsWith(`${CSRF_COOKIE_NAME}=`),
  );
  assert.ok(sessionCookie);
  assert.ok(csrfCookie);
  assert.match(
    sessionCookie,
    /^__awop_session=[A-Za-z0-9_-]+; Path=\/; HttpOnly; SameSite=Lax; Expires=Tue, 25 Aug 2026 02:00:00 GMT; Secure$/u,
  );
  assert.match(
    csrfCookie,
    /^__awop_csrf=[A-Za-z0-9_-]+; Path=\/; SameSite=Lax; Secure$/u,
  );
});

test("State rejection is fixed and prevents all downstream OAuth work", async () => {
  behavior.consumeStateResult = false;

  const response = await callback(
    createCallbackRequest({
      state: createOpaqueTestValue(),
      code: createOpaqueTestValue(),
    }),
  );

  await assertFailure(response);
  assert.deepEqual(events, ["consume"]);
});

test("Missing State fails before the State store and Provider", async () => {
  const response = await callback(
    createCallbackRequest({ code: createOpaqueTestValue() }),
  );

  await assertFailure(response);
  assert.deepEqual(events, []);
});

test("Missing, duplicate, or malformed transaction binding Cookie fails before the State store", async () => {
  const invalidHeaders = [
    null,
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=`,
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=invalid`,
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${transactionBinding}=extra`,
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${transactionBinding}; ${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${transactionBinding}`,
    `${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}=${transactionBinding}; ${GITHUB_OAUTH_TRANSACTION_COOKIE_NAME}`,
  ] as const;

  for (const cookieHeader of invalidHeaders) {
    resetFixture();
    const response = await callback(
      createCallbackRequest({
        state: stateMaterial,
        code: createOpaqueTestValue(),
        cookieHeader,
      }),
    );

    await assertFailure(response);
    assert.deepEqual(events, []);
  }
});

test("Missing code consumes State but does not call the Provider", async () => {
  const response = await callback(createCallbackRequest({ state: stateMaterial }));

  await assertFailure(response);
  assert.deepEqual(events, ["consume"]);
});

test("Provider error query is rejected after State consume and before downstream OAuth work", async () => {
  const cases: Array<Readonly<{
    error: string;
    code?: string;
    duplicateError?: string;
  }>> = [
    { error: "access_denied" },
    { error: "access_denied", code: createOpaqueTestValue() },
    {
      error: "access_denied",
      duplicateError: "access_denied",
      code: createOpaqueTestValue(),
    },
  ];

  for (const options of cases) {
    resetFixture();
    const response = await callback(
      createCallbackRequest({
        state: stateMaterial,
        ...options,
      }),
    );

    await assertFailure(response);
    assert.deepEqual(events, ["consume"]);
  }
});

test("Provider, identity, and Session failures converge to the fixed response", async () => {
  for (const failure of ["authenticateFailure", "upsertFailure", "sessionFailure"] as const) {
    resetFixture();
    behavior[failure] = true;

    const response = await callback(
      createCallbackRequest({
        state: stateMaterial,
        code: createOpaqueTestValue(),
      }),
    );

    await assertFailure(response);
    assert.equal(events[0], "consume");
    if (failure === "authenticateFailure") {
      assert.deepEqual(events, ["consume", "authenticate"]);
    } else if (failure === "upsertFailure") {
      assert.deepEqual(events, ["consume", "authenticate", "upsert"]);
    } else {
      assert.deepEqual(events, ["consume", "authenticate", "upsert", "issue-session"]);
    }
  }
});

test("Runtime composition failure uses the same fixed response", async () => {
  behavior.runtimeUnavailable = true;

  const response = await callback(
    createCallbackRequest({
      state: stateMaterial,
      code: createOpaqueTestValue(),
    }),
  );

  await assertFailure(response);
  assert.deepEqual(events, []);
});

test("Repeated callback attempts are delegated to State consumption", async () => {
  const first = await callback(
    createCallbackRequest({
      state: stateMaterial,
      code: createOpaqueTestValue(),
    }),
  );
  assert.equal(first.status, 204);

  events = [];
  behavior.consumeStateResult = false;
  const second = await callback(
    createCallbackRequest({
      state: stateMaterial,
      code: createOpaqueTestValue(),
    }),
  );

  await assertFailure(second);
  assert.deepEqual(events, ["consume"]);
});

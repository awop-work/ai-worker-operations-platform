import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { before, beforeEach, test } from "node:test";

import { configureAuthServerRuntimeOwner } from "../../src/instrumentation.js";
import type {
  AuthServerOAuthRouteDependencies,
  AuthServerRouteDependencies,
} from "../../src/auth/server-bootstrap.js";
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
let issuedStateInput: unknown;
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
  issuedStateInput = undefined;
  oauthDependencies = createOAuthDependencies();
}

function createOAuthDependencies(): AuthServerOAuthRouteDependencies {
  return {
    createAuthorizationUrl: (state: unknown): string => {
      events.push("authorize");
      assert.equal(state, stateMaterial);
      if (typeof state !== "string") {
        throw new Error("invalid State fixture");
      }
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
      issuedStateInput = input;
      if (behavior.issueStateFailure) {
        throw new Error("state failure");
      }
      return { material: stateMaterial };
    },
    consumeState: async (input) => {
      events.push("consume");
      assert.equal(typeof input.material, "string");
      assert.equal(input.providerId, "github");
      assert.equal(input.callbackRouteId, "/api/auth/github/callback");
      assert.equal(input.transactionBinding, "github-login");
      return behavior.consumeStateResult;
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
  return new Request(
    `${ALLOWED_ORIGIN}/api/auth/github/callback${
      queryString.length === 0 ? "" : `?${queryString}`
    }`,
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

test("OAuth start issues fixed State and redirects to the provider", async () => {
  const response = await start();

  assert.equal(response.status, 302);
  assert.deepEqual(events, ["issue-state", "authorize"]);
  assert.deepEqual(issuedStateInput, {
    providerId: "github",
    callbackRouteId: "/api/auth/github/callback",
    transactionBinding: "github-login",
  });

  const location = response.headers.get("location");
  assert.ok(location);
  const providerUrl = new URL(location);
  assert.equal(providerUrl.origin, "https://github.example.test");
  assert.equal(providerUrl.pathname, "/authorize");
  assert.equal(providerUrl.searchParams.get("state"), stateMaterial);
  assert.equal(providerUrl.searchParams.get("scope"), null);
  assert.equal(response.headers.get("set-cookie"), null);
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

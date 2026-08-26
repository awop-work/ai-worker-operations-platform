import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { before, beforeEach, test } from "node:test";

import { configureAuthServerRuntimeOwner } from "../../src/instrumentation.js";
import type { AuthServerRouteDependencies } from "../../src/auth/server-bootstrap.js";
import {
  APPLICATION_SESSION_COOKIE_NAME,
  parseApplicationSessionCookie,
} from "../../src/auth/session-cookie.js";
import {
  CSRF_COOKIE_NAME,
  CSRF_TOKEN_HEADER_NAME,
  generateCsrfToken,
  serializeCsrfCookie,
} from "../../src/auth/csrf.js";
import { POST } from "../../src/app/api/auth/logout/route.js";
import type { AuthServerRuntimeOwner } from "../../src/auth/server-runtime-owner.js";

const ALLOWED_ORIGIN = "https://app.example.test";

type RevokeBehavior = "true" | "false" | "error";

let revokeBehavior: RevokeBehavior = "false";
let runtimeUnavailable = false;
let revokeArguments: unknown[] = [];

const routeDependencies: AuthServerRouteDependencies = {
  allowedOrigin: ALLOWED_ORIGIN,
  secure: true,
  revoke: async (material: unknown): Promise<boolean> => {
    revokeArguments.push(material);
    if (revokeBehavior === "error") {
      throw new Error("session store failure");
    }
    return revokeBehavior === "true";
  },
};

const owner: AuthServerRuntimeOwner = {
  start: async () => routeDependencies,
  getRouteDependencies: () => {
    if (runtimeUnavailable) {
      throw new Error("runtime unavailable");
    }
    return routeDependencies;
  },
  stop: async () => undefined,
  getState: () => "STARTED",
};

function createOpaqueTestValue(): string {
  return randomBytes(32).toString("base64url");
}

function createLogoutRequest(options: Readonly<{
  includeSession?: boolean;
  includeCsrfCookie?: boolean;
  includeCsrfHeader?: boolean;
  csrfHeader?: string;
  origin?: string;
}> = {}): Request {
  const csrfToken = generateCsrfToken();
  const cookies: string[] = [];
  if (options.includeSession !== false) {
    cookies.push(`${APPLICATION_SESSION_COOKIE_NAME}=${createOpaqueTestValue()}`);
  }
  if (options.includeCsrfCookie !== false) {
    cookies.push(
      serializeCsrfCookie(csrfToken, { secure: true }).split(";", 1)[0],
    );
  }

  const headers = new Headers();
  headers.set("cookie", cookies.join("; "));
  if (options.includeCsrfHeader !== false) {
    headers.set(CSRF_TOKEN_HEADER_NAME, options.csrfHeader ?? csrfToken);
  }
  if (options.origin !== undefined) {
    headers.set("origin", options.origin);
  } else {
    headers.set("origin", ALLOWED_ORIGIN);
  }

  return new Request(`${ALLOWED_ORIGIN}/api/auth/logout`, {
    method: "POST",
    headers,
  });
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

function assertClearedCookies(response: Response): void {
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
    new RegExp(
      `^${APPLICATION_SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Secure$`,
    ),
  );
  assert.match(
    csrfCookie,
    new RegExp(
      `^${CSRF_COOKIE_NAME}=; Path=/; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Secure$`,
    ),
  );
  assert.doesNotMatch(csrfCookie, /HttpOnly/u);
  assert.doesNotMatch(sessionCookie, /Domain=/u);
  assert.doesNotMatch(csrfCookie, /Domain=/u);
}

before(() => {
  configureAuthServerRuntimeOwner(owner);
});

beforeEach(() => {
  revokeBehavior = "false";
  runtimeUnavailable = false;
  revokeArguments = [];
});

test("CSRF rejection is fixed, side-effect free, and preserves cookies", async () => {
  const requests = [
    createLogoutRequest({ includeCsrfCookie: false }),
    createLogoutRequest({ includeCsrfHeader: false }),
    createLogoutRequest({ csrfHeader: "invalid" }),
    createLogoutRequest({ origin: "https://other.example.test" }),
  ];

  const responses = await Promise.all(requests.map((request) => POST(request)));
  const bodies = await Promise.all(responses.map((response) => response.text()));

  assert.deepEqual(
    responses.map((response) => response.status),
    [403, 403, 403, 403],
  );
  assert.deepEqual(
    bodies,
    bodies.map(() => '{"error":"AUTH_CSRF_REJECTED"}'),
  );
  assert.deepEqual(
    responses.map((response) => response.headers.get("set-cookie")),
    [null, null, null, null],
  );
  assert.equal(revokeArguments.length, 0);
});

test("successful revoke clears both cookies and returns empty 204", async () => {
  revokeBehavior = "true";

  const response = await POST(createLogoutRequest());

  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.equal(revokeArguments.length, 1);
  assert.equal(typeof revokeArguments[0], "string");
  assertClearedCookies(response);
});

test("missing or invalid Session converges to the same 204 and clears both cookies", async () => {
  revokeBehavior = "false";

  const response = await POST(createLogoutRequest({ includeSession: false }));

  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.equal(revokeArguments.length, 1);
  assert.equal(revokeArguments[0], null);
  assertClearedCookies(response);
});

test("revoke failure returns fixed 503 and preserves both cookies", async () => {
  revokeBehavior = "error";

  const response = await POST(createLogoutRequest());

  assert.equal(response.status, 503);
  assert.equal(await response.text(), "");
  assert.equal(revokeArguments.length, 1);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("unavailable runtime returns fixed 503 without clearing cookies", async () => {
  runtimeUnavailable = true;

  const response = await POST(createLogoutRequest());

  assert.equal(response.status, 503);
  assert.equal(await response.text(), "");
  assert.equal(revokeArguments.length, 0);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("session cookie parsing remains separate from CSRF validation", async () => {
  revokeBehavior = "false";
  const request = createLogoutRequest();
  const cookieHeader = request.headers.get("cookie");

  assert.ok(cookieHeader);
  assert.equal(typeof parseApplicationSessionCookie(cookieHeader), "string");
  const response = await POST(request);

  assert.equal(response.status, 204);
  assert.equal(revokeArguments.length, 1);
  assert.equal(typeof revokeArguments[0], "string");
});

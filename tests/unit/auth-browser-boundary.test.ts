import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

import {
  ApplicationSessionCookieError,
  APPLICATION_SESSION_COOKIE_NAME,
  clearApplicationSessionCookie,
  parseApplicationSessionCookie,
  serializeApplicationSessionCookie,
} from "../../src/auth/session-cookie.js";
import {
  clearCsrfCookie,
  CSRF_COOKIE_NAME,
  CsrfConfigurationError,
  generateCsrfToken,
  parseCsrfCookie,
  serializeCsrfCookie,
  validateCsrfRequest,
} from "../../src/auth/csrf.js";
import {
  DisplayNameError,
  resolveDisplayName,
} from "../../src/auth/display-name.js";

function createOpaqueTestValue(): string {
  return randomBytes(32).toString("base64url");
}

test("Application Session Cookie keeps fixed browser attributes and server expiry", () => {
  const material = createOpaqueTestValue();
  const idleExpiresAt = new Date("2026-08-25T02:00:00.000Z");
  const absoluteExpiresAt = new Date("2026-08-25T01:00:00.000Z");
  const serialized = serializeApplicationSessionCookie(material, {
    secure: true,
    idleExpiresAt,
    absoluteExpiresAt,
  });

  assert.match(serialized, new RegExp(`^${APPLICATION_SESSION_COOKIE_NAME}=`));
  assert.match(serialized, /; Path=\/(?:;|$)/u);
  assert.match(serialized, /; HttpOnly(?:;|$)/u);
  assert.match(serialized, /; SameSite=Lax(?:;|$)/u);
  assert.match(serialized, /; Secure(?:;|$)/u);
  assert.match(serialized, /; Expires=Tue, 25 Aug 2026 01:00:00 GMT(?:;|$)/u);
  assert.doesNotMatch(serialized, /; Domain=/u);
  assert.doesNotMatch(
    serializeApplicationSessionCookie(material, {
      secure: false,
      idleExpiresAt,
      absoluteExpiresAt,
    }),
    /; Secure(?:;|$)/u,
  );
  assert.equal(
    parseApplicationSessionCookie(`other=value; ${serialized.split(";", 1)[0]}`),
    material,
  );
  assert.equal(
    parseApplicationSessionCookie(
      `${serialized.split(";", 1)[0]}; ${serialized.split(";", 1)[0]}`,
    ),
    null,
  );

  const cleared = clearApplicationSessionCookie({ secure: true });
  assert.match(cleared, new RegExp(`^${APPLICATION_SESSION_COOKIE_NAME}=`));
  assert.match(cleared, /; HttpOnly(?:;|$)/u);
  assert.match(cleared, /; SameSite=Lax(?:;|$)/u);
  assert.match(cleared, /; Max-Age=0(?:;|$)/u);
  assert.match(cleared, /; Secure(?:;|$)/u);
  assert.equal(parseApplicationSessionCookie(cleared), null);
});

test("CSRF uses an independent non-HttpOnly token cookie and double submit check", () => {
  const token = generateCsrfToken();
  const allowedOrigin = "https://allowed-origin.example.test";
  const csrfCookie = serializeCsrfCookie(token, { secure: true });
  const cookieHeader = `unrelated=value; ${csrfCookie.split(";", 1)[0]}`;

  assert.equal(Buffer.from(token, "base64url").byteLength, 32);
  assert.match(csrfCookie, new RegExp(`^${CSRF_COOKIE_NAME}=`));
  assert.match(csrfCookie, /; Path=\/(?:;|$)/u);
  assert.match(csrfCookie, /; SameSite=Lax(?:;|$)/u);
  assert.match(csrfCookie, /; Secure(?:;|$)/u);
  assert.doesNotMatch(csrfCookie, /; HttpOnly(?:;|$)/u);
  assert.equal(parseCsrfCookie(cookieHeader), token);
  assert.equal(
    validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader: token,
      originHeader: allowedOrigin,
      allowedOrigin,
    }),
    true,
  );

  assert.equal(
    validateCsrfRequest({
      cookieHeader: null,
      csrfTokenHeader: token,
      originHeader: allowedOrigin,
      allowedOrigin,
    }),
    false,
  );
  assert.equal(
    validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader: null,
      originHeader: allowedOrigin,
      allowedOrigin,
    }),
    false,
  );
  assert.equal(
    validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader: createOpaqueTestValue(),
      originHeader: allowedOrigin,
      allowedOrigin,
    }),
    false,
  );
  assert.equal(
    validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader: token,
      originHeader: "https://different-origin.example.test",
      allowedOrigin,
    }),
    false,
  );
  assert.equal(
    validateCsrfRequest({
      cookieHeader,
      csrfTokenHeader: token,
      originHeader: null,
      allowedOrigin,
    }),
    false,
  );

  const cleared = clearCsrfCookie({ secure: true });
  assert.match(cleared, new RegExp(`^${CSRF_COOKIE_NAME}=`));
  assert.match(cleared, /; Max-Age=0(?:;|$)/u);
  assert.equal(parseCsrfCookie(cleared), null);
});

test("displayName is preferred and githubAccountName is the only fallback", () => {
  assert.equal(
    resolveDisplayName({
      displayName: "Preferred Display",
      githubAccountName: "Account Fallback",
    }),
    "Preferred Display",
  );
  assert.equal(
    resolveDisplayName({
      displayName: null,
      githubAccountName: "Account Fallback",
    }),
    "Account Fallback",
  );
  assert.equal(
    resolveDisplayName({
      displayName: "  ",
      githubAccountName: "Account Fallback",
    }),
    "Account Fallback",
  );
  assert.throws(
    () => resolveDisplayName({ displayName: null, githubAccountName: "" }),
    (error: unknown) => error instanceof DisplayNameError,
  );
});

test("boundary errors do not echo opaque values", () => {
  const material = createOpaqueTestValue();
  assert.throws(
    () =>
      serializeApplicationSessionCookie(material, {
        secure: true,
        idleExpiresAt: new Date(Number.NaN),
        absoluteExpiresAt: new Date("2026-08-25T01:00:00.000Z"),
      }),
    (error: unknown) => {
      assert.ok(error instanceof ApplicationSessionCookieError);
      assert.equal(error.message.includes(material), false);
      return true;
    },
  );

  const token = generateCsrfToken();
  assert.throws(
    () => serializeCsrfCookie(token.slice(0, -1), { secure: true }),
    (error: unknown) => {
      assert.ok(error instanceof CsrfConfigurationError);
      assert.equal(error.message.includes(token), false);
      return true;
    },
  );
});

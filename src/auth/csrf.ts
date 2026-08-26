import { randomBytes, timingSafeEqual } from "node:crypto";

export const CSRF_COOKIE_NAME = "__awop_csrf" as const;
export const CSRF_TOKEN_HEADER_NAME = "X-CSRF-Token" as const;
export const CSRF_TOKEN_BYTES = 32 as const;

const COOKIE_PATH = "/" as const;
const COOKIE_SAME_SITE = "Lax" as const;
const CLEAR_COOKIE_EXPIRES = "Thu, 01 Jan 1970 00:00:00 GMT" as const;

export class CsrfConfigurationError extends Error {
  readonly code = "AUTH_CSRF_CONFIGURATION_INVALID" as const;

  constructor() {
    super("CSRF configuration is invalid.");
    this.name = "CsrfConfigurationError";
  }
}

export type CsrfCookieOptions = Readonly<{
  secure: boolean;
}>;

export type CsrfRequestInput = Readonly<{
  cookieHeader: unknown;
  csrfTokenHeader: unknown;
  originHeader: unknown;
  allowedOrigin: unknown;
}>;

function assertSecure(value: unknown): asserts value is boolean {
  if (typeof value !== "boolean") {
    throw new CsrfConfigurationError();
  }
}

function isCsrfToken(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === Math.ceil((CSRF_TOKEN_BYTES * 8) / 6) &&
    /^[A-Za-z0-9_-]+$/u.test(value)
  );
}

function parseCookieValue(header: unknown, cookieName: string): string | null {
  if (typeof header !== "string" || header.length === 0) {
    return null;
  }

  let found = false;
  let value: string | null = null;
  for (const segment of header.split(";")) {
    const separator = segment.indexOf("=");
    if (separator <= 0) {
      continue;
    }

    const name = segment.slice(0, separator).trim();
    if (name !== cookieName) {
      continue;
    }

    if (found) {
      return null;
    }
    found = true;

    const candidate = segment.slice(separator + 1).trim();
    if (!isCsrfToken(candidate)) {
      return null;
    }
    value = candidate;
  }

  return value;
}

function isAllowedHttpOrigin(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === "" &&
      url.origin === value
    );
  } catch {
    return false;
  }
}

function tokensMatch(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left, "ascii");
  const rightBytes = Buffer.from(right, "ascii");
  return (
    leftBytes.byteLength === rightBytes.byteLength &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}

export function generateCsrfToken(): string {
  return randomBytes(CSRF_TOKEN_BYTES).toString("base64url");
}

export function serializeCsrfCookie(
  token: unknown,
  options: CsrfCookieOptions,
): string {
  if (!isCsrfToken(token)) {
    throw new CsrfConfigurationError();
  }
  assertSecure(options.secure);

  const attributes = [
    `${CSRF_COOKIE_NAME}=${token}`,
    `Path=${COOKIE_PATH}`,
    `SameSite=${COOKIE_SAME_SITE}`,
  ];
  if (options.secure) {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export function parseCsrfCookie(header: unknown): string | null {
  return parseCookieValue(header, CSRF_COOKIE_NAME);
}

export function clearCsrfCookie(options: CsrfCookieOptions): string {
  assertSecure(options.secure);
  const attributes = [
    `${CSRF_COOKIE_NAME}=`,
    `Path=${COOKIE_PATH}`,
    `SameSite=${COOKIE_SAME_SITE}`,
    `Expires=${CLEAR_COOKIE_EXPIRES}`,
    "Max-Age=0",
  ];
  if (options.secure) {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export function validateCsrfRequest(input: CsrfRequestInput): boolean {
  const cookieToken = parseCsrfCookie(input.cookieHeader);
  if (
    cookieToken === null ||
    !isCsrfToken(input.csrfTokenHeader) ||
    !tokensMatch(cookieToken, input.csrfTokenHeader)
  ) {
    return false;
  }

  return (
    isAllowedHttpOrigin(input.allowedOrigin) &&
    typeof input.originHeader === "string" &&
    input.originHeader === input.allowedOrigin
  );
}

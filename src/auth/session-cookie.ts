export const APPLICATION_SESSION_COOKIE_NAME = "__awop_session" as const;

const COOKIE_PATH = "/" as const;
const COOKIE_SAME_SITE = "Lax" as const;
const CLEAR_COOKIE_EXPIRES = "Thu, 01 Jan 1970 00:00:00 GMT" as const;

export class ApplicationSessionCookieError extends Error {
  readonly code = "AUTH_SESSION_COOKIE_INVALID" as const;

  constructor() {
    super("Application Session Cookie is invalid.");
    this.name = "ApplicationSessionCookieError";
  }
}

export type ApplicationSessionCookieOptions = Readonly<{
  secure: boolean;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

export type ApplicationSessionCookieClearOptions = Readonly<{
  secure: boolean;
}>;

function isSafeCookieValue(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    /^[A-Za-z0-9_-]+$/u.test(value)
  );
}

function assertSecure(value: unknown): asserts value is boolean {
  if (typeof value !== "boolean") {
    throw new ApplicationSessionCookieError();
  }
}

function assertValidDate(value: unknown): Date {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new ApplicationSessionCookieError();
  }

  return new Date(value.getTime());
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
    if (!isSafeCookieValue(candidate)) {
      return null;
    }
    value = candidate;
  }

  return value;
}

export function serializeApplicationSessionCookie(
  material: unknown,
  options: ApplicationSessionCookieOptions,
): string {
  if (!isSafeCookieValue(material)) {
    throw new ApplicationSessionCookieError();
  }
  assertSecure(options.secure);
  const idleExpiresAt = assertValidDate(options.idleExpiresAt);
  const absoluteExpiresAt = assertValidDate(options.absoluteExpiresAt);
  const expiresAt =
    idleExpiresAt.getTime() <= absoluteExpiresAt.getTime()
      ? idleExpiresAt
      : absoluteExpiresAt;

  const attributes = [
    `${APPLICATION_SESSION_COOKIE_NAME}=${material}`,
    `Path=${COOKIE_PATH}`,
    "HttpOnly",
    `SameSite=${COOKIE_SAME_SITE}`,
    `Expires=${expiresAt.toUTCString()}`,
  ];
  if (options.secure) {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export function parseApplicationSessionCookie(header: unknown): string | null {
  return parseCookieValue(header, APPLICATION_SESSION_COOKIE_NAME);
}

export function clearApplicationSessionCookie(
  options: ApplicationSessionCookieClearOptions,
): string {
  assertSecure(options.secure);
  const attributes = [
    `${APPLICATION_SESSION_COOKIE_NAME}=`,
    `Path=${COOKIE_PATH}`,
    "HttpOnly",
    `SameSite=${COOKIE_SAME_SITE}`,
    `Expires=${CLEAR_COOKIE_EXPIRES}`,
    "Max-Age=0",
  ];
  if (options.secure) {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

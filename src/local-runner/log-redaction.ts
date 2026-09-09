export const REDACTED_LOG_VALUE = "[REDACTED]" as const;

export type LogAttributeValue = string | number | boolean;
export type SafeLogAttributes = Readonly<
  Record<string, LogAttributeValue>
>;

export type LogRedactionErrorCode =
  | "UNSAFE_LOG_VALUE"
  | "REDACTION_FAILED";

export class LogRedactionError extends Error {
  constructor(
    readonly code: LogRedactionErrorCode,
    readonly field?: string,
  ) {
    super(
      code === "UNSAFE_LOG_VALUE" && field !== undefined
        ? `Unsafe structured log field: ${field}`
        : "Structured log redaction failed",
    );
    this.name = "LogRedactionError";
  }
}

type RecordValue = Record<string, unknown>;

const RESERVED_ATTRIBUTE_FIELDS = new Set([
  "artifact",
  "body",
  "content",
  "diff",
  "payload",
  "patch",
  "raw",
  "sessionoutput",
  "stack",
  "stderr",
  "stdout",
]);

const SENSITIVE_ATTRIBUTE_MARKERS = [
  "apikey",
  "authorization",
  "credential",
  "cookie",
  "password",
  "privatekey",
  "secret",
  "token",
] as const;

const MAX_ATTRIBUTE_COUNT = 32;
const MAX_ATTRIBUTE_VALUE_LENGTH = 256;

function isRecord(value: unknown): value is RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function fail(code: LogRedactionErrorCode, field?: string): never {
  throw new LogRedactionError(code, field);
}

function isLocalPathLike(value: string): boolean {
  return /(?:^|[\s("'`])(?:\/|~\/|[A-Za-z]:[\\/]|\\\\|file:\/\/)/u.test(
    value,
  );
}

function normalizedAttributeKey(key: string): string {
  return key.replace(/[._ -]/gu, "").toLowerCase();
}

function isSensitiveAttributeKey(key: string): boolean {
  const normalized = normalizedAttributeKey(key);
  return SENSITIVE_ATTRIBUTE_MARKERS.some((marker) =>
    normalized.includes(marker),
  );
}

function isValidAttributeKey(key: string): boolean {
  return /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/u.test(key);
}

function redactAttributeValue(key: string, value: unknown): LogAttributeValue {
  if (isSensitiveAttributeKey(key)) {
    return REDACTED_LOG_VALUE;
  }

  if (RESERVED_ATTRIBUTE_FIELDS.has(normalizedAttributeKey(key))) {
    return fail("UNSAFE_LOG_VALUE", key);
  }

  if (typeof value === "string") {
    if (isLocalPathLike(value) || value.length > MAX_ATTRIBUTE_VALUE_LENGTH) {
      return REDACTED_LOG_VALUE;
    }
    if (value.length === 0 || /[\u0000-\u001f\u007f]/u.test(value)) {
      return fail("REDACTION_FAILED", key);
    }
    return value;
  }

  if (typeof value === "number") {
    if (Number.isFinite(value)) {
      return value;
    }
    return fail("REDACTION_FAILED", key);
  }

  if (typeof value === "boolean") {
    return value;
  }

  return fail("REDACTION_FAILED", key);
}

function redactLogAttributesUnsafe(value: unknown): SafeLogAttributes {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    return fail("REDACTION_FAILED", "attributes");
  }

  const keys = Object.keys(value);
  if (keys.length > MAX_ATTRIBUTE_COUNT) {
    return fail("REDACTION_FAILED", "attributes");
  }

  const attributes: Record<string, LogAttributeValue> = {};
  for (const key of keys) {
    if (!isValidAttributeKey(key)) {
      return fail("REDACTION_FAILED", "attributes");
    }
    attributes[key] = redactAttributeValue(key, value[key]);
  }

  return attributes;
}

export function redactLogAttributes(value: unknown): SafeLogAttributes {
  try {
    return redactLogAttributesUnsafe(value);
  } catch (error: unknown) {
    if (error instanceof LogRedactionError) {
      throw error;
    }
    throw new LogRedactionError("REDACTION_FAILED");
  }
}

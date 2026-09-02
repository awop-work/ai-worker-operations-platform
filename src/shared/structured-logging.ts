import {
  validateCorrelationContext,
  type CorrelationContext as SharedCorrelationContext,
}
// @ts-expect-error TS5097 -- the runner alias rewrite converts this source .ts target to emitted .js.
from "@/src/shared/correlation-context.ts";

export const STRUCTURED_LOG_SCHEMA_VERSION = 1 as const;
export const LOG_SCHEMA_VERSION = STRUCTURED_LOG_SCHEMA_VERSION;

export const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const REDACTED_LOG_VALUE = "[REDACTED]" as const;

export type CorrelationContext = SharedCorrelationContext;

export type LogAttributeValue = string | number | boolean;
export type SafeLogAttributes = Readonly<
  Record<string, LogAttributeValue>
>;

export type StructuredLog = Readonly<{
  schemaVersion: typeof STRUCTURED_LOG_SCHEMA_VERSION;
  level: LogLevel;
  event: string;
  errorCode?: string;
  correlation: CorrelationContext;
  attributes?: SafeLogAttributes;
}>;

export type StructuredLogValidationCode =
  | "INVALID_LOG"
  | "MISSING_FIELD"
  | "INVALID_FIELD"
  | "UNSAFE_LOG_VALUE"
  | "REDACTION_FAILED"
  | "SERIALIZATION_FAILED";

export class StructuredLogValidationError extends Error {
  constructor(
    readonly code: StructuredLogValidationCode,
    readonly field?: string,
  ) {
    const message =
      code === "MISSING_FIELD" && field !== undefined
        ? `Missing structured log field: ${field}`
        : code === "INVALID_FIELD" && field !== undefined
          ? `Invalid structured log field: ${field}`
          : code === "UNSAFE_LOG_VALUE" && field !== undefined
            ? `Unsafe structured log field: ${field}`
            : code === "REDACTION_FAILED"
              ? "Structured log redaction failed"
              : code === "SERIALIZATION_FAILED"
                ? "Structured log serialization failed"
                : "Invalid structured log";

    super(message);
    this.name = "StructuredLogValidationError";
  }
}

export { StructuredLogValidationError as StructuredLogError };

type RecordValue = Record<string, unknown>;

const LOG_FIELDS = new Set([
  "schemaVersion",
  "level",
  "event",
  "errorCode",
  "correlation",
  "attributes",
]);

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

const MAX_EVENT_LENGTH = 128;
const MAX_CORRELATION_LENGTH = 256;
const MAX_ATTRIBUTE_COUNT = 32;
const MAX_ATTRIBUTE_VALUE_LENGTH = 256;

function isRecord(value: unknown): value is RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOwn(record: RecordValue, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function fail(
  code: StructuredLogValidationCode,
  field?: string,
): never {
  throw new StructuredLogValidationError(code, field);
}

function isLocalPathLike(value: string): boolean {
  return /(?:^|[\s("'`])(?:\/|~\/|[A-Za-z]:[\\/]|\\\\|file:\/\/)/u.test(
    value,
  );
}

function parseSafeToken(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_CORRELATION_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value) ||
    isLocalPathLike(value)
  ) {
    fail("INVALID_FIELD", field);
  }

  return value;
}

function parseCorrelation(value: unknown): CorrelationContext {
  try {
    return validateCorrelationContext(value);
  } catch {
    fail("INVALID_FIELD", "correlation");
  }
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
    fail("UNSAFE_LOG_VALUE", key);
  }

  if (typeof value === "string") {
    if (isLocalPathLike(value) || value.length > MAX_ATTRIBUTE_VALUE_LENGTH) {
      return REDACTED_LOG_VALUE;
    }
    if (
      value.length === 0 ||
      /[\u0000-\u001f\u007f]/u.test(value)
    ) {
      fail("REDACTION_FAILED", key);
    }
    return value;
  }

  if (typeof value === "number") {
    if (Number.isFinite(value)) {
      return value;
    }
    fail("REDACTION_FAILED", key);
  }

  if (typeof value === "boolean") {
    return value;
  }

  fail("REDACTION_FAILED", key);
}

/**
 * Keep only scalar attributes. Known sensitive keys and local paths are
 * replaced with a deterministic marker; object-like values are rejected so a
 * communication payload or Artifact body cannot be copied into a Log.
 */
function redactLogAttributesUnsafe(value: unknown): SafeLogAttributes {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    fail("REDACTION_FAILED", "attributes");
  }

  const keys = Object.keys(value);
  if (keys.length > MAX_ATTRIBUTE_COUNT) {
    fail("REDACTION_FAILED", "attributes");
  }

  const attributes: Record<string, LogAttributeValue> = {};
  for (const key of keys) {
    if (!isValidAttributeKey(key)) {
      fail("REDACTION_FAILED", "attributes");
    }
    attributes[key] = redactAttributeValue(key, value[key]);
  }

  return attributes;
}

function parseLevel(value: unknown): LogLevel {
  if (typeof value === "string" && LOG_LEVELS.includes(value as LogLevel)) {
    return value as LogLevel;
  }
  fail("INVALID_FIELD", "level");
}

function parseEventName(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_EVENT_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value) ||
    isLocalPathLike(value)
  ) {
    fail("INVALID_FIELD", "event");
  }

  return value;
}

function parseErrorCode(value: unknown): string {
  return parseSafeToken(value, "errorCode");
}

/**
 * Convert an unknown failure to a stable Error without inspecting its
 * message, stack, or attached payload.
 */
export function toSafeStructuredLogError(
  error: unknown,
): StructuredLogValidationError {
  if (error instanceof StructuredLogValidationError) {
    return error;
  }

  return new StructuredLogValidationError("REDACTION_FAILED");
}

export function redactLogAttributes(value: unknown): SafeLogAttributes {
  try {
    return redactLogAttributesUnsafe(value);
  } catch (error: unknown) {
    throw toSafeStructuredLogError(error);
  }
}

export function validateStructuredLog(value: unknown): StructuredLog {
  if (!isRecord(value)) {
    fail("INVALID_LOG");
  }

  for (const field of Object.keys(value)) {
    if (!LOG_FIELDS.has(field)) {
      // Do not echo an untrusted top-level field name. It may contain a
      // secret-like value or a local absolute path.
      fail("INVALID_FIELD");
    }
  }

  if (value.schemaVersion !== STRUCTURED_LOG_SCHEMA_VERSION) {
    fail("INVALID_FIELD", "schemaVersion");
  }
  if (!hasOwn(value, "level")) {
    fail("MISSING_FIELD", "level");
  }
  if (!hasOwn(value, "event")) {
    fail("MISSING_FIELD", "event");
  }
  if (!hasOwn(value, "correlation")) {
    fail("MISSING_FIELD", "correlation");
  }

  const level = parseLevel(value.level);
  const event = parseEventName(value.event);
  const correlation = parseCorrelation(value.correlation);
  const errorCode = hasOwn(value, "errorCode")
    ? parseErrorCode(value.errorCode)
    : undefined;

  if (level === "error" && errorCode === undefined) {
    fail("MISSING_FIELD", "errorCode");
  }

  const attributes = redactLogAttributes(value.attributes);
  const log: {
    schemaVersion: typeof STRUCTURED_LOG_SCHEMA_VERSION;
    level: LogLevel;
    event: string;
    errorCode?: string;
    correlation: CorrelationContext;
    attributes?: SafeLogAttributes;
  } = {
    schemaVersion: STRUCTURED_LOG_SCHEMA_VERSION,
    level,
    event,
    correlation,
  };

  if (errorCode !== undefined) {
    log.errorCode = errorCode;
  }
  if (Object.keys(attributes).length > 0) {
    log.attributes = attributes;
  }

  return log;
}

export function createStructuredLog(input: unknown): StructuredLog {
  if (!isRecord(input)) {
    fail("INVALID_LOG");
  }

  try {
    return validateStructuredLog({
      ...input,
      schemaVersion:
        input.schemaVersion === undefined
          ? STRUCTURED_LOG_SCHEMA_VERSION
          : input.schemaVersion,
      correlation:
        input.correlation === undefined ? {} : input.correlation,
    });
  } catch (error: unknown) {
    throw toSafeStructuredLogError(error);
  }
}

export function serializeStructuredLog(value: unknown): string {
  try {
    return JSON.stringify(validateStructuredLog(value));
  } catch (error: unknown) {
    if (error instanceof StructuredLogValidationError) {
      throw error;
    }
    throw new StructuredLogValidationError("SERIALIZATION_FAILED");
  }
}

export function deserializeStructuredLog(value: unknown): StructuredLog {
  if (typeof value !== "string") {
    fail("SERIALIZATION_FAILED");
  }

  try {
    return validateStructuredLog(JSON.parse(value) as unknown);
  } catch (error: unknown) {
    if (error instanceof StructuredLogValidationError) {
      throw error;
    }
    throw new StructuredLogValidationError("SERIALIZATION_FAILED");
  }
}

export const parseStructuredLog = deserializeStructuredLog;

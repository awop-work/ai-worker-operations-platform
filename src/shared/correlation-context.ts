import {
  parseExecutionId,
  parseOperationId,
  parseTaskId,
  type ExecutionId,
  type OperationId,
  type TaskId,
}
// @ts-expect-error TS5097 -- the runner alias rewrite converts this source .ts target to emitted .js.
from "@/src/awop-protocol/contracts.ts";

/**
 * Correlation is a scalar tracing context, not an authorization context.
 * Every field is optional until a message-specific contract is approved.
 */
export type CorrelationContext = Readonly<{
  requestId?: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  operationId?: OperationId;
  sessionId?: string;
}>;

export type CorrelationContextField = keyof CorrelationContext;

export type CorrelationContextValidationCode =
  | "INVALID_CONTEXT"
  | "INVALID_FIELD";

/**
 * Validation errors expose only a stable code and a known field name. They
 * never include an untrusted field name or value.
 */
export class CorrelationContextValidationError extends Error {
  constructor(
    readonly code: CorrelationContextValidationCode,
    readonly field?: CorrelationContextField,
  ) {
    const message =
      code === "INVALID_FIELD" && field !== undefined
        ? `Invalid correlation context field: ${field}`
        : "Invalid correlation context";

    super(message);
    this.name = "CorrelationContextValidationError";
  }
}

export { CorrelationContextValidationError as CorrelationContextError };

const CORRELATION_CONTEXT_FIELDS: ReadonlySet<string> = new Set([
  "requestId",
  "taskId",
  "executionId",
  "operationId",
  "sessionId",
]);

/**
 * This is the existing shared Structured Log safety bound. It limits scalar
 * Context values without deciding any HTTP/WSS header size or wire format.
 */
const MAX_CORRELATION_VALUE_LENGTH = 256;

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/u;
const CREDENTIAL_LIKE_PATTERN =
  /(?:^|[._\s-])(?:api[-_ ]?key|access[-_ ]?token|refresh[-_ ]?token|authorization|bearer|basic|password|passwd|private[-_ ]?key|credential|secret|token)(?:$|[._:=\s-])/iu;
const LOCAL_PATH_PATTERN = /(?:^|[\s("'`])(?:\/|~\/|[A-Za-z]:[\\/]|\\\\|file:\/\/)/u;

type ContextRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is ContextRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasOwn(record: ContextRecord, field: CorrelationContextField): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function isCorrelationContextField(
  value: string,
): value is CorrelationContextField {
  return CORRELATION_CONTEXT_FIELDS.has(value);
}

function isCredentialLike(value: string): boolean {
  return CREDENTIAL_LIKE_PATTERN.test(value);
}

function parseOpaqueCorrelationValue(
  value: unknown,
  field: CorrelationContextField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_CORRELATION_VALUE_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    CONTROL_CHARACTER_PATTERN.test(value) ||
    /[\\/]/u.test(value) ||
    LOCAL_PATH_PATTERN.test(value) ||
    isCredentialLike(value)
  ) {
    throw new CorrelationContextValidationError("INVALID_FIELD", field);
  }

  return value;
}

function parseEntityCorrelationValue<Id extends TaskId | ExecutionId | OperationId>(
  value: unknown,
  field: "taskId" | "executionId" | "operationId",
  parser: (input: unknown) => Id,
): Id {
  const safeValue = parseOpaqueCorrelationValue(value, field);

  try {
    return parser(safeValue);
  } catch {
    throw new CorrelationContextValidationError("INVALID_FIELD", field);
  }
}

function parseContextRecord(value: unknown): CorrelationContext {
  if (!isPlainRecord(value)) {
    throw new CorrelationContextValidationError("INVALID_CONTEXT");
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    throw new CorrelationContextValidationError("INVALID_CONTEXT");
  }

  for (const field of fields) {
    if (typeof field !== "string" || !isCorrelationContextField(field)) {
      // Do not echo an untrusted field name. It may itself contain a secret
      // or a local path.
      throw new CorrelationContextValidationError("INVALID_FIELD");
    }
  }

  const context: {
    requestId?: string;
    taskId?: TaskId;
    executionId?: ExecutionId;
    operationId?: OperationId;
    sessionId?: string;
  } = {};

  if (hasOwn(value, "requestId")) {
    context.requestId = parseOpaqueCorrelationValue(
      value.requestId,
      "requestId",
    );
  }
  if (hasOwn(value, "taskId")) {
    context.taskId = parseEntityCorrelationValue(
      value.taskId,
      "taskId",
      parseTaskId,
    );
  }
  if (hasOwn(value, "executionId")) {
    context.executionId = parseEntityCorrelationValue(
      value.executionId,
      "executionId",
      parseExecutionId,
    );
  }
  if (hasOwn(value, "operationId")) {
    context.operationId = parseEntityCorrelationValue(
      value.operationId,
      "operationId",
      parseOperationId,
    );
  }
  if (hasOwn(value, "sessionId")) {
    context.sessionId = parseOpaqueCorrelationValue(
      value.sessionId,
      "sessionId",
    );
  }

  return Object.freeze(context);
}

/**
 * Validate an untrusted decoded value and return a fresh, immutable Context.
 * No message-specific required fields are enforced here because D0 leaves
 * that decision to the later message contracts.
 */
export function validateCorrelationContext(
  value: unknown,
): CorrelationContext {
  try {
    return parseContextRecord(value);
  } catch (error: unknown) {
    if (error instanceof CorrelationContextValidationError) {
      throw error;
    }

    // Getters and Proxies can throw arbitrary errors while being inspected;
    // normalize those failures without exposing their message or value.
    throw new CorrelationContextValidationError("INVALID_CONTEXT");
  }
}

export const parseCorrelationContext = validateCorrelationContext;

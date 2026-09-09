import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type PayloadDigest,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";
import {
  redactLogAttributes,
  type SafeLogAttributes,
} from "@/src/shared/structured-logging";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context";

export const AUDIT_ACTOR_KINDS = [
  "USER",
  "RUNNER",
  "SYSTEM",
  "PROVIDER",
] as const;

export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number];

export type AuditContextKind = "event" | "record";

export type AuditContextField =
  | "kind"
  | "actorKind"
  | "actorId"
  | "projectContext"
  | "restoreGeneration"
  | "payloadDigest"
  | "safeMetadata"
  | "createdAt"
  | "updatedAt";

export type AuditContextValidationCode =
  | "INVALID_CONTEXT"
  | "MISSING_FIELD"
  | "INVALID_FIELD"
  | "UNSAFE_CONTEXT_VALUE";

/**
 * Validation errors expose only stable codes and known field names. They do
 * not include an actor ID, digest, metadata value, path, or payload.
 */
export class AuditContextValidationError extends Error {
  constructor(
    readonly code: AuditContextValidationCode,
    readonly field?: AuditContextField,
  ) {
    const message =
      code === "MISSING_FIELD" && field !== undefined
        ? `Missing audit context field: ${field}`
        : code === "INVALID_FIELD" && field !== undefined
          ? `Invalid audit context field: ${field}`
          : code === "UNSAFE_CONTEXT_VALUE"
            ? "Unsafe audit context value"
            : "Invalid audit context";

    super(message);
    this.name = "AuditContextValidationError";
  }
}

export { AuditContextValidationError as AuditContextError };

export type AuditEventContext = Readonly<{
  kind: "event";
  actorKind: AuditActorKind;
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  createdAt: Date;
}>;

export type AuditRecordContext = Readonly<{
  kind: "record";
  actorKind: AuditActorKind;
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  createdAt: Date;
  updatedAt: Date;
}>;

export type AuditContext = AuditEventContext | AuditRecordContext;

type ContextRecord = Record<string, unknown>;

const EVENT_CONTEXT_FIELDS: ReadonlySet<string> = new Set([
  "kind",
  "actorKind",
  "actorId",
  "projectContext",
  "restoreGeneration",
  "payloadDigest",
  "safeMetadata",
  "createdAt",
]);

const RECORD_CONTEXT_FIELDS: ReadonlySet<string> = new Set([
  "kind",
  "actorKind",
  "actorId",
  "projectContext",
  "restoreGeneration",
  "payloadDigest",
  "safeMetadata",
  "createdAt",
  "updatedAt",
]);

const ALL_CONTEXT_FIELDS: ReadonlySet<string> = new Set([
  ...EVENT_CONTEXT_FIELDS,
  ...RECORD_CONTEXT_FIELDS,
]);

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

function hasOwn(record: ContextRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function fail(
  code: AuditContextValidationCode,
  field?: AuditContextField,
): never {
  throw new AuditContextValidationError(code, field);
}

function assertKnownFields(
  value: ContextRecord,
  allowedFields: ReadonlySet<string>,
): void {
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    fail("INVALID_CONTEXT");
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      // Do not echo an untrusted field name. It may contain a secret or path.
      fail("INVALID_FIELD");
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      fail("INVALID_CONTEXT");
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      fail("INVALID_FIELD");
    }
  }
}

function parseActorKind(value: unknown): AuditActorKind {
  if (
    typeof value === "string" &&
    AUDIT_ACTOR_KINDS.some((actorKind) => actorKind === value)
  ) {
    return value as AuditActorKind;
  }

  fail("INVALID_FIELD", "actorKind");
}

function parseActorId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    fail("INVALID_FIELD", "actorId");
  }

  return value;
}

function parseTimestamp(value: unknown, field: "createdAt" | "updatedAt"): Date {
  if (!(value instanceof Date)) {
    fail("INVALID_FIELD", field);
  }

  let timestamp: number;
  try {
    timestamp = value.getTime();
  } catch {
    fail("INVALID_FIELD", field);
  }

  if (!Number.isFinite(timestamp)) {
    fail("INVALID_FIELD", field);
  }

  return new Date(timestamp);
}

function parseProject(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    fail("INVALID_FIELD", "projectContext");
  }
}

function parseGeneration(value: unknown): RestoreGeneration {
  try {
    return parseRestoreGeneration(value);
  } catch {
    fail("INVALID_FIELD", "restoreGeneration");
  }
}

function parseDigest(value: unknown): PayloadDigest {
  try {
    return parsePayloadDigest(value);
  } catch {
    fail("INVALID_FIELD", "payloadDigest");
  }
}

function assertSafeMetadataInput(value: unknown): void {
  if (!isPlainRecord(value)) {
    fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
  }

  for (const field of fields) {
    if (typeof field !== "string") {
      fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
    }

    const key = field;
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
    }
  }
}

function parseSafeMetadata(value: unknown): SafeLogAttributes | undefined {
  if (value === undefined) {
    return undefined;
  }

  assertSafeMetadataInput(value);

  try {
    const metadata = redactLogAttributes(value);
    if (Object.keys(metadata).length === 0) {
      return undefined;
    }
    return Object.freeze({ ...metadata });
  } catch {
    fail("UNSAFE_CONTEXT_VALUE", "safeMetadata");
  }
}

function parseDeclaredKind(value: ContextRecord): AuditContextKind | undefined {
  if (!hasOwn(value, "kind")) {
    return undefined;
  }

  if (value.kind === "event" || value.kind === "record") {
    return value.kind;
  }

  fail("INVALID_FIELD", "kind");
}

function parseCommonFields(value: ContextRecord): {
  actorKind: AuditActorKind;
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  createdAt: Date;
} {
  if (!hasOwn(value, "actorKind")) fail("MISSING_FIELD", "actorKind");
  if (!hasOwn(value, "actorId")) fail("MISSING_FIELD", "actorId");
  if (!hasOwn(value, "projectContext")) {
    fail("MISSING_FIELD", "projectContext");
  }
  if (!hasOwn(value, "restoreGeneration")) {
    fail("MISSING_FIELD", "restoreGeneration");
  }
  if (!hasOwn(value, "createdAt")) fail("MISSING_FIELD", "createdAt");

  const actorKind = parseActorKind(value.actorKind);
  const actorId = parseActorId(value.actorId);
  const projectContext = parseProject(value.projectContext);
  const restoreGeneration = parseGeneration(value.restoreGeneration);
  const payloadDigest =
    hasOwn(value, "payloadDigest") && value.payloadDigest !== undefined
      ? parseDigest(value.payloadDigest)
      : undefined;
  const safeMetadata = hasOwn(value, "safeMetadata")
    ? parseSafeMetadata(value.safeMetadata)
    : undefined;
  const createdAt = parseTimestamp(value.createdAt, "createdAt");

  return {
    actorKind,
    actorId,
    projectContext,
    restoreGeneration,
    ...(payloadDigest === undefined ? {} : { payloadDigest }),
    ...(safeMetadata === undefined ? {} : { safeMetadata }),
    createdAt,
  };
}

function parseAuditEventContext(value: ContextRecord): AuditEventContext {
  assertKnownFields(value, EVENT_CONTEXT_FIELDS);
  const common = parseCommonFields(value);

  return Object.freeze({
    kind: "event" as const,
    ...common,
  });
}

function parseAuditRecordContext(value: ContextRecord): AuditRecordContext {
  assertKnownFields(value, RECORD_CONTEXT_FIELDS);
  const common = parseCommonFields(value);
  if (!hasOwn(value, "updatedAt")) {
    fail("MISSING_FIELD", "updatedAt");
  }

  const updatedAt = parseTimestamp(value.updatedAt, "updatedAt");
  if (updatedAt.getTime() < common.createdAt.getTime()) {
    fail("INVALID_FIELD", "updatedAt");
  }

  return Object.freeze({
    kind: "record" as const,
    ...common,
    updatedAt,
  });
}

function parseContextInput(value: unknown): ContextRecord {
  if (!isPlainRecord(value)) {
    fail("INVALID_CONTEXT");
  }
  return value;
}

export function validateAuditContext(
  value: unknown,
  expectedKind?: AuditContextKind,
): AuditContext {
  const input = parseContextInput(value);
  assertKnownFields(input, ALL_CONTEXT_FIELDS);
  const declaredKind = parseDeclaredKind(input);
  const kind = expectedKind ?? declaredKind;

  if (kind === undefined) {
    fail("MISSING_FIELD", "kind");
  }
  if (declaredKind !== undefined && declaredKind !== kind) {
    fail("INVALID_FIELD", "kind");
  }

  return kind === "event"
    ? parseAuditEventContext(input)
    : parseAuditRecordContext(input);
}

export function validateAuditEventContext(value: unknown): AuditEventContext {
  const context = validateAuditContext(value, "event");
  if (context.kind !== "event") {
    fail("INVALID_FIELD", "kind");
  }
  return context;
}

export function validateAuditRecordContext(value: unknown): AuditRecordContext {
  const context = validateAuditContext(value, "record");
  if (context.kind !== "record") {
    fail("INVALID_FIELD", "kind");
  }
  return context;
}

export const createAuditEventContext = validateAuditEventContext;
export const createAuditRecordContext = validateAuditRecordContext;
export const parseAuditContext = validateAuditContext;

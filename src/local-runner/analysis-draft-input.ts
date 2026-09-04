import {
  ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  AnalyzerDraftTransportError,
  type AnalyzerDraftTransportErrorCode,
  type AnalyzerDraftTransportField,
} from "./analysis-draft-transport.js";

export function fail(
  code: AnalyzerDraftTransportErrorCode,
  field?: AnalyzerDraftTransportField,
): never {
  throw new AnalyzerDraftTransportError(code, field);
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

export function hasOwnDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

export function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

export function assertKnownFields(
  value: Record<string, unknown>,
  fields: readonly string[],
  code: AnalyzerDraftTransportErrorCode,
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail(code);
  }
  for (const key of keys) {
    if (typeof key !== "string" || !fields.includes(key)) return fail(code);
    if (!hasOwnDataProperty(value, key)) return fail(code);
  }
}

export function requireField(
  value: Record<string, unknown>,
  field: string,
  code: AnalyzerDraftTransportErrorCode,
): unknown {
  if (!hasOwnDataProperty(value, field)) return fail(code, "input");
  return readDataProperty(value, field);
}

export function optionalField(
  value: Record<string, unknown>,
  field: string,
): unknown {
  return hasOwnDataProperty(value, field)
    ? readDataProperty(value, field)
    : undefined;
}

export function parseOpaqueText(
  value: unknown,
  field: AnalyzerDraftTransportField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, field);
  }
  return value;
}

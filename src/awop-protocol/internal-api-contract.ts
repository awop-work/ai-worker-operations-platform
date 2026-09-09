import {
  SHARED_SCHEMA_VERSION,
  createEnvelope,
  parseSchemaVersion,
  SharedContractValidationError,
  validateEnvelope,
  type ContractField,
  type CreateEnvelopeInput,
  type SchemaVersion,
  type VersionedEnvelope,
} from "./contracts.js";

/**
 * The Browser and Local Runner use the same versioned Envelope. Endpoint
 * specific payloads remain generic here so a later endpoint can add its own
 * payload validator without copying the transport contract.
 */
export const INTERNAL_API_SCHEMA_VERSION = SHARED_SCHEMA_VERSION;
export const SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS = [
  INTERNAL_API_SCHEMA_VERSION,
] as const;

/**
 * The owner of an approved deployment limit must pass it to every
 * request/response boundary. There is intentionally no product default in
 * this shared contract.
 */
export type InternalApiLimitProfile = Readonly<{
  maxPayloadBytes: number;
}>;

export const INTERNAL_API_INVALID_REQUEST_CODE = "INVALID_REQUEST" as const;
export const INTERNAL_API_INVALID_RESPONSE_CODE = "INVALID_RESPONSE" as const;
export const INTERNAL_API_INVALID_PAYLOAD_CODE = "INVALID_PAYLOAD" as const;
export const INTERNAL_API_INVALID_LIMIT_PROFILE_CODE =
  "INVALID_LIMIT_PROFILE" as const;
export const INTERNAL_API_PAYLOAD_TOO_LARGE_CODE =
  "PAYLOAD_TOO_LARGE" as const;
export const INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE =
  "UNSUPPORTED_SCHEMA_VERSION" as const;
export const INTERNAL_API_INVALID_ERROR_CODE = "INVALID_ERROR" as const;
export const INTERNAL_API_SERIALIZATION_FAILED_CODE =
  "SERIALIZATION_FAILED" as const;
export const INTERNAL_API_INTERNAL_ERROR_CODE = "INTERNAL_ERROR" as const;

export const INTERNAL_API_ERROR_CODES = [
  INTERNAL_API_INVALID_REQUEST_CODE,
  INTERNAL_API_INVALID_RESPONSE_CODE,
  INTERNAL_API_INVALID_PAYLOAD_CODE,
  INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
  INTERNAL_API_PAYLOAD_TOO_LARGE_CODE,
  INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
  INTERNAL_API_INVALID_ERROR_CODE,
  INTERNAL_API_SERIALIZATION_FAILED_CODE,
  INTERNAL_API_INTERNAL_ERROR_CODE,
] as const;

export type InternalApiErrorCode =
  (typeof INTERNAL_API_ERROR_CODES)[number];

/** A field name is safe to expose because it comes from this fixed union. */
export type InternalApiErrorField =
  | ContractField
  | "code"
  | "message"
  | "field"
  | "maxPayloadBytes";

export type InternalApiContractErrorCode = InternalApiErrorCode;

const ERROR_MESSAGES: Readonly<Record<InternalApiErrorCode, string>> = {
  [INTERNAL_API_INVALID_REQUEST_CODE]: "Internal API request is invalid.",
  [INTERNAL_API_INVALID_RESPONSE_CODE]: "Internal API response is invalid.",
  [INTERNAL_API_INVALID_PAYLOAD_CODE]: "Internal API payload is invalid.",
  [INTERNAL_API_INVALID_LIMIT_PROFILE_CODE]:
    "Internal API limit profile is invalid.",
  [INTERNAL_API_PAYLOAD_TOO_LARGE_CODE]:
    "Internal API payload exceeds the size limit.",
  [INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE]:
    "Internal API schema version is unsupported.",
  [INTERNAL_API_INVALID_ERROR_CODE]: "Internal API error payload is invalid.",
  [INTERNAL_API_SERIALIZATION_FAILED_CODE]:
    "Internal API serialization failed.",
  [INTERNAL_API_INTERNAL_ERROR_CODE]: "Internal API operation failed.",
};

/**
 * Errors at this boundary expose a stable code and, when useful, a known
 * field only. They never include an untrusted value, input object, or cause.
 */
export class InternalApiContractError extends Error {
  constructor(
    readonly code: InternalApiErrorCode = INTERNAL_API_INVALID_REQUEST_CODE,
    readonly field?: InternalApiErrorField,
  ) {
    const message =
      code === INTERNAL_API_INVALID_REQUEST_CODE && field !== undefined
        ? `Invalid internal API request field: ${field}`
        : code === INTERNAL_API_INVALID_RESPONSE_CODE && field !== undefined
          ? `Invalid internal API response field: ${field}`
          : code === INTERNAL_API_INVALID_PAYLOAD_CODE && field !== undefined
              ? `Invalid internal API payload field: ${field}`
              : code === INTERNAL_API_INVALID_LIMIT_PROFILE_CODE
                ? "Internal API limit profile is invalid."
              : code === INTERNAL_API_PAYLOAD_TOO_LARGE_CODE &&
                field !== undefined
              ? `Internal API payload size exceeded at field: ${field}`
              : code === INTERNAL_API_INVALID_ERROR_CODE &&
                  field !== undefined
                ? `Invalid internal API error field: ${field}`
                : ERROR_MESSAGES[code];

    super(message);
    this.name = "InternalApiContractError";
  }
}

export { InternalApiContractError as InternalApiValidationError };

export type InternalApiRequest<TPayload = unknown> =
  VersionedEnvelope<TPayload>;

export type InternalApiResponse<TPayload = unknown> =
  VersionedEnvelope<TPayload>;

export type InternalApiErrorPayload = Readonly<{
  code: InternalApiErrorCode;
  message: string;
  field?: InternalApiErrorField;
}>;

/** An error response keeps the same shared Envelope as every other response. */
export type InternalApiErrorResponse = InternalApiResponse<
  InternalApiErrorPayload
>;

const ENVELOPE_FIELDS = [
  "schemaVersion",
  "operationId",
  "payloadDigest",
  "restoreGeneration",
  "payload",
  "projectId",
  "taskId",
  "executionId",
  "runnerId",
  "commandId",
  "resultId",
  "eventId",
  "artifactId",
] as const;

const ERROR_FIELDS = ["code", "message", "field"] as const;
const LIMIT_PROFILE_FIELDS = ["maxPayloadBytes"] as const;

type RecordValue = Record<string, unknown>;

function fail(
  code: InternalApiErrorCode,
  field?: InternalApiErrorField,
): never {
  throw new InternalApiContractError(code, field);
}

function isInternalApiErrorCode(
  value: unknown,
): value is InternalApiErrorCode {
  return (
    typeof value === "string" &&
    (INTERNAL_API_ERROR_CODES as readonly string[]).includes(value)
  );
}

function isInternalApiErrorField(
  value: unknown,
): value is InternalApiErrorField {
  if (typeof value !== "string") {
    return false;
  }

  return (
    (ENVELOPE_FIELDS as readonly string[]).includes(value) ||
    (ERROR_FIELDS as readonly string[]).includes(value) ||
    (LIMIT_PROFILE_FIELDS as readonly string[]).includes(value)
  );
}

function isPlainRecord(value: unknown): value is RecordValue {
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

/**
 * Read only plain data objects with an exact allow-list. Accessors and symbol
 * keys are rejected so validation cannot invoke untrusted code accidentally.
 */
function readExactRecord(
  value: unknown,
  allowedFields: readonly string[],
): RecordValue | undefined {
  if (!isPlainRecord(value)) {
    return undefined;
  }

  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
    if (
      keys.some(
        (key) =>
          typeof key !== "string" || !allowedFields.includes(key),
      )
    ) {
      return undefined;
    }

    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !("value" in descriptor)) {
        return undefined;
      }
    }
  } catch {
    return undefined;
  }

  return value;
}

function hasOwn(record: RecordValue, field: string): boolean {
  try {
    return Object.prototype.hasOwnProperty.call(record, field);
  } catch {
    return false;
  }
}

function normalizeInternalApiLimitProfile(
  value: unknown,
): InternalApiLimitProfile {
  const record = readExactRecord(value, LIMIT_PROFILE_FIELDS);
  if (record === undefined) {
    return fail(INTERNAL_API_INVALID_LIMIT_PROFILE_CODE);
  }

  let maxPayloadBytes: unknown;
  try {
    maxPayloadBytes = record.maxPayloadBytes;
  } catch {
    return fail(
      INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
      "maxPayloadBytes",
    );
  }

  if (
    typeof maxPayloadBytes !== "number" ||
    !Number.isSafeInteger(maxPayloadBytes) ||
    maxPayloadBytes <= 0
  ) {
    return fail(
      INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
      "maxPayloadBytes",
    );
  }

  return Object.freeze({ maxPayloadBytes });
}

/**
 * Payloads are measured after JSON serialization, in UTF-8 bytes. The
 * approved profile is normalized before any payload serialization occurs.
 */
function serializePayload(payload: unknown): string {
  let serializedPayload: string | undefined;
  try {
    serializedPayload = JSON.stringify(payload);
  } catch {
    fail(INTERNAL_API_INVALID_PAYLOAD_CODE, "payload");
  }

  if (serializedPayload === undefined) {
    fail(INTERNAL_API_INVALID_PAYLOAD_CODE, "payload");
  }

  return serializedPayload;
}

function assertSerializedPayloadSize(
  serializedPayload: string,
  limitProfile: InternalApiLimitProfile,
): void {
  let payloadBytes: number;
  try {
    payloadBytes = new TextEncoder().encode(serializedPayload).byteLength;
  } catch {
    fail(INTERNAL_API_INVALID_PAYLOAD_CODE, "payload");
  }

  if (payloadBytes > limitProfile.maxPayloadBytes) {
    fail(INTERNAL_API_PAYLOAD_TOO_LARGE_CODE, "payload");
  }
}

function assertPayloadSize(
  payload: unknown,
  limitProfile: InternalApiLimitProfile,
): void {
  assertSerializedPayloadSize(
    serializePayload(payload),
    limitProfile,
  );
}

function parseInternalApiMessage<TPayload>(
  value: unknown,
  invalidCode:
    | typeof INTERNAL_API_INVALID_REQUEST_CODE
    | typeof INTERNAL_API_INVALID_RESPONSE_CODE,
  limitProfile: InternalApiLimitProfile,
  validatePayloadSize = true,
): VersionedEnvelope<TPayload> {
  const normalizedLimitProfile = normalizeInternalApiLimitProfile(limitProfile);
  const record = readExactRecord(value, ENVELOPE_FIELDS);
  if (record === undefined) {
    return fail(invalidCode);
  }

  let envelope: VersionedEnvelope<TPayload>;
  try {
    envelope = validateEnvelope<TPayload>(record);
  } catch (error: unknown) {
    if (error instanceof SharedContractValidationError) {
      return fail(invalidCode, error.field);
    }

    return fail(invalidCode);
  }

  if (
    !SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS.some(
      (version) => version === envelope.schemaVersion,
    )
  ) {
    return fail(
      INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
      "schemaVersion",
    );
  }

  if (validatePayloadSize) {
    assertPayloadSize(envelope.payload, normalizedLimitProfile);
  }
  return envelope;
}

/** Validate an untrusted Browser or Runner request before domain handling. */
export function validateInternalApiRequest<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiRequest<TPayload> {
  return parseInternalApiMessage<TPayload>(
    value,
    INTERNAL_API_INVALID_REQUEST_CODE,
    limitProfile,
  );
}

/** Validate a response using exactly the same Envelope and size rules. */
export function validateInternalApiResponse<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiResponse<TPayload> {
  return parseInternalApiMessage<TPayload>(
    value,
    INTERNAL_API_INVALID_RESPONSE_CODE,
    limitProfile,
  );
}

export const parseInternalApiRequest = validateInternalApiRequest;
export const parseInternalApiResponse = validateInternalApiResponse;

function validateInternalApiRequestStructure<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiRequest<TPayload> {
  return parseInternalApiMessage<TPayload>(
    value,
    INTERNAL_API_INVALID_REQUEST_CODE,
    limitProfile,
    false,
  );
}

function validateInternalApiResponseStructure<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiResponse<TPayload> {
  return parseInternalApiMessage<TPayload>(
    value,
    INTERNAL_API_INVALID_RESPONSE_CODE,
    limitProfile,
    false,
  );
}

/**
 * Create an Envelope-backed request. `schemaVersion` remains optional here
 * for the same reason it is optional in `createEnvelope`: the shared current
 * version is the only default.
 */
export function createInternalApiRequest<TPayload>(
  input: CreateEnvelopeInput<TPayload>,
  limitProfile: InternalApiLimitProfile,
): InternalApiRequest<TPayload> {
  const normalizedLimitProfile = normalizeInternalApiLimitProfile(limitProfile);
  if (readExactRecord(input, ENVELOPE_FIELDS) === undefined) {
    return fail(INTERNAL_API_INVALID_REQUEST_CODE);
  }

  let envelope: VersionedEnvelope<TPayload>;
  try {
    envelope = createEnvelope(input);
  } catch (error: unknown) {
    if (error instanceof SharedContractValidationError) {
      return fail(INTERNAL_API_INVALID_REQUEST_CODE, error.field);
    }
    return fail(INTERNAL_API_INVALID_REQUEST_CODE);
  }

  return validateInternalApiRequest(envelope, normalizedLimitProfile);
}

export function createInternalApiResponse<TPayload>(
  input: CreateEnvelopeInput<TPayload>,
  limitProfile: InternalApiLimitProfile,
): InternalApiResponse<TPayload> {
  const normalizedLimitProfile = normalizeInternalApiLimitProfile(limitProfile);
  if (readExactRecord(input, ENVELOPE_FIELDS) === undefined) {
    return fail(INTERNAL_API_INVALID_RESPONSE_CODE);
  }

  let envelope: VersionedEnvelope<TPayload>;
  try {
    envelope = createEnvelope(input);
  } catch (error: unknown) {
    if (error instanceof SharedContractValidationError) {
      return fail(INTERNAL_API_INVALID_RESPONSE_CODE, error.field);
    }
    return fail(INTERNAL_API_INVALID_RESPONSE_CODE);
  }

  return validateInternalApiResponse(envelope, normalizedLimitProfile);
}

function serializeMessage<TPayload>(
  value: unknown,
  validateStructure: (
    value: unknown,
    limitProfile: InternalApiLimitProfile,
  ) => VersionedEnvelope<TPayload>,
  limitProfile: InternalApiLimitProfile,
): string {
  const normalizedLimitProfile = normalizeInternalApiLimitProfile(limitProfile);
  const envelope = validateStructure(value, normalizedLimitProfile);
  const serializedPayload = serializePayload(envelope.payload);
  assertSerializedPayloadSize(serializedPayload, normalizedLimitProfile);

  let wirePayload: unknown;
  try {
    wirePayload = JSON.parse(serializedPayload) as unknown;
  } catch {
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }

  const wireEnvelope = { ...envelope, payload: wirePayload };

  try {
    const serialized = JSON.stringify(wireEnvelope);
    if (serialized === undefined) {
      return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
    }
    return serialized;
  } catch (error: unknown) {
    if (error instanceof InternalApiContractError) {
      throw error;
    }
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }
}

function deserializeMessage<TPayload>(
  value: unknown,
  validate: (
    value: unknown,
    limitProfile: InternalApiLimitProfile,
  ) => VersionedEnvelope<TPayload>,
  limitProfile: InternalApiLimitProfile,
): VersionedEnvelope<TPayload> {
  if (typeof value !== "string") {
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value) as unknown;
  } catch {
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }

  return validate(decoded, limitProfile);
}

export function serializeInternalApiRequest<TPayload>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): string {
  return serializeMessage(
    value,
    validateInternalApiRequestStructure<TPayload>,
    limitProfile,
  );
}

export function deserializeInternalApiRequest<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiRequest<TPayload> {
  return deserializeMessage(
    value,
    validateInternalApiRequest<TPayload>,
    limitProfile,
  );
}

export function serializeInternalApiResponse<TPayload>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): string {
  return serializeMessage(
    value,
    validateInternalApiResponseStructure<TPayload>,
    limitProfile,
  );
}

export function deserializeInternalApiResponse<TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiResponse<TPayload> {
  return deserializeMessage(
    value,
    validateInternalApiResponse<TPayload>,
    limitProfile,
  );
}

export function isInternalApiRequest(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): value is InternalApiRequest<unknown> {
  try {
    validateInternalApiRequest(value, limitProfile);
    return true;
  } catch {
    return false;
  }
}

export function isInternalApiResponse(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): value is InternalApiResponse<unknown> {
  try {
    validateInternalApiResponse(value, limitProfile);
    return true;
  } catch {
    return false;
  }
}

function readErrorField(
  record: RecordValue,
  field: string,
): unknown {
  try {
    return record[field];
  } catch {
    return undefined;
  }
}

/** Create a stable public error body from a known code and safe field. */
export function createInternalApiError(
  code: unknown,
  field?: unknown,
): InternalApiErrorPayload {
  if (!isInternalApiErrorCode(code)) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "code");
  }

  if (field !== undefined && !isInternalApiErrorField(field)) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "field");
  }

  return Object.freeze({
    code,
    message: ERROR_MESSAGES[code],
    ...(field === undefined ? {} : { field }),
  });
}

/** Validate a decoded public error without trusting its message or fields. */
export function validateInternalApiError(
  value: unknown,
): InternalApiErrorPayload {
  const record = readExactRecord(value, ERROR_FIELDS);
  if (record === undefined) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE);
  }

  const code = readErrorField(record, "code");
  if (!isInternalApiErrorCode(code)) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "code");
  }

  const message = readErrorField(record, "message");
  if (message !== ERROR_MESSAGES[code]) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "message");
  }

  let field: unknown;
  try {
    field = hasOwn(record, "field") ? record.field : undefined;
  } catch {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "field");
  }

  if (field !== undefined && !isInternalApiErrorField(field)) {
    return fail(INTERNAL_API_INVALID_ERROR_CODE, "field");
  }

  return createInternalApiError(code, field);
}

export const parseInternalApiError = validateInternalApiError;

export function serializeInternalApiError(value: unknown): string {
  const errorPayload = validateInternalApiError(value);

  try {
    const serialized = JSON.stringify(errorPayload);
    if (serialized === undefined) {
      return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
    }
    return serialized;
  } catch (error: unknown) {
    if (error instanceof InternalApiContractError) {
      throw error;
    }
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }
}

export function deserializeInternalApiError(
  value: unknown,
): InternalApiErrorPayload {
  if (typeof value !== "string") {
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value) as unknown;
  } catch {
    return fail(INTERNAL_API_SERIALIZATION_FAILED_CODE);
  }

  return validateInternalApiError(decoded);
}

export function isInternalApiError(
  value: unknown,
): value is InternalApiErrorPayload {
  try {
    validateInternalApiError(value);
    return true;
  } catch {
    return false;
  }
}

/** Convert an unknown failure to a public error without inspecting its data. */
export function toInternalApiErrorPayload(
  error: unknown,
): InternalApiErrorPayload {
  try {
    if (error instanceof InternalApiContractError) {
      return createInternalApiError(error.code, error.field);
    }
  } catch {
    // A hostile value must fall through to the fixed generic response.
  }

  return createInternalApiError(INTERNAL_API_INTERNAL_ERROR_CODE);
}

/** Validate an Envelope-backed error response and its public error payload. */
export function validateInternalApiErrorResponse(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiErrorResponse {
  const response = validateInternalApiResponse<unknown>(value, limitProfile);
  const errorPayload = validateInternalApiError(response.payload);
  return Object.freeze({ ...response, payload: errorPayload });
}

export function createInternalApiErrorResponse(
  input: CreateEnvelopeInput<InternalApiErrorPayload>,
  limitProfile: InternalApiLimitProfile,
): InternalApiErrorResponse {
  const response = createInternalApiResponse(input, limitProfile);
  return validateInternalApiErrorResponse(response, limitProfile);
}

/**
 * Couple a response to the request that produced it. The response may have a
 * different payload digest, but it must belong to the same operation and
 * restore generation before a caller applies its result.
 */
export function validateInternalApiResponseForRequest<TRequestPayload, TResponsePayload>(
  request: unknown,
  response: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiResponse<TResponsePayload> {
  const validatedRequest = validateInternalApiRequest<TRequestPayload>(
    request,
    limitProfile,
  );
  const validatedResponse = validateInternalApiResponse<TResponsePayload>(
    response,
    limitProfile,
  );

  if (validatedResponse.operationId !== validatedRequest.operationId) {
    return fail(INTERNAL_API_INVALID_RESPONSE_CODE, "operationId");
  }

  if (
    validatedResponse.restoreGeneration !==
    validatedRequest.restoreGeneration
  ) {
    return fail(INTERNAL_API_INVALID_RESPONSE_CODE, "restoreGeneration");
  }

  return validatedResponse;
}

export const validateInternalApiResponseAgainstRequest =
  validateInternalApiResponseForRequest;

/** Expose the fixed version check for callers that validate headers first. */
export function validateInternalApiSchemaVersion(
  value: unknown,
): SchemaVersion {
  let version: SchemaVersion;
  try {
    version = parseSchemaVersion(value);
  } catch {
    return fail(INTERNAL_API_INVALID_REQUEST_CODE, "schemaVersion");
  }

  if (
    !SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS.some(
      (supportedVersion) => supportedVersion === version,
    )
  ) {
    return fail(
      INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
      "schemaVersion",
    );
  }

  return version;
}

export function isSupportedInternalApiSchemaVersion(
  value: unknown,
): value is SchemaVersion {
  return value === INTERNAL_API_SCHEMA_VERSION;
}

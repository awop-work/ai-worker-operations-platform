/**
 * Shared identifiers and the wire envelope used by the Browser, Control
 * Server, and Local Runner boundaries.
 *
 * This module deliberately owns only the shape and serialization contract.
 * Operation replay, stale-result handling, and ordering rules belong to the
 * operation validation layer.
 */

export const SHARED_SCHEMA_VERSION = 1 as const;
export const ENVELOPE_SCHEMA_VERSION = SHARED_SCHEMA_VERSION;
export const CURRENT_SCHEMA_VERSION = SHARED_SCHEMA_VERSION;

declare const sharedContractBrand: unique symbol;

type BrandedString<Kind extends string> = string & {
  readonly [sharedContractBrand]: Kind;
};

type BrandedNumber<Kind extends string> = number & {
  readonly [sharedContractBrand]: Kind;
};

export type ProjectId = BrandedString<"ProjectId">;
export type TaskId = BrandedString<"TaskId">;
export type ExecutionId = BrandedString<"ExecutionId">;
export type RunnerId = BrandedString<"RunnerId">;
export type CommandId = BrandedString<"CommandId">;
export type ResultId = BrandedString<"ResultId">;
export type EventId = BrandedString<"EventId">;
export type ArtifactId = BrandedString<"ArtifactId">;

export type OperationId = BrandedString<"OperationId">;
export type PayloadDigest = BrandedString<"PayloadDigest">;
export type SchemaVersion = BrandedNumber<"SchemaVersion">;
export type RestoreGeneration = BrandedNumber<"RestoreGeneration">;

export type SharedEntityId =
  | ProjectId
  | TaskId
  | ExecutionId
  | RunnerId
  | CommandId
  | ResultId
  | EventId
  | ArtifactId;

/** Alias used by callers that refer to domain IDs without an entity prefix. */
export type SharedId = SharedEntityId;

export type ContractField =
  | "projectId"
  | "taskId"
  | "executionId"
  | "runnerId"
  | "commandId"
  | "resultId"
  | "eventId"
  | "artifactId"
  | "schemaVersion"
  | "operationId"
  | "payloadDigest"
  | "restoreGeneration"
  | "payload";

export type SharedContractErrorCode =
  | "INVALID_ENVELOPE"
  | "MISSING_FIELD"
  | "INVALID_FIELD"
  | "INVALID_SERIALIZATION";

/**
 * Validation errors expose only a stable code and field name. They never
 * include the untrusted value that failed validation.
 */
export class SharedContractValidationError extends Error {
  constructor(
    readonly code: SharedContractErrorCode,
    readonly field?: ContractField,
  ) {
    const message =
      code === "MISSING_FIELD" && field !== undefined
        ? `Missing envelope field: ${field}`
        : code === "INVALID_FIELD" && field !== undefined
          ? `Invalid envelope field: ${field}`
          : code === "INVALID_SERIALIZATION"
            ? "Invalid envelope serialization"
            : "Invalid envelope";

    super(message);
    this.name = "SharedContractValidationError";
  }
}

/** Backwards-friendly name for callers that only deal with Envelopes. */
export { SharedContractValidationError as EnvelopeValidationError };

const MAX_OPAQUE_STRING_LENGTH = 512;

function isOpaqueString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_OPAQUE_STRING_LENGTH &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

function parseBrandedString<Kind extends string>(
  value: unknown,
  field: ContractField,
): BrandedString<Kind> {
  if (!isOpaqueString(value)) {
    throw new SharedContractValidationError("INVALID_FIELD", field);
  }

  // The runtime checks above establish the opaque-string invariant. The
  // brand is intentionally introduced at this one trust-boundary helper.
  return value as BrandedString<Kind>;
}

function parseBrandedNumber<Kind extends string>(
  value: unknown,
  field: ContractField,
  minimum: number,
): BrandedNumber<Kind> {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum
  ) {
    throw new SharedContractValidationError("INVALID_FIELD", field);
  }

  // The runtime checks above establish the integer invariant. The brand is
  // intentionally introduced at this one trust-boundary helper.
  return value as BrandedNumber<Kind>;
}

export function isProjectId(value: unknown): value is ProjectId {
  return isOpaqueString(value);
}

export function parseProjectId(value: unknown): ProjectId {
  return parseBrandedString<"ProjectId">(value, "projectId");
}

export function createProjectId(value: string): ProjectId {
  return parseProjectId(value);
}

export function isTaskId(value: unknown): value is TaskId {
  return isOpaqueString(value);
}

export function parseTaskId(value: unknown): TaskId {
  return parseBrandedString<"TaskId">(value, "taskId");
}

export function createTaskId(value: string): TaskId {
  return parseTaskId(value);
}

export function isExecutionId(value: unknown): value is ExecutionId {
  return isOpaqueString(value);
}

export function parseExecutionId(value: unknown): ExecutionId {
  return parseBrandedString<"ExecutionId">(value, "executionId");
}

export function createExecutionId(value: string): ExecutionId {
  return parseExecutionId(value);
}

export function isRunnerId(value: unknown): value is RunnerId {
  return isOpaqueString(value);
}

export function parseRunnerId(value: unknown): RunnerId {
  return parseBrandedString<"RunnerId">(value, "runnerId");
}

export function createRunnerId(value: string): RunnerId {
  return parseRunnerId(value);
}

export function isCommandId(value: unknown): value is CommandId {
  return isOpaqueString(value);
}

export function parseCommandId(value: unknown): CommandId {
  return parseBrandedString<"CommandId">(value, "commandId");
}

export function createCommandId(value: string): CommandId {
  return parseCommandId(value);
}

export function isResultId(value: unknown): value is ResultId {
  return isOpaqueString(value);
}

export function parseResultId(value: unknown): ResultId {
  return parseBrandedString<"ResultId">(value, "resultId");
}

export function createResultId(value: string): ResultId {
  return parseResultId(value);
}

export function isEventId(value: unknown): value is EventId {
  return isOpaqueString(value);
}

export function parseEventId(value: unknown): EventId {
  return parseBrandedString<"EventId">(value, "eventId");
}

export function createEventId(value: string): EventId {
  return parseEventId(value);
}

export function isArtifactId(value: unknown): value is ArtifactId {
  return isOpaqueString(value);
}

export function parseArtifactId(value: unknown): ArtifactId {
  return parseBrandedString<"ArtifactId">(value, "artifactId");
}

export function createArtifactId(value: string): ArtifactId {
  return parseArtifactId(value);
}

export function isOperationId(value: unknown): value is OperationId {
  return isOpaqueString(value);
}

export function parseOperationId(value: unknown): OperationId {
  return parseBrandedString<"OperationId">(value, "operationId");
}

export function createOperationId(value: string): OperationId {
  return parseOperationId(value);
}

export function isPayloadDigest(value: unknown): value is PayloadDigest {
  return (
    isOpaqueString(value) &&
    /^sha256:[0-9a-f]{64}$/u.test(value)
  );
}

export function parsePayloadDigest(value: unknown): PayloadDigest {
  if (!isPayloadDigest(value)) {
    throw new SharedContractValidationError("INVALID_FIELD", "payloadDigest");
  }

  return value;
}

export function createPayloadDigest(value: string): PayloadDigest {
  return parsePayloadDigest(value);
}

export function isSchemaVersion(value: unknown): value is SchemaVersion {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1
  );
}

export function parseSchemaVersion(value: unknown): SchemaVersion {
  return parseBrandedNumber<"SchemaVersion">(value, "schemaVersion", 1);
}

export function createSchemaVersion(value: number): SchemaVersion {
  return parseSchemaVersion(value);
}

export function isRestoreGeneration(
  value: unknown,
): value is RestoreGeneration {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export function parseRestoreGeneration(value: unknown): RestoreGeneration {
  return parseBrandedNumber<"RestoreGeneration">(
    value,
    "restoreGeneration",
    0,
  );
}

export function createRestoreGeneration(value: number): RestoreGeneration {
  return parseRestoreGeneration(value);
}

export type EnvelopeIdentifiers = Readonly<{
  projectId?: ProjectId;
  taskId?: TaskId;
  executionId?: ExecutionId;
  runnerId?: RunnerId;
  commandId?: CommandId;
  resultId?: ResultId;
  eventId?: EventId;
  artifactId?: ArtifactId;
}>;

/**
 * A versioned wire envelope. `operationId` is the mandatory operation
 * identity. Entity IDs are optional context because each future payload type
 * does not necessarily belong to every entity at once.
 */
export type VersionedEnvelope<TPayload> = Readonly<{
  schemaVersion: SchemaVersion;
  operationId: OperationId;
  payloadDigest: PayloadDigest;
  restoreGeneration: RestoreGeneration;
  payload: TPayload;
}> &
  EnvelopeIdentifiers;

export type SharedEnvelope<TPayload> = VersionedEnvelope<TPayload>;
export type Envelope<TPayload> = VersionedEnvelope<TPayload>;

export type CreateEnvelopeInput<TPayload> = Readonly<{
  schemaVersion?: SchemaVersion | number;
  operationId: OperationId | string;
  payloadDigest: PayloadDigest | string;
  restoreGeneration: RestoreGeneration | number;
  payload: TPayload;
}> &
  Partial<{
    projectId: ProjectId | string;
    taskId: TaskId | string;
    executionId: ExecutionId | string;
    runnerId: RunnerId | string;
    commandId: CommandId | string;
    resultId: ResultId | string;
    eventId: EventId | string;
    artifactId: ArtifactId | string;
  }>;

type EnvelopeRecord = Record<string, unknown>;

function isRecord(value: unknown): value is EnvelopeRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(record: EnvelopeRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function requireField(record: EnvelopeRecord, field: ContractField): unknown {
  if (!hasOwn(record, field)) {
    throw new SharedContractValidationError("MISSING_FIELD", field);
  }

  return record[field];
}

function parseOptionalId<Id extends SharedEntityId>(
  record: EnvelopeRecord,
  field: ContractField,
  parser: (value: unknown) => Id,
): Id | undefined {
  return hasOwn(record, field) ? parser(record[field]) : undefined;
}

/**
 * Validate an untrusted decoded value without applying operation ordering or
 * replay rules. Extra fields are ignored so the basic contract can be read by
 * a boundary that only needs the shared fields.
 */
export function validateEnvelope<TPayload = unknown>(
  value: unknown,
): VersionedEnvelope<TPayload> {
  if (!isRecord(value)) {
    throw new SharedContractValidationError("INVALID_ENVELOPE");
  }

  const envelope: {
    schemaVersion: SchemaVersion;
    operationId: OperationId;
    payloadDigest: PayloadDigest;
    restoreGeneration: RestoreGeneration;
    payload: unknown;
    projectId?: ProjectId;
    taskId?: TaskId;
    executionId?: ExecutionId;
    runnerId?: RunnerId;
    commandId?: CommandId;
    resultId?: ResultId;
    eventId?: EventId;
    artifactId?: ArtifactId;
  } = {
    schemaVersion: parseSchemaVersion(
      requireField(value, "schemaVersion"),
    ),
    operationId: parseOperationId(requireField(value, "operationId")),
    payloadDigest: parsePayloadDigest(
      requireField(value, "payloadDigest"),
    ),
    restoreGeneration: parseRestoreGeneration(
      requireField(value, "restoreGeneration"),
    ),
    payload: requireField(value, "payload"),
  };

  if (envelope.payload === undefined) {
    throw new SharedContractValidationError("INVALID_FIELD", "payload");
  }

  const projectId = parseOptionalId(value, "projectId", parseProjectId);
  const taskId = parseOptionalId(value, "taskId", parseTaskId);
  const executionId = parseOptionalId(
    value,
    "executionId",
    parseExecutionId,
  );
  const runnerId = parseOptionalId(value, "runnerId", parseRunnerId);
  const commandId = parseOptionalId(value, "commandId", parseCommandId);
  const resultId = parseOptionalId(value, "resultId", parseResultId);
  const eventId = parseOptionalId(value, "eventId", parseEventId);
  const artifactId = parseOptionalId(
    value,
    "artifactId",
    parseArtifactId,
  );

  if (projectId !== undefined) envelope.projectId = projectId;
  if (taskId !== undefined) envelope.taskId = taskId;
  if (executionId !== undefined) {
    envelope.executionId = executionId;
  }
  if (runnerId !== undefined) envelope.runnerId = runnerId;
  if (commandId !== undefined) envelope.commandId = commandId;
  if (resultId !== undefined) envelope.resultId = resultId;
  if (eventId !== undefined) envelope.eventId = eventId;
  if (artifactId !== undefined) {
    envelope.artifactId = artifactId;
  }

  // Payload remains unknown until the payload-specific contract narrows it.
  return envelope as VersionedEnvelope<TPayload>;
}

export function isEnvelope(
  value: unknown,
): value is VersionedEnvelope<unknown> {
  try {
    validateEnvelope(value);
    return true;
  } catch (error: unknown) {
    if (error instanceof SharedContractValidationError) {
      return false;
    }

    throw error;
  }
}

export function createEnvelope<TPayload>(
  input: CreateEnvelopeInput<TPayload>,
): VersionedEnvelope<TPayload> {
  if (!isRecord(input)) {
    throw new SharedContractValidationError("INVALID_ENVELOPE");
  }

  const envelope: EnvelopeRecord = {
    schemaVersion:
      input.schemaVersion === undefined
        ? SHARED_SCHEMA_VERSION
        : input.schemaVersion,
    operationId: input.operationId,
    payloadDigest: input.payloadDigest,
    restoreGeneration: input.restoreGeneration,
    payload: input.payload,
  };

  const optionalFields: ContractField[] = [
    "projectId",
    "taskId",
    "executionId",
    "runnerId",
    "commandId",
    "resultId",
    "eventId",
    "artifactId",
  ];

  for (const field of optionalFields) {
    if (hasOwn(input, field)) {
      envelope[field] = input[field];
    }
  }

  return validateEnvelope<TPayload>(envelope);
}

export function serializeEnvelope<TPayload>(
  envelope: VersionedEnvelope<TPayload>,
): string {
  const validatedEnvelope = validateEnvelope(envelope);

  try {
    const serialized = JSON.stringify(validatedEnvelope);
    if (serialized === undefined) {
      throw new SharedContractValidationError("INVALID_SERIALIZATION");
    }

    return serialized;
  } catch (error: unknown) {
    if (error instanceof SharedContractValidationError) {
      throw error;
    }

    throw new SharedContractValidationError("INVALID_SERIALIZATION");
  }
}

export function deserializeEnvelope(
  serialized: string,
): VersionedEnvelope<unknown> {
  if (typeof serialized !== "string") {
    throw new SharedContractValidationError("INVALID_SERIALIZATION");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(serialized) as unknown;
  } catch {
    throw new SharedContractValidationError("INVALID_SERIALIZATION");
  }

  return validateEnvelope(decoded);
}

export const parseEnvelope = deserializeEnvelope;

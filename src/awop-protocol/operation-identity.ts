import {
  SHARED_SCHEMA_VERSION,
  createPayloadDigest,
  parseEventId,
  parseOperationId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseResultId,
  validateEnvelope,
  type EventId,
  type OperationId,
  type PayloadDigest,
  type ResultId,
  type RestoreGeneration,
  type SchemaVersion,
  type VersionedEnvelope,
} from "@/src/awop-protocol/contracts";

export const SUPPORTED_SCHEMA_VERSIONS = [
  SHARED_SCHEMA_VERSION,
] as const;

export type OperationIdentity = Readonly<{
  operationId: OperationId;
  payloadDigest: PayloadDigest;
}>;

export type OperationIdentityDecision = "new" | "replay";

export type OperationValidationErrorCode =
  | "INVALID_OPERATION_IDENTITY"
  | "UNSUPPORTED_SCHEMA_VERSION"
  | "STALE_RESTORE_GENERATION"
  | "FUTURE_RESTORE_GENERATION"
  | "OPERATION_PAYLOAD_MISMATCH"
  | "RESULT_EVENT_OPERATION_MISMATCH"
  | "RESULT_EVENT_DUPLICATE"
  | "RESULT_EVENT_OUT_OF_ORDER"
  | "RESULT_EVENT_EXPIRED"
  | "INVALID_RESULT_EVENT"
  | "INVALID_PAYLOAD"
  | "HASH_UNAVAILABLE";

/**
 * Operation validation errors contain only a stable code. In particular,
 * they never include an operation ID, digest, or payload value.
 */
export class OperationValidationError extends Error {
  constructor(readonly code: OperationValidationErrorCode) {
    super(`Operation validation failed: ${code}`);
    this.name = "OperationValidationError";
  }
}

export { OperationValidationError as OperationIdentityValidationError };

export type OperationValidationOptions = Readonly<{
  currentRestoreGeneration: RestoreGeneration | number;
  supportedSchemaVersions?: readonly (SchemaVersion | number)[];
  previous?: unknown;
}>;

function operationError(
  code: OperationValidationErrorCode,
): OperationValidationError {
  return new OperationValidationError(code);
}

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseEnvelopeForOperation(
  value: unknown,
): VersionedEnvelope<unknown> {
  try {
    return validateEnvelope(value);
  } catch {
    throw operationError("INVALID_OPERATION_IDENTITY");
  }
}

async function assertPayloadDigestMatches(
  envelope: VersionedEnvelope<unknown>,
): Promise<void> {
  const computedDigest = await computePayloadDigest(envelope.payload);
  if (computedDigest !== envelope.payloadDigest) {
    throw operationError("OPERATION_PAYLOAD_MISMATCH");
  }
}

export function getOperationIdentity(value: unknown): OperationIdentity {
  if (!isRecord(value)) {
    throw operationError("INVALID_OPERATION_IDENTITY");
  }

  try {
    return {
      operationId: parseOperationId(value.operationId),
      payloadDigest: parsePayloadDigest(value.payloadDigest),
    };
  } catch {
    throw operationError("INVALID_OPERATION_IDENTITY");
  }
}

export function isOperationReplay(
  incoming: unknown,
  previous: unknown,
): boolean {
  const incomingIdentity = getOperationIdentity(incoming);
  const previousIdentity = getOperationIdentity(previous);

  return (
    incomingIdentity.operationId === previousIdentity.operationId &&
    incomingIdentity.payloadDigest === previousIdentity.payloadDigest
  );
}

export function compareOperationIdentity(
  incoming: unknown,
  previous: unknown,
): OperationIdentityDecision {
  const incomingIdentity = getOperationIdentity(incoming);
  const previousIdentity = getOperationIdentity(previous);

  if (incomingIdentity.operationId !== previousIdentity.operationId) {
    return "new";
  }

  if (incomingIdentity.payloadDigest === previousIdentity.payloadDigest) {
    return "replay";
  }

  throw operationError("OPERATION_PAYLOAD_MISMATCH");
}

function isSupportedSchemaVersion(
  version: SchemaVersion,
  supportedVersions: readonly (SchemaVersion | number)[],
): boolean {
  return supportedVersions.some(
    (supportedVersion) => supportedVersion === version,
  );
}

/**
 * Validate an operation Envelope against the current process state.
 *
 * This function does not persist an observation and does not execute a
 * command. A caller can therefore use the returned `replay` decision before
 * deciding whether to return a previously stored result.
 */
export async function validateOperationIdentity(
  incoming: unknown,
  options: OperationValidationOptions,
): Promise<OperationIdentityDecision> {
  const envelope = parseEnvelopeForOperation(incoming);

  let currentRestoreGeneration: RestoreGeneration;
  try {
    currentRestoreGeneration = parseRestoreGeneration(
      options.currentRestoreGeneration,
    );
  } catch {
    throw operationError("INVALID_OPERATION_IDENTITY");
  }

  const supportedVersions =
    options.supportedSchemaVersions ?? SUPPORTED_SCHEMA_VERSIONS;
  if (!isSupportedSchemaVersion(envelope.schemaVersion, supportedVersions)) {
    throw operationError("UNSUPPORTED_SCHEMA_VERSION");
  }

  if (envelope.restoreGeneration < currentRestoreGeneration) {
    throw operationError("STALE_RESTORE_GENERATION");
  }

  if (envelope.restoreGeneration > currentRestoreGeneration) {
    throw operationError("FUTURE_RESTORE_GENERATION");
  }

  await assertPayloadDigestMatches(envelope);

  if (options.previous === undefined || options.previous === null) {
    return "new";
  }

  return compareOperationIdentity(envelope, options.previous);
}

export const validateOperationEnvelope = validateOperationIdentity;

export type ResultEventKind = "result" | "event";
export type ResultEventStatus = "active" | "expired";

export type ResultEventDelivery = Readonly<{
  kind: ResultEventKind;
  id: ResultId | EventId;
  operationId: OperationId;
  sequence: number;
  expiresAt?: number;
  status: ResultEventStatus;
}>;

export type ResultEventDeliveryInput = Readonly<{
  kind: ResultEventKind;
  id?: string;
  resultId?: string;
  eventId?: string;
  operationId: string;
  sequence: number;
  expiresAt?: number;
  status?: ResultEventStatus;
}>;

export type ResultEventState = Readonly<{
  operationId: OperationId;
  nextSequence: number;
  acceptedIds: readonly string[];
  expiresAt?: number;
  status: ResultEventStatus;
}>;

export type ResultEventStateInput = Readonly<{
  operationId: string;
  nextSequence?: number;
  acceptedIds?: readonly string[];
  expiresAt?: number;
  status?: ResultEventStatus;
}>;

function parseSequence(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  return value;
}

function parseOptionalTimestamp(value: unknown): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  return value;
}

function parseStatus(value: unknown): ResultEventStatus {
  if (value === undefined || value === "active") {
    return "active";
  }

  if (value === "expired") {
    return "expired";
  }

  throw operationError("INVALID_RESULT_EVENT");
}

function parseResultEventDelivery(
  value: unknown,
): ResultEventDelivery {
  if (!isRecord(value)) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const kind = value.kind;
  if (kind !== "result" && kind !== "event") {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const idValue =
    value.id ?? (kind === "result" ? value.resultId : value.eventId);
  if (idValue === undefined) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  let id: ResultId | EventId;
  try {
    id = kind === "result" ? parseResultId(idValue) : parseEventId(idValue);
  } catch {
    throw operationError("INVALID_RESULT_EVENT");
  }

  let operationId: OperationId;
  try {
    operationId = parseOperationId(value.operationId);
  } catch {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const expiresAt = parseOptionalTimestamp(value.expiresAt);
  const status = parseStatus(value.status);

  return {
    kind,
    id,
    operationId,
    sequence: parseSequence(value.sequence),
    ...(expiresAt === undefined ? {} : { expiresAt }),
    status,
  };
}

function parseResultEventState(value: unknown): ResultEventState {
  if (!isRecord(value)) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  let operationId: OperationId;
  try {
    operationId = parseOperationId(value.operationId);
  } catch {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const acceptedIds = value.acceptedIds ?? [];
  if (
    !Array.isArray(acceptedIds) ||
    acceptedIds.some((acceptedId) => {
      if (typeof acceptedId !== "string") {
        return true;
      }

      try {
        parseResultId(acceptedId);
        return false;
      } catch {
        return true;
      }
    })
  ) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const expiresAt = parseOptionalTimestamp(value.expiresAt);
  const status = parseStatus(value.status);

  return {
    operationId,
    nextSequence:
      value.nextSequence === undefined ? 0 : parseSequence(value.nextSequence),
    acceptedIds,
    ...(expiresAt === undefined ? {} : { expiresAt }),
    status,
  };
}

function parseNow(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  return value;
}

export function createResultEventState(
  operationId: string,
  options: Readonly<{
    expiresAt?: number;
  }> = {},
): ResultEventState {
  let parsedOperationId: OperationId;
  try {
    parsedOperationId = parseOperationId(operationId);
  } catch {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const expiresAt = parseOptionalTimestamp(options.expiresAt);
  return {
    operationId: parsedOperationId,
    nextSequence: 0,
    acceptedIds: [],
    ...(expiresAt === undefined ? {} : { expiresAt }),
    status: "active",
  };
}

/**
 * Validate one Result/Event delivery without changing the caller-owned
 * state. Sequence zero is the first accepted delivery; gaps and older
 * sequences are both out of order.
 */
export function validateResultEventDelivery(
  input: unknown,
  state: unknown,
  now: number = Date.now(),
): ResultEventDelivery {
  const delivery = parseResultEventDelivery(input);
  const currentState = parseResultEventState(state);
  const currentTime = parseNow(now);

  if (
    currentState.status === "expired" ||
    delivery.status === "expired" ||
    (currentState.expiresAt !== undefined &&
      currentTime >= currentState.expiresAt) ||
    (delivery.expiresAt !== undefined && currentTime >= delivery.expiresAt)
  ) {
    throw operationError("RESULT_EVENT_EXPIRED");
  }

  if (delivery.operationId !== currentState.operationId) {
    throw operationError("RESULT_EVENT_OPERATION_MISMATCH");
  }

  if (currentState.acceptedIds.includes(delivery.id)) {
    throw operationError("RESULT_EVENT_DUPLICATE");
  }

  if (delivery.sequence !== currentState.nextSequence) {
    throw operationError("RESULT_EVENT_OUT_OF_ORDER");
  }

  return delivery;
}

export function recordResultEventDelivery(
  input: unknown,
  state: unknown,
  now: number = Date.now(),
): ResultEventState {
  const currentState = parseResultEventState(state);
  const delivery = validateResultEventDelivery(input, currentState, now);

  if (delivery.sequence === Number.MAX_SAFE_INTEGER) {
    throw operationError("INVALID_RESULT_EVENT");
  }

  const expiresAt = currentState.expiresAt ?? delivery.expiresAt;
  return {
    operationId: currentState.operationId,
    nextSequence: delivery.sequence + 1,
    acceptedIds: [...currentState.acceptedIds, delivery.id],
    ...(expiresAt === undefined ? {} : { expiresAt }),
    status: "active",
  };
}

export const validateResultEvent = validateResultEventDelivery;
export const acceptResultEvent = recordResultEventDelivery;

/**
 * Compute a SHA-256 digest with the platform Web Crypto API. The payload is
 * serialized only for hashing; the returned error never contains it.
 */
export async function computePayloadDigest(
  payload: unknown,
): Promise<PayloadDigest> {
  let serializedPayload: string;
  try {
    const serialized = JSON.stringify(payload);
    if (serialized === undefined) {
      throw new Error("not serializable");
    }
    serializedPayload = serialized;
  } catch {
    throw operationError("INVALID_PAYLOAD");
  }

  const subtleCrypto = globalThis.crypto?.subtle;
  if (subtleCrypto === undefined) {
    throw operationError("HASH_UNAVAILABLE");
  }

  try {
    const digest = await subtleCrypto.digest(
      "SHA-256",
      new TextEncoder().encode(serializedPayload),
    );
    const hexadecimalDigest = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    return createPayloadDigest(`sha256:${hexadecimalDigest}`);
  } catch {
    throw operationError("HASH_UNAVAILABLE");
  }
}

export const hashPayload = computePayloadDigest;

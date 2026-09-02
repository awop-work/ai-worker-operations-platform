import { randomUUID } from "node:crypto";

import {
  parseServerIssuedRunnerBinding,
  type RunnerCredentialBinding,
} from "./credential-contract.js";
import type {
  CredentialAuthorityDecision,
  CredentialAuthorityInput,
  CredentialAuthorityReplacementInput,
  CredentialAuthorityRevocationFinalizeInput,
  CredentialAuthorityRotationTerminalInput,
  CredentialLifecycleAuthority,
  CredentialRotationPhase,
} from "./credential-lifecycle.js";
import {
  parseCanonicalControlServerOrigin,
} from "./pairing-client.js";
import {
  SHARED_SCHEMA_VERSION,
  createEnvelope,
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseSchemaVersion,
  parseTaskId,
  parseExecutionId,
  validateEnvelope,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type SchemaVersion,
  type TaskId,
  type VersionedEnvelope,
} from "@/src/shared/contracts.js";
import {
  computePayloadDigest,
  OperationValidationError,
  validateOperationIdentity,
} from "@/src/shared/operation-identity.js";

/** C0 is an adapter boundary; the actual HTTPS/WSS implementation is injected. */
export const RUNNER_TRANSPORT_PROTOCOLS = ["https", "wss"] as const;
export type RunnerTransportProtocol =
  (typeof RUNNER_TRANSPORT_PROTOCOLS)[number];

export const RUNNER_TRANSPORT_MESSAGE_KINDS = [
  "command",
  "result",
  "event",
  "artifact",
  "git-operation-report",
  "heartbeat",
] as const;
export type RunnerTransportMessageKind =
  (typeof RUNNER_TRANSPORT_MESSAGE_KINDS)[number];

export const RUNNER_TRANSPORT_ERROR_CODES = [
  "INVALID_TRANSPORT_INPUT",
  "INVALID_CONTROL_SERVER_ORIGIN",
  "UNSUPPORTED_PROTOCOL",
  "TRANSPORT_DEPENDENCY_UNAVAILABLE",
  "AUTHENTICATION_REJECTED",
  "CREDENTIAL_UNAVAILABLE",
  "PROJECT_SCOPE_DENIED",
  "UNSUPPORTED_SCHEMA_VERSION",
  "TRANSPORT_CONNECT_FAILED",
  "INVALID_SESSION_ID",
  "SESSION_NOT_CONNECTED",
  "STALE_SESSION",
  "RESTORE_GENERATION_MISMATCH",
  "INVALID_MESSAGE",
  "INVALID_ENVELOPE",
  "TRANSPORT_SEND_FAILED",
] as const;
export type RunnerTransportErrorCode =
  (typeof RUNNER_TRANSPORT_ERROR_CODES)[number];

export type RunnerTransportErrorField =
  | "controlServerOrigin"
  | "protocol"
  | "supportedSchemaVersions"
  | "restoreGeneration"
  | "sessionId"
  | "schemaVersion"
  | "message"
  | "scope";

const RUNNER_TRANSPORT_ERROR_MESSAGES: Readonly<
  Record<RunnerTransportErrorCode, string>
> = {
  INVALID_TRANSPORT_INPUT: "Runner transport input is invalid.",
  INVALID_CONTROL_SERVER_ORIGIN:
    "Runner control server origin is invalid.",
  UNSUPPORTED_PROTOCOL: "Runner transport protocol is unsupported.",
  TRANSPORT_DEPENDENCY_UNAVAILABLE:
    "Runner transport dependency is unavailable.",
  AUTHENTICATION_REJECTED: "Runner transport authentication was rejected.",
  CREDENTIAL_UNAVAILABLE: "Runner credential is unavailable.",
  PROJECT_SCOPE_DENIED: "Runner Project scope was denied.",
  UNSUPPORTED_SCHEMA_VERSION: "Runner transport schema version is unsupported.",
  TRANSPORT_CONNECT_FAILED: "Runner transport connection failed.",
  INVALID_SESSION_ID: "Runner session ID is invalid.",
  SESSION_NOT_CONNECTED: "Runner transport session is not connected.",
  STALE_SESSION: "Runner transport session is stale.",
  RESTORE_GENERATION_MISMATCH:
    "Runner transport restore generation does not match.",
  INVALID_MESSAGE: "Runner transport message is invalid.",
  INVALID_ENVELOPE: "Runner transport envelope is invalid.",
  TRANSPORT_SEND_FAILED: "Runner transport send failed.",
};

/** Errors expose only fixed codes and field names; untrusted values stay local. */
export class RunnerTransportError extends Error {
  constructor(
    readonly code: RunnerTransportErrorCode,
    readonly field?: RunnerTransportErrorField,
  ) {
    super(RUNNER_TRANSPORT_ERROR_MESSAGES[code]);
    this.name = "RunnerTransportError";
  }
}

export { RunnerTransportError as RunnerTransportValidationError };

export type RunnerSessionId = string;

export type RunnerSession = Readonly<{
  runnerId: RunnerId;
  sessionId: RunnerSessionId;
  protocol: RunnerTransportProtocol;
  schemaVersion: SchemaVersion;
  restoreGeneration: RestoreGeneration;
}>;

export type RunnerTransportScope = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  operationKey: string;
  record: unknown;
}>;

export type RunnerTransportMessage = Readonly<{
  sessionId: RunnerSessionId;
  kind: RunnerTransportMessageKind;
  envelope: VersionedEnvelope<unknown>;
  scope?: RunnerTransportScope;
}>;

export type RunnerTransportMessageInput = Readonly<{
  sessionId: unknown;
  kind: unknown;
  envelope: unknown;
  scope?: unknown;
}>;

/** The lease is carried by the existing lightweight heartbeat message kind. */
export const RUNNER_TRANSPORT_LEASE_OPERATION_KEY = "LEASE" as const;

export type RunnerTransportLeaseInput = Readonly<{
  projectId: unknown;
  repositoryId: unknown;
  taskId: unknown;
  executionId: unknown;
}>;

export type RunnerTransportLease = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  executionId: ExecutionId;
}>;

export type RunnerTransportAcceptedMessage = Readonly<{
  outcome: "ACCEPTED";
  direction: "INBOUND" | "OUTBOUND";
  sessionId: RunnerSessionId;
  kind: RunnerTransportMessageKind;
  envelope: VersionedEnvelope<unknown>;
  scope?: RunnerTransportScope;
}>;

export type RunnerTransportConnectRequest = Readonly<{
  protocol: RunnerTransportProtocol;
  controlServerOrigin: string;
  runnerId: RunnerId;
  sessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
  supportedSchemaVersions: readonly SchemaVersion[];
  previousSessionId?: RunnerSessionId;
}>;

export interface RunnerTransportChannel {
  /** The adapter serializes this already-validated frame onto HTTPS or WSS. */
  send(message: RunnerTransportMessage): void | Promise<void>;
  close(): void | Promise<void>;
}

export type RunnerTransportConnectResponse = Readonly<{
  channel: RunnerTransportChannel;
  schemaVersion: SchemaVersion | number;
  /** Opaque server-authenticated capability consumed only by Project Scope. */
  principal: unknown;
}>;

export interface RunnerTransportConnector {
  connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse>;
}

/**
 * Authority calls are deliberately one injected async boundary. C0 does not
 * choose an HTTP header, WSS frame, or credential transport format here; the
 * concrete wire client owns that mapping.
 */
export const RUNNER_TRANSPORT_AUTHORITY_OPERATIONS = [
  "inspect",
  "verifyReplacement",
  "finalizeCredentialRevocation",
  "abortCredentialRotation",
  "resolveCredentialRotation",
] as const;
export type RunnerTransportAuthorityOperation =
  (typeof RUNNER_TRANSPORT_AUTHORITY_OPERATIONS)[number];

export type RunnerTransportAuthorityRequest = Readonly<{
  protocol: RunnerTransportProtocol;
  controlServerOrigin: string;
  runnerId: RunnerId;
  operation: RunnerTransportAuthorityOperation;
  /** Non-secret idempotency key generated by this adapter. */
  requestId: string;
  /** Operation-specific D2 input; credential values are transient only. */
  input: unknown;
}>;

export interface RunnerTransportAuthorityClient {
  request(
    input: RunnerTransportAuthorityRequest,
    signal?: AbortSignal,
  ): Promise<unknown>;
}

export type RunnerTransportRotationStatus =
  | "ACTIVE"
  | "FINALIZED"
  | "ABORTED"
  | "RESOLVED";

/**
 * Only transaction identifiers and binding context cross this journal
 * boundary. Credential plaintext and replacement metadata are intentionally
 * absent from the record shape.
 */
export type RunnerTransportRotationRecord = Readonly<{
  runnerId: RunnerId;
  controlServerOrigin: string;
  rotationHandle: string;
  phase: CredentialRotationPhase;
  restoreGeneration: RestoreGeneration;
  status: RunnerTransportRotationStatus;
  verifyRequestId: string;
  finalizeRequestId: string;
  abortRequestId: string;
  resolveRequestId: string;
}>;

/**
 * Server-backed persistence is injected at this boundary. The in-memory
 * implementation is useful for a process-local contract test; production
 * composition supplies the durable Server transaction store.
 */
export interface RunnerTransportRotationStore {
  readActive(runnerId: RunnerId): RunnerTransportRotationRecord | undefined;
  read(
    runnerId: RunnerId,
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined;
  /** Implementations must preserve one ACTIVE handle per Runner atomically. */
  write(record: RunnerTransportRotationRecord): void;
}

export class InMemoryRunnerTransportRotationStore
  implements RunnerTransportRotationStore
{
  readonly #records = new Map<
    RunnerId,
    Map<string, RunnerTransportRotationRecord>
  >();

  readActive(runnerId: RunnerId): RunnerTransportRotationRecord | undefined {
    const records = this.#records.get(runnerId);
    if (records === undefined) return undefined;
    for (const record of records.values()) {
      if (record.status === "ACTIVE") return record;
    }
    return undefined;
  }

  read(
    runnerId: RunnerId,
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined {
    return this.#records.get(runnerId)?.get(rotationHandle);
  }

  write(record: RunnerTransportRotationRecord): void {
    const existingRecords = this.#records.get(record.runnerId);
    if (record.status === "ACTIVE" && existingRecords !== undefined) {
      for (const existing of existingRecords.values()) {
        if (
          existing.status === "ACTIVE" &&
          existing.rotationHandle !== record.rotationHandle
        ) {
          throw new Error("Conflicting active rotation fixture.");
        }
      }
    }
    const records =
      existingRecords ?? new Map<string, RunnerTransportRotationRecord>();
    if (existingRecords === undefined) {
      this.#records.set(record.runnerId, records);
    }
    records.set(record.rotationHandle, Object.freeze({ ...record }));
  }
}

export type RunnerTransportAuthorityAdapterOptions = Readonly<{
  /** Server-issued binding, never a client-supplied Runner identity. */
  binding: unknown;
  controlServerOrigin: unknown;
  protocol: unknown;
  /** Concrete HTTPS/WSS authority client supplied by composition. */
  client?: unknown;
  authorityClient?: unknown;
  /** Required finite deadline; no unapproved default is introduced. */
  networkDeadlineMs?: unknown;
  authorityDeadlineMs?: unknown;
  timeoutMs?: unknown;
  rotationStore?: unknown;
  rotationJournal?: unknown;
}>;

/** Structural form of the existing C0/D2 credential authorization Port. */
export interface RunnerTransportCredentialGate {
  readonly runnerId: RunnerId;
  inspect(
    restoreGeneration: unknown,
  ): Promise<unknown>;
  authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown>;
}

/** Structural form of the existing Control Server Runner Project Scope Port. */
export interface RunnerTransportProjectScopeAuthorizationPort {
  authorize(value: unknown): Promise<unknown>;
}

export type RunnerTransportRestoreGenerationSource =
  | unknown
  | (() => unknown | Promise<unknown>);

export type RunnerTransportSessionOptions = Readonly<{
  controlServerOrigin: unknown;
  protocol: unknown;
  supportedSchemaVersions?: readonly (SchemaVersion | number)[];
  restoreGeneration?: RunnerTransportRestoreGenerationSource;
  getRestoreGeneration?: () => unknown | Promise<unknown>;
  credentialLifecycle: unknown;
  projectScopeAuthorization: unknown;
  connector: unknown;
  createSessionId?: () => string;
}>;

export type RunnerTransportConnectionResult = Readonly<{
  outcome: "CONNECTED";
  session: RunnerSession;
  runnerId: RunnerId;
  sessionId: RunnerSessionId;
  protocol: RunnerTransportProtocol;
  schemaVersion: SchemaVersion;
  restoreGeneration: RestoreGeneration;
}>;

export type RunnerTransportSessionChangeListener = (
  session: RunnerSession | undefined,
) => void;

type InputRecord = Record<string, unknown>;

type ParsedMessage = RunnerTransportMessage;

type ActiveSession = Readonly<{
  session: RunnerSession;
  channel: RunnerTransportChannel;
  principal: unknown;
}>;

const MESSAGE_KIND_SET = new Set<string>(RUNNER_TRANSPORT_MESSAGE_KINDS);
const PROTECTED_OPERATION_FOR_KIND: Readonly<
  Partial<Record<RunnerTransportMessageKind, string>>
> = {
  command: "TASK",
  result: "RESULT",
  event: "EVENT",
  artifact: "ARTIFACT",
  "git-operation-report": "GIT_OPERATION_REPORT",
};

function isPlainRecord(value: unknown): value is InputRecord {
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

function hasOwnDataProperty(value: InputRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readOwnValue(value: InputRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOnlyKeys(
  value: InputRecord,
  allowedFields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return keys.every(
    (key) =>
      typeof key === "string" &&
      allowedFields.includes(key) &&
      hasOwnDataProperty(value, key),
  );
}

function isSafeOpaqueString(value: unknown, maximumLength = 512): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maximumLength &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

const AUTHORITY_STATUS_SET = new Set<string>([
  "CURRENT",
  "REVOKED",
  "RUNNER_DELETED",
  "PROJECT_PERMISSION_LOST",
  "GENERATION_MISMATCH",
]);
const ROTATION_PHASE_SET = new Set<string>([
  "PREPARED",
  "PENDING_FINALIZE",
]);
const ROTATION_STATUS_SET = new Set<string>([
  "ACTIVE",
  "FINALIZED",
  "ABORTED",
  "RESOLVED",
]);

function authorityUnavailable(): RunnerTransportError {
  return new RunnerTransportError("CREDENTIAL_UNAVAILABLE");
}

function invalidAuthorityInput(): never {
  throw new RunnerTransportError("INVALID_TRANSPORT_INPUT", "message");
}

function parseAuthorityBinding(value: unknown): RunnerCredentialBinding {
  if (!isPlainRecord(value)) {
    throw new RunnerTransportError("AUTHENTICATION_REJECTED");
  }

  const runnerId = readOwnValue(value, "runnerId");
  const ownerUserId = readOwnValue(value, "ownerUserId");
  const canonicalOrigin = readOwnValue(
    value,
    "canonicalControlServerOrigin",
  );
  const controlServerOrigin = readOwnValue(value, "controlServerOrigin");
  try {
    return parseServerIssuedRunnerBinding({
      status: "registered",
      runnerId,
      ownerUserId,
      controlServerOrigin:
        canonicalOrigin === undefined ? controlServerOrigin : canonicalOrigin,
    });
  } catch {
    throw new RunnerTransportError("AUTHENTICATION_REJECTED");
  }
}

function bindingsMatch(
  left: RunnerCredentialBinding,
  right: RunnerCredentialBinding,
): boolean {
  return (
    left.runnerId === right.runnerId &&
    left.ownerUserId === right.ownerUserId &&
    left.canonicalControlServerOrigin === right.canonicalControlServerOrigin
  );
}

function parseAuthorityInputRecord(
  value: unknown,
  fields: readonly string[],
): InputRecord {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, fields) ||
    fields.some((field) => !hasOwnDataProperty(value, field))
  ) {
    return invalidAuthorityInput();
  }
  return value;
}

function parseTransientCredential(
  value: unknown,
  required: boolean,
): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || value.length === 0) {
    return invalidAuthorityInput();
  }
  return value;
}

function parseAuthorityGeneration(value: unknown): RestoreGeneration {
  try {
    return parseRestoreGeneration(value);
  } catch {
    return invalidAuthorityInput();
  }
}

function parseInspectAuthorityInput(value: unknown): CredentialAuthorityInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "credential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    credential: parseTransientCredential(
      readOwnValue(record, "credential"),
      false,
    ),
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseReplacementAuthorityInput(
  value: unknown,
): CredentialAuthorityReplacementInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "currentCredential",
    "replacementCredential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    currentCredential: parseTransientCredential(
      readOwnValue(record, "currentCredential"),
      false,
    ),
    replacementCredential: parseTransientCredential(
      readOwnValue(record, "replacementCredential"),
      true,
    ) as string,
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseFinalizeAuthorityInput(
  value: unknown,
): CredentialAuthorityRevocationFinalizeInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "rotationHandle",
    "currentCredential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    rotationHandle: parseRotationHandle(
      readOwnValue(record, "rotationHandle"),
    ),
    currentCredential: parseTransientCredential(
      readOwnValue(record, "currentCredential"),
      true,
    ) as string,
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseTerminalAuthorityInput(
  value: unknown,
): CredentialAuthorityRotationTerminalInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "rotationHandle",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    rotationHandle: parseRotationHandle(
      readOwnValue(record, "rotationHandle"),
    ),
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseRotationHandle(value: unknown): string {
  if (!isSafeOpaqueString(value)) return invalidAuthorityInput();
  return value;
}

function parseAuthorityDecision(
  value: unknown,
  operation: RunnerTransportAuthorityOperation,
  credentials: readonly (string | undefined)[],
): CredentialAuthorityDecision {
  if (!isPlainRecord(value)) throw authorityUnavailable();
  const fields = ["status", "metadata", "rotationHandle", "phase"];
  if (!hasOnlyKeys(value, fields) || !hasOwnDataProperty(value, "status")) {
    throw authorityUnavailable();
  }

  const status = readOwnValue(value, "status");
  if (typeof status !== "string" || !AUTHORITY_STATUS_SET.has(status)) {
    throw authorityUnavailable();
  }

  const rawHandle = readOwnValue(value, "rotationHandle");
  const rawPhase = readOwnValue(value, "phase");
  const hasHandle = hasOwnDataProperty(value, "rotationHandle");
  const hasPhase = hasOwnDataProperty(value, "phase");
  if (hasHandle !== hasPhase) throw authorityUnavailable();

  let rotationHandle: string | undefined;
  let phase: CredentialRotationPhase | undefined;
  if (hasHandle) {
    try {
      rotationHandle = parseRotationHandle(rawHandle);
    } catch {
      throw authorityUnavailable();
    }
    if (typeof rawPhase !== "string" || !ROTATION_PHASE_SET.has(rawPhase)) {
      throw authorityUnavailable();
    }
    phase = rawPhase as CredentialRotationPhase;
    if (credentials.some((credential) => credential === rotationHandle)) {
      throw authorityUnavailable();
    }
  }

  const hasMetadata = hasOwnDataProperty(value, "metadata");
  const metadata = hasMetadata ? readOwnValue(value, "metadata") : undefined;
  if (
    status === "CURRENT" &&
    (operation === "verifyReplacement" ||
      credentials.some((credential) => credential !== undefined)) &&
    metadata === undefined
  ) {
    throw authorityUnavailable();
  }
  if (
    operation === "verifyReplacement" &&
    status === "CURRENT" &&
    rotationHandle === undefined
  ) {
    throw authorityUnavailable();
  }

  return Object.freeze({
    status: status as CredentialAuthorityDecision["status"],
    ...(hasMetadata ? { metadata } : {}),
    ...(rotationHandle === undefined ? {} : { rotationHandle, phase }),
  });
}

function parseRotationRecord(value: unknown): RunnerTransportRotationRecord {
  if (!isPlainRecord(value)) throw authorityUnavailable();
  const fields = [
    "runnerId",
    "controlServerOrigin",
    "rotationHandle",
    "phase",
    "restoreGeneration",
    "status",
    "verifyRequestId",
    "finalizeRequestId",
    "abortRequestId",
    "resolveRequestId",
  ];
  if (
    !hasOnlyKeys(value, fields) ||
    fields.some((field) => !hasOwnDataProperty(value, field))
  ) {
    throw authorityUnavailable();
  }

  let runnerId: RunnerId;
  try {
    runnerId = parseRunnerId(readOwnValue(value, "runnerId"));
  } catch {
    throw authorityUnavailable();
  }
  const controlServerOrigin = readOwnValue(value, "controlServerOrigin");
  const rotationHandle = readOwnValue(value, "rotationHandle");
  const phase = readOwnValue(value, "phase");
  const status = readOwnValue(value, "status");
  if (
    typeof controlServerOrigin !== "string" ||
    typeof rotationHandle !== "string" ||
    !isSafeOpaqueString(rotationHandle) ||
    typeof phase !== "string" ||
    !ROTATION_PHASE_SET.has(phase) ||
    typeof status !== "string" ||
    !ROTATION_STATUS_SET.has(status)
  ) {
    throw authorityUnavailable();
  }
  let canonicalOrigin: string;
  let restoreGeneration: RestoreGeneration;
  try {
    canonicalOrigin = parseOrigin(controlServerOrigin);
    restoreGeneration = parseRestoreGeneration(
      readOwnValue(value, "restoreGeneration"),
    );
  } catch {
    throw authorityUnavailable();
  }

  const replayIds: Record<string, string> = {};
  for (const field of [
    "verifyRequestId",
    "finalizeRequestId",
    "abortRequestId",
    "resolveRequestId",
  ]) {
    const requestId = readOwnValue(value, field);
    if (!isSafeOpaqueString(requestId, 256)) throw authorityUnavailable();
    replayIds[field] = requestId;
  }

  return Object.freeze({
    runnerId,
    controlServerOrigin: canonicalOrigin,
    rotationHandle,
    phase: phase as CredentialRotationPhase,
    restoreGeneration,
    status: status as RunnerTransportRotationStatus,
    verifyRequestId: replayIds.verifyRequestId as string,
    finalizeRequestId: replayIds.finalizeRequestId as string,
    abortRequestId: replayIds.abortRequestId as string,
    resolveRequestId: replayIds.resolveRequestId as string,
  });
}

function parseAuthorityDeadline(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
  }
  return value;
}

function isAuthorityClient(
  value: unknown,
): value is RunnerTransportAuthorityClient {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "request") === "function";
  } catch {
    return false;
  }
}

function isRotationStore(
  value: unknown,
): value is RunnerTransportRotationStore {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "readActive") === "function" &&
      typeof Reflect.get(value, "read") === "function" &&
      typeof Reflect.get(value, "write") === "function"
    );
  } catch {
    return false;
  }
}

function parseProtocol(value: unknown): RunnerTransportProtocol {
  if (value === "https" || value === "wss") return value;
  throw new RunnerTransportError("UNSUPPORTED_PROTOCOL", "protocol");
}

function parseOrigin(value: unknown): string {
  let origin: string;
  try {
    origin = parseCanonicalControlServerOrigin(value);
  } catch {
    throw new RunnerTransportError(
      "INVALID_CONTROL_SERVER_ORIGIN",
      "controlServerOrigin",
    );
  }

  if (!origin.startsWith("https://")) {
    throw new RunnerTransportError(
      "INVALID_CONTROL_SERVER_ORIGIN",
      "controlServerOrigin",
    );
  }
  return origin;
}

function parseSupportedSchemaVersions(
  value: readonly (SchemaVersion | number)[] | undefined,
): readonly SchemaVersion[] {
  const values = value ?? [SHARED_SCHEMA_VERSION];
  if (!Array.isArray(values) || values.length === 0) {
    throw new RunnerTransportError(
      "INVALID_TRANSPORT_INPUT",
      "supportedSchemaVersions",
    );
  }

  const parsed: SchemaVersion[] = [];
  for (const version of values) {
    let parsedVersion: SchemaVersion;
    try {
      parsedVersion = parseSchemaVersion(version);
    } catch {
      throw new RunnerTransportError(
        "INVALID_TRANSPORT_INPUT",
        "supportedSchemaVersions",
      );
    }
    if (parsed.includes(parsedVersion)) {
      throw new RunnerTransportError(
        "INVALID_TRANSPORT_INPUT",
        "supportedSchemaVersions",
      );
    }
    parsed.push(parsedVersion);
  }

  return Object.freeze(parsed);
}

function parseSessionId(value: unknown): RunnerSessionId {
  if (!isSafeOpaqueString(value, 256)) {
    throw new RunnerTransportError("INVALID_SESSION_ID", "sessionId");
  }
  return value;
}

function parseMessageKind(value: unknown): RunnerTransportMessageKind {
  if (typeof value === "string" && MESSAGE_KIND_SET.has(value)) {
    return value as RunnerTransportMessageKind;
  }
  throw new RunnerTransportError("INVALID_MESSAGE", "message");
}

function parseScope(value: unknown): RunnerTransportScope {
  if (!isPlainRecord(value)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }
  const fields = ["projectId", "repositoryId", "operationKey", "record"];
  if (!hasOnlyKeys(value, fields) || fields.some((field) => !hasOwnDataProperty(value, field))) {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(readOwnValue(value, "projectId"));
  } catch {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }

  const repositoryId = readOwnValue(value, "repositoryId");
  const operationKey = readOwnValue(value, "operationKey");
  const record = readOwnValue(value, "record");
  if (
    !isSafeOpaqueString(repositoryId) ||
    !isSafeOpaqueString(operationKey) ||
    record === undefined
  ) {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }

  return Object.freeze({ projectId, repositoryId, operationKey, record });
}

function parseLeaseInput(value: unknown): RunnerTransportLease {
  const fields = ["projectId", "repositoryId", "taskId", "executionId"];
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, fields) ||
    fields.some((field) => !hasOwnDataProperty(value, field))
  ) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  let projectId: ProjectId;
  let taskId: TaskId;
  let executionId: ExecutionId;
  try {
    projectId = parseProjectId(readOwnValue(value, "projectId"));
    taskId = parseTaskId(readOwnValue(value, "taskId"));
    executionId = parseExecutionId(readOwnValue(value, "executionId"));
  } catch {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  const repositoryId = readOwnValue(value, "repositoryId");
  if (!isSafeOpaqueString(repositoryId)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  return Object.freeze({ projectId, repositoryId, taskId, executionId });
}

function parseEnvelope(value: unknown): VersionedEnvelope<unknown> {
  try {
    return validateEnvelope(value);
  } catch {
    throw new RunnerTransportError("INVALID_ENVELOPE", "message");
  }
}

function requiredEnvelopeIdentifierPresent(
  kind: RunnerTransportMessageKind,
  envelope: VersionedEnvelope<unknown>,
): boolean {
  switch (kind) {
    case "command":
      return envelope.commandId !== undefined;
    case "result":
      return envelope.resultId !== undefined;
    case "event":
      return envelope.eventId !== undefined;
    case "artifact":
      return envelope.artifactId !== undefined;
    case "git-operation-report":
    case "heartbeat":
      return true;
  }
}

function parseMessage(value: unknown): ParsedMessage {
  if (!isPlainRecord(value)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
  if (
    !hasOnlyKeys(value, ["sessionId", "kind", "envelope", "scope"]) ||
    !hasOwnDataProperty(value, "sessionId") ||
    !hasOwnDataProperty(value, "kind") ||
    !hasOwnDataProperty(value, "envelope")
  ) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  const sessionId = parseSessionId(readOwnValue(value, "sessionId"));
  const kind = parseMessageKind(readOwnValue(value, "kind"));
  const envelope = parseEnvelope(readOwnValue(value, "envelope"));
  if (!requiredEnvelopeIdentifierPresent(kind, envelope)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  const hasScope = hasOwnDataProperty(value, "scope");
  if (kind === "heartbeat") {
    if (hasScope) {
      throw new RunnerTransportError("INVALID_MESSAGE", "scope");
    }
    return Object.freeze({ sessionId, kind, envelope });
  }

  if (!hasScope) {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }
  const scope = parseScope(readOwnValue(value, "scope"));
  if (envelope.projectId !== undefined && envelope.projectId !== scope.projectId) {
    throw new RunnerTransportError("PROJECT_SCOPE_DENIED", "scope");
  }

  return Object.freeze({ sessionId, kind, envelope, scope });
}

type HeartbeatEnvelopeIdentifiers = Readonly<
  Partial<{
    projectId: ProjectId;
    taskId: TaskId;
    executionId: ExecutionId;
  }>
>;

async function createHeartbeatMessage(
  session: RunnerSession,
  payload: unknown,
  identifiers: HeartbeatEnvelopeIdentifiers = {},
): Promise<RunnerTransportMessage> {
  let operationId: string;
  try {
    operationId = randomUUID();
    if (!isSafeOpaqueString(operationId, 256)) {
      throw new Error("operation id is invalid");
    }
  } catch {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  try {
    const payloadDigest = await computePayloadDigest(payload);
    const envelope = createEnvelope({
      operationId,
      payloadDigest,
      restoreGeneration: session.restoreGeneration,
      runnerId: session.runnerId,
      ...identifiers,
      payload,
    });
    return Object.freeze({
      sessionId: session.sessionId,
      kind: "heartbeat" as const,
      envelope,
    });
  } catch {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
}

function isCredentialGate(value: unknown): value is RunnerTransportCredentialGate {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      parseRunnerId(Reflect.get(value, "runnerId")) !== undefined &&
      typeof Reflect.get(value, "inspect") === "function" &&
      typeof Reflect.get(value, "authorizeOperation") === "function"
    );
  } catch {
    return false;
  }
}

function isProjectScopePort(
  value: unknown,
): value is RunnerTransportProjectScopeAuthorizationPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "authorize") === "function";
  } catch {
    return false;
  }
}

function isConnector(value: unknown): value is RunnerTransportConnector {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "connect") === "function";
  } catch {
    return false;
  }
}

function isChannel(value: unknown): value is RunnerTransportChannel {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "send") === "function" &&
      typeof Reflect.get(value, "close") === "function"
    );
  } catch {
    return false;
  }
}

function isConnectResponse(value: unknown): value is RunnerTransportConnectResponse {
  if (!isPlainRecord(value)) return false;
  if (
    !hasOnlyKeys(value, ["channel", "schemaVersion", "principal"]) ||
    !hasOwnDataProperty(value, "channel") ||
    !hasOwnDataProperty(value, "schemaVersion") ||
    !hasOwnDataProperty(value, "principal")
  ) {
    return false;
  }
  return (
    isChannel(readOwnValue(value, "channel")) &&
    readOwnValue(value, "principal") !== undefined
  );
}

function closeCandidateChannel(value: unknown): void {
  if (!isPlainRecord(value)) return;
  const channel = readOwnValue(value, "channel");
  if (isChannel(channel)) closeChannel(channel);
}

function isAvailableCredentialDecision(
  value: unknown,
  runnerId: RunnerId,
): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      Reflect.get(value, "status") === "AVAILABLE" &&
      parseRunnerId(Reflect.get(value, "runnerId")) === runnerId &&
      Reflect.get(value, "reauthenticationRequired") !== true
    );
  } catch {
    return false;
  }
}

function isAllowedProjectDecision(value: unknown, scope: RunnerTransportScope, session: RunnerSession): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    if (Reflect.get(value, "outcome") !== "ALLOWED") return false;

    const decisionProjectId = Reflect.get(value, "recordProjectId");
    if (decisionProjectId !== undefined && decisionProjectId !== scope.projectId) {
      return false;
    }
    const decisionOperation = Reflect.get(value, "operationKey");
    if (decisionOperation !== undefined && decisionOperation !== scope.operationKey) {
      return false;
    }
    const decisionGeneration = Reflect.get(value, "restoreGeneration");
    return decisionGeneration === undefined || decisionGeneration === session.restoreGeneration;
  } catch {
    return false;
  }
}

function closeChannel(channel: RunnerTransportChannel): void {
  try {
    const result = channel.close();
    if (result !== undefined) {
      void Promise.resolve(result).catch(() => undefined);
    }
  } catch {
    // Closing a stale channel is best effort; the session is already invalid.
  }
}

function parseAuthorityMutationResult(value: unknown): boolean {
  if (value === true || value === false) return value;
  throw authorityUnavailable();
}

type ParsedAuthorityRotation = Readonly<{
  rotationHandle: string;
  phase: CredentialRotationPhase;
}>;

function readDecisionRotation(
  decision: CredentialAuthorityDecision,
): ParsedAuthorityRotation | undefined {
  if (decision.rotationHandle === undefined && decision.phase === undefined) {
    return undefined;
  }
  if (
    typeof decision.rotationHandle !== "string" ||
    (decision.phase !== "PREPARED" && decision.phase !== "PENDING_FINALIZE")
  ) {
    throw authorityUnavailable();
  }
  return {
    rotationHandle: decision.rotationHandle,
    phase: decision.phase,
  };
}

/**
 * Adapter from the D2 CredentialLifecycleAuthority Port to the authenticated
 * Runner transport. The injected client is the only concrete wire boundary;
 * every call is async and bounded, while the journal retains only the
 * non-secret transaction identity needed for replay.
 */
export class RunnerTransportAuthorityAdapter
  implements CredentialLifecycleAuthority
{
  readonly #controlServerOrigin: string;
  readonly #protocol: RunnerTransportProtocol;
  readonly #binding: RunnerCredentialBinding;
  readonly #client: RunnerTransportAuthorityClient;
  readonly #networkDeadlineMs: number;
  readonly #rotationStore: RunnerTransportRotationStore;
  readonly #verifyFlights = new Map<
    RunnerId,
    Promise<CredentialAuthorityDecision>
  >();
  #operationTail: Promise<void> = Promise.resolve();

  constructor(options: RunnerTransportAuthorityAdapterOptions) {
    if (!isPlainRecord(options)) {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
    }

    this.#controlServerOrigin = parseOrigin(
      readOwnValue(options, "controlServerOrigin"),
    );
    this.#protocol = parseProtocol(readOwnValue(options, "protocol"));

    const binding = parseAuthorityBinding(readOwnValue(options, "binding"));
    if (binding.canonicalControlServerOrigin !== this.#controlServerOrigin) {
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
    this.#binding = Object.freeze({ ...binding });

    const client =
      readOwnValue(options, "client") ??
      readOwnValue(options, "authorityClient");
    if (!isAuthorityClient(client)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#client = client;

    const deadline =
      readOwnValue(options, "networkDeadlineMs") ??
      readOwnValue(options, "authorityDeadlineMs") ??
      readOwnValue(options, "timeoutMs");
    this.#networkDeadlineMs = parseAuthorityDeadline(deadline);

    const rotationStore =
      readOwnValue(options, "rotationStore") ??
      readOwnValue(options, "rotationJournal");
    if (rotationStore === undefined) {
      this.#rotationStore = new InMemoryRunnerTransportRotationStore();
    } else if (isRotationStore(rotationStore)) {
      this.#rotationStore = rotationStore;
    } else {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
  }

  get runnerId(): RunnerId {
    return this.#binding.runnerId;
  }

  /** The journal projection is intentionally non-secret. */
  get activeRotation(): RunnerTransportRotationRecord | undefined {
    return this.readActiveRotation();
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = this.#operationTail;

    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#operationTail = previous.then(() => next);

    return previous
      .then(operation)
      .finally(() => {
        release();
      });
  }

  private nextRequestId(): string {
    let requestId: string;
    try {
      requestId = randomUUID();
    } catch {
      throw authorityUnavailable();
    }
    if (!isSafeOpaqueString(requestId, 256)) {
      throw authorityUnavailable();
    }
    return requestId;
  }

  private assertBinding(binding: RunnerCredentialBinding): void {
    if (!bindingsMatch(binding, this.#binding)) {
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
  }

  private readActiveRotation(): RunnerTransportRotationRecord | undefined {
    let raw: RunnerTransportRotationRecord | undefined;
    try {
      raw = this.#rotationStore.readActive(this.#binding.runnerId);
    } catch {
      throw authorityUnavailable();
    }
    if (raw === undefined) return undefined;
    const record = parseRotationRecord(raw);
    if (
      record.runnerId !== this.#binding.runnerId ||
      record.controlServerOrigin !== this.#controlServerOrigin
    ) {
      throw authorityUnavailable();
    }
    return record.status === "ACTIVE" ? record : undefined;
  }

  private readRotation(
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined {
    let raw: RunnerTransportRotationRecord | undefined;
    try {
      raw = this.#rotationStore.read(
        this.#binding.runnerId,
        rotationHandle,
      );
    } catch {
      throw authorityUnavailable();
    }
    if (raw === undefined) return undefined;
    const record = parseRotationRecord(raw);
    if (
      record.runnerId !== this.#binding.runnerId ||
      record.controlServerOrigin !== this.#controlServerOrigin ||
      record.rotationHandle !== rotationHandle
    ) {
      throw authorityUnavailable();
    }
    return record;
  }

  private writeRotation(record: RunnerTransportRotationRecord): void {
    try {
      this.#rotationStore.write(record);
    } catch {
      throw authorityUnavailable();
    }
  }

  private createRotationRecord(
    rotation: ParsedAuthorityRotation,
    restoreGeneration: RestoreGeneration,
    verifyRequestId: string,
  ): RunnerTransportRotationRecord {
    const active = this.readActiveRotation();
    if (
      active !== undefined &&
      active.rotationHandle !== rotation.rotationHandle
    ) {
      throw authorityUnavailable();
    }

    if (
      active?.phase === "PENDING_FINALIZE" &&
      rotation.phase !== "PENDING_FINALIZE"
    ) {
      // A server response must not move a saved replacement back to PREPARED.
      throw authorityUnavailable();
    }

    const existing = this.readRotation(rotation.rotationHandle);
    if (existing !== undefined && existing.status !== "ACTIVE") {
      // A terminal handle cannot be resurrected by a later authority result.
      throw authorityUnavailable();
    }
    const base = existing ?? active;
    return Object.freeze({
      runnerId: this.#binding.runnerId,
      controlServerOrigin: this.#controlServerOrigin,
      rotationHandle: rotation.rotationHandle,
      phase: rotation.phase,
      restoreGeneration,
      status: "ACTIVE" as const,
      verifyRequestId: base?.verifyRequestId ?? verifyRequestId,
      finalizeRequestId: base?.finalizeRequestId ?? this.nextRequestId(),
      abortRequestId: base?.abortRequestId ?? this.nextRequestId(),
      resolveRequestId: base?.resolveRequestId ?? this.nextRequestId(),
    });
  }

  private async requestAuthority(
    operation: RunnerTransportAuthorityOperation,
    input: unknown,
    requestId: string,
  ): Promise<unknown> {
    const request: RunnerTransportAuthorityRequest = Object.freeze({
      protocol: this.#protocol,
      controlServerOrigin: this.#controlServerOrigin,
      runnerId: this.#binding.runnerId,
      operation,
      requestId,
      input,
    });

    let controller: AbortController;
    try {
      controller = new AbortController();
    } catch {
      throw authorityUnavailable();
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await new Promise<unknown>((resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(authorityUnavailable());
        }, this.#networkDeadlineMs);

        Promise.resolve()
          .then(() => this.#client.request(request, controller.signal))
          .then(resolve, () => reject(authorityUnavailable()));
      });
    } catch {
      // Network errors, cancellation, and timeout all use the stable D2 code.
      throw authorityUnavailable();
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  private async requestInspectDecision(
    input: CredentialAuthorityInput,
    requestId: string,
  ): Promise<CredentialAuthorityDecision> {
    const raw = await this.requestAuthority("inspect", input, requestId);
    return parseAuthorityDecision(raw, "inspect", [input.credential]);
  }

  private async requestReplacementDecision(
    input: CredentialAuthorityReplacementInput,
    requestId: string,
  ): Promise<CredentialAuthorityDecision> {
    const raw = await this.requestAuthority(
      "verifyReplacement",
      input,
      requestId,
    );
    return parseAuthorityDecision(
      raw,
      "verifyReplacement",
      [input.currentCredential, input.replacementCredential],
    );
  }

  private reconcileInspection(
    input: CredentialAuthorityInput,
    decision: CredentialAuthorityDecision,
    requestId: string,
  ): CredentialAuthorityDecision {
    const rotation = readDecisionRotation(decision);
    if (rotation !== undefined) {
      const record = this.createRotationRecord(
        rotation,
        input.restoreGeneration,
        requestId,
      );
      this.writeRotation(record);
      return decision;
    }

    const active = this.readActiveRotation();
    if (active === undefined) return decision;

    // Preserve the handle locally when a completed server mutation lost its
    // ACK. D2 can retry the same idempotent Finalize before opening a Session.
    return Object.freeze({
      ...decision,
      rotationHandle: active.rotationHandle,
      phase: active.phase,
    });
  }

  async inspect(input: CredentialAuthorityInput): Promise<CredentialAuthorityDecision> {
    const parsed = parseInspectAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(async () => {
      const requestId = this.nextRequestId();
      const decision = await this.requestInspectDecision(parsed, requestId);
      return this.reconcileInspection(parsed, decision, requestId);
    });
  }

  async verifyReplacement(
    input: CredentialAuthorityReplacementInput,
  ): Promise<CredentialAuthorityDecision> {
    const parsed = parseReplacementAuthorityInput(input);
    this.assertBinding(parsed.binding);

    const activeFlight = this.#verifyFlights.get(this.#binding.runnerId);
    if (activeFlight !== undefined) return await activeFlight;

    const flight = this.runExclusive(async () => {
      const active = this.readActiveRotation();
      const requestId = active?.verifyRequestId ?? this.nextRequestId();
      const decision = await this.requestReplacementDecision(parsed, requestId);
      const rotation = readDecisionRotation(decision);
      if (decision.status !== "CURRENT") return decision;
      if (rotation === undefined) throw authorityUnavailable();
      if (active === undefined && rotation.phase !== "PREPARED") {
        throw authorityUnavailable();
      }
      if (
        active !== undefined &&
        active.rotationHandle !== rotation.rotationHandle
      ) {
        throw authorityUnavailable();
      }
      this.writeRotation(
        this.createRotationRecord(
          rotation,
          parsed.restoreGeneration,
          requestId,
        ),
      );
      return decision;
    });
    this.#verifyFlights.set(this.#binding.runnerId, flight);
    try {
      return await flight;
    } finally {
      if (this.#verifyFlights.get(this.#binding.runnerId) === flight) {
        this.#verifyFlights.delete(this.#binding.runnerId);
      }
    }
  }

  private async mutation(
    operation:
      | "finalizeCredentialRevocation"
      | "abortCredentialRotation"
      | "resolveCredentialRotation",
    input:
      | CredentialAuthorityRevocationFinalizeInput
      | CredentialAuthorityRotationTerminalInput,
    rotationHandle: string,
    requestId: string,
    allowedPhases: readonly CredentialRotationPhase[],
    terminalStatus: Exclude<RunnerTransportRotationStatus, "ACTIVE">,
  ): Promise<boolean> {
    const record = this.readRotation(rotationHandle);
    if (record === undefined) return false;
    if (record.status === terminalStatus) return true;
    if (record.status !== "ACTIVE" || !allowedPhases.includes(record.phase)) {
      return false;
    }

    const raw = await this.requestAuthority(operation, input, requestId);
    const accepted = parseAuthorityMutationResult(raw);
    if (!accepted) return false;

    this.writeRotation(
      Object.freeze({
        ...record,
        restoreGeneration: input.restoreGeneration,
        status: terminalStatus,
      }),
    );
    return true;
  }

  async finalizeCredentialRevocation(
    input: CredentialAuthorityRevocationFinalizeInput,
  ): Promise<boolean> {
    const parsed = parseFinalizeAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "finalizeCredentialRevocation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.finalizeRequestId ??
          this.nextRequestId(),
        ["PREPARED", "PENDING_FINALIZE"],
        "FINALIZED",
      ),
    );
  }

  async abortCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean> {
    const parsed = parseTerminalAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "abortCredentialRotation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.abortRequestId ??
          this.nextRequestId(),
        ["PREPARED"],
        "ABORTED",
      ),
    );
  }

  async resolveCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean> {
    const parsed = parseTerminalAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "resolveCredentialRotation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.resolveRequestId ??
          this.nextRequestId(),
        ["PENDING_FINALIZE"],
        "RESOLVED",
      ),
    );
  }
}

export const RunnerCredentialAuthorityAdapter =
  RunnerTransportAuthorityAdapter;
export const createRunnerTransportAuthorityAdapter = (
  options: RunnerTransportAuthorityAdapterOptions,
): RunnerTransportAuthorityAdapter =>
  new RunnerTransportAuthorityAdapter(options);

function operationForKind(kind: RunnerTransportMessageKind): string | undefined {
  return PROTECTED_OPERATION_FOR_KIND[kind];
}

/**
 * The Local Runner's authenticated HTTPS/WSS session boundary.
 *
 * This class intentionally does not own Credential values, Project authority,
 * operation replay, Heartbeat timing, or a concrete network client. It asks
 * the injected ports for those decisions and only promotes a session after
 * schema negotiation and current credential inspection succeed.
 */
export class RunnerTransportSession {
  readonly #controlServerOrigin: string;
  readonly #protocol: RunnerTransportProtocol;
  readonly #supportedSchemaVersions: readonly SchemaVersion[];
  readonly #credentialLifecycle: RunnerTransportCredentialGate;
  readonly #projectScopeAuthorization: RunnerTransportProjectScopeAuthorizationPort;
  readonly #connector: RunnerTransportConnector;
  readonly #restoreGenerationSource: RunnerTransportRestoreGenerationSource;
  readonly #createSessionId: () => string;
  readonly #runnerId: RunnerId;
  readonly #issuedSessionIds = new Set<RunnerSessionId>();
  readonly #sessionChangeListeners = new Set<RunnerTransportSessionChangeListener>();

  #active: ActiveSession | undefined;
  #operationTail: Promise<void> = Promise.resolve();

  constructor(options: RunnerTransportSessionOptions) {
    if (!isPlainRecord(options)) {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
    }

    this.#controlServerOrigin = parseOrigin(readOwnValue(options, "controlServerOrigin"));
    this.#protocol = parseProtocol(readOwnValue(options, "protocol"));
    this.#supportedSchemaVersions = parseSupportedSchemaVersions(
      readOwnValue(options, "supportedSchemaVersions") as
        | readonly (SchemaVersion | number)[]
        | undefined,
    );

    const credentialLifecycle = readOwnValue(options, "credentialLifecycle");
    if (!isCredentialGate(credentialLifecycle)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#credentialLifecycle = credentialLifecycle;
    this.#runnerId = parseRunnerId(Reflect.get(credentialLifecycle, "runnerId"));

    const projectScopeAuthorization = readOwnValue(
      options,
      "projectScopeAuthorization",
    );
    if (!isProjectScopePort(projectScopeAuthorization)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#projectScopeAuthorization = projectScopeAuthorization;

    const connector = readOwnValue(options, "connector");
    if (!isConnector(connector)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#connector = connector;

    const restoreGeneration = readOwnValue(options, "restoreGeneration");
    const getRestoreGeneration = readOwnValue(options, "getRestoreGeneration");
    if (typeof getRestoreGeneration === "function") {
      this.#restoreGenerationSource = getRestoreGeneration;
    } else if (restoreGeneration !== undefined) {
      this.#restoreGenerationSource = restoreGeneration;
    } else {
      throw new RunnerTransportError(
        "INVALID_TRANSPORT_INPUT",
        "restoreGeneration",
      );
    }

    const createSessionId = readOwnValue(options, "createSessionId");
    if (
      createSessionId !== undefined &&
      typeof createSessionId !== "function"
    ) {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT", "sessionId");
    }
    this.#createSessionId =
      createSessionId === undefined ? randomUUID : () => createSessionId();
  }

  get runnerId(): RunnerId {
    return this.#runnerId;
  }

  get session(): RunnerSession | undefined {
    return this.#active?.session;
  }

  get currentSession(): RunnerSession | undefined {
    return this.#active?.session;
  }

  get connected(): boolean {
    return this.#active !== undefined;
  }

  /** Subscribe to Session promotion/retirement so lightweight timers can reset. */
  onSessionChange(listener: RunnerTransportSessionChangeListener): () => void {
    if (typeof listener !== "function") {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
    }
    this.#sessionChangeListeners.add(listener);
    return () => {
      this.#sessionChangeListeners.delete(listener);
    };
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = this.#operationTail;

    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#operationTail = previous.then(() => next);

    return previous
      .then(operation)
      .finally(() => {
        release();
      });
  }

  private async currentRestoreGeneration(): Promise<RestoreGeneration> {
    let value: unknown;
    try {
      value =
        typeof this.#restoreGenerationSource === "function"
          ? await this.#restoreGenerationSource()
          : this.#restoreGenerationSource;
    } catch {
      throw new RunnerTransportError(
        "INVALID_TRANSPORT_INPUT",
        "restoreGeneration",
      );
    }

    try {
      return parseRestoreGeneration(value);
    } catch {
      throw new RunnerTransportError(
        "INVALID_TRANSPORT_INPUT",
        "restoreGeneration",
      );
    }
  }

  private requireActiveSession(): ActiveSession {
    if (this.#active === undefined) {
      throw new RunnerTransportError("SESSION_NOT_CONNECTED");
    }
    return this.#active;
  }

  private assertExpectedSession(
    active: ActiveSession,
    expectedSessionId: unknown,
  ): void {
    if (expectedSessionId === undefined) return;
    if (parseSessionId(expectedSessionId) !== active.session.sessionId) {
      throw new RunnerTransportError("STALE_SESSION", "sessionId");
    }
  }

  private retireActiveSession(): void {
    const active = this.#active;
    if (active === undefined) return;
    this.#active = undefined;
    this.#issuedSessionIds.add(active.session.sessionId);
    closeChannel(active.channel);
    this.notifySessionChange(undefined);
  }

  private notifySessionChange(session: RunnerSession | undefined): void {
    for (const listener of this.#sessionChangeListeners) {
      try {
        listener(session);
      } catch {
        // Timer subscribers cannot change the Session outcome.
      }
    }
  }

  private invalidateActiveSession(): void {
    this.retireActiveSession();
  }

  private nextSessionId(): RunnerSessionId {
    let value: unknown;
    try {
      value = this.#createSessionId();
    } catch {
      throw new RunnerTransportError("INVALID_SESSION_ID", "sessionId");
    }
    const sessionId = parseSessionId(value);
    if (this.#issuedSessionIds.has(sessionId)) {
      throw new RunnerTransportError("INVALID_SESSION_ID", "sessionId");
    }
    this.#issuedSessionIds.add(sessionId);
    return sessionId;
  }

  private async inspectCredential(
    restoreGeneration: RestoreGeneration,
  ): Promise<void> {
    let decision: unknown;
    try {
      decision = await this.#credentialLifecycle.inspect(restoreGeneration);
    } catch (error: unknown) {
      if (
        error instanceof RunnerTransportError &&
        error.code === "CREDENTIAL_UNAVAILABLE"
      ) {
        throw error;
      }
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
    if (!isAvailableCredentialDecision(decision, this.#runnerId)) {
      throw new RunnerTransportError("CREDENTIAL_UNAVAILABLE");
    }
  }

  private async authorizeHeartbeatCredential(
    restoreGeneration: RestoreGeneration,
  ): Promise<void> {
    try {
      await this.inspectCredential(restoreGeneration);
    } catch (error: unknown) {
      this.invalidateActiveSession();
      if (error instanceof RunnerTransportError) throw error;
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
  }

  private async authorizeCredential(
    kind: RunnerTransportMessageKind,
    restoreGeneration: RestoreGeneration,
  ): Promise<void> {
    const operation = operationForKind(kind);
    if (operation === undefined) return;

    let decision: unknown;
    try {
      decision = await this.#credentialLifecycle.authorizeOperation(
        operation,
        restoreGeneration,
      );
    } catch {
      this.invalidateActiveSession();
      throw new RunnerTransportError("CREDENTIAL_UNAVAILABLE");
    }

    let accepted = false;
    try {
      accepted =
        typeof decision === "object" &&
        decision !== null &&
        !Array.isArray(decision) &&
        Reflect.get(decision, "accepted") === true &&
        isAvailableCredentialDecision(decision, this.#runnerId);
    } catch {
      accepted = false;
    }
    if (!accepted) {
      this.invalidateActiveSession();
      throw new RunnerTransportError("CREDENTIAL_UNAVAILABLE");
    }
  }

  private async authorizeProjectScope(
    scope: RunnerTransportScope,
    active: ActiveSession,
  ): Promise<void> {
    const request = Object.freeze({
      principal: active.principal,
      projectId: scope.projectId,
      repositoryId: scope.repositoryId,
      operationKey: scope.operationKey,
      record: scope.record,
    });

    let decision: unknown;
    try {
      decision = await this.#projectScopeAuthorization.authorize(request);
    } catch {
      throw new RunnerTransportError("PROJECT_SCOPE_DENIED");
    }
    if (!isAllowedProjectDecision(decision, scope, active.session)) {
      throw new RunnerTransportError("PROJECT_SCOPE_DENIED");
    }
  }

  private readInputSessionId(value: unknown): RunnerSessionId {
    if (!isPlainRecord(value) || !hasOwnDataProperty(value, "sessionId")) {
      throw new RunnerTransportError("INVALID_MESSAGE", "sessionId");
    }
    return parseSessionId(readOwnValue(value, "sessionId"));
  }

  private async validateMessage(
    value: unknown,
  ): Promise<{ active: ActiveSession; message: ParsedMessage }> {
    const active = this.requireActiveSession();
    const sessionId = this.readInputSessionId(value);
    if (sessionId !== active.session.sessionId) {
      throw new RunnerTransportError("STALE_SESSION", "sessionId");
    }

    const currentGeneration = await this.currentRestoreGeneration();
    if (currentGeneration !== active.session.restoreGeneration) {
      this.invalidateActiveSession();
      throw new RunnerTransportError("RESTORE_GENERATION_MISMATCH");
    }

    const message = parseMessage(value);
    if (message.sessionId !== active.session.sessionId) {
      throw new RunnerTransportError("STALE_SESSION", "sessionId");
    }
    if (
      message.envelope.runnerId !== undefined &&
      message.envelope.runnerId !== active.session.runnerId
    ) {
      throw new RunnerTransportError("INVALID_MESSAGE", "message");
    }

    try {
      await validateOperationIdentity(message.envelope, {
        currentRestoreGeneration: active.session.restoreGeneration,
        supportedSchemaVersions: [active.session.schemaVersion],
      });
    } catch (error: unknown) {
      if (
        error instanceof OperationValidationError &&
        error.code === "UNSUPPORTED_SCHEMA_VERSION"
      ) {
        throw new RunnerTransportError(
          "UNSUPPORTED_SCHEMA_VERSION",
          "schemaVersion",
        );
      }
      if (
        error instanceof OperationValidationError &&
        (error.code === "STALE_RESTORE_GENERATION" ||
          error.code === "FUTURE_RESTORE_GENERATION")
      ) {
        throw new RunnerTransportError("RESTORE_GENERATION_MISMATCH");
      }
      throw new RunnerTransportError("INVALID_ENVELOPE", "message");
    }

    return { active, message };
  }

  private async authorizeMessage(
    value: unknown,
    direction: "INBOUND" | "OUTBOUND",
    expectedKind?: RunnerTransportMessageKind,
  ): Promise<RunnerTransportAcceptedMessage> {
    const { active, message } = await this.validateMessage(value);
    if (expectedKind !== undefined && message.kind !== expectedKind) {
      throw new RunnerTransportError("INVALID_MESSAGE", "message");
    }

    await this.authorizeCredential(
      message.kind,
      active.session.restoreGeneration,
    );
    if (message.scope !== undefined) {
      await this.authorizeProjectScope(message.scope, active);
    }

    return Object.freeze({
      outcome: "ACCEPTED" as const,
      direction,
      sessionId: active.session.sessionId,
      kind: message.kind,
      envelope: message.envelope,
      ...(message.scope === undefined ? {} : { scope: message.scope }),
    });
  }

  private async acceptMessageWithKind(
    value: unknown,
    direction: "INBOUND" | "OUTBOUND",
    expectedKind?: RunnerTransportMessageKind,
  ): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(() =>
      this.authorizeMessage(value, direction, expectedKind),
    );
  }

  private frameFromAccepted(
    message: RunnerTransportAcceptedMessage,
  ): RunnerTransportMessage {
    return Object.freeze({
      sessionId: message.sessionId,
      kind: message.kind,
      envelope: message.envelope,
      ...(message.scope === undefined ? {} : { scope: message.scope }),
    });
  }

  /** Authenticate, negotiate, and promote one new Session. */
  async connect(): Promise<RunnerTransportConnectionResult> {
    return await this.runExclusive(async () => {
      const restoreGeneration = await this.currentRestoreGeneration();
      try {
        await this.inspectCredential(restoreGeneration);
      } catch (error: unknown) {
        this.invalidateActiveSession();
        if (error instanceof RunnerTransportError) throw error;
        throw new RunnerTransportError("AUTHENTICATION_REJECTED");
      }

      const sessionId = this.nextSessionId();
      const previous = this.#active;
      const request: RunnerTransportConnectRequest = Object.freeze({
        protocol: this.#protocol,
        controlServerOrigin: this.#controlServerOrigin,
        runnerId: this.#runnerId,
        sessionId,
        restoreGeneration,
        supportedSchemaVersions: this.#supportedSchemaVersions,
        ...(previous === undefined
          ? {}
          : { previousSessionId: previous.session.sessionId }),
      });

      let response: unknown;
      try {
        response = await this.#connector.connect(request);
      } catch (error: unknown) {
        if (error instanceof RunnerTransportError) throw error;
        throw new RunnerTransportError("TRANSPORT_CONNECT_FAILED");
      }
      if (!isConnectResponse(response)) {
        closeCandidateChannel(response);
        throw new RunnerTransportError("TRANSPORT_CONNECT_FAILED");
      }

      let schemaVersion: SchemaVersion;
      try {
        schemaVersion = parseSchemaVersion(response.schemaVersion);
      } catch {
        closeChannel(response.channel);
        throw new RunnerTransportError(
          "UNSUPPORTED_SCHEMA_VERSION",
          "schemaVersion",
        );
      }
      if (!this.#supportedSchemaVersions.includes(schemaVersion)) {
        closeChannel(response.channel);
        throw new RunnerTransportError(
          "UNSUPPORTED_SCHEMA_VERSION",
          "schemaVersion",
        );
      }

      const session: RunnerSession = Object.freeze({
        runnerId: this.#runnerId,
        sessionId,
        protocol: this.#protocol,
        schemaVersion,
        restoreGeneration,
      });
      this.#active = Object.freeze({
        session,
        channel: response.channel,
        principal: response.principal,
      });

      if (previous !== undefined) {
        this.#issuedSessionIds.add(previous.session.sessionId);
        closeChannel(previous.channel);
      }
      this.notifySessionChange(session);

      return Object.freeze({
        outcome: "CONNECTED" as const,
        session,
        runnerId: session.runnerId,
        sessionId: session.sessionId,
        protocol: session.protocol,
        schemaVersion: session.schemaVersion,
        restoreGeneration: session.restoreGeneration,
      });
    });
  }

  /** Explicitly invalidates the current Session and closes its channel. */
  async disconnect(): Promise<void> {
    await this.runExclusive(async () => {
      this.retireActiveSession();
    });
  }

  async close(): Promise<void> {
    await this.disconnect();
  }

  /** Validate an inbound Command/Result/Event/etc. without executing it. */
  async acceptMessage(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptMessageWithKind(value, "INBOUND");
  }

  async receive(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptMessage(value);
  }

  async acceptCommand(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptMessageWithKind(value, "INBOUND", "command");
  }

  async receiveCommand(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptCommand(value);
  }

  async acceptResult(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptMessageWithKind(value, "INBOUND", "result");
  }

  async receiveResult(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.acceptResult(value);
  }

  /** Authorize and send a Runner-owned Result/Event/etc. on the current Session. */
  async sendMessage(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(value, "OUTBOUND");
      const active = this.requireActiveSession();
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  async send(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.sendMessage(value);
  }

  /** Send one authenticated liveness Heartbeat on the current Session. */
  async sendHeartbeat(
    expectedSessionId?: unknown,
  ): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const active = this.requireActiveSession();
      this.assertExpectedSession(active, expectedSessionId);
      const payload = Object.freeze({ kind: "heartbeat" as const });
      const message = await createHeartbeatMessage(active.session, payload);
      await this.authorizeHeartbeatCredential(active.session.restoreGeneration);
      const accepted = await this.authorizeMessage(
        message,
        "OUTBOUND",
        "heartbeat",
      );
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  /**
   * Renew one Execution Lease using the current Session and Project scope.
   * The wire message remains the existing lightweight Heartbeat kind; the
   * payload and shared Envelope carry the Execution identity.
   */
  async sendLease(
    value: unknown,
    expectedSessionId?: unknown,
  ): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const lease = parseLeaseInput(value);
      const active = this.requireActiveSession();
      this.assertExpectedSession(active, expectedSessionId);
      const payload = Object.freeze({
        kind: "lease" as const,
        taskId: lease.taskId,
        executionId: lease.executionId,
      });
      const message = await createHeartbeatMessage(active.session, payload, {
        projectId: lease.projectId,
        taskId: lease.taskId,
        executionId: lease.executionId,
      });
      await this.authorizeHeartbeatCredential(active.session.restoreGeneration);
      const accepted = await this.authorizeMessage(
        message,
        "OUTBOUND",
        "heartbeat",
      );
      await this.authorizeProjectScope(
        Object.freeze({
          projectId: lease.projectId,
          repositoryId: lease.repositoryId,
          operationKey: RUNNER_TRANSPORT_LEASE_OPERATION_KEY,
          record: Object.freeze({
            taskId: lease.taskId,
            executionId: lease.executionId,
          }),
        }),
        active,
      );
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  async renewLease(
    value: unknown,
    expectedSessionId?: unknown,
  ): Promise<RunnerTransportAcceptedMessage> {
    return await this.sendLease(value, expectedSessionId);
  }

  async sendResult(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(value, "OUTBOUND", "result");
      const active = this.requireActiveSession();
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  async sendEvent(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(value, "OUTBOUND", "event");
      const active = this.requireActiveSession();
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  async sendArtifact(value: unknown): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(value, "OUTBOUND", "artifact");
      const active = this.requireActiveSession();
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }

  async sendGitOperationReport(
    value: unknown,
  ): Promise<RunnerTransportAcceptedMessage> {
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(
        value,
        "OUTBOUND",
        "git-operation-report",
      );
      const active = this.requireActiveSession();
      try {
        await active.channel.send(this.frameFromAccepted(accepted));
      } catch {
        this.invalidateActiveSession();
        throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
      }
      return accepted;
    });
  }
}

export function createRunnerTransportSession(
  options: RunnerTransportSessionOptions,
): RunnerTransportSession {
  return new RunnerTransportSession(options);
}

export const RunnerTransport = RunnerTransportSession;

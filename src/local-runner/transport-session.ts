import { randomUUID } from "node:crypto";

import type { CredentialRotationPhase } from "./credential-lifecycle.js";
import {
  parseRestoreGeneration,
  parseRunnerId,
  parseSchemaVersion,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type SchemaVersion,
  type TaskId,
  type VersionedEnvelope,
} from "@/src/shared/contracts.js";
import {
  OperationValidationError,
  validateOperationIdentity,
} from "@/src/shared/operation-identity.js";
import {
  createHeartbeatMessage,
  hasOnlyKeys,
  hasOwnDataProperty,
  isPlainRecord,
  operationForKind,
  parseLeaseInput,
  parseMessage,
  parseOrigin,
  parseProtocol,
  parseSessionId,
  parseSupportedSchemaVersions,
  readOwnValue,
} from "./transport-session-protocol.js";
import {
  RunnerCredentialAuthorityAdapter,
  RunnerTransportAuthorityAdapter,
  createRunnerTransportAuthorityAdapter,
} from "./transport-session-authority.js";
export {
  RunnerCredentialAuthorityAdapter,
  RunnerTransportAuthorityAdapter,
  createRunnerTransportAuthorityAdapter,
};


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


type ActiveSession = Readonly<{
  session: RunnerSession;
  channel: RunnerTransportChannel;
  principal: unknown;
}>;

type ParsedMessage = RunnerTransportMessage;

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

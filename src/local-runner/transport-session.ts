import { randomUUID } from "node:crypto";

import {
  parseRestoreGeneration,
  parseRunnerId,
  parseSchemaVersion,
  type ExecutionId,
  type RestoreGeneration,
  type TaskId,
  type RunnerId,
  type SchemaVersion,
} from "@/src/awop-protocol/contracts";
import {
  OperationValidationError,
  computePayloadDigest,
  validateOperationIdentity,
} from "@/src/awop-protocol/operation-identity";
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
import {
  RUNNER_TRANSPORT_LEASE_OPERATION_KEY,
  RunnerTransportError,
} from "./transport-session-contract.js";
import type {
  RunnerSession,
  RunnerSessionId,
  RunnerTransportAcceptedMessage,
  RunnerTransportArtifactSecretComposition,
  RunnerTransportChannel,
  RunnerTransportCommandDispatcher,
  RunnerTransportConnectRequest,
  RunnerTransportConnectResponse,
  RunnerTransportConnectionResult,
  RunnerTransportConnector,
  RunnerTransportCredentialGate,
  RunnerTransportMessage,
  RunnerTransportMessageKind,
  RunnerTransportParsedMessage,
  RunnerTransportProjectScopeAuthorizationPort,
  RunnerTransportProtocol,
  RunnerTransportRestoreGenerationSource,
  RunnerTransportScope,
  RunnerTransportSessionChangeListener,
  RunnerTransportSessionOptions,
} from "./transport-session-contract.js";
export {
  RunnerCredentialAuthorityAdapter,
  RunnerTransportAuthorityAdapter,
  createRunnerTransportAuthorityAdapter,
};

export {
  RUNNER_TRANSPORT_AUTHORITY_OPERATIONS,
  RUNNER_TRANSPORT_ERROR_CODES,
  RUNNER_TRANSPORT_LEASE_OPERATION_KEY,
  RUNNER_TRANSPORT_MESSAGE_KINDS,
  RUNNER_TRANSPORT_PROTOCOLS,
  RunnerTransportError,
  RunnerTransportValidationError,
} from "./transport-session-contract.js";
export {
  InMemoryRunnerTransportRotationStore,
} from "./transport-session-rotation-store.js";
export type {
  RunnerSession,
  RunnerSessionId,
  RunnerTransportAcceptedMessage,
  RunnerTransportArtifactSecretComposition,
  RunnerTransportAuthorityAdapterOptions,
  RunnerTransportAuthorityClient,
  RunnerTransportAuthorityOperation,
  RunnerTransportAuthorityRequest,
  RunnerTransportChannel,
  RunnerTransportCommandDispatcher,
  RunnerTransportConnectRequest,
  RunnerTransportConnectResponse,
  RunnerTransportConnectionResult,
  RunnerTransportConnector,
  RunnerTransportCredentialGate,
  RunnerTransportErrorCode,
  RunnerTransportErrorField,
  RunnerTransportLease,
  RunnerTransportLeaseInput,
  RunnerTransportMessage,
  RunnerTransportMessageInput,
  RunnerTransportMessageKind,
  RunnerTransportParsedMessage,
  RunnerTransportProjectScopeAuthorizationPort,
  RunnerTransportProtocol,
  RunnerTransportRestoreGenerationSource,
  RunnerTransportScope,
  RunnerTransportSessionChangeListener,
  RunnerTransportSessionOptions,
} from "./transport-session-contract.js";
export type {
  RunnerTransportRotationRecord,
  RunnerTransportRotationStatus,
  RunnerTransportRotationStore,
} from "./transport-session-rotation-store.js";


type ActiveSession = Readonly<{
  session: RunnerSession;
  channel: RunnerTransportChannel;
  principal: unknown;
}>;

type ParsedMessage = RunnerTransportParsedMessage;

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

function isArtifactSecretComposition(
  value: unknown,
): value is RunnerTransportArtifactSecretComposition {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "sendArtifact") === "function";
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

class ArtifactSnapshotError extends Error {
  constructor() {
    super();
    this.name = "ArtifactSnapshotError";
  }
}

function failArtifactSnapshot(): never {
  throw new ArtifactSnapshotError();
}

function cloneArtifactSnapshotValue(
  value: unknown,
  active: Set<object> = new Set(),
): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return failArtifactSnapshot();
    return value;
  }
  if (value === undefined) return undefined;
  if (value instanceof Uint8Array) return new Uint8Array(value);
  if (typeof value !== "object") return failArtifactSnapshot();
  if (active.has(value)) return failArtifactSnapshot();

  active.add(value);
  try {
    if (Array.isArray(value)) {
      const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");
      if (
        lengthDescriptor === undefined ||
        !("value" in lengthDescriptor) ||
        !Number.isSafeInteger(lengthDescriptor.value) ||
        lengthDescriptor.value < 0
      ) {
        return failArtifactSnapshot();
      }

      const clone = new Array(lengthDescriptor.value);
      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== "string") return failArtifactSnapshot();
        if (key === "length") continue;
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (descriptor === undefined || !("value" in descriptor)) {
          return failArtifactSnapshot();
        }
        Object.defineProperty(clone, key, {
          configurable: false,
          enumerable: descriptor.enumerable,
          value: cloneArtifactSnapshotValue(descriptor.value, active),
          writable: false,
        });
      }
      return Object.freeze(clone);
    }

    if (!isPlainRecord(value)) return failArtifactSnapshot();
    const clone: Record<string, unknown> = Object.create(
      Object.getPrototypeOf(value),
    );
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") return failArtifactSnapshot();
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !("value" in descriptor)) {
        return failArtifactSnapshot();
      }
      Object.defineProperty(clone, key, {
        configurable: false,
        enumerable: descriptor.enumerable,
        value: cloneArtifactSnapshotValue(descriptor.value, active),
        writable: false,
      });
    }
    return Object.freeze(clone);
  } catch (error: unknown) {
    if (error instanceof ArtifactSnapshotError) throw error;
    return failArtifactSnapshot();
  } finally {
    active.delete(value);
  }
}

function snapshotArtifactPayload(value: unknown): unknown {
  if (typeof value === "string" || value instanceof Uint8Array) {
    return cloneArtifactSnapshotValue(value);
  }
  if (!isPlainRecord(value)) return failArtifactSnapshot();

  const hasBody = hasOwnDataProperty(value, "body");
  const hasContent = hasOwnDataProperty(value, "content");
  if (hasBody === hasContent) return failArtifactSnapshot();
  const body = readOwnValue(value, hasBody ? "body" : "content");
  if (typeof body !== "string" && !(body instanceof Uint8Array)) {
    return failArtifactSnapshot();
  }
  return cloneArtifactSnapshotValue(value);
}

function snapshotArtifactMessage(value: unknown): RunnerTransportMessage {
  const message = parseMessage(value);
  if (message.kind !== "artifact") return message;

  try {
    const envelope = Object.freeze({
      ...message.envelope,
      payload: snapshotArtifactPayload(message.envelope.payload),
    });
    const scope =
      message.scope === undefined
        ? undefined
        : Object.freeze({
            projectId: message.scope.projectId,
            repositoryId: message.scope.repositoryId,
            operationKey: message.scope.operationKey,
            record: cloneArtifactSnapshotValue(message.scope.record),
          });
    return Object.freeze({
      sessionId: message.sessionId,
      kind: message.kind,
      envelope,
      ...(scope === undefined ? {} : { scope }),
    });
  } catch (error: unknown) {
    if (error instanceof RunnerTransportError) throw error;
    throw new RunnerTransportError("ARTIFACT_SECRET_SCAN_REQUIRED", "message");
  }
}

async function assertArtifactSnapshotDigest(
  envelope: RunnerTransportMessage["envelope"],
): Promise<void> {
  try {
    const digest = await computePayloadDigest(envelope.payload);
    if (digest !== envelope.payloadDigest) {
      throw new ArtifactSnapshotError();
    }
  } catch {
    throw new RunnerTransportError("ARTIFACT_SECRET_SCAN_REQUIRED", "message");
  }
}

function frameFromArtifactSnapshot(
  message: RunnerTransportAcceptedMessage,
): RunnerTransportMessage {
  const envelope = Object.freeze({
    ...message.envelope,
    payload: snapshotArtifactPayload(message.envelope.payload),
  });
  return Object.freeze({
    sessionId: message.sessionId,
    kind: message.kind,
    envelope,
    ...(message.scope === undefined ? {} : { scope: message.scope }),
  });
}

function artifactInputFromEnvelope(
  envelope: RunnerTransportMessage["envelope"],
): unknown {
  if (envelope.artifactId === undefined) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
  const payload = envelope.payload;
  if (typeof payload === "string") {
    return Object.freeze({
      artifactId: envelope.artifactId,
      body: payload,
    });
  }
  if (payload instanceof Uint8Array) {
    return Object.freeze({
      artifactId: envelope.artifactId,
      body: new Uint8Array(payload),
    });
  }
  if (!isPlainRecord(payload)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
  const hasBody = hasOwnDataProperty(payload, "body");
  const hasContent = hasOwnDataProperty(payload, "content");
  if (hasBody === hasContent) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
  const field = hasBody ? "body" : "content";
  const body = readOwnValue(payload, field);
  if (body === undefined) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }
  const metadata = hasOwnDataProperty(payload, "metadata")
    ? readOwnValue(payload, "metadata")
    : undefined;
  return Object.freeze({
    artifactId: envelope.artifactId,
    [field]: body instanceof Uint8Array ? new Uint8Array(body) : body,
    ...(metadata === undefined ? {} : { metadata }),
  });
}

function artifactScopeFromAccepted(
  accepted: RunnerTransportAcceptedMessage,
): Readonly<{
  projectId: RunnerTransportScope["projectId"];
  repositoryId: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  record: unknown;
}> {
  if (accepted.scope === undefined) {
    throw new RunnerTransportError("INVALID_MESSAGE", "scope");
  }
  const envelope = accepted.envelope;
  const taskId = envelope.taskId;
  const executionId = envelope.executionId;
  return Object.freeze({
    projectId: accepted.scope.projectId,
    repositoryId: accepted.scope.repositoryId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    record: Object.freeze({
      projectId: accepted.scope.projectId,
      repositoryId: accepted.scope.repositoryId,
      ...(taskId === undefined ? {} : { taskId }),
      ...(executionId === undefined ? {} : { executionId }),
      ...(envelope.artifactId === undefined
        ? {}
        : { artifactId: envelope.artifactId }),
    }),
  });
}

function isSuccessfulArtifactCompositionResult(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  return (
    readOwnValue(value, "status") === "SENT" &&
    readOwnValue(value, "sent") === true &&
    readOwnValue(value, "requiredArtifactComplete") === true &&
    readOwnValue(value, "completionAllowed") === true
  );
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
  readonly #artifactSecretComposition:
    | RunnerTransportArtifactSecretComposition
    | undefined;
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

    const artifactSecretComposition = readOwnValue(
      options,
      "artifactSecretComposition",
    );
    if (
      artifactSecretComposition !== undefined &&
      !isArtifactSecretComposition(artifactSecretComposition)
    ) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#artifactSecretComposition =
      artifactSecretComposition === undefined
        ? undefined
        : artifactSecretComposition;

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
      ...(message.providerPermissionEnvelope === undefined
        ? {}
        : { providerPermissionEnvelope: message.providerPermissionEnvelope }),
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

  /**
   * Authenticate an inbound Command before invoking the production
   * dispatcher. The dispatcher runs after the Session's serialization gate
   * releases so long-running Task execution cannot block Heartbeat or Lease
   * updates on the same Session.
   */
  async receiveCommandAndDispatch<Result>(
    value: unknown,
    dispatcher: RunnerTransportCommandDispatcher<Result>,
  ): Promise<Result> {
    if (typeof dispatcher !== "function") {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT", "message");
    }
    const accepted = await this.receiveCommand(value);
    return await dispatcher(accepted);
  }

  /** Explicit naming alias for callers that emphasize the auth boundary. */
  async dispatchAuthenticatedCommand<Result>(
    value: unknown,
    dispatcher: RunnerTransportCommandDispatcher<Result>,
  ): Promise<Result> {
    return await this.receiveCommandAndDispatch(value, dispatcher);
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
    const snapshot = snapshotArtifactMessage(value);
    return await this.runExclusive(async () => {
      const accepted = await this.authorizeMessage(
        snapshot,
        "OUTBOUND",
        "artifact",
      );
      const active = this.requireActiveSession();
      if (this.#artifactSecretComposition === undefined) {
        throw new RunnerTransportError(
          "ARTIFACT_SECRET_SCAN_REQUIRED",
          "message",
        );
      }
      await assertArtifactSnapshotDigest(accepted.envelope);
      const input = artifactInputFromEnvelope(accepted.envelope);
      const scope = artifactScopeFromAccepted(accepted);
      let channelSendFailed = false;
      let result: unknown;
      try {
        result = await this.#artifactSecretComposition.sendArtifact(
          scope,
          input,
          async () => {
            const frame = frameFromArtifactSnapshot(accepted);
            try {
              await active.channel.send(frame);
              return accepted;
            } catch {
              channelSendFailed = true;
              throw new Error("artifact transport send failed");
            }
          },
        );
      } catch (error: unknown) {
        if (error instanceof RunnerTransportError) throw error;
        throw new RunnerTransportError(
          "ARTIFACT_SECRET_SCAN_REQUIRED",
          "message",
        );
      }
      if (!isSuccessfulArtifactCompositionResult(result)) {
        if (channelSendFailed) {
          this.invalidateActiveSession();
          throw new RunnerTransportError("TRANSPORT_SEND_FAILED");
        }
        throw new RunnerTransportError(
          "ARTIFACT_SECRET_SCAN_REQUIRED",
          "message",
        );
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

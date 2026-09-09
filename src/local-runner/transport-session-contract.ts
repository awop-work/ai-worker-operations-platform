import type {
  ExecutionId,
  ProjectId,
  RestoreGeneration,
  RunnerId,
  SchemaVersion,
  TaskId,
  VersionedEnvelope,
} from "@/src/awop-protocol/contracts";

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
  "ARTIFACT_SECRET_SCAN_REQUIRED",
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
  ARTIFACT_SECRET_SCAN_REQUIRED:
    "Artifact Secret scanning is required before transport.",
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

/** The narrow C2 composition Port used by the automatic Artifact entry. */
export type RunnerTransportArtifactSecretComposition = Readonly<{
  sendArtifact(
    scope: Readonly<{
      projectId: ProjectId;
      repositoryId: string;
      taskId?: TaskId;
      executionId?: ExecutionId;
      record: unknown;
    }>,
    input: unknown,
    send: (
      value: unknown,
    ) => unknown | PromiseLike<unknown>,
  ): unknown | PromiseLike<unknown>;
}>;

export type RunnerTransportMessage = Readonly<{
  sessionId: RunnerSessionId;
  kind: RunnerTransportMessageKind;
  envelope: VersionedEnvelope<unknown>;
  scope?: RunnerTransportScope;
}>;

/** Parsed-only metadata extracted from an authenticated command payload. */
export type RunnerTransportParsedMessage = RunnerTransportMessage & Readonly<{
  providerPermissionEnvelope?: unknown;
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
  /** Extracted command payload metadata; never an additional Queue scope key. */
  providerPermissionEnvelope?: unknown;
}>;

/**
 * A dispatcher receives only a message that has already crossed the
 * authenticated Session boundary. The raw wire value is never passed to the
 * dispatcher.
 */
export type RunnerTransportCommandDispatcher<Result> = (
  message: RunnerTransportAcceptedMessage,
) => Result | PromiseLike<Result>;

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
  inspect(restoreGeneration: unknown): Promise<unknown>;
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
  /** Optional only for construction; sendArtifact remains fail-closed when absent. */
  artifactSecretComposition?: unknown;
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

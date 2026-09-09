import type {
  ExecutionId,
  ProjectId,
  RestoreGeneration,
  RunnerId,
  SchemaVersion,
  TaskId,
  VersionedEnvelope,
} from "./contracts.js";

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

export type RunnerTransportConnectRequest = Readonly<{
  protocol: RunnerTransportProtocol;
  controlServerOrigin: string;
  runnerId: RunnerId;
  sessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
  supportedSchemaVersions: readonly SchemaVersion[];
  previousSessionId?: RunnerSessionId;
}>;

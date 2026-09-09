import { randomUUID } from "node:crypto";

import { parseCanonicalControlServerOrigin } from "@/src/awop-protocol/pairing-client";
import {
  RUNNER_TRANSPORT_MESSAGE_KINDS,
  RunnerTransportError,
} from "./transport-session-contract.js";
import type {
  RunnerSession,
  RunnerSessionId,
  RunnerTransportLease,
  RunnerTransportMessage,
  RunnerTransportMessageKind,
  RunnerTransportParsedMessage,
  RunnerTransportProtocol,
  RunnerTransportScope,
} from "./transport-session-contract.js";
import {
  SHARED_SCHEMA_VERSION,
  createEnvelope,
  parseExecutionId,
  parseProjectId,
  parseSchemaVersion,
  parseTaskId,
  validateEnvelope,
  type ExecutionId,
  type ProjectId,
  type SchemaVersion,
  type TaskId,
  type VersionedEnvelope,
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

export type InputRecord = Record<string, unknown>;

export type ParsedMessage = RunnerTransportParsedMessage;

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

export function isPlainRecord(value: unknown): value is InputRecord {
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

export function hasOwnDataProperty(value: InputRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

export function readOwnValue(value: InputRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

export function hasOnlyKeys(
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

export function isSafeOpaqueString(value: unknown, maximumLength = 512): value is string {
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

export function parseProtocol(value: unknown): RunnerTransportProtocol {
  if (value === "https" || value === "wss") return value;
  throw new RunnerTransportError("UNSUPPORTED_PROTOCOL", "protocol");
}

export function parseOrigin(value: unknown): string {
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

export function parseSupportedSchemaVersions(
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

export function parseSessionId(value: unknown): RunnerSessionId {
  if (!isSafeOpaqueString(value, 256)) {
    throw new RunnerTransportError("INVALID_SESSION_ID", "sessionId");
  }
  return value;
}

export function parseMessageKind(value: unknown): RunnerTransportMessageKind {
  if (typeof value === "string" && MESSAGE_KIND_SET.has(value)) {
    return value as RunnerTransportMessageKind;
  }
  throw new RunnerTransportError("INVALID_MESSAGE", "message");
}

export function parseScope(value: unknown): RunnerTransportScope {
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

export function parseLeaseInput(value: unknown): RunnerTransportLease {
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

export function parseEnvelope(value: unknown): VersionedEnvelope<unknown> {
  try {
    return validateEnvelope(value);
  } catch {
    throw new RunnerTransportError("INVALID_ENVELOPE", "message");
  }
}

export function requiredEnvelopeIdentifierPresent(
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

export function parseMessage(value: unknown): ParsedMessage {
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

  const payload = envelope.payload;
  const providerPermissionEnvelope =
    kind === "command" &&
    isPlainRecord(payload) &&
    hasOwnDataProperty(payload, "providerPermissionEnvelope")
      ? readOwnValue(payload, "providerPermissionEnvelope")
      : undefined;
  return Object.freeze({
    sessionId,
    kind,
    envelope,
    scope,
    ...(providerPermissionEnvelope === undefined
      ? {}
      : { providerPermissionEnvelope }),
  });
}

type HeartbeatEnvelopeIdentifiers = Readonly<
  Partial<{
    projectId: ProjectId;
    taskId: TaskId;
    executionId: ExecutionId;
  }>
>;

export async function createHeartbeatMessage(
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

export function operationForKind(kind: RunnerTransportMessageKind): string | undefined {
  return PROTECTED_OPERATION_FOR_KIND[kind];
}

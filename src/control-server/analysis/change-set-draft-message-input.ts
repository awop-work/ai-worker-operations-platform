import {
  CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY,
  ChangeSetDraftIngressError,
  type ChangeSetDraftIngressErrorCode,
  type ChangeSetDraftIngressField,
  type ParsedDraftMessage,
} from "./change-set-draft-ingress-contract.js";
import {
  assertKnownFields,
  isPlainRecord,
  optionalField,
  parseOpaqueText,
  parseProjectIdValue,
  parseTaskIdValue,
  requiredField,
} from "./change-set-draft-payload-input.js";
import {
  parseResultId,
  validateEnvelope,
  type ProjectId,
  type VersionedEnvelope,
} from "@/src/awop-protocol/contracts";

const MESSAGE_FIELDS = ["sessionId", "kind", "envelope", "scope"] as const;
const SCOPE_FIELDS = ["projectId", "repositoryId", "operationKey", "record"] as const;
const SCOPE_RECORD_FIELDS = [
  "projectId",
  "repositoryId",
  "taskId",
  "baseMapVersionId",
] as const;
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

function fail(
  code: ChangeSetDraftIngressErrorCode,
  field?: ChangeSetDraftIngressField,
): never {
  throw new ChangeSetDraftIngressError(code, field);
}

function parseSafeSessionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  return value;
}

function parseScopeRecord(value: unknown): {
  projectId: ProjectId;
  repositoryId?: string;
  taskId?: string;
  baseMapVersionId?: string;
} {
  if (!isPlainRecord(value)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  assertKnownFields(
    value,
    SCOPE_RECORD_FIELDS,
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  const projectId = parseProjectIdValue(
    requiredField(value, "projectId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE),
  );
  const repositoryIdValue = optionalField(value, "repositoryId");
  const taskIdValue = optionalField(value, "taskId");
  const baseMapVersionIdValue = optionalField(value, "baseMapVersionId");
  return {
    projectId,
    ...(repositoryIdValue === undefined
      ? {}
      : { repositoryId: parseOpaqueText(repositoryIdValue) }),
    ...(taskIdValue === undefined
      ? {}
      : { taskId: parseTaskIdValue(taskIdValue) }),
    ...(baseMapVersionIdValue === undefined
      ? {}
      : { baseMapVersionId: parseOpaqueText(baseMapVersionIdValue) }),
  };
}

export function parseResultMessage(value: unknown): ParsedDraftMessage {
  if (!isPlainRecord(value)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  assertKnownFields(
    value,
    MESSAGE_FIELDS,
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  parseSafeSessionId(
    requiredField(value, "sessionId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE),
  );
  if (
    requiredField(value, "kind", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE) !==
    "result"
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  const envelopeValue = requiredField(
    value,
    "envelope",
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  if (!isPlainRecord(envelopeValue)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  assertKnownFields(
    envelopeValue,
    ENVELOPE_FIELDS,
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  let envelope: VersionedEnvelope<unknown>;
  try {
    envelope = validateEnvelope(envelopeValue);
    parseResultId(envelope.resultId);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  const scopeValue = requiredField(
    value,
    "scope",
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  if (!isPlainRecord(scopeValue)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  assertKnownFields(
    scopeValue,
    SCOPE_FIELDS,
    CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  );
  const projectId = parseProjectIdValue(
    requiredField(scopeValue, "projectId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE),
  );
  const repositoryId = parseOpaqueText(
    requiredField(scopeValue, "repositoryId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE),
  );
  if (
    requiredField(scopeValue, "operationKey", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE) !==
    CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  const record = parseScopeRecord(
    requiredField(scopeValue, "record", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE),
  );
  if (
    record.projectId !== projectId ||
    (record.repositoryId !== undefined && record.repositoryId !== repositoryId)
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  if (envelope.projectId !== undefined && envelope.projectId !== projectId) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  if (
    envelope.taskId !== undefined &&
    record.taskId !== undefined &&
    envelope.taskId !== record.taskId
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  return Object.freeze({
    envelope,
    projectId,
    repositoryId,
    ...(record.taskId === undefined ? {} : { taskId: record.taskId }),
    ...(record.baseMapVersionId === undefined
      ? {}
      : { baseMapVersionId: record.baseMapVersionId }),
  });
}

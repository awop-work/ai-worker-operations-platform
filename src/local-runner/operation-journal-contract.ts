import {
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseTaskId,
  type ExecutionId,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";
import {
  OPERATION_JOURNAL_OPERATION_KINDS,
  OPERATION_JOURNAL_NOTIFICATION_STATUSES,
  OPERATION_JOURNAL_STATUSES,
  OperationJournalError,
  type OperationJournalErrorCode,
  type OperationJournalField,
  type OperationJournalJsonValue,
  type OperationJournalOperationKind,
  type OperationJournalNotificationStatus,
  type OperationJournalRecord,
  type OperationJournalReplayContext,
  type OperationJournalStatus,
  type OperationJournalStoredResult,
} from "./operation-journal.js";

export type MutableOperationJournalRecord = {
  -readonly [Key in keyof OperationJournalRecord]: OperationJournalRecord[Key];
};


type DataRecord = Record<string, unknown>;

const RECORD_FIELDS = [
  "operationId",
  "payloadDigest",
  "taskId",
  "executionId",
  "sessionId",
  "restoreGeneration",
  "status",
  "operationKind",
  "intent",
  "preState",
  "result",
  "postState",
  "notificationStatus",
  "createdAt",
  "updatedAt",
] as const;

const JOURNAL_INTENT_FIELDS = ["operationKind", "intent", "preState"] as const;
const JOURNAL_RESULT_FIELDS = [
  "result",
  "postState",
  "notificationStatus",
] as const;
const JOURNAL_LIFECYCLE_FIELDS = [
  ...JOURNAL_INTENT_FIELDS,
  ...JOURNAL_RESULT_FIELDS,
] as const;

export function fail(
  code: OperationJournalErrorCode = "OPERATION_JOURNAL_INPUT_INVALID",
  field?: OperationJournalField,
): never {
  throw new OperationJournalError(code, field);
}

export function isPlainRecord(value: unknown): value is DataRecord {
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

export function readOwnDataProperty(value: DataRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

export function hasOwnDataProperty(value: DataRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

export function hasOnlyDataProperties(
  value: DataRecord,
  fields: readonly string[],
): boolean {
  try {
    const keys = Reflect.ownKeys(value);
    return keys.every(
      (key) =>
        typeof key === "string" &&
        fields.includes(key) &&
        hasOwnDataProperty(value, key),
    );
  } catch {
    return false;
  }
}

export function parseStatus(value: unknown): OperationJournalStatus {
  if (
    typeof value === "string" &&
    (OPERATION_JOURNAL_STATUSES as readonly string[]).includes(value)
  ) {
    return value as OperationJournalStatus;
  }
  return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
}

export function parseOperationKind(value: unknown): OperationJournalOperationKind {
  if (
    typeof value === "string" &&
    (OPERATION_JOURNAL_OPERATION_KINDS as readonly string[]).includes(value)
  ) {
    return value as OperationJournalOperationKind;
  }
  return fail("OPERATION_JOURNAL_INPUT_INVALID", "operationKind");
}

export function parseNotificationStatus(
  value: unknown,
): OperationJournalNotificationStatus {
  if (
    typeof value === "string" &&
    (OPERATION_JOURNAL_NOTIFICATION_STATUSES as readonly string[]).includes(value)
  ) {
    return value as OperationJournalNotificationStatus;
  }
  return fail("OPERATION_JOURNAL_INPUT_INVALID", "notificationStatus");
}

export function parseJsonValue(
  value: unknown,
  field: "intent" | "preState" | "result" | "postState",
): OperationJournalJsonValue {
  const ancestors = new WeakSet<object>();

  const parse = (candidate: unknown): OperationJournalJsonValue => {
    if (candidate === null) return null;
    if (typeof candidate === "string" || typeof candidate === "boolean") {
      return candidate;
    }
    if (typeof candidate === "number") {
      if (Number.isFinite(candidate)) return candidate;
      return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
    }
    if (typeof candidate !== "object") {
      return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
    }

    if (ancestors.has(candidate)) {
      return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
    }
    ancestors.add(candidate);
    try {
      if (Array.isArray(candidate)) {
        const parsedArray = candidate.map(parse);
        return Object.freeze(parsedArray);
      }

      if (!isPlainRecord(candidate) || !hasOnlyDataProperties(candidate, Object.keys(candidate))) {
        return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
      }

      const parsedObject: Record<string, OperationJournalJsonValue> = {};
      for (const key of Object.keys(candidate)) {
        Object.defineProperty(parsedObject, key, {
          configurable: true,
          enumerable: true,
          value: parse(readOwnDataProperty(candidate, key)),
          writable: true,
        });
      }
      return Object.freeze(parsedObject);
    } finally {
      ancestors.delete(candidate);
    }
  };

  return parse(value);
}

export function parseSessionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "sessionId");
  }
  return value;
}

export function parseTimestamp(value: unknown, field: "createdAt" | "updatedAt"): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
  }
  return value;
}

export function parseFilePath(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "filePath");
  }
  return value;
}

export function parseRecord(
  value: unknown,
  errorCode: "OPERATION_JOURNAL_INPUT_INVALID" | "OPERATION_JOURNAL_STORAGE_INVALID",
): OperationJournalRecord {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, RECORD_FIELDS)) {
    return fail(errorCode);
  }

  const operationIdValue = readOwnDataProperty(value, "operationId");
  const payloadDigestValue = readOwnDataProperty(value, "payloadDigest");
  const taskIdValue = readOwnDataProperty(value, "taskId");
  const executionIdValue = readOwnDataProperty(value, "executionId");
  const sessionIdValue = readOwnDataProperty(value, "sessionId");
  const restoreGenerationValue = readOwnDataProperty(value, "restoreGeneration");
  const statusValue = readOwnDataProperty(value, "status");
  const operationKindValue = readOwnDataProperty(value, "operationKind");
  const intentValue = readOwnDataProperty(value, "intent");
  const preStateValue = readOwnDataProperty(value, "preState");
  const resultValue = readOwnDataProperty(value, "result");
  const postStateValue = readOwnDataProperty(value, "postState");
  const notificationStatusValue = readOwnDataProperty(
    value,
    "notificationStatus",
  );
  const createdAtValue = readOwnDataProperty(value, "createdAt");
  const updatedAtValue = readOwnDataProperty(value, "updatedAt");

  try {
    const parsed: MutableOperationJournalRecord = {
      operationId: parseOperationId(operationIdValue),
      payloadDigest: parsePayloadDigest(payloadDigestValue),
      taskId: parseTaskId(taskIdValue),
      executionId: parseExecutionId(executionIdValue),
      sessionId: parseSessionId(sessionIdValue),
      restoreGeneration: parseRestoreGeneration(restoreGenerationValue),
      status: parseStatus(statusValue),
      createdAt: parseTimestamp(createdAtValue, "createdAt"),
      updatedAt: parseTimestamp(updatedAtValue, "updatedAt"),
    };
    if (hasOwnDataProperty(value, "operationKind")) {
      parsed.operationKind = parseOperationKind(operationKindValue);
    }
    if (hasOwnDataProperty(value, "intent")) {
      parsed.intent = parseJsonValue(intentValue, "intent");
    }
    if (hasOwnDataProperty(value, "preState")) {
      parsed.preState = parseJsonValue(preStateValue, "preState");
    }
    if (hasOwnDataProperty(value, "result")) {
      parsed.result = parseJsonValue(resultValue, "result");
    }
    if (hasOwnDataProperty(value, "postState")) {
      parsed.postState = parseJsonValue(postStateValue, "postState");
    }
    if (hasOwnDataProperty(value, "notificationStatus")) {
      parsed.notificationStatus = parseNotificationStatus(notificationStatusValue);
    }
    if (parsed.updatedAt < parsed.createdAt) {
      return fail(errorCode, "updatedAt");
    }
    validateRecordLifecycle(parsed, errorCode);
    return Object.freeze(parsed);
  } catch (error: unknown) {
    if (error instanceof OperationJournalError) {
      if (errorCode === "OPERATION_JOURNAL_STORAGE_INVALID") {
        throw new OperationJournalError(errorCode, error.field);
      }
      throw error;
    }
    return fail(errorCode);
  }
}

export function validateRecordLifecycle(
  record: MutableOperationJournalRecord,
  errorCode: "OPERATION_JOURNAL_INPUT_INVALID" | "OPERATION_JOURNAL_STORAGE_INVALID",
): void {
  const hasField = (field: string): boolean =>
    hasOwnDataProperty(record as DataRecord, field);

  if (record.status === "RECEIVED") {
    if (JOURNAL_LIFECYCLE_FIELDS.some(hasField)) {
      return fail(errorCode, "status");
    }
    return;
  }

  const missingIntentField = JOURNAL_INTENT_FIELDS.find(
    (field) => !hasField(field),
  );
  if (missingIntentField !== undefined) {
    return fail(errorCode, missingIntentField);
  }

  if (record.status === "STARTED") {
    if (JOURNAL_RESULT_FIELDS.some(hasField)) {
      return fail(errorCode, "result");
    }
    return;
  }

  const missingResultField = JOURNAL_RESULT_FIELDS.find(
    (field) => !hasField(field),
  );
  if (missingResultField !== undefined) {
    return fail(errorCode, missingResultField);
  }
}

export function parseCreateInput(
  value: unknown,
  now: number,
): OperationJournalRecord {
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, RECORD_FIELDS) ||
    !hasOwnDataProperty(value, "operationId") ||
    !hasOwnDataProperty(value, "payloadDigest") ||
    !hasOwnDataProperty(value, "taskId") ||
    !hasOwnDataProperty(value, "executionId") ||
    !hasOwnDataProperty(value, "sessionId") ||
    !hasOwnDataProperty(value, "restoreGeneration") ||
    !hasOwnDataProperty(value, "status")
  ) {
    return fail();
  }

  const status = parseStatus(readOwnDataProperty(value, "status"));
  if (status !== "RECEIVED") {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
  }
  if (JOURNAL_LIFECYCLE_FIELDS.some((field) => hasOwnDataProperty(value, field))) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
  }

  const suppliedCreatedAt = hasOwnDataProperty(value, "createdAt")
    ? readOwnDataProperty(value, "createdAt")
    : undefined;
  const createdAtValue = hasOwnDataProperty(value, "createdAt")
    ? suppliedCreatedAt
    : now;
  const suppliedUpdatedAt = hasOwnDataProperty(value, "updatedAt")
    ? readOwnDataProperty(value, "updatedAt")
    : undefined;
  const updatedAtValue = hasOwnDataProperty(value, "updatedAt")
    ? suppliedUpdatedAt
    : createdAtValue;

  return parseRecord(
    {
      operationId: readOwnDataProperty(value, "operationId"),
      payloadDigest: readOwnDataProperty(value, "payloadDigest"),
      taskId: readOwnDataProperty(value, "taskId"),
      executionId: readOwnDataProperty(value, "executionId"),
      sessionId: readOwnDataProperty(value, "sessionId"),
      restoreGeneration: readOwnDataProperty(value, "restoreGeneration"),
      status,
      createdAt: createdAtValue,
      updatedAt: updatedAtValue,
    },
    "OPERATION_JOURNAL_INPUT_INVALID",
  );
}

export function parseIntentInput(
  value: unknown,
  now: number,
): OperationJournalRecord {
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, RECORD_FIELDS) ||
    !hasOwnDataProperty(value, "operationKind") ||
    !hasOwnDataProperty(value, "intent") ||
    !hasOwnDataProperty(value, "preState")
  ) {
    return fail();
  }

  const inputStatus = parseStatus(readOwnDataProperty(value, "status"));
  if (inputStatus !== "RECEIVED") {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
  }
  if (JOURNAL_RESULT_FIELDS.some((field) => hasOwnDataProperty(value, field))) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
  }

  const baseInput: Record<string, unknown> = {
    operationId: readOwnDataProperty(value, "operationId"),
    payloadDigest: readOwnDataProperty(value, "payloadDigest"),
    taskId: readOwnDataProperty(value, "taskId"),
    executionId: readOwnDataProperty(value, "executionId"),
    sessionId: readOwnDataProperty(value, "sessionId"),
    restoreGeneration: readOwnDataProperty(value, "restoreGeneration"),
    status: "RECEIVED",
  };
  if (hasOwnDataProperty(value, "createdAt")) {
    baseInput.createdAt = readOwnDataProperty(value, "createdAt");
  }
  if (hasOwnDataProperty(value, "updatedAt")) {
    baseInput.updatedAt = readOwnDataProperty(value, "updatedAt");
  }
  const base = parseCreateInput(baseInput, now);
  return parseRecord(
    {
      ...base,
      status: "STARTED",
      operationKind: readOwnDataProperty(value, "operationKind"),
      intent: readOwnDataProperty(value, "intent"),
      preState: readOwnDataProperty(value, "preState"),
    },
    "OPERATION_JOURNAL_INPUT_INVALID",
  );
}

export function parseReceiveCandidate(
  value: unknown,
  now: number,
): OperationJournalRecord {
  if (!isPlainRecord(value)) {
    return fail();
  }

  const hasOperationKind = hasOwnDataProperty(value, "operationKind");
  const hasIntent = hasOwnDataProperty(value, "intent");
  const hasPreState = hasOwnDataProperty(value, "preState");
  const lifecycleFieldCount =
    Number(hasOperationKind) + Number(hasIntent) + Number(hasPreState);
  if (lifecycleFieldCount === 3) {
    return parseIntentInput(value, now);
  }
  if (lifecycleFieldCount !== 0) {
    return fail("OPERATION_JOURNAL_INTENT_REQUIRED", "intent");
  }
  return parseCreateInput(value, now);
}

export function parseResultInput(value: unknown): Readonly<{
  status: Extract<OperationJournalStatus, "SUCCEEDED" | "FAILED" | "UNKNOWN">;
  result: OperationJournalJsonValue;
  postState: OperationJournalJsonValue;
  notificationStatus: OperationJournalNotificationStatus;
}> {
  if (
    !isPlainRecord(value) ||
    !hasOwnDataProperty(value, "status") ||
    !hasOwnDataProperty(value, "result") ||
    !hasOwnDataProperty(value, "postState") ||
    !hasOwnDataProperty(value, "notificationStatus")
  ) {
    return fail();
  }

  const status = parseStatus(readOwnDataProperty(value, "status"));
  if (status !== "SUCCEEDED" && status !== "FAILED" && status !== "UNKNOWN") {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
  }

  return Object.freeze({
    status,
    result: parseJsonValue(readOwnDataProperty(value, "result"), "result"),
    postState: parseJsonValue(
      readOwnDataProperty(value, "postState"),
      "postState",
    ),
    notificationStatus: parseNotificationStatus(
      readOwnDataProperty(value, "notificationStatus"),
    ),
  });
}

export function parseReplayContext(
  value: unknown,
): OperationJournalReplayContext {
  const contextFields = [
    "executionId",
    "sessionId",
    "restoreGeneration",
    "currentExecutionId",
    "currentSessionId",
    "currentRestoreGeneration",
  ] as const;
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, contextFields)
  ) {
    return fail();
  }

  const hasCurrentContext =
    hasOwnDataProperty(value, "currentExecutionId") ||
    hasOwnDataProperty(value, "currentSessionId") ||
    hasOwnDataProperty(value, "currentRestoreGeneration");
  const hasRecordContext =
    hasOwnDataProperty(value, "executionId") ||
    hasOwnDataProperty(value, "sessionId") ||
    hasOwnDataProperty(value, "restoreGeneration");
  if (hasCurrentContext === hasRecordContext) {
    return fail();
  }

  const executionIdField = hasCurrentContext
    ? "currentExecutionId"
    : "executionId";
  const sessionIdField = hasCurrentContext ? "currentSessionId" : "sessionId";
  const restoreGenerationField = hasCurrentContext
    ? "currentRestoreGeneration"
    : "restoreGeneration";
  if (
    !hasOwnDataProperty(value, executionIdField) ||
    !hasOwnDataProperty(value, sessionIdField) ||
    !hasOwnDataProperty(value, restoreGenerationField)
  ) {
    return fail();
  }

  let executionId: ExecutionId;
  try {
    executionId = parseExecutionId(readOwnDataProperty(value, executionIdField));
  } catch {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "executionId");
  }

  let sessionId: string;
  try {
    sessionId = parseSessionId(readOwnDataProperty(value, sessionIdField));
  } catch {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "sessionId");
  }

  let restoreGeneration: RestoreGeneration;
  try {
    restoreGeneration = parseRestoreGeneration(
      readOwnDataProperty(value, restoreGenerationField),
    );
  } catch {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "restoreGeneration");
  }

  return Object.freeze({ executionId, sessionId, restoreGeneration });
}

export function storedResultFromRecord(
  record: OperationJournalRecord,
): OperationJournalStoredResult | null {
  if (
    record.result === undefined ||
    record.preState === undefined ||
    record.postState === undefined ||
    record.notificationStatus === undefined ||
    (record.status !== "SUCCEEDED" &&
      record.status !== "FAILED" &&
      record.status !== "UNKNOWN")
  ) {
    return null;
  }

  return Object.freeze({
    status: record.status,
    result: record.result,
    preState: record.preState,
    postState: record.postState,
    notificationStatus: record.notificationStatus,
  });
}

export function assertReplayContext(
  record: OperationJournalRecord,
  context: OperationJournalReplayContext,
): void {
  if (record.executionId !== context.executionId) {
    return fail("OPERATION_JOURNAL_STALE_EXECUTION", "executionId");
  }
  if (record.sessionId !== context.sessionId) {
    return fail("OPERATION_JOURNAL_STALE_SESSION", "sessionId");
  }
  if (record.restoreGeneration !== context.restoreGeneration) {
    return fail(
      "OPERATION_JOURNAL_STALE_RESTORE_GENERATION",
      "restoreGeneration",
    );
  }
}

export function isTerminalStatus(
  status: OperationJournalStatus,
): status is Extract<OperationJournalStatus, "SUCCEEDED" | "FAILED" | "UNKNOWN"> {
  return status === "SUCCEEDED" || status === "FAILED" || status === "UNKNOWN";
}

export function assertStatusTransition(
  current: OperationJournalRecord,
  target: OperationJournalStatus,
): void {
  if (isTerminalStatus(current.status)) {
    return fail("OPERATION_JOURNAL_RESULT_FINALIZED");
  }
  if (current.status === "RECEIVED" && target !== "RECEIVED") {
    return fail("OPERATION_JOURNAL_STATE_TRANSITION_INVALID", "status");
  }
  if (current.status === "STARTED" && target !== "STARTED") {
    return fail("OPERATION_JOURNAL_STATE_TRANSITION_INVALID", "status");
  }
}

export function assertRecordIdentity(
  current: OperationJournalRecord,
  candidate: OperationJournalRecord,
): void {
  if (current.payloadDigest !== candidate.payloadDigest) {
    return fail("OPERATION_JOURNAL_PAYLOAD_MISMATCH", "payloadDigest");
  }
  if (current.taskId !== candidate.taskId) {
    return fail("OPERATION_JOURNAL_IDENTITY_MISMATCH", "taskId");
  }
  if (current.executionId !== candidate.executionId) {
    return fail("OPERATION_JOURNAL_STALE_EXECUTION", "executionId");
  }
  if (current.sessionId !== candidate.sessionId) {
    return fail("OPERATION_JOURNAL_STALE_SESSION", "sessionId");
  }
  if (current.restoreGeneration !== candidate.restoreGeneration) {
    return fail(
      "OPERATION_JOURNAL_STALE_RESTORE_GENERATION",
      "restoreGeneration",
    );
  }
}

export function parseNow(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "updatedAt");
  }
  return value;
}

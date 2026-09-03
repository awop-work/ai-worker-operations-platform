import { randomUUID } from "node:crypto";
import { promises as nodeFileSystem } from "node:fs";
import { dirname, basename, join } from "node:path";

import {
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseTaskId,
  type ExecutionId,
  type OperationId,
  type PayloadDigest,
  type RestoreGeneration,
  type TaskId,
} from "@/src/shared/contracts.js";

export const OPERATION_JOURNAL_SCHEMA_VERSION = 1 as const;

export const OPERATION_JOURNAL_STATUSES = [
  "RECEIVED",
  "STARTED",
  "SUCCEEDED",
  "FAILED",
  "UNKNOWN",
] as const;

export type OperationJournalStatus =
  (typeof OPERATION_JOURNAL_STATUSES)[number];

export const OPERATION_JOURNAL_RECEIVE_OUTCOMES = [
  "NEW",
  "DUPLICATE",
  "REPLAY",
] as const;

export type OperationJournalReceiveOutcome =
  (typeof OPERATION_JOURNAL_RECEIVE_OUTCOMES)[number];

export const OPERATION_JOURNAL_OPERATION_KINDS = [
  "COMMAND",
  "TEST",
  "GIT_EXTERNAL",
] as const;

export type OperationJournalOperationKind =
  (typeof OPERATION_JOURNAL_OPERATION_KINDS)[number];

export const OPERATION_JOURNAL_NOTIFICATION_STATUSES = [
  "NOT_NOTIFIED",
  "NOTIFIED",
] as const;

export type OperationJournalNotificationStatus =
  (typeof OPERATION_JOURNAL_NOTIFICATION_STATUSES)[number];

export type OperationJournalJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly OperationJournalJsonValue[]
  | Readonly<{ [key: string]: OperationJournalJsonValue }>;

export const OPERATION_JOURNAL_ERROR_CODES = [
  "OPERATION_JOURNAL_INPUT_INVALID",
  "OPERATION_JOURNAL_NOT_FOUND",
  "OPERATION_JOURNAL_DUPLICATE",
  "OPERATION_JOURNAL_INTENT_REQUIRED",
  "OPERATION_JOURNAL_RESULT_FINALIZED",
  "OPERATION_JOURNAL_STATE_TRANSITION_INVALID",
  "OPERATION_JOURNAL_PAYLOAD_MISMATCH",
  "OPERATION_JOURNAL_IDENTITY_MISMATCH",
  "OPERATION_JOURNAL_STALE_EXECUTION",
  "OPERATION_JOURNAL_STALE_SESSION",
  "OPERATION_JOURNAL_STALE_RESTORE_GENERATION",
  "OPERATION_JOURNAL_READ_FAILED",
  "OPERATION_JOURNAL_WRITE_FAILED",
  "OPERATION_JOURNAL_STORAGE_INVALID",
] as const;

export type OperationJournalErrorCode =
  (typeof OPERATION_JOURNAL_ERROR_CODES)[number];

export type OperationJournalField =
  | "operationId"
  | "payloadDigest"
  | "taskId"
  | "executionId"
  | "sessionId"
  | "restoreGeneration"
  | "status"
  | "operationKind"
  | "intent"
  | "preState"
  | "result"
  | "postState"
  | "notificationStatus"
  | "createdAt"
  | "updatedAt"
  | "filePath";

/** Journal errors expose only a stable code and safe field name. */
export class OperationJournalError extends Error {
  constructor(
    readonly code: OperationJournalErrorCode,
    readonly field?: OperationJournalField,
  ) {
    const message =
      code === "OPERATION_JOURNAL_INPUT_INVALID" && field !== undefined
        ? `Operation Journal input is invalid: ${field}.`
        : code === "OPERATION_JOURNAL_NOT_FOUND"
          ? "Operation Journal record was not found."
          : code === "OPERATION_JOURNAL_DUPLICATE"
            ? "Operation Journal record already exists."
            : code === "OPERATION_JOURNAL_INTENT_REQUIRED"
              ? "Operation Journal intent must be persisted before its result."
              : code === "OPERATION_JOURNAL_RESULT_FINALIZED"
                ? "Operation Journal result is already finalized."
                : code === "OPERATION_JOURNAL_STATE_TRANSITION_INVALID"
                  ? "Operation Journal state transition is not allowed."
                  : code === "OPERATION_JOURNAL_PAYLOAD_MISMATCH"
                    ? "Operation Journal payload does not match the stored operation."
                    : code === "OPERATION_JOURNAL_IDENTITY_MISMATCH"
                      ? "Operation Journal identity does not match the stored operation."
                      : code === "OPERATION_JOURNAL_STALE_EXECUTION"
                        ? "Operation Journal execution is stale."
                        : code === "OPERATION_JOURNAL_STALE_SESSION"
                          ? "Operation Journal session is stale."
                          : code === "OPERATION_JOURNAL_STALE_RESTORE_GENERATION"
                            ? "Operation Journal restore generation is stale."
                            : code === "OPERATION_JOURNAL_READ_FAILED"
                              ? "Operation Journal could not be read."
                              : code === "OPERATION_JOURNAL_STORAGE_INVALID"
                                ? "Operation Journal storage is invalid."
                                : "Operation Journal could not be written.";
    super(message);
    this.name = "OperationJournalError";
  }
}

export type OperationJournalRecord = Readonly<{
  operationId: OperationId;
  payloadDigest: PayloadDigest;
  taskId: TaskId;
  executionId: ExecutionId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  status: OperationJournalStatus;
  operationKind?: OperationJournalOperationKind;
  intent?: OperationJournalJsonValue;
  preState?: OperationJournalJsonValue;
  result?: OperationJournalJsonValue;
  postState?: OperationJournalJsonValue;
  notificationStatus?: OperationJournalNotificationStatus;
  createdAt: number;
  updatedAt: number;
}>;

type MutableOperationJournalRecord = {
  -readonly [Key in keyof OperationJournalRecord]: OperationJournalRecord[Key];
};

export type OperationJournalRecordInput = Readonly<{
  operationId: unknown;
  payloadDigest: unknown;
  taskId: unknown;
  executionId: unknown;
  sessionId: unknown;
  restoreGeneration: unknown;
  status: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}>;

export type OperationJournalIntentInput = Readonly<
  OperationJournalRecordInput & {
    operationKind: unknown;
    intent: unknown;
    preState: unknown;
  }
>;

export type OperationJournalResultInput = Readonly<{
  status: unknown;
  result: unknown;
  postState: unknown;
  notificationStatus: unknown;
}>;

export type OperationJournalStoredResult = Readonly<{
  status: Extract<OperationJournalStatus, "SUCCEEDED" | "FAILED" | "UNKNOWN">;
  result: OperationJournalJsonValue;
  preState: OperationJournalJsonValue;
  postState: OperationJournalJsonValue;
  notificationStatus: OperationJournalNotificationStatus;
}>;

export type OperationJournalReplayContextInput =
  | Readonly<{
      executionId: unknown;
      sessionId: unknown;
      restoreGeneration: unknown;
    }>
  | Readonly<{
      currentExecutionId: unknown;
      currentSessionId: unknown;
      currentRestoreGeneration: unknown;
    }>;

export type OperationJournalReplayContext = Readonly<{
  executionId: ExecutionId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
}>;

export type OperationJournalReceiveInput = Readonly<
  OperationJournalRecordInput &
    Partial<{
      operationKind: unknown;
      intent: unknown;
      preState: unknown;
    }>
>;

export type OperationJournalReplayInput = Readonly<{
  operationId: unknown;
  payloadDigest: unknown;
}>;

export type OperationJournalReceiveResult =
  | Readonly<{
      outcome: "NEW";
      record: OperationJournalRecord;
    }>
  | Readonly<{
      outcome: "DUPLICATE";
      record: OperationJournalRecord;
    }>
  | Readonly<{
      outcome: "REPLAY";
      record: OperationJournalRecord;
      result: OperationJournalStoredResult;
    }>;

export type OperationJournalUpdateInput = Readonly<{
  status: unknown;
}>;

export interface OperationJournalFileSystem {
  readFile(path: string): Promise<string>;
  writeFile(
    path: string,
    data: string,
    options: Readonly<{
      encoding: "utf8";
      flag: "wx";
      mode: number;
    }>,
  ): Promise<void>;
  mkdir(path: string, options: Readonly<{ recursive: true }>): Promise<unknown>;
  rename(oldPath: string, newPath: string): Promise<void>;
  unlink(path: string): Promise<void>;
}

const defaultFileSystem: OperationJournalFileSystem = {
  readFile: (path) => nodeFileSystem.readFile(path, { encoding: "utf8" }),
  writeFile: (path, data, options) =>
    nodeFileSystem.writeFile(path, data, {
      encoding: options.encoding,
      flag: options.flag,
      mode: options.mode,
    }),
  mkdir: (path, options) => nodeFileSystem.mkdir(path, options),
  rename: (oldPath, newPath) => nodeFileSystem.rename(oldPath, newPath),
  unlink: (path) => nodeFileSystem.unlink(path),
};

type DataRecord = Record<string, unknown>;

type JournalDocument = Readonly<{
  schemaVersion: typeof OPERATION_JOURNAL_SCHEMA_VERSION;
  records: Readonly<Record<string, OperationJournalRecord>>;
}>;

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

function fail(
  code: OperationJournalErrorCode = "OPERATION_JOURNAL_INPUT_INVALID",
  field?: OperationJournalField,
): never {
  throw new OperationJournalError(code, field);
}

function isPlainRecord(value: unknown): value is DataRecord {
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

function readOwnDataProperty(value: DataRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOwnDataProperty(value: DataRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function hasOnlyDataProperties(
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

function parseStatus(value: unknown): OperationJournalStatus {
  if (
    typeof value === "string" &&
    (OPERATION_JOURNAL_STATUSES as readonly string[]).includes(value)
  ) {
    return value as OperationJournalStatus;
  }
  return fail("OPERATION_JOURNAL_INPUT_INVALID", "status");
}

function parseOperationKind(value: unknown): OperationJournalOperationKind {
  if (
    typeof value === "string" &&
    (OPERATION_JOURNAL_OPERATION_KINDS as readonly string[]).includes(value)
  ) {
    return value as OperationJournalOperationKind;
  }
  return fail("OPERATION_JOURNAL_INPUT_INVALID", "operationKind");
}

function parseNotificationStatus(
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

function parseJsonValue(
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

function parseSessionId(value: unknown): string {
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

function parseTimestamp(value: unknown, field: "createdAt" | "updatedAt"): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", field);
  }
  return value;
}

function parseFilePath(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "filePath");
  }
  return value;
}

function parseRecord(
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

function validateRecordLifecycle(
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

function parseCreateInput(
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

function parseIntentInput(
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

function parseReceiveCandidate(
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

function parseResultInput(value: unknown): Readonly<{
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

function parseReplayContext(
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

function storedResultFromRecord(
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

function assertReplayContext(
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

function isTerminalStatus(
  status: OperationJournalStatus,
): status is Extract<OperationJournalStatus, "SUCCEEDED" | "FAILED" | "UNKNOWN"> {
  return status === "SUCCEEDED" || status === "FAILED" || status === "UNKNOWN";
}

function assertStatusTransition(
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

function assertRecordIdentity(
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

function isFileNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    return Reflect.get(error, "code") === "ENOENT";
  } catch {
    return false;
  }
}

function createDocument(
  records: ReadonlyMap<OperationId, OperationJournalRecord>,
): JournalDocument {
  const serializedRecords: Record<string, OperationJournalRecord> = Object.create(null);
  for (const [operationId, record] of records) {
    Object.defineProperty(serializedRecords, operationId, {
      configurable: true,
      enumerable: true,
      value: record,
      writable: true,
    });
  }
  return Object.freeze({
    schemaVersion: OPERATION_JOURNAL_SCHEMA_VERSION,
    records: Object.freeze(serializedRecords),
  });
}

function parseDocument(value: unknown): Map<OperationId, OperationJournalRecord> {
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, ["schemaVersion", "records"])
  ) {
    return fail("OPERATION_JOURNAL_STORAGE_INVALID");
  }

  const schemaVersion = readOwnDataProperty(value, "schemaVersion");
  const recordsValue = readOwnDataProperty(value, "records");
  if (
    schemaVersion !== OPERATION_JOURNAL_SCHEMA_VERSION ||
    !isPlainRecord(recordsValue)
  ) {
    return fail("OPERATION_JOURNAL_STORAGE_INVALID");
  }

  const records = new Map<OperationId, OperationJournalRecord>();
  for (const operationId of Object.keys(recordsValue)) {
    const record = parseRecord(
      readOwnDataProperty(recordsValue, operationId),
      "OPERATION_JOURNAL_STORAGE_INVALID",
    );
    if (record.operationId !== operationId || records.has(record.operationId)) {
      return fail("OPERATION_JOURNAL_STORAGE_INVALID");
    }
    records.set(record.operationId, record);
  }
  return records;
}

function parseNow(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail("OPERATION_JOURNAL_INPUT_INVALID", "updatedAt");
  }
  return value;
}

export type OperationJournalOptions = Readonly<{
  /** The runner-local JSON file used for durable Journal records. */
  filePath?: unknown;
  /** Alias for callers that name the durable location `path`. */
  path?: unknown;
  fileSystem?: unknown;
  now?: () => number;
}>;

function isFileSystem(value: unknown): value is OperationJournalFileSystem {
  if (typeof value !== "object" || value === null) return false;
  try {
    return (
      typeof Reflect.get(value, "readFile") === "function" &&
      typeof Reflect.get(value, "writeFile") === "function" &&
      typeof Reflect.get(value, "mkdir") === "function" &&
      typeof Reflect.get(value, "rename") === "function" &&
      typeof Reflect.get(value, "unlink") === "function"
    );
  } catch {
    return false;
  }
}

/**
 * Durable Local Runner operation Journal.
 *
 * Every record contains operation identity and execution metadata. STARTED and
 * terminal records additionally contain validated Intent and Result lifecycle
 * data.
 */
export class OperationJournal {
  readonly #filePath: string;
  readonly #fileSystem: OperationJournalFileSystem;
  readonly #now: () => number;
  #mutation: Promise<void> = Promise.resolve();

  constructor(options: OperationJournalOptions) {
    if (!isPlainRecord(options)) {
      throw new OperationJournalError("OPERATION_JOURNAL_INPUT_INVALID");
    }

    const filePathValue =
      hasOwnDataProperty(options, "filePath")
        ? readOwnDataProperty(options, "filePath")
        : readOwnDataProperty(options, "path");
    const filePath = parseFilePath(filePathValue);
    this.#filePath = filePath;

    const configuredFileSystem = readOwnDataProperty(options, "fileSystem");
    if (configuredFileSystem !== undefined && !isFileSystem(configuredFileSystem)) {
      throw new OperationJournalError(
        "OPERATION_JOURNAL_INPUT_INVALID",
        "filePath",
      );
    }
    this.#fileSystem = configuredFileSystem === undefined
      ? defaultFileSystem
      : configuredFileSystem;

    const now = readOwnDataProperty(options, "now");
    if (now !== undefined && typeof now !== "function") {
      throw new OperationJournalError(
        "OPERATION_JOURNAL_INPUT_INVALID",
        "updatedAt",
      );
    }
    this.#now = now === undefined ? Date.now : (now as () => number);
  }

  async create(input: OperationJournalRecordInput): Promise<OperationJournalRecord> {
    const record = parseCreateInput(input, parseNow(this.#now()));
    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      if (records.has(record.operationId)) {
        throw new OperationJournalError("OPERATION_JOURNAL_DUPLICATE");
      }
      records.set(record.operationId, record);
      await this.#writeRecords(records);
      return record;
    });
  }

  /**
   * Persist the operation Intent before a caller is allowed to start its
   * side effect. Intent records enter STARTED and retain the pre-operation
   * state for later result inspection.
   */
  async recordIntent(
    input: OperationJournalIntentInput,
  ): Promise<OperationJournalRecord> {
    const record = parseIntentInput(input, parseNow(this.#now()));
    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      const current = records.get(record.operationId);
      if (current === undefined) {
        records.set(record.operationId, record);
        await this.#writeRecords(records);
        return record;
      }
      assertRecordIdentity(current, record);
      if (current.status === "RECEIVED") {
        const started = Object.freeze({
          ...current,
          status: "STARTED" as const,
          operationKind: record.operationKind,
          intent: record.intent,
          preState: record.preState,
          updatedAt: Math.max(current.updatedAt, parseNow(this.#now())),
        });
        records.set(record.operationId, started);
        await this.#writeRecords(records);
        return started;
      }
      if (isTerminalStatus(current.status)) {
        throw new OperationJournalError("OPERATION_JOURNAL_RESULT_FINALIZED");
      }
      throw new OperationJournalError("OPERATION_JOURNAL_DUPLICATE");
    });
  }

  /** Alias emphasizing that an Intent is the operation start boundary. */
  async beginOperation(
    input: OperationJournalIntentInput,
  ): Promise<OperationJournalRecord> {
    return this.recordIntent(input);
  }

  /**
   * Persist a terminal Result only after an Intent exists. UNKNOWN is a
   * durable terminal state and is never promoted to success by this API.
   */
  async recordResult(
    operationId: unknown,
    input: OperationJournalResultInput,
  ): Promise<OperationJournalRecord> {
    const parsedOperationId = this.#parseOperationId(operationId);
    const result = parseResultInput(input);

    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      const current = records.get(parsedOperationId);
      if (current === undefined) {
        throw new OperationJournalError("OPERATION_JOURNAL_NOT_FOUND");
      }
      if (current.status !== "STARTED") {
        if (isTerminalStatus(current.status)) {
          throw new OperationJournalError("OPERATION_JOURNAL_RESULT_FINALIZED");
        }
        throw new OperationJournalError("OPERATION_JOURNAL_INTENT_REQUIRED");
      }
      if (
        current.intent === undefined ||
        current.preState === undefined ||
        current.operationKind === undefined
      ) {
        throw new OperationJournalError("OPERATION_JOURNAL_INTENT_REQUIRED");
      }
      if (current.result !== undefined) {
        throw new OperationJournalError("OPERATION_JOURNAL_RESULT_FINALIZED");
      }

      const updated = Object.freeze({
        ...current,
        status: result.status,
        result: result.result,
        postState: result.postState,
        notificationStatus: result.notificationStatus,
        updatedAt: Math.max(current.updatedAt, parseNow(this.#now())),
      });
      records.set(parsedOperationId, updated);
      await this.#writeRecords(records);
      return updated;
    });
  }

  /** Read the durable Result payload without exposing an incomplete record. */
  async readResult(
    operationId: unknown,
    context?: OperationJournalReplayContextInput,
  ): Promise<OperationJournalStoredResult | null> {
    const record = await this.read(operationId);
    if (record === null) {
      return null;
    }
    if (context !== undefined) {
      assertReplayContext(record, parseReplayContext(context));
    }
    return storedResultFromRecord(record);
  }

  async getResult(
    operationId: unknown,
    context?: OperationJournalReplayContextInput,
  ): Promise<OperationJournalStoredResult | null> {
    return this.readResult(operationId, context);
  }

  /**
   * Return one saved Result only when the incoming identity and current
   * execution context still match the durable record.
   */
  async replayResult(
    input: OperationJournalReplayInput,
    context: OperationJournalReplayContextInput,
  ): Promise<OperationJournalStoredResult | null> {
    if (
      !isPlainRecord(input) ||
      !hasOnlyDataProperties(input, ["operationId", "payloadDigest"]) ||
      !hasOwnDataProperty(input, "operationId") ||
      !hasOwnDataProperty(input, "payloadDigest")
    ) {
      return fail();
    }

    const operationId = this.#parseOperationId(
      readOwnDataProperty(input, "operationId"),
    );
    const payloadDigest = (() => {
      try {
        return parsePayloadDigest(readOwnDataProperty(input, "payloadDigest"));
      } catch {
        return fail("OPERATION_JOURNAL_INPUT_INVALID", "payloadDigest");
      }
    })();
    const replayContext = parseReplayContext(context);

    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      const record = records.get(operationId);
      if (record === undefined) return null;
      if (record.payloadDigest !== payloadDigest) {
        throw new OperationJournalError(
          "OPERATION_JOURNAL_PAYLOAD_MISMATCH",
          "payloadDigest",
        );
      }
      assertReplayContext(record, replayContext);
      return storedResultFromRecord(record);
    });
  }

  /**
   * Serialize the side-effect boundary for callers. The effect is invoked
   * only after recordIntent has durably completed. An effect that throws is
   * recorded as UNKNOWN because its external completion cannot be established.
   */
  async runWithIntent(
    input: OperationJournalIntentInput,
    effect: (
      intent: OperationJournalRecord,
    ) => OperationJournalResultInput | PromiseLike<OperationJournalResultInput>,
    context?: OperationJournalReplayContextInput,
  ): Promise<OperationJournalRecord> {
    if (typeof effect !== "function") {
      return fail("OPERATION_JOURNAL_INPUT_INVALID", "intent");
    }

    if (context !== undefined) {
      const received = await this.receiveAndRun(input, context, effect);
      return received.record;
    }

    const intent = await this.recordIntent(input);
    let result: OperationJournalResultInput;
    try {
      result = await effect(intent);
    } catch (error: unknown) {
      await this.recordResult(intent.operationId, {
        status: "UNKNOWN",
        result: null,
        postState: input.preState,
        notificationStatus: "NOT_NOTIFIED",
      });
      throw error;
    }
    return this.recordResult(intent.operationId, result);
  }

  async executeWithIntent(
    input: OperationJournalIntentInput,
    effect: (
      intent: OperationJournalRecord,
    ) => OperationJournalResultInput | PromiseLike<OperationJournalResultInput>,
    context?: OperationJournalReplayContextInput,
  ): Promise<OperationJournalRecord> {
    return this.runWithIntent(input, effect, context);
  }

  /**
   * Atomically classify one received operation and persist a new Intent. A
   * replay never writes the Journal and is returned with its saved Result;
   * an in-flight duplicate is returned without permission to run a side
   * effect again.
   */
  async receiveOperation(
    input: OperationJournalReceiveInput,
    context: OperationJournalReplayContextInput,
  ): Promise<OperationJournalReceiveResult> {
    const candidate = parseReceiveCandidate(input, parseNow(this.#now()));
    const replayContext = parseReplayContext(context);

    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      const current = records.get(candidate.operationId);
      if (current === undefined) {
        if (
          candidate.operationKind === undefined ||
          candidate.intent === undefined ||
          candidate.preState === undefined
        ) {
          throw new OperationJournalError(
            "OPERATION_JOURNAL_INTENT_REQUIRED",
            "intent",
          );
        }
        assertReplayContext(candidate, replayContext);
        records.set(candidate.operationId, candidate);
        await this.#writeRecords(records);
        return Object.freeze({ outcome: "NEW" as const, record: candidate });
      }

      if (current.payloadDigest !== candidate.payloadDigest) {
        throw new OperationJournalError(
          "OPERATION_JOURNAL_PAYLOAD_MISMATCH",
          "payloadDigest",
        );
      }
      if (current.taskId !== candidate.taskId) {
        throw new OperationJournalError(
          "OPERATION_JOURNAL_IDENTITY_MISMATCH",
          "taskId",
        );
      }

      // Validate the incoming context as well as the stored context. This
      // prevents a retry from an old Session or Execution from being treated
      // as a valid replay merely because its operation identity matches.
      assertReplayContext(candidate, replayContext);
      assertReplayContext(current, replayContext);

      const result = storedResultFromRecord(current);
      if (result === null) {
        return Object.freeze({ outcome: "DUPLICATE" as const, record: current });
      }
      return Object.freeze({
        outcome: "REPLAY" as const,
        record: current,
        result,
      });
    });
  }

  async receive(
    input: OperationJournalReceiveInput,
    context: OperationJournalReplayContextInput,
  ): Promise<OperationJournalReceiveResult> {
    return this.receiveOperation(input, context);
  }

  async receiveOrReplay(
    input: OperationJournalReceiveInput,
    context: OperationJournalReplayContextInput,
  ): Promise<OperationJournalReceiveResult> {
    return this.receiveOperation(input, context);
  }

  /**
   * Run a newly received operation exactly once. Duplicate in-flight receives
   * do not invoke the effect, while completed receives return the durable
   * Result through the REPLAY branch.
   */
  async receiveAndRun(
    input: OperationJournalIntentInput,
    context: OperationJournalReplayContextInput,
    effect: (
      intent: OperationJournalRecord,
    ) => OperationJournalResultInput | PromiseLike<OperationJournalResultInput>,
  ): Promise<OperationJournalReceiveResult> {
    if (typeof effect !== "function") {
      return fail("OPERATION_JOURNAL_INPUT_INVALID", "intent");
    }

    const received = await this.receiveOperation(input, context);
    if (received.outcome !== "NEW") {
      return received;
    }

    let result: OperationJournalResultInput;
    try {
      result = await effect(received.record);
    } catch (error: unknown) {
      await this.recordResult(received.record.operationId, {
        status: "UNKNOWN",
        result: null,
        postState: received.record.preState ?? null,
        notificationStatus: "NOT_NOTIFIED",
      });
      throw error;
    }

    const completed = await this.recordResult(
      received.record.operationId,
      result,
    );
    return Object.freeze({ outcome: "NEW" as const, record: completed });
  }

  async read(operationId: unknown): Promise<OperationJournalRecord | null> {
    const parsedOperationId = this.#parseOperationId(operationId);
    const records = await this.#readRecords();
    return records.get(parsedOperationId) ?? null;
  }

  async get(operationId: unknown): Promise<OperationJournalRecord | null> {
    return this.read(operationId);
  }

  async list(): Promise<readonly OperationJournalRecord[]> {
    const records = await this.#readRecords();
    return Object.freeze([...records.values()]);
  }

  async update(
    operationId: unknown,
    input: OperationJournalUpdateInput,
  ): Promise<OperationJournalRecord> {
    const parsedOperationId = this.#parseOperationId(operationId);
    const status =
      isPlainRecord(input) && hasOwnDataProperty(input, "status")
        ? parseStatus(readOwnDataProperty(input, "status"))
        : fail("OPERATION_JOURNAL_INPUT_INVALID", "status");

    return this.#enqueue(async () => {
      const records = await this.#readRecords();
      const current = records.get(parsedOperationId);
      if (current === undefined) {
        throw new OperationJournalError("OPERATION_JOURNAL_NOT_FOUND");
      }
      assertStatusTransition(current, status);

      const updatedAt = Math.max(current.updatedAt, parseNow(this.#now()));
      const updated = Object.freeze({ ...current, status, updatedAt });
      records.set(parsedOperationId, updated);
      await this.#writeRecords(records);
      return updated;
    });
  }

  async #enqueue<Result>(work: () => Promise<Result>): Promise<Result> {
    const next = this.#mutation.then(work, work);
    this.#mutation = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  #parseOperationId(value: unknown): OperationId {
    try {
      return parseOperationId(value);
    } catch {
      return fail("OPERATION_JOURNAL_INPUT_INVALID", "operationId");
    }
  }

  async #readRecords(): Promise<Map<OperationId, OperationJournalRecord>> {
    let serialized: string;
    try {
      serialized = await this.#fileSystem.readFile(this.#filePath);
    } catch (error: unknown) {
      if (isFileNotFound(error)) return new Map();
      throw new OperationJournalError("OPERATION_JOURNAL_READ_FAILED");
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(serialized) as unknown;
    } catch {
      throw new OperationJournalError("OPERATION_JOURNAL_STORAGE_INVALID");
    }
    return parseDocument(decoded);
  }

  async #writeRecords(records: ReadonlyMap<OperationId, OperationJournalRecord>): Promise<void> {
    const temporaryPath = join(
      dirname(this.#filePath),
      `.${basename(this.#filePath)}.${process.pid}.${randomUUID()}.tmp`,
    );
    try {
      await this.#fileSystem.mkdir(dirname(this.#filePath), { recursive: true });
      await this.#fileSystem.writeFile(
        temporaryPath,
        `${JSON.stringify(createDocument(records))}\n`,
        { encoding: "utf8", flag: "wx", mode: 0o600 },
      );
      await this.#fileSystem.rename(temporaryPath, this.#filePath);
    } catch {
      try {
        await this.#fileSystem.unlink(temporaryPath);
      } catch {
        // Preserve the stable primary storage error.
      }
      throw new OperationJournalError("OPERATION_JOURNAL_WRITE_FAILED");
    }
  }
}

export function createOperationJournal(
  options: OperationJournalOptions,
): OperationJournal {
  return new OperationJournal(options);
}

export const validateOperationJournalRecord = (
  value: unknown,
): OperationJournalRecord => parseRecord(value, "OPERATION_JOURNAL_INPUT_INVALID");

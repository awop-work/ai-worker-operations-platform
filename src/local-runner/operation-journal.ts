import { randomUUID } from "node:crypto";
import { dirname, basename, join } from "node:path";

import {
  parseOperationId,
  parsePayloadDigest,
  type ExecutionId,
  type OperationId,
  type PayloadDigest,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";

import {
  assertRecordIdentity,
  assertReplayContext,
  assertStatusTransition,
  fail,
  hasOwnDataProperty,
  hasOnlyDataProperties,
  isPlainRecord,
  isTerminalStatus,
  parseCreateInput,
  parseFilePath,
  parseIntentInput,
  parseNow,
  parseRecord,
  parseReceiveCandidate,
  parseReplayContext,
  parseResultInput,
  parseStatus,
  readOwnDataProperty,
  storedResultFromRecord,
} from "./operation-journal-contract.js";
import {
  createDocument,
  defaultFileSystem,
  isFileNotFound,
  isFileSystem,
  parseDocument as parseStoredDocument,
} from "./operation-journal-storage.js";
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

export type OperationJournalOptions = Readonly<{
  /** The runner-local JSON file used for durable Journal records. */
  filePath?: unknown;
  /** Alias for callers that name the durable location `path`. */
  path?: unknown;
  fileSystem?: unknown;
  now?: () => number;
}>;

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
    return parseStoredDocument(decoded);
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

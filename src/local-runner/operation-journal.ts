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

export const OPERATION_JOURNAL_ERROR_CODES = [
  "OPERATION_JOURNAL_INPUT_INVALID",
  "OPERATION_JOURNAL_NOT_FOUND",
  "OPERATION_JOURNAL_DUPLICATE",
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
  "createdAt",
  "updatedAt",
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
  const createdAtValue = readOwnDataProperty(value, "createdAt");
  const updatedAtValue = readOwnDataProperty(value, "updatedAt");

  try {
    const parsed = Object.freeze({
      operationId: parseOperationId(operationIdValue),
      payloadDigest: parsePayloadDigest(payloadDigestValue),
      taskId: parseTaskId(taskIdValue),
      executionId: parseExecutionId(executionIdValue),
      sessionId: parseSessionId(sessionIdValue),
      restoreGeneration: parseRestoreGeneration(restoreGenerationValue),
      status: parseStatus(statusValue),
      createdAt: parseTimestamp(createdAtValue, "createdAt"),
      updatedAt: parseTimestamp(updatedAtValue, "updatedAt"),
    });
    if (parsed.updatedAt < parsed.createdAt) {
      return fail(errorCode, "updatedAt");
    }
    return parsed;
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

  const suppliedCreatedAt = hasOwnDataProperty(value, "createdAt")
    ? readOwnDataProperty(value, "createdAt")
    : undefined;
  const createdAtValue = suppliedCreatedAt ?? now;
  const suppliedUpdatedAt = hasOwnDataProperty(value, "updatedAt")
    ? readOwnDataProperty(value, "updatedAt")
    : undefined;
  const updatedAtValue = suppliedUpdatedAt ?? createdAtValue;

  return parseRecord(
    {
      operationId: readOwnDataProperty(value, "operationId"),
      payloadDigest: readOwnDataProperty(value, "payloadDigest"),
      taskId: readOwnDataProperty(value, "taskId"),
      executionId: readOwnDataProperty(value, "executionId"),
      sessionId: readOwnDataProperty(value, "sessionId"),
      restoreGeneration: readOwnDataProperty(value, "restoreGeneration"),
      status: readOwnDataProperty(value, "status"),
      createdAt: createdAtValue,
      updatedAt: updatedAtValue,
    },
    "OPERATION_JOURNAL_INPUT_INVALID",
  );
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
  if (!isPlainRecord(value)) {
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
 * Records contain only operation identity and execution metadata. Payloads and
 * results belong to later lifecycle work and are deliberately not persisted by
 * this schema boundary.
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

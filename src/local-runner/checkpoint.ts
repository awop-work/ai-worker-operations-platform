import { createHash, randomUUID } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { promises as nodeFileSystem } from "node:fs";

import {
  parseCommandId,
  parseExecutionId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
  type ExecutionId,
  type PayloadDigest,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const CHECKPOINT_SCHEMA_VERSION = 1 as const;

export const CHECKPOINT_ERROR_CODES = [
  "CHECKPOINT_INPUT_INVALID",
  "CHECKPOINT_NOT_FOUND",
  "CHECKPOINT_READ_FAILED",
  "CHECKPOINT_WRITE_FAILED",
  "CHECKPOINT_STORAGE_INVALID",
  "CHECKPOINT_CHECKSUM_MISMATCH",
] as const;

export type CheckpointErrorCode = (typeof CHECKPOINT_ERROR_CODES)[number];

export type CheckpointField =
  | "schemaVersion"
  | "taskId"
  | "executionId"
  | "runnerId"
  | "sessionId"
  | "restoreGeneration"
  | "internalPhase"
  | "taskContract"
  | "evidence"
  | "gitState"
  | "commands"
  | "summary"
  | "decisions"
  | "nextAction"
  | "savedAt"
  | "checksum"
  | "filePath";

const ERROR_MESSAGES: Readonly<Record<CheckpointErrorCode, string>> = {
  CHECKPOINT_INPUT_INVALID: "Checkpoint input is invalid.",
  CHECKPOINT_NOT_FOUND: "Checkpoint was not found.",
  CHECKPOINT_READ_FAILED: "Checkpoint could not be read.",
  CHECKPOINT_WRITE_FAILED: "Checkpoint could not be written.",
  CHECKPOINT_STORAGE_INVALID: "Checkpoint storage is invalid.",
  CHECKPOINT_CHECKSUM_MISMATCH: "Checkpoint checksum does not match.",
};

/** Errors contain only stable codes and safe field names, never values or paths. */
export class CheckpointError extends Error {
  constructor(
    readonly code: CheckpointErrorCode,
    readonly field?: CheckpointField,
  ) {
    super(
      field === undefined
        ? ERROR_MESSAGES[code]
        : `${ERROR_MESSAGES[code]} Field: ${field}.`,
    );
    this.name = "CheckpointError";
  }
}

export type CheckpointJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly CheckpointJsonValue[]
  | Readonly<{ [key: string]: CheckpointJsonValue }>;

export type CheckpointGitState = Readonly<{
  baseCommit: string;
  branch: string;
  worktree: string;
  status: "CLEAN" | "DIRTY" | "UNKNOWN";
}>;

export type CheckpointCommand = CheckpointJsonValue;

export type CheckpointCommands = Readonly<{
  completed: readonly CheckpointCommand[];
  pending: readonly CheckpointCommand[];
  unconfirmedExternal: readonly CheckpointCommand[];
}>;

export type CheckpointRecord = Readonly<{
  schemaVersion: typeof CHECKPOINT_SCHEMA_VERSION;
  taskId: TaskId;
  executionId: ExecutionId;
  runnerId: RunnerId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  internalPhase: string;
  taskContract: CheckpointJsonValue;
  evidence: readonly CheckpointJsonValue[];
  gitState: CheckpointGitState;
  commands: CheckpointCommands;
  summary: string;
  decisions: CheckpointJsonValue;
  nextAction: string;
  savedAt: number;
  checksum: PayloadDigest;
}>;

export type CheckpointInput = Readonly<{
  schemaVersion?: unknown;
  taskId: unknown;
  executionId: unknown;
  runnerId: unknown;
  sessionId: unknown;
  restoreGeneration: unknown;
  internalPhase: unknown;
  taskContract: unknown;
  evidence: unknown;
  gitState: unknown;
  commands: unknown;
  summary: unknown;
  decisions: unknown;
  nextAction: unknown;
  savedAt?: unknown;
  checksum?: unknown;
}>;

export interface CheckpointFileSystem {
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

const defaultFileSystem: CheckpointFileSystem = {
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

const CHECKPOINT_FIELDS = [
  "schemaVersion",
  "taskId",
  "executionId",
  "runnerId",
  "sessionId",
  "restoreGeneration",
  "internalPhase",
  "taskContract",
  "evidence",
  "gitState",
  "commands",
  "summary",
  "decisions",
  "nextAction",
  "savedAt",
  "checksum",
] as const;

const INPUT_FIELDS = CHECKPOINT_FIELDS.filter(
  (field) => field !== "checksum" && field !== "schemaVersion",
);

function fail(
  code: CheckpointErrorCode = "CHECKPOINT_INPUT_INVALID",
  field?: CheckpointField,
): never {
  throw new CheckpointError(code, field);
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

function readOwn(value: DataRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOwn(value: DataRecord, field: string): boolean {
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
    return Reflect.ownKeys(value).every(
      (key) =>
        typeof key === "string" &&
        fields.includes(key) &&
        hasOwn(value, key),
    );
  } catch {
    return false;
  }
}

function parseSafeString(
  value: unknown,
  field: CheckpointField,
  options: Readonly<{ allowSlash?: boolean }> = {},
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    (!options.allowSlash && /\s/u.test(value))
  ) {
    return fail("CHECKPOINT_INPUT_INVALID", field);
  }
  return value;
}

function parseJsonValue(
  value: unknown,
  field: CheckpointField,
): CheckpointJsonValue {
  const ancestors = new WeakSet<object>();

  const parse = (candidate: unknown): CheckpointJsonValue => {
    if (candidate === null) return null;
    if (
      typeof candidate === "string" ||
      typeof candidate === "boolean"
    ) {
      return candidate;
    }
    if (typeof candidate === "number") {
      if (Number.isFinite(candidate)) return candidate;
      return fail("CHECKPOINT_INPUT_INVALID", field);
    }
    if (typeof candidate !== "object") {
      return fail("CHECKPOINT_INPUT_INVALID", field);
    }
    if (ancestors.has(candidate)) {
      return fail("CHECKPOINT_INPUT_INVALID", field);
    }
    ancestors.add(candidate);
    try {
      if (Array.isArray(candidate)) {
        const length = candidate.length;
        const parsed: CheckpointJsonValue[] = [];
        for (let index = 0; index < length; index += 1) {
          if (!hasOwn(candidate as unknown as DataRecord, String(index))) {
            return fail("CHECKPOINT_INPUT_INVALID", field);
          }
          parsed.push(parse(candidate[index]));
        }
        return Object.freeze(parsed);
      }
      if (!isPlainRecord(candidate)) {
        return fail("CHECKPOINT_INPUT_INVALID", field);
      }
      const keys = Object.keys(candidate);
      const parsed: Record<string, CheckpointJsonValue> = {};
      for (const key of keys) {
        if (
          key === "__proto__" ||
          key === "constructor" ||
          key === "prototype"
        ) {
          return fail("CHECKPOINT_INPUT_INVALID", field);
        }
        parsed[key] = parse(readOwn(candidate, key));
      }
      return Object.freeze(parsed);
    } finally {
      ancestors.delete(candidate);
    }
  };

  return parse(value);
}

function parseGitState(value: unknown): CheckpointGitState {
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, ["baseCommit", "branch", "worktree", "status"])
  ) {
    return fail("CHECKPOINT_INPUT_INVALID", "gitState");
  }
  const status = readOwn(value, "status");
  if (status !== "CLEAN" && status !== "DIRTY" && status !== "UNKNOWN") {
    return fail("CHECKPOINT_INPUT_INVALID", "gitState");
  }
  return Object.freeze({
    baseCommit: parseSafeString(readOwn(value, "baseCommit"), "gitState"),
    branch: parseSafeString(readOwn(value, "branch"), "gitState"),
    worktree: parseSafeString(readOwn(value, "worktree"), "gitState", {
      allowSlash: true,
    }),
    status,
  });
}

function parseCommands(value: unknown): CheckpointCommands {
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, [
      "completed",
      "pending",
      "unconfirmedExternal",
    ])
  ) {
    return fail("CHECKPOINT_INPUT_INVALID", "commands");
  }
  const parseCommandsArray = (field: "completed" | "pending" | "unconfirmedExternal") => {
    const parsed = parseJsonValue(readOwn(value, field), "commands");
    if (!Array.isArray(parsed)) return fail("CHECKPOINT_INPUT_INVALID", "commands");
    for (const command of parsed) {
      if (!isPlainRecord(command)) continue;
      if (hasOwn(command, "commandId")) parseCommandId(readOwn(command, "commandId"));
      for (const digestField of ["commandDigest", "payloadDigest", "digest"] as const) {
        if (hasOwn(command, digestField)) parsePayloadDigest(readOwn(command, digestField));
      }
    }
    return parsed;
  };
  return Object.freeze({
    completed: parseCommandsArray("completed"),
    pending: parseCommandsArray("pending"),
    unconfirmedExternal: parseCommandsArray("unconfirmedExternal"),
  });
}

function parseTimestamp(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail("CHECKPOINT_INPUT_INVALID", "savedAt");
  }
  return value;
}

function parseRecord(value: unknown, storage = false): CheckpointRecord {
  const code = storage
    ? "CHECKPOINT_STORAGE_INVALID"
    : "CHECKPOINT_INPUT_INVALID";
  if (
    !isPlainRecord(value) ||
    !hasOnlyDataProperties(value, CHECKPOINT_FIELDS)
  ) {
    return fail(code);
  }
  try {
    const schemaVersion = readOwn(value, "schemaVersion");
    if (schemaVersion !== CHECKPOINT_SCHEMA_VERSION) return fail(code, "schemaVersion");
    const taskId = parseTaskId(readOwn(value, "taskId"));
    const executionId = parseExecutionId(readOwn(value, "executionId"));
    const runnerId = parseRunnerId(readOwn(value, "runnerId"));
    const sessionId = parseSafeString(readOwn(value, "sessionId"), "sessionId");
    const restoreGeneration = parseRestoreGeneration(readOwn(value, "restoreGeneration"));
    const internalPhase = parseSafeString(readOwn(value, "internalPhase"), "internalPhase");
    const taskContract = parseJsonValue(readOwn(value, "taskContract"), "taskContract");
    const evidenceValue = parseJsonValue(readOwn(value, "evidence"), "evidence");
    if (!Array.isArray(evidenceValue)) return fail(code, "evidence");
    const gitState = parseGitState(readOwn(value, "gitState"));
    const commands = parseCommands(readOwn(value, "commands"));
    const summary = parseSafeString(readOwn(value, "summary"), "summary", {
      allowSlash: true,
    });
    const decisions = parseJsonValue(readOwn(value, "decisions"), "decisions");
    const nextAction = parseSafeString(readOwn(value, "nextAction"), "nextAction", {
      allowSlash: true,
    });
    const savedAt = parseTimestamp(readOwn(value, "savedAt"));
    const checksum = parsePayloadDigest(readOwn(value, "checksum"));
    return Object.freeze({
      schemaVersion,
      taskId,
      executionId,
      runnerId,
      sessionId,
      restoreGeneration,
      internalPhase,
      taskContract,
      evidence: evidenceValue,
      gitState,
      commands,
      summary,
      decisions,
      nextAction,
      savedAt,
      checksum,
    });
  } catch (error: unknown) {
    if (error instanceof CheckpointError) {
      return fail(code, error.field);
    }
    return fail(code);
  }
}

function canonicalize(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return fail("CHECKPOINT_INPUT_INVALID");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalize(entry)).join(",")}]`;
  }
  if (!isPlainRecord(value)) return fail("CHECKPOINT_INPUT_INVALID");
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalize(readOwn(value, key))}`)
    .join(",")}}`;
}

function withoutChecksum(record: CheckpointRecord): Omit<CheckpointRecord, "checksum"> {
  return {
    schemaVersion: record.schemaVersion,
    taskId: record.taskId,
    executionId: record.executionId,
    runnerId: record.runnerId,
    sessionId: record.sessionId,
    restoreGeneration: record.restoreGeneration,
    internalPhase: record.internalPhase,
    taskContract: record.taskContract,
    evidence: record.evidence,
    gitState: record.gitState,
    commands: record.commands,
    summary: record.summary,
    decisions: record.decisions,
    nextAction: record.nextAction,
    savedAt: record.savedAt,
  };
}

export function checkpointChecksum(
  record: Omit<CheckpointRecord, "checksum"> | CheckpointRecord,
): PayloadDigest {
  const unsigned = "checksum" in record
    ? withoutChecksum(record)
    : record;
  const digest = createHash("sha256")
    .update(canonicalize(unsigned), "utf8")
    .digest("hex");
  return parsePayloadDigest(`sha256:${digest}`);
}

export function createCheckpoint(
  value: unknown,
  now: () => number = Date.now,
): CheckpointRecord {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, INPUT_FIELDS)) {
    return fail("CHECKPOINT_INPUT_INVALID");
  }
  const savedAt = hasOwn(value, "savedAt")
    ? parseTimestamp(readOwn(value, "savedAt"))
    : parseTimestamp(now());
  const base = parseRecord(
    {
      ...value,
      schemaVersion: CHECKPOINT_SCHEMA_VERSION,
      savedAt,
      checksum: "sha256:" + "0".repeat(64),
    },
  );
  const unsigned = withoutChecksum(base);
  return Object.freeze({
    ...unsigned,
    checksum: checkpointChecksum(unsigned),
  });
}

export function validateCheckpointRecord(value: unknown): CheckpointRecord {
  const record = parseRecord(value);
  const unsigned = withoutChecksum(record);
  if (checkpointChecksum(unsigned) !== record.checksum) {
    return fail("CHECKPOINT_CHECKSUM_MISMATCH");
  }
  return record;
}

export function isCheckpointWaitingCandidate(error: unknown): boolean {
  return (
    error instanceof CheckpointError &&
    (error.code === "CHECKPOINT_CHECKSUM_MISMATCH" ||
      error.code === "CHECKPOINT_STORAGE_INVALID")
  );
}

export type CheckpointReadClassification =
  | Readonly<{ state: "VALID"; checkpoint: CheckpointRecord }>
  | Readonly<{
      state: "WAITING";
      reason: "CHECKSUM_MISMATCH" | "STORAGE_INVALID";
    }>;

export function classifyCheckpointReadError(
  error: unknown,
): CheckpointReadClassification | undefined {
  if (!isCheckpointWaitingCandidate(error)) return undefined;
  if (!(error instanceof CheckpointError)) return undefined;
  return {
    state: "WAITING",
    reason:
      error.code === "CHECKPOINT_CHECKSUM_MISMATCH"
        ? "CHECKSUM_MISMATCH"
        : "STORAGE_INVALID",
  };
}

function isFileNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    return Reflect.get(error, "code") === "ENOENT";
  } catch {
    return false;
  }
}

export type CheckpointStoreOptions = Readonly<{
  filePath?: unknown;
  path?: unknown;
  fileSystem?: unknown;
  now?: () => number;
}>;

function parseFilePath(value: unknown): string {
  return parseSafeString(value, "filePath", { allowSlash: true });
}

function isFileSystem(value: unknown): value is CheckpointFileSystem {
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

/** Durable, process-local Checkpoint storage. Writes never modify the primary before rename. */
export class CheckpointStore {
  readonly #filePath!: string;
  readonly #fileSystem!: CheckpointFileSystem;
  readonly #now!: () => number;
  #mutation: Promise<void> = Promise.resolve();

  constructor(options: CheckpointStoreOptions) {
    if (!isPlainRecord(options)) return fail("CHECKPOINT_INPUT_INVALID");
    const pathValue = hasOwn(options, "filePath")
      ? readOwn(options, "filePath")
      : readOwn(options, "path");
    this.#filePath = parseFilePath(pathValue);
    const configuredFileSystem = readOwn(options, "fileSystem");
    if (
      configuredFileSystem !== undefined &&
      !isFileSystem(configuredFileSystem)
    ) {
      return fail("CHECKPOINT_INPUT_INVALID", "filePath");
    }
    this.#fileSystem = configuredFileSystem === undefined
      ? defaultFileSystem
      : configuredFileSystem;
    const now = readOwn(options, "now");
    if (now !== undefined && !isNowFunction(now)) {
      return fail("CHECKPOINT_INPUT_INVALID", "savedAt");
    }
    this.#now = now === undefined ? Date.now : now;
  }

  async save(value: unknown): Promise<CheckpointRecord> {
    const checkpoint = createCheckpoint(value, this.#now);
    return this.#enqueue(async () => {
      await this.#write(checkpoint);
      return checkpoint;
    });
  }

  async write(value: unknown): Promise<CheckpointRecord> {
    return this.save(value);
  }

  async read(): Promise<CheckpointRecord | null> {
    let serialized: string;
    try {
      serialized = await this.#fileSystem.readFile(this.#filePath);
    } catch (error: unknown) {
      if (isFileNotFound(error)) return null;
      throw new CheckpointError("CHECKPOINT_READ_FAILED");
    }
    let decoded: unknown;
    try {
      decoded = JSON.parse(serialized) as unknown;
    } catch {
      throw new CheckpointError("CHECKPOINT_STORAGE_INVALID");
    }
    try {
      return validateCheckpointRecord(decoded);
    } catch (error: unknown) {
      if (error instanceof CheckpointError) {
        if (error.code === "CHECKPOINT_CHECKSUM_MISMATCH") throw error;
        throw new CheckpointError("CHECKPOINT_STORAGE_INVALID", error.field);
      }
      throw new CheckpointError("CHECKPOINT_STORAGE_INVALID");
    }
  }

  async readCandidate(): Promise<CheckpointReadClassification> {
    try {
      const checkpoint = await this.read();
      if (checkpoint === null) {
        return { state: "WAITING", reason: "STORAGE_INVALID" };
      }
      return { state: "VALID", checkpoint };
    } catch (error: unknown) {
      const classified = classifyCheckpointReadError(error);
      if (classified !== undefined) return classified;
      throw error;
    }
  }

  async #enqueue<Result>(work: () => Promise<Result>): Promise<Result> {
    const next = this.#mutation.then(work, work);
    this.#mutation = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async #write(checkpoint: CheckpointRecord): Promise<void> {
    const temporaryPath = join(
      dirname(this.#filePath),
      `.${basename(this.#filePath)}.${process.pid}.${randomUUID()}.tmp`,
    );
    try {
      await this.#fileSystem.mkdir(dirname(this.#filePath), { recursive: true });
      await this.#fileSystem.writeFile(
        temporaryPath,
        `${JSON.stringify(checkpoint)}\n`,
        { encoding: "utf8", flag: "wx", mode: 0o600 },
      );
      await this.#fileSystem.rename(temporaryPath, this.#filePath);
    } catch {
      try {
        await this.#fileSystem.unlink(temporaryPath);
      } catch {
        // Preserve the stable primary write error.
      }
      throw new CheckpointError("CHECKPOINT_WRITE_FAILED");
    }
  }
}

function isNowFunction(value: unknown): value is () => number {
  return typeof value === "function";
}

export function createCheckpointStore(
  options: CheckpointStoreOptions,
): CheckpointStore {
  return new CheckpointStore(options);
}

export const parseCheckpointRecord = validateCheckpointRecord;

import { promises as nodeFileSystem } from "node:fs";

import type {
  OperationJournalFileSystem,
  OperationJournalRecord,
} from "./operation-journal.js";
import {
  fail,
  parseRecord,
  isPlainRecord,
  hasOnlyDataProperties,
  readOwnDataProperty,
} from "./operation-journal-contract.js";
import {
  OPERATION_JOURNAL_SCHEMA_VERSION,
} from "./operation-journal.js";
import type { OperationId } from "@/src/awop-protocol/contracts";

type JournalDocument = Readonly<{
  schemaVersion: typeof OPERATION_JOURNAL_SCHEMA_VERSION;
  records: Readonly<Record<string, OperationJournalRecord>>;
}>;


export const defaultFileSystem: OperationJournalFileSystem = {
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

export function isFileNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    return Reflect.get(error, "code") === "ENOENT";
  } catch {
    return false;
  }
}

export function createDocument(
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

export function parseDocument(value: unknown): Map<OperationId, OperationJournalRecord> {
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

export function isFileSystem(value: unknown): value is OperationJournalFileSystem {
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

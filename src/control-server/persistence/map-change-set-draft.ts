import type {
  MapChangeSet as PrismaMapChangeSet,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  validateMapChangeSet,
  type JsonDocument,
  type MapChangeSetInput,
} from "./map-constraints.js";

export const MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID" as const;
export const MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE" as const;
export const MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE" as const;
export const MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION" as const;

export type MapChangeSetDraftRepositoryErrorCode =
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type MapChangeSetDraftRepositoryField =
  | "projectContext"
  | "mapChangeSet"
  | "mapChangeSetId";

const ERROR_MESSAGES: Readonly<
  Record<MapChangeSetDraftRepositoryErrorCode, string>
> = {
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE]:
    "Map Change Set Draft repository input is invalid.",
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]:
    "Map Change Set Draft repository Project scope is unavailable.",
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE_CODE]:
    "Map Change Set Draft already exists.",
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE_CODE]:
    "Map Change Set Draft repository is unavailable.",
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Map Change Set Draft persistence invariant was violated.",
};

/** Repository errors contain only fixed messages and safe field names. */
export class MapChangeSetDraftRepositoryError extends Error {
  constructor(
    readonly code: MapChangeSetDraftRepositoryErrorCode,
    readonly field?: MapChangeSetDraftRepositoryField,
  ) {
    const message =
      code === MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE &&
      field !== undefined
        ? `${ERROR_MESSAGES[code]} Field: ${field}.`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "MapChangeSetDraftRepositoryError";
  }
}

export type MapChangeSetDraftRepositoryOptions = Readonly<{
  now?: () => Date;
}>;

export type MapChangeSetDraftSaveInput = Readonly<{
  projectContext: unknown;
  mapChangeSet: unknown;
}>;

export type MapChangeSetDraftReadInput = Readonly<{
  projectContext: unknown;
  mapChangeSetId: unknown;
}>;

/** The persisted columns of the existing MapChangeSet model. */
export type MapChangeSetDraftRecord = Readonly<{
  mapChangeSetId: string;
  projectId: MapChangeSetInput["projectId"];
  baseMapVersionId: string;
  taskId: MapChangeSetInput["taskId"];
  proposal: JsonDocument;
  applyStatus: string;
  createdAt: Date;
  updatedAt: Date;
}>;

export interface MapChangeSetDraftRepositoryPort {
  create(input: unknown): Promise<MapChangeSetDraftRecord>;
  save(input: unknown): Promise<MapChangeSetDraftRecord>;
  read(input: unknown): Promise<MapChangeSetDraftRecord | null>;
}

type PreparedSaveInput = Readonly<{
  projectContext: ProjectContext;
  projectId: MapChangeSetInput["projectId"];
  mapChangeSet: MapChangeSetInput;
}>;

type PreparedReadInput = Readonly<{
  projectContext: ProjectContext;
  projectId: MapChangeSetInput["projectId"];
  mapChangeSetId: string;
}>;

const SAVE_INPUT_FIELDS = ["projectContext", "mapChangeSet"] as const;
const READ_INPUT_FIELDS = ["projectContext", "mapChangeSetId"] as const;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

function isObject(value: unknown): value is object {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function hasOwnDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function readInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }
  for (const key of keys) {
    if (typeof key !== "string" || !fields.includes(key)) {
      return failInput();
    }
    if (!hasOwnDataProperty(value, key)) return failInput();
  }
  for (const field of fields) {
    if (!hasOwnDataProperty(value, field)) return failInput(field as MapChangeSetDraftRepositoryField);
  }
  return value;
}

function failInput(field?: MapChangeSetDraftRepositoryField): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failScope(): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  );
}

function failDuplicate(): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE_CODE,
  );
}

function failStore(): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
}

function failInvariant(): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

function parseOpaqueId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput("mapChangeSetId");
  }
  return value;
}

function parseClock(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return failStore();
  }
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    return failStore();
  }
  return new Date(value.getTime());
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function prepareSaveInput(value: unknown): PreparedSaveInput {
  const input = readInput(value, SAVE_INPUT_FIELDS);
  let projectContext: ProjectContext;
  let projectId: MapChangeSetInput["projectId"];
  try {
    projectContext = requireProjectContext(
      readDataProperty(input, "projectContext"),
    );
    projectId = projectScopeWhere(projectContext).projectId;
  } catch {
    return failScope();
  }

  const mapChangeSet = validateMapChangeSet(
    projectContext,
    readDataProperty(input, "mapChangeSet"),
  );
  if (mapChangeSet.projectId !== projectId) return failScope();

  return Object.freeze({ projectContext, projectId, mapChangeSet });
}

function prepareReadInput(value: unknown): PreparedReadInput {
  const input = readInput(value, READ_INPUT_FIELDS);
  let projectContext: ProjectContext;
  let projectId: MapChangeSetInput["projectId"];
  try {
    projectContext = requireProjectContext(
      readDataProperty(input, "projectContext"),
    );
    projectId = projectScopeWhere(projectContext).projectId;
  } catch {
    return failScope();
  }
  return Object.freeze({
    projectContext,
    projectId,
    mapChangeSetId: parseOpaqueId(readDataProperty(input, "mapChangeSetId")),
  });
}

function toRecord(
  prepared: PreparedSaveInput,
  createdAt: Date,
  updatedAt: Date,
): MapChangeSetDraftRecord {
  return Object.freeze({
    mapChangeSetId: prepared.mapChangeSet.mapChangeSetId,
    projectId: prepared.mapChangeSet.projectId,
    baseMapVersionId: prepared.mapChangeSet.baseMapVersionId,
    taskId: prepared.mapChangeSet.taskId,
    proposal: prepared.mapChangeSet.proposal,
    applyStatus: prepared.mapChangeSet.applyStatus,
    createdAt: cloneDate(createdAt),
    updatedAt: cloneDate(updatedAt),
  });
}

function key(projectId: string, mapChangeSetId: string): string {
  return `${projectId}\u0000${mapChangeSetId}`;
}

function isPrismaJsonDocument(
  value: Prisma.JsonValue,
): value is JsonDocument {
  return (
    Array.isArray(value) ||
    (typeof value === "object" && value !== null && !Array.isArray(value))
  );
}

function toPrismaJson(value: JsonDocument): Prisma.InputJsonValue {
  try {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  } catch {
    return failStore();
  }
}

function fromPrismaRow(
  row: PrismaMapChangeSet,
  projectId: MapChangeSetInput["projectId"],
): MapChangeSetDraftRecord {
  if (
    row.projectId !== projectId ||
    typeof row.mapChangeSetId !== "string" ||
    typeof row.baseMapVersionId !== "string" ||
    typeof row.taskId !== "string" ||
    typeof row.applyStatus !== "string" ||
    !isPrismaJsonDocument(row.proposal) ||
    !(row.createdAt instanceof Date) ||
    !(row.updatedAt instanceof Date) ||
    !Number.isFinite(row.createdAt.getTime()) ||
    !Number.isFinite(row.updatedAt.getTime())
  ) {
    return failInvariant();
  }

  return Object.freeze({
    mapChangeSetId: row.mapChangeSetId,
    projectId,
    baseMapVersionId: row.baseMapVersionId,
    taskId: row.taskId as MapChangeSetInput["taskId"],
    proposal: row.proposal,
    applyStatus: row.applyStatus,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  });
}

/** Small in-memory implementation for local composition and integration tests. */
export class InMemoryMapChangeSetDraftRepository
  implements MapChangeSetDraftRepositoryPort
{
  private readonly now: () => Date;
  private readonly records = new Map<string, MapChangeSetDraftRecord>();

  constructor(options: MapChangeSetDraftRepositoryOptions = {}) {
    if (options.now !== undefined && typeof options.now !== "function") {
      throw new TypeError("Map Change Set Draft repository clock is invalid.");
    }
    this.now = options.now ?? (() => new Date());
  }

  async create(input: unknown): Promise<MapChangeSetDraftRecord> {
    const prepared = prepareSaveInput(input);
    const recordKey = key(
      prepared.projectId,
      prepared.mapChangeSet.mapChangeSetId,
    );
    if (this.records.has(recordKey)) return failDuplicate();

    const createdAt = parseClock(this.now);
    const record = toRecord(prepared, createdAt, createdAt);
    this.records.set(recordKey, record);
    return record;
  }

  async save(input: unknown): Promise<MapChangeSetDraftRecord> {
    return this.create(input);
  }

  async read(input: unknown): Promise<MapChangeSetDraftRecord | null> {
    const prepared = prepareReadInput(input);
    return (
      this.records.get(key(prepared.projectId, prepared.mapChangeSetId)) ?? null
    );
  }
}

/** Prisma-backed implementation using the existing MapChangeSet schema. */
export class PrismaMapChangeSetDraftRepository
  implements MapChangeSetDraftRepositoryPort
{
  constructor(private readonly client: PrismaClient) {
    if (!isObject(client) || !isObject(Reflect.get(client, "mapChangeSet"))) {
      throw new TypeError("Map Change Set Draft Prisma store is unavailable.");
    }
  }

  async create(input: unknown): Promise<MapChangeSetDraftRecord> {
    const prepared = prepareSaveInput(input);
    try {
      const row = await this.client.mapChangeSet.create({
        data: {
          mapChangeSetId: prepared.mapChangeSet.mapChangeSetId,
          projectId: prepared.mapChangeSet.projectId,
          baseMapVersionId: prepared.mapChangeSet.baseMapVersionId,
          taskId: prepared.mapChangeSet.taskId,
          proposal: toPrismaJson(prepared.mapChangeSet.proposal),
          applyStatus: prepared.mapChangeSet.applyStatus,
        },
      });
      return fromPrismaRow(row, prepared.projectId);
    } catch (error: unknown) {
      if (error instanceof MapChangeSetDraftRepositoryError) throw error;
      return failStore();
    }
  }

  async save(input: unknown): Promise<MapChangeSetDraftRecord> {
    return this.create(input);
  }

  async read(input: unknown): Promise<MapChangeSetDraftRecord | null> {
    const prepared = prepareReadInput(input);
    try {
      const row = await this.client.mapChangeSet.findFirst({
        where: {
          projectId: prepared.projectId,
          mapChangeSetId: prepared.mapChangeSetId,
        },
      });
      return row === null ? null : fromPrismaRow(row, prepared.projectId);
    } catch (error: unknown) {
      if (error instanceof MapChangeSetDraftRepositoryError) throw error;
      return failStore();
    }
  }
}

export function createInMemoryMapChangeSetDraftRepository(
  options: MapChangeSetDraftRepositoryOptions = {},
): InMemoryMapChangeSetDraftRepository {
  return new InMemoryMapChangeSetDraftRepository(options);
}

export function createMapChangeSetDraftRepository(
  client: PrismaClient,
): PrismaMapChangeSetDraftRepository {
  return new PrismaMapChangeSetDraftRepository(client);
}

export { PrismaMapChangeSetDraftRepository as MapChangeSetDraftRepository };
export { InMemoryMapChangeSetDraftRepository as MemoryMapChangeSetDraftRepository };

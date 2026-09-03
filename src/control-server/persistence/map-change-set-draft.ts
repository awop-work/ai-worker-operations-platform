import {
  Prisma,
  type MapChangeSet as PrismaMapChangeSet,
  type PrismaClient,
} from "@prisma/client";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  MAP_VERSION_CONFLICT_CODE,
  MapConstraintError,
  validateMapChangeSet,
  type JsonDocument,
  type MapChangeSetInput,
  type MapVersionInput,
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
export const MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE =
  "MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT" as const;

export type MapChangeSetDraftRepositoryErrorCode =
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_INPUT_INVALID_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_DUPLICATE_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE
  | typeof MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE;

export type MapChangeSetDraftRepositoryField =
  | "projectContext"
  | "mapChangeSet"
  | "mapChangeSetId"
  | "repositoryId"
  | "mapKind";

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
  [MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE]:
    "Map Change Set Draft Task/Repository reference is invalid.",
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

/** Input accepted by the Prisma-backed current MapVersion reader. */
export type PrismaCurrentMapVersionReadInput = Readonly<{
  projectContext: unknown;
  repositoryId: unknown;
  mapKind: unknown;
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

type PreparedCurrentMapVersionReadInput = Readonly<{
  projectContext: ProjectContext;
  projectId: MapChangeSetInput["projectId"];
  repositoryId: string;
  mapKind: "REPOSITORY_CODE_GRAPH";
}>;

const SAVE_INPUT_FIELDS = ["projectContext", "mapChangeSet"] as const;
const READ_INPUT_FIELDS = ["projectContext", "mapChangeSetId"] as const;
const CURRENT_MAP_VERSION_READ_INPUT_FIELDS = [
  "projectContext",
  "repositoryId",
  "mapKind",
] as const;
const CURRENT_MAP_VERSION_SELECT = {
  projectId: true,
  mapVersionId: true,
  repositoryId: true,
  versionNumber: true,
  mapKind: true,
  baseCommitSha: true,
  status: true,
  version: true,
} as const;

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

function failTaskRepositoryConflict(): never {
  throw new MapChangeSetDraftRepositoryError(
    MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE,
  );
}

function failMapVersionConflict(): never {
  throw new MapConstraintError(MAP_VERSION_CONFLICT_CODE, "currentMapVersion");
}

function parseOpaqueId(
  value: unknown,
  field: MapChangeSetDraftRepositoryField = "mapChangeSetId",
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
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

function prepareCurrentMapVersionReadInput(
  value: unknown,
): PreparedCurrentMapVersionReadInput {
  const input = readInput(value, CURRENT_MAP_VERSION_READ_INPUT_FIELDS);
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

  const mapKind = readDataProperty(input, "mapKind");
  if (mapKind !== "REPOSITORY_CODE_GRAPH") return failInput("mapKind");

  return Object.freeze({
    projectContext,
    projectId,
    repositoryId: parseOpaqueId(
      readDataProperty(input, "repositoryId"),
      "repositoryId",
    ),
    mapKind,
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

type PersistedMapVersionRow = Readonly<{
  projectId: string;
  mapVersionId: string;
  repositoryId: string;
  versionNumber: number;
  mapKind: string;
  baseCommitSha: string;
  status: string;
  version: number;
}>;

type PrismaTransactionClient = Prisma.TransactionClient;

function isPersistedMapVersionRow(
  value: unknown,
): value is PersistedMapVersionRow {
  if (!isPlainRecord(value)) return false;
  return (
    typeof value.projectId === "string" &&
    typeof value.mapVersionId === "string" &&
    typeof value.repositoryId === "string" &&
    typeof value.versionNumber === "number" &&
    Number.isSafeInteger(value.versionNumber) &&
    value.versionNumber >= 0 &&
    typeof value.mapKind === "string" &&
    typeof value.baseCommitSha === "string" &&
    typeof value.status === "string" &&
    typeof value.version === "number" &&
    Number.isSafeInteger(value.version) &&
    value.version >= 0
  );
}

function toCurrentMapVersion(
  row: unknown,
  prepared: PreparedCurrentMapVersionReadInput,
): MapVersionInput {
  if (
    !isPersistedMapVersionRow(row) ||
    row.projectId !== prepared.projectId ||
    row.repositoryId !== prepared.repositoryId ||
    row.mapKind !== prepared.mapKind ||
    row.status !== "CURRENT"
  ) {
    return failInvariant();
  }

  return Object.freeze({
    projectId: prepared.projectId,
    mapVersionId: row.mapVersionId,
    repositoryId: prepared.repositoryId,
    versionNumber: row.versionNumber,
    mapKind: prepared.mapKind,
    baseCommitSha: row.baseCommitSha.toLowerCase(),
    status: "CURRENT",
    repository: Object.freeze({
      projectId: prepared.projectId,
      repositoryId: prepared.repositoryId,
    }),
    version: row.version,
  });
}

function prismaErrorCode(value: unknown): string | undefined {
  if (!isObject(value)) return undefined;
  try {
    const code = Reflect.get(value, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

async function lockMapVersionRow(
  transaction: PrismaTransactionClient,
  prepared: PreparedSaveInput,
): Promise<void> {
  const rows = await transaction.$queryRaw<Array<{ map_version_id: string }>>(
    Prisma.sql`
      SELECT "map_version_id"
      FROM "map_versions"
      WHERE "project_id" = ${prepared.projectId}
        AND "map_version_id" = ${prepared.mapChangeSet.baseMapVersionId}
      FOR UPDATE
    `,
  );
  if (!Array.isArray(rows) || rows.length === 0) {
    return failMapVersionConflict();
  }
  if (rows.length !== 1) return failInvariant();
  const row = rows[0];
  if (
    !isPlainRecord(row) ||
    typeof row.map_version_id !== "string" ||
    row.map_version_id !== prepared.mapChangeSet.baseMapVersionId
  ) {
    return failInvariant();
  }
}

async function readLockedMapVersion(
  transaction: PrismaTransactionClient,
  prepared: PreparedSaveInput,
): Promise<unknown> {
  const row = await transaction.mapVersion.findFirst({
    where: {
      projectId: prepared.projectId,
      mapVersionId: prepared.mapChangeSet.baseMapVersionId,
    },
    select: CURRENT_MAP_VERSION_SELECT,
  });
  if (row === null) return failMapVersionConflict();
  return row;
}

function assertPersistedCurrentMapVersion(
  row: unknown,
  prepared: PreparedSaveInput,
): void {
  const expected = prepared.mapChangeSet.currentMapVersion;
  if (
    !isPersistedMapVersionRow(row) ||
    expected.status !== "CURRENT" ||
    expected.baseCommitSha === undefined ||
    expected.version === undefined ||
    row.projectId !== prepared.projectId ||
    row.mapVersionId !== expected.mapVersionId ||
    row.mapVersionId !== prepared.mapChangeSet.baseMapVersionId ||
    row.repositoryId !== expected.repositoryId ||
    row.mapKind !== expected.mapKind ||
    row.status !== "CURRENT" ||
    row.versionNumber !== expected.versionNumber ||
    row.version !== expected.version ||
    row.baseCommitSha.toLowerCase() !== expected.baseCommitSha ||
    expected.repository.projectId !== row.projectId ||
    expected.repository.repositoryId !== row.repositoryId
  ) {
    return failMapVersionConflict();
  }
}

async function assertTaskRepository(
  transaction: PrismaTransactionClient,
  prepared: PreparedSaveInput,
): Promise<void> {
  const taskRepository = await transaction.taskRepository.findUnique({
    where: {
      projectId_taskId_repositoryId: {
        projectId: prepared.projectId,
        taskId: prepared.mapChangeSet.taskId,
        repositoryId: prepared.mapChangeSet.currentMapVersion.repositoryId,
      },
    },
    select: {
      projectId: true,
      taskId: true,
      repositoryId: true,
    },
  });
  if (
    taskRepository === null ||
    taskRepository.projectId !== prepared.projectId ||
    taskRepository.taskId !== prepared.mapChangeSet.taskId ||
    taskRepository.repositoryId !== prepared.mapChangeSet.currentMapVersion.repositoryId
  ) {
    return failTaskRepositoryConflict();
  }
}

async function createInTransaction(
  transaction: PrismaTransactionClient,
  prepared: PreparedSaveInput,
): Promise<PrismaMapChangeSet> {
  await lockMapVersionRow(transaction, prepared);
  const currentMapVersion = await readLockedMapVersion(transaction, prepared);
  assertPersistedCurrentMapVersion(currentMapVersion, prepared);
  await assertTaskRepository(transaction, prepared);

  return transaction.mapChangeSet.create({
    data: {
      mapChangeSetId: prepared.mapChangeSet.mapChangeSetId,
      projectId: prepared.mapChangeSet.projectId,
      baseMapVersionId: prepared.mapChangeSet.baseMapVersionId,
      taskId: prepared.mapChangeSet.taskId,
      proposal: toPrismaJson(prepared.mapChangeSet.proposal),
      applyStatus: prepared.mapChangeSet.applyStatus,
    },
  });
}

/** Prisma-backed current MapVersion reader for the Server ingress boundary. */
export class PrismaCurrentMapVersionReader {
  constructor(private readonly client: PrismaClient) {
    if (!isObject(client) || !isObject(Reflect.get(client, "mapVersion"))) {
      throw new TypeError("Current Map Version Prisma store is unavailable.");
    }
  }

  async readCurrent(
    input: PrismaCurrentMapVersionReadInput,
  ): Promise<unknown> {
    const prepared = prepareCurrentMapVersionReadInput(input);
    try {
      const row = await this.client.mapVersion.findFirst({
        where: {
          projectId: prepared.projectId,
          repositoryId: prepared.repositoryId,
          mapKind: prepared.mapKind,
          status: "CURRENT",
        },
        orderBy: [
          { versionNumber: "desc" },
          { mapVersionId: "asc" },
        ],
        select: CURRENT_MAP_VERSION_SELECT,
      });
      return row === null ? null : toCurrentMapVersion(row, prepared);
    } catch (error: unknown) {
      if (error instanceof MapChangeSetDraftRepositoryError) throw error;
      return failStore();
    }
  }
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
    if (
      !isObject(client) ||
      !isObject(Reflect.get(client, "mapChangeSet")) ||
      !isObject(Reflect.get(client, "mapVersion")) ||
      !isObject(Reflect.get(client, "taskRepository")) ||
      typeof Reflect.get(client, "$transaction") !== "function"
    ) {
      throw new TypeError("Map Change Set Draft Prisma store is unavailable.");
    }
  }

  async create(input: unknown): Promise<MapChangeSetDraftRecord> {
    const prepared = prepareSaveInput(input);
    try {
      const row = await this.client.$transaction(
        (transaction) => createInTransaction(transaction, prepared),
        { isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel },
      );
      return fromPrismaRow(row, prepared.projectId);
    } catch (error: unknown) {
      if (
        error instanceof MapChangeSetDraftRepositoryError ||
        error instanceof MapConstraintError
      ) {
        throw error;
      }
      const code = prismaErrorCode(error);
      if (code === "P2002") return failDuplicate();
      if (code === "P2034") return failMapVersionConflict();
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

export function createPrismaCurrentMapVersionReader(
  client: PrismaClient,
): PrismaCurrentMapVersionReader {
  return new PrismaCurrentMapVersionReader(client);
}

export { PrismaMapChangeSetDraftRepository as MapChangeSetDraftRepository };
export { InMemoryMapChangeSetDraftRepository as MemoryMapChangeSetDraftRepository };

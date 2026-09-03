import { createHash, randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import type {
  AuditEventAppendInput,
  AuditEventAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { validateAuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { updateWithExpectedVersion } from "@/src/control-server/persistence/version-guard.js";

export const BASELINE_DRAFT_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "CONFIRMED",
] as const;
export type BaselineDraftStatus = (typeof BASELINE_DRAFT_STATUSES)[number];

export const BASELINE_DRAFT_ACTIONS = [
  "CREATED",
  "EDITED",
  "SUBMITTED",
  "CONFIRMED",
] as const;
export type BaselineDraftAction = (typeof BASELINE_DRAFT_ACTIONS)[number];

export const BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE =
  "BASELINE_DRAFT_REPOSITORY_INPUT_INVALID" as const;
export const BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED_CODE =
  "BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED" as const;
export const BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE =
  "BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT" as const;
export const BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE =
  "BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT" as const;
export const BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION" as const;
export const BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE =
  "BASELINE_DRAFT_REPOSITORY_UNAVAILABLE" as const;
export const BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE =
  "BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT" as const;

export type BaselineDraftRepositoryErrorCode =
  | typeof BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE;

const ERROR_MESSAGES: Readonly<Record<BaselineDraftRepositoryErrorCode, string>> = {
  BASELINE_DRAFT_REPOSITORY_INPUT_INVALID: "Baseline Draft repository input is invalid.",
  BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED: "Baseline Draft Project scope is unavailable.",
  BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT: "Baseline Draft version is stale.",
  BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT: "Baseline Draft state transition is invalid.",
  BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION: "Baseline Draft persistence invariant was violated.",
  BASELINE_DRAFT_REPOSITORY_UNAVAILABLE: "Baseline Draft persistence is unavailable.",
  BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT: "Baseline Draft analyst binding does not match.",
};

export class BaselineDraftRepositoryError extends Error {
  constructor(
    readonly code: BaselineDraftRepositoryErrorCode,
    readonly field?: string,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "BaselineDraftRepositoryError";
  }
}

export type BaselineDraftContent = Prisma.JsonValue;
export type BaselineDraftRecord = Readonly<{
  baselineDraftId: string;
  projectId: string;
  repositoryId: string;
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  content: BaselineDraftContent;
  status: BaselineDraftStatus;
  version: number;
  createdByUserId: string;
  updatedByUserId: string;
  submittedByUserId: string | null;
  confirmedByUserId: string | null;
  submittedAt: Date | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}>;

export type BaselineDraftHistoryRecord = Readonly<{
  baselineDraftHistoryId: string;
  projectId: string;
  baselineDraftId: string;
  actorUserId: string;
  action: BaselineDraftAction;
  beforeStatus: BaselineDraftStatus | null;
  afterStatus: BaselineDraftStatus;
  beforeContent: BaselineDraftContent | null;
  afterContent: BaselineDraftContent;
  reason: string | null;
  draftVersion: number;
  createdAt: Date;
}>;

export type BaselineDraftMutationResult = Readonly<{
  draft: BaselineDraftRecord;
  history: BaselineDraftHistoryRecord;
}>;

type CommonInput = Readonly<{
  projectContext: unknown;
  baselineDraftId: unknown;
  actorUserId: unknown;
  reason?: unknown;
  auditEvent: unknown;
}>;

export type BaselineDraftCreateInput = CommonInput & Readonly<{
  content: unknown;
}>;
export type BaselineDraftMutationInput = CommonInput & Readonly<{
  expectedVersion: unknown;
  content?: unknown;
}>;
export type BaselineDraftReadInput = Readonly<{
  projectContext: unknown;
  baselineDraftId: unknown;
}>;
export type BaselineDraftHistoryInput = BaselineDraftReadInput;

export interface BaselineDraftRepositoryPort {
  create(input: BaselineDraftCreateInput): Promise<BaselineDraftMutationResult>;
  edit(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult>;
  submit(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult>;
  confirm(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult>;
  read(input: BaselineDraftReadInput): Promise<BaselineDraftRecord | null>;
  history(input: BaselineDraftHistoryInput): Promise<readonly BaselineDraftHistoryRecord[]>;
}

export type BaselineDraftRepositoryOptions = Readonly<{
  idFactory?: () => string;
  now?: () => Date;
  auditEventAppendPort?: AuditEventAppendPort;
}>;

type PreparedScope = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
}>;
type PreparedCreate = PreparedScope & Readonly<{
  baselineDraftId: string;
  actorUserId: string;
  content: BaselineDraftContent;
  reason: string | null;
  createdAt: Date;
  auditEvent: AuditEventAppendInput;
}>;
type PreparedMutation = PreparedScope & Readonly<{
  baselineDraftId: string;
  actorUserId: string;
  expectedVersion: number;
  content?: BaselineDraftContent;
  reason: string | null;
  auditEvent: AuditEventAppendInput;
}>;

const MAX_INT = 2_147_483_647;
const CREATE_FIELDS = new Set(["projectContext", "baselineDraftId", "actorUserId", "content", "reason", "auditEvent"]);
const MUTATION_FIELDS = new Set(["projectContext", "baselineDraftId", "actorUserId", "expectedVersion", "content", "reason", "auditEvent"]);
const READ_FIELDS = new Set(["projectContext", "baselineDraftId"]);
const BASELINE_MAP_KIND = "REPOSITORY_CODE_GRAPH" as const;

type CurrentMapVersionBinding = Readonly<{
  mapVersionId: string;
  versionNumber: number;
  baseCommitSha: string;
  sourceDigest: string;
  status: "CURRENT";
}>;

type CurrentBinding = Readonly<{
  projectId: string;
  repositoryId: string;
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  mapVersion: CurrentMapVersionBinding | null;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try { return Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null; } catch { return false; }
}

function ownData(value: Record<string, unknown>, key: string): boolean {
  try { const descriptor = Object.getOwnPropertyDescriptor(value, key); return descriptor !== undefined && "value" in descriptor; } catch { return false; }
}

function readField(value: Record<string, unknown>, key: string): unknown {
  try { return ownData(value, key) ? value[key] : undefined; } catch { return undefined; }
}

function readInput(value: unknown, fields: ReadonlySet<string>): Record<string, unknown> {
  if (!isRecord(value)) failInput();
  let keys: readonly PropertyKey[];
  try { keys = Reflect.ownKeys(value); } catch { failInput(); }
  for (const key of keys) if (typeof key !== "string" || !fields.has(key) || !ownData(value, key)) failInput();
  return value;
}

function fail(code: BaselineDraftRepositoryErrorCode, field?: string): never {
  throw new BaselineDraftRepositoryError(code, field);
}
function failInput(field?: string): never { return fail(BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE, field); }
function failScope(): never { return fail(BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED_CODE); }
function failVersion(): never { return fail(BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE); }
function failState(): never { return fail(BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE); }
function failInvariant(): never { return fail(BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE); }
function failUnavailable(): never { return fail(BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE); }
function failAnalyst(): never { return fail(BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE); }

function toBigIntGeneration(value: unknown): bigint {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return failInvariant();
  }
  return BigInt(value);
}

function parseIdentifier(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512 || value !== value.trim() || /[\s\u0000-\u001f\u007f\\/]/u.test(value)) return failInput(field);
  return value;
}
function parseVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > MAX_INT) return failInput("expectedVersion");
  return value;
}
function parseContent(value: unknown, field = "content"): BaselineDraftContent {
  if (!Array.isArray(value) && !isRecord(value)) return failInput(field);
  try {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) return failInput(field);
    const parsed: unknown = JSON.parse(encoded);
    if (!Array.isArray(parsed) && !isRecord(parsed)) return failInput(field);
    return parsed as BaselineDraftContent;
  } catch { return failInput(field); }
}
function parseReason(value: unknown): string | null {
  if (value === undefined) return null;
  if (typeof value !== "string" || value.length > 2048 || value.includes("\u0000")) return failInput("reason");
  return value;
}
function parseDate(value: unknown, field: string): Date {
  void field;
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return failInvariant();
  return new Date(value.getTime());
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function deriveSourceDigest(content: BaselineDraftContent): string {
  try {
    const encoded = JSON.stringify(content);
    if (encoded === undefined) return failInvariant();
    return `sha256:${createHash("sha256").update(encoded).digest("hex")}`;
  } catch {
    return failInvariant();
  }
}

function parseAuditEvent(
  value: unknown,
  projectContext: ProjectContext,
  actorUserId: string,
  baselineDraftId: string,
): AuditEventAppendInput {
  if (value === undefined) return failInput("auditEvent");

  let validated: ReturnType<typeof validateAuditEventAppendInput>;
  try {
    validated = validateAuditEventAppendInput(value);
  } catch {
    return failInput("auditEvent");
  }

  if (
    validated.projectContext !== projectContext ||
    validated.actorKind !== "USER" ||
    validated.actorId !== actorUserId ||
    validated.subjectKind !== "MAP" ||
    validated.subjectId !== baselineDraftId ||
    validated.eventKind !== "STATE_CHANGE" ||
    validated.outcome !== "ACCEPTED" ||
    validated.taskId !== undefined ||
    validated.executionId !== undefined ||
    validated.operationId !== undefined
  ) {
    return failInput("auditEvent");
  }

  return Object.freeze({
    auditEventId: validated.auditEventId,
    projectContext: validated.projectContext,
    actorKind: validated.actorKind,
    actorId: validated.actorId,
    subjectKind: validated.subjectKind,
    subjectId: validated.subjectId,
    eventKind: validated.eventKind,
    outcome: validated.outcome,
    payloadDigest: validated.payloadDigest,
    ...(validated.safeMetadata === undefined
      ? {}
      : { safeMetadata: Object.freeze({ ...validated.safeMetadata }) }),
    restoreGeneration: validated.restoreGeneration,
    createdAt: cloneDate(validated.createdAt),
  });
}

function prepareScope(value: Record<string, unknown>): PreparedScope {
  try {
    const projectContext = requireProjectContext(readField(value, "projectContext"));
    return { projectContext, projectId: projectScopeWhere(projectContext).projectId };
  } catch { return failScope(); }
}
function prepareCreate(value: BaselineDraftCreateInput, now: () => Date): PreparedCreate {
  const input = readInput(value, CREATE_FIELDS);
  const scope = prepareScope(input);
  const baselineDraftId = parseIdentifier(readField(input, "baselineDraftId"), "baselineDraftId");
  const actorUserId = parseIdentifier(readField(input, "actorUserId"), "actorUserId");
  return {
    ...scope,
    baselineDraftId,
    actorUserId,
    content: parseContent(readField(input, "content")),
    reason: parseReason(readField(input, "reason")),
    createdAt: parseDate(now(), "createdAt"),
    auditEvent: parseAuditEvent(
      readField(input, "auditEvent"),
      scope.projectContext,
      actorUserId,
      baselineDraftId,
    ),
  };
}
function prepareMutation(value: BaselineDraftMutationInput): PreparedMutation {
  const input = readInput(value, MUTATION_FIELDS);
  const scope = prepareScope(input);
  const content = readField(input, "content");
  const baselineDraftId = parseIdentifier(readField(input, "baselineDraftId"), "baselineDraftId");
  const actorUserId = parseIdentifier(readField(input, "actorUserId"), "actorUserId");
  return {
    ...scope,
    baselineDraftId,
    actorUserId,
    expectedVersion: parseVersion(readField(input, "expectedVersion")),
    ...(content === undefined ? {} : { content: parseContent(content) }),
    reason: parseReason(readField(input, "reason")),
    auditEvent: parseAuditEvent(
      readField(input, "auditEvent"),
      scope.projectContext,
      actorUserId,
      baselineDraftId,
    ),
  };
}
function prepareRead(value: BaselineDraftReadInput): PreparedScope & Readonly<{ baselineDraftId: string }> {
  const input = readInput(value, READ_FIELDS);
  return { ...prepareScope(input), baselineDraftId: parseIdentifier(readField(input, "baselineDraftId"), "baselineDraftId") };
}

function status(value: unknown): BaselineDraftStatus {
  if (value === "DRAFT" || value === "SUBMITTED" || value === "CONFIRMED") return value;
  return failInvariant();
}
function action(value: unknown): BaselineDraftAction {
  if (value === "CREATED" || value === "EDITED" || value === "SUBMITTED" || value === "CONFIRMED") return value;
  return failInvariant();
}
function jsonOrNull(value: Prisma.JsonValue | null | undefined): BaselineDraftContent | null {
  if (value === null || value === undefined) return null;
  return parseContent(value, "storedContent");
}

function toDraftRecord(row: Record<string, unknown>, projectId: string): BaselineDraftRecord {
  if (
    row.projectId !== projectId ||
    typeof row.baselineDraftId !== "string" ||
    typeof row.repositoryId !== "string" ||
    typeof row.baseCommitSha !== "string" ||
    typeof row.baseMapRootVersion !== "number" ||
    !Number.isSafeInteger(row.baseMapRootVersion) ||
    row.baseMapRootVersion < 0 ||
    typeof row.version !== "number" ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0 ||
    typeof row.createdByUserId !== "string" ||
    typeof row.updatedByUserId !== "string" ||
    !(row.content instanceof Object)
  ) return failInvariant();

  const baseMapVersionId =
    row.baseMapVersionId === null
      ? null
      : parseIdentifier(row.baseMapVersionId, "baseMapVersionId");
  const baseSourceDigest =
    row.baseSourceDigest === null
      ? null
      : parseIdentifier(row.baseSourceDigest, "baseSourceDigest");
  if ((baseMapVersionId === null) !== (baseSourceDigest === null)) {
    return failInvariant();
  }

  return Object.freeze({
    baselineDraftId: row.baselineDraftId,
    projectId,
    repositoryId: parseIdentifier(row.repositoryId, "repositoryId"),
    baseCommitSha: parseIdentifier(row.baseCommitSha, "baseCommitSha"),
    baseMapVersionId,
    baseMapRootVersion: row.baseMapRootVersion,
    baseSourceDigest,
    content: parseContent(row.content, "storedContent"),
    status: status(row.status), version: row.version,
    createdByUserId: row.createdByUserId, updatedByUserId: row.updatedByUserId,
    submittedByUserId: row.submittedByUserId === null ? null : parseIdentifier(row.submittedByUserId, "submittedByUserId"),
    confirmedByUserId: row.confirmedByUserId === null ? null : parseIdentifier(row.confirmedByUserId, "confirmedByUserId"),
    submittedAt: row.submittedAt === null ? null : parseDate(row.submittedAt, "submittedAt"),
    confirmedAt: row.confirmedAt === null ? null : parseDate(row.confirmedAt, "confirmedAt"),
    createdAt: parseDate(row.createdAt, "createdAt"), updatedAt: parseDate(row.updatedAt, "updatedAt"),
  });
}
function toHistoryRecord(row: Record<string, unknown>, projectId: string): BaselineDraftHistoryRecord {
  if (row.projectId !== projectId || typeof row.baselineDraftHistoryId !== "string" || typeof row.baselineDraftId !== "string" || typeof row.actorUserId !== "string" || typeof row.draftVersion !== "number" || !Number.isSafeInteger(row.draftVersion) || row.draftVersion < 0) return failInvariant();
  return Object.freeze({
    baselineDraftHistoryId: row.baselineDraftHistoryId, projectId, baselineDraftId: row.baselineDraftId,
    actorUserId: row.actorUserId, action: action(row.action), beforeStatus: row.beforeStatus === null ? null : status(row.beforeStatus), afterStatus: status(row.afterStatus),
    beforeContent: jsonOrNull(row.beforeContent as Prisma.JsonValue | null), afterContent: parseContent(row.afterContent, "storedContent"), reason: row.reason === null ? null : parseReason(row.reason), draftVersion: row.draftVersion, createdAt: parseDate(row.createdAt, "createdAt"),
  });
}

const DRAFT_SELECT = {
  baselineDraftId: true, projectId: true, repositoryId: true, baseCommitSha: true,
  baseMapVersionId: true, baseMapRootVersion: true, baseSourceDigest: true,
  content: true, status: true, version: true,
  createdByUserId: true, updatedByUserId: true, submittedByUserId: true, confirmedByUserId: true,
  submittedAt: true, confirmedAt: true, createdAt: true, updatedAt: true,
} as const;
const HISTORY_SELECT = {
  baselineDraftHistoryId: true, projectId: true, baselineDraftId: true, actorUserId: true,
  action: true, beforeStatus: true, afterStatus: true, beforeContent: true, afterContent: true,
  reason: true, draftVersion: true, createdAt: true,
} as const;

const REPOSITORY_BINDING_SELECT = {
  projectId: true,
  repositoryId: true,
  currentCommitSha: true,
  status: true,
} as const;

const MAP_ROOT_BINDING_SELECT = {
  projectId: true,
  versionNumber: true,
  status: true,
} as const;

const MAP_VERSION_BINDING_SELECT = {
  projectId: true,
  mapVersionId: true,
  repositoryId: true,
  versionNumber: true,
  mapKind: true,
  baseCommitSha: true,
  sourceDigest: true,
  status: true,
} as const;

function readBindingText(value: unknown, field: string): string {
  return parseIdentifier(value, field);
}

async function readCurrentBinding(
  transaction: Prisma.TransactionClient,
  projectId: string,
): Promise<CurrentBinding> {
  const repository = await transaction.repository.findFirst({
    where: { projectId, status: "ACTIVE" },
    orderBy: [{ updatedAt: "desc" }, { repositoryId: "asc" }],
    select: REPOSITORY_BINDING_SELECT,
  });
  const mapRoot = await transaction.mapRoot.findUnique({
    where: { projectId },
    select: MAP_ROOT_BINDING_SELECT,
  });

  if (repository === null || mapRoot === null) return failUnavailable();

  const repositoryRow = repository as unknown as Record<string, unknown>;
  const mapRootRow = mapRoot as unknown as Record<string, unknown>;
  if (
    readBindingText(repositoryRow.projectId, "repository.projectId") !== projectId ||
    readBindingText(repositoryRow.repositoryId, "repositoryId") === "" ||
    repositoryRow.status !== "ACTIVE" ||
    typeof repositoryRow.currentCommitSha !== "string" ||
    repositoryRow.currentCommitSha.length === 0 ||
    mapRootRow.projectId !== projectId ||
    mapRootRow.status !== "CURRENT" ||
    typeof mapRootRow.versionNumber !== "number" ||
    !Number.isSafeInteger(mapRootRow.versionNumber) ||
    mapRootRow.versionNumber < 0
  ) {
    return failInvariant();
  }

  const repositoryId = readBindingText(repositoryRow.repositoryId, "repositoryId");
  const baseCommitSha = readBindingText(
    repositoryRow.currentCommitSha,
    "baseCommitSha",
  );
  const baseMapRootVersion = mapRootRow.versionNumber;

  const mapVersion = await transaction.mapVersion.findFirst({
    where: {
      projectId,
      repositoryId,
      mapKind: BASELINE_MAP_KIND,
      status: "CURRENT",
    },
    orderBy: [{ versionNumber: "desc" }, { mapVersionId: "asc" }],
    select: MAP_VERSION_BINDING_SELECT,
  });

  if (mapVersion === null) {
    return Object.freeze({
      projectId,
      repositoryId,
      baseCommitSha,
      baseMapVersionId: null,
      baseMapRootVersion,
      baseSourceDigest: null,
      mapVersion: null,
    });
  }

  const mapVersionRow = mapVersion as unknown as Record<string, unknown>;
  if (
    mapVersionRow.projectId !== projectId ||
    readBindingText(mapVersionRow.repositoryId, "mapVersion.repositoryId") !== repositoryId ||
    mapVersionRow.mapKind !== BASELINE_MAP_KIND ||
    mapVersionRow.status !== "CURRENT" ||
    typeof mapVersionRow.versionNumber !== "number" ||
    !Number.isSafeInteger(mapVersionRow.versionNumber) ||
    mapVersionRow.versionNumber < 0 ||
    typeof mapVersionRow.sourceDigest !== "string" ||
    mapVersionRow.sourceDigest.length === 0
  ) {
    return failInvariant();
  }

  const mapVersionId = readBindingText(
    mapVersionRow.mapVersionId,
    "baseMapVersionId",
  );
  const mapVersionBaseCommitSha = readBindingText(
    mapVersionRow.baseCommitSha,
    "mapVersion.baseCommitSha",
  );
  if (
    mapVersionBaseCommitSha !== baseCommitSha ||
    mapVersionRow.versionNumber !== baseMapRootVersion
  ) {
    return failVersion();
  }
  const sourceDigest = readBindingText(
    mapVersionRow.sourceDigest,
    "baseSourceDigest",
  );
  const currentMapVersion: CurrentMapVersionBinding = Object.freeze({
    mapVersionId,
    versionNumber: mapVersionRow.versionNumber,
    baseCommitSha: mapVersionBaseCommitSha,
    sourceDigest,
    status: "CURRENT",
  });

  return Object.freeze({
    projectId,
    repositoryId,
    baseCommitSha,
    baseMapVersionId: mapVersionId,
    baseMapRootVersion,
    baseSourceDigest: sourceDigest,
    mapVersion: currentMapVersion,
  });
}

function assertBindingMatches(
  draft: BaselineDraftRecord,
  binding: CurrentBinding,
): void {
  if (
    draft.repositoryId !== binding.repositoryId ||
    draft.baseCommitSha !== binding.baseCommitSha ||
    draft.baseMapVersionId !== binding.baseMapVersionId ||
    draft.baseMapRootVersion !== binding.baseMapRootVersion ||
    draft.baseSourceDigest !== binding.baseSourceDigest
  ) {
    return failVersion();
  }
}

function baselineAuditEvent(
  source: AuditEventAppendInput,
  mapVersionId: string,
  mapVersionNumber: number,
  createdAt: Date,
): AuditEventAppendInput {
  return Object.freeze({
    auditEventId: randomUUID(),
    projectContext: source.projectContext,
    actorKind: source.actorKind,
    actorId: source.actorId,
    subjectKind: "MAP",
    subjectId: mapVersionId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest: source.payloadDigest,
    safeMetadata: Object.freeze({
      mapAction: "BASELINE_VERSION_UPDATE",
      mapVersionNumber,
    }),
    restoreGeneration: source.restoreGeneration,
    createdAt: cloneDate(createdAt),
  });
}

export class BaselineDraftRepository implements BaselineDraftRepositoryPort {
  private readonly idFactory: () => string;
  private readonly now: () => Date;
  constructor(private readonly client: PrismaClient, private readonly options: BaselineDraftRepositoryOptions = {}) {
    this.idFactory = options.idFactory ?? randomUUID;
    this.now = options.now ?? (() => new Date());
  }

  async create(input: BaselineDraftCreateInput): Promise<BaselineDraftMutationResult> {
    const prepared = prepareCreate(input, this.now);
    return this.client.$transaction((transaction) => this.createInTransaction(transaction, prepared), { isolationLevel: "Serializable" });
  }
  async edit(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult> { return this.mutate(input, "EDITED"); }
  async submit(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult> { return this.mutate(input, "SUBMITTED"); }
  async confirm(input: BaselineDraftMutationInput): Promise<BaselineDraftMutationResult> { return this.mutate(input, "CONFIRMED"); }
  async read(input: BaselineDraftReadInput): Promise<BaselineDraftRecord | null> {
    const prepared = prepareRead(input);
    try {
      const row = await this.client.baselineDraft.findFirst({ where: { projectId: prepared.projectId, baselineDraftId: prepared.baselineDraftId }, select: DRAFT_SELECT });
      return row === null ? null : toDraftRecord(row as unknown as Record<string, unknown>, prepared.projectId);
    } catch { return failUnavailable(); }
  }
  async history(input: BaselineDraftHistoryInput): Promise<readonly BaselineDraftHistoryRecord[]> {
    const prepared = prepareRead(input);
    try {
      const rows = await this.client.baselineDraftHistory.findMany({ where: { projectId: prepared.projectId, baselineDraftId: prepared.baselineDraftId }, orderBy: [{ draftVersion: "asc" }, { createdAt: "asc" }], select: HISTORY_SELECT });
      return Object.freeze(rows.map((row) => toHistoryRecord(row as unknown as Record<string, unknown>, prepared.projectId)));
    } catch { return failUnavailable(); }
  }

  private async mutate(input: BaselineDraftMutationInput, operation: Exclude<BaselineDraftAction, "CREATED">): Promise<BaselineDraftMutationResult> {
    const prepared = prepareMutation(input);
    return this.client.$transaction((transaction) => this.mutateInTransaction(transaction, prepared, operation), { isolationLevel: "Serializable" });
  }

  private async createInTransaction(transaction: Prisma.TransactionClient, prepared: PreparedCreate): Promise<BaselineDraftMutationResult> {
    const createdAt = prepared.createdAt;
    const baselineDraftId = prepared.baselineDraftId;
    try {
      const binding = await readCurrentBinding(transaction, prepared.projectId);
      const draft = await transaction.baselineDraft.create({ data: {
        baselineDraftId,
        projectId: prepared.projectId,
        repositoryId: binding.repositoryId,
        baseCommitSha: binding.baseCommitSha,
        baseMapVersionId: binding.baseMapVersionId,
        baseMapRootVersion: binding.baseMapRootVersion,
        baseSourceDigest: binding.baseSourceDigest,
        content: prepared.content as Prisma.InputJsonValue,
        status: "DRAFT",
        version: 0,
        createdByUserId: prepared.actorUserId, updatedByUserId: prepared.actorUserId, submittedByUserId: null, confirmedByUserId: null, submittedAt: null, confirmedAt: null, createdAt, updatedAt: createdAt,
      }, select: DRAFT_SELECT });
      const history = await transaction.baselineDraftHistory.create({ data: {
        baselineDraftHistoryId: this.idFactory(), projectId: prepared.projectId, baselineDraftId, actorUserId: prepared.actorUserId, action: "CREATED", beforeStatus: null, afterStatus: "DRAFT", beforeContent: undefined, afterContent: prepared.content as Prisma.InputJsonValue, reason: prepared.reason, draftVersion: 0, createdAt,
      }, select: HISTORY_SELECT });
      await this.appendAudit(transaction, prepared.auditEvent);
      return { draft: toDraftRecord(draft as unknown as Record<string, unknown>, prepared.projectId), history: toHistoryRecord(history as unknown as Record<string, unknown>, prepared.projectId) };
    } catch (error: unknown) { return this.translateDatabaseError(error); }
  }

  private async mutateInTransaction(transaction: Prisma.TransactionClient, prepared: PreparedMutation, operation: Exclude<BaselineDraftAction, "CREATED">): Promise<BaselineDraftMutationResult> {
    try {
      const current = await transaction.baselineDraft.findFirst({ where: { projectId: prepared.projectId, baselineDraftId: prepared.baselineDraftId }, select: DRAFT_SELECT });
      if (current === null) return failVersion();
      const currentRecord = toDraftRecord(current as unknown as Record<string, unknown>, prepared.projectId);
      const expectedStatus: BaselineDraftStatus = operation === "EDITED" ? "DRAFT" : operation === "SUBMITTED" ? "DRAFT" : "SUBMITTED";
      if (currentRecord.status !== expectedStatus) return failState();
      if (
        (operation === "EDITED" || operation === "SUBMITTED") &&
        currentRecord.createdByUserId !== prepared.actorUserId
      ) {
        return failAnalyst();
      }

      if (operation === "CONFIRMED") {
        assertBindingMatches(currentRecord, await readCurrentBinding(transaction, prepared.projectId));
      }

      const nextStatus: BaselineDraftStatus = operation === "EDITED" ? "DRAFT" : operation === "SUBMITTED" ? "SUBMITTED" : "CONFIRMED";
      const nextContent = prepared.content ?? currentRecord.content;
      const now = parseDate(this.now(), "updatedAt");
      const guardResult = await updateWithExpectedVersion(
        async (mutation) => {
          const updated = await transaction.baselineDraft.updateMany({
            where: mutation.where,
            data: mutation.data,
          });
          return updated.count;
        },
        {
          where: {
            projectId: prepared.projectId,
            baselineDraftId: prepared.baselineDraftId,
            status: expectedStatus,
          },
          expectedVersion: prepared.expectedVersion,
          data: {
            content: nextContent as Prisma.InputJsonValue,
            status: nextStatus,
            updatedByUserId: prepared.actorUserId,
            ...(operation === "SUBMITTED"
              ? { submittedByUserId: prepared.actorUserId, submittedAt: now }
              : {}),
            ...(operation === "CONFIRMED"
              ? { confirmedByUserId: prepared.actorUserId, confirmedAt: now }
              : {}),
          },
          updatedAt: now,
        },
      );
      if (guardResult.status === "rejected") return failVersion();

      let confirmedMapVersion: Readonly<{
        mapVersionId: string;
        versionNumber: number;
      }> | undefined;
      if (operation === "CONFIRMED") {
        const latestBinding = await readCurrentBinding(
          transaction,
          prepared.projectId,
        );
        assertBindingMatches(currentRecord, latestBinding);
        confirmedMapVersion = await this.applyBaselineInTransaction(
          transaction,
          latestBinding,
          nextContent,
          prepared.auditEvent.restoreGeneration,
          now,
        );
      }

      const draft = await transaction.baselineDraft.findFirst({ where: { projectId: prepared.projectId, baselineDraftId: prepared.baselineDraftId }, select: DRAFT_SELECT });
      if (draft === null) return failInvariant();
      const draftRecord = toDraftRecord(draft as unknown as Record<string, unknown>, prepared.projectId);
      const history = await transaction.baselineDraftHistory.create({ data: {
        baselineDraftHistoryId: this.idFactory(), projectId: prepared.projectId, baselineDraftId: prepared.baselineDraftId, actorUserId: prepared.actorUserId, action: operation, beforeStatus: currentRecord.status, afterStatus: draftRecord.status, beforeContent: currentRecord.content as Prisma.InputJsonValue, afterContent: draftRecord.content as Prisma.InputJsonValue, reason: prepared.reason, draftVersion: draftRecord.version, createdAt: now,
      }, select: HISTORY_SELECT });
      await this.appendAudit(transaction, prepared.auditEvent);
      if (confirmedMapVersion !== undefined) {
        await this.appendAudit(
          transaction,
          baselineAuditEvent(
            prepared.auditEvent,
            confirmedMapVersion.mapVersionId,
            confirmedMapVersion.versionNumber,
            now,
          ),
        );
      }
      return { draft: draftRecord, history: toHistoryRecord(history as unknown as Record<string, unknown>, prepared.projectId) };
    } catch (error: unknown) { return this.translateDatabaseError(error); }
  }

  private async applyBaselineInTransaction(
    transaction: Prisma.TransactionClient,
    binding: CurrentBinding,
    content: BaselineDraftContent,
    restoreGeneration: unknown,
    createdAt: Date,
  ): Promise<Readonly<{ mapVersionId: string; versionNumber: number }>> {
    if (binding.baseMapRootVersion >= MAX_INT) return failInvariant();
    const versionNumber = binding.baseMapRootVersion + 1;
    const mapVersionId = this.idFactory();
    const sourceDigest = deriveSourceDigest(content);

    if (binding.mapVersion !== null) {
      const superseded = await transaction.mapVersion.updateMany({
        where: {
          projectId: binding.projectId,
          mapVersionId: binding.mapVersion.mapVersionId,
          status: "CURRENT",
        },
        data: { status: "SUPERSEDED", updatedAt: cloneDate(createdAt) },
      });
      if (superseded.count !== 1) return failVersion();
    }

    await transaction.mapVersion.create({
      data: {
        mapVersionId,
        projectId: binding.projectId,
        repositoryId: binding.repositoryId,
        versionNumber,
        mapKind: BASELINE_MAP_KIND,
        baseCommitSha: binding.baseCommitSha,
        sourceDigest,
        status: "CURRENT",
        createdByRunnerId: null,
        restoreGeneration: toBigIntGeneration(restoreGeneration),
        version: 0,
        createdAt: cloneDate(createdAt),
        updatedAt: cloneDate(createdAt),
      },
    });

    const rootUpdated = await transaction.mapRoot.updateMany({
      where: {
        projectId: binding.projectId,
        versionNumber: binding.baseMapRootVersion,
        status: "CURRENT",
      },
      data: {
        versionNumber,
        updatedAt: cloneDate(createdAt),
      },
    });
    if (rootUpdated.count !== 1) return failVersion();

    return Object.freeze({ mapVersionId, versionNumber });
  }

  private async appendAudit(
    transaction: Prisma.TransactionClient,
    event: AuditEventAppendInput,
  ): Promise<void> {
    if (this.options.auditEventAppendPort === undefined) return failUnavailable();
    await this.options.auditEventAppendPort.append(transaction, event);
  }

  private translateDatabaseError(error: unknown): never {
    if (error instanceof BaselineDraftRepositoryError) throw error;
    if (typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === "P2002") return failState();
    if (typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === "P2034") return failVersion();
    return failUnavailable();
  }
}

export function createBaselineDraftRepository(client: PrismaClient, options: BaselineDraftRepositoryOptions = {}): BaselineDraftRepository {
  return new BaselineDraftRepository(client, options);
}

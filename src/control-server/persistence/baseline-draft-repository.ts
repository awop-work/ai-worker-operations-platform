import { createHash, randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import type {
  AuditEventAppendInput,
  AuditEventAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS,
  INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS,
  INITIAL_ANALYSIS_BINDING_EXPIRED_STATUS,
  INITIAL_ANALYSIS_BINDING_REVOKED_STATUS,
  INITIAL_ANALYSIS_MODE,
  INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  type InitialAnalysisBindingIssueInput,
  type InitialAnalysisBindingInvalidationInput,
  type InitialAnalysisBindingPort,
  type InitialAnalysisBindingRecord,
} from "@/src/control-server/analysis/initial-analysis.js";
import {
  parseBaselineMapDraft,
  type BaselineMapDraft,
  type BaselineMapDraftNode,
} from "@/src/control-server/analysis/baseline-map-draft.js";
import { validateAuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRunnerId,
  parseTaskId,
  type ProjectId,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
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
export const ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID_CODE =
  "ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID" as const;
export const ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED_CODE =
  "ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED" as const;
export const ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE =
  "ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT" as const;
export const ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION" as const;
export const ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE_CODE =
  "ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE" as const;

export type BaselineDraftRepositoryErrorCode =
  | typeof BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE
  | typeof BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE
  | typeof ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID_CODE
  | typeof ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED_CODE
  | typeof ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE
  | typeof ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION_CODE
  | typeof ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE_CODE;

const ERROR_MESSAGES: Readonly<Record<BaselineDraftRepositoryErrorCode, string>> = {
  BASELINE_DRAFT_REPOSITORY_INPUT_INVALID: "Baseline Draft repository input is invalid.",
  BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED: "Baseline Draft Project scope is unavailable.",
  BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT: "Baseline Draft version is stale.",
  BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT: "Baseline Draft state transition is invalid.",
  BASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATION: "Baseline Draft persistence invariant was violated.",
  BASELINE_DRAFT_REPOSITORY_UNAVAILABLE: "Baseline Draft persistence is unavailable.",
  BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT: "Baseline Draft analyst binding does not match.",
  ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID: "Analysis binding input is invalid.",
  ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED: "Analysis binding Project scope is unavailable.",
  ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT: "Analysis binding state transition is invalid.",
  ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION: "Analysis binding persistence invariant was violated.",
  ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE: "Analysis binding persistence is unavailable.",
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
  analysisBindingId: string;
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
  analysisBindingId: unknown;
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

export type AnalysisBindingStatus =
  | typeof INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_EXPIRED_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_REVOKED_STATUS;

export type AnalysisBindingRecord = Omit<
  InitialAnalysisBindingRecord,
  "status"
> & Readonly<{ status: AnalysisBindingStatus }>;

export type AnalysisBindingReadInput = Readonly<{
  projectContext: unknown;
  analysisBindingId: unknown;
}>;

export type AnalysisBindingRepositoryOptions = Readonly<{
  client: PrismaClient;
  bindingIdFactory?: () => string;
  now?: () => Date;
  ttlMs?: number;
}>;

export const INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS = 30 * 60 * 1000;

export interface AnalysisBindingRepositoryPort extends InitialAnalysisBindingPort {
  read(input: AnalysisBindingReadInput): Promise<AnalysisBindingRecord | null>;
}

type PreparedScope = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
}>;
type PreparedCreate = PreparedScope & Readonly<{
  baselineDraftId: string;
  analysisBindingId: string;
  actorUserId: string;
  content: BaselineDraftContent;
  reason: string | null;
  createdAt: Date;
  auditEvent: AuditEventAppendInput;
}>;
type PreparedMutation = PreparedScope & Readonly<{
  baselineDraftId: string;
  analysisBindingId: string;
  actorUserId: string;
  expectedVersion: number;
  content?: BaselineDraftContent;
  reason: string | null;
  auditEvent: AuditEventAppendInput;
}>;

const MAX_INT = 2_147_483_647;
const CREATE_FIELDS = new Set(["projectContext", "baselineDraftId", "analysisBindingId", "actorUserId", "content", "reason", "auditEvent"]);
const MUTATION_FIELDS = new Set(["projectContext", "baselineDraftId", "analysisBindingId", "actorUserId", "expectedVersion", "content", "reason", "auditEvent"]);
const READ_FIELDS = new Set(["projectContext", "baselineDraftId"]);
const BASELINE_MAP_KIND = "REPOSITORY_CODE_GRAPH" as const;
const INITIAL_ANALYSIS_EVIDENCE_KIND = "VALIDATION" as const;
const INITIAL_ANALYSIS_EVIDENCE_SOURCE_KIND = "RUNNER" as const;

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
  taskId: string;
  runnerId: string;
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  mapVersion: CurrentMapVersionBinding | null;
}>;

type CurrentMapVersionSnapshot = Readonly<{
  projectId: string;
  mapVersionId: string;
  repositoryId: string;
  versionNumber: number;
  mapKind: typeof BASELINE_MAP_KIND;
  baseCommitSha: string;
  sourceDigest: string;
  status: "CURRENT";
  createdByRunnerId: string | null;
  restoreGeneration: bigint;
}>;

type CurrentMapVersionNodeSnapshot = Readonly<{
  projectId: string;
  mapVersionNodeId: string;
  mapVersionId: string;
  mapNodeId: string;
  displayName: string | null;
  responsibility: string | null;
  parentNodeId: string | null;
  status: string;
  mergeTargetNodeId: string | null;
}>;

type CurrentMapEdgeSnapshot = Readonly<{
  projectId: string;
  mapEdgeId: string;
  mapVersionId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationKind: string;
  status: string;
  evidenceId: string | null;
}>;

type CurrentRepositoryMapSnapshot = Readonly<{
  version: CurrentMapVersionSnapshot;
  nodes: readonly CurrentMapVersionNodeSnapshot[];
  edges: readonly CurrentMapEdgeSnapshot[];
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
function generatedIdentifier(idFactory: () => string): string {
  let value: string;
  try {
    value = idFactory();
  } catch {
    return failInvariant();
  }
  return isSafeStoredIdentifier(value) ? value : failInvariant();
}
function parseVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > MAX_INT) return failInput("expectedVersion");
  return value;
}
function parseContent(value: unknown, field = "content"): BaselineDraftContent {
  try {
    return parseBaselineMapDraft(value) as unknown as BaselineDraftContent;
  } catch {
    return failInput(field);
  }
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

function parseStoredInteger(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return failInvariant();
  }
  return value;
}

function parseStoredBigInt(value: unknown): bigint {
  if (typeof value !== "bigint" || value < 0n) return failInvariant();
  return value;
}

function parseStoredText(value: unknown, nullable = false): string | null {
  if (value === null && nullable) return null;
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInvariant();
  }
  return value;
}

function parseStoredIdentifier(value: unknown, nullable = false): string | null {
  if (value === null && nullable) return null;
  if (!isSafeStoredIdentifier(value)) return failInvariant();
  return value;
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function deriveSourceDigest(content: unknown): string {
  try {
    const encoded = JSON.stringify(content);
    if (encoded === undefined) return failInvariant();
    return `sha256:${createHash("sha256").update(encoded).digest("hex")}`;
  } catch {
    return failInvariant();
  }
}

function initialAnalysisEvidenceSummary(
  binding: CurrentBinding,
  evidence: BaselineMapDraft["evidence"][number],
): Prisma.InputJsonValue {
  return {
    runnerId: binding.runnerId,
    analyzerId: evidence.summary.analyzerId,
    analyzerInterfaceVersion: evidence.summary.analyzerInterfaceVersion,
    analyzerVersion: evidence.summary.analyzerVersion,
    analysisMode: evidence.summary.analysisMode,
    baseCommitSha: evidence.summary.baseCommitSha,
    targetCommitSha: evidence.summary.targetCommitSha,
    gitTreeSha: evidence.summary.gitTreeSha,
    analyzedPathCount: evidence.summary.analyzedPathCount,
    changeCount: evidence.summary.changeCount,
    unsupportedFormatCount: evidence.summary.unsupportedFormatCount,
    unconfirmedItemCount: evidence.summary.unconfirmedItemCount,
  };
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
  const analysisBindingId = parseIdentifier(
    readField(input, "analysisBindingId"),
    "analysisBindingId",
  );
  const actorUserId = parseIdentifier(readField(input, "actorUserId"), "actorUserId");
  return {
    ...scope,
    baselineDraftId,
    analysisBindingId,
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
  const analysisBindingId = parseIdentifier(
    readField(input, "analysisBindingId"),
    "analysisBindingId",
  );
  const actorUserId = parseIdentifier(readField(input, "actorUserId"), "actorUserId");
  return {
    ...scope,
    baselineDraftId,
    analysisBindingId,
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
    analysisBindingId: parseIdentifier(row.analysisBindingId, "analysisBindingId"),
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
  baselineDraftId: true, projectId: true, analysisBindingId: true, repositoryId: true, baseCommitSha: true,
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

const MAP_VERSION_CARRY_FORWARD_SELECT = {
  projectId: true,
  mapVersionId: true,
  repositoryId: true,
  versionNumber: true,
  mapKind: true,
  baseCommitSha: true,
  sourceDigest: true,
  status: true,
  createdByRunnerId: true,
  restoreGeneration: true,
} as const;

const MAP_VERSION_NODE_CARRY_FORWARD_SELECT = {
  projectId: true,
  mapVersionNodeId: true,
  mapVersionId: true,
  mapNodeId: true,
  displayName: true,
  responsibility: true,
  parentNodeId: true,
  status: true,
  mergeTargetNodeId: true,
} as const;

const MAP_EDGE_CARRY_FORWARD_SELECT = {
  projectId: true,
  mapEdgeId: true,
  mapVersionId: true,
  sourceNodeId: true,
  targetNodeId: true,
  relationKind: true,
  status: true,
  evidenceId: true,
} as const;

const MAP_NODE_SELECT = {
  projectId: true,
  mapNodeId: true,
  repositoryId: true,
  mapKind: true,
  nodeKind: true,
  identityKey: true,
} as const;

const ANALYSIS_BINDING_SELECT = {
  analysisBindingId: true,
  projectId: true,
  repositoryId: true,
  taskId: true,
  runnerId: true,
  analystUserId: true,
  analysisMode: true,
  capabilities: true,
  baseCommitSha: true,
  baseMapVersionId: true,
  baseMapRootVersion: true,
  baseSourceDigest: true,
  status: true,
  issuedAt: true,
  expiresAt: true,
  claimedAt: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

const ANALYSIS_BINDING_REPOSITORY_SELECT = {
  projectId: true,
  repositoryId: true,
  currentCommitSha: true,
  status: true,
} as const;

const ANALYSIS_BINDING_RUNNER_SELECT = {
  runnerId: true,
  ownerUserId: true,
  status: true,
} as const;

const ANALYSIS_BINDING_RUNNER_BINDING_SELECT = {
  projectId: true,
  runnerId: true,
  status: true,
} as const;

const ANALYSIS_BINDING_REPOSITORY_RUNNER_BINDING_SELECT = {
  projectId: true,
  repositoryId: true,
  runnerId: true,
  status: true,
} as const;

const ANALYSIS_BINDING_MEMBERSHIP_SELECT = {
  projectId: true,
  userId: true,
  status: true,
  leftAt: true,
} as const;

const ANALYSIS_BINDING_MAP_ROOT_SELECT = {
  projectId: true,
  versionNumber: true,
  status: true,
} as const;

const ANALYSIS_BINDING_MAP_VERSION_SELECT = {
  projectId: true,
  mapVersionId: true,
  repositoryId: true,
  versionNumber: true,
  mapKind: true,
  baseCommitSha: true,
  sourceDigest: true,
  status: true,
} as const;

const ANALYSIS_BINDING_TASK_SELECT = {
  projectId: true,
  taskId: true,
  taskKind: true,
} as const;

const ANALYSIS_BINDING_TASK_REPOSITORY_SELECT = {
  projectId: true,
  taskId: true,
  repositoryId: true,
} as const;

type PreparedAnalysisBindingIssue = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"];
}>;

type PreparedAnalysisBindingInvalidation = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  analysisBindingId: string;
}>;

type AnalysisBindingSnapshot = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
}>;

const ANALYSIS_BINDING_ISSUE_FIELDS = new Set([
  "projectContext",
  "projectId",
  "repositoryId",
  "taskId",
  "runnerId",
  "analystUserId",
  "analysisMode",
  "capabilities",
]);
const ANALYSIS_BINDING_INVALIDATION_FIELDS = new Set([
  "projectContext",
  "analysisBindingId",
]);

function failAnalysisBinding(
  code:
    | typeof ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID_CODE
    | typeof ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED_CODE
    | typeof ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE
    | typeof ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION_CODE
    | typeof ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE_CODE,
  field?: string,
): never {
  throw new BaselineDraftRepositoryError(code, field);
}

function failAnalysisBindingInput(field?: string): never {
  return failAnalysisBinding(ANALYSIS_BINDING_REPOSITORY_INPUT_INVALID_CODE, field);
}

function failAnalysisBindingScope(): never {
  return failAnalysisBinding(ANALYSIS_BINDING_REPOSITORY_PROJECT_SCOPE_DENIED_CODE);
}

function failAnalysisBindingState(): never {
  return failAnalysisBinding(ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE);
}

function failAnalysisBindingInvariant(): never {
  return failAnalysisBinding(ANALYSIS_BINDING_REPOSITORY_INVARIANT_VIOLATION_CODE);
}

function failAnalysisBindingUnavailable(): never {
  return failAnalysisBinding(ANALYSIS_BINDING_REPOSITORY_UNAVAILABLE_CODE);
}

function readAnalysisBindingInput(
  value: unknown,
  fields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isRecord(value)) return failAnalysisBindingInput();
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return failAnalysisBindingInput();
  }
  for (const key of keys) {
    if (
      typeof key !== "string" ||
      !fields.has(key) ||
      !ownData(value, key)
    ) {
      return failAnalysisBindingInput();
    }
  }
  return value;
}

function parseAnalysisBindingIdentifier(value: unknown, field: string): string {
  if (!isSafeStoredIdentifier(value)) return failAnalysisBindingInput(field);
  return value;
}

function parseAnalysisBindingDate(value: unknown, field: string): Date {
  void field;
  if (!(value instanceof Date)) return failAnalysisBindingInvariant();
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failAnalysisBindingInvariant();
  }
  if (!Number.isFinite(timestamp)) return failAnalysisBindingInvariant();
  return new Date(timestamp);
}

function analysisBindingCapabilitiesInput(
  value: unknown,
): readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"] {
  if (
    !Array.isArray(value) ||
    value.length !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES.length ||
    value.some(
      (capability, index) =>
        capability !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES[index],
    )
  ) {
    return failAnalysisBindingInput("capabilities");
  }
  return INITIAL_ANALYSIS_RUNNER_CAPABILITIES;
}

function prepareAnalysisBindingIssue(
  value: InitialAnalysisBindingIssueInput,
): PreparedAnalysisBindingIssue {
  const input = readAnalysisBindingInput(value, ANALYSIS_BINDING_ISSUE_FIELDS);
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(readField(input, "projectContext"));
  } catch {
    return failAnalysisBindingScope();
  }

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(readField(input, "projectId"));
    if (projectId !== projectContext.projectId) return failAnalysisBindingScope();
  } catch {
    return failAnalysisBindingInput("projectId");
  }

  let runnerId: RunnerId;
  try {
    runnerId = parseRunnerId(readField(input, "runnerId"));
  } catch {
    return failAnalysisBindingInput("runnerId");
  }
  const repositoryId = parseAnalysisBindingIdentifier(
    readField(input, "repositoryId"),
    "repositoryId",
  );
  let taskId: TaskId;
  try {
    taskId = parseTaskId(readField(input, "taskId"));
  } catch {
    return failAnalysisBindingInput("taskId");
  }
  const analystUserId = parseAnalysisBindingIdentifier(
    readField(input, "analystUserId"),
    "analystUserId",
  );
  if (readField(input, "analysisMode") !== INITIAL_ANALYSIS_MODE) {
    return failAnalysisBindingInput("analysisMode");
  }

  return Object.freeze({
    projectContext,
    projectId,
    repositoryId,
    taskId,
    runnerId,
    analystUserId,
    analysisMode: INITIAL_ANALYSIS_MODE,
    capabilities: analysisBindingCapabilitiesInput(
      readField(input, "capabilities"),
    ),
  });
}

function prepareAnalysisBindingInvalidation(
  value: InitialAnalysisBindingInvalidationInput | AnalysisBindingReadInput,
): PreparedAnalysisBindingInvalidation {
  const input = readAnalysisBindingInput(
    value,
    ANALYSIS_BINDING_INVALIDATION_FIELDS,
  );
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(readField(input, "projectContext"));
  } catch {
    return failAnalysisBindingScope();
  }
  return Object.freeze({
    projectContext,
    projectId: projectContext.projectId,
    analysisBindingId: parseAnalysisBindingIdentifier(
      readField(input, "analysisBindingId"),
      "analysisBindingId",
    ),
  });
}

function analysisBindingStatus(value: unknown): AnalysisBindingStatus {
  if (
    value === INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS ||
    value === INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS ||
    value === INITIAL_ANALYSIS_BINDING_EXPIRED_STATUS ||
    value === INITIAL_ANALYSIS_BINDING_REVOKED_STATUS
  ) {
    return value;
  }
  return failInvariant();
}

function analysisBindingCapabilities(
  value: unknown,
): readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"] {
  if (
    !Array.isArray(value) ||
    value.length !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES.length ||
    value.some(
      (capability, index) =>
        capability !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES[index],
    )
  ) {
    return failInvariant();
  }
  return INITIAL_ANALYSIS_RUNNER_CAPABILITIES;
}

function toAnalysisBindingRecord(
  row: unknown,
  expectedProjectId: string,
): AnalysisBindingRecord {
  if (!isRecord(row)) return failInvariant();
  if (
    row.projectId !== expectedProjectId ||
    typeof row.analysisBindingId !== "string" ||
    typeof row.repositoryId !== "string" ||
    typeof row.taskId !== "string" ||
    typeof row.runnerId !== "string" ||
    typeof row.analystUserId !== "string" ||
    row.analysisMode !== INITIAL_ANALYSIS_MODE ||
    typeof row.baseCommitSha !== "string" ||
    typeof row.baseMapRootVersion !== "number" ||
    !Number.isSafeInteger(row.baseMapRootVersion) ||
    row.baseMapRootVersion < 0 ||
    row.baseMapVersionId !== null && !isSafeStoredIdentifier(row.baseMapVersionId) ||
    row.baseSourceDigest !== null && !isSafeStoredIdentifier(row.baseSourceDigest)
  ) {
    return failInvariant();
  }
  const baseMapVersionId =
    row.baseMapVersionId === null ? null : row.baseMapVersionId;
  const baseSourceDigest =
    row.baseSourceDigest === null ? null : row.baseSourceDigest;
  if ((baseMapVersionId === null) !== (baseSourceDigest === null)) {
    return failInvariant();
  }
  if (
    !isSafeStoredIdentifier(row.analysisBindingId) ||
    !isSafeStoredIdentifier(row.repositoryId) ||
    !isSafeStoredIdentifier(row.taskId) ||
    !isSafeStoredIdentifier(row.runnerId) ||
    !isSafeStoredIdentifier(row.analystUserId) ||
    !isSafeStoredIdentifier(row.baseCommitSha)
  ) {
    return failInvariant();
  }
  const issuedAt = parseAnalysisBindingDate(row.issuedAt, "issuedAt");
  const expiresAt = parseAnalysisBindingDate(row.expiresAt, "expiresAt");
  const claimedAt =
    row.claimedAt === null
      ? null
      : parseAnalysisBindingDate(row.claimedAt, "claimedAt");
  const createdAt = parseAnalysisBindingDate(row.createdAt, "createdAt");
  const updatedAt = parseAnalysisBindingDate(row.updatedAt, "updatedAt");
  const bindingStatus = analysisBindingStatus(row.status);
  if (
    expiresAt.getTime() <= issuedAt.getTime() ||
    (bindingStatus === INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS &&
      claimedAt !== null) ||
    (bindingStatus === INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS &&
      claimedAt === null)
  ) {
    return failInvariant();
  }
  if (
    typeof row.version !== "number" ||
    !Number.isSafeInteger(row.version) ||
    row.version < 0
  ) {
    return failInvariant();
  }
  return Object.freeze({
    analysisBindingId: row.analysisBindingId,
    projectId: expectedProjectId as InitialAnalysisBindingRecord["projectId"],
    repositoryId: row.repositoryId,
    taskId: parseTaskId(row.taskId),
    runnerId: row.runnerId as InitialAnalysisBindingRecord["runnerId"],
    analystUserId: row.analystUserId,
    analysisMode: INITIAL_ANALYSIS_MODE,
    capabilities: analysisBindingCapabilities(row.capabilities),
    baseCommitSha: row.baseCommitSha,
    baseMapVersionId,
    baseMapRootVersion: row.baseMapRootVersion,
    baseSourceDigest,
    status: bindingStatus,
    issuedAt,
    expiresAt,
    version: row.version,
    createdAt,
    updatedAt,
  });
}

function isSafeStoredIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/[\s\u0000-\u001f\u007f\\/]/u.test(value)
  );
}

function assertAnalysisBindingSnapshot(
  binding: AnalysisBindingRecord,
  repository: unknown,
  task: unknown,
  taskRepository: unknown,
  runner: unknown,
  runnerBinding: unknown,
  repositoryRunnerBinding: unknown,
  membership: unknown,
  mapRoot: unknown,
  mapVersion: unknown,
): void {
  if (
    !isRecord(repository) ||
    repository.projectId !== binding.projectId ||
    repository.repositoryId !== binding.repositoryId ||
    repository.status !== "ACTIVE" ||
    typeof repository.currentCommitSha !== "string" ||
    !isSafeStoredIdentifier(repository.currentCommitSha) ||
    !isRecord(task) ||
    task.projectId !== binding.projectId ||
    task.taskId !== binding.taskId ||
    task.taskKind !== "EXPLORE" ||
    !isRecord(taskRepository) ||
    taskRepository.projectId !== binding.projectId ||
    taskRepository.taskId !== binding.taskId ||
    taskRepository.repositoryId !== binding.repositoryId ||
    !isRecord(runner) ||
    runner.runnerId !== binding.runnerId ||
    runner.ownerUserId !== binding.analystUserId ||
    runner.status === "REVOKED" ||
    !isRecord(runnerBinding) ||
    runnerBinding.projectId !== binding.projectId ||
    runnerBinding.runnerId !== binding.runnerId ||
    runnerBinding.status !== "ACTIVE" ||
    !isRecord(repositoryRunnerBinding) ||
    repositoryRunnerBinding.projectId !== binding.projectId ||
    repositoryRunnerBinding.repositoryId !== binding.repositoryId ||
    repositoryRunnerBinding.runnerId !== binding.runnerId ||
    repositoryRunnerBinding.status !== "ALLOWED" ||
    !isRecord(membership) ||
    membership.projectId !== binding.projectId ||
    membership.userId !== binding.analystUserId ||
    membership.status !== "ACTIVE" ||
    membership.leftAt !== null ||
    !isRecord(mapRoot) ||
    mapRoot.projectId !== binding.projectId ||
    mapRoot.status !== "CURRENT" ||
    typeof mapRoot.versionNumber !== "number" ||
    !Number.isSafeInteger(mapRoot.versionNumber) ||
    mapRoot.versionNumber < 0
  ) {
    return failInvariant();
  }

  if (binding.baseMapVersionId === null) {
    if (binding.baseSourceDigest !== null) return failInvariant();
    if (mapVersion !== null) return failVersion();
    return;
  }

  if (!isRecord(mapVersion)) return failInvariant();
  if (
    mapVersion.projectId !== binding.projectId ||
    mapVersion.mapVersionId !== binding.baseMapVersionId ||
    mapVersion.repositoryId !== binding.repositoryId ||
    mapVersion.mapKind !== BASELINE_MAP_KIND ||
    (mapVersion.status !== "CURRENT" && mapVersion.status !== "SUPERSEDED") ||
    mapVersion.baseCommitSha !== binding.baseCommitSha ||
    mapVersion.sourceDigest !== binding.baseSourceDigest ||
    mapVersion.versionNumber !== binding.baseMapRootVersion ||
    typeof mapVersion.sourceDigest !== "string" ||
    !isSafeStoredIdentifier(mapVersion.sourceDigest)
  ) {
    return failInvariant();
  }
}

async function readAnalysisBindingForDraft(
  transaction: Prisma.TransactionClient,
  prepared: PreparedCreate | PreparedMutation,
  allowedStatuses: readonly AnalysisBindingStatus[],
  actorMustMatch: boolean,
  nowValue: Date,
): Promise<AnalysisBindingRecord> {
  const row = await transaction.analysisBinding.findUnique({
    where: {
      projectId_analysisBindingId: {
        projectId: prepared.projectId,
        analysisBindingId: prepared.analysisBindingId,
      },
    },
    select: ANALYSIS_BINDING_SELECT,
  });
  if (row === null) return failState();
  const binding = toAnalysisBindingRecord(row, prepared.projectId);
  if (
    !allowedStatuses.includes(binding.status) ||
    (binding.status === INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS &&
      binding.expiresAt.getTime() <= nowValue.getTime())
  ) {
    return failState();
  }
  if (actorMustMatch && binding.analystUserId !== prepared.actorUserId) {
    return failAnalyst();
  }

  const [repository, task, taskRepository, runner, runnerBinding, repositoryRunnerBinding, membership, mapRoot, mapVersion] = await Promise.all([
    transaction.repository.findUnique({
      where: {
        projectId_repositoryId: {
          projectId: binding.projectId,
          repositoryId: binding.repositoryId,
        },
      },
      select: ANALYSIS_BINDING_REPOSITORY_SELECT,
    }),
    transaction.task.findUnique({
      where: {
        projectId_taskId: {
          projectId: binding.projectId,
          taskId: binding.taskId,
        },
      },
      select: ANALYSIS_BINDING_TASK_SELECT,
    }),
    transaction.taskRepository.findUnique({
      where: {
        projectId_taskId_repositoryId: {
          projectId: binding.projectId,
          taskId: binding.taskId,
          repositoryId: binding.repositoryId,
        },
      },
      select: ANALYSIS_BINDING_TASK_REPOSITORY_SELECT,
    }),
    transaction.runner.findUnique({
      where: { runnerId: binding.runnerId },
      select: ANALYSIS_BINDING_RUNNER_SELECT,
    }),
    transaction.runnerBinding.findUnique({
      where: {
        projectId_runnerId: {
          projectId: binding.projectId,
          runnerId: binding.runnerId,
        },
      },
      select: ANALYSIS_BINDING_RUNNER_BINDING_SELECT,
    }),
    transaction.repositoryRunnerBinding.findUnique({
      where: {
        projectId_repositoryId_runnerId: {
          projectId: binding.projectId,
          repositoryId: binding.repositoryId,
          runnerId: binding.runnerId,
        },
      },
      select: ANALYSIS_BINDING_REPOSITORY_RUNNER_BINDING_SELECT,
    }),
    transaction.membership.findUnique({
      where: {
        projectId_userId: {
          projectId: binding.projectId,
          userId: binding.analystUserId,
        },
      },
      select: ANALYSIS_BINDING_MEMBERSHIP_SELECT,
    }),
    transaction.mapRoot.findUnique({
      where: { projectId: binding.projectId },
      select: ANALYSIS_BINDING_MAP_ROOT_SELECT,
    }),
    binding.baseMapVersionId === null
      ? transaction.mapVersion.findFirst({
          where: {
            projectId: binding.projectId,
            repositoryId: binding.repositoryId,
            mapKind: BASELINE_MAP_KIND,
            status: "CURRENT",
          },
          orderBy: [{ versionNumber: "desc" }, { mapVersionId: "asc" }],
          select: ANALYSIS_BINDING_MAP_VERSION_SELECT,
        })
      : transaction.mapVersion.findUnique({
          where: {
            projectId_mapVersionId: {
              projectId: binding.projectId,
              mapVersionId: binding.baseMapVersionId,
            },
          },
          select: ANALYSIS_BINDING_MAP_VERSION_SELECT,
        }),
  ]);
  assertAnalysisBindingSnapshot(
    binding,
    repository,
    task,
    taskRepository,
    runner,
    runnerBinding,
    repositoryRunnerBinding,
    membership,
    mapRoot,
    mapVersion,
  );
  return binding;
}

async function readAnalysisBindingSnapshot(
  transaction: Prisma.TransactionClient,
  prepared: PreparedAnalysisBindingIssue,
): Promise<AnalysisBindingSnapshot> {
  const [repository, task, taskRepository, runner, runnerBinding, repositoryRunnerBinding, membership, mapRoot, mapVersion] = await Promise.all([
    transaction.repository.findUnique({
      where: {
        projectId_repositoryId: {
          projectId: prepared.projectId,
          repositoryId: prepared.repositoryId,
        },
      },
      select: ANALYSIS_BINDING_REPOSITORY_SELECT,
    }),
    transaction.task.findUnique({
      where: {
        projectId_taskId: {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
        },
      },
      select: ANALYSIS_BINDING_TASK_SELECT,
    }),
    transaction.taskRepository.findUnique({
      where: {
        projectId_taskId_repositoryId: {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          repositoryId: prepared.repositoryId,
        },
      },
      select: ANALYSIS_BINDING_TASK_REPOSITORY_SELECT,
    }),
    transaction.runner.findUnique({
      where: { runnerId: prepared.runnerId },
      select: ANALYSIS_BINDING_RUNNER_SELECT,
    }),
    transaction.runnerBinding.findUnique({
      where: {
        projectId_runnerId: {
          projectId: prepared.projectId,
          runnerId: prepared.runnerId,
        },
      },
      select: ANALYSIS_BINDING_RUNNER_BINDING_SELECT,
    }),
    transaction.repositoryRunnerBinding.findUnique({
      where: {
        projectId_repositoryId_runnerId: {
          projectId: prepared.projectId,
          repositoryId: prepared.repositoryId,
          runnerId: prepared.runnerId,
        },
      },
      select: ANALYSIS_BINDING_REPOSITORY_RUNNER_BINDING_SELECT,
    }),
    transaction.membership.findUnique({
      where: {
        projectId_userId: {
          projectId: prepared.projectId,
          userId: prepared.analystUserId,
        },
      },
      select: ANALYSIS_BINDING_MEMBERSHIP_SELECT,
    }),
    transaction.mapRoot.findUnique({
      where: { projectId: prepared.projectId },
      select: ANALYSIS_BINDING_MAP_ROOT_SELECT,
    }),
    transaction.mapVersion.findFirst({
      where: {
        projectId: prepared.projectId,
        repositoryId: prepared.repositoryId,
        mapKind: BASELINE_MAP_KIND,
        status: "CURRENT",
      },
      orderBy: [{ versionNumber: "desc" }, { mapVersionId: "asc" }],
      select: ANALYSIS_BINDING_MAP_VERSION_SELECT,
    }),
  ]);

  if (
    !isRecord(repository) ||
    repository.projectId !== prepared.projectId ||
    repository.repositoryId !== prepared.repositoryId ||
    repository.status !== "ACTIVE" ||
    !isSafeStoredIdentifier(repository.currentCommitSha) ||
    !isRecord(task) ||
    task.projectId !== prepared.projectId ||
    task.taskId !== prepared.taskId ||
    task.taskKind !== "EXPLORE" ||
    !isRecord(taskRepository) ||
    taskRepository.projectId !== prepared.projectId ||
    taskRepository.taskId !== prepared.taskId ||
    taskRepository.repositoryId !== prepared.repositoryId ||
    !isRecord(runner) ||
    runner.runnerId !== prepared.runnerId ||
    runner.ownerUserId !== prepared.analystUserId ||
    typeof runner.status !== "string" ||
    runner.status === "REVOKED" ||
    !isRecord(runnerBinding) ||
    runnerBinding.projectId !== prepared.projectId ||
    runnerBinding.runnerId !== prepared.runnerId ||
    runnerBinding.status !== "ACTIVE" ||
    !isRecord(repositoryRunnerBinding) ||
    repositoryRunnerBinding.projectId !== prepared.projectId ||
    repositoryRunnerBinding.repositoryId !== prepared.repositoryId ||
    repositoryRunnerBinding.runnerId !== prepared.runnerId ||
    repositoryRunnerBinding.status !== "ALLOWED" ||
    !isRecord(membership) ||
    membership.projectId !== prepared.projectId ||
    membership.userId !== prepared.analystUserId ||
    membership.status !== "ACTIVE" ||
    membership.leftAt !== null ||
    !isRecord(mapRoot) ||
    mapRoot.projectId !== prepared.projectId ||
    mapRoot.status !== "CURRENT" ||
    typeof mapRoot.versionNumber !== "number" ||
    !Number.isSafeInteger(mapRoot.versionNumber) ||
    mapRoot.versionNumber < 0
  ) {
    return failAnalysisBindingState();
  }

  const baseCommitSha = repository.currentCommitSha;
  const baseMapRootVersion = mapRoot.versionNumber;
  if (mapVersion === null) {
    return Object.freeze({
      projectId: prepared.projectId,
      repositoryId: prepared.repositoryId,
      taskId: prepared.taskId,
      runnerId: prepared.runnerId,
      analystUserId: prepared.analystUserId,
      baseCommitSha,
      baseMapVersionId: null,
      baseMapRootVersion,
      baseSourceDigest: null,
    });
  }

  if (
    !isRecord(mapVersion) ||
    mapVersion.projectId !== prepared.projectId ||
    mapVersion.repositoryId !== prepared.repositoryId ||
    mapVersion.mapKind !== BASELINE_MAP_KIND ||
    mapVersion.status !== "CURRENT" ||
    !isSafeStoredIdentifier(mapVersion.mapVersionId) ||
    !isSafeStoredIdentifier(mapVersion.baseCommitSha) ||
    !isSafeStoredIdentifier(mapVersion.sourceDigest) ||
    typeof mapVersion.versionNumber !== "number" ||
    !Number.isSafeInteger(mapVersion.versionNumber) ||
    mapVersion.versionNumber < 0 ||
    mapVersion.baseCommitSha !== baseCommitSha ||
    mapVersion.versionNumber !== baseMapRootVersion
  ) {
    return failAnalysisBindingState();
  }

  return Object.freeze({
    projectId: prepared.projectId,
    repositoryId: prepared.repositoryId,
    taskId: prepared.taskId,
    runnerId: prepared.runnerId,
    analystUserId: prepared.analystUserId,
    baseCommitSha,
    baseMapVersionId: mapVersion.mapVersionId,
    baseMapRootVersion,
    baseSourceDigest: mapVersion.sourceDigest,
  });
}

function assertAnalysisBindingIssueRecord(
  value: AnalysisBindingRecord,
  prepared: PreparedAnalysisBindingIssue,
  snapshot: AnalysisBindingSnapshot,
): AnalysisBindingRecord {
  if (
    value.projectId !== prepared.projectId ||
    value.repositoryId !== snapshot.repositoryId ||
    value.taskId !== snapshot.taskId ||
    value.runnerId !== snapshot.runnerId ||
    value.analystUserId !== snapshot.analystUserId ||
    value.analysisMode !== prepared.analysisMode ||
    value.capabilities !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES ||
    value.baseCommitSha !== snapshot.baseCommitSha ||
    value.baseMapVersionId !== snapshot.baseMapVersionId ||
    value.baseMapRootVersion !== snapshot.baseMapRootVersion ||
    value.baseSourceDigest !== snapshot.baseSourceDigest ||
    value.status !== INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS
  ) {
    return failAnalysisBindingInvariant();
  }
  return value;
}

function translateAnalysisBindingDatabaseError(error: unknown): never {
  if (error instanceof BaselineDraftRepositoryError) throw error;
  if (
    isRecord(error) &&
    readField(error, "code") === "P2002"
  ) {
    return failAnalysisBindingState();
  }
  if (
    isRecord(error) &&
    readField(error, "code") === "P2034"
  ) {
    return failVersion();
  }
  return failAnalysisBindingUnavailable();
}

export class AnalysisBindingRepository implements AnalysisBindingRepositoryPort {
  private readonly client!: PrismaClient;
  private readonly bindingIdFactory!: () => string;
  private readonly now!: () => Date;
  private readonly ttlMs!: number;

  constructor(options: AnalysisBindingRepositoryOptions) {
    if (
      !isRecord(options) ||
      typeof options.client !== "object" ||
      options.client === null ||
      (options.bindingIdFactory !== undefined &&
        typeof options.bindingIdFactory !== "function") ||
      (options.now !== undefined && typeof options.now !== "function") ||
      (options.ttlMs !== undefined &&
        (!Number.isSafeInteger(options.ttlMs) || options.ttlMs <= 0))
    ) {
      return failAnalysisBindingUnavailable();
    }
    this.client = options.client;
    this.bindingIdFactory = options.bindingIdFactory ?? randomUUID;
    this.now = options.now ?? (() => new Date());
    this.ttlMs = options.ttlMs ?? INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS;
  }

  async issue(
    input: InitialAnalysisBindingIssueInput,
  ): Promise<InitialAnalysisBindingRecord> {
    const prepared = prepareAnalysisBindingIssue(input);
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const issuedAt = parseAnalysisBindingDate(this.now(), "issuedAt");
          const expiresAt = new Date(issuedAt.getTime() + this.ttlMs);
          if (
            !Number.isFinite(expiresAt.getTime()) ||
            expiresAt.getTime() <= issuedAt.getTime()
          ) {
            return failAnalysisBindingInvariant();
          }
          const snapshot = await readAnalysisBindingSnapshot(
            transaction,
            prepared,
          );
          const analysisBindingId = parseAnalysisBindingIdentifier(
            this.bindingIdFactory(),
            "analysisBindingId",
          );
          const row = await transaction.analysisBinding.create({
            data: {
              analysisBindingId,
              projectId: prepared.projectId,
              repositoryId: snapshot.repositoryId,
              taskId: snapshot.taskId,
              runnerId: snapshot.runnerId,
              analystUserId: snapshot.analystUserId,
              analysisMode: prepared.analysisMode,
              capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES as unknown as Prisma.InputJsonValue,
              baseCommitSha: snapshot.baseCommitSha,
              baseMapVersionId: snapshot.baseMapVersionId,
              baseMapRootVersion: snapshot.baseMapRootVersion,
              baseSourceDigest: snapshot.baseSourceDigest,
              status: INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS,
              issuedAt,
              expiresAt,
              claimedAt: null,
              version: 0,
              createdAt: issuedAt,
              updatedAt: issuedAt,
            },
            select: ANALYSIS_BINDING_SELECT,
          });
          const binding = toAnalysisBindingRecord(
            row,
            prepared.projectId,
          );
          return assertAnalysisBindingIssueRecord(binding, prepared, snapshot);
        },
        { isolationLevel: "Serializable" },
      );
    } catch (error: unknown) {
      return translateAnalysisBindingDatabaseError(error);
    }
  }

  async invalidate(
    input: InitialAnalysisBindingInvalidationInput,
  ): Promise<void> {
    const prepared = prepareAnalysisBindingInvalidation(input);
    try {
      const updatedAt = parseAnalysisBindingDate(this.now(), "updatedAt");
      await this.client.$transaction(
        async (transaction) => {
          await transaction.analysisBinding.updateMany({
            where: {
              projectId: prepared.projectId,
              analysisBindingId: prepared.analysisBindingId,
              status: INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS,
            },
            data: {
              status: INITIAL_ANALYSIS_BINDING_REVOKED_STATUS,
              version: { increment: 1 },
              updatedAt,
            },
          });
        },
        { isolationLevel: "Serializable" },
      );
    } catch (error: unknown) {
      return translateAnalysisBindingDatabaseError(error);
    }
  }

  async read(
    input: AnalysisBindingReadInput,
  ): Promise<AnalysisBindingRecord | null> {
    const prepared = prepareAnalysisBindingInvalidation(input);
    try {
      const row = await this.client.analysisBinding.findUnique({
        where: {
          projectId_analysisBindingId: {
            projectId: prepared.projectId,
            analysisBindingId: prepared.analysisBindingId,
          },
        },
        select: ANALYSIS_BINDING_SELECT,
      });
      return row === null
        ? null
        : toAnalysisBindingRecord(row, prepared.projectId);
    } catch (error: unknown) {
      return translateAnalysisBindingDatabaseError(error);
    }
  }
}

export {
  AnalysisBindingRepository as InitialAnalysisBindingRepository,
};

export function createAnalysisBindingRepository(
  options: AnalysisBindingRepositoryOptions,
): AnalysisBindingRepository {
  return new AnalysisBindingRepository(options);
}

export const createInitialAnalysisBindingRepository =
  createAnalysisBindingRepository;

function readBindingText(value: unknown, field: string): string {
  return parseIdentifier(value, field);
}

async function readCurrentBinding(
  transaction: Prisma.TransactionClient,
  projectId: string,
  repositoryId: string,
  identity: Readonly<{ taskId: string; runnerId: string }>,
): Promise<CurrentBinding> {
  if (!isSafeStoredIdentifier(repositoryId)) return failInvariant();
  const repository = await transaction.repository.findUnique({
    where: {
      projectId_repositoryId: {
        projectId,
        repositoryId,
      },
    },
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
    readBindingText(repositoryRow.repositoryId, "repositoryId") !== repositoryId ||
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
      taskId: identity.taskId,
      runnerId: identity.runnerId,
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
    taskId: identity.taskId,
    runnerId: identity.runnerId,
    baseCommitSha,
    baseMapVersionId: mapVersionId,
    baseMapRootVersion,
    baseSourceDigest: sourceDigest,
    mapVersion: currentMapVersion,
  });
}

function parseCurrentMapVersionSnapshot(
  value: unknown,
  projectId: string,
  expectedRootVersion: number,
): CurrentMapVersionSnapshot {
  if (!isRecord(value)) return failInvariant();
  const rowProjectId = parseStoredIdentifier(value.projectId);
  const mapVersionId = parseStoredIdentifier(value.mapVersionId);
  const repositoryId = parseStoredIdentifier(value.repositoryId);
  const mapKind = parseStoredIdentifier(value.mapKind);
  const baseCommitSha = parseStoredIdentifier(value.baseCommitSha);
  const sourceDigest = parseStoredIdentifier(value.sourceDigest);
  const createdByRunnerId = parseStoredIdentifier(value.createdByRunnerId, true);
  if (
    rowProjectId !== projectId ||
    mapVersionId === null ||
    repositoryId === null ||
    mapKind !== BASELINE_MAP_KIND ||
    baseCommitSha === null ||
    sourceDigest === null ||
    value.status !== "CURRENT" ||
    parseStoredInteger(value.versionNumber) !== expectedRootVersion
  ) {
    return failInvariant();
  }
  return Object.freeze({
    projectId,
    mapVersionId,
    repositoryId,
    versionNumber: expectedRootVersion,
    mapKind: BASELINE_MAP_KIND,
    baseCommitSha,
    sourceDigest,
    status: "CURRENT",
    createdByRunnerId,
    restoreGeneration: parseStoredBigInt(value.restoreGeneration),
  });
}

function parseCurrentMapVersionNodeSnapshot(
  value: unknown,
  projectId: string,
  mapVersionId: string,
): CurrentMapVersionNodeSnapshot {
  if (!isRecord(value)) return failInvariant();
  const rowProjectId = parseStoredIdentifier(value.projectId);
  const mapVersionNodeId = parseStoredIdentifier(value.mapVersionNodeId);
  const rowMapVersionId = parseStoredIdentifier(value.mapVersionId);
  const mapNodeId = parseStoredIdentifier(value.mapNodeId);
  const displayName = parseStoredText(value.displayName, true);
  const responsibility = parseStoredText(value.responsibility, true);
  const parentNodeId = parseStoredIdentifier(value.parentNodeId, true);
  const status = parseStoredIdentifier(value.status);
  const mergeTargetNodeId = parseStoredIdentifier(value.mergeTargetNodeId, true);
  if (
    rowProjectId !== projectId ||
    mapVersionNodeId === null ||
    rowMapVersionId !== mapVersionId ||
    mapNodeId === null ||
    status === null
  ) {
    return failInvariant();
  }
  return Object.freeze({
    projectId,
    mapVersionNodeId,
    mapVersionId,
    mapNodeId,
    displayName,
    responsibility,
    parentNodeId,
    status,
    mergeTargetNodeId,
  });
}

function parseCurrentMapEdgeSnapshot(
  value: unknown,
  projectId: string,
  mapVersionId: string,
): CurrentMapEdgeSnapshot {
  if (!isRecord(value)) return failInvariant();
  const rowProjectId = parseStoredIdentifier(value.projectId);
  const mapEdgeId = parseStoredIdentifier(value.mapEdgeId);
  const rowMapVersionId = parseStoredIdentifier(value.mapVersionId);
  const sourceNodeId = parseStoredIdentifier(value.sourceNodeId);
  const targetNodeId = parseStoredIdentifier(value.targetNodeId);
  const relationKind = parseStoredIdentifier(value.relationKind);
  const status = parseStoredIdentifier(value.status);
  const evidenceId = parseStoredIdentifier(value.evidenceId, true);
  if (
    rowProjectId !== projectId ||
    mapEdgeId === null ||
    rowMapVersionId !== mapVersionId ||
    sourceNodeId === null ||
    targetNodeId === null ||
    sourceNodeId === targetNodeId ||
    relationKind === null ||
    status === null
  ) {
    return failInvariant();
  }
  return Object.freeze({
    projectId,
    mapEdgeId,
    mapVersionId,
    sourceNodeId,
    targetNodeId,
    relationKind,
    status,
    evidenceId,
  });
}

function orderedSnapshotNodes(
  nodes: readonly CurrentMapVersionNodeSnapshot[],
): readonly CurrentMapVersionNodeSnapshot[] {
  const byMapNodeId = new Map(nodes.map((node) => [node.mapNodeId, node]));
  const visited = new Set<string>();
  const active = new Set<string>();
  const ordered: CurrentMapVersionNodeSnapshot[] = [];

  const visit = (node: CurrentMapVersionNodeSnapshot): void => {
    if (visited.has(node.mapNodeId)) return;
    if (active.has(node.mapNodeId)) return failInvariant();
    active.add(node.mapNodeId);
    for (const dependency of [node.parentNodeId, node.mergeTargetNodeId]) {
      if (dependency === null) continue;
      const dependencyNode = byMapNodeId.get(dependency);
      if (dependencyNode === undefined) return failInvariant();
      visit(dependencyNode);
    }
    active.delete(node.mapNodeId);
    visited.add(node.mapNodeId);
    ordered.push(node);
  };

  for (const node of nodes) visit(node);
  return ordered;
}

async function readCurrentRepositoryMapSnapshots(
  transaction: Prisma.TransactionClient,
  projectId: string,
  rootVersion: number,
): Promise<readonly CurrentRepositoryMapSnapshot[]> {
  const rows = await transaction.mapVersion.findMany({
    where: {
      projectId,
      mapKind: BASELINE_MAP_KIND,
      status: "CURRENT",
    },
    select: MAP_VERSION_CARRY_FORWARD_SELECT,
  });
  const repositoryIds = new Set<string>();
  const snapshots: CurrentRepositoryMapSnapshot[] = [];

  for (const row of rows) {
    const version = parseCurrentMapVersionSnapshot(row, projectId, rootVersion);
    if (repositoryIds.has(version.repositoryId)) return failInvariant();
    repositoryIds.add(version.repositoryId);

    const repository = await transaction.repository.findUnique({
      where: {
        projectId_repositoryId: {
          projectId,
          repositoryId: version.repositoryId,
        },
      },
      select: REPOSITORY_BINDING_SELECT,
    });
    if (!isRecord(repository)) return failInvariant();
    if (
      repository.projectId !== projectId ||
      repository.repositoryId !== version.repositoryId ||
      repository.status !== "ACTIVE" ||
      typeof repository.currentCommitSha !== "string" ||
      repository.currentCommitSha !== version.baseCommitSha
    ) {
      return failVersion();
    }

    const [nodeRows, edgeRows] = await Promise.all([
      transaction.mapVersionNode.findMany({
        where: { projectId, mapVersionId: version.mapVersionId },
        select: MAP_VERSION_NODE_CARRY_FORWARD_SELECT,
      }),
      transaction.mapEdge.findMany({
        where: { projectId, mapVersionId: version.mapVersionId },
        select: MAP_EDGE_CARRY_FORWARD_SELECT,
      }),
    ]);
    const nodes = nodeRows.map((nodeRow) =>
      parseCurrentMapVersionNodeSnapshot(
        nodeRow,
        projectId,
        version.mapVersionId,
      ),
    );
    const nodeIds = new Set<string>();
    for (const node of nodes) {
      if (nodeIds.has(node.mapNodeId)) return failInvariant();
      nodeIds.add(node.mapNodeId);
      const canonicalNode = await transaction.mapNode.findUnique({
        where: {
          projectId_mapNodeId: {
            projectId,
            mapNodeId: node.mapNodeId,
          },
        },
        select: MAP_NODE_SELECT,
      });
      if (
        !isRecord(canonicalNode) ||
        canonicalNode.projectId !== projectId ||
        canonicalNode.mapNodeId !== node.mapNodeId ||
        canonicalNode.repositoryId !== version.repositoryId ||
        canonicalNode.mapKind !== BASELINE_MAP_KIND
      ) {
        return failInvariant();
      }
    }
    for (const node of nodes) {
      if (
        node.parentNodeId !== null &&
        (node.parentNodeId === node.mapNodeId || !nodeIds.has(node.parentNodeId))
      ) {
        return failInvariant();
      }
      if (
        node.mergeTargetNodeId !== null &&
        (node.mergeTargetNodeId === node.mapNodeId ||
          !nodeIds.has(node.mergeTargetNodeId))
      ) {
        return failInvariant();
      }
    }
    const edges = edgeRows.map((edgeRow) =>
      parseCurrentMapEdgeSnapshot(edgeRow, projectId, version.mapVersionId),
    );
    const edgeKeys = new Set<string>();
    for (const edge of edges) {
      if (!nodeIds.has(edge.sourceNodeId) || !nodeIds.has(edge.targetNodeId)) {
        return failInvariant();
      }
      const edgeKey = `${edge.sourceNodeId}\u0000${edge.targetNodeId}\u0000${edge.relationKind}`;
      if (edgeKeys.has(edgeKey)) return failInvariant();
      edgeKeys.add(edgeKey);
    }
    snapshots.push(
      Object.freeze({
        version,
        nodes: orderedSnapshotNodes(nodes),
        edges,
      }),
    );
  }

  if (rootVersion > 0 && snapshots.length === 0) return failInvariant();
  return Object.freeze(snapshots);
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

type BaselineDraftSnapshot = Readonly<{
  projectId: string;
  repositoryId: string;
  taskId?: string;
  baseCommitSha: string;
  baseMapVersionId: string | null;
}>;

function parseProjectionContent(value: unknown): BaselineMapDraft {
  try {
    return parseBaselineMapDraft(value);
  } catch {
    return failInvariant();
  }
}

function assertContentMatchesSnapshot(
  value: unknown,
  snapshot: BaselineDraftSnapshot,
): BaselineMapDraft {
  const content = parseProjectionContent(value);
  if (content.projectId !== snapshot.projectId) return failScope();
  if (snapshot.taskId !== undefined && content.taskId !== snapshot.taskId) {
    return failState();
  }
  if (
    content.repositoryId !== snapshot.repositoryId ||
    content.baseCommitSha !== snapshot.baseCommitSha ||
    content.targetCommitSha !== snapshot.baseCommitSha ||
    (content.baseMapVersionId ?? null) !== snapshot.baseMapVersionId
  ) {
    return failVersion();
  }
  return content;
}

function immutableDraftProjection(
  content: BaselineMapDraft,
): Readonly<Record<string, unknown>> {
  return {
    ...content,
    nodes: content.nodes.map((node) => {
      const immutableNode: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(node)) {
        if (key !== "displayName" && key !== "responsibility") {
          immutableNode[key] = value;
        }
      }
      return immutableNode;
    }),
  };
}

function immutableDraftEncoding(content: BaselineMapDraft): string {
  try {
    const encoded = JSON.stringify(immutableDraftProjection(content));
    return encoded === undefined ? failInvariant() : encoded;
  } catch {
    return failInvariant();
  }
}

function assertDraftStructureUnchanged(
  previousValue: unknown,
  nextContent: BaselineMapDraft,
): void {
  const previousContent = parseProjectionContent(previousValue);
  if (immutableDraftEncoding(previousContent) !== immutableDraftEncoding(nextContent)) {
    return failState();
  }
}

function parentIdentityForNode(node: BaselineMapDraftNode): string | undefined {
  if (node.parentIdentityKey !== undefined) return node.parentIdentityKey ?? undefined;
  const separator = node.path.lastIndexOf("/");
  return separator <= 0 ? undefined : `directory:${node.path.slice(0, separator)}`;
}

function orderedProjectionNodes(
  nodes: readonly BaselineMapDraftNode[],
): readonly BaselineMapDraftNode[] {
  const byIdentity = new Map(nodes.map((node) => [node.identityKey, node]));
  const visited = new Set<string>();
  const active = new Set<string>();
  const ordered: BaselineMapDraftNode[] = [];

  const visit = (node: BaselineMapDraftNode): void => {
    if (visited.has(node.identityKey)) return;
    if (active.has(node.identityKey)) return failInvariant();
    active.add(node.identityKey);
    const parentIdentity = parentIdentityForNode(node);
    if (parentIdentity !== undefined) {
      const parent = byIdentity.get(parentIdentity);
      if (parent === undefined || parent.nodeKind !== "DIRECTORY") return failInvariant();
      visit(parent);
    }
    active.delete(node.identityKey);
    visited.add(node.identityKey);
    ordered.push(node);
  };

  for (const node of nodes) visit(node);
  return ordered;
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
      const binding = await readAnalysisBindingForDraft(
        transaction,
        prepared,
        [INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS],
        true,
        createdAt,
      );
      assertContentMatchesSnapshot(prepared.content, binding);
      const claimed = await transaction.analysisBinding.updateMany({
        where: {
          projectId: prepared.projectId,
          analysisBindingId: prepared.analysisBindingId,
          status: INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS,
        },
        data: {
          status: INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS,
          claimedAt: cloneDate(createdAt),
          version: { increment: 1 },
          updatedAt: cloneDate(createdAt),
        },
      });
      if (claimed.count !== 1) return failState();
      const draft = await transaction.baselineDraft.create({ data: {
        baselineDraftId,
        projectId: prepared.projectId,
        analysisBindingId: binding.analysisBindingId,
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
      if (currentRecord.analysisBindingId !== prepared.analysisBindingId) {
        return failAnalyst();
      }
      const expectedStatus: BaselineDraftStatus = operation === "EDITED" ? "DRAFT" : operation === "SUBMITTED" ? "DRAFT" : "SUBMITTED";
      if (currentRecord.status !== expectedStatus) return failState();
      if (
        (operation === "EDITED" || operation === "SUBMITTED") &&
        currentRecord.createdByUserId !== prepared.actorUserId
      ) {
        return failAnalyst();
      }

      const analysisBinding = await readAnalysisBindingForDraft(
        transaction,
        prepared,
        [INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS],
        operation !== "CONFIRMED",
        this.now(),
      );

      const currentBinding =
        operation === "CONFIRMED"
          ? await readCurrentBinding(
              transaction,
              prepared.projectId,
              analysisBinding.repositoryId,
              analysisBinding,
            )
          : undefined;
      if (currentBinding !== undefined) {
        assertBindingMatches(currentRecord, currentBinding);
      }

      const nextStatus: BaselineDraftStatus = operation === "EDITED" ? "DRAFT" : operation === "SUBMITTED" ? "SUBMITTED" : "CONFIRMED";
      const nextContent = prepared.content ?? currentRecord.content;
      const nextProjection = assertContentMatchesSnapshot(nextContent, currentRecord);
      assertDraftStructureUnchanged(currentRecord.content, nextProjection);
      if (currentBinding !== undefined) {
        assertContentMatchesSnapshot(nextProjection, currentBinding);
      }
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
            content: nextProjection as Prisma.InputJsonValue,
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
          analysisBinding.repositoryId,
          analysisBinding,
        );
        assertBindingMatches(currentRecord, latestBinding);
        confirmedMapVersion = await this.applyBaselineInTransaction(
          transaction,
          latestBinding,
          nextProjection,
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
    content: unknown,
    restoreGeneration: unknown,
    createdAt: Date,
  ): Promise<Readonly<{ mapVersionId: string; versionNumber: number }>> {
    if (binding.baseMapRootVersion >= MAX_INT) return failInvariant();
    const projection = assertContentMatchesSnapshot(content, binding);
    const versionNumber = binding.baseMapRootVersion + 1;
    const mapVersionId = generatedIdentifier(this.idFactory);
    const sourceDigest = deriveSourceDigest(projection);
    const restoreGenerationValue = toBigIntGeneration(restoreGeneration);
    const currentSnapshots = await readCurrentRepositoryMapSnapshots(
      transaction,
      binding.projectId,
      binding.baseMapRootVersion,
    );
    const targetSnapshot = currentSnapshots.find(
      (snapshot) => snapshot.version.repositoryId === binding.repositoryId,
    );
    if (binding.mapVersion === null) {
      if (targetSnapshot !== undefined) return failInvariant();
    } else if (
      targetSnapshot === undefined ||
      targetSnapshot.version.mapVersionId !== binding.mapVersion.mapVersionId
    ) {
      return failVersion();
    }

    const canonicalNodes = new Map<string, Readonly<{
      node: BaselineMapDraftNode;
      mapNodeId: string;
      create: boolean;
    }>>();
    for (const node of projection.nodes) {
      const existing = await transaction.mapNode.findUnique({
        where: {
          projectId_repositoryId_mapKind_identityKey: {
            projectId: binding.projectId,
            repositoryId: binding.repositoryId,
            mapKind: BASELINE_MAP_KIND,
            identityKey: node.identityKey,
          },
        },
        select: MAP_NODE_SELECT,
      });
      if (existing === null) {
        const mapNodeId = generatedIdentifier(this.idFactory);
        canonicalNodes.set(node.identityKey, Object.freeze({ node, mapNodeId, create: true }));
        continue;
      }
      const row = existing as unknown as Record<string, unknown>;
      if (
        !isRecord(row) ||
        row.projectId !== binding.projectId ||
        row.repositoryId !== binding.repositoryId ||
        row.mapKind !== BASELINE_MAP_KIND ||
        row.identityKey !== node.identityKey ||
        row.nodeKind !== node.nodeKind ||
        !isSafeStoredIdentifier(row.mapNodeId)
      ) {
        return failInvariant();
      }
      canonicalNodes.set(
        node.identityKey,
        Object.freeze({ node, mapNodeId: row.mapNodeId, create: false }),
      );
    }

    for (const snapshot of currentSnapshots) {
      const superseded = await transaction.mapVersion.updateMany({
        where: {
          projectId: binding.projectId,
          mapVersionId: snapshot.version.mapVersionId,
          status: "CURRENT",
        },
        data: { status: "SUPERSEDED", updatedAt: cloneDate(createdAt) },
      });
      if (superseded.count !== 1) return failVersion();
    }

    for (const snapshot of currentSnapshots) {
      if (snapshot.version.repositoryId === binding.repositoryId) continue;
      await this.carryForwardMapSnapshot(
        transaction,
        snapshot,
        versionNumber,
        createdAt,
      );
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
        createdByRunnerId: binding.runnerId,
        restoreGeneration: restoreGenerationValue,
        version: 0,
        createdAt: cloneDate(createdAt),
        updatedAt: cloneDate(createdAt),
      },
    });

    if (projection.evidence.length === 0) return failInvariant();
    const evidenceIds: string[] = [];
    for (const draftEvidence of projection.evidence) {
      const safeSummary = initialAnalysisEvidenceSummary(binding, draftEvidence);
      const evidenceId = generatedIdentifier(this.idFactory);
      await transaction.evidence.create({
        data: {
          evidenceId,
          projectId: binding.projectId,
          taskId: binding.taskId,
          mapVersionId,
          evidenceKind: INITIAL_ANALYSIS_EVIDENCE_KIND,
          sourceKind: INITIAL_ANALYSIS_EVIDENCE_SOURCE_KIND,
          contentDigest: deriveSourceDigest(safeSummary),
          safeSummary,
          status: "CONFIRMED",
          restoreGeneration: restoreGenerationValue,
          createdByUserId: null,
          createdAt: cloneDate(createdAt),
        },
      });
      evidenceIds.push(evidenceId);
    }
    const evidenceId = evidenceIds[0] ?? failInvariant();

    for (const entry of canonicalNodes.values()) {
      if (!entry.create) continue;
      const created = await transaction.mapNode.create({
        data: {
          mapNodeId: entry.mapNodeId,
          projectId: binding.projectId,
          repositoryId: binding.repositoryId,
          mapKind: BASELINE_MAP_KIND,
          nodeKind: entry.node.nodeKind,
          identityKey: entry.node.identityKey,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        },
        select: MAP_NODE_SELECT,
      });
      const row = created as unknown as Record<string, unknown>;
      if (
        !isRecord(row) ||
        row.projectId !== binding.projectId ||
        row.mapNodeId !== entry.mapNodeId ||
        row.repositoryId !== binding.repositoryId ||
        row.mapKind !== BASELINE_MAP_KIND ||
        row.nodeKind !== entry.node.nodeKind ||
        row.identityKey !== entry.node.identityKey
      ) {
        return failInvariant();
      }
    }

    const orderedNodes = orderedProjectionNodes(projection.nodes);
    for (const node of orderedNodes) {
      const parentIdentity = parentIdentityForNode(node);
      const parentNodeId =
        parentIdentity === undefined
          ? null
          : canonicalNodes.get(parentIdentity)?.mapNodeId ?? failInvariant();
      const displayName =
        node.displayName ?? node.path.slice(node.path.lastIndexOf("/") + 1);
      await transaction.mapVersionNode.create({
        data: {
          mapVersionNodeId: generatedIdentifier(this.idFactory),
          projectId: binding.projectId,
          mapVersionId,
          mapNodeId: canonicalNodes.get(node.identityKey)?.mapNodeId ?? failInvariant(),
          displayName,
          responsibility: node.responsibility ?? null,
          parentNodeId,
          status: "ACTIVE",
          mergeTargetNodeId: null,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        },
      });
    }

    for (const edge of projection.edges) {
      const sourceNodeId = canonicalNodes.get(edge.sourceIdentityKey)?.mapNodeId;
      const targetNodeId = canonicalNodes.get(edge.targetIdentityKey)?.mapNodeId;
      if (sourceNodeId === undefined || targetNodeId === undefined) return failInvariant();
      await transaction.mapEdge.create({
        data: {
          mapEdgeId: generatedIdentifier(this.idFactory),
          projectId: binding.projectId,
          mapVersionId,
          sourceNodeId,
          targetNodeId,
          relationKind: edge.relationKind,
          status: edge.status,
          evidenceId,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        },
      });
    }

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

  private async carryForwardMapSnapshot(
    transaction: Prisma.TransactionClient,
    snapshot: CurrentRepositoryMapSnapshot,
    versionNumber: number,
    createdAt: Date,
  ): Promise<void> {
    const mapVersionId = generatedIdentifier(this.idFactory);
    await transaction.mapVersion.create({
      data: {
        mapVersionId,
        projectId: snapshot.version.projectId,
        repositoryId: snapshot.version.repositoryId,
        versionNumber,
        mapKind: BASELINE_MAP_KIND,
        baseCommitSha: snapshot.version.baseCommitSha,
        sourceDigest: snapshot.version.sourceDigest,
        status: "CURRENT",
        createdByRunnerId: snapshot.version.createdByRunnerId,
        restoreGeneration: snapshot.version.restoreGeneration,
        version: 0,
        createdAt: cloneDate(createdAt),
        updatedAt: cloneDate(createdAt),
      },
    });

    for (const node of snapshot.nodes) {
      await transaction.mapVersionNode.create({
        data: {
          mapVersionNodeId: generatedIdentifier(this.idFactory),
          projectId: snapshot.version.projectId,
          mapVersionId,
          mapNodeId: node.mapNodeId,
          displayName: node.displayName,
          responsibility: node.responsibility,
          parentNodeId: node.parentNodeId,
          status: node.status,
          mergeTargetNodeId: node.mergeTargetNodeId,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        },
      });
    }

    for (const edge of snapshot.edges) {
      await transaction.mapEdge.create({
        data: {
          mapEdgeId: generatedIdentifier(this.idFactory),
          projectId: snapshot.version.projectId,
          mapVersionId,
          sourceNodeId: edge.sourceNodeId,
          targetNodeId: edge.targetNodeId,
          relationKind: edge.relationKind,
          status: edge.status,
          evidenceId: edge.evidenceId,
          createdAt: cloneDate(createdAt),
          updatedAt: cloneDate(createdAt),
        },
      });
    }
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

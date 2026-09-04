import {
  parseProjectId,
  type ProjectId,
} from "@/src/shared/contracts.js";
import {
  validateAuditEventAppendInput,
  type AuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE,
  BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE,
  type BaselineDraftMutationResult,
  type BaselineDraftRecord,
  type BaselineDraftRepositoryPort,
  type BaselineDraftHistoryRecord,
} from "@/src/control-server/persistence/baseline-draft-repository.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseBaselineMapDraft } from "./baseline-map-draft.js";

export const BASELINE_DRAFT_READ_OPERATION = "PROJECT_VIEW" as const;
export const BASELINE_DRAFT_CONFIRM_OPERATION = "PROJECT_SETTINGS_MANAGE" as const;
export const BASELINE_DRAFT_DRAFT_STATUS = "DRAFT" as const;
export const BASELINE_DRAFT_SUBMITTED_STATUS = "SUBMITTED" as const;
export const BASELINE_DRAFT_CONFIRMED_STATUS = "CONFIRMED" as const;

export const BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE =
  "BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID" as const;
export const BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE =
  "BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED" as const;
export const BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE =
  "BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN" as const;
export const BASELINE_DRAFT_LIFECYCLE_VERSION_CONFLICT_CODE =
  "BASELINE_DRAFT_LIFECYCLE_VERSION_CONFLICT" as const;
export const BASELINE_DRAFT_LIFECYCLE_STATE_CONFLICT_CODE =
  "BASELINE_DRAFT_LIFECYCLE_STATE_CONFLICT" as const;

export type BaselineDraftLifecycleErrorCode =
  | typeof BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE
  | typeof BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE
  | typeof BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE
  | typeof BASELINE_DRAFT_LIFECYCLE_VERSION_CONFLICT_CODE
  | typeof BASELINE_DRAFT_LIFECYCLE_STATE_CONFLICT_CODE;

const ERROR_MESSAGES: Readonly<Record<BaselineDraftLifecycleErrorCode, string>> = {
  BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID: "Baseline Draft lifecycle input is invalid.",
  BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED: "Baseline Draft operation is not authorized.",
  BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN: "Baseline Draft operation is forbidden for this role.",
  BASELINE_DRAFT_LIFECYCLE_VERSION_CONFLICT: "Baseline Draft version is stale.",
  BASELINE_DRAFT_LIFECYCLE_STATE_CONFLICT: "Baseline Draft state transition is invalid.",
};

export class BaselineDraftLifecycleError extends Error {
  constructor(readonly code: BaselineDraftLifecycleErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "BaselineDraftLifecycleError";
  }
}

export type BaselineDraftAuthorizationPort = Readonly<{
  authorize(input: unknown): Promise<unknown>;
}>;

export type BaselineDraftLifecycleOptions = Readonly<{
  repository: BaselineDraftRepositoryPort;
  projectAuthorization: BaselineDraftAuthorizationPort;
}>;

type BaseInput = Readonly<{
  session: unknown;
  projectId: unknown;
  baselineDraftId: unknown;
  analysisBindingId: unknown;
  reason?: unknown;
  auditEvent: unknown;
}>;
export type BaselineDraftSaveInput = BaseInput & Readonly<{ content: unknown }>;
export type BaselineDraftClaimInput = BaselineDraftSaveInput;
export type BaselineDraftEditInput = BaseInput & Readonly<{ expectedVersion: unknown; content: unknown }>;
export type BaselineDraftSubmitInput = BaseInput & Readonly<{ expectedVersion: unknown }>;
export type BaselineDraftConfirmInput = BaseInput & Readonly<{ expectedVersion: unknown }>;
export type BaselineDraftReadInput = Readonly<{ session: unknown; projectId: unknown; baselineDraftId: unknown }>;

export type BaselineDraftLifecycleResult = BaselineDraftMutationResult;

type AllowedAuthorization = Readonly<{
  outcome: "ALLOWED";
  projectContext: ProjectContext;
  projectId: ProjectId;
  userId: string;
  roleKey: "PROJECT_ADMIN" | "MEMBER" | "VIEWER";
  operationKey: typeof BASELINE_DRAFT_READ_OPERATION | typeof BASELINE_DRAFT_CONFIRM_OPERATION;
}>;

const SAVE_FIELDS = new Set(["session", "projectId", "baselineDraftId", "analysisBindingId", "content", "reason", "auditEvent"]);
const EDIT_FIELDS = new Set(["session", "projectId", "baselineDraftId", "analysisBindingId", "content", "expectedVersion", "reason", "auditEvent"]);
const TRANSITION_FIELDS = new Set(["session", "projectId", "baselineDraftId", "analysisBindingId", "expectedVersion", "reason", "auditEvent"]);
const READ_FIELDS = new Set(["session", "projectId", "baselineDraftId"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try { return Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null; } catch { return false; }
}
function ownData(value: Record<string, unknown>, key: string): boolean {
  try { const descriptor = Object.getOwnPropertyDescriptor(value, key); return descriptor !== undefined && "value" in descriptor; } catch { return false; }
}
function readField(value: Record<string, unknown>, key: string): unknown { try { return ownData(value, key) ? value[key] : undefined; } catch { return undefined; } }
function readInput(value: unknown, fields: ReadonlySet<string>): Record<string, unknown> {
  if (!isRecord(value)) fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  let keys: readonly PropertyKey[];
  try { keys = Reflect.ownKeys(value); } catch { fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE); }
  for (const key of keys) if (typeof key !== "string" || !fields.has(key) || !ownData(value, key)) fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  return value;
}
function fail(code: BaselineDraftLifecycleErrorCode): never { throw new BaselineDraftLifecycleError(code); }
function identifier(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512 || value !== value.trim() || /[\s\u0000-\u001f\u007f\\/]/u.test(value)) return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  return value;
}
function expectedVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 2_147_483_647) return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  return value;
}
function authorizationRecord(value: unknown, operationKey: AllowedAuthorization["operationKey"], projectId: ProjectId): AllowedAuthorization {
  if (!isRecord(value) || readField(value, "outcome") !== "ALLOWED" || readField(value, "operationKey") !== operationKey || readField(value, "projectId") !== projectId || typeof readField(value, "userId") !== "string" || (readField(value, "roleKey") !== "PROJECT_ADMIN" && readField(value, "roleKey") !== "MEMBER" && readField(value, "roleKey") !== "VIEWER")) return fail(BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE);
  let projectContext: ProjectContext;
  try { projectContext = requireProjectContext(readField(value, "projectContext")); } catch { return fail(BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE); }
  if (projectContext.projectId !== projectId) return fail(BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE);
  return { outcome: "ALLOWED", projectContext, projectId, userId: readField(value, "userId") as string, roleKey: readField(value, "roleKey") as AllowedAuthorization["roleKey"], operationKey };
}
function parseAuditEvent(value: unknown, projectContext: ProjectContext, actorUserId: string, draftId: string): AuditEventAppendInput {
  if (value === undefined) return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  if (!isRecord(value)) return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  let validated: ReturnType<typeof validateAuditEventAppendInput>;
  try { validated = validateAuditEventAppendInput(value); } catch { return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE); }
  if (validated.projectContext !== projectContext || validated.actorKind !== "USER" || validated.actorId !== actorUserId || validated.subjectKind !== "MAP" || validated.subjectId !== draftId || validated.eventKind !== "STATE_CHANGE" || validated.outcome !== "ACCEPTED" || validated.taskId !== undefined || validated.executionId !== undefined || validated.operationId !== undefined) return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  return validated;
}
function mapRepositoryError(error: unknown): never {
  if (error instanceof BaselineDraftLifecycleError) throw error;
  if (isRecord(error) && readField(error, "code") === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE) return fail(BASELINE_DRAFT_LIFECYCLE_VERSION_CONFLICT_CODE);
  if (isRecord(error) && readField(error, "code") === BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE) return fail(BASELINE_DRAFT_LIFECYCLE_STATE_CONFLICT_CODE);
  if (isRecord(error) && readField(error, "code") === BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE) return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
  throw error;
}

function parseContent(value: unknown, projectId: ProjectId): ReturnType<typeof parseBaselineMapDraft> {
  try {
    return parseBaselineMapDraft(value, projectId);
  } catch {
    return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE);
  }
}

export class BaselineDraftLifecycle {
  constructor(private readonly dependencies: BaselineDraftLifecycleOptions) {}

  async save(input: BaselineDraftSaveInput): Promise<BaselineDraftLifecycleResult> {
    const value = readInput(input, SAVE_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_READ_OPERATION);
    if (allowed.roleKey === "VIEWER") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    const draftId = identifier(readField(value, "baselineDraftId"));
    const analysisBindingId = identifier(readField(value, "analysisBindingId"));
    try {
      return await this.dependencies.repository.create({ projectContext: allowed.projectContext, baselineDraftId: draftId, analysisBindingId, actorUserId: allowed.userId, content: parseContent(readField(value, "content"), allowed.projectId), reason: readField(value, "reason"), auditEvent: parseAuditEvent(readField(value, "auditEvent"), allowed.projectContext, allowed.userId, draftId) });
    } catch (error: unknown) { return mapRepositoryError(error); }
  }

  async claim(input: BaselineDraftClaimInput): Promise<BaselineDraftLifecycleResult> {
    return this.save(input);
  }

  async edit(input: BaselineDraftEditInput): Promise<BaselineDraftLifecycleResult> {
    const value = readInput(input, EDIT_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_READ_OPERATION);
    if (allowed.roleKey === "VIEWER") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    const draftId = identifier(readField(value, "baselineDraftId"));
    const analysisBindingId = identifier(readField(value, "analysisBindingId"));
    try { return await this.dependencies.repository.edit({ projectContext: allowed.projectContext, baselineDraftId: draftId, analysisBindingId, actorUserId: allowed.userId, expectedVersion: expectedVersion(readField(value, "expectedVersion")), content: parseContent(readField(value, "content"), allowed.projectId), reason: readField(value, "reason"), auditEvent: parseAuditEvent(readField(value, "auditEvent"), allowed.projectContext, allowed.userId, draftId) }); } catch (error: unknown) { return mapRepositoryError(error); }
  }

  async submit(input: BaselineDraftSubmitInput): Promise<BaselineDraftLifecycleResult> {
    const value = readInput(input, TRANSITION_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_READ_OPERATION);
    if (allowed.roleKey === "VIEWER") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    const draftId = identifier(readField(value, "baselineDraftId"));
    const analysisBindingId = identifier(readField(value, "analysisBindingId"));
    try { return await this.dependencies.repository.submit({ projectContext: allowed.projectContext, baselineDraftId: draftId, analysisBindingId, actorUserId: allowed.userId, expectedVersion: expectedVersion(readField(value, "expectedVersion")), reason: readField(value, "reason"), auditEvent: parseAuditEvent(readField(value, "auditEvent"), allowed.projectContext, allowed.userId, draftId) }); } catch (error: unknown) { return mapRepositoryError(error); }
  }

  async confirm(input: BaselineDraftConfirmInput): Promise<BaselineDraftLifecycleResult> {
    const value = readInput(input, TRANSITION_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_CONFIRM_OPERATION);
    if (allowed.roleKey !== "PROJECT_ADMIN") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    const draftId = identifier(readField(value, "baselineDraftId"));
    const analysisBindingId = identifier(readField(value, "analysisBindingId"));
    try { return await this.dependencies.repository.confirm({ projectContext: allowed.projectContext, baselineDraftId: draftId, analysisBindingId, actorUserId: allowed.userId, expectedVersion: expectedVersion(readField(value, "expectedVersion")), reason: readField(value, "reason"), auditEvent: parseAuditEvent(readField(value, "auditEvent"), allowed.projectContext, allowed.userId, draftId) }); } catch (error: unknown) { return mapRepositoryError(error); }
  }

  async read(input: BaselineDraftReadInput): Promise<BaselineDraftRecord | null> {
    const value = readInput(input, READ_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_READ_OPERATION);
    if (allowed.roleKey === "VIEWER") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    try { return await this.dependencies.repository.read({ projectContext: allowed.projectContext, baselineDraftId: identifier(readField(value, "baselineDraftId")) }); } catch (error: unknown) { return mapRepositoryError(error); }
  }

  async history(input: BaselineDraftReadInput): Promise<readonly BaselineDraftHistoryRecord[]> {
    const value = readInput(input, READ_FIELDS);
    const allowed = await this.authorize(value, BASELINE_DRAFT_READ_OPERATION);
    if (allowed.roleKey === "VIEWER") return fail(BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE);
    try { return await this.dependencies.repository.history({ projectContext: allowed.projectContext, baselineDraftId: identifier(readField(value, "baselineDraftId")) }); } catch (error: unknown) { return mapRepositoryError(error); }
  }

  private async authorize(value: Record<string, unknown>, operationKey: AllowedAuthorization["operationKey"]): Promise<AllowedAuthorization> {
    let projectId: ProjectId;
    try { projectId = parseProjectId(readField(value, "projectId")); } catch { return fail(BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID_CODE); }
    let decision: unknown;
    try {
      decision = await this.dependencies.projectAuthorization.authorize({
        session: readField(value, "session"),
        projectId,
        operationKey,
      });
    } catch {
      return fail(BASELINE_DRAFT_LIFECYCLE_AUTHORIZATION_DENIED_CODE);
    }
    return authorizationRecord(decision, operationKey, projectId);
  }
}

export function createBaselineDraftLifecycle(options: BaselineDraftLifecycleOptions): BaselineDraftLifecycle {
  return new BaselineDraftLifecycle(options);
}

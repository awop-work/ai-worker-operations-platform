import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_VERSION_CONFLICT_CODE,
  MapConstraintError,
  validateMapChangeSet,
  validateMapVersion,
  type MapChangeSetInput,
  type MapVersionInput,
} from "@/src/control-server/persistence/map-constraints.js";
import {
  projectScopeWhere,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  type ProjectId,
} from "@/src/awop-protocol/contracts";
import {
  MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE,
  MapChangeSetDraftRepositoryError,
} from "@/src/control-server/persistence/map-change-set-draft.js";
import {
  CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME,
  CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY,
  CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE,
  CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE,
  ChangeSetDraftIngressError,
  type ChangeSetDraftIngressDependencies,
  type ChangeSetDraftIngressErrorCode,
  type ChangeSetDraftIngressField,
  type ParsedDraftMessage,
} from "./change-set-draft-ingress-contract.js";
import {
  isPlainRecord,
  optionalField,
  readDataProperty,
} from "./change-set-draft-ingress-input.js";
import type { MapChangeSetDraft } from "./change-set-draft.js";

function fail(
  code: ChangeSetDraftIngressErrorCode,
  field?: ChangeSetDraftIngressField,
): never {
  throw new ChangeSetDraftIngressError(code, field);
}

export function isAllowedAuthorization(
  value: unknown,
  projectId: ProjectId,
): boolean {
  if (
    !isPlainRecord(value) ||
    readDataProperty(value, "outcome") !==
      CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME
  ) {
    return false;
  }
  const recordProjectId = optionalField(value, "recordProjectId");
  if (recordProjectId !== undefined) {
    try {
      if (parseProjectId(recordProjectId) !== projectId) return false;
    } catch {
      return false;
    }
  }
  const operationKey = optionalField(value, "operationKey");
  if (
    operationKey !== undefined &&
    operationKey !== CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY
  ) {
    return false;
  }
  const projectContext = optionalField(value, "projectContext");
  if (projectContext !== undefined) {
    try {
      if (projectScopeWhere(projectContext).projectId !== projectId) return false;
    } catch {
      return false;
    }
  }
  const restoreGeneration = optionalField(value, "restoreGeneration");
  if (restoreGeneration !== undefined) {
    try {
      parseRestoreGeneration(restoreGeneration);
    } catch {
      return false;
    }
  }
  return true;
}

export async function assertMessageDigest(
  message: ParsedDraftMessage,
): Promise<void> {
  let digest: unknown;
  try {
    digest = await computePayloadDigest(message.envelope.payload);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  if (digest !== message.envelope.payloadDigest) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
}

export function validateCurrentMapVersion(
  context: ProjectContext,
  draft: MapChangeSetDraft,
  value: unknown,
): MapVersionInput {
  let current: MapVersionInput;
  try {
    current = validateMapVersion(context, value);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE, "mapVersion");
  }
  if (
    current.status !== "CURRENT" ||
    current.mapVersionId !== draft.baseMapVersionId ||
    current.repositoryId !== draft.repositoryId ||
    current.mapKind !== draft.mapKind ||
    current.baseCommitSha !== draft.baseCommitSha
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE, "mapVersion");
  }
  return current;
}

export function buildMapChangeSet(
  context: ProjectContext,
  draft: MapChangeSetDraft,
  mapChangeSetId: string,
  currentMapVersion: MapVersionInput,
): MapChangeSetInput {
  if (draft.taskId === undefined || draft.baseMapVersionId === undefined) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  try {
    return validateMapChangeSet(context, {
      mapChangeSetId,
      projectId: draft.projectId,
      baseMapVersionId: draft.baseMapVersionId,
      taskId: draft.taskId,
      proposal: draft,
      applyStatus: draft.applyStatus,
      baseMapVersion: currentMapVersion,
      currentMapVersion,
      task: { projectId: draft.projectId, taskId: draft.taskId },
    });
  } catch (error: unknown) {
    if (
      error instanceof MapConstraintError &&
      error.code === MAP_VERSION_CONFLICT_CODE
    ) {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE, "mapVersion");
    }
    if (
      error instanceof MapConstraintError &&
      error.code === MAP_CONSTRAINT_ERROR_CODE
    ) {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE, "mapVersion");
    }
    throw error;
  }
}

export function assertDependencies(
  value: ChangeSetDraftIngressDependencies,
): ChangeSetDraftIngressDependencies {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Change Set Draft ingress dependencies are invalid.");
  }
  try {
    if (
      typeof Reflect.get(value, "projectScopeAuthorization") !== "object" ||
      Reflect.get(value, "projectScopeAuthorization") === null ||
      typeof Reflect.get(
        Reflect.get(value, "projectScopeAuthorization"),
        "authorize",
      ) !== "function" ||
      typeof Reflect.get(value, "currentMapVersion") !== "object" ||
      Reflect.get(value, "currentMapVersion") === null ||
      typeof Reflect.get(
        Reflect.get(value, "currentMapVersion"),
        "readCurrent",
      ) !== "function" ||
      typeof Reflect.get(value, "draftRepository") !== "object" ||
      Reflect.get(value, "draftRepository") === null ||
      typeof Reflect.get(
        Reflect.get(value, "draftRepository"),
        "create",
      ) !== "function"
    ) {
      throw new TypeError("Change Set Draft ingress dependencies are invalid.");
    }
  } catch {
    throw new TypeError("Change Set Draft ingress dependencies are invalid.");
  }
  return value;
}

export function mapDraftPersistenceError(error: unknown): never {
  if (
    error instanceof MapChangeSetDraftRepositoryError &&
    error.code === MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE
  ) {
    return fail(
      CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE,
      "taskRepository",
    );
  }
  if (error instanceof MapConstraintError && error.code === MAP_VERSION_CONFLICT_CODE) {
    return fail(
      CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
      "mapVersion",
    );
  }
  if (error instanceof ChangeSetDraftIngressError) throw error;
  return fail(CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE);
}

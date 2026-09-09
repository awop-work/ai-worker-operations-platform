import {
  MAP_CHANGE_SET_DRAFT_MAP_KIND,
  type MapChangeSetDraft,
} from "./change-set-draft.js";
import {
  PROJECT_SCOPE_ERROR_CODE,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { MAP_VERSION_CONFLICT_CODE } from "@/src/control-server/persistence/map-constraints.js";
import type {
  MapChangeSetDraftRepositoryPort,
} from "@/src/control-server/persistence/map-change-set-draft.js";
import type {
  ProjectId,
  VersionedEnvelope,
} from "@/src/awop-protocol/contracts";

export const CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY = "TASK_EXECUTE" as const;
export const CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME =
  "ALLOWED" as const;
export const CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE =
  "CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION" as const;
export const CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE =
  PROJECT_SCOPE_ERROR_CODE;
export const CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE =
  "CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED" as const;
export const CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE =
  MAP_VERSION_CONFLICT_CODE;
export const CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE =
  "CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE" as const;
export const CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE =
  "CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT" as const;

export type ChangeSetDraftIngressErrorCode =
  | typeof CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE;

export type ChangeSetDraftIngressField =
  | "projectContext"
  | "principal"
  | "draft"
  | "payload"
  | "message"
  | "scope"
  | "mapChangeSetId"
  | "mapVersion"
  | "authorization"
  | "taskRepository";

const ERROR_MESSAGES: Readonly<Record<ChangeSetDraftIngressErrorCode, string>> = {
  [CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE]:
    "Change Set Draft ingress input is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE]:
    "Change Set Draft ingress allowlist was violated.",
  [CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE]:
    "Change Set Draft Project scope is unavailable.",
  [CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE]:
    "Change Set Draft authorization was denied.",
  [CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE]:
    "Change Set Draft Map Version is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE]:
    "Change Set Draft Map Version is stale or conflicts with the current version.",
  [CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE]:
    "Change Set Draft transport message is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE]:
    "Change Set Draft persistence is unavailable.",
  [CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE]:
    "Change Set Draft Task/Repository reference is invalid.",
};

/** Ingress errors contain no source body, path value, or credential material. */
export class ChangeSetDraftIngressError extends Error {
  constructor(
    readonly code: ChangeSetDraftIngressErrorCode,
    readonly field?: ChangeSetDraftIngressField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ChangeSetDraftIngressError";
  }
}

export type ChangeSetDraftIngressInput = Readonly<{
  projectContext: unknown;
  principal: unknown;
  draft?: unknown;
  payload?: unknown;
  message?: unknown;
  mapChangeSetId?: unknown;
}>;

export type ChangeSetDraftAuthorizationPort = Readonly<{
  authorize(value: unknown): Promise<unknown>;
}>;

export type CurrentMapVersionReadInput = Readonly<{
  projectContext: ProjectContext;
  repositoryId: string;
  mapKind: typeof MAP_CHANGE_SET_DRAFT_MAP_KIND;
}>;

export interface CurrentMapVersionReadPort {
  readCurrent(input: CurrentMapVersionReadInput): Promise<unknown>;
}

export type ChangeSetDraftIngressDependencies = Readonly<{
  projectScopeAuthorization: ChangeSetDraftAuthorizationPort;
  currentMapVersion: CurrentMapVersionReadPort;
  draftRepository: MapChangeSetDraftRepositoryPort;
}>;

export type NormalizedChangeSetDraftIngressInput = Readonly<{
  projectContext: ProjectContext;
  principal: unknown;
  draft: MapChangeSetDraft;
  mapChangeSetId: string;
  message?: ParsedDraftMessage;
}>;

export type ParsedDraftMessage = Readonly<{
  envelope: VersionedEnvelope<unknown>;
  projectId: ProjectId;
  repositoryId: string;
  taskId?: string;
  baseMapVersionId?: string;
}>;

import { randomUUID } from "node:crypto";

import {
  CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE,
  ChangeSetDraftIngressError,
  type ChangeSetDraftIngressErrorCode,
  type ChangeSetDraftIngressField,
  type NormalizedChangeSetDraftIngressInput,
  type ParsedDraftMessage,
} from "./change-set-draft-ingress-contract.js";
import {
  assertKnownFields,
  hasOwnDataProperty,
  isPlainRecord,
  optionalField,
  parseMapChangeSetDraftPayload,
  parseOpaqueText,
  readDataProperty,
  requiredField,
} from "./change-set-draft-payload-input.js";
import { parseResultMessage } from "./change-set-draft-message-input.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";

const INGRESS_INPUT_FIELDS = [
  "projectContext",
  "principal",
  "draft",
  "payload",
  "message",
  "mapChangeSetId",
] as const;

function fail(
  code: ChangeSetDraftIngressErrorCode,
  field?: ChangeSetDraftIngressField,
): never {
  throw new ChangeSetDraftIngressError(code, field);
}

function parseIngressInput(value: unknown): {
  projectContext: ProjectContext;
  principal: unknown;
  payload: unknown;
  message?: ParsedDraftMessage;
  mapChangeSetId: string;
} {
  if (!isPlainRecord(value)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  assertKnownFields(
    value,
    INGRESS_INPUT_FIELDS,
    CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
  );
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(
      requiredField(value, "projectContext", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE),
    );
  } catch {
    return fail(
      CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE,
      "projectContext",
    );
  }
  const principal = requiredField(
    value,
    "principal",
    CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
  );
  const hasDraft = hasOwnDataProperty(value, "draft");
  const hasPayload = hasOwnDataProperty(value, "payload");
  const hasMessage = hasOwnDataProperty(value, "message");
  if ((hasDraft ? 1 : 0) + (hasPayload ? 1 : 0) + (hasMessage ? 1 : 0) !== 1) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const message = hasMessage
    ? parseResultMessage(
        requiredField(value, "message", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE),
      )
    : undefined;
  const payload = hasMessage
    ? message?.envelope.payload
    : hasDraft
      ? readDataProperty(value, "draft")
      : readDataProperty(value, "payload");
  let mapChangeSetId: string;
  const providedId = optionalField(value, "mapChangeSetId");
  if (providedId === undefined) {
    try {
      mapChangeSetId = randomUUID();
    } catch {
      return fail(
        CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
        "mapChangeSetId",
      );
    }
  } else {
    mapChangeSetId = parseOpaqueText(providedId);
  }
  return {
    projectContext,
    principal,
    payload,
    ...(message === undefined ? {} : { message }),
    mapChangeSetId,
  };
}

/** Normalize and validate the received Draft before authorization or persistence. */
export function normalizeChangeSetDraftIngressInput(
  value: unknown,
): NormalizedChangeSetDraftIngressInput {
  const input = parseIngressInput(value);
  const draft = parseMapChangeSetDraftPayload(input.payload);
  const projectId = projectScopeWhere(input.projectContext).projectId;
  if (draft.projectId !== projectId) {
    return fail(CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE, "draft");
  }
  if (input.message !== undefined) {
    if (
      input.message.projectId !== draft.projectId ||
      input.message.repositoryId !== draft.repositoryId
    ) {
      return fail(CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE, "scope");
    }
    if (
      input.message.taskId !== undefined &&
      input.message.taskId !== draft.taskId
    ) {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "message");
    }
    if (
      input.message.baseMapVersionId !== undefined &&
      input.message.baseMapVersionId !== draft.baseMapVersionId
    ) {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "message");
    }
  }
  return Object.freeze({
    projectContext: input.projectContext,
    principal: input.principal,
    draft,
    mapChangeSetId: input.mapChangeSetId,
    ...(input.message === undefined ? {} : { message: input.message }),
  });
}

export const validateChangeSetDraftIngressInput = normalizeChangeSetDraftIngressInput;
export const parseChangeSetDraftIngressInput = normalizeChangeSetDraftIngressInput;

export {
  hasOwnDataProperty,
  isPlainRecord,
  optionalField,
  readDataProperty,
} from "./change-set-draft-payload-input.js";
export {
  normalizeMapChangeSetDraftPayload,
  parseMapChangeSetDraftPayload,
  validateMapChangeSetDraftPayload,
} from "./change-set-draft-payload-input.js";

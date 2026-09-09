import {
  parseTaskId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_EVIDENCE_NOT_AUTHORIZATION_CODE,
  MAP_VERSION_CONFLICT_CODE,
  TASK_IMPACT_ACCESS_MODES,
  TASK_IMPACT_PHASES,
  type MapChangeSetInput,
  type MapEdgeInput,
  type MapUpdateCause,
  type TaskImpactInput,
  type TaskImpactPhaseTransition,
} from "./contracts.js";
import {
  assertEqualId,
  assertKnownFields,
  assertSameProjectId,
  fail,
  isOneOf,
  optionalField,
  optionalReference,
  parseEvidenceReference,
  parseJsonDocument,
  parseMapNodeReference,
  parseMapVersion,
  parseMapVersionNodeReference,
  parseMapVersionReference,
  parseOpaqueId,
  parseScopedProjectId,
  parseTaskReference,
  parseText,
  readField,
  requireField,
  requireRecord,
} from "./input.js";
import { assertMapVersionBase } from "./version.js";

/** Validate same-Project, same-Version Edge membership and Evidence reference. */
export function validateMapEdge(
  context: unknown,
  value: unknown,
): MapEdgeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapEdgeId",
    "projectId",
    "mapVersionId",
    "sourceNodeId",
    "targetNodeId",
    "relationKind",
    "status",
    "mapVersion",
    "sourceNode",
    "targetNode",
    "evidence",
  ]);

  const mapEdgeId = parseOpaqueId(requireField(record, "mapEdgeId"), "mapEdgeId");
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const sourceNodeId = parseOpaqueId(
    requireField(record, "sourceNodeId"),
    "sourceNodeId",
  );
  const targetNodeId = parseOpaqueId(
    requireField(record, "targetNodeId"),
    "targetNodeId",
  );
  if (sourceNodeId === targetNodeId) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "targetNode");
  }

  const relationKind = parseText(requireField(record, "relationKind"), "relationKind");
  const status = parseText(requireField(record, "status"), "status");
  const mapVersion = parseMapVersionReference(
    context,
    requireField(record, "mapVersion"),
    "mapVersion",
  );
  const sourceNode = parseMapVersionNodeReference(
    context,
    requireField(record, "sourceNode"),
    "sourceNode",
  );
  const targetNode = parseMapVersionNodeReference(
    context,
    requireField(record, "targetNode"),
    "targetNode",
  );

  assertSameProjectId(context, projectId, mapVersion.projectId, "mapVersion");
  assertSameProjectId(context, projectId, sourceNode.projectId, "sourceNode");
  assertSameProjectId(context, projectId, targetNode.projectId, "targetNode");
  assertEqualId(mapVersionId, mapVersion.mapVersionId, "mapVersionId");
  assertEqualId(mapVersionId, sourceNode.mapVersionId, "sourceNode");
  assertEqualId(mapVersionId, targetNode.mapVersionId, "targetNode");
  assertEqualId(sourceNodeId, sourceNode.mapNodeId, "sourceNodeId");
  assertEqualId(targetNodeId, targetNode.mapNodeId, "targetNodeId");

  const evidence = optionalReference(
    optionalField(record, "evidence"),
    (evidenceValue) => parseEvidenceReference(context, evidenceValue, "evidence"),
  );

  return Object.freeze({
    mapEdgeId,
    projectId,
    mapVersionId,
    sourceNodeId,
    targetNodeId,
    relationKind,
    status,
    mapVersion,
    sourceNode,
    targetNode,
    ...(evidence === undefined ? {} : { evidence }),
  });
}

export const validateMapVersionEdge = validateMapEdge;

/** Validate Task Impact's relational identities, access mode, state, and phase. */
export function validateTaskImpact(
  context: unknown,
  value: unknown,
): TaskImpactInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "taskImpactId",
    "projectId",
    "taskId",
    "mapVersionId",
    "mapNodeId",
    "accessMode",
    "operation",
    "beforeState",
    "afterState",
    "phase",
    "task",
    "mapVersion",
    "mapNode",
    "versionNode",
    "evidence",
  ]);

  const taskImpactId = parseOpaqueId(
    requireField(record, "taskImpactId"),
    "taskImpactId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  let taskId: TaskId;
  try {
    taskId = parseTaskId(requireField(record, "taskId"));
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "taskId");
  }
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const accessModeValue = requireField(record, "accessMode");
  if (!isOneOf(TASK_IMPACT_ACCESS_MODES, accessModeValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "accessMode");
  }
  const operation = parseText(requireField(record, "operation"), "operation");
  const beforeState = parseJsonDocument(
    requireField(record, "beforeState"),
    "beforeState",
  );
  const afterState = parseJsonDocument(
    requireField(record, "afterState"),
    "afterState",
  );
  const phaseValue = requireField(record, "phase");
  if (!isOneOf(TASK_IMPACT_PHASES, phaseValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "phase");
  }

  const task = parseTaskReference(context, requireField(record, "task"), "task");
  const mapVersion = parseMapVersionReference(
    context,
    requireField(record, "mapVersion"),
    "mapVersion",
  );
  const mapNode = parseMapNodeReference(
    context,
    requireField(record, "mapNode"),
    "mapNode",
  );
  const versionNode = parseMapVersionNodeReference(
    context,
    requireField(record, "versionNode"),
    "versionNode",
  );

  assertSameProjectId(context, projectId, task.projectId, "task");
  assertSameProjectId(context, projectId, mapVersion.projectId, "mapVersion");
  assertSameProjectId(context, projectId, mapNode.projectId, "mapNode");
  assertSameProjectId(context, projectId, versionNode.projectId, "versionNode");
  assertEqualId(taskId, task.taskId, "taskId");
  assertEqualId(mapVersionId, mapVersion.mapVersionId, "mapVersionId");
  assertEqualId(mapNodeId, mapNode.mapNodeId, "mapNodeId");
  assertEqualId(mapVersionId, versionNode.mapVersionId, "versionNode");
  assertEqualId(mapNodeId, versionNode.mapNodeId, "versionNode");

  const evidence = optionalReference(
    optionalField(record, "evidence"),
    (evidenceValue) => parseEvidenceReference(context, evidenceValue, "evidence"),
  );

  return Object.freeze({
    taskImpactId,
    projectId,
    taskId,
    mapVersionId,
    mapNodeId,
    accessMode: accessModeValue,
    operation,
    beforeState,
    afterState,
    phase: phaseValue,
    task,
    mapVersion,
    mapNode,
    versionNode,
    ...(evidence === undefined ? {} : { evidence }),
  });
}

export const validateMapTaskImpact = validateTaskImpact;

/** Validate a Change Set and force callers to provide an exact current base. */
export function validateMapChangeSet(
  context: unknown,
  value: unknown,
): MapChangeSetInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapChangeSetId",
    "projectId",
    "baseMapVersionId",
    "taskId",
    "proposal",
    "applyStatus",
    "baseMapVersion",
    "currentMapVersion",
    "task",
  ]);

  const mapChangeSetId = parseOpaqueId(
    requireField(record, "mapChangeSetId"),
    "mapChangeSetId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const baseMapVersionId = parseOpaqueId(
    requireField(record, "baseMapVersionId"),
    "baseMapVersionId",
  );
  let taskId: TaskId;
  try {
    taskId = parseTaskId(requireField(record, "taskId"));
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "taskId");
  }
  const proposal = parseJsonDocument(
    requireField(record, "proposal"),
    "proposal",
  );
  const applyStatus = parseText(requireField(record, "applyStatus"), "applyStatus");
  const baseMapVersion = parseMapVersion(
    context,
    requireField(record, "baseMapVersion"),
  );
  const currentMapVersion = parseMapVersion(
    context,
    requireField(record, "currentMapVersion"),
  );
  const task = parseTaskReference(context, requireField(record, "task"), "task");

  assertSameProjectId(context, projectId, baseMapVersion.projectId, "baseMapVersion");
  assertSameProjectId(
    context,
    projectId,
    currentMapVersion.projectId,
    "currentMapVersion",
  );
  assertSameProjectId(context, projectId, task.projectId, "task");
  assertEqualId(baseMapVersionId, baseMapVersion.mapVersionId, "baseMapVersion");
  assertEqualId(taskId, task.taskId, "taskId");
  assertMapVersionBase(context, baseMapVersion, currentMapVersion);

  return Object.freeze({
    mapChangeSetId,
    projectId,
    baseMapVersionId,
    taskId,
    proposal,
    applyStatus,
    baseMapVersion,
    currentMapVersion,
    task,
  });
}

/** Only an explicit relational Change Set can be a Map update cause. */
export function validateMapUpdateCause(value: unknown): MapUpdateCause {
  const record = requireRecord(value);
  assertKnownFields(record, ["kind", "changeSetId"]);
  if (readField(record, "kind") !== "CHANGE_SET") {
    return fail(MAP_EVIDENCE_NOT_AUTHORIZATION_CODE, "kind");
  }

  const changeSetId = parseOpaqueId(
    requireField(record, "changeSetId"),
    "changeSetId",
  );
  return Object.freeze({ kind: "CHANGE_SET", changeSetId });
}

export const assertMapUpdateCause = validateMapUpdateCause;

/**
 * Task state and Evidence state are intentionally absent from this contract.
 * Only adjacent, explicit Map Impact phases can advance.
 */
export function validateTaskImpactPhaseTransition(
  value: unknown,
): TaskImpactPhaseTransition {
  const record = requireRecord(value);
  assertKnownFields(record, ["from", "to"]);
  const fromValue = requireField(record, "from");
  const toValue = requireField(record, "to");
  if (!isOneOf(TASK_IMPACT_PHASES, fromValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "from");
  }
  if (!isOneOf(TASK_IMPACT_PHASES, toValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "to");
  }

  const fromIndex = TASK_IMPACT_PHASES.indexOf(fromValue);
  const toIndex = TASK_IMPACT_PHASES.indexOf(toValue);
  if (toIndex < fromIndex || toIndex > fromIndex + 1) {
    return fail(MAP_VERSION_CONFLICT_CODE, "to");
  }

  return Object.freeze({ from: fromValue, to: toValue });
}

export const assertTaskImpactPhaseTransition =
  validateTaskImpactPhaseTransition;

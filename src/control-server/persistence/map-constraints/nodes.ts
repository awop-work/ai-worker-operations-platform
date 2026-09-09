import type { ProjectId } from "@/src/awop-protocol/contracts";
import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_KINDS,
  MAP_NODE_STATUSES,
  type MapNodeInput,
  type MapVersionNodeInput,
} from "./contracts.js";
import {
  assertKnownFields,
  assertSameProjectId,
  assertEqualId,
  fail,
  optionalField,
  optionalReference,
  parseMapVersionNodeReference,
  parseOpaqueId,
  parseOptionalText,
  parseScopedProjectId,
  parseText,
  requireField,
  requireRecord,
  isOneOf,
} from "./input.js";

/** Validate the Project-owned, identity-stable Canonical MapNode record. */
export function validateMapNode(
  context: unknown,
  value: unknown,
): MapNodeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapNodeId",
    "projectId",
    "mapKind",
    "nodeKind",
    "identityKey",
  ]);

  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapKindValue = requireField(record, "mapKind");
  if (!isOneOf(MAP_KINDS, mapKindValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "mapKind");
  }
  const nodeKind = parseText(requireField(record, "nodeKind"), "nodeKind");
  const identityKey = parseText(requireField(record, "identityKey"), "identityKey");

  return Object.freeze({
    mapNodeId,
    projectId,
    mapKind: mapKindValue,
    nodeKind,
    identityKey,
  });
}

/** Validate Node membership, lifecycle state, and merge/parent references. */
export function validateMapVersionNode(
  context: unknown,
  value: unknown,
): MapVersionNodeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapVersionNodeId",
    "projectId",
    "mapVersionId",
    "mapNodeId",
    "displayName",
    "responsibility",
    "parentNodeId",
    "parent",
    "status",
    "mergeTargetNodeId",
    "mergeTarget",
  ]);

  const mapVersionNodeId = parseOpaqueId(
    requireField(record, "mapVersionNodeId"),
    "mapVersionNodeId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const statusValue = requireField(record, "status");
  if (!isOneOf(MAP_NODE_STATUSES, statusValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "status");
  }

  const displayName = parseOptionalText(
    optionalField(record, "displayName"),
    "displayName",
  );
  const responsibility = parseOptionalText(
    optionalField(record, "responsibility"),
    "responsibility",
  );

  const parentNodeIdValue = optionalField(record, "parentNodeId");
  const parentNodeId =
    parentNodeIdValue === undefined || parentNodeIdValue === null
      ? undefined
      : parseOpaqueId(parentNodeIdValue, "parentNodeId");
  const parent = optionalReference(
    optionalField(record, "parent"),
    (parentValue) => parseMapVersionNodeReference(context, parentValue, "parent"),
  );

  if ((parentNodeId === undefined) !== (parent === undefined)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "parent");
  }
  if (parent !== undefined) {
    assertSameProjectId(context, projectId, parent.projectId, "parent");
    assertEqualId(mapVersionId, parent.mapVersionId, "parent");
    assertEqualId(parentNodeId ?? "", parent.mapNodeId, "parentNodeId");
    if (mapNodeId === parent.mapNodeId) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "parentNodeId");
    }
  }

  const mergeTargetNodeIdValue = optionalField(record, "mergeTargetNodeId");
  const mergeTargetNodeId =
    mergeTargetNodeIdValue === undefined || mergeTargetNodeIdValue === null
      ? undefined
      : parseOpaqueId(mergeTargetNodeIdValue, "mergeTargetNodeId");
  const mergeTarget = optionalReference(
    optionalField(record, "mergeTarget"),
    (targetValue) =>
      parseMapVersionNodeReference(context, targetValue, "mergeTarget"),
  );

  if (statusValue === "MERGED") {
    if (mergeTargetNodeId === undefined || mergeTarget === undefined) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTarget");
    }
  } else if (mergeTargetNodeId !== undefined || mergeTarget !== undefined) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTarget");
  }

  if (mergeTarget !== undefined) {
    assertSameProjectId(context, projectId, mergeTarget.projectId, "mergeTarget");
    assertEqualId(mapVersionId, mergeTarget.mapVersionId, "mergeTarget");
    assertEqualId(mergeTargetNodeId ?? "", mergeTarget.mapNodeId, "mergeTargetNodeId");
    if (mapNodeId === mergeTarget.mapNodeId) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTargetNodeId");
    }
  }

  return Object.freeze({
    mapVersionNodeId,
    projectId,
    mapVersionId,
    mapNodeId,
    ...(displayName === undefined ? {} : { displayName }),
    ...(responsibility === undefined ? {} : { responsibility }),
    ...(parentNodeId === undefined ? {} : { parentNodeId }),
    ...(parent === undefined ? {} : { parent }),
    status: statusValue,
    ...(mergeTargetNodeId === undefined ? {} : { mergeTargetNodeId }),
    ...(mergeTarget === undefined ? {} : { mergeTarget }),
  });
}

function assertAcyclic(
  nodesById: ReadonlyMap<string, MapVersionNodeInput>,
  nextNodeId: (node: MapVersionNodeInput) => string | undefined,
): void {
  const globallyVisited = new Set<string>();

  for (const startNodeId of nodesById.keys()) {
    if (globallyVisited.has(startNodeId)) {
      continue;
    }

    const path = new Set<string>();
    let currentNodeId: string | undefined = startNodeId;
    while (currentNodeId !== undefined) {
      if (path.has(currentNodeId)) {
        return fail(MAP_CONSTRAINT_ERROR_CODE);
      }
      if (globallyVisited.has(currentNodeId)) {
        break;
      }

      path.add(currentNodeId);
      const currentNode = nodesById.get(currentNodeId);
      if (currentNode === undefined) {
        return fail(MAP_CONSTRAINT_ERROR_CODE);
      }
      currentNodeId = nextNodeId(currentNode);
    }

    for (const nodeId of path) {
      globallyVisited.add(nodeId);
    }
  }
}

/** Validate a complete Version membership graph and reject parent/merge cycles. */
export function validateMapVersionNodeGraph(
  context: unknown,
  value: unknown,
): readonly MapVersionNodeInput[] {
  const record = requireRecord(value);
  assertKnownFields(record, ["nodes"]);
  const nodesValue = requireField(record, "nodes");
  if (!Array.isArray(nodesValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "nodes");
  }

  const nodes: MapVersionNodeInput[] = [];
  const nodesById = new Map<string, MapVersionNodeInput>();
  let graphProjectId: ProjectId | undefined;
  let graphMapVersionId: string | undefined;

  for (const valueItem of nodesValue) {
    const node = validateMapVersionNode(context, valueItem);
    if (graphProjectId === undefined) {
      graphProjectId = node.projectId;
      graphMapVersionId = node.mapVersionId;
    } else {
      assertSameProjectId(context, graphProjectId, node.projectId, "projectId");
      assertEqualId(graphMapVersionId ?? "", node.mapVersionId, "mapVersionId");
    }

    if (nodesById.has(node.mapNodeId)) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mapNodeId");
    }
    nodes.push(node);
    nodesById.set(node.mapNodeId, node);
  }

  for (const node of nodes) {
    if (
      node.parentNodeId !== undefined &&
      !nodesById.has(node.parentNodeId)
    ) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "parentNodeId");
    }
    if (
      node.mergeTargetNodeId !== undefined &&
      !nodesById.has(node.mergeTargetNodeId)
    ) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTargetNodeId");
    }
  }

  assertAcyclic(nodesById, (node) => node.parentNodeId);
  assertAcyclic(nodesById, (node) => node.mergeTargetNodeId);
  return Object.freeze(nodes);
}

export const validateMapNodeGraph = validateMapVersionNodeGraph;
export const validateMapNodeState = validateMapVersionNode;

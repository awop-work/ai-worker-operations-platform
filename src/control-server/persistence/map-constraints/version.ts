import {
  MAP_VERSION_CONFLICT_CODE,
  type MapVersionBaseCheck,
  type MapVersionInput,
  type MapVersionStatus,
  type MapVersionTransition,
} from "./contracts.js";
import {
  assertKnownFields,
  assertSameProjectId,
  fail,
  parseMapVersion,
  requireField,
  requireRecord,
} from "./input.js";

const MAP_VERSION_TRANSITIONS: Readonly<
  Record<MapVersionStatus, readonly MapVersionStatus[]>
> = {
  DRAFT: ["DRAFT", "CURRENT", "STALE", "INVALIDATED"],
  CURRENT: ["CURRENT", "SUPERSEDED", "STALE", "INVALIDATED"],
  SUPERSEDED: ["SUPERSEDED"],
  STALE: ["STALE"],
  INVALIDATED: ["INVALIDATED"],
};

function assertAllowedMapVersionStatusTransition(
  current: MapVersionStatus,
  next: MapVersionStatus,
): void {
  if (!MAP_VERSION_TRANSITIONS[current].includes(next)) {
    return fail(MAP_VERSION_CONFLICT_CODE, "status");
  }
}

/**
 * Validate an append or status transition without conflating map history's
 * versionNumber with a record's optimistic-lock version.
 */
export function validateMapVersionTransition(
  context: unknown,
  value: unknown,
): MapVersionTransition {
  const record = requireRecord(value);
  assertKnownFields(record, ["current", "next"]);
  const current = parseMapVersion(context, requireField(record, "current"));
  const next = parseMapVersion(context, requireField(record, "next"));

  assertSameProjectId(context, current.projectId, next.projectId, "projectId");
  if (
    current.repositoryId !== next.repositoryId ||
    current.mapKind !== next.mapKind
  ) {
    return fail(MAP_VERSION_CONFLICT_CODE);
  }
  assertAllowedMapVersionStatusTransition(current.status, next.status);

  if (current.mapVersionId === next.mapVersionId) {
    if (current.versionNumber !== next.versionNumber) {
      return fail(MAP_VERSION_CONFLICT_CODE, "versionNumber");
    }

    if (
      current.version === undefined ||
      next.version === undefined ||
      next.version !== current.version + 1
    ) {
      return fail(MAP_VERSION_CONFLICT_CODE, "version");
    }
  } else if (next.versionNumber !== current.versionNumber + 1) {
    return fail(MAP_VERSION_CONFLICT_CODE, "versionNumber");
  }

  return Object.freeze({ current, next });
}

export const assertMapVersionTransition = validateMapVersionTransition;

/**
 * A Change Set may only use the current, exact MapVersion as its base.  A
 * mismatch uses the same safe result for stale, future, missing, and foreign
 * versions.
 */
export function assertMapVersionBase(
  context: unknown,
  baseValue: unknown,
  currentValue: unknown,
): MapVersionBaseCheck {
  const base = parseMapVersion(context, baseValue);
  const current = parseMapVersion(context, currentValue);

  if (
    base.status !== "CURRENT" ||
    current.status !== "CURRENT" ||
    base.mapVersionId !== current.mapVersionId ||
    base.versionNumber !== current.versionNumber ||
    base.repositoryId !== current.repositoryId ||
    base.mapKind !== current.mapKind ||
    base.baseCommitSha !== current.baseCommitSha ||
    base.version === undefined ||
    current.version === undefined ||
    base.version !== current.version
  ) {
    return fail(MAP_VERSION_CONFLICT_CODE);
  }

  return Object.freeze({
    base,
    current,
  });
}

export const assertCurrentMapVersion = assertMapVersionBase;

/** Validate a complete Repository-bound MapVersion record. */
export function validateMapVersion(
  context: unknown,
  value: unknown,
): MapVersionInput {
  return parseMapVersion(context, value);
}

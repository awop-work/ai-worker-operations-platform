import type {
  ConflictInput,
  ConflictTaskImpact,
} from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";

export const CONFLICT_PHYSICAL_OVERLAP_CODE = "CONFLICT" as const;
export const CONFLICT_PHYSICAL_NO_OVERLAP_CODE = "NO_CONFLICT" as const;
export const NEEDS_PHYSICAL_REVIEW_CODE = "NEEDS_REVIEW" as const;

export type ConflictPhysicalOverlapDecision =
  | typeof CONFLICT_PHYSICAL_OVERLAP_CODE
  | typeof CONFLICT_PHYSICAL_NO_OVERLAP_CODE
  | typeof NEEDS_PHYSICAL_REVIEW_CODE;

export type ConflictPhysicalTargetKind = "FILE" | "NODE";

export type ConflictPhysicalOverlap = Readonly<{
  leftTaskId: string;
  rightTaskId: string;
  repositoryId: string;
  targetKind: ConflictPhysicalTargetKind;
  targetId: string;
  leftAccessMode: "READ" | "WRITE";
  rightAccessMode: "READ" | "WRITE";
  leftOperation?: string;
  rightOperation?: string;
}>;

export type ConflictPhysicalUnknownReason =
  | "CANONICAL_TARGET_UNKNOWN"
  | "NO_IMPACT_FOR_SCOPE"
  | "FILE_ACCESS_MODE_UNKNOWN";

export type ConflictPhysicalScopeEvidence = Readonly<{
  taskId: string;
  repositoryId: string;
  targetKind: ConflictPhysicalTargetKind;
  targetId: string;
  reason: ConflictPhysicalUnknownReason;
}>;

export type ConflictPhysicalOverlapResult = Readonly<{
  decision: ConflictPhysicalOverlapDecision;
  conflicts: readonly ConflictPhysicalOverlap[];
  evidence: readonly ConflictPhysicalScopeEvidence[];
  unknown: boolean;
}>;

type PhysicalTarget = Readonly<{
  taskId: string;
  repositoryId: string;
  targetKind: ConflictPhysicalTargetKind;
  targetId: string;
  accessMode: "READ" | "WRITE";
  operation?: string;
  impactId?: string;
}>;

type PhysicalOverlapInput = ConflictInput | ConflictSnapshot;

const NO_CONFLICT_RESULT: ConflictPhysicalOverlapResult = Object.freeze({
  decision: CONFLICT_PHYSICAL_NO_OVERLAP_CODE,
  conflicts: Object.freeze([]),
  evidence: Object.freeze([]),
  unknown: false,
});

function normalizePath(path: string): string {
  const segments: string[] = [];
  for (const segment of path.replaceAll("\\", "/").split("/")) {
    if (segment.length === 0 || segment === ".") continue;
    if (segment === "..") {
      if (segments.length > 0) segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return segments.join("/");
}

function filePathsOverlap(left: string, right: string): boolean {
  if (left === "*" || right === "*") return true;
  const normalizedLeft = normalizePath(left);
  const normalizedRight = normalizePath(right);
  return (
    normalizedLeft === normalizedRight ||
    normalizedLeft.startsWith(`${normalizedRight}/`) ||
    normalizedRight.startsWith(`${normalizedLeft}/`)
  );
}

function nodeTargets(input: ConflictInput): readonly PhysicalTarget[] {
  return input.taskImpacts.map((impact) => impactTarget(impact));
}

function impactTarget(
  impact: ConflictTaskImpact,
): PhysicalTarget {
  return Object.freeze({
    taskId: impact.taskId,
    repositoryId: impact.repositoryId,
    targetKind: "NODE",
    targetId: impact.mapNodeId,
    accessMode: impact.accessMode,
    operation: impact.operation,
    impactId: impact.taskImpactId,
  });
}

function hasCanonicalTarget(impact: ConflictTaskImpact): boolean {
  return impact.mapKind !== undefined &&
    impact.nodeKind !== undefined &&
    impact.identityKey !== undefined;
}

function canonicalFilePath(impact: ConflictTaskImpact): string | undefined {
  if (
    impact.mapKind !== "REPOSITORY_CODE_GRAPH" ||
    impact.nodeKind !== "FILE" ||
    impact.identityKey === undefined
  ) {
    return undefined;
  }

  const path = impact.identityKey.startsWith("file:")
    ? impact.identityKey.slice("file:".length)
    : impact.identityKey.includes(":")
      ? ""
      : impact.identityKey;
  const normalizedPath = normalizePath(path);
  return normalizedPath.length === 0 || normalizedPath === "*"
    ? undefined
    : normalizedPath;
}

function targetKey(target: PhysicalTarget): string {
  return [
    target.taskId,
    target.repositoryId,
    target.targetKind,
    target.targetId,
    target.accessMode,
    target.operation ?? "",
    target.impactId ?? "",
  ].join("\u0000");
}

function unknownEvidenceKey(evidence: ConflictPhysicalScopeEvidence): string {
  return [
    evidence.taskId,
    evidence.repositoryId,
    evidence.targetKind,
    evidence.targetId,
    evidence.reason,
  ].join("\u0000");
}

function unknownEvidence(
  input: ConflictInput,
): readonly ConflictPhysicalScopeEvidence[] {
  const evidence = new Map<string, ConflictPhysicalScopeEvidence>();
  const add = (item: ConflictPhysicalScopeEvidence): void => {
    evidence.set(unknownEvidenceKey(item), Object.freeze(item));
  };

  for (const impact of input.taskImpacts) {
    if (!hasCanonicalTarget(impact)) {
      add({
        taskId: impact.taskId,
        repositoryId: impact.repositoryId,
        targetKind: "NODE",
        targetId: impact.mapNodeId,
        reason: "CANONICAL_TARGET_UNKNOWN",
      });
    }
  }

  const primaryTaskId = input.taskContractVersion.taskId;
  const scopesByRepository = new Map(
    input.analysisScopes.map((scope) => [scope.repositoryId, scope]),
  );
  const repositoryIds = new Set(input.repositories.map((repository) => repository.repositoryId));

  for (const repositoryId of repositoryIds) {
    if (!scopesByRepository.has(repositoryId)) {
      add({
        taskId: primaryTaskId,
        repositoryId,
        targetKind: "FILE",
        targetId: "*",
        reason: "FILE_ACCESS_MODE_UNKNOWN",
      });
    }
  }

  for (const scope of input.analysisScopes) {
    const primaryImpacts = input.taskImpacts.filter(
      (impact) =>
        impact.taskId === primaryTaskId &&
        impact.repositoryId === scope.repositoryId,
    );
    const primaryFileImpacts = primaryImpacts.filter(
      (impact) => canonicalFilePath(impact) !== undefined,
    );
    const broadScope = scope.kind === "REPOSITORY" || scope.paths.includes("*");

    if (scope.paths.length === 0) {
      add({
        taskId: primaryTaskId,
        repositoryId: scope.repositoryId,
        targetKind: "FILE",
        targetId: "*",
        reason: "FILE_ACCESS_MODE_UNKNOWN",
      });
      continue;
    }

    for (const path of scope.paths) {
      const targetId = path === "*" ? "*" : normalizePath(path);
      const matchingFileImpact = primaryFileImpacts.some((impact) => {
        const canonicalPath = canonicalFilePath(impact);
        // A parent scope is not fully covered by one of its child impacts.
        // The current input contract has no complete-coverage assertion, so
        // only an exact canonical File path can establish the access mode.
        return canonicalPath !== undefined && canonicalPath === targetId;
      });
      if (!matchingFileImpact || broadScope) {
        add({
          taskId: primaryTaskId,
          repositoryId: scope.repositoryId,
          targetKind: "FILE",
          targetId,
          reason: primaryImpacts.length === 0
            ? "NO_IMPACT_FOR_SCOPE"
            : "FILE_ACCESS_MODE_UNKNOWN",
        });
      }
    }
  }

  return Object.freeze(
    [...evidence.values()].sort((left, right) =>
      unknownEvidenceKey(left).localeCompare(unknownEvidenceKey(right)),
    ),
  );
}

function fileTargets(input: ConflictInput): readonly PhysicalTarget[] {
  const targets = new Map<string, PhysicalTarget>();
  for (const impact of input.taskImpacts) {
    const targetId = canonicalFilePath(impact);
    if (targetId === undefined) continue;
    const target = Object.freeze({
      taskId: impact.taskId,
      repositoryId: impact.repositoryId,
      targetKind: "FILE" as const,
      targetId,
      accessMode: impact.accessMode,
      operation: impact.operation,
      impactId: impact.taskImpactId,
    });
    targets.set(targetKey(target), target);
  }
  return Object.freeze([...targets.values()]);
}

function targets(input: ConflictInput): readonly PhysicalTarget[] {
  return Object.freeze([...nodeTargets(input), ...fileTargets(input)]);
}

function targetsOverlap(left: PhysicalTarget, right: PhysicalTarget): boolean {
  if (
    left.repositoryId !== right.repositoryId ||
    left.targetKind !== right.targetKind
  ) {
    return false;
  }
  return left.targetKind === "FILE"
    ? filePathsOverlap(left.targetId, right.targetId)
    : left.targetId === right.targetId;
}

function isWriteConflict(
  left: PhysicalTarget,
  right: PhysicalTarget,
): boolean {
  return left.accessMode === "WRITE" || right.accessMode === "WRITE";
}

function compareOverlap(left: PhysicalTarget, right: PhysicalTarget): number {
  const leftKey = [
    left.taskId,
    left.repositoryId,
    left.targetKind,
    left.targetId,
    left.impactId ?? "",
    left.operation ?? "",
    left.accessMode,
  ].join("\u0000");
  const rightKey = [
    right.taskId,
    right.repositoryId,
    right.targetKind,
    right.targetId,
    right.impactId ?? "",
    right.operation ?? "",
    right.accessMode,
  ].join("\u0000");
  return leftKey.localeCompare(rightKey);
}

function compareConflict(
  left: ConflictPhysicalOverlap,
  right: ConflictPhysicalOverlap,
): number {
  return [
    left.leftTaskId,
    left.rightTaskId,
    left.repositoryId,
    left.targetKind,
    left.targetId,
    left.leftAccessMode,
    left.rightAccessMode,
    left.leftOperation ?? "",
    left.rightOperation ?? "",
  ].join("\u0000").localeCompare([
    right.leftTaskId,
    right.rightTaskId,
    right.repositoryId,
    right.targetKind,
    right.targetId,
    right.leftAccessMode,
    right.rightAccessMode,
    right.leftOperation ?? "",
    right.rightOperation ?? "",
  ].join("\u0000"));
}

function compareUnknownEvidence(
  left: ConflictPhysicalScopeEvidence,
  right: ConflictPhysicalScopeEvidence,
): number {
  return unknownEvidenceKey(left).localeCompare(unknownEvidenceKey(right));
}

function conflictEvidence(
  left: PhysicalTarget,
  right: PhysicalTarget,
): ConflictPhysicalOverlap {
  return Object.freeze({
    leftTaskId: left.taskId,
    rightTaskId: right.taskId,
    repositoryId: left.repositoryId,
    targetKind: left.targetKind,
    targetId: left.targetId,
    leftAccessMode: left.accessMode,
    rightAccessMode: right.accessMode,
    ...(left.operation === undefined ? {} : { leftOperation: left.operation }),
    ...(right.operation === undefined ? {} : { rightOperation: right.operation }),
  });
}

/**
 * Compare the physical targets captured by two already-validated snapshots.
 * READ/READ is compatible; every overlapping pair containing WRITE is a
 * conflict.  Semantic relationships are deliberately outside this function.
 */
export function evaluatePhysicalOverlap(
  left: PhysicalOverlapInput,
  right: PhysicalOverlapInput,
): ConflictPhysicalOverlapResult {
  const leftInput = "input" in left ? left.input : left;
  const rightInput = "input" in right ? right.input : right;
  if (leftInput.projectId !== rightInput.projectId) return NO_CONFLICT_RESULT;

  const leftTargets = [...targets(leftInput)].sort(compareOverlap);
  const rightTargets = [...targets(rightInput)].sort(compareOverlap);
  const unresolved = [
    ...unknownEvidence(leftInput),
    ...unknownEvidence(rightInput),
  ].sort(compareUnknownEvidence);
  const conflicts: ConflictPhysicalOverlap[] = [];

  for (const leftTarget of leftTargets) {
    for (const rightTarget of rightTargets) {
      if (!targetsOverlap(leftTarget, rightTarget)) continue;
      if (!isWriteConflict(leftTarget, rightTarget)) continue;
      const [first, second] = compareOverlap(leftTarget, rightTarget) <= 0
        ? [leftTarget, rightTarget]
        : [rightTarget, leftTarget];
      conflicts.push(conflictEvidence(first, second));
    }
  }

  if (conflicts.length === 0 && unresolved.length === 0) return NO_CONFLICT_RESULT;
  conflicts.sort(compareConflict);
  return Object.freeze({
    decision: conflicts.length > 0
      ? CONFLICT_PHYSICAL_OVERLAP_CODE
      : NEEDS_PHYSICAL_REVIEW_CODE,
    conflicts: Object.freeze(conflicts),
    evidence: Object.freeze(unresolved),
    unknown: unresolved.length > 0,
  });
}

export const comparePhysicalOverlap = evaluatePhysicalOverlap;

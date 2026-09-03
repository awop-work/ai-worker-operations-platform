import type {
  ConflictInput,
  ConflictTaskImpact,
} from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";

export const CONFLICT_PHYSICAL_OVERLAP_CODE = "CONFLICT" as const;
export const CONFLICT_PHYSICAL_NO_OVERLAP_CODE = "NO_CONFLICT" as const;

export type ConflictPhysicalOverlapDecision =
  | typeof CONFLICT_PHYSICAL_OVERLAP_CODE
  | typeof CONFLICT_PHYSICAL_NO_OVERLAP_CODE;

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

export type ConflictPhysicalOverlapResult = Readonly<{
  decision: ConflictPhysicalOverlapDecision;
  conflicts: readonly ConflictPhysicalOverlap[];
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

function accessModeForRepository(
  input: ConflictInput,
  repositoryId: string,
): "READ" | "WRITE" | undefined {
  const impacts = input.taskImpacts.filter(
    (impact) => impact.repositoryId === repositoryId,
  );
  if (impacts.some((impact) => impact.accessMode === "WRITE")) return "WRITE";
  return impacts.length > 0 ? "READ" : undefined;
}

function nodeTargets(input: ConflictInput): readonly PhysicalTarget[] {
  return input.taskImpacts.map((impact) => impactTarget(input, impact));
}

function impactTarget(
  input: ConflictInput,
  impact: ConflictTaskImpact,
): PhysicalTarget {
  return Object.freeze({
    taskId: input.taskContractVersion.taskId,
    repositoryId: impact.repositoryId,
    targetKind: "NODE",
    targetId: impact.mapNodeId,
    accessMode: impact.accessMode,
    operation: impact.operation,
    impactId: impact.taskImpactId,
  });
}

function fileTargets(input: ConflictInput): readonly PhysicalTarget[] {
  const targets: PhysicalTarget[] = [];
  for (const scope of input.analysisScopes) {
    const accessMode = accessModeForRepository(input, scope.repositoryId);
    if (accessMode === undefined) continue;
    for (const path of scope.paths) {
      targets.push(Object.freeze({
        taskId: input.taskContractVersion.taskId,
        repositoryId: scope.repositoryId,
        targetKind: "FILE",
        targetId: path === "*" ? "*" : normalizePath(path),
        accessMode,
      }));
    }
  }
  return Object.freeze(targets);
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

  if (conflicts.length === 0) return NO_CONFLICT_RESULT;
  conflicts.sort(compareConflict);
  return Object.freeze({
    decision: CONFLICT_PHYSICAL_OVERLAP_CODE,
    conflicts: Object.freeze(conflicts),
  });
}

export const comparePhysicalOverlap = evaluatePhysicalOverlap;

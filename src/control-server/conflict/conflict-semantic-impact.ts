import {
  evaluatePhysicalOverlap,
  type ConflictPhysicalOverlapDecision,
} from "@/src/control-server/conflict/conflict-physical-overlap.js";
import type {
  ConflictInput,
  ConflictTaskImpact,
} from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";

export const CONFLICT_SEMANTIC_CODE = "CONFLICT" as const;
export const NO_CONFLICT_SEMANTIC_CODE = "NO_CONFLICT" as const;
export const NEEDS_SEMANTIC_REVIEW_CODE = "NEEDS_REVIEW" as const;

export type ConflictSemanticDecision =
  | typeof CONFLICT_SEMANTIC_CODE
  | typeof NO_CONFLICT_SEMANTIC_CODE
  | typeof NEEDS_SEMANTIC_REVIEW_CODE;

export type ConflictSemanticKind = "API" | "DATA" | "FEATURE" | "USE_CASE";

export type ConflictSemanticEvidence = Readonly<{
  leftTaskId: string;
  rightTaskId: string;
  leftRepositoryId: string;
  rightRepositoryId: string;
  kind: ConflictSemanticKind;
  semanticId: string;
  leftAccessMode: "READ" | "WRITE";
  rightAccessMode: "READ" | "WRITE";
  relation: "COMPATIBLE_SAME_CONTRACT" | "INCOMPATIBLE_CONTRACT";
}>;

export type ConflictSemanticImpactResult = Readonly<{
  decision: ConflictSemanticDecision;
  conflicts: readonly ConflictSemanticEvidence[];
  evidence: readonly ConflictSemanticEvidence[];
  unknown: boolean;
  physicalDecision: ConflictPhysicalOverlapDecision;
}>;

type SemanticDescriptor = Readonly<{
  kind: ConflictSemanticKind;
  semanticId: string;
  stateFingerprint?: string;
  stateKnown: boolean;
}>;

type SemanticOperation = "ADD" | "MODIFY" | "DELETE";

type SemanticTransition = Readonly<{
  impact: ConflictTaskImpact;
  operation: SemanticOperation | undefined;
  kind: ConflictSemanticKind;
  semanticId: string;
  before?: SemanticDescriptor;
  after?: SemanticDescriptor;
}>;

type SemanticObservation = Readonly<{
  impact: ConflictTaskImpact;
  transitions: readonly SemanticTransition[];
  hasSemanticField: boolean;
  hasInvalidSemanticField: boolean;
  hasUncertainTransition: boolean;
}>;

type SemanticInput = ConflictInput | ConflictSnapshot;

const NO_CONFLICT_RESULT: ConflictSemanticImpactResult = Object.freeze({
  decision: NO_CONFLICT_SEMANTIC_CODE,
  conflicts: Object.freeze([]),
  evidence: Object.freeze([]),
  unknown: false,
  physicalDecision: "NO_CONFLICT",
});

const SEMANTIC_FIELD_NAMES = ["semantic", "semanticImpact"] as const;
const SEMANTIC_KIND_NAMES: Readonly<Record<string, ConflictSemanticKind>> = {
  api: "API",
  apicontract: "API",
  data: "DATA",
  datamodel: "DATA",
  feature: "FEATURE",
  functionality: "FEATURE",
  usecase: "USE_CASE",
};
const IDENTITY_FIELD_NAMES = [
  "identity",
  "identityKey",
  "semanticId",
  "key",
  "id",
  "contract",
  "model",
  "feature",
  "useCase",
] as const;
const STATE_FIELD_NAMES = ["state", "value", "schema", "signature"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function canonicalize(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item)).join(",")}]`;
  }
  if (!isRecord(value)) return JSON.stringify(value) ?? "undefined";
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`)
    .join(",")}}`;
}

function normalizedName(value: string): string {
  return value.replace(/[\s_-]/gu, "").toLowerCase();
}

function kindFor(value: unknown): ConflictSemanticKind | undefined {
  return typeof value === "string"
    ? SEMANTIC_KIND_NAMES[normalizedName(value)]
    : undefined;
}

function stringField(
  record: Record<string, unknown>,
  names: readonly string[],
): string | undefined {
  for (const name of names) {
    const value = record[name];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

function stateField(record: Record<string, unknown>): {
  present: boolean;
  value: unknown;
} {
  for (const field of STATE_FIELD_NAMES) {
    if (Object.prototype.hasOwnProperty.call(record, field)) {
      return { present: true, value: record[field] };
    }
  }
  return { present: false, value: undefined };
}

function withoutDescriptorFields(
  record: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const remaining = Object.fromEntries(
    Object.entries(record).filter(
      ([key]) =>
        ![
          ...IDENTITY_FIELD_NAMES,
          ...STATE_FIELD_NAMES,
          "kind",
          "type",
          "category",
        ].includes(key),
    ),
  );
  return Object.keys(remaining).length === 0 ? undefined : remaining;
}

function descriptorFromRecord(
  value: unknown,
  impliedKind?: ConflictSemanticKind,
): SemanticDescriptor | undefined {
  if (!isRecord(value)) return undefined;
  const kind =
    impliedKind ?? kindFor(value.kind ?? value.type ?? value.category);
  const semanticId = stringField(value, IDENTITY_FIELD_NAMES);
  if (kind === undefined || semanticId === undefined) return undefined;

  const explicitState = stateField(value);
  const state = explicitState.present
    ? explicitState.value
    : withoutDescriptorFields(value);
  return Object.freeze({
    kind,
    semanticId,
    ...(state === undefined ? {} : { stateFingerprint: canonicalize(state) }),
    stateKnown: state !== undefined,
  });
}

function descriptorFromValue(
  value: unknown,
  impliedKind?: ConflictSemanticKind,
): SemanticDescriptor | undefined {
  if (typeof value !== "string" || impliedKind === undefined || value.length === 0) {
    return undefined;
  }
  return Object.freeze({ kind: impliedKind, semanticId: value, stateKnown: false });
}

function descriptorSortKey(descriptor: SemanticDescriptor): string {
  return [
    descriptor.kind,
    descriptor.semanticId,
    descriptor.stateFingerprint ?? "",
    descriptor.stateKnown ? "1" : "0",
  ].join("\u0000");
}

function descriptorsFromValue(
  value: unknown,
  impliedKind?: ConflictSemanticKind,
): readonly SemanticDescriptor[] {
  const descriptors: SemanticDescriptor[] = [];
  if (Array.isArray(value)) {
    for (const item of value) descriptors.push(...descriptorsFromValue(item, impliedKind));
  } else {
    const scalar = descriptorFromValue(value, impliedKind);
    if (scalar !== undefined) descriptors.push(scalar);
    else if (isRecord(value)) {
      const direct = descriptorFromRecord(value, impliedKind);
      if (direct !== undefined) descriptors.push(direct);
      else {
        for (const [key, nested] of Object.entries(value)) {
          const kind = SEMANTIC_KIND_NAMES[normalizedName(key)];
          if (kind !== undefined) descriptors.push(...descriptorsFromValue(nested, kind));
        }
      }
    }
  }
  return Object.freeze(descriptors.sort((left, right) =>
    descriptorSortKey(left).localeCompare(descriptorSortKey(right)),
  ));
}

function semanticValue(state: unknown): {
  present: boolean;
  invalid: boolean;
  descriptors: readonly SemanticDescriptor[];
} {
  if (!isRecord(state)) {
    return { present: false, invalid: false, descriptors: Object.freeze([]) };
  }
  for (const field of SEMANTIC_FIELD_NAMES) {
    if (!Object.prototype.hasOwnProperty.call(state, field)) continue;
    const value = state[field];
    const descriptors = descriptorsFromValue(value);
    return { present: true, invalid: descriptors.length === 0, descriptors };
  }
  const direct = descriptorFromRecord(state);
  return {
    present: direct !== undefined,
    invalid: false,
    descriptors: direct === undefined ? Object.freeze([]) : Object.freeze([direct]),
  };
}

function semanticOperation(value: string): SemanticOperation | undefined {
  const operation = value.toUpperCase();
  return operation === "ADD" || operation === "MODIFY" || operation === "DELETE"
    ? operation
    : undefined;
}

function descriptorMap(
  descriptors: readonly SemanticDescriptor[],
): { map: ReadonlyMap<string, SemanticDescriptor>; duplicate: boolean } {
  const map = new Map<string, SemanticDescriptor>();
  let duplicate = false;
  for (const descriptor of descriptors) {
    const key = semanticKey(descriptor);
    if (map.has(key)) duplicate = true;
    map.set(key, descriptor);
  }
  return { map, duplicate };
}

function transitionSortKey(transition: SemanticTransition): string {
  return [
    transition.impact.taskId,
    transition.impact.repositoryId,
    transition.impact.taskImpactId,
    transition.kind,
    transition.semanticId,
    transition.operation ?? "",
    transition.before?.stateFingerprint ?? "",
    transition.before?.stateKnown ? "1" : "0",
    transition.after?.stateFingerprint ?? "",
    transition.after?.stateKnown ? "1" : "0",
  ].join("\u0000");
}

function readSemantics(impact: ConflictTaskImpact): SemanticObservation {
  const before = semanticValue(impact.beforeState);
  const after = semanticValue(impact.afterState);
  const operation = semanticOperation(impact.operation);
  const beforeDescriptors = descriptorMap(before.descriptors);
  const afterDescriptors = descriptorMap(after.descriptors);
  const keys = [...new Set([
    ...beforeDescriptors.map.keys(),
    ...afterDescriptors.map.keys(),
  ])].sort();
  const transitions = keys.map((key) => {
    const beforeDescriptor = beforeDescriptors.map.get(key);
    const afterDescriptor = afterDescriptors.map.get(key);
    const descriptor = afterDescriptor ?? beforeDescriptor;
    if (descriptor === undefined) throw new Error("semantic descriptor key disappeared");
    return Object.freeze({
      impact,
      operation,
      kind: descriptor.kind,
      semanticId: descriptor.semanticId,
      ...(beforeDescriptor === undefined ? {} : { before: beforeDescriptor }),
      ...(afterDescriptor === undefined ? {} : { after: afterDescriptor }),
    });
  });
  const uncertainByOperation = keys.some((key) => {
    const hasBefore = beforeDescriptors.map.has(key);
    const hasAfter = afterDescriptors.map.has(key);
    if (operation === "ADD") return !hasAfter || hasBefore;
    if (operation === "DELETE") return !hasBefore || hasAfter;
    if (operation === "MODIFY") return !hasBefore || !hasAfter;
    return true;
  });
  const unknownWriteState = transitions.some((transition) => {
    if (impact.accessMode !== "WRITE") return false;
    if (operation === "ADD") return transition.after?.stateKnown !== true;
    if (operation === "DELETE") return transition.before?.stateKnown !== true;
    if (operation === "MODIFY") {
      return transition.before?.stateKnown !== true || transition.after?.stateKnown !== true;
    }
    return true;
  });
  return Object.freeze({
    impact,
    transitions: Object.freeze(transitions.sort((left, right) =>
      transitionSortKey(left).localeCompare(transitionSortKey(right)),
    )),
    hasSemanticField: before.present || after.present,
    hasInvalidSemanticField: before.invalid || after.invalid,
    hasUncertainTransition:
      beforeDescriptors.duplicate ||
      afterDescriptors.duplicate ||
      uncertainByOperation ||
      unknownWriteState,
  });
}

function semanticKey(descriptor: SemanticDescriptor): string {
  return `${descriptor.kind}\u0000${descriptor.semanticId}`;
}

function impactSortKey(impact: ConflictTaskImpact): string {
  return [
    impact.taskId,
    impact.repositoryId,
    impact.taskImpactId,
    impact.mapNodeId,
    impact.accessMode,
    impact.operation,
    canonicalize(impact.beforeState),
    canonicalize(impact.afterState),
  ].join("\u0000");
}

function inputValue(value: SemanticInput): ConflictInput {
  return "input" in value ? value.input : value;
}

function targetImpacts(input: ConflictInput): readonly ConflictTaskImpact[] {
  const taskId = input.taskContractVersion.taskId;
  return input.taskImpacts.filter((impact) => impact.taskId === taskId);
}

function compareEvidence(
  left: ConflictSemanticEvidence,
  right: ConflictSemanticEvidence,
): number {
  return [
    left.leftTaskId,
    left.rightTaskId,
    left.leftRepositoryId,
    left.rightRepositoryId,
    left.kind,
    left.semanticId,
    left.leftAccessMode,
    left.rightAccessMode,
    left.relation,
  ].join("\u0000").localeCompare([
    right.leftTaskId,
    right.rightTaskId,
    right.leftRepositoryId,
    right.rightRepositoryId,
    right.kind,
    right.semanticId,
    right.leftAccessMode,
    right.rightAccessMode,
    right.relation,
  ].join("\u0000"));
}

function targetSortKey(target: SemanticTransition): string {
  return [
    target.impact.taskId,
    target.impact.repositoryId,
    target.impact.taskImpactId,
    target.impact.accessMode,
    target.kind,
    target.semanticId,
    target.operation ?? "",
    target.before?.stateFingerprint ?? "",
    target.before?.stateKnown ? "1" : "0",
    target.after?.stateFingerprint ?? "",
    target.after?.stateKnown ? "1" : "0",
  ].join("\u0000");
}

function evidence(
  left: SemanticTransition,
  right: SemanticTransition,
  relation: ConflictSemanticEvidence["relation"],
): ConflictSemanticEvidence {
  const [first, second] = targetSortKey(left) <= targetSortKey(right)
    ? [left, right]
    : [right, left];
  return Object.freeze({
    leftTaskId: first.impact.taskId,
    rightTaskId: second.impact.taskId,
    leftRepositoryId: first.impact.repositoryId,
    rightRepositoryId: second.impact.repositoryId,
    kind: first.kind,
    semanticId: first.semanticId,
    leftAccessMode: first.impact.accessMode,
    rightAccessMode: second.impact.accessMode,
    relation,
  });
}

type TransitionComparison = "COMPATIBLE" | "INCOMPATIBLE" | "UNKNOWN";

function descriptorStateComparison(
  left: SemanticDescriptor | undefined,
  right: SemanticDescriptor | undefined,
): TransitionComparison {
  if (left === undefined || right === undefined) {
    return left === right ? "COMPATIBLE" : "INCOMPATIBLE";
  }
  if (!left.stateKnown || !right.stateKnown) return "UNKNOWN";
  return left.stateFingerprint === right.stateFingerprint
    ? "COMPATIBLE"
    : "INCOMPATIBLE";
}

function compareTransitions(
  left: SemanticTransition,
  right: SemanticTransition,
): TransitionComparison {
  if (left.operation === undefined || right.operation === undefined) return "UNKNOWN";
  if (left.operation !== right.operation) return "INCOMPATIBLE";
  const before = descriptorStateComparison(left.before, right.before);
  const after = descriptorStateComparison(left.after, right.after);
  if (before === "UNKNOWN" || after === "UNKNOWN") return "UNKNOWN";
  return before === "INCOMPATIBLE" || after === "INCOMPATIBLE"
    ? "INCOMPATIBLE"
    : "COMPATIBLE";
}

/**
 * Compare explicit semantic impact metadata from two validated inputs.
 * Missing or malformed metadata is intentionally routed to NEEDS_REVIEW.
 * All collections and descriptors are canonicalized before comparison so
 * equivalent snapshots produce the same result regardless of input order.
 */
export function evaluateSemanticImpact(
  left: SemanticInput,
  right: SemanticInput,
): ConflictSemanticImpactResult {
  const leftInput = inputValue(left);
  const rightInput = inputValue(right);
  if (leftInput.projectId !== rightInput.projectId) return NO_CONFLICT_RESULT;

  const physicalDecision = evaluatePhysicalOverlap(left, right).decision;
  const leftSemantics = [...targetImpacts(leftInput)]
    .sort((a, b) => impactSortKey(a).localeCompare(impactSortKey(b)))
    .map(readSemantics);
  const rightSemantics = [...targetImpacts(rightInput)]
    .sort((a, b) => impactSortKey(a).localeCompare(impactSortKey(b)))
    .map(readSemantics);
  const leftTransitions = leftSemantics.flatMap((item) => item.transitions);
  const rightTransitions = rightSemantics.flatMap((item) => item.transitions);

  if (
    leftTransitions.length === 0 ||
    rightTransitions.length === 0 ||
    leftSemantics.some((item) => item.hasInvalidSemanticField) ||
    rightSemantics.some((item) => item.hasInvalidSemanticField) ||
    leftSemantics.some((item) => !item.hasSemanticField) ||
    rightSemantics.some((item) => !item.hasSemanticField) ||
    leftSemantics.some((item) => item.hasUncertainTransition) ||
    rightSemantics.some((item) => item.hasUncertainTransition)
  ) {
    return Object.freeze({
      decision: NEEDS_SEMANTIC_REVIEW_CODE,
      conflicts: Object.freeze([]),
      evidence: Object.freeze([]),
      unknown: true,
      physicalDecision,
    });
  }

  const evidenceItems: ConflictSemanticEvidence[] = [];
  const conflicts: ConflictSemanticEvidence[] = [];
  let unknown = false;
  let crossRepositoryCompatibleWrite = false;

  for (const leftTarget of leftTransitions) {
    for (const rightTarget of rightTransitions) {
      if (
        `${leftTarget.kind}\u0000${leftTarget.semanticId}` !==
        `${rightTarget.kind}\u0000${rightTarget.semanticId}`
      ) continue;

      const leftWrite = leftTarget.impact.accessMode === "WRITE";
      const rightWrite = rightTarget.impact.accessMode === "WRITE";
      if (!leftWrite && !rightWrite) {
        evidenceItems.push(evidence(leftTarget, rightTarget, "COMPATIBLE_SAME_CONTRACT"));
        continue;
      }
      if (leftWrite !== rightWrite) {
        const item = evidence(leftTarget, rightTarget, "INCOMPATIBLE_CONTRACT");
        evidenceItems.push(item);
        conflicts.push(item);
        continue;
      }
      const comparison = compareTransitions(leftTarget, rightTarget);
      if (comparison === "COMPATIBLE") {
        evidenceItems.push(evidence(leftTarget, rightTarget, "COMPATIBLE_SAME_CONTRACT"));
        if (leftTarget.impact.repositoryId !== rightTarget.impact.repositoryId) {
          crossRepositoryCompatibleWrite = true;
        }
      } else if (comparison === "INCOMPATIBLE") {
        const item = evidence(leftTarget, rightTarget, "INCOMPATIBLE_CONTRACT");
        evidenceItems.push(item);
        conflicts.push(item);
      } else {
        unknown = true;
      }
    }
  }

  evidenceItems.sort(compareEvidence);
  conflicts.sort(compareEvidence);
  const frozenEvidence = Object.freeze(evidenceItems);
  const frozenConflicts = Object.freeze(conflicts);
  return Object.freeze({
    decision: conflicts.length > 0 || physicalDecision === "CONFLICT"
      ? CONFLICT_SEMANTIC_CODE
      : unknown
        ? NEEDS_SEMANTIC_REVIEW_CODE
        : crossRepositoryCompatibleWrite
          ? NEEDS_SEMANTIC_REVIEW_CODE
          : physicalDecision === "NEEDS_REVIEW"
            ? NEEDS_SEMANTIC_REVIEW_CODE
          : NO_CONFLICT_SEMANTIC_CODE,
    conflicts: frozenConflicts,
    evidence: frozenEvidence,
    unknown: unknown || physicalDecision === "NEEDS_REVIEW",
    physicalDecision,
  });
}

export const compareSemanticImpact = evaluateSemanticImpact;

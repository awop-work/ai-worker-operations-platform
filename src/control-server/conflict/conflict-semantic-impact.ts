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

type EffectiveSemantic = Readonly<{
  impact: ConflictTaskImpact;
  descriptor: SemanticDescriptor;
}>;

type SemanticObservation = Readonly<{
  impact: ConflictTaskImpact;
  before: readonly SemanticDescriptor[];
  after: readonly SemanticDescriptor[];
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

function stateField(record: Record<string, unknown>): unknown {
  for (const field of STATE_FIELD_NAMES) {
    if (Object.prototype.hasOwnProperty.call(record, field)) return record[field];
  }
  return undefined;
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

  const state = stateField(value) ?? withoutDescriptorFields(value);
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
  value: unknown;
  present: boolean;
  invalid: boolean;
} {
  if (!isRecord(state)) return { value: null, present: false, invalid: false };
  for (const field of SEMANTIC_FIELD_NAMES) {
    if (!Object.prototype.hasOwnProperty.call(state, field)) continue;
    const value = state[field];
    const descriptors = descriptorsFromValue(value);
    return { value, present: true, invalid: descriptors.length === 0 };
  }
  const direct = descriptorFromRecord(state);
  return { value: state, present: direct !== undefined, invalid: false };
}

function readSemantics(impact: ConflictTaskImpact): SemanticObservation {
  const before = semanticValue(impact.beforeState);
  const after = semanticValue(impact.afterState);
  const operation = impact.operation.toUpperCase();
  return Object.freeze({
    impact,
    before: descriptorsFromValue(before.value),
    after: descriptorsFromValue(after.value),
    hasSemanticField: before.present || after.present,
    hasInvalidSemanticField: before.invalid || after.invalid,
    hasUncertainTransition:
      (before.present && !after.present && operation !== "DELETE") ||
      (!before.present && after.present && operation !== "ADD"),
  });
}

function semanticKey(descriptor: SemanticDescriptor): string {
  return `${descriptor.kind}\u0000${descriptor.semanticId}`;
}

function effectiveSemantics(
  semantics: SemanticObservation,
): readonly EffectiveSemantic[] {
  const afterByKey = new Map<string, SemanticDescriptor>();
  const beforeByKey = new Map<string, SemanticDescriptor>();
  for (const descriptor of semantics.after) afterByKey.set(semanticKey(descriptor), descriptor);
  for (const descriptor of semantics.before) beforeByKey.set(semanticKey(descriptor), descriptor);
  const keys = [...new Set([...beforeByKey.keys(), ...afterByKey.keys()])].sort();
  return Object.freeze(
    keys.map((key) => {
      const descriptor = afterByKey.get(key) ?? beforeByKey.get(key);
      if (descriptor === undefined) throw new Error("semantic descriptor key disappeared");
      return Object.freeze({ impact: semantics.impact, descriptor });
    }),
  );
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

function targetSortKey(target: EffectiveSemantic): string {
  return [
    target.impact.taskId,
    target.impact.repositoryId,
    target.impact.taskImpactId,
    target.impact.accessMode,
    target.descriptor.kind,
    target.descriptor.semanticId,
    target.descriptor.stateFingerprint ?? "",
    target.descriptor.stateKnown ? "1" : "0",
  ].join("\u0000");
}

function evidence(
  left: EffectiveSemantic,
  right: EffectiveSemantic,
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
    kind: first.descriptor.kind,
    semanticId: first.descriptor.semanticId,
    leftAccessMode: first.impact.accessMode,
    rightAccessMode: second.impact.accessMode,
    relation,
  });
}

function hasAddDeletePair(left: EffectiveSemantic, right: EffectiveSemantic): boolean {
  const operations = new Set([
    left.impact.operation.toUpperCase(),
    right.impact.operation.toUpperCase(),
  ]);
  return operations.has("ADD") && operations.has("DELETE");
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
  const leftSemantics = [...leftInput.taskImpacts]
    .sort((a, b) => impactSortKey(a).localeCompare(impactSortKey(b)))
    .map(readSemantics);
  const rightSemantics = [...rightInput.taskImpacts]
    .sort((a, b) => impactSortKey(a).localeCompare(impactSortKey(b)))
    .map(readSemantics);
  const leftEffective = leftSemantics.flatMap(effectiveSemantics);
  const rightEffective = rightSemantics.flatMap(effectiveSemantics);

  if (
    leftEffective.length === 0 ||
    rightEffective.length === 0 ||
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

  for (const leftTarget of leftEffective) {
    for (const rightTarget of rightEffective) {
      if (semanticKey(leftTarget.descriptor) !== semanticKey(rightTarget.descriptor)) continue;

      const leftWrite = leftTarget.impact.accessMode === "WRITE";
      const rightWrite = rightTarget.impact.accessMode === "WRITE";
      if (!leftWrite && !rightWrite) {
        evidenceItems.push(evidence(leftTarget, rightTarget, "COMPATIBLE_SAME_CONTRACT"));
        continue;
      }
      if (
        leftWrite &&
        rightWrite &&
        !hasAddDeletePair(leftTarget, rightTarget) &&
        leftTarget.descriptor.stateKnown &&
        rightTarget.descriptor.stateKnown &&
        leftTarget.descriptor.stateFingerprint === rightTarget.descriptor.stateFingerprint
      ) {
        evidenceItems.push(evidence(leftTarget, rightTarget, "COMPATIBLE_SAME_CONTRACT"));
        continue;
      }
      if (leftWrite !== rightWrite || (leftWrite && rightWrite && hasAddDeletePair(leftTarget, rightTarget))) {
        const item = evidence(leftTarget, rightTarget, "INCOMPATIBLE_CONTRACT");
        evidenceItems.push(item);
        conflicts.push(item);
        continue;
      }
      if (leftWrite && rightWrite && leftTarget.descriptor.stateKnown && rightTarget.descriptor.stateKnown) {
        const item = evidence(leftTarget, rightTarget, "INCOMPATIBLE_CONTRACT");
        evidenceItems.push(item);
        conflicts.push(item);
        continue;
      }
      unknown = true;
    }
  }

  evidenceItems.sort(compareEvidence);
  conflicts.sort(compareEvidence);
  const frozenEvidence = Object.freeze(evidenceItems);
  const frozenConflicts = Object.freeze(conflicts);
  return Object.freeze({
    decision: conflicts.length > 0
      ? CONFLICT_SEMANTIC_CODE
      : unknown
        ? NEEDS_SEMANTIC_REVIEW_CODE
        : NO_CONFLICT_SEMANTIC_CODE,
    conflicts: frozenConflicts,
    evidence: frozenEvidence,
    unknown,
    physicalDecision,
  });
}

export const compareSemanticImpact = evaluateSemanticImpact;

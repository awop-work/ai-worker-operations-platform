import {
  CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE,
  CONFLICT_DECISION_APPLICATION_STALE_CODE,
  isConflictDecisionApplicationResult,
  type ConflictDecisionApplicationResult,
} from "./conflict-decision-application.js";
import type { ConflictDecision, ConflictDecisionResult } from "./conflict-decision.js";

/**
 * The IP-06 boundary consumes this projection instead of implementing any
 * Conflict Engine rules. C1 has already rechecked the Decision and its
 * versioned inputs; this module only translates that result into the
 * eligibility states understood by Task receipt.
 */
export const CONFLICT_ELIGIBILITY_STATES = Object.freeze([
  "ELIGIBLE",
  "WAITING",
  "BLOCKED",
  "RECHECK_REQUIRED",
] as const);

export type ConflictEligibilityState =
  (typeof CONFLICT_ELIGIBILITY_STATES)[number];

export type ConflictEligibilityReasonCode =
  | ConflictDecisionResult
  | typeof CONFLICT_DECISION_APPLICATION_STALE_CODE
  | typeof CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE
  | "DECISION_NOT_APPLICABLE";

type ConflictEligibilityMetadata = Readonly<{
  decision: ConflictDecision;
  decisionResult: ConflictDecisionResult;
  conflictDecisionId: string;
  decisionVersion: number;
  inputSnapshotId: string;
  inputSnapshotHash: string;
  targetNodeIds: readonly string[];
  reason: string;
  releaseCondition: string;
}>;

export type ConflictEligibilityResult =
  | (ConflictEligibilityMetadata &
      Readonly<{
        eligible: true;
        state: "ELIGIBLE";
        reasonCode: "NO_CONFLICT";
        requiresReevaluation: false;
      }>)
  | (ConflictEligibilityMetadata &
      Readonly<{
        eligible: false;
        state: "WAITING";
        reasonCode: "DEPENDENCY" | "WAITING_FOR_TURN";
        requiresReevaluation: false;
      }>)
  | (ConflictEligibilityMetadata &
      Readonly<{
        eligible: false;
        state: "BLOCKED";
        reasonCode:
          | "CONFIRMED_CONFLICT"
          | "NEEDS_HUMAN_DECISION"
          | "DECISION_NOT_APPLICABLE";
        requiresReevaluation: false;
      }>)
  | (ConflictEligibilityMetadata &
      Readonly<{
        eligible: false;
        state: "RECHECK_REQUIRED";
        reasonCode:
          | typeof CONFLICT_DECISION_APPLICATION_STALE_CODE
          | typeof CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE;
        requiresReevaluation: true;
      }>);

function metadata(decision: ConflictDecision): ConflictEligibilityMetadata {
  return Object.freeze({
    decision,
    decisionResult: decision.result,
    conflictDecisionId: decision.conflictDecisionId,
    decisionVersion: decision.version,
    inputSnapshotId: decision.inputSnapshotId,
    inputSnapshotHash: decision.inputSnapshotHash,
    targetNodeIds: decision.targetNodeIds,
    reason: decision.reason,
    releaseCondition: decision.releaseCondition,
  });
}

function waiting(
  decision: ConflictDecision,
  reasonCode: "DEPENDENCY" | "WAITING_FOR_TURN",
): ConflictEligibilityResult {
  return Object.freeze({
    ...metadata(decision),
    eligible: false as const,
    state: "WAITING" as const,
    reasonCode,
    requiresReevaluation: false as const,
  });
}

function blocked(
  decision: ConflictDecision,
  reasonCode:
    | "CONFIRMED_CONFLICT"
    | "NEEDS_HUMAN_DECISION"
    | "DECISION_NOT_APPLICABLE",
): ConflictEligibilityResult {
  return Object.freeze({
    ...metadata(decision),
    eligible: false as const,
    state: "BLOCKED" as const,
    reasonCode,
    requiresReevaluation: false as const,
  });
}

function recheck(
  decision: ConflictDecision,
  reasonCode:
    | typeof CONFLICT_DECISION_APPLICATION_STALE_CODE
    | typeof CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE,
): ConflictEligibilityResult {
  return Object.freeze({
    ...metadata(decision),
    eligible: false as const,
    state: "RECHECK_REQUIRED" as const,
    reasonCode,
    requiresReevaluation: true as const,
  });
}

/**
 * Convert the C1 application result into the side-effect-free IP-06 contract.
 * In particular, no rejected C1 result can become `eligible: true`, and a
 * confirmed conflict remains visible as the explicit reason code.
 */
export function evaluateConflictEligibility(
  application: ConflictDecisionApplicationResult,
): ConflictEligibilityResult {
  if (!isConflictDecisionApplicationResult(application)) {
    throw new TypeError("Conflict Eligibility requires a transaction-bound application result.");
  }
  const decision = application.decision;
  if (application.status === "allowed") {
    return Object.freeze({
      ...metadata(decision),
      eligible: true as const,
      state: "ELIGIBLE" as const,
      reasonCode: "NO_CONFLICT" as const,
      requiresReevaluation: false as const,
    });
  }

  if (application.requiresReevaluation) {
    const reasonCode =
      application.code === CONFLICT_DECISION_APPLICATION_STALE_CODE
        ? CONFLICT_DECISION_APPLICATION_STALE_CODE
        : CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE;
    return recheck(decision, reasonCode);
  }

  switch (decision.result) {
    case "DEPENDENCY":
    case "WAITING_FOR_TURN":
      return waiting(decision, decision.result);
    case "CONFIRMED_CONFLICT":
    case "NEEDS_HUMAN_DECISION":
      return blocked(decision, decision.result);
    case "NO_CONFLICT":
      return blocked(decision, "DECISION_NOT_APPLICABLE");
  }
}

export const projectConflictDecisionToEligibility = evaluateConflictEligibility;

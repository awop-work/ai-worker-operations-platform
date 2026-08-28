import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  requirementCommentPattern,
  utcTimestampPattern,
} from "./contracts.js";
import type { TraceabilityTestCase } from "./contracts.js";
import { extractEvidencePaths } from "./parsers.js";

export function isRepositoryRelativePath(value: unknown): boolean {
  const path = String(value ?? "").trim();
  if (!path || path.includes("\0") || path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path)) {
    return false;
  }
  return !path.split(/[\\/]/).includes("..");
}

export function validateEvidenceDecisionCombination(
  evidenceState: string,
  decision: string,
): string[] {
  const errors: string[] = [];
  if (!/^(PLANNED|PARTIAL|EXECUTED)$/.test(evidenceState)) {
    errors.push(`invalid Evidence State ${evidenceState || "(empty)"}`);
  }
  if (!/^(NOT_ACCEPTED|ACCEPTED)$/.test(decision)) {
    errors.push(`invalid Decision ${decision || "(empty)"}`);
  }
  if (decision === "ACCEPTED" && evidenceState !== "EXECUTED") {
    errors.push("ACCEPTED requires EXECUTED Evidence");
  }
  if (evidenceState !== "EXECUTED" && decision !== "NOT_ACCEPTED") {
    errors.push("pending Evidence must remain NOT_ACCEPTED");
  }
  return errors;
}

export function validateExecutedEvidence(repositoryRoot: string, text: unknown): string[] {
  const rawEvidence = String(text ?? "").trim();
  if (!rawEvidence || rawEvidence === "-") {
    return ["EXECUTED requires a Repository-relative Evidence path"];
  }
  const paths = extractEvidencePaths(rawEvidence);
  if (paths.length === 0) {
    return ["EXECUTED requires a backtick-enclosed Repository-relative Evidence path"];
  }

  const errors: string[] = [];
  for (const path of paths) {
    if (!isRepositoryRelativePath(path)) {
      errors.push(`Evidence path is not Repository-relative: ${path}`);
      continue;
    }
    if (!existsSync(join(repositoryRoot, path))) {
      errors.push(`Evidence path does not exist: ${path}`);
    }
  }
  return errors;
}

function isPlaceholder(value: string): boolean {
  return /^(?:-|TBD|RC-TBD)$/i.test(value.trim());
}

function isDashPlaceholder(value: string): boolean {
  return value.trim() === "-";
}

function isUtcTimestamp(value: string): boolean {
  return utcTimestampPattern.test(value.trim()) && Number.isFinite(Date.parse(value));
}

export function validateTraceabilityTestCase(
  repositoryRoot: string,
  testCase: TraceabilityTestCase,
): string[] {
  const errors = validateEvidenceDecisionCombination(testCase.evidenceState, testCase.decision);
  if (!testCase.releaseCandidate.trim()) {
    errors.push("Release Candidate field is empty");
  }
  if (!testCase.executedAt.trim()) {
    errors.push("Executed At (UTC) field is empty");
  }
  if (!testCase.evidencePath.trim()) {
    errors.push("Evidence Path field is empty");
  }

  if (testCase.evidenceState === "PARTIAL" || testCase.evidenceState === "EXECUTED") {
    if (isPlaceholder(testCase.releaseCandidate)) {
      errors.push(`${testCase.evidenceState} requires a Release Candidate`);
    }
    if (isPlaceholder(testCase.executedAt) || !isUtcTimestamp(testCase.executedAt)) {
      errors.push(`${testCase.evidenceState} requires an RFC3339 UTC Executed At timestamp`);
    }
  }

  if (testCase.evidenceState === "PLANNED") {
    if (!isDashPlaceholder(testCase.releaseCandidate)) {
      errors.push("PLANNED requires Release Candidate to be '-'");
    }
    if (!isDashPlaceholder(testCase.executedAt)) {
      errors.push("PLANNED requires Executed At (UTC) to be '-'");
    }
    if (!isDashPlaceholder(testCase.evidencePath)) {
      errors.push("PLANNED requires Evidence Path to be '-'");
    }
  } else if (testCase.evidenceState === "PARTIAL") {
    const evidencePath = testCase.evidencePath.trim();
    if (evidencePath && evidencePath !== "-") {
      if (isPlaceholder(evidencePath)) {
        errors.push("PARTIAL Evidence Path must be '-' or a Repository-relative Evidence path");
      } else {
        errors.push(...validateExecutedEvidence(repositoryRoot, evidencePath));
      }
    }
  } else if (testCase.evidenceState === "EXECUTED") {
    errors.push(...validateExecutedEvidence(repositoryRoot, testCase.evidencePath));
  } else if (testCase.evidencePath.trim() && !isPlaceholder(testCase.evidencePath)) {
    errors.push(...validateExecutedEvidence(repositoryRoot, testCase.evidencePath));
  }
  return errors;
}

export function validateRequirementSource(
  repositoryRoot: string,
  requirementId: string,
  source: string,
): string[] {
  if (!isRepositoryRelativePath(source)) {
    return [`${requirementId}: Source must be Repository-relative: ${source || "(empty)"}`];
  }
  const sourcePath = join(repositoryRoot, source);
  if (!existsSync(sourcePath)) {
    return [`${requirementId}: missing requirement source ${source}`];
  }
  const contents = readFileSync(sourcePath, "utf8");
  const sourceIds = [...contents.matchAll(requirementCommentPattern)].map(
    (match) => match[1] ?? "",
  );
  if (!sourceIds.includes(requirementId)) {
    return [`${requirementId}: source ${source} is missing its requirement ID comment`];
  }
  return [];
}

import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
  type EligibilityInputVersion,
  type TaskReceiptEligibility,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import type { RunnerSessionId } from "@/src/local-runner/transport-session-contract.js";
import {
  parseProjectId,
  parseRunnerId,
  parseTaskId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/shared/contracts.js";

/**
 * The selected Runner is carried through both future persistence records. The
 * shape mirrors the fields used by the Lease and Execution records without
 * creating either record; their transaction remains AWOP-06-02's boundary.
 */
export type RunnerLeaseBinding = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  runnerSessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
}>;

export type RunnerExecutionBinding = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  runnerSessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
}>;

/** Immutable identity produced after one complete Runner projection passes. */
export type RunnerSelectionBinding = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  runnerSessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
  inputVersion: EligibilityInputVersion;
  lease: RunnerLeaseBinding;
  execution: RunnerExecutionBinding;
}>;

export type RunnerSelectionInput = Readonly<{
  candidates: readonly EligibilityInput[];
}>;

export type RunnerSelectionSelected = Readonly<{
  outcome: "SELECTED";
  selected: true;
  runnerId: RunnerId;
  binding: RunnerSelectionBinding;
  eligibleRunnerIds: readonly RunnerId[];
  candidateRunnerIds: readonly RunnerId[];
}>;

export type RunnerSelectionRejected = Readonly<{
  outcome: "REJECTED";
  selected: false;
  runnerId: null;
  binding: null;
  eligibleRunnerIds: readonly RunnerId[];
  candidateRunnerIds: readonly RunnerId[];
}>;

export type RunnerSelectionResult =
  | RunnerSelectionSelected
  | RunnerSelectionRejected;

/** Result identity accepted from the transport or persistence boundary. */
export type RunnerResultBindingInput = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  restoreGeneration: RestoreGeneration;
}> &
  (
    | Readonly<{ runnerSessionId: RunnerSessionId }>
    | Readonly<{ sessionId: RunnerSessionId }>
  );

const SHARED_VERSION_FIELDS = [
  "membership",
  "permission",
  "task",
  "taskGroup",
  "dependencies",
  "conflictDecision",
  "map",
  "queue",
  "restoreGeneration",
] as const satisfies readonly (keyof EligibilityInputVersion)[];

type ReceiptRequestIdentity = Readonly<{
  projectId: ProjectId;
  actorUserId: string;
  repositoryId: string;
  taskId: TaskId;
}>;

type RunnerCandidate = Readonly<{
  input: EligibilityInput;
  request: ReceiptRequestIdentity;
  runnerId: RunnerId;
}>;

function compareRunnerIds(left: RunnerId, right: RunnerId): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function sortedUniqueRunnerIds(ids: readonly RunnerId[]): readonly RunnerId[] {
  const unique = [...new Set(ids)];
  unique.sort(compareRunnerIds);
  return Object.freeze(unique);
}

function candidateList(
  input: RunnerSelectionInput | readonly EligibilityInput[],
): readonly unknown[] {
  if (Array.isArray(input)) return input;
  try {
    const selection = input as RunnerSelectionInput;
    return Array.isArray(selection.candidates) ? selection.candidates : [];
  } catch {
    return [];
  }
}

function readCandidate(value: unknown): RunnerCandidate | undefined {
  if (typeof value !== "object" || value === null) return undefined;

  try {
    const input = value as EligibilityInput;
    const projectId = parseProjectId(input.projectId);
    const taskId = parseTaskId(input.task.taskId);
    const runnerId = parseRunnerId(input.runner.runnerId);
    if (
      typeof input.actorUserId !== "string" ||
      typeof input.repositoryId !== "string"
    ) {
      return undefined;
    }

    return Object.freeze({
      input,
      request: Object.freeze({
        projectId,
        actorUserId: input.actorUserId,
        repositoryId: input.repositoryId,
        taskId,
      }),
      runnerId,
    });
  } catch {
    return undefined;
  }
}

function sameRequest(
  left: ReceiptRequestIdentity,
  right: ReceiptRequestIdentity,
): boolean {
  return (
    left.projectId === right.projectId &&
    left.actorUserId === right.actorUserId &&
    left.repositoryId === right.repositoryId &&
    left.taskId === right.taskId
  );
}

function sameSharedInputVersion(
  left: EligibilityInputVersion,
  right: EligibilityInputVersion,
): boolean {
  return SHARED_VERSION_FIELDS.every(
    (field) => left[field] === right[field],
  );
}

function evaluateCandidate(
  candidate: RunnerCandidate,
): TaskReceiptEligibility | undefined {
  try {
    return evaluateTaskReceiptEligibility(candidate.input);
  } catch {
    return undefined;
  }
}

function rejected(candidateRunnerIds: readonly RunnerId[]): RunnerSelectionRejected {
  return Object.freeze({
    outcome: "REJECTED" as const,
    selected: false as const,
    runnerId: null,
    binding: null,
    eligibleRunnerIds: Object.freeze([] as RunnerId[]),
    candidateRunnerIds: sortedUniqueRunnerIds(candidateRunnerIds),
  });
}

function createBinding(candidate: RunnerCandidate): RunnerSelectionBinding {
  const { input } = candidate;
  const inputVersion = Object.freeze({ ...input.inputVersion });
  const identity = Object.freeze({
    projectId: candidate.request.projectId,
    repositoryId: candidate.request.repositoryId,
    taskId: candidate.request.taskId,
    runnerId: candidate.runnerId,
    runnerSessionId: input.runner.session.sessionId,
    restoreGeneration: input.runner.session.restoreGeneration,
  });
  const lease = Object.freeze({ ...identity });
  const execution = Object.freeze({ ...identity });

  return Object.freeze({
    ...identity,
    inputVersion,
    lease,
    execution,
  });
}

/**
 * Select one Runner only after evaluating every supplied projection on its
 * own. Candidate order is irrelevant; ties use the smallest Runner ID in
 * lexical code-unit order so selection is stable across callers and retries.
 */
export function selectRunnerForTaskReceipt(
  input: RunnerSelectionInput | readonly EligibilityInput[],
): RunnerSelectionResult {
  const rawCandidates = candidateList(input);
  if (rawCandidates.length === 0) return rejected([]);

  const candidates: RunnerCandidate[] = [];
  let malformedCandidate = false;
  for (const rawCandidate of rawCandidates) {
    const candidate = readCandidate(rawCandidate);
    if (candidate === undefined) {
      malformedCandidate = true;
      continue;
    }
    candidates.push(candidate);
  }

  const candidateRunnerIds = sortedUniqueRunnerIds(
    candidates.map((candidate) => candidate.runnerId),
  );
  if (malformedCandidate || candidates.length !== rawCandidates.length) {
    return rejected(candidateRunnerIds);
  }

  const [first] = candidates;
  if (first === undefined) return rejected(candidateRunnerIds);

  const duplicateRunner =
    new Set(candidates.map((candidate) => candidate.runnerId)).size !==
    candidates.length;
  const sharedContextMismatch = candidates.some(
    (candidate) =>
      !sameRequest(candidate.request, first.request) ||
      !sameSharedInputVersion(
        candidate.input.inputVersion,
        first.input.inputVersion,
      ),
  );
  if (duplicateRunner || sharedContextMismatch) {
    return rejected(candidateRunnerIds);
  }

  const eligibleCandidates = candidates
    .filter((candidate) => evaluateCandidate(candidate)?.eligible === true)
    .sort((left, right) => compareRunnerIds(left.runnerId, right.runnerId));
  const selected = eligibleCandidates[0];
  if (selected === undefined) return rejected(candidateRunnerIds);

  const eligibleRunnerIds = Object.freeze(
    eligibleCandidates.map((candidate) => candidate.runnerId),
  );
  return Object.freeze({
    outcome: "SELECTED" as const,
    selected: true as const,
    runnerId: selected.runnerId,
    binding: createBinding(selected),
    eligibleRunnerIds,
    candidateRunnerIds,
  });
}

function resultSessionId(value: unknown): RunnerSessionId | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  try {
    const record = value as Record<string, unknown>;
    const runnerSessionId = record.runnerSessionId;
    const sessionId = record.sessionId;
    if (
      runnerSessionId !== undefined &&
      sessionId !== undefined &&
      runnerSessionId !== sessionId
    ) {
      return undefined;
    }
    const resolved = runnerSessionId ?? sessionId;
    return typeof resolved === "string" ? resolved : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Verify the full selected identity before applying a Runner command result.
 * Comparing only the User or Project would allow another Runner owned by the
 * same User to update this Task.
 */
export function isRunnerResultBoundToSelection(
  binding: RunnerSelectionBinding,
  result: RunnerResultBindingInput,
): boolean {
  try {
    return (
      result.projectId === binding.projectId &&
      result.repositoryId === binding.repositoryId &&
      result.taskId === binding.taskId &&
      result.runnerId === binding.runnerId &&
      resultSessionId(result) === binding.runnerSessionId &&
      result.restoreGeneration === binding.restoreGeneration
    );
  } catch {
    return false;
  }
}

/** Alias matching the command-result wording used by the receiving boundary. */
export const acceptsRunnerCommandResult = isRunnerResultBoundToSelection;

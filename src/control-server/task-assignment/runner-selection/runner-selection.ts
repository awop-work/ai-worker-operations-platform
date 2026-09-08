import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
  type EligibilityInputVersion,
  type TaskReceiptEligibility,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
// @ts-expect-error TS5097 -- Web build resolves the source .ts module directly.
import type { RunnerSessionId } from "@/src/awop-protocol/runner-transport-contract.ts";
import {
  parseExecutionId,
  parseProjectId,
  parseRunnerId,
  parseRestoreGeneration,
  parseTaskId,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/shared/contracts.js";

type RunnerIdentity = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  runnerSessionId: RunnerSessionId;
  restoreGeneration: RestoreGeneration;
}>;

/**
 * The selected Runner is carried through both future persistence records. The
 * shape mirrors the fields used by the Lease and Execution records without
 * creating either record; their transaction remains AWOP-06-02's boundary.
 */
export type RunnerLeaseBinding = RunnerIdentity;

/** The pre-Execution part of the selected Runner identity. */
export type RunnerExecutionBinding = RunnerIdentity;

/** The identity fixed only after the receipt transaction creates Execution. */
export type RunnerExecutionIdentity = RunnerIdentity & Readonly<{
  executionId: ExecutionId;
}>;

export type RunnerReceiptBinding = RunnerExecutionIdentity;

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
  executionId: ExecutionId;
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

const INPUT_VERSION_FIELDS = [
  "membership",
  "permission",
  "task",
  "taskGroup",
  "dependencies",
  "conflictDecision",
  "map",
  "queue",
  "runner",
  "runnerSession",
  "restoreGeneration",
  "binding",
  "adapter",
  "executionLimits",
  "executionSlots",
] as const satisfies readonly (keyof EligibilityInputVersion)[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s|[\u0000-\u001f\u007f]/u.test(value)
  );
}

function isVersionNumber(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function isInputVersion(value: unknown): value is EligibilityInputVersion {
  if (!isRecord(value)) return false;
  return INPUT_VERSION_FIELDS.every((field) => {
    const fieldValue = value[field];
    return field === "taskGroup"
      ? fieldValue === null || isVersionNumber(fieldValue)
      : isVersionNumber(fieldValue);
  });
}

function identityFrom(value: unknown): RunnerIdentity | undefined {
  if (!isRecord(value)) return undefined;
  try {
    if (!isOpaqueIdentifier(value.repositoryId) || !isOpaqueIdentifier(value.runnerSessionId)) {
      return undefined;
    }
    return {
      projectId: parseProjectId(value.projectId),
      repositoryId: value.repositoryId,
      taskId: parseTaskId(value.taskId),
      runnerId: parseRunnerId(value.runnerId),
      runnerSessionId: value.runnerSessionId,
      restoreGeneration: parseRestoreGeneration(value.restoreGeneration),
    };
  } catch {
    return undefined;
  }
}

function sameIdentity(left: RunnerIdentity, right: RunnerIdentity): boolean {
  return (
    left.projectId === right.projectId &&
    left.repositoryId === right.repositoryId &&
    left.taskId === right.taskId &&
    left.runnerId === right.runnerId &&
    left.runnerSessionId === right.runnerSessionId &&
    left.restoreGeneration === right.restoreGeneration
  );
}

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
  const identity = Object.freeze({
    projectId: candidate.request.projectId,
    repositoryId: candidate.request.repositoryId,
    taskId: candidate.request.taskId,
    runnerId: candidate.runnerId,
    runnerSessionId: input.runner.session.sessionId,
    restoreGeneration: input.runner.session.restoreGeneration,
  });
  return createSelectionBinding(identity, input.inputVersion);
}

function copyInputVersion(
  inputVersion: EligibilityInputVersion,
): EligibilityInputVersion {
  return Object.freeze({
    membership: inputVersion.membership,
    permission: inputVersion.permission,
    task: inputVersion.task,
    taskGroup: inputVersion.taskGroup,
    dependencies: inputVersion.dependencies,
    conflictDecision: inputVersion.conflictDecision,
    map: inputVersion.map,
    queue: inputVersion.queue,
    runner: inputVersion.runner,
    runnerSession: inputVersion.runnerSession,
    restoreGeneration: inputVersion.restoreGeneration,
    binding: inputVersion.binding,
    adapter: inputVersion.adapter,
    executionLimits: inputVersion.executionLimits,
    executionSlots: inputVersion.executionSlots,
  });
}

function createSelectionBinding(
  identity: RunnerIdentity,
  inputVersion: EligibilityInputVersion,
): RunnerSelectionBinding {
  const frozenIdentity = Object.freeze({ ...identity });
  return Object.freeze({
    ...frozenIdentity,
    inputVersion: copyInputVersion(inputVersion),
    lease: Object.freeze({ ...frozenIdentity }),
    execution: Object.freeze({ ...frozenIdentity }),
  });
}

/**
 * Validate the pre-Execution binding before it crosses into persistence. The
 * nested Lease and Execution projections must be exact copies of the same
 * Runner identity; a final identity is deliberately not accepted here.
 */
export function isRunnerSelectionBinding(
  value: unknown,
): value is RunnerSelectionBinding {
  if (!isRecord(value)) return false;
  try {
    if (!isInputVersion(value.inputVersion)) return false;
    if (Object.prototype.hasOwnProperty.call(value, "executionId")) return false;

    const identity = identityFrom(value);
    const lease = identityFrom(value.lease);
    const execution = identityFrom(value.execution);
    if (identity === undefined || lease === undefined || execution === undefined) {
      return false;
    }
    if (
      !isRecord(value.lease) ||
      !isRecord(value.execution) ||
      Object.prototype.hasOwnProperty.call(value.execution, "executionId")
    ) {
      return false;
    }
    return sameIdentity(identity, lease) && sameIdentity(identity, execution);
  } catch {
    return false;
  }
}

/**
 * Copy an untrusted pre-Execution binding into an immutable boundary-owned
 * snapshot. Validation alone is not enough because the caller may retain and
 * mutate the original object while receipt awaits persistence or eligibility.
 */
export function canonicalizeRunnerSelectionBinding(
  value: unknown,
): RunnerSelectionBinding | undefined {
  if (!isRunnerSelectionBinding(value)) return undefined;
  const identity = identityFrom(value);
  if (identity === undefined) return undefined;
  return createSelectionBinding(identity, value.inputVersion);
}

/**
 * Attach the transaction-created Execution ID to the selected Runner
 * identity. This is intentionally separate from selection so a result cannot
 * be authorized with a binding that predates Execution creation.
 */
export function createRunnerExecutionBinding(
  binding: RunnerSelectionBinding,
  executionId: unknown,
): RunnerExecutionIdentity {
  if (!isRunnerSelectionBinding(binding)) {
    throw new TypeError("Runner selection binding is invalid.");
  }
  let parsedExecutionId: ExecutionId;
  try {
    parsedExecutionId = parseExecutionId(executionId);
  } catch {
    throw new TypeError("Runner execution identity is invalid.");
  }

  const identity = identityFrom(binding);
  if (identity === undefined) {
    throw new TypeError("Runner selection binding is invalid.");
  }
  return Object.freeze({ ...identity, executionId: parsedExecutionId });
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
  binding: RunnerExecutionIdentity,
  result: RunnerResultBindingInput,
): boolean {
  try {
    const executionId = parseExecutionId(binding.executionId);
    const resultExecutionId = parseExecutionId(result.executionId);
    return (
      result.projectId === binding.projectId &&
      result.repositoryId === binding.repositoryId &&
      result.taskId === binding.taskId &&
      result.runnerId === binding.runnerId &&
      resultSessionId(result) === binding.runnerSessionId &&
      result.restoreGeneration === binding.restoreGeneration &&
      resultExecutionId === executionId
    );
  } catch {
    return false;
  }
}

/** Alias matching the command-result wording used by the receiving boundary. */
export const acceptsRunnerCommandResult = isRunnerResultBoundToSelection;
export const isRunnerResultBoundToExecution = isRunnerResultBoundToSelection;

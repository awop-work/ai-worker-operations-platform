import { parseProjectId, type ProjectId } from "@/src/awop-protocol/contracts";

export const RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME = "ALLOWED" as const;
export const RUNNER_PROVIDER_PERMISSION_DENIED_OUTCOME = "DENIED" as const;
export const RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON =
  "PROVIDER_PERMISSION_NOT_ALLOWED" as const;
export const RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON =
  "PROVIDER_PERMISSION_INVALID" as const;
export const RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_CODE =
  "RUNNER_PROVIDER_PERMISSION_DENIED" as const;
export const RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME =
  "ALLOWED" as const;
export const RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME =
  "DENIED" as const;
export const RUNNER_PROVIDER_PERMISSION_POLICY_INVALID_REASON =
  "PROVIDER_PERMISSION_POLICY_INVALID" as const;

export type RunnerProviderPermissionRequest = Readonly<{
  projectId: unknown;
  runnerOwnerUserId: unknown;
  providerId: unknown;
  adapterId: unknown;
  accountId: unknown;
}>;

export type RunnerProviderPermissionAllowed = Readonly<{
  outcome: typeof RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME;
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
}>;

export type RunnerProviderPermissionDenied = Readonly<{
  outcome: typeof RUNNER_PROVIDER_PERMISSION_DENIED_OUTCOME;
  reason:
    | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON
    | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON;
}>;

export type RunnerProviderPermissionDecision =
  | RunnerProviderPermissionAllowed
  | RunnerProviderPermissionDenied;

export type RunnerProviderPermissionPolicySnapshot = Readonly<{
  outcome: typeof RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME;
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  projectProviderPermissionId: string;
  runnerProviderAccountPermissionId: string;
  policyVersion: Readonly<{
    projectPermissionVersion: number;
    runnerOwnerPermissionVersion: number;
  }>;
  policyVersionKey: string;
}>;

export type RunnerProviderPermissionPolicyDecision = Readonly<
  | {
      outcome: typeof RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME;
      snapshot: RunnerProviderPermissionPolicySnapshot;
    }
  | {
      outcome: typeof RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME;
      reason:
        | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON
        | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON
        | typeof RUNNER_PROVIDER_PERMISSION_POLICY_INVALID_REASON;
    }
>;

export type RunnerProviderPermissionGateInput = Readonly<{
  decision: unknown;
  projectId: unknown;
  runnerOwnerUserId: unknown;
  providerId: unknown;
  adapterId: unknown;
  accountId: unknown;
}>;

export type RunnerProviderPermissionPolicyGateInput = Readonly<{
  snapshot: unknown;
  projectId: unknown;
  runnerOwnerUserId: unknown;
  providerId: unknown;
  adapterId: unknown;
  accountId: unknown;
}>;

export class RunnerProviderPermissionError extends Error {
  readonly code = RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_CODE;

  constructor() {
    super("Provider permission was not allowed before task start.");
    this.name = "RunnerProviderPermissionError";
  }
}

const REQUEST_FIELDS = [
  "projectId",
  "runnerOwnerUserId",
  "providerId",
  "adapterId",
  "accountId",
] as const;
const GATE_INPUT_FIELDS = ["decision", ...REQUEST_FIELDS] as const;
const ALLOWED_DECISION_FIELDS = [
  "outcome",
  "projectId",
  "runnerOwnerUserId",
  "providerId",
  "adapterId",
  "accountId",
] as const;
const POLICY_SNAPSHOT_FIELDS = [
  "outcome",
  "projectId",
  "runnerOwnerUserId",
  "providerId",
  "adapterId",
  "accountId",
  "projectProviderPermissionId",
  "runnerProviderAccountPermissionId",
  "policyVersion",
  "policyVersionKey",
] as const;
const POLICY_VERSION_FIELDS = [
  "projectPermissionVersion",
  "runnerOwnerPermissionVersion",
] as const;
const POLICY_GATE_INPUT_FIELDS = [
  "snapshot",
  ...REQUEST_FIELDS,
] as const;
const SAFE_IDENTIFIER_PATTERN = /^[^\s\u0000-\u001f\u007f\\/]+$/u;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasExactValueKeys(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  if (!isPlainRecord(value)) return false;
  try {
    const keys = Reflect.ownKeys(value);
    if (
      keys.length !== fields.length ||
      keys.some((key) => typeof key !== "string" || !fields.includes(key))
    ) {
      return false;
    }
    return fields.every((field) => {
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    });
  } catch {
    return false;
  }
}

function readOwnValue(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function parseIdentifier(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    !SAFE_IDENTIFIER_PATTERN.test(value)
  ) {
    return undefined;
  }
  return value;
}

function parseRequest(value: unknown): {
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
} | undefined {
  if (!hasExactValueKeys(value, REQUEST_FIELDS)) return undefined;
  const projectIdValue = parseIdentifier(readOwnValue(value, "projectId"));
  const projectId =
    projectIdValue === undefined
      ? undefined
      : (() => {
          try {
            return parseProjectId(projectIdValue);
          } catch {
            return undefined;
          }
        })();
  const runnerOwnerUserId = parseIdentifier(
    readOwnValue(value, "runnerOwnerUserId"),
  );
  const providerId = parseIdentifier(readOwnValue(value, "providerId"));
  const adapterId = parseIdentifier(readOwnValue(value, "adapterId"));
  const accountId = parseIdentifier(readOwnValue(value, "accountId"));
  if (
    projectId === undefined ||
    runnerOwnerUserId === undefined ||
    providerId === undefined ||
    adapterId === undefined ||
    accountId === undefined
  ) {
    return undefined;
  }
  return { projectId, runnerOwnerUserId, providerId, adapterId, accountId };
}

function parseVersion(value: unknown): number | undefined {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

function parsePolicySnapshot(
  value: unknown,
): RunnerProviderPermissionPolicySnapshot | undefined {
  if (!hasExactValueKeys(value, POLICY_SNAPSHOT_FIELDS)) return undefined;
  if (
    readOwnValue(value, "outcome") !==
    RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME
  ) {
    return undefined;
  }
  const request = parseRequest({
    projectId: readOwnValue(value, "projectId"),
    runnerOwnerUserId: readOwnValue(value, "runnerOwnerUserId"),
    providerId: readOwnValue(value, "providerId"),
    adapterId: readOwnValue(value, "adapterId"),
    accountId: readOwnValue(value, "accountId"),
  });
  if (request === undefined) return undefined;

  const policyVersionValue = readOwnValue(value, "policyVersion");
  if (!hasExactValueKeys(policyVersionValue, POLICY_VERSION_FIELDS)) {
    return undefined;
  }
  const projectPermissionVersion = parseVersion(
    readOwnValue(policyVersionValue, "projectPermissionVersion"),
  );
  const runnerOwnerPermissionVersion = parseVersion(
    readOwnValue(policyVersionValue, "runnerOwnerPermissionVersion"),
  );
  const projectProviderPermissionId = parseIdentifier(
    readOwnValue(value, "projectProviderPermissionId"),
  );
  const runnerProviderAccountPermissionId = parseIdentifier(
    readOwnValue(value, "runnerProviderAccountPermissionId"),
  );
  const policyVersionKey = parseIdentifier(
    readOwnValue(value, "policyVersionKey"),
  );
  if (
    projectPermissionVersion === undefined ||
    runnerOwnerPermissionVersion === undefined ||
    projectProviderPermissionId === undefined ||
    runnerProviderAccountPermissionId === undefined ||
    policyVersionKey === undefined ||
    policyVersionKey !==
      `project:${projectPermissionVersion};owner:${runnerOwnerPermissionVersion}`
  ) {
    return undefined;
  }

  return Object.freeze({
    outcome: RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME,
    ...request,
    projectProviderPermissionId,
    runnerProviderAccountPermissionId,
    policyVersion: Object.freeze({
      projectPermissionVersion,
      runnerOwnerPermissionVersion,
    }),
    policyVersionKey,
  });
}

function readPolicyGateInput(value: unknown): {
  snapshot: unknown;
  request: ReturnType<typeof parseRequest>;
} | undefined {
  if (!hasExactValueKeys(value, POLICY_GATE_INPUT_FIELDS)) return undefined;
  const request = parseRequest({
    projectId: readOwnValue(value, "projectId"),
    runnerOwnerUserId: readOwnValue(value, "runnerOwnerUserId"),
    providerId: readOwnValue(value, "providerId"),
    adapterId: readOwnValue(value, "adapterId"),
    accountId: readOwnValue(value, "accountId"),
  });
  if (request === undefined) return undefined;
  return { snapshot: readOwnValue(value, "snapshot"), request };
}

function checkPolicySnapshot(
  value: unknown,
): RunnerProviderPermissionPolicyDecision {
  const input = readPolicyGateInput(value);
  if (input === undefined) {
    return Object.freeze({
      outcome: RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME,
      reason: RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON,
    });
  }
  const request = input.request;
  if (request === undefined) {
    return Object.freeze({
      outcome: RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME,
      reason: RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON,
    });
  }
  const snapshot = parsePolicySnapshot(input.snapshot);
  if (snapshot === undefined) {
    return Object.freeze({
      outcome: RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME,
      reason: RUNNER_PROVIDER_PERMISSION_POLICY_INVALID_REASON,
    });
  }
  if (
    snapshot.projectId !== request.projectId ||
    snapshot.runnerOwnerUserId !== request.runnerOwnerUserId ||
    snapshot.providerId !== request.providerId ||
    snapshot.adapterId !== request.adapterId ||
    snapshot.accountId !== request.accountId
  ) {
    return Object.freeze({
      outcome: RUNNER_PROVIDER_PERMISSION_POLICY_DENIED_OUTCOME,
      reason: RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON,
    });
  }
  return Object.freeze({
    outcome: RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME,
    snapshot,
  });
}

function parseAllowedDecision(
  value: unknown,
): RunnerProviderPermissionAllowed | undefined {
  if (
    !hasExactValueKeys(value, ALLOWED_DECISION_FIELDS) ||
    readOwnValue(value, "outcome") !==
      RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME
  ) {
    return undefined;
  }
  const request = parseRequest({
    projectId: readOwnValue(value, "projectId"),
    runnerOwnerUserId: readOwnValue(value, "runnerOwnerUserId"),
    providerId: readOwnValue(value, "providerId"),
    adapterId: readOwnValue(value, "adapterId"),
    accountId: readOwnValue(value, "accountId"),
  });
  if (request === undefined) return undefined;
  return Object.freeze({
    outcome: RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME,
    ...request,
  });
}

function denied(
  reason:
    | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON
    | typeof RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON,
): RunnerProviderPermissionDenied {
  return Object.freeze({
    outcome: RUNNER_PROVIDER_PERMISSION_DENIED_OUTCOME,
    reason,
  });
}

function readGateInput(value: unknown): {
  decision: unknown;
  request: ReturnType<typeof parseRequest>;
} | undefined {
  if (!hasExactValueKeys(value, GATE_INPUT_FIELDS)) return undefined;
  const request = parseRequest({
    projectId: readOwnValue(value, "projectId"),
    runnerOwnerUserId: readOwnValue(value, "runnerOwnerUserId"),
    providerId: readOwnValue(value, "providerId"),
    adapterId: readOwnValue(value, "adapterId"),
    accountId: readOwnValue(value, "accountId"),
  });
  if (request === undefined) return undefined;
  return {
    decision: readOwnValue(value, "decision"),
    request,
  };
}

function check(
  value: unknown,
): RunnerProviderPermissionDecision {
  const gateInput = readGateInput(value);
  if (gateInput === undefined) return denied(
    RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON,
  );
  const request = gateInput.request;
  if (request === undefined) {
    return denied(RUNNER_PROVIDER_PERMISSION_PRESTART_INVALID_REASON);
  }

  const decision = parseAllowedDecision(gateInput.decision);
  if (decision === undefined) return denied(
    RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON,
  );
  if (
    decision.projectId !== request.projectId ||
    decision.runnerOwnerUserId !== request.runnerOwnerUserId ||
    decision.providerId !== request.providerId ||
    decision.adapterId !== request.adapterId ||
    decision.accountId !== request.accountId
  ) {
    return denied(RUNNER_PROVIDER_PERMISSION_PRESTART_DENIED_REASON);
  }
  return decision;
}

export type RunnerProviderPermissionGate = Readonly<{
  check(value: unknown): RunnerProviderPermissionDecision;
  assertAllowed(value: unknown): asserts value is RunnerProviderPermissionGateInput;
  checkPolicySnapshot(value: unknown): RunnerProviderPermissionPolicyDecision;
  assertPolicySnapshotAllowed(
    value: unknown,
  ): asserts value is RunnerProviderPermissionPolicyGateInput;
}>;

/**
 * Validate the server-produced, token-free ALLOWED decision against the exact
 * identifiers about to be used by the Local Runner. Missing, denied, stale,
 * cross-project, and extra-field decisions all fail closed.
 */
export function createRunnerProviderPermissionGate(): RunnerProviderPermissionGate {
  return Object.freeze({
    check,
    assertAllowed(value: unknown): asserts value is RunnerProviderPermissionGateInput {
      if (check(value).outcome !== RUNNER_PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
        throw new RunnerProviderPermissionError();
      }
    },
    checkPolicySnapshot,
    assertPolicySnapshotAllowed(
      value: unknown,
    ): asserts value is RunnerProviderPermissionPolicyGateInput {
      if (
        checkPolicySnapshot(value).outcome !==
        RUNNER_PROVIDER_PERMISSION_POLICY_ALLOWED_OUTCOME
      ) {
        throw new RunnerProviderPermissionError();
      }
    },
  });
}

export function isRunnerProviderPermissionAllowed(
  value: unknown,
): value is RunnerProviderPermissionAllowed {
  return parseAllowedDecision(value) !== undefined;
}

export function assertRunnerProviderPermissionAllowed(
  value: unknown,
): asserts value is RunnerProviderPermissionAllowed {
  if (!isRunnerProviderPermissionAllowed(value)) {
    throw new RunnerProviderPermissionError();
  }
}

export const validateRunnerProviderPermission = check;

export const validateRunnerProviderPermissionPolicySnapshot =
  checkPolicySnapshot;

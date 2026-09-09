import { parseProjectId, type ProjectId } from "@/src/awop-protocol/contracts";

export const PROVIDER_PERMISSION_STATUSES = ["ALLOWED", "REVOKED"] as const;
export type ProviderPermissionStatus =
  (typeof PROVIDER_PERMISSION_STATUSES)[number];

export const PROVIDER_PERMISSION_ALLOWED_OUTCOME = "ALLOWED" as const;
export const PROVIDER_PERMISSION_DENIED_OUTCOME = "DENIED" as const;

export const PROVIDER_PERMISSION_INVALID_RECORD_REASON =
  "PERMISSION_RECORD_INVALID" as const;
export const PROVIDER_PERMISSION_PROJECT_NOT_ALLOWED_REASON =
  "PROJECT_PERMISSION_NOT_ALLOWED" as const;
export const PROVIDER_PERMISSION_OWNER_NOT_ALLOWED_REASON =
  "RUNNER_OWNER_PERMISSION_NOT_ALLOWED" as const;
export const PROVIDER_PERMISSION_PROJECT_MISMATCH_REASON =
  "PROJECT_PERMISSION_MISMATCH" as const;
export const PROVIDER_PERMISSION_OWNER_PROJECT_MISMATCH_REASON =
  "RUNNER_OWNER_PROJECT_MISMATCH" as const;
export const PROVIDER_PERMISSION_OWNER_MISMATCH_REASON =
  "RUNNER_OWNER_PERMISSION_MISMATCH" as const;
export const PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON =
  "PROVIDER_PERMISSION_MISMATCH" as const;
export const PROVIDER_PERMISSION_ADAPTER_MISMATCH_REASON =
  "ADAPTER_PERMISSION_MISMATCH" as const;
export const PROVIDER_PERMISSION_ACCOUNT_MISMATCH_REASON =
  "ACCOUNT_PERMISSION_MISMATCH" as const;

export type ProviderPermissionDeniedReason =
  | typeof PROVIDER_PERMISSION_INVALID_RECORD_REASON
  | typeof PROVIDER_PERMISSION_PROJECT_NOT_ALLOWED_REASON
  | typeof PROVIDER_PERMISSION_OWNER_NOT_ALLOWED_REASON
  | typeof PROVIDER_PERMISSION_PROJECT_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_OWNER_PROJECT_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_OWNER_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_ADAPTER_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_ACCOUNT_MISMATCH_REASON;

export const PROVIDER_PERMISSION_INPUT_INVALID_CODE =
  "PROVIDER_PERMISSION_INPUT_INVALID" as const;

export type ProviderPermissionContractField =
  | "outcome"
  | "projectId"
  | "runnerOwnerUserId"
  | "providerId"
  | "adapterId"
  | "accountId"
  | "status"
  | "projectPermission"
  | "runnerOwnerPermission"
  | "projectProviderPermissionId"
  | "runnerProviderAccountPermissionId"
  | "authorizedByUserId"
  | "authorizedAt"
  | "version"
  | "createdAt"
  | "updatedAt"
  | "policyVersion"
  | "policyVersionKey"
  | "projectPermissionVersion"
  | "runnerOwnerPermissionVersion"
  | "snapshot"
  | "reason";

export class ProviderPermissionContractError extends Error {
  constructor(readonly field?: ProviderPermissionContractField) {
    super("Invalid provider permission input.");
    this.name = "ProviderPermissionContractError";
  }
  readonly code = PROVIDER_PERMISSION_INPUT_INVALID_CODE;
}

export type ProjectProviderPermissionRecord = Readonly<{
  projectProviderPermissionId: string;
  projectId: ProjectId;
  providerId: string;
  adapterId: string;
  status: ProviderPermissionStatus;
  authorizedByUserId: string;
  authorizedAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type RunnerProviderAccountPermissionRecord = Readonly<{
  runnerProviderAccountPermissionId: string;
  /** The owner consent is scoped to one Project and is never global. */
  projectId: ProjectId;
  ownerUserId: string;
  providerId: string;
  accountId: string;
  status: ProviderPermissionStatus;
  authorizedAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type ProjectProviderAdapterPermissionRecord =
  ProjectProviderPermissionRecord;
export type RunnerOwnerProviderAccountPermissionRecord =
  RunnerProviderAccountPermissionRecord;

export type ProviderPermissionEvaluationRequest = Readonly<{
  projectId: unknown;
  runnerOwnerUserId: unknown;
  providerId: unknown;
  adapterId: unknown;
  accountId: unknown;
  projectPermission: unknown;
  runnerOwnerPermission: unknown;
}>;

export type ProviderPermissionAllowed = Readonly<{
  outcome: typeof PROVIDER_PERMISSION_ALLOWED_OUTCOME;
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
}>;

export type ProviderPermissionDenied = Readonly<{
  outcome: typeof PROVIDER_PERMISSION_DENIED_OUTCOME;
  reason: ProviderPermissionDeniedReason;
}>;

export type ProviderPermissionDecision =
  | ProviderPermissionAllowed
  | ProviderPermissionDenied;

/**
 * These outcomes are the finite Action Matrix results used after the C0
 * permission pair has been evaluated. The server-side policy contract does
 * not invent a new lifecycle: callers map these outcomes to the existing
 * Execution, Lease, Claim, and Reservation boundaries.
 */
export const PROVIDER_PERMISSION_POLICY_OUTCOMES = [
  "CONTINUE",
  "STOP_WAITING",
  "REAUTH_REQUIRED",
  "CANCEL",
  "REJECT_NO_SIDE_EFFECT",
] as const;
export type ProviderPermissionPolicyOutcome =
  (typeof PROVIDER_PERMISSION_POLICY_OUTCOMES)[number];

export const PROVIDER_PERMISSION_POLICY_INVALID_REASON =
  "PROVIDER_PERMISSION_POLICY_INVALID" as const;
export const PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON =
  "PROJECT_PROVIDER_PERMISSION_REVOKED" as const;
export const PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON =
  "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED" as const;
export const PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON =
  "PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH" as const;
export const PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON =
  "PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH" as const;

export const PROVIDER_PERMISSION_POLICY_STOP_REASONS = [
  PROVIDER_PERMISSION_POLICY_INVALID_REASON,
  PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON,
  PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON,
  PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON,
  PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON,
] as const;

export type ProviderPermissionPolicyStopReason =
  | typeof PROVIDER_PERMISSION_POLICY_INVALID_REASON
  | typeof PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON
  | typeof PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON
  | typeof PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON
  | typeof PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON;

export type ProviderPermissionPolicyVersion = Readonly<{
  projectPermissionVersion: number;
  runnerOwnerPermissionVersion: number;
}>;

/**
 * Immutable, token-free permission material fixed on an Execution before an
 * AI CLI starts. `policyVersionKey` is a safe scalar for Audit metadata; the
 * component versions remain separately queryable for deterministic checks.
 */
export type ProviderPermissionPolicySnapshot = Readonly<{
  outcome: typeof PROVIDER_PERMISSION_ALLOWED_OUTCOME;
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  projectProviderPermissionId: string;
  runnerProviderAccountPermissionId: string;
  policyVersion: ProviderPermissionPolicyVersion;
  policyVersionKey: string;
}>;

export type ProviderPermissionPolicyStopEffects = Readonly<{
  stopAiCli: true;
  stopProviderSend: true;
  invalidateExecution: true;
  releaseLease: true;
  retainClaim: true;
  retainReservation: true;
  autoResume: false;
}>;

export const PROVIDER_PERMISSION_POLICY_STOP_EFFECTS: ProviderPermissionPolicyStopEffects =
  Object.freeze({
    stopAiCli: true,
    stopProviderSend: true,
    invalidateExecution: true,
    releaseLease: true,
    retainClaim: true,
    retainReservation: true,
    autoResume: false,
  });

export type ProviderPermissionPolicyDecision =
  | Readonly<{
      outcome: "CONTINUE";
      snapshot: ProviderPermissionPolicySnapshot;
    }>
  | Readonly<{
      outcome: "STOP_WAITING";
      reason: ProviderPermissionPolicyStopReason;
      snapshot: ProviderPermissionPolicySnapshot;
      effects: ProviderPermissionPolicyStopEffects;
    }>
  | Readonly<{
      outcome: "REJECT_NO_SIDE_EFFECT";
      reason:
        | ProviderPermissionDeniedReason
        | typeof PROVIDER_PERMISSION_POLICY_INVALID_REASON;
    }>;

export type ProviderPermissionPolicyRevalidationInput = Readonly<{
  snapshot: unknown;
  projectPermission: unknown;
  runnerOwnerPermission: unknown;
}>;

const PROJECT_PERMISSION_RECORD_FIELDS = [
  "projectProviderPermissionId",
  "projectId",
  "providerId",
  "adapterId",
  "status",
  "authorizedByUserId",
  "authorizedAt",
  "version",
  "createdAt",
  "updatedAt",
] as const;

const RUNNER_OWNER_PERMISSION_RECORD_FIELDS = [
  "runnerProviderAccountPermissionId",
  "projectId",
  "ownerUserId",
  "providerId",
  "accountId",
  "status",
  "authorizedAt",
  "version",
  "createdAt",
  "updatedAt",
] as const;

const EVALUATION_REQUEST_FIELDS = [
  "projectId",
  "runnerOwnerUserId",
  "providerId",
  "adapterId",
  "accountId",
  "projectPermission",
  "runnerOwnerPermission",
] as const;

const SAFE_IDENTIFIER_PATTERN = /^[^\s\u0000-\u001f\u007f\\/]+$/u;

function fail(field?: ProviderPermissionContractField): never {
  throw new ProviderPermissionContractError(field);
}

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

function readOwnValue(
  record: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(field as ProviderPermissionContractField);
    }
    return descriptor.value;
  } catch {
    return fail(field as ProviderPermissionContractField);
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

function parseIdentifier(
  value: unknown,
  field: ProviderPermissionContractField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    !SAFE_IDENTIFIER_PATTERN.test(value)
  ) {
    return fail(field);
  }
  return value;
}

function parseDate(
  value: unknown,
  field: "authorizedAt" | "createdAt" | "updatedAt",
): Date {
  if (!(value instanceof Date)) return fail(field);

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return fail(field);
  }
  if (!Number.isFinite(timestamp)) return fail(field);
  return new Date(timestamp);
}

function parseVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail("version");
  }
  return value;
}

function parseStatus(value: unknown): ProviderPermissionStatus {
  if (
    typeof value !== "string" ||
    !PROVIDER_PERMISSION_STATUSES.includes(value as ProviderPermissionStatus)
  ) {
    return fail("status");
  }
  return value as ProviderPermissionStatus;
}

function parseRecordKeys(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  if (!hasExactValueKeys(value, fields)) return fail();
  return value;
}

export function parseProjectProviderPermissionRecord(
  value: unknown,
): ProjectProviderPermissionRecord {
  const record = parseRecordKeys(value, PROJECT_PERMISSION_RECORD_FIELDS);
  return Object.freeze({
    projectProviderPermissionId: parseIdentifier(
      readOwnValue(record, "projectProviderPermissionId"),
      "projectProviderPermissionId",
    ),
    projectId: parseProjectId(readOwnValue(record, "projectId")),
    providerId: parseIdentifier(readOwnValue(record, "providerId"), "providerId"),
    adapterId: parseIdentifier(readOwnValue(record, "adapterId"), "adapterId"),
    status: parseStatus(readOwnValue(record, "status")),
    authorizedByUserId: parseIdentifier(
      readOwnValue(record, "authorizedByUserId"),
      "authorizedByUserId",
    ),
    authorizedAt: parseDate(readOwnValue(record, "authorizedAt"), "authorizedAt"),
    version: parseVersion(readOwnValue(record, "version")),
    createdAt: parseDate(readOwnValue(record, "createdAt"), "createdAt"),
    updatedAt: parseDate(readOwnValue(record, "updatedAt"), "updatedAt"),
  });
}

export function parseRunnerProviderAccountPermissionRecord(
  value: unknown,
): RunnerProviderAccountPermissionRecord {
  const record = parseRecordKeys(value, RUNNER_OWNER_PERMISSION_RECORD_FIELDS);
  return Object.freeze({
    runnerProviderAccountPermissionId: parseIdentifier(
      readOwnValue(record, "runnerProviderAccountPermissionId"),
      "runnerProviderAccountPermissionId",
    ),
    projectId: parseProjectId(readOwnValue(record, "projectId")),
    ownerUserId: parseIdentifier(readOwnValue(record, "ownerUserId"), "runnerOwnerUserId"),
    providerId: parseIdentifier(readOwnValue(record, "providerId"), "providerId"),
    accountId: parseIdentifier(readOwnValue(record, "accountId"), "accountId"),
    status: parseStatus(readOwnValue(record, "status")),
    authorizedAt: parseDate(readOwnValue(record, "authorizedAt"), "authorizedAt"),
    version: parseVersion(readOwnValue(record, "version")),
    createdAt: parseDate(readOwnValue(record, "createdAt"), "createdAt"),
    updatedAt: parseDate(readOwnValue(record, "updatedAt"), "updatedAt"),
  });
}

function parseEvaluationRequest(
  value: unknown,
): {
  projectId: ProjectId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  projectPermission: unknown;
  runnerOwnerPermission: unknown;
} {
  const request = parseRecordKeys(value, EVALUATION_REQUEST_FIELDS);
  return {
    projectId: parseProjectId(readOwnValue(request, "projectId")),
    runnerOwnerUserId: parseIdentifier(
      readOwnValue(request, "runnerOwnerUserId"),
      "runnerOwnerUserId",
    ),
    providerId: parseIdentifier(readOwnValue(request, "providerId"), "providerId"),
    adapterId: parseIdentifier(readOwnValue(request, "adapterId"), "adapterId"),
    accountId: parseIdentifier(readOwnValue(request, "accountId"), "accountId"),
    projectPermission: readOwnValue(request, "projectPermission"),
    runnerOwnerPermission: readOwnValue(request, "runnerOwnerPermission"),
  };
}

function denied(reason: ProviderPermissionDeniedReason): ProviderPermissionDenied {
  return Object.freeze({
    outcome: PROVIDER_PERMISSION_DENIED_OUTCOME,
    reason,
  });
}

/**
 * Evaluate the two independent authorization records as an explicit AND.
 * A malformed record is denied without returning any record contents.
 */
export function evaluateProviderPermission(
  value: ProviderPermissionEvaluationRequest,
): ProviderPermissionDecision {
  const request = parseEvaluationRequest(value);

  let projectPermission: ProjectProviderPermissionRecord;
  let runnerOwnerPermission: RunnerProviderAccountPermissionRecord;
  try {
    projectPermission = parseProjectProviderPermissionRecord(
      request.projectPermission,
    );
    runnerOwnerPermission = parseRunnerProviderAccountPermissionRecord(
      request.runnerOwnerPermission,
    );
  } catch {
    return denied(PROVIDER_PERMISSION_INVALID_RECORD_REASON);
  }

  if (projectPermission.status !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
    return denied(PROVIDER_PERMISSION_PROJECT_NOT_ALLOWED_REASON);
  }
  if (runnerOwnerPermission.status !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
    return denied(PROVIDER_PERMISSION_OWNER_NOT_ALLOWED_REASON);
  }
  if (projectPermission.projectId !== request.projectId) {
    return denied(PROVIDER_PERMISSION_PROJECT_MISMATCH_REASON);
  }
  if (runnerOwnerPermission.projectId !== request.projectId) {
    return denied(PROVIDER_PERMISSION_OWNER_PROJECT_MISMATCH_REASON);
  }
  if (runnerOwnerPermission.ownerUserId !== request.runnerOwnerUserId) {
    return denied(PROVIDER_PERMISSION_OWNER_MISMATCH_REASON);
  }
  if (
    projectPermission.providerId !== request.providerId ||
    runnerOwnerPermission.providerId !== request.providerId
  ) {
    return denied(PROVIDER_PERMISSION_PROVIDER_MISMATCH_REASON);
  }
  if (projectPermission.adapterId !== request.adapterId) {
    return denied(PROVIDER_PERMISSION_ADAPTER_MISMATCH_REASON);
  }
  if (runnerOwnerPermission.accountId !== request.accountId) {
    return denied(PROVIDER_PERMISSION_ACCOUNT_MISMATCH_REASON);
  }

  return Object.freeze({
    outcome: PROVIDER_PERMISSION_ALLOWED_OUTCOME,
    projectId: request.projectId,
    runnerOwnerUserId: request.runnerOwnerUserId,
    providerId: request.providerId,
    adapterId: request.adapterId,
    accountId: request.accountId,
  });
}

export const canUseProvider = evaluateProviderPermission;

export function isProviderPermissionAllowed(
  value: unknown,
): value is ProviderPermissionAllowed {
  if (!isPlainRecord(value)) return false;
  try {
    if (
      !hasExactValueKeys(value, [
        "outcome",
        "projectId",
        "runnerOwnerUserId",
        "providerId",
        "adapterId",
        "accountId",
      ]) ||
      readOwnValue(value, "outcome") !== PROVIDER_PERMISSION_ALLOWED_OUTCOME
    ) {
      return false;
    }
    parseProjectId(readOwnValue(value, "projectId"));
    parseIdentifier(readOwnValue(value, "runnerOwnerUserId"), "runnerOwnerUserId");
    parseIdentifier(readOwnValue(value, "providerId"), "providerId");
    parseIdentifier(readOwnValue(value, "adapterId"), "adapterId");
    parseIdentifier(readOwnValue(value, "accountId"), "accountId");
    return true;
  } catch {
    return false;
  }
}

export function assertProviderPermissionAllowed(
  value: unknown,
): asserts value is ProviderPermissionAllowed {
  if (!isProviderPermissionAllowed(value)) return fail();
}

export const createProjectProviderPermissionRecord =
  parseProjectProviderPermissionRecord;
export const createRunnerProviderAccountPermissionRecord =
  parseRunnerProviderAccountPermissionRecord;
export const createProjectProviderAdapterPermissionRecord =
  parseProjectProviderPermissionRecord;
export const createRunnerOwnerProviderAccountPermissionRecord =
  parseRunnerProviderAccountPermissionRecord;

const POLICY_VERSION_FIELDS = [
  "projectPermissionVersion",
  "runnerOwnerPermissionVersion",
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

const POLICY_REVALIDATION_FIELDS = [
  "snapshot",
  "projectPermission",
  "runnerOwnerPermission",
] as const;

function parsePolicyVersion(value: unknown): ProviderPermissionPolicyVersion {
  const record = parseRecordKeys(value, POLICY_VERSION_FIELDS);
  return Object.freeze({
    projectPermissionVersion: parseVersion(
      readOwnValue(record, "projectPermissionVersion"),
    ),
    runnerOwnerPermissionVersion: parseVersion(
      readOwnValue(record, "runnerOwnerPermissionVersion"),
    ),
  });
}

function makePolicyVersionKey(version: ProviderPermissionPolicyVersion): string {
  return `project:${version.projectPermissionVersion};owner:${version.runnerOwnerPermissionVersion}`;
}

function parsePolicyVersionKey(value: unknown): string {
  return parseIdentifier(value, "policyVersionKey");
}

export function parseProviderPermissionPolicySnapshot(
  value: unknown,
): ProviderPermissionPolicySnapshot {
  const record = parseRecordKeys(value, POLICY_SNAPSHOT_FIELDS);
  if (
    readOwnValue(record, "outcome") !== PROVIDER_PERMISSION_ALLOWED_OUTCOME
  ) {
    return fail("outcome");
  }

  const policyVersion = parsePolicyVersion(
    readOwnValue(record, "policyVersion"),
  );
  const policyVersionKey = parsePolicyVersionKey(
    readOwnValue(record, "policyVersionKey"),
  );
  if (policyVersionKey !== makePolicyVersionKey(policyVersion)) {
    return fail("policyVersionKey");
  }

  return Object.freeze({
    outcome: PROVIDER_PERMISSION_ALLOWED_OUTCOME,
    projectId: parseProjectId(readOwnValue(record, "projectId")),
    runnerOwnerUserId: parseIdentifier(
      readOwnValue(record, "runnerOwnerUserId"),
      "runnerOwnerUserId",
    ),
    providerId: parseIdentifier(readOwnValue(record, "providerId"), "providerId"),
    adapterId: parseIdentifier(readOwnValue(record, "adapterId"), "adapterId"),
    accountId: parseIdentifier(readOwnValue(record, "accountId"), "accountId"),
    projectProviderPermissionId: parseIdentifier(
      readOwnValue(record, "projectProviderPermissionId"),
      "projectProviderPermissionId",
    ),
    runnerProviderAccountPermissionId: parseIdentifier(
      readOwnValue(record, "runnerProviderAccountPermissionId"),
      "runnerProviderAccountPermissionId",
    ),
    policyVersion,
    policyVersionKey,
  });
}

function parsePermissionPairForPolicy(
  value: unknown,
): {
  request: ReturnType<typeof parseEvaluationRequest>;
  projectPermission: ProjectProviderPermissionRecord;
  runnerOwnerPermission: RunnerProviderAccountPermissionRecord;
} {
  const request = parseEvaluationRequest(value);
  let projectPermission: ProjectProviderPermissionRecord;
  let runnerOwnerPermission: RunnerProviderAccountPermissionRecord;
  try {
    projectPermission = parseProjectProviderPermissionRecord(
      request.projectPermission,
    );
    runnerOwnerPermission = parseRunnerProviderAccountPermissionRecord(
      request.runnerOwnerPermission,
    );
  } catch {
    return fail("projectPermission");
  }
  return { request, projectPermission, runnerOwnerPermission };
}

function buildPolicySnapshot(
  request: ReturnType<typeof parseEvaluationRequest>,
  projectPermission: ProjectProviderPermissionRecord,
  runnerOwnerPermission: RunnerProviderAccountPermissionRecord,
): ProviderPermissionPolicySnapshot {
  const policyVersion = Object.freeze({
    projectPermissionVersion: projectPermission.version,
    runnerOwnerPermissionVersion: runnerOwnerPermission.version,
  });
  return Object.freeze({
    outcome: PROVIDER_PERMISSION_ALLOWED_OUTCOME,
    projectId: request.projectId,
    runnerOwnerUserId: request.runnerOwnerUserId,
    providerId: request.providerId,
    adapterId: request.adapterId,
    accountId: request.accountId,
    projectProviderPermissionId:
      projectPermission.projectProviderPermissionId,
    runnerProviderAccountPermissionId:
      runnerOwnerPermission.runnerProviderAccountPermissionId,
    policyVersion,
    policyVersionKey: makePolicyVersionKey(policyVersion),
  });
}

function stopWaiting(
  snapshot: ProviderPermissionPolicySnapshot,
  reason: ProviderPermissionPolicyStopReason,
): ProviderPermissionPolicyDecision {
  return Object.freeze({
    outcome: "STOP_WAITING" as const,
    reason,
    snapshot,
    effects: PROVIDER_PERMISSION_POLICY_STOP_EFFECTS,
  });
}

function rejectNoSideEffect(
  reason:
    | ProviderPermissionDeniedReason
    | typeof PROVIDER_PERMISSION_POLICY_INVALID_REASON,
): ProviderPermissionPolicyDecision {
  return Object.freeze({
    outcome: "REJECT_NO_SIDE_EFFECT" as const,
    reason,
  });
}

/**
 * Convert the C0 two-record ALLOWED result into the immutable material that
 * must be fixed on an Execution before any AI CLI side effect.
 */
export function createProviderPermissionPolicySnapshot(
  value: ProviderPermissionEvaluationRequest,
): ProviderPermissionPolicySnapshot {
  const decision = evaluateProviderPermission(value);
  if (decision.outcome !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
    return fail("outcome");
  }
  const pair = parsePermissionPairForPolicy(value);
  return buildPolicySnapshot(
    pair.request,
    pair.projectPermission,
    pair.runnerOwnerPermission,
  );
}

/** Evaluate pre-start permission without changing the C0 ALLOWED/DENIED API. */
export function evaluateProviderPermissionPolicy(
  value: ProviderPermissionEvaluationRequest,
): ProviderPermissionPolicyDecision {
  try {
    const decision = evaluateProviderPermission(value);
    if (decision.outcome !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
      return rejectNoSideEffect(decision.reason);
    }
    const pair = parsePermissionPairForPolicy(value);
    return Object.freeze({
      outcome: "CONTINUE" as const,
      snapshot: buildPolicySnapshot(
        pair.request,
        pair.projectPermission,
        pair.runnerOwnerPermission,
      ),
    });
  } catch {
    return rejectNoSideEffect(PROVIDER_PERMISSION_POLICY_INVALID_REASON);
  }
}

function compareSnapshotIdentity(
  snapshot: ProviderPermissionPolicySnapshot,
  projectPermission: ProjectProviderPermissionRecord,
  runnerOwnerPermission: RunnerProviderAccountPermissionRecord,
): ProviderPermissionPolicyStopReason | undefined {
  if (
    projectPermission.projectId !== snapshot.projectId ||
    projectPermission.providerId !== snapshot.providerId ||
    projectPermission.adapterId !== snapshot.adapterId ||
    runnerOwnerPermission.projectId !== snapshot.projectId ||
    runnerOwnerPermission.ownerUserId !== snapshot.runnerOwnerUserId ||
    runnerOwnerPermission.providerId !== snapshot.providerId ||
    runnerOwnerPermission.accountId !== snapshot.accountId ||
    projectPermission.projectProviderPermissionId !==
      snapshot.projectProviderPermissionId ||
    runnerOwnerPermission.runnerProviderAccountPermissionId !==
      snapshot.runnerProviderAccountPermissionId
  ) {
    return PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH_REASON;
  }
  return undefined;
}

/**
 * Revalidate the fixed snapshot against a freshly read pair. Revocation,
 * missing/invalid state, identity drift, and version drift all fail closed to
 * STOP_WAITING; an invalid snapshot itself is never converted to CONTINUE.
 */
export function revalidateProviderPermissionPolicy(
  value: ProviderPermissionPolicyRevalidationInput,
): ProviderPermissionPolicyDecision {
  let snapshot: ProviderPermissionPolicySnapshot;
  try {
    const input = parseRecordKeys(value, POLICY_REVALIDATION_FIELDS);
    snapshot = parseProviderPermissionPolicySnapshot(
      readOwnValue(input, "snapshot"),
    );
  } catch {
    return rejectNoSideEffect(PROVIDER_PERMISSION_POLICY_INVALID_REASON);
  }

  let projectPermission: ProjectProviderPermissionRecord;
  let runnerOwnerPermission: RunnerProviderAccountPermissionRecord;
  try {
    const input = parseRecordKeys(value, POLICY_REVALIDATION_FIELDS);
    projectPermission = parseProjectProviderPermissionRecord(
      readOwnValue(input, "projectPermission"),
    );
    runnerOwnerPermission = parseRunnerProviderAccountPermissionRecord(
      readOwnValue(input, "runnerOwnerPermission"),
    );
  } catch {
    // An undefined or malformed current record is an ambiguous permission
    // state. The Action Matrix requires STOP_WAITING and no new side effect.
    return stopWaiting(snapshot, PROVIDER_PERMISSION_POLICY_INVALID_REASON);
  }

  const identityReason = compareSnapshotIdentity(
    snapshot,
    projectPermission,
    runnerOwnerPermission,
  );
  if (identityReason !== undefined) return stopWaiting(snapshot, identityReason);
  if (projectPermission.status !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
    return stopWaiting(
      snapshot,
      PROVIDER_PERMISSION_POLICY_PROJECT_REVOKED_REASON,
    );
  }
  if (runnerOwnerPermission.status !== PROVIDER_PERMISSION_ALLOWED_OUTCOME) {
    return stopWaiting(
      snapshot,
      PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON,
    );
  }

  if (
    projectPermission.version !==
      snapshot.policyVersion.projectPermissionVersion ||
    runnerOwnerPermission.version !==
      snapshot.policyVersion.runnerOwnerPermissionVersion
  ) {
    return stopWaiting(
      snapshot,
      PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH_REASON,
    );
  }

  return Object.freeze({ outcome: "CONTINUE" as const, snapshot });
}

export const createProviderPermissionSnapshot =
  createProviderPermissionPolicySnapshot;
export const evaluateProviderPermissionWithPolicy =
  evaluateProviderPermissionPolicy;
export const evaluateProviderPermissionRevocation =
  revalidateProviderPermissionPolicy;

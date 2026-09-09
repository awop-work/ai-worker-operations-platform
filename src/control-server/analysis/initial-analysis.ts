import {
  parseProjectId,
  parseRunnerId,
  parseTaskId,
  type ProjectId,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";

export const INITIAL_ANALYSIS_PROJECT_OPERATION =
  "PROJECT_SETTINGS_MANAGE" as const;
export const INITIAL_ANALYSIS_RUNNER_OPERATION = "TASK_EXECUTE" as const;
export const INITIAL_ANALYSIS_MODE = "INITIAL" as const;

export const INITIAL_ANALYSIS_RUNNER_CAPABILITIES = Object.freeze([
  "REPOSITORY_READ",
  "MAP_DRAFT_SUBMIT",
] as const);

export const INITIAL_ANALYSIS_DENIED_OUTCOME = "DENIED" as const;
export const INITIAL_ANALYSIS_STARTED_OUTCOME = "STARTED" as const;
export const INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS = "ACTIVE" as const;
export const INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS = "CLAIMED" as const;
export const INITIAL_ANALYSIS_BINDING_EXPIRED_STATUS = "EXPIRED" as const;
export const INITIAL_ANALYSIS_BINDING_REVOKED_STATUS = "REVOKED" as const;

export type InitialAnalysisBindingStatus =
  | typeof INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_EXPIRED_STATUS
  | typeof INITIAL_ANALYSIS_BINDING_REVOKED_STATUS;

export type InitialAnalysisRunnerCapability =
  (typeof INITIAL_ANALYSIS_RUNNER_CAPABILITIES)[number];

export type InitialAnalysisBindingRecord = Readonly<{
  analysisBindingId: string;
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"];
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  status: InitialAnalysisBindingStatus;
  issuedAt: Date;
  // The expiry bounds the unclaimed ACTIVE binding; a CLAIMED Draft uses its saved lifecycle snapshot.
  expiresAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type InitialAnalysisBindingIssueInput = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"];
}>;

export type InitialAnalysisBindingInvalidationInput = Readonly<{
  projectContext: ProjectContext;
  analysisBindingId: string;
}>;

export interface InitialAnalysisBindingPort {
  issue(
    input: InitialAnalysisBindingIssueInput,
  ): InitialAnalysisBindingRecord | PromiseLike<InitialAnalysisBindingRecord>;
  invalidate?(
    input: InitialAnalysisBindingInvalidationInput,
  ): void | PromiseLike<void>;
}

export type InitialAnalysisStartInput = Readonly<{
  session: unknown;
  projectId: unknown;
  repositoryId: unknown;
  taskId: unknown;
  runnerId: unknown;
  runnerPrincipal: unknown;
}>;

export type InitialAnalysisRunnerDelegationInput = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  analysisBindingId: string;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly [
    "REPOSITORY_READ",
    "MAP_DRAFT_SUBMIT",
  ];
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  expiresAt: Date;
}>;

export interface InitialAnalysisRunnerDelegationPort {
  delegate(
    input: InitialAnalysisRunnerDelegationInput,
  ): void | PromiseLike<void>;
}

export type InitialAnalysisOptions = Readonly<{
  projectAuthorization: unknown;
  runnerAuthorization: unknown;
  runnerDelegation: unknown;
  analysisBinding?: unknown;
  analysisBindingRepository?: unknown;
}>;

export type InitialAnalysisDenied = Readonly<{
  outcome: typeof INITIAL_ANALYSIS_DENIED_OUTCOME;
}>;

export type InitialAnalysisStarted = Readonly<{
  outcome: typeof INITIAL_ANALYSIS_STARTED_OUTCOME;
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  analystUserId: string;
  analysisBindingId: string;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"];
  baseCommitSha: string;
  baseMapVersionId: string | null;
  baseMapRootVersion: number;
  baseSourceDigest: string | null;
  expiresAt: Date;
}>;

export type InitialAnalysisStartResult =
  | InitialAnalysisDenied
  | InitialAnalysisStarted;

type AuthorizationPort = Readonly<{
  authorize(input: unknown): Promise<unknown>;
}>;

type AllowedProjectAuthorization = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  userId: string;
}>;

type PreparedInput = Readonly<{
  session: unknown;
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  runnerId: RunnerId;
  runnerPrincipal: unknown;
}>;

type AllowedRunnerAuthorization = Readonly<{
  runnerId: RunnerId;
  analystUserId: string;
}>;

const START_INPUT_FIELDS = [
  "session",
  "projectId",
  "repositoryId",
  "taskId",
  "runnerId",
  "runnerPrincipal",
] as const;

const DENIED: InitialAnalysisDenied = Object.freeze({
  outcome: INITIAL_ANALYSIS_DENIED_OUTCOME,
});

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

function hasDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readDataProperty(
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

function hasOnlyDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return (
    keys.length === fields.length &&
    keys.every(
      (key) => typeof key === "string" && fields.includes(key),
    ) &&
    fields.every((field) => hasDataProperty(value, field))
  );
}

function isSafeIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/[\s\u0000-\u001f\u007f\\/]/u.test(value)
  );
}

function readDate(value: unknown): Date | null {
  if (!(value instanceof Date)) return null;
  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function readPreparedInput(value: unknown): PreparedInput | null {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, START_INPUT_FIELDS)) {
    return null;
  }

  let projectId: ProjectId;
  let taskId: TaskId;
  let runnerId: RunnerId;
  try {
    projectId = parseProjectId(readDataProperty(value, "projectId"));
    taskId = parseTaskId(readDataProperty(value, "taskId"));
    runnerId = parseRunnerId(readDataProperty(value, "runnerId"));
  } catch {
    return null;
  }

  const repositoryId = readDataProperty(value, "repositoryId");
  if (!isSafeIdentifier(repositoryId)) return null;

  return Object.freeze({
    session: readDataProperty(value, "session"),
    projectId,
    repositoryId,
    taskId,
    runnerId,
    runnerPrincipal: readDataProperty(value, "runnerPrincipal"),
  });
}

function isAuthorizationPort(
  value: unknown,
): value is AuthorizationPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "authorize") === "function";
  } catch {
    return false;
  }
}

function isDelegationPort(
  value: unknown,
): value is InitialAnalysisRunnerDelegationPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "delegate") === "function";
  } catch {
    return false;
  }
}

function isBindingPort(
  value: unknown,
): value is InitialAnalysisBindingPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "issue") === "function";
  } catch {
    return false;
  }
}

function readAllowedProjectAuthorization(
  value: unknown,
  projectId: ProjectId,
): AllowedProjectAuthorization | null {
  if (!isPlainRecord(value)) return null;
  if (
    readDataProperty(value, "outcome") !== "ALLOWED" ||
    readDataProperty(value, "projectId") !== projectId ||
    readDataProperty(value, "roleKey") !== "PROJECT_ADMIN" ||
    readDataProperty(value, "operationKey") !== INITIAL_ANALYSIS_PROJECT_OPERATION
  ) {
    return null;
  }

  const projectContext = readDataProperty(value, "projectContext");
  let trustedProjectContext: ProjectContext;
  try {
    trustedProjectContext = requireProjectContext(projectContext);
  } catch {
    return null;
  }
  const userId = readDataProperty(value, "userId");
  if (
    trustedProjectContext.projectId !== projectId ||
    !isSafeIdentifier(userId)
  ) {
    return null;
  }
  return Object.freeze({
    projectContext: trustedProjectContext,
    projectId,
    userId,
  });
}

function readAllowedRunnerAuthorization(
  value: unknown,
  projectId: ProjectId,
): AllowedRunnerAuthorization | null {
  if (!isPlainRecord(value)) return null;
  if (
    readDataProperty(value, "outcome") !== "ALLOWED" ||
    readDataProperty(value, "operationKey") !== INITIAL_ANALYSIS_RUNNER_OPERATION ||
    readDataProperty(value, "recordProjectId") !== projectId
  ) {
    return null;
  }

  const decisionProjectContextValue = readDataProperty(value, "projectContext");
  let decisionProjectContext: ProjectContext;
  try {
    decisionProjectContext = requireProjectContext(decisionProjectContextValue);
  } catch {
    return null;
  }
  if (decisionProjectContext.projectId !== projectId) return null;

  let runnerId: RunnerId;
  try {
    runnerId = parseRunnerId(readDataProperty(value, "runnerId"));
  } catch {
    return null;
  }

  const explicitAnalyst =
    readDataProperty(value, "analystUserId") ??
    readDataProperty(value, "ownerUserId");
  let analystUserId = isSafeIdentifier(explicitAnalyst)
    ? explicitAnalyst
    : undefined;
  const principal = readDataProperty(value, "principal");
  if (analystUserId === undefined && isPlainRecord(principal)) {
    const actorKind = readDataProperty(principal, "actorKind");
    const actorId = readDataProperty(principal, "actorId");
    if (actorKind === "USER" && isSafeIdentifier(actorId)) {
      analystUserId = actorId;
    }
  }
  if (analystUserId === undefined) return null;
  return Object.freeze({ runnerId, analystUserId });
}

function readBindingRecord(
  value: unknown,
  projectId: ProjectId,
  repositoryId: string,
  taskId: TaskId,
  runnerId: RunnerId,
  analystUserId: string,
): InitialAnalysisBindingRecord | null {
  if (!isPlainRecord(value)) return null;
  let bindingProjectId: ProjectId;
  let bindingRunnerId: RunnerId;
  try {
    bindingProjectId = parseProjectId(readDataProperty(value, "projectId"));
    bindingRunnerId = parseRunnerId(readDataProperty(value, "runnerId"));
  } catch {
    return null;
  }
  const analysisBindingId = readDataProperty(value, "analysisBindingId");
  const bindingRepositoryId = readDataProperty(value, "repositoryId");
  const bindingTaskId = readDataProperty(value, "taskId");
  const bindingAnalystUserId = readDataProperty(value, "analystUserId");
  const baseCommitSha = readDataProperty(value, "baseCommitSha");
  const baseMapVersionId = readDataProperty(value, "baseMapVersionId");
  const baseMapRootVersion = readDataProperty(value, "baseMapRootVersion");
  const baseSourceDigest = readDataProperty(value, "baseSourceDigest");
  const expiresAt = readDate(readDataProperty(value, "expiresAt"));
  const issuedAt = readDate(readDataProperty(value, "issuedAt"));
  const createdAt = readDate(readDataProperty(value, "createdAt"));
  const updatedAt = readDate(readDataProperty(value, "updatedAt"));
  const version = readDataProperty(value, "version");
  if (
    bindingProjectId !== projectId ||
    bindingRepositoryId !== repositoryId ||
    bindingTaskId !== taskId ||
    bindingRunnerId !== runnerId ||
    bindingAnalystUserId !== analystUserId ||
    !isSafeIdentifier(analysisBindingId) ||
    readDataProperty(value, "analysisMode") !== INITIAL_ANALYSIS_MODE ||
    readDataProperty(value, "status") !== INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS ||
    !isSafeIdentifier(bindingRepositoryId) ||
    !isSafeIdentifier(bindingAnalystUserId) ||
    !isSafeIdentifier(baseCommitSha) ||
    (baseMapVersionId !== null && !isSafeIdentifier(baseMapVersionId)) ||
    typeof baseMapRootVersion !== "number" ||
    !Number.isSafeInteger(baseMapRootVersion) ||
    baseMapRootVersion < 0 ||
    (baseSourceDigest !== null && !isSafeIdentifier(baseSourceDigest)) ||
    (baseMapVersionId === null && baseSourceDigest !== null) ||
    (baseMapVersionId !== null && baseSourceDigest === null) ||
    issuedAt === null ||
    expiresAt === null ||
    (issuedAt !== null &&
      expiresAt !== null &&
      expiresAt.getTime() <= issuedAt.getTime()) ||
    createdAt === null ||
    updatedAt === null ||
    typeof version !== "number" ||
    !Number.isSafeInteger(version) ||
    version < 0
  ) {
    return null;
  }
  const capabilities = readDataProperty(value, "capabilities");
  if (
    !Array.isArray(capabilities) ||
    capabilities.length !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES.length ||
    capabilities.some(
      (capability, index) =>
        capability !== INITIAL_ANALYSIS_RUNNER_CAPABILITIES[index],
    )
  ) {
    return null;
  }
  return Object.freeze({
    analysisBindingId,
    projectId: bindingProjectId,
    repositoryId: bindingRepositoryId,
    taskId,
    runnerId: bindingRunnerId,
    analystUserId: bindingAnalystUserId,
    analysisMode: INITIAL_ANALYSIS_MODE,
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    baseCommitSha,
    baseMapVersionId,
    baseMapRootVersion,
    baseSourceDigest,
    status: INITIAL_ANALYSIS_BINDING_ACTIVE_STATUS,
    issuedAt,
    expiresAt,
    version,
    createdAt,
    updatedAt,
  });
}

export class InitialAnalysis {
  private readonly projectAuthorization: AuthorizationPort;
  private readonly runnerAuthorization: AuthorizationPort;
  private readonly runnerDelegation: InitialAnalysisRunnerDelegationPort;
  private readonly analysisBinding: InitialAnalysisBindingPort;

  constructor(options: InitialAnalysisOptions) {
    if (
      !isAuthorizationPort(options.projectAuthorization) ||
      !isAuthorizationPort(options.runnerAuthorization) ||
      !isDelegationPort(options.runnerDelegation) ||
      !isBindingPort(options.analysisBindingRepository ?? options.analysisBinding)
    ) {
      throw new TypeError("Initial analysis dependencies are unavailable.");
    }

    this.projectAuthorization = options.projectAuthorization;
    this.runnerAuthorization = options.runnerAuthorization;
    this.runnerDelegation = options.runnerDelegation;
    this.analysisBinding = (options.analysisBindingRepository ??
      options.analysisBinding) as InitialAnalysisBindingPort;
  }

  async start(input: InitialAnalysisStartInput): Promise<InitialAnalysisStartResult> {
    const prepared = readPreparedInput(input);
    if (prepared === null) return DENIED;

    let projectDecision: unknown;
    try {
      projectDecision = await this.projectAuthorization.authorize({
        session: prepared.session,
        projectId: prepared.projectId,
        operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
      });
    } catch {
      return DENIED;
    }
    const allowedProject = readAllowedProjectAuthorization(
      projectDecision,
      prepared.projectId,
    );
    if (allowedProject === null) {
      return DENIED;
    }

    let runnerDecision: unknown;
    try {
      runnerDecision = await this.runnerAuthorization.authorize({
        principal: prepared.runnerPrincipal,
        projectId: prepared.projectId,
        repositoryId: prepared.repositoryId,
        operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
        record: {
          projectId: prepared.projectId,
          taskId: prepared.taskId,
          repositoryId: prepared.repositoryId,
        },
      });
    } catch {
      return DENIED;
    }
    const authorizedRunner = readAllowedRunnerAuthorization(
      runnerDecision,
      prepared.projectId,
    );
    if (
      authorizedRunner === null ||
      authorizedRunner.runnerId !== prepared.runnerId
    ) {
      return DENIED;
    }

    let binding: InitialAnalysisBindingRecord;
    try {
      binding = await this.analysisBinding.issue({
        projectContext: allowedProject.projectContext,
        projectId: allowedProject.projectId,
        repositoryId: prepared.repositoryId,
        taskId: prepared.taskId,
        runnerId: authorizedRunner.runnerId,
        analystUserId: authorizedRunner.analystUserId,
        analysisMode: INITIAL_ANALYSIS_MODE,
        capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
      });
    } catch {
      return DENIED;
    }
    const trustedBinding = readBindingRecord(
      binding,
      prepared.projectId,
      prepared.repositoryId,
      prepared.taskId,
      authorizedRunner.runnerId,
      authorizedRunner.analystUserId,
    );
    if (trustedBinding === null) return DENIED;

    const delegation: InitialAnalysisRunnerDelegationInput = Object.freeze({
      projectId: trustedBinding.projectId,
      repositoryId: trustedBinding.repositoryId,
      taskId: trustedBinding.taskId,
      runnerId: trustedBinding.runnerId,
      analystUserId: trustedBinding.analystUserId,
      analysisBindingId: trustedBinding.analysisBindingId,
      analysisMode: trustedBinding.analysisMode,
      capabilities: trustedBinding.capabilities,
      baseCommitSha: trustedBinding.baseCommitSha,
      baseMapVersionId: trustedBinding.baseMapVersionId,
      baseMapRootVersion: trustedBinding.baseMapRootVersion,
      baseSourceDigest: trustedBinding.baseSourceDigest,
      expiresAt: new Date(trustedBinding.expiresAt.getTime()),
    });
    try {
      await this.runnerDelegation.delegate(delegation);
    } catch {
      if (typeof this.analysisBinding.invalidate === "function") {
        try {
          await this.analysisBinding.invalidate({
            projectContext: allowedProject.projectContext,
            analysisBindingId: trustedBinding.analysisBindingId,
          });
        } catch {
          // A failed delegation remains denied even if invalidation is unavailable.
        }
      }
      return DENIED;
    }

    return Object.freeze({
      outcome: INITIAL_ANALYSIS_STARTED_OUTCOME,
      projectId: trustedBinding.projectId,
      repositoryId: trustedBinding.repositoryId,
      taskId: trustedBinding.taskId,
      runnerId: trustedBinding.runnerId,
      analystUserId: trustedBinding.analystUserId,
      analysisBindingId: trustedBinding.analysisBindingId,
      analysisMode: trustedBinding.analysisMode,
      capabilities: trustedBinding.capabilities,
      baseCommitSha: trustedBinding.baseCommitSha,
      baseMapVersionId: trustedBinding.baseMapVersionId,
      baseMapRootVersion: trustedBinding.baseMapRootVersion,
      baseSourceDigest: trustedBinding.baseSourceDigest,
      expiresAt: new Date(trustedBinding.expiresAt.getTime()),
    });
  }
}

export function createInitialAnalysis(
  options: InitialAnalysisOptions,
): InitialAnalysis {
  return new InitialAnalysis(options);
}

export async function startInitialAnalysis(
  options: InitialAnalysisOptions,
  input: InitialAnalysisStartInput,
): Promise<InitialAnalysisStartResult> {
  return new InitialAnalysis(options).start(input);
}

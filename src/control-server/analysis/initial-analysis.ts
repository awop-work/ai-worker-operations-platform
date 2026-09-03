import {
  parseProjectId,
  parseRunnerId,
  type ProjectId,
  type RunnerId,
} from "@/src/shared/contracts.js";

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

export type InitialAnalysisRunnerCapability =
  (typeof INITIAL_ANALYSIS_RUNNER_CAPABILITIES)[number];

export type InitialAnalysisStartInput = Readonly<{
  session: unknown;
  projectId: unknown;
  repositoryId: unknown;
  runnerId: unknown;
  runnerPrincipal: unknown;
}>;

export type InitialAnalysisRunnerDelegationInput = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  runnerId: RunnerId;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly [
    "REPOSITORY_READ",
    "MAP_DRAFT_SUBMIT",
  ];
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
}>;

export type InitialAnalysisDenied = Readonly<{
  outcome: typeof INITIAL_ANALYSIS_DENIED_OUTCOME;
}>;

export type InitialAnalysisStarted = Readonly<{
  outcome: typeof INITIAL_ANALYSIS_STARTED_OUTCOME;
  projectId: ProjectId;
  repositoryId: string;
  runnerId: RunnerId;
  analysisMode: typeof INITIAL_ANALYSIS_MODE;
  capabilities: readonly ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"];
}>;

export type InitialAnalysisStartResult =
  | InitialAnalysisDenied
  | InitialAnalysisStarted;

type AuthorizationPort = Readonly<{
  authorize(input: unknown): Promise<unknown>;
}>;

type PreparedInput = Readonly<{
  session: unknown;
  projectId: ProjectId;
  repositoryId: string;
  runnerId: RunnerId;
  runnerPrincipal: unknown;
}>;

type AllowedRunnerAuthorization = Readonly<{
  runnerId: RunnerId;
}>;

const START_INPUT_FIELDS = [
  "session",
  "projectId",
  "repositoryId",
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

function readPreparedInput(value: unknown): PreparedInput | null {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, START_INPUT_FIELDS)) {
    return null;
  }

  let projectId: ProjectId;
  let runnerId: RunnerId;
  try {
    projectId = parseProjectId(readDataProperty(value, "projectId"));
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

function isAllowedProjectAuthorization(
  value: unknown,
  projectId: ProjectId,
): boolean {
  if (!isPlainRecord(value)) return false;
  if (
    readDataProperty(value, "outcome") !== "ALLOWED" ||
    readDataProperty(value, "projectId") !== projectId ||
    readDataProperty(value, "roleKey") !== "PROJECT_ADMIN" ||
    readDataProperty(value, "operationKey") !== INITIAL_ANALYSIS_PROJECT_OPERATION
  ) {
    return false;
  }

  const projectContext = readDataProperty(value, "projectContext");
  return (
    isPlainRecord(projectContext) &&
    readDataProperty(projectContext, "projectId") === projectId
  );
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

  const projectContext = readDataProperty(value, "projectContext");
  if (
    isPlainRecord(projectContext) &&
    readDataProperty(projectContext, "projectId") === projectId
  ) {
    try {
      return Object.freeze({
        runnerId: parseRunnerId(readDataProperty(value, "runnerId")),
      });
    } catch {
      return null;
    }
  }
  return null;
}

export class InitialAnalysis {
  private readonly projectAuthorization: AuthorizationPort;
  private readonly runnerAuthorization: AuthorizationPort;
  private readonly runnerDelegation: InitialAnalysisRunnerDelegationPort;

  constructor(options: InitialAnalysisOptions) {
    if (
      !isAuthorizationPort(options.projectAuthorization) ||
      !isAuthorizationPort(options.runnerAuthorization) ||
      !isDelegationPort(options.runnerDelegation)
    ) {
      throw new TypeError("Initial analysis dependencies are unavailable.");
    }

    this.projectAuthorization = options.projectAuthorization;
    this.runnerAuthorization = options.runnerAuthorization;
    this.runnerDelegation = options.runnerDelegation;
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
    if (!isAllowedProjectAuthorization(projectDecision, prepared.projectId)) {
      return DENIED;
    }

    let runnerDecision: unknown;
    try {
      runnerDecision = await this.runnerAuthorization.authorize({
        principal: prepared.runnerPrincipal,
        projectId: prepared.projectId,
        repositoryId: prepared.repositoryId,
        operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
        record: { projectId: prepared.projectId },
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

    const delegation: InitialAnalysisRunnerDelegationInput = Object.freeze({
      projectId: prepared.projectId,
      repositoryId: prepared.repositoryId,
      runnerId: authorizedRunner.runnerId,
      analysisMode: INITIAL_ANALYSIS_MODE,
      capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    });
    try {
      await this.runnerDelegation.delegate(delegation);
    } catch {
      return DENIED;
    }

    return Object.freeze({
      outcome: INITIAL_ANALYSIS_STARTED_OUTCOME,
      projectId: prepared.projectId,
      repositoryId: prepared.repositoryId,
      runnerId: authorizedRunner.runnerId,
      analysisMode: INITIAL_ANALYSIS_MODE,
      capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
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

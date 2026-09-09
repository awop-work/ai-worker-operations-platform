import { randomUUID } from "node:crypto";

import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseCommandId,
  parseOperationId,
  parseProjectId,
  parseRestoreGeneration,
  parseResultId,
  parseRunnerId,
  type CommandId,
  type OperationId,
  type ProjectId,
  type ResultId,
  type RestoreGeneration,
  type RunnerId,
} from "@/src/awop-protocol/contracts";
import {
  OperationValidationError,
  computePayloadDigest,
  validateOperationIdentity,
} from "@/src/shared/operation-identity.js";
import {
  REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
  REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE,
  REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED_CODE,
  RequesterRunnerSupervisorContractError,
  REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS,
  REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS,
  createRequesterRunnerSupervisorCommand,
  createRequesterRunnerSupervisorResult,
  hasMatchingRequesterRunnerSupervisorContext,
  parseRequesterRunnerSupervisorResult,
  type RequesterRunnerSupervisorCommand,
  type RequesterRunnerSupervisorCommandInput,
  type RequesterRunnerSupervisorCommandKind,
  type RequesterRunnerSupervisorContractErrorCode,
  type RequesterRunnerSupervisorContractVersionId,
  type RequesterRunnerSupervisorRequestId,
  type RequesterRunnerSupervisorResult,
  type RequesterRunnerSupervisorResultInput,
  type RequesterRunnerSupervisorRequiredAction,
  type RequesterRunnerSupervisorWaitingReason,
} from "./requester-runner-supervisor-contract.js";

export type RequesterRunnerSupervisorAuthorizationInput = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  requestId: RequesterRunnerSupervisorRequestId;
  requesterUserId: string;
  runnerId: RunnerId;
  contractVersionId: RequesterRunnerSupervisorContractVersionId;
  restoreGeneration: RestoreGeneration;
}>;

/**
 * This snapshot is returned by a server-owned reader after it has re-read the
 * Request, Runner, project binding, membership, and session state.  The
 * client never supplies this value and no credential is present in it.
 */
export type RequesterRunnerSupervisorAuthorizationSnapshot = Readonly<{
  request: Readonly<{
    projectId: unknown;
    requestId: unknown;
    requesterUserId: unknown;
  }>;
  runner: Readonly<{
    runnerId: unknown;
    ownerUserId: unknown;
    status: unknown;
  }>;
  projectBinding: Readonly<{
    projectId: unknown;
    runnerId: unknown;
    status: unknown;
  }>;
  currentRestoreGeneration: unknown;
}>;

export type RequesterRunnerSupervisorAuthorizationDecision =
  | Readonly<{
      outcome: "ALLOWED";
      state: RequesterRunnerSupervisorAuthorizationSnapshot;
    }>
  | Readonly<{
      outcome: "WAITING";
      reason: RequesterRunnerSupervisorWaitingReason;
      requiredAction: RequesterRunnerSupervisorRequiredAction;
    }>
  | Readonly<{
      outcome: "DENIED";
    }>;

type RequesterRunnerSupervisorAuthorizationMethod = (
  input: RequesterRunnerSupervisorAuthorizationInput,
) =>
  | RequesterRunnerSupervisorAuthorizationDecision
  | RequesterRunnerSupervisorAuthorizationSnapshot
  | Promise<
      | RequesterRunnerSupervisorAuthorizationDecision
      | RequesterRunnerSupervisorAuthorizationSnapshot
    >;

/**
 * The Control Server supplies this port.  Keeping the read behind a port
 * makes the contract testable without making a second transport or exposing
 * Prisma rows to the Runner boundary.
 */
export interface RequesterRunnerSupervisorAuthorizationPort {
  inspect?: RequesterRunnerSupervisorAuthorizationMethod;
  /** Alias for existing authorization adapters that name the read authorize. */
  authorize?: RequesterRunnerSupervisorAuthorizationMethod;
}

export interface RequesterRunnerSupervisorCommandSender {
  send(command: RequesterRunnerSupervisorCommand): unknown | Promise<unknown>;
}

export type RequesterRunnerSupervisorDispatchInput = Readonly<{
  projectContext: unknown;
  projectId: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  runnerId: unknown;
  contractVersionId: unknown;
  commandKind: unknown;
  restoreGeneration: unknown;
}>;

export type RequesterRunnerSupervisorDispatchOptions = Readonly<{
  authorization: RequesterRunnerSupervisorAuthorizationPort;
  sender?: RequesterRunnerSupervisorCommandSender;
  operationIdFactory?: () => unknown;
  commandIdFactory?: () => unknown;
  resultIdFactory?: () => unknown;
  currentRestoreGeneration?:
    | unknown
    | ((command: RequesterRunnerSupervisorCommand) => unknown | Promise<unknown>);
}>;

export type RequesterRunnerSupervisorDispatchResult =
  | Readonly<{
      outcome: "ISSUED";
      command: RequesterRunnerSupervisorCommand;
    }>
  | Readonly<{
      outcome: "REPLAY";
      command: RequesterRunnerSupervisorCommand;
    }>
  | Readonly<{
      outcome: "WAITING";
      result: RequesterRunnerSupervisorResult;
    }>
  | Readonly<{
      outcome: "REJECTED";
      code: RequesterRunnerSupervisorContractErrorCode;
    }>;

export type RequesterRunnerSupervisorResultAcceptance =
  | Readonly<{
      outcome: "ACCEPTED";
      result: RequesterRunnerSupervisorResult;
    }>
  | Readonly<{
      outcome: "REPLAY";
      result: RequesterRunnerSupervisorResult;
    }>
  | Readonly<{
      outcome: "REJECTED";
      code: RequesterRunnerSupervisorContractErrorCode;
    }>;

type PreparedDispatch = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  requestId: RequesterRunnerSupervisorRequestId;
  requesterUserId: string;
  runnerId: RunnerId;
  contractVersionId: RequesterRunnerSupervisorContractVersionId;
  commandKind: RequesterRunnerSupervisorCommandKind;
  restoreGeneration: RestoreGeneration;
}>;

type ParsedAuthorizationState = Readonly<{
  request: Readonly<{
    projectId: ProjectId;
    requestId: RequesterRunnerSupervisorRequestId;
    requesterUserId: string;
  }>;
  runner: Readonly<{
    runnerId: RunnerId;
    ownerUserId: string;
    status: RunnerStatus;
  }>;
  projectBinding: Readonly<{
    projectId: ProjectId;
    runnerId: RunnerId;
    status: ProjectBindingStatus;
  }>;
  currentRestoreGeneration: RestoreGeneration;
}>;

type RunnerStatus = "PAUSED" | "AVAILABLE" | "OFFLINE" | "REVOKED";
type ProjectBindingStatus = "ACTIVE" | "ALLOWED" | "REVOKED";

type WaitingDecision = Readonly<{
  outcome: "WAITING";
  reason: RequesterRunnerSupervisorWaitingReason;
  requiredAction: RequesterRunnerSupervisorRequiredAction;
}>;

const RUNNER_STATUSES: readonly RunnerStatus[] = [
  "PAUSED",
  "AVAILABLE",
  "OFFLINE",
  "REVOKED",
];
const PROJECT_BINDING_STATUSES: readonly ProjectBindingStatus[] = [
  "ACTIVE",
  "ALLOWED",
  "REVOKED",
];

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

function isPort(value: unknown): value is object {
  return (
    (typeof value === "object" && value !== null) ||
    typeof value === "function"
  );
}

function hasOwn(record: Record<string, unknown>, field: string): boolean {
  try {
    return Object.prototype.hasOwnProperty.call(record, field);
  } catch {
    return false;
  }
}

function readDataProperty(
  record: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new Error("not a data property");
    }
    return descriptor.value;
  } catch {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }
}

function readRequired(
  record: Record<string, unknown>,
  field: string,
): unknown {
  if (!hasOwn(record, field)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }
  return readDataProperty(record, field);
}

function assertClosedDispatchInput(
  value: unknown,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }

  const fields = new Set([
    "projectContext",
    "projectId",
    "requestId",
    "requesterUserId",
    "runnerId",
    "contractVersionId",
    "commandKind",
    "restoreGeneration",
  ]);
  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }
  for (const key of ownKeys) {
    if (typeof key !== "string" || !fields.has(key)) {
      throw new RequesterRunnerSupervisorContractError(
        REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
      );
    }
    readDataProperty(value, key);
  }
  return value;
}

function parseLocalIdentifier(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }
  return value;
}

function parseCommandKind(value: unknown): RequesterRunnerSupervisorCommandKind {
  if (value !== "CLARIFY" && value !== "DRAFT") {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
    );
  }
  return value;
}

function parseRunnerStatus(value: unknown): RunnerStatus {
  if (!RUNNER_STATUSES.some((status) => status === value)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }
  return value as RunnerStatus;
}

function parseBindingStatus(value: unknown): ProjectBindingStatus {
  if (!PROJECT_BINDING_STATUSES.some((status) => status === value)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }
  return value as ProjectBindingStatus;
}

function parseWaitingReason(value: unknown): RequesterRunnerSupervisorWaitingReason {
  if (!REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS.some((reason) => reason === value)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE,
    );
  }
  return value as RequesterRunnerSupervisorWaitingReason;
}

function parseRequiredAction(value: unknown): RequesterRunnerSupervisorRequiredAction {
  if (
    !REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS.some(
      (action) => action === value,
    )
  ) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE,
    );
  }
  return value as RequesterRunnerSupervisorRequiredAction;
}

function parsePreparedDispatch(value: unknown): PreparedDispatch {
  const input = assertClosedDispatchInput(value);

  const projectContext = requireProjectContext(
    readRequired(input, "projectContext"),
  );
  const projectId = parseProjectId(readRequired(input, "projectId"));
  if (projectId !== projectContext.projectId) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }

  return Object.freeze({
    projectContext,
    projectId,
    requestId: parseLocalIdentifier(readRequired(input, "requestId")),
    requesterUserId: parseLocalIdentifier(
      readRequired(input, "requesterUserId"),
    ),
    runnerId: parseRunnerId(readRequired(input, "runnerId")),
    contractVersionId: parseLocalIdentifier(
      readRequired(input, "contractVersionId"),
    ),
    commandKind: parseCommandKind(readRequired(input, "commandKind")),
    restoreGeneration: parseRestoreGeneration(
      readRequired(input, "restoreGeneration"),
    ),
  });
}

function parseAuthorizationState(
  value: unknown,
): ParsedAuthorizationState {
  if (!isPlainRecord(value)) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }

  const requestValue = readRequired(value, "request");
  const runnerValue = readRequired(value, "runner");
  const bindingValue = readRequired(value, "projectBinding");
  if (
    !isPlainRecord(requestValue) ||
    !isPlainRecord(runnerValue) ||
    !isPlainRecord(bindingValue)
  ) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }

  return Object.freeze({
    request: Object.freeze({
      projectId: parseProjectId(readRequired(requestValue, "projectId")),
      requestId: parseLocalIdentifier(readRequired(requestValue, "requestId")),
      requesterUserId: parseLocalIdentifier(
        readRequired(requestValue, "requesterUserId"),
      ),
    }),
    runner: Object.freeze({
      runnerId: parseRunnerId(readRequired(runnerValue, "runnerId")),
      ownerUserId: parseLocalIdentifier(
        readRequired(runnerValue, "ownerUserId"),
      ),
      status: parseRunnerStatus(readRequired(runnerValue, "status")),
    }),
    projectBinding: Object.freeze({
      projectId: parseProjectId(
        readRequired(bindingValue, "projectId"),
      ),
      runnerId: parseRunnerId(readRequired(bindingValue, "runnerId")),
      status: parseBindingStatus(readRequired(bindingValue, "status")),
    }),
    currentRestoreGeneration: parseRestoreGeneration(
      readRequired(value, "currentRestoreGeneration"),
    ),
  });
}

function waitingForRunnerStatus(status: RunnerStatus): WaitingDecision | undefined {
  if (status === "AVAILABLE") {
    return undefined;
  }
  if (status === "OFFLINE") {
    return Object.freeze({
      outcome: "WAITING",
      reason: "RUNNER_OFFLINE",
      requiredAction: "RECONNECT_RUNNER",
    });
  }
  if (status === "PAUSED") {
    return Object.freeze({
      outcome: "WAITING",
      reason: "RUNNER_PAUSED",
      requiredAction: "MAKE_RUNNER_AVAILABLE",
    });
  }
  return Object.freeze({
    outcome: "WAITING",
    reason: "RUNNER_UNAVAILABLE",
    requiredAction: "CONTACT_PROJECT_ADMIN",
  });
}

function authorizeSnapshot(
  input: PreparedDispatch,
  snapshot: ParsedAuthorizationState,
): WaitingDecision | undefined {
  if (
    snapshot.currentRestoreGeneration !== input.restoreGeneration ||
    snapshot.request.projectId !== input.projectId ||
    snapshot.request.requestId !== input.requestId ||
    snapshot.request.requesterUserId !== input.requesterUserId ||
    snapshot.runner.runnerId !== input.runnerId ||
    snapshot.runner.ownerUserId !== input.requesterUserId ||
    snapshot.projectBinding.projectId !== input.projectId ||
    snapshot.projectBinding.runnerId !== input.runnerId
  ) {
    throw new RequesterRunnerSupervisorContractError(
      REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
    );
  }

  if (
    snapshot.projectBinding.status !== "ACTIVE" &&
    snapshot.projectBinding.status !== "ALLOWED"
  ) {
    return Object.freeze({
      outcome: "WAITING",
      reason: "PROJECT_BINDING_UNAVAILABLE",
      requiredAction: "RESTORE_PROJECT_BINDING",
    });
  }

  return waitingForRunnerStatus(snapshot.runner.status);
}

function makeContractError(
  code: RequesterRunnerSupervisorContractErrorCode,
): RequesterRunnerSupervisorContractError {
  return new RequesterRunnerSupervisorContractError(code);
}

function rejected(
  code: RequesterRunnerSupervisorContractErrorCode,
): Readonly<{ outcome: "REJECTED"; code: RequesterRunnerSupervisorContractErrorCode }> {
  return Object.freeze({ outcome: "REJECTED", code });
}

function mapOperationValidationError(
  error: unknown,
): RequesterRunnerSupervisorContractErrorCode {
  if (!(error instanceof OperationValidationError)) {
    return REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE;
  }
  switch (error.code) {
    case "STALE_RESTORE_GENERATION":
    case "FUTURE_RESTORE_GENERATION":
      return REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE;
    case "OPERATION_PAYLOAD_MISMATCH":
      return REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE;
    default:
      return REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE;
  }
}

export type ValidateRequesterRunnerSupervisorResultOptions = Readonly<{
  currentRestoreGeneration: RestoreGeneration | number;
  previous?: RequesterRunnerSupervisorResult;
  expectedCommand?: RequesterRunnerSupervisorCommand;
}>;

/** Validate one Runner Result through the shared Envelope identity rules. */
export async function validateRequesterRunnerSupervisorResult(
  value: unknown,
  options: ValidateRequesterRunnerSupervisorResultOptions,
): Promise<RequesterRunnerSupervisorResult> {
  let result: RequesterRunnerSupervisorResult;
  try {
    result = parseRequesterRunnerSupervisorResult(value);
  } catch {
    throw makeContractError(REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE);
  }

  try {
    await validateOperationIdentity(result, {
      currentRestoreGeneration: options.currentRestoreGeneration,
      previous: options.previous,
    });
  } catch (error: unknown) {
    throw makeContractError(mapOperationValidationError(error));
  }

  if (
    options.expectedCommand !== undefined &&
    (!hasMatchingRequesterRunnerSupervisorContext(options.expectedCommand, result) ||
      options.expectedCommand.restoreGeneration !== result.restoreGeneration)
  ) {
    throw makeContractError(
      REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH_CODE,
    );
  }

  return result;
}

function normalizeAuthorizationDecision(
  value: unknown,
):
  | Readonly<{ outcome: "DENIED" }>
  | WaitingDecision
  | Readonly<{ outcome: "ALLOWED"; state: ParsedAuthorizationState }> {
  if (!isPlainRecord(value)) {
    return { outcome: "DENIED" };
  }

  const outcome = hasOwn(value, "outcome")
    ? readDataProperty(value, "outcome")
    : undefined;
  if (outcome === "DENIED") {
    return { outcome: "DENIED" };
  }
  if (outcome === "WAITING") {
    try {
      return Object.freeze({
        outcome: "WAITING",
        reason: parseWaitingReason(readRequired(value, "reason")),
        requiredAction: parseRequiredAction(
          readRequired(value, "requiredAction"),
        ),
      });
    } catch {
      return { outcome: "DENIED" };
    }
  }

  try {
    const state = parseAuthorizationState(
      outcome === "ALLOWED" ? readRequired(value, "state") : value,
    );
    return Object.freeze({ outcome: "ALLOWED", state });
  } catch {
    return { outcome: "DENIED" };
  }
}

function createOperationId(factory: () => unknown): OperationId {
  try {
    return parseOperationId(factory());
  } catch {
    throw makeContractError(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

function createCommandId(factory: () => unknown): CommandId {
  try {
    return parseCommandId(factory());
  } catch {
    throw makeContractError(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

function createResultId(factory: () => unknown): ResultId {
  try {
    return parseResultId(factory());
  } catch {
    throw makeContractError(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

function defaultIdFactory(): string {
  return randomUUID();
}

function makeCommandInput(
  dispatch: PreparedDispatch,
  operationId: OperationId,
  commandId: CommandId,
  payloadDigest: string,
): RequesterRunnerSupervisorCommandInput {
  return {
    operationId,
    commandId,
    payloadDigest,
    restoreGeneration: dispatch.restoreGeneration,
    projectId: dispatch.projectId,
    runnerId: dispatch.runnerId,
    requestId: dispatch.requestId,
    requesterUserId: dispatch.requesterUserId,
    contractVersionId: dispatch.contractVersionId,
    commandKind: dispatch.commandKind,
  };
}

async function makeWaitingResult(
  dispatch: PreparedDispatch,
  decision: WaitingDecision,
  operationId: OperationId,
  resultId: ResultId,
): Promise<RequesterRunnerSupervisorResult> {
  const payload = {
    projectId: dispatch.projectId,
    requestId: dispatch.requestId,
    requesterUserId: dispatch.requesterUserId,
    runnerId: dispatch.runnerId,
    contractVersionId: dispatch.contractVersionId,
    resultKind: "WAITING" as const,
    reason: decision.reason,
    requiredAction: decision.requiredAction,
  };
  const payloadDigest = await computePayloadDigest(payload);
  const input: RequesterRunnerSupervisorResultInput = {
    operationId,
    resultId,
    payloadDigest,
    restoreGeneration: dispatch.restoreGeneration,
    projectId: dispatch.projectId,
    runnerId: dispatch.runnerId,
    requestId: dispatch.requestId,
    requesterUserId: dispatch.requesterUserId,
    contractVersionId: dispatch.contractVersionId,
    resultKind: payload.resultKind,
    reason: payload.reason,
    requiredAction: payload.requiredAction,
  };
  return createRequesterRunnerSupervisorResult(input);
}

export class RequesterRunnerSupervisor {
  private readonly authorization: RequesterRunnerSupervisorAuthorizationPort;
  private readonly sender: RequesterRunnerSupervisorCommandSender | undefined;
  private readonly operationIdFactory: () => unknown;
  private readonly commandIdFactory: () => unknown;
  private readonly resultIdFactory: () => unknown;
  private readonly currentRestoreGeneration:
    | unknown
    | ((command: RequesterRunnerSupervisorCommand) => unknown | Promise<unknown>);
  private readonly commands = new Map<string, RequesterRunnerSupervisorCommand>();
  private readonly acceptedResults = new Map<string, RequesterRunnerSupervisorResult>();
  private readonly acceptedResultIds = new Map<string, RequesterRunnerSupervisorResult>();

  constructor(options: RequesterRunnerSupervisorDispatchOptions) {
    if (!isPlainRecord(options) || !isPort(options.authorization)) {
      throw makeContractError(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
    }
    this.authorization = options.authorization;
    this.sender = options.sender;
    this.operationIdFactory = options.operationIdFactory ?? defaultIdFactory;
    this.commandIdFactory = options.commandIdFactory ?? defaultIdFactory;
    this.resultIdFactory = options.resultIdFactory ?? defaultIdFactory;
    this.currentRestoreGeneration =
      options.currentRestoreGeneration ?? undefined;
  }

  async dispatch(
    value: RequesterRunnerSupervisorDispatchInput,
  ): Promise<RequesterRunnerSupervisorDispatchResult> {
    let dispatch: PreparedDispatch;
    try {
      dispatch = parsePreparedDispatch(value);
    } catch (error: unknown) {
      if (error instanceof RequesterRunnerSupervisorContractError) {
        return rejected(error.code);
      }
      return rejected(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
    }

    let rawAuthorization: unknown;
    try {
      const authorizationMethod =
        this.authorization.inspect ?? this.authorization.authorize;
      if (authorizationMethod === undefined) {
        return rejected(REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE);
      }
      rawAuthorization = await authorizationMethod.call(this.authorization, {
        projectContext: dispatch.projectContext,
        projectId: dispatch.projectId,
        requestId: dispatch.requestId,
        requesterUserId: dispatch.requesterUserId,
        runnerId: dispatch.runnerId,
        contractVersionId: dispatch.contractVersionId,
        restoreGeneration: dispatch.restoreGeneration,
      });
    } catch {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE);
    }

    const authorization = normalizeAuthorizationDecision(rawAuthorization);
    if (authorization.outcome === "DENIED") {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE);
    }

    let waitingDecision: WaitingDecision | undefined;
    if (authorization.outcome === "WAITING") {
      waitingDecision = authorization;
    } else {
      try {
        waitingDecision = authorizeSnapshot(
          dispatch,
          authorization.state,
        );
      } catch (error: unknown) {
        if (error instanceof RequesterRunnerSupervisorContractError) {
          return rejected(error.code);
        }
        return rejected(REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE);
      }
    }

    let operationId: OperationId;
    try {
      operationId = createOperationId(this.operationIdFactory);
    } catch (error: unknown) {
      if (error instanceof RequesterRunnerSupervisorContractError) {
        return rejected(error.code);
      }
      return rejected(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
    }

    if (waitingDecision !== undefined) {
      try {
        const result = await makeWaitingResult(
          dispatch,
          waitingDecision,
          operationId,
          createResultId(this.resultIdFactory),
        );
        return Object.freeze({ outcome: "WAITING", result });
      } catch (error: unknown) {
        if (error instanceof RequesterRunnerSupervisorContractError) {
          return rejected(error.code);
        }
        return rejected(REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE);
      }
    }

    let command: RequesterRunnerSupervisorCommand;
    try {
      const commandId = createCommandId(this.commandIdFactory);
      const payload = {
        commandKind: dispatch.commandKind,
        projectId: dispatch.projectId,
        requestId: dispatch.requestId,
        requesterUserId: dispatch.requesterUserId,
        runnerId: dispatch.runnerId,
        contractVersionId: dispatch.contractVersionId,
      };
      const payloadDigest = await computePayloadDigest(payload);
      command = createRequesterRunnerSupervisorCommand(
        makeCommandInput(dispatch, operationId, commandId, payloadDigest),
      );
    } catch (error: unknown) {
      if (error instanceof RequesterRunnerSupervisorContractError) {
        return rejected(error.code);
      }
      return rejected(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
    }

    const previousCommand = this.commands.get(command.operationId);
    if (previousCommand !== undefined) {
      if (previousCommand.restoreGeneration !== command.restoreGeneration) {
        return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE);
      }
      try {
        const decision = await validateOperationIdentity(command, {
          currentRestoreGeneration: command.restoreGeneration,
          previous: previousCommand,
        });
        if (decision === "replay") {
          return Object.freeze({ outcome: "REPLAY", command: previousCommand });
        }
      } catch (error: unknown) {
        return rejected(mapOperationValidationError(error));
      }
    }

    this.commands.set(command.operationId, command);
    if (this.sender !== undefined) {
      try {
        await this.sender.send(command);
      } catch {
        this.commands.delete(command.operationId);
        return rejected(REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED_CODE);
      }
    }

    return Object.freeze({ outcome: "ISSUED", command });
  }

  async issue(
    value: RequesterRunnerSupervisorDispatchInput,
  ): Promise<RequesterRunnerSupervisorDispatchResult> {
    return this.dispatch(value);
  }

  async issueCommand(
    value: RequesterRunnerSupervisorDispatchInput,
  ): Promise<RequesterRunnerSupervisorCommand> {
    const dispatched = await this.dispatch(value);
    if (dispatched.outcome === "ISSUED" || dispatched.outcome === "REPLAY") {
      return dispatched.command;
    }
    throw makeContractError(
      dispatched.outcome === "WAITING"
        ? REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE
        : dispatched.code,
    );
  }

  async acceptResult(
    value: unknown,
  ): Promise<RequesterRunnerSupervisorResultAcceptance> {
    let result: RequesterRunnerSupervisorResult;
    try {
      result = parseRequesterRunnerSupervisorResult(value);
    } catch {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE);
    }

    const command = this.commands.get(result.operationId);
    if (command === undefined) {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN_CODE);
    }

    if (result.restoreGeneration !== command.restoreGeneration) {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE);
    }

    let currentRestoreGeneration: RestoreGeneration;
    try {
      const configured = this.currentRestoreGeneration;
      const valueFromSource =
        typeof configured === "function"
          ? await configured(command)
          : configured === undefined
            ? command.restoreGeneration
            : configured;
      currentRestoreGeneration = parseRestoreGeneration(valueFromSource);
    } catch {
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE);
    }

    // Validate the current generation and payload digest before consulting the
    // result-id replay index. A result accepted before restore must not replay
    // merely because its result ID is already known.
    try {
      await validateOperationIdentity(result, {
        currentRestoreGeneration,
      });
    } catch (error: unknown) {
      return rejected(mapOperationValidationError(error));
    }

    const duplicateResultId = this.acceptedResultIds.get(result.resultId);
    if (duplicateResultId !== undefined) {
      if (
        duplicateResultId.operationId === result.operationId &&
        duplicateResultId.payloadDigest === result.payloadDigest
      ) {
        return Object.freeze({ outcome: "REPLAY", result: duplicateResultId });
      }
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE);
    }

    const previous = this.acceptedResults.get(result.operationId);
    try {
      await validateRequesterRunnerSupervisorResult(result, {
        currentRestoreGeneration,
        previous,
        expectedCommand: command,
      });
    } catch (error: unknown) {
      if (error instanceof RequesterRunnerSupervisorContractError) {
        return rejected(error.code);
      }
      return rejected(REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE);
    }

    if (previous !== undefined) {
      return Object.freeze({ outcome: "REPLAY", result: previous });
    }

    this.acceptedResults.set(result.operationId, result);
    this.acceptedResultIds.set(result.resultId, result);
    return Object.freeze({ outcome: "ACCEPTED", result });
  }

  getCommand(operationId: unknown): RequesterRunnerSupervisorCommand | undefined {
    try {
      return this.commands.get(parseOperationId(operationId));
    } catch {
      return undefined;
    }
  }
}

export class MockRequesterRunnerSupervisor
  implements RequesterRunnerSupervisorCommandSender
{
  readonly receivedCommands: RequesterRunnerSupervisorCommand[] = [];

  async send(command: RequesterRunnerSupervisorCommand): Promise<void> {
    this.receivedCommands.push(command);
  }
}

export function createRequesterRunnerSupervisor(
  options: RequesterRunnerSupervisorDispatchOptions,
): RequesterRunnerSupervisor {
  return new RequesterRunnerSupervisor(options);
}

export const createSupervisor = createRequesterRunnerSupervisor;

export type { RequesterRunnerSupervisorCommand };
export type SupervisorCommand = RequesterRunnerSupervisorCommand;
export type SupervisorResult = RequesterRunnerSupervisorResult;

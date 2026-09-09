import {
  SHARED_SCHEMA_VERSION,
  createEnvelope,
  parseCommandId,
  parseOperationId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseResultId,
  parseRunnerId,
  parseSchemaVersion,
  validateEnvelope,
  type CommandId,
  type ProjectId,
  type ResultId,
  type RunnerId,
  type SchemaVersion,
  type VersionedEnvelope,
} from "@/src/awop-protocol/contracts";

export const REQUESTER_RUNNER_SUPERVISOR_SCHEMA_VERSION =
  SHARED_SCHEMA_VERSION;
export const REQUESTER_RUNNER_SUPERVISOR_CONTRACT_VERSION = 1 as const;

export const REQUESTER_RUNNER_SUPERVISOR_COMMAND_KINDS = [
  "CLARIFY",
  "DRAFT",
] as const;
export type RequesterRunnerSupervisorCommandKind =
  (typeof REQUESTER_RUNNER_SUPERVISOR_COMMAND_KINDS)[number];

export const REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS = [
  "CLARIFYING_PROPOSAL",
  "DRAFT_PROPOSAL",
  "WAITING",
  "FAILURE",
] as const;
export type RequesterRunnerSupervisorResultKind =
  (typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS)[number];

export const REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS = [
  "RUNNER_OFFLINE",
  "RUNNER_PAUSED",
  "RUNNER_UNAVAILABLE",
  "PROJECT_BINDING_UNAVAILABLE",
] as const;
export type RequesterRunnerSupervisorWaitingReason =
  (typeof REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS)[number];

export const REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS = [
  "RECONNECT_RUNNER",
  "MAKE_RUNNER_AVAILABLE",
  "RESTORE_PROJECT_BINDING",
  "CONTACT_PROJECT_ADMIN",
] as const;
export type RequesterRunnerSupervisorRequiredAction =
  (typeof REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS)[number];

export const REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES = [
  "AUTHORIZATION_DENIED",
  "RUNNER_UNAVAILABLE",
  "INVALID_REQUEST",
  "INTERNAL_ERROR",
] as const;
export type RequesterRunnerSupervisorFailureCode =
  (typeof REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES)[number];

export const REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID" as const;
export const REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION" as const;
export const REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH" as const;
export const REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID" as const;
export const REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED_CODE =
  "REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED" as const;

export type RequesterRunnerSupervisorContractErrorCode =
  | typeof REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE
  | typeof REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED_CODE;

export type RequesterRunnerSupervisorContractField =
  | "schemaVersion"
  | "operationId"
  | "payloadDigest"
  | "restoreGeneration"
  | "payload"
  | "projectId"
  | "runnerId"
  | "commandId"
  | "resultId"
  | "requestId"
  | "requesterUserId"
  | "contractVersionId"
  | "commandKind"
  | "resultKind"
  | "reason"
  | "requiredAction"
  | "failureCode"
  | "proposal";

const ERROR_MESSAGES: Readonly<
  Record<RequesterRunnerSupervisorContractErrorCode, string>
> = {
  [REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE]:
    "Invalid Requester Runner Supervisor contract input.",
  [REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION_CODE]:
    "Unsupported Requester Runner Supervisor schema version.",
  [REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE]:
    "Requester Runner Supervisor authorization denied.",
  [REQUESTER_RUNNER_SUPERVISOR_RUNNER_UNAVAILABLE_CODE]:
    "Requester Runner Supervisor Runner is unavailable.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE]:
    "Requester Runner Supervisor result is stale.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE]:
    "Requester Runner Supervisor result is a duplicate.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE]:
    "Requester Runner Supervisor result payload does not match.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_OPERATION_UNKNOWN_CODE]:
    "Requester Runner Supervisor result operation is unknown.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_CONTEXT_MISMATCH_CODE]:
    "Requester Runner Supervisor result context does not match.",
  [REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID_CODE]:
    "Invalid Requester Runner Supervisor result.",
  [REQUESTER_RUNNER_SUPERVISOR_SEND_FAILED_CODE]:
    "Requester Runner Supervisor command could not be sent.",
};

/** Contract errors expose stable metadata only; untrusted values are omitted. */
export class RequesterRunnerSupervisorContractError extends Error {
  constructor(
    readonly code: RequesterRunnerSupervisorContractErrorCode,
    readonly field?: RequesterRunnerSupervisorContractField,
  ) {
    const message =
      code === REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Requester Runner Supervisor field: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "RequesterRunnerSupervisorContractError";
  }
}

export { RequesterRunnerSupervisorContractError as RequesterRunnerSupervisorError };
export type RequesterRunnerSupervisorErrorCode =
  RequesterRunnerSupervisorContractErrorCode;

type ContractRecord = Record<string, unknown>;
type LocalIdentifier = string;

export type RequesterRunnerSupervisorRequestId = LocalIdentifier;
export type RequesterRunnerSupervisorContractVersionId = LocalIdentifier;
export type RequesterRunnerSupervisorProposal = Readonly<
  Record<string, unknown>
>;

export type RequesterRunnerSupervisorCommandPayload = Readonly<{
  commandKind: RequesterRunnerSupervisorCommandKind;
  projectId: ProjectId;
  requestId: RequesterRunnerSupervisorRequestId;
  requesterUserId: LocalIdentifier;
  runnerId: RunnerId;
  contractVersionId: RequesterRunnerSupervisorContractVersionId;
}>;

export type RequesterRunnerSupervisorCommand =
  VersionedEnvelope<RequesterRunnerSupervisorCommandPayload> &
    Readonly<{
      projectId: ProjectId;
      runnerId: RunnerId;
      commandId: CommandId;
    }>;

type RequesterRunnerSupervisorResultBase = Readonly<{
  projectId: ProjectId;
  requestId: RequesterRunnerSupervisorRequestId;
  requesterUserId: LocalIdentifier;
  runnerId: RunnerId;
  contractVersionId: RequesterRunnerSupervisorContractVersionId;
}>;

export type RequesterRunnerSupervisorClarifyingProposalPayload =
  RequesterRunnerSupervisorResultBase &
    Readonly<{
      resultKind: "CLARIFYING_PROPOSAL";
      proposal: RequesterRunnerSupervisorProposal;
    }>;

export type RequesterRunnerSupervisorDraftProposalPayload =
  RequesterRunnerSupervisorResultBase &
    Readonly<{
      resultKind: "DRAFT_PROPOSAL";
      proposal: RequesterRunnerSupervisorProposal;
    }>;

export type RequesterRunnerSupervisorWaitingPayload =
  RequesterRunnerSupervisorResultBase &
    Readonly<{
      resultKind: "WAITING";
      reason: RequesterRunnerSupervisorWaitingReason;
      requiredAction: RequesterRunnerSupervisorRequiredAction;
    }>;

export type RequesterRunnerSupervisorFailurePayload =
  RequesterRunnerSupervisorResultBase &
    Readonly<{
      resultKind: "FAILURE";
      failureCode: RequesterRunnerSupervisorFailureCode;
    }>;

export type RequesterRunnerSupervisorResultPayload =
  | RequesterRunnerSupervisorClarifyingProposalPayload
  | RequesterRunnerSupervisorDraftProposalPayload
  | RequesterRunnerSupervisorWaitingPayload
  | RequesterRunnerSupervisorFailurePayload;

export type RequesterRunnerSupervisorResult =
  VersionedEnvelope<RequesterRunnerSupervisorResultPayload> &
    Readonly<{
      projectId: ProjectId;
      runnerId: RunnerId;
      resultId: ResultId;
    }>;

export type RequesterRunnerSupervisorCommandInput = Readonly<{
  schemaVersion?: unknown;
  operationId: unknown;
  payloadDigest: unknown;
  restoreGeneration: unknown;
  projectId: unknown;
  runnerId: unknown;
  commandId: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  contractVersionId: unknown;
  commandKind: unknown;
}>;

type ResultInputBase = Readonly<{
  schemaVersion?: unknown;
  operationId: unknown;
  payloadDigest: unknown;
  restoreGeneration: unknown;
  projectId: unknown;
  runnerId: unknown;
  resultId: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  contractVersionId: unknown;
  resultKind: unknown;
}>;

export type RequesterRunnerSupervisorResultInput = ResultInputBase &
  Readonly<{
    proposal?: unknown;
    reason?: unknown;
    requiredAction?: unknown;
    failureCode?: unknown;
  }>;

const ENVELOPE_FIELDS = [
  "schemaVersion",
  "operationId",
  "payloadDigest",
  "restoreGeneration",
  "payload",
  "projectId",
  "runnerId",
  "commandId",
  "resultId",
] as const;

const COMMAND_PAYLOAD_FIELDS = [
  "commandKind",
  "projectId",
  "requestId",
  "requesterUserId",
  "runnerId",
  "contractVersionId",
] as const;

const RESULT_BASE_FIELDS = [
  "projectId",
  "requestId",
  "requesterUserId",
  "runnerId",
  "contractVersionId",
  "resultKind",
] as const;

const PROPOSAL_RESULT_FIELDS = [...RESULT_BASE_FIELDS, "proposal"] as const;
const WAITING_RESULT_FIELDS = [
  ...RESULT_BASE_FIELDS,
  "reason",
  "requiredAction",
] as const;
const FAILURE_RESULT_FIELDS = [...RESULT_BASE_FIELDS, "failureCode"] as const;

function fail(
  code: RequesterRunnerSupervisorContractErrorCode =
    REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
  field?: RequesterRunnerSupervisorContractField,
): never {
  throw new RequesterRunnerSupervisorContractError(code, field);
}

function isPlainRecord(value: unknown): value is ContractRecord {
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

function hasOwn(record: ContractRecord, field: string): boolean {
  try {
    return Object.prototype.hasOwnProperty.call(record, field);
  } catch {
    return false;
  }
}

function readDataProperty(
  record: ContractRecord,
  field: string,
  errorField: RequesterRunnerSupervisorContractField,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, errorField);
    }
    return descriptor.value;
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, errorField);
  }
}

function readRequired(
  record: ContractRecord,
  field: RequesterRunnerSupervisorContractField,
): unknown {
  if (!hasOwn(record, field)) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, field);
  }
  return readDataProperty(record, field, field);
}

function assertClosedRecord(
  value: unknown,
  fields: readonly string[],
  errorField: RequesterRunnerSupervisorContractField,
): ContractRecord {
  if (!isPlainRecord(value)) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, errorField);
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, errorField);
  }

  const allowed = new Set(fields);
  for (const key of ownKeys) {
    if (typeof key !== "string" || !allowed.has(key)) {
      return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, errorField);
    }
    readDataProperty(value, key, errorField);
  }

  return value;
}

function parseLocalIdentifier(
  value: unknown,
  field: "requestId" | "requesterUserId" | "contractVersionId",
): LocalIdentifier {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, field);
  }
  return value;
}

function parseCommandKind(value: unknown): RequesterRunnerSupervisorCommandKind {
  if (
    value !== REQUESTER_RUNNER_SUPERVISOR_COMMAND_KINDS[0] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_COMMAND_KINDS[1]
  ) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "commandKind");
  }
  return value;
}

function parseResultKind(value: unknown): RequesterRunnerSupervisorResultKind {
  if (
    value !== REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS[0] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS[1] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS[2] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_RESULT_KINDS[3]
  ) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "resultKind");
  }
  return value;
}

function parseWaitingReason(value: unknown): RequesterRunnerSupervisorWaitingReason {
  if (
    value !== REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS[0] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS[1] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS[2] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_WAITING_REASONS[3]
  ) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "reason");
  }
  return value;
}

function parseRequiredAction(value: unknown): RequesterRunnerSupervisorRequiredAction {
  if (
    value !== REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS[0] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS[1] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS[2] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_REQUIRED_ACTIONS[3]
  ) {
    return fail(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
      "requiredAction",
    );
  }
  return value;
}

function parseFailureCode(value: unknown): RequesterRunnerSupervisorFailureCode {
  if (
    value !== REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES[0] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES[1] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES[2] &&
    value !== REQUESTER_RUNNER_SUPERVISOR_FAILURE_CODES[3]
  ) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "failureCode");
  }
  return value;
}

function parseProposal(value: unknown): RequesterRunnerSupervisorProposal {
  if (!isPlainRecord(value)) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "proposal");
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "proposal");
  }

  const copy = Object.create(null) as Record<string, unknown>;
  for (const key of ownKeys) {
    if (typeof key !== "string") {
      return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "proposal");
    }
    copy[key] = readDataProperty(value, key, "proposal");
  }

  return Object.freeze(copy);
}

function readEnvelope(value: unknown): ContractRecord {
  const record = assertClosedRecord(
    value,
    ENVELOPE_FIELDS,
    "payload",
  );
  const normalized: ContractRecord = {};

  for (const field of [
    "schemaVersion",
    "operationId",
    "payloadDigest",
    "restoreGeneration",
    "payload",
  ] as const) {
    normalized[field] = readRequired(record, field);
  }

  for (const field of [
    "projectId",
    "runnerId",
    "commandId",
    "resultId",
  ] as const) {
    if (hasOwn(record, field)) {
      normalized[field] = readDataProperty(record, field, field);
    }
  }

  return normalized;
}

function parseValidatedEnvelope(value: unknown): VersionedEnvelope<unknown> {
  let envelope: VersionedEnvelope<unknown>;
  try {
    envelope = validateEnvelope(readEnvelope(value));
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }

  if (envelope.schemaVersion !== REQUESTER_RUNNER_SUPERVISOR_SCHEMA_VERSION) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION_CODE);
  }

  return envelope;
}

function requireEnvelopeProjectId(
  envelope: VersionedEnvelope<unknown>,
): ProjectId {
  if (envelope.projectId === undefined) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "projectId");
  }
  return parseProjectId(envelope.projectId);
}

function requireEnvelopeRunnerId(
  envelope: VersionedEnvelope<unknown>,
): RunnerId {
  if (envelope.runnerId === undefined) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "runnerId");
  }
  return parseRunnerId(envelope.runnerId);
}

function sameIdentifier(left: string, right: string): boolean {
  return left === right;
}

function parseCommandPayload(
  envelope: VersionedEnvelope<unknown>,
): RequesterRunnerSupervisorCommandPayload {
  const payload = assertClosedRecord(
    envelope.payload,
    COMMAND_PAYLOAD_FIELDS,
    "payload",
  );
  const commandKind = parseCommandKind(readRequired(payload, "commandKind"));
  const projectId = parseProjectId(readRequired(payload, "projectId"));
  const requestId = parseLocalIdentifier(
    readRequired(payload, "requestId"),
    "requestId",
  );
  const requesterUserId = parseLocalIdentifier(
    readRequired(payload, "requesterUserId"),
    "requesterUserId",
  );
  const runnerId = parseRunnerId(readRequired(payload, "runnerId"));
  const contractVersionId = parseLocalIdentifier(
    readRequired(payload, "contractVersionId"),
    "contractVersionId",
  );

  const envelopeProjectId = requireEnvelopeProjectId(envelope);
  const envelopeRunnerId = requireEnvelopeRunnerId(envelope);
  if (
    envelopeProjectId !== projectId ||
    envelopeRunnerId !== runnerId ||
    envelope.commandId === undefined
  ) {
    return fail(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
      envelope.commandId === undefined ? "commandId" : "projectId",
    );
  }

  return Object.freeze({
    commandKind,
    projectId,
    requestId,
    requesterUserId,
    runnerId,
    contractVersionId,
  });
}

function parseResultPayload(
  envelope: VersionedEnvelope<unknown>,
): RequesterRunnerSupervisorResultPayload {
  const initial = assertClosedRecord(
    envelope.payload,
    [
      ...PROPOSAL_RESULT_FIELDS,
      "reason",
      "requiredAction",
      "failureCode",
    ],
    "payload",
  );
  const resultKind = parseResultKind(readRequired(initial, "resultKind"));
  const fields =
    resultKind === "CLARIFYING_PROPOSAL" || resultKind === "DRAFT_PROPOSAL"
      ? PROPOSAL_RESULT_FIELDS
      : resultKind === "WAITING"
        ? WAITING_RESULT_FIELDS
        : FAILURE_RESULT_FIELDS;
  const payload = assertClosedRecord(initial, fields, "payload");

  const projectId = parseProjectId(readRequired(payload, "projectId"));
  const requestId = parseLocalIdentifier(
    readRequired(payload, "requestId"),
    "requestId",
  );
  const requesterUserId = parseLocalIdentifier(
    readRequired(payload, "requesterUserId"),
    "requesterUserId",
  );
  const runnerId = parseRunnerId(readRequired(payload, "runnerId"));
  const contractVersionId = parseLocalIdentifier(
    readRequired(payload, "contractVersionId"),
    "contractVersionId",
  );

  const envelopeProjectId = requireEnvelopeProjectId(envelope);
  const envelopeRunnerId = requireEnvelopeRunnerId(envelope);
  if (
    envelopeProjectId !== projectId ||
    envelopeRunnerId !== runnerId ||
    envelope.resultId === undefined
  ) {
    return fail(
      REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE,
      envelope.resultId === undefined ? "resultId" : "projectId",
    );
  }

  if (
    resultKind === "CLARIFYING_PROPOSAL" ||
    resultKind === "DRAFT_PROPOSAL"
  ) {
    const proposal = parseProposal(readRequired(payload, "proposal"));
    return Object.freeze({
      projectId,
      requestId,
      requesterUserId,
      runnerId,
      contractVersionId,
      resultKind,
      proposal,
    });
  }

  if (resultKind === "WAITING") {
    return Object.freeze({
      projectId,
      requestId,
      requesterUserId,
      runnerId,
      contractVersionId,
      resultKind,
      reason: parseWaitingReason(readRequired(payload, "reason")),
      requiredAction: parseRequiredAction(
        readRequired(payload, "requiredAction"),
      ),
    });
  }

  return Object.freeze({
    projectId,
    requestId,
    requesterUserId,
    runnerId,
    contractVersionId,
    resultKind,
    failureCode: parseFailureCode(readRequired(payload, "failureCode")),
  });
}

export function parseRequesterRunnerSupervisorCommand(
  value: unknown,
): RequesterRunnerSupervisorCommand {
  try {
    const envelope = parseValidatedEnvelope(value);
    const commandId = envelope.commandId;
    if (commandId === undefined) {
      return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "commandId");
    }
    const payload = parseCommandPayload(envelope);
    return Object.freeze({
      ...envelope,
      commandId,
      projectId: payload.projectId,
      runnerId: payload.runnerId,
      payload,
    });
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

export function parseRequesterRunnerSupervisorResult(
  value: unknown,
): RequesterRunnerSupervisorResult {
  try {
    const envelope = parseValidatedEnvelope(value);
    const resultId = envelope.resultId;
    if (resultId === undefined) {
      return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE, "resultId");
    }
    const payload = parseResultPayload(envelope);
    return Object.freeze({
      ...envelope,
      resultId,
      projectId: payload.projectId,
      runnerId: payload.runnerId,
      payload,
    });
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

function readFactoryRecord(
  value: unknown,
  fields: readonly string[],
): ContractRecord {
  return assertClosedRecord(
    value,
    fields,
    "payload",
  );
}

const COMMAND_FACTORY_FIELDS = [
  "schemaVersion",
  "operationId",
  "payloadDigest",
  "restoreGeneration",
  "projectId",
  "runnerId",
  "commandId",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "commandKind",
] as const;

const RESULT_FACTORY_FIELDS = [
  "schemaVersion",
  "operationId",
  "payloadDigest",
  "restoreGeneration",
  "projectId",
  "runnerId",
  "resultId",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "resultKind",
  "proposal",
  "reason",
  "requiredAction",
  "failureCode",
] as const;

function parseFactorySchemaVersion(value: unknown): SchemaVersion {
  const schemaVersion =
    value === undefined
      ? parseSchemaVersion(REQUESTER_RUNNER_SUPERVISOR_SCHEMA_VERSION)
      : parseSchemaVersion(value);
  if (schemaVersion !== REQUESTER_RUNNER_SUPERVISOR_SCHEMA_VERSION) {
    return fail(REQUESTER_RUNNER_SUPERVISOR_UNSUPPORTED_SCHEMA_VERSION_CODE);
  }
  return schemaVersion;
}

export function createRequesterRunnerSupervisorCommand(
  input: RequesterRunnerSupervisorCommandInput,
): RequesterRunnerSupervisorCommand {
  try {
    const record = readFactoryRecord(input, COMMAND_FACTORY_FIELDS);
    const schemaVersion = parseFactorySchemaVersion(
      hasOwn(record, "schemaVersion")
        ? readDataProperty(record, "schemaVersion", "schemaVersion")
        : undefined,
    );
    const payload: RequesterRunnerSupervisorCommandPayload = Object.freeze({
      commandKind: parseCommandKind(
        readRequired(record, "commandKind"),
      ),
      projectId: parseProjectId(readRequired(record, "projectId")),
      requestId: parseLocalIdentifier(
        readRequired(record, "requestId"),
        "requestId",
      ),
      requesterUserId: parseLocalIdentifier(
        readRequired(record, "requesterUserId"),
        "requesterUserId",
      ),
      runnerId: parseRunnerId(readRequired(record, "runnerId")),
      contractVersionId: parseLocalIdentifier(
        readRequired(record, "contractVersionId"),
        "contractVersionId",
      ),
    });

    return parseRequesterRunnerSupervisorCommand(
      createEnvelope({
        schemaVersion,
        operationId: parseOperationId(readRequired(record, "operationId")),
        payloadDigest: parsePayloadDigest(
          readRequired(record, "payloadDigest"),
        ),
        restoreGeneration: parseRestoreGeneration(
          readRequired(record, "restoreGeneration"),
        ),
        projectId: payload.projectId,
        runnerId: payload.runnerId,
        commandId: parseCommandId(readRequired(record, "commandId")),
        payload,
      }),
    );
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

export function createRequesterRunnerSupervisorResult(
  input: RequesterRunnerSupervisorResultInput,
): RequesterRunnerSupervisorResult {
  try {
    const record = readFactoryRecord(input, RESULT_FACTORY_FIELDS);
    const schemaVersion = parseFactorySchemaVersion(
      hasOwn(record, "schemaVersion")
        ? readDataProperty(record, "schemaVersion", "schemaVersion")
        : undefined,
    );
    const resultKind = parseResultKind(readRequired(record, "resultKind"));
    const base = {
      projectId: parseProjectId(readRequired(record, "projectId")),
      requestId: parseLocalIdentifier(
        readRequired(record, "requestId"),
        "requestId",
      ),
      requesterUserId: parseLocalIdentifier(
        readRequired(record, "requesterUserId"),
        "requesterUserId",
      ),
      runnerId: parseRunnerId(readRequired(record, "runnerId")),
      contractVersionId: parseLocalIdentifier(
        readRequired(record, "contractVersionId"),
        "contractVersionId",
      ),
    };

    let payload: RequesterRunnerSupervisorResultPayload;
    if (
      resultKind === "CLARIFYING_PROPOSAL" ||
      resultKind === "DRAFT_PROPOSAL"
    ) {
      payload = Object.freeze({
        ...base,
        resultKind,
        proposal: parseProposal(readRequired(record, "proposal")),
      });
    } else if (resultKind === "WAITING") {
      payload = Object.freeze({
        ...base,
        resultKind,
        reason: parseWaitingReason(readRequired(record, "reason")),
        requiredAction: parseRequiredAction(
          readRequired(record, "requiredAction"),
        ),
      });
    } else {
      payload = Object.freeze({
        ...base,
        resultKind,
        failureCode: parseFailureCode(readRequired(record, "failureCode")),
      });
    }

    return parseRequesterRunnerSupervisorResult(
      createEnvelope({
        schemaVersion,
        operationId: parseOperationId(readRequired(record, "operationId")),
        payloadDigest: parsePayloadDigest(
          readRequired(record, "payloadDigest"),
        ),
        restoreGeneration: parseRestoreGeneration(
          readRequired(record, "restoreGeneration"),
        ),
        projectId: payload.projectId,
        runnerId: payload.runnerId,
        resultId: parseResultId(readRequired(record, "resultId")),
        payload,
      }),
    );
  } catch (error: unknown) {
    if (error instanceof RequesterRunnerSupervisorContractError) {
      throw error;
    }
    return fail(REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID_CODE);
  }
}

export const parseSupervisorCommand = parseRequesterRunnerSupervisorCommand;
export const parseSupervisorResult = parseRequesterRunnerSupervisorResult;
export const createSupervisorCommand = createRequesterRunnerSupervisorCommand;
export const createSupervisorResult = createRequesterRunnerSupervisorResult;

export function getRequesterRunnerSupervisorCommandContext(
  command: RequesterRunnerSupervisorCommand,
): RequesterRunnerSupervisorResultBase &
  Readonly<{ commandKind: RequesterRunnerSupervisorCommandKind }> {
  return Object.freeze({
    projectId: command.payload.projectId,
    requestId: command.payload.requestId,
    requesterUserId: command.payload.requesterUserId,
    runnerId: command.payload.runnerId,
    contractVersionId: command.payload.contractVersionId,
    commandKind: command.payload.commandKind,
  });
}

export function getRequesterRunnerSupervisorResultContext(
  result: RequesterRunnerSupervisorResult,
): RequesterRunnerSupervisorResultBase {
  return Object.freeze({
    projectId: result.payload.projectId,
    requestId: result.payload.requestId,
    requesterUserId: result.payload.requesterUserId,
    runnerId: result.payload.runnerId,
    contractVersionId: result.payload.contractVersionId,
  });
}

export function hasMatchingRequesterRunnerSupervisorContext(
  command: RequesterRunnerSupervisorCommand,
  result: RequesterRunnerSupervisorResult,
): boolean {
  return (
    sameIdentifier(command.payload.projectId, result.payload.projectId) &&
    sameIdentifier(command.payload.requestId, result.payload.requestId) &&
    sameIdentifier(
      command.payload.requesterUserId,
      result.payload.requesterUserId,
    ) &&
    sameIdentifier(command.payload.runnerId, result.payload.runnerId) &&
    sameIdentifier(
      command.payload.contractVersionId,
      result.payload.contractVersionId,
    ) &&
    command.operationId === result.operationId
  );
}

import {
  parseCommandId,
  parseRunnerId,
  type CommandId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";
import type { RunnerAvailabilitySnapshot } from "@/src/awop-protocol/runner-protocol-contract";

export type { RunnerAvailabilitySnapshot } from "@/src/awop-protocol/runner-protocol-contract";

/** Availability is independent from the LaunchAgent process lifecycle. */
export const RUNNER_AVAILABILITY_STATES = ["PAUSED", "AVAILABLE"] as const;
export type RunnerAvailabilityState =
  (typeof RUNNER_AVAILABILITY_STATES)[number];
export type RunnerAvailabilityStatus = RunnerAvailabilityState;

export const RUNNER_AVAILABILITY_INITIAL_STATE = "PAUSED" as const;
export const RUNNER_AVAILABILITY_MAX_VERSION = 2_147_483_647 as const;

export const RUNNER_AVAILABILITY_INPUT_INVALID_CODE =
  "RUNNER_AVAILABILITY_INPUT_INVALID" as const;
export const RUNNER_AVAILABILITY_UNAUTHORIZED_CODE =
  "RUNNER_AVAILABILITY_UNAUTHORIZED" as const;
export const RUNNER_AVAILABILITY_STALE_COMMAND_CODE =
  "RUNNER_AVAILABILITY_STALE_COMMAND" as const;
export const RUNNER_AVAILABILITY_VERSION_EXHAUSTED_CODE =
  "RUNNER_AVAILABILITY_VERSION_EXHAUSTED" as const;

export type RunnerAvailabilityErrorCode =
  | typeof RUNNER_AVAILABILITY_INPUT_INVALID_CODE
  | typeof RUNNER_AVAILABILITY_UNAUTHORIZED_CODE
  | typeof RUNNER_AVAILABILITY_STALE_COMMAND_CODE
  | typeof RUNNER_AVAILABILITY_VERSION_EXHAUSTED_CODE;

export type RunnerAvailabilityField =
  | "commandId"
  | "runnerId"
  | "actorUserId"
  | "expectedVersion"
  | "toStatus"
  | "runnerName"
  | "ownerUserId"
  | "ownerDisplayName";

const ERROR_MESSAGES: Readonly<
  Record<RunnerAvailabilityErrorCode, string>
> = {
  [RUNNER_AVAILABILITY_INPUT_INVALID_CODE]:
    "Runner availability input is invalid.",
  [RUNNER_AVAILABILITY_UNAUTHORIZED_CODE]:
    "Runner availability command is not authorized.",
  [RUNNER_AVAILABILITY_STALE_COMMAND_CODE]:
    "Runner availability command is stale.",
  [RUNNER_AVAILABILITY_VERSION_EXHAUSTED_CODE]:
    "Runner availability version is exhausted.",
};

/** Errors never include command values, owner identities, or local metadata. */
export class RunnerAvailabilityError extends Error {
  constructor(
    readonly code: RunnerAvailabilityErrorCode,
    readonly field?: RunnerAvailabilityField,
  ) {
    const message =
      code === RUNNER_AVAILABILITY_INPUT_INVALID_CODE && field !== undefined
        ? `Runner availability input field is invalid: ${field}.`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "RunnerAvailabilityError";
  }
}

function fail(
  code: RunnerAvailabilityErrorCode = RUNNER_AVAILABILITY_INPUT_INVALID_CODE,
  field?: RunnerAvailabilityField,
): never {
  throw new RunnerAvailabilityError(code, field);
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

/** Read only data properties so an untrusted accessor is never invoked. */
function readOwnValue(
  value: Record<string, unknown>,
  field: string,
): { present: boolean; value?: unknown } {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined) return { present: false };
    if (!("value" in descriptor)) return { present: true };
    return { present: true, value: descriptor.value };
  } catch {
    return { present: true };
  }
}

function hasExactDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  try {
    const keys = Reflect.ownKeys(value);
    if (
      keys.length !== fields.length ||
      keys.some(
        (key) => typeof key !== "string" || !fields.includes(key),
      )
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

function isSafeIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseOwnerUserId(value: unknown): string {
  return isSafeIdentifier(value)
    ? value
    : fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "ownerUserId");
}

function parseActorUserId(value: unknown): string {
  return isSafeIdentifier(value)
    ? value
    : fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "actorUserId");
}

function parseRunner(value: unknown): RunnerId {
  if (!isSafeIdentifier(value)) {
    return fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "runnerId");
  }

  try {
    return parseRunnerId(value);
  } catch {
    return fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "runnerId");
  }
}

function parseCommand(value: unknown): CommandId {
  try {
    return parseCommandId(value);
  } catch {
    return fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "commandId");
  }
}

function parseVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > RUNNER_AVAILABILITY_MAX_VERSION
  ) {
    return fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "expectedVersion");
  }
  return value;
}

function isAvailabilityState(value: unknown): value is RunnerAvailabilityState {
  return (
    typeof value === "string" &&
    RUNNER_AVAILABILITY_STATES.some((state) => state === value)
  );
}

function parseAvailabilityState(value: unknown): RunnerAvailabilityState {
  return isAvailabilityState(value)
    ? value
    : fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, "toStatus");
}

function parseDisplayText(
  value: unknown,
  field: "runnerName" | "ownerDisplayName",
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(RUNNER_AVAILABILITY_INPUT_INVALID_CODE, field);
  }
  return value;
}

const COMMAND_FIELDS = [
  "commandId",
  "runnerId",
  "actorUserId",
  "expectedVersion",
  "toStatus",
] as const;

export type RunnerAvailabilityCommand = Readonly<{
  /** Server-issued operation identity used to reject replays through versioning. */
  commandId: CommandId;
  runnerId: RunnerId;
  /** Authenticated Web actor; this is compared to the registered Owner. */
  actorUserId: string;
  expectedVersion: number;
  toStatus: RunnerAvailabilityState;
}>;

export type RunnerAvailabilityCommandInput = Readonly<{
  commandId: CommandId | string;
  runnerId: RunnerId | string;
  actorUserId: string;
  expectedVersion: number;
  toStatus: RunnerAvailabilityState;
}>;

/** Parse the exact state-change command surface received from the Web side. */
export function parseRunnerAvailabilityCommand(
  value: unknown,
): RunnerAvailabilityCommand {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, COMMAND_FIELDS)) {
    return fail();
  }

  const commandIdValue = readOwnValue(value, "commandId");
  const runnerIdValue = readOwnValue(value, "runnerId");
  const actorUserIdValue = readOwnValue(value, "actorUserId");
  const expectedVersionValue = readOwnValue(value, "expectedVersion");
  const toStatusValue = readOwnValue(value, "toStatus");
  if (
    !commandIdValue.present ||
    !runnerIdValue.present ||
    !actorUserIdValue.present ||
    !expectedVersionValue.present ||
    !toStatusValue.present
  ) {
    return fail();
  }

  const commandId = parseCommand(commandIdValue.value);
  const runnerId = parseRunner(runnerIdValue.value);
  const actorUserId = parseActorUserId(actorUserIdValue.value);
  const expectedVersion = parseVersion(expectedVersionValue.value);
  const toStatus = parseAvailabilityState(toStatusValue.value);

  return Object.freeze({
    commandId,
    runnerId,
    actorUserId,
    expectedVersion,
    toStatus,
  });
}

export function createRunnerAvailabilityCommand(
  value: RunnerAvailabilityCommandInput,
): RunnerAvailabilityCommand {
  return parseRunnerAvailabilityCommand(value);
}

const DISPLAY_METADATA_FIELDS = [
  "runnerId",
  "runnerName",
  "ownerUserId",
  "ownerDisplayName",
] as const;

export type RunnerDisplayMetadata = Readonly<{
  runnerId: RunnerId;
  runnerName: string;
  ownerUserId: string;
  ownerDisplayName: string;
}>;

export type RunnerDisplayMetadataInput = Readonly<{
  runnerId: RunnerId | string;
  runnerName: string;
  ownerUserId: string;
  ownerDisplayName: string;
}>;

/**
 * The display contract intentionally has no hostname field. A hostname is
 * neither accepted as input nor copied into the object returned to callers.
 */
export function parseRunnerDisplayMetadata(
  value: unknown,
): RunnerDisplayMetadata {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, DISPLAY_METADATA_FIELDS)
  ) {
    return fail();
  }

  const runnerIdValue = readOwnValue(value, "runnerId");
  const runnerNameValue = readOwnValue(value, "runnerName");
  const ownerUserIdValue = readOwnValue(value, "ownerUserId");
  const ownerDisplayNameValue = readOwnValue(value, "ownerDisplayName");
  if (
    !runnerIdValue.present ||
    !runnerNameValue.present ||
    !ownerUserIdValue.present ||
    !ownerDisplayNameValue.present
  ) {
    return fail();
  }

  return Object.freeze({
    runnerId: parseRunner(runnerIdValue.value),
    runnerName: parseDisplayText(runnerNameValue.value, "runnerName"),
    ownerUserId: parseOwnerUserId(ownerUserIdValue.value),
    ownerDisplayName: parseDisplayText(
      ownerDisplayNameValue.value,
      "ownerDisplayName",
    ),
  });
}

export function createRunnerDisplayMetadata(
  value: RunnerDisplayMetadataInput,
): RunnerDisplayMetadata {
  return parseRunnerDisplayMetadata(value);
}

export type RunnerAvailabilityCommandResult = Readonly<{
  outcome: "APPLIED";
  commandId: CommandId;
  runnerId: RunnerId;
  status: RunnerAvailabilityState;
  version: number;
  taskReceiptAllowed: boolean;
}>;

export type RunnerAvailabilityOptions = RunnerDisplayMetadataInput;

/**
 * Local Runner availability state. Construction starts in PAUSED, and every
 * explicit runner start/restart reset advances the version to invalidate
 * commands created against the previous process lifecycle.
 */
export class RunnerAvailability {
  readonly #metadata: RunnerDisplayMetadata;
  #status: RunnerAvailabilityState = RUNNER_AVAILABILITY_INITIAL_STATE;
  #version = 0;

  constructor(options: RunnerAvailabilityOptions) {
    this.#metadata = parseRunnerDisplayMetadata(options);
  }

  get runnerId(): RunnerId {
    return this.#metadata.runnerId;
  }

  get status(): RunnerAvailabilityState {
    return this.#status;
  }

  get version(): number {
    return this.#version;
  }

  get displayMetadata(): RunnerDisplayMetadata {
    return this.#metadata;
  }

  snapshot(): RunnerAvailabilitySnapshot {
    return Object.freeze({
      runnerId: this.#metadata.runnerId,
      status: this.#status,
      version: this.#version,
      taskReceiptAllowed: this.#status === "AVAILABLE",
    });
  }

  /** Reset the receipt gate at Login and after every Runner process restart. */
  resetForRunnerStart(): RunnerAvailabilitySnapshot {
    this.advanceVersion();
    this.#status = RUNNER_AVAILABILITY_INITIAL_STATE;
    return this.snapshot();
  }

  isTaskReceiptAllowed(): boolean {
    return this.#status === "AVAILABLE";
  }

  /**
   * Apply one Owner-authorized Web command using an optimistic version guard.
   * The command does not carry an Owner field: the Owner is fixed by the
   * server-issued Runner metadata held by this instance.
   */
  applyCommand(value: unknown): RunnerAvailabilityCommandResult {
    const command = parseRunnerAvailabilityCommand(value);
    if (
      command.runnerId !== this.#metadata.runnerId ||
      command.actorUserId !== this.#metadata.ownerUserId
    ) {
      return fail(RUNNER_AVAILABILITY_UNAUTHORIZED_CODE);
    }

    if (command.expectedVersion !== this.#version) {
      return fail(RUNNER_AVAILABILITY_STALE_COMMAND_CODE);
    }

    this.advanceVersion();
    this.#status = command.toStatus;
    return Object.freeze({
      outcome: "APPLIED" as const,
      commandId: command.commandId,
      runnerId: this.#metadata.runnerId,
      status: this.#status,
      version: this.#version,
      taskReceiptAllowed: this.#status === "AVAILABLE",
    });
  }

  private advanceVersion(): void {
    if (this.#version >= RUNNER_AVAILABILITY_MAX_VERSION) {
      return fail(RUNNER_AVAILABILITY_VERSION_EXHAUSTED_CODE);
    }
    this.#version += 1;
  }
}

export function createRunnerAvailability(
  options: RunnerAvailabilityOptions,
): RunnerAvailability {
  return new RunnerAvailability(options);
}

import {
  RUNNER_DISTRIBUTION_ERROR_CODES,
  RunnerDistributionError,
} from "./manifest.js";

export const RUNNER_LOCAL_STATE_SCHEMA_VERSION = 2 as const;
export const RUNNER_LOCAL_STATE_LEGACY_SCHEMA_VERSION = 1 as const;
export const RUNNER_LOCAL_STATE_STATUSES = ["PAUSED", "AVAILABLE"] as const;

export type RunnerLocalStateStatus = (typeof RUNNER_LOCAL_STATE_STATUSES)[number];

export type RunnerLocalState = Readonly<{
  schemaVersion: typeof RUNNER_LOCAL_STATE_SCHEMA_VERSION;
  installedVersion: string;
  availability: RunnerLocalStateStatus;
  taskReceiptAllowed: boolean;
}>;

export type RunnerLocalStateV1 = Readonly<{
  schemaVersion: typeof RUNNER_LOCAL_STATE_LEGACY_SCHEMA_VERSION;
  installedVersion: string;
  status: RunnerLocalStateStatus;
}>;

export type RunnerLocalStateInput = Readonly<{
  schemaVersion: unknown;
  installedVersion: unknown;
  availability?: unknown;
  taskReceiptAllowed?: unknown;
  status?: unknown;
}>;

export const RUNNER_LOCAL_STATE_ERROR_CODES = [
  "RUNNER_DISTRIBUTION_STATE_INVALID",
  "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED",
] as const satisfies readonly (typeof RUNNER_DISTRIBUTION_ERROR_CODES)[number][];

function fail(
  code:
    | "RUNNER_DISTRIBUTION_STATE_INVALID"
    | "RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED",
): never {
  throw new RunnerDistributionError(code);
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

function hasExactDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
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

function readOwnValue(value: Record<string, unknown>, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function isSafeVersion(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    value === value.trim() &&
    /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63})$/u.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.endsWith(".")
  );
}

function isStatus(value: unknown): value is RunnerLocalStateStatus {
  return (
    typeof value === "string" &&
    (RUNNER_LOCAL_STATE_STATUSES as readonly string[]).includes(value)
  );
}

const V1_FIELDS = ["schemaVersion", "installedVersion", "status"] as const;
const V2_FIELDS = [
  "schemaVersion",
  "installedVersion",
  "availability",
  "taskReceiptAllowed",
] as const;

function parseVersion(value: unknown): string {
  return isSafeVersion(value) ? value : fail("RUNNER_DISTRIBUTION_STATE_INVALID");
}

function parseV1(value: unknown): RunnerLocalStateV1 {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, V1_FIELDS) ||
    readOwnValue(value, "schemaVersion") !==
      RUNNER_LOCAL_STATE_LEGACY_SCHEMA_VERSION
  ) {
    return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");
  }

  const installedVersion = parseVersion(readOwnValue(value, "installedVersion"));
  const status = readOwnValue(value, "status");
  if (!isStatus(status)) return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");

  return Object.freeze({
    schemaVersion: RUNNER_LOCAL_STATE_LEGACY_SCHEMA_VERSION,
    installedVersion,
    status,
  });
}

/** Parse the current persisted local state without invoking accessors. */
export function parseRunnerLocalState(value: unknown): RunnerLocalState {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, V2_FIELDS) ||
    readOwnValue(value, "schemaVersion") !== RUNNER_LOCAL_STATE_SCHEMA_VERSION
  ) {
    return fail("RUNNER_DISTRIBUTION_STATE_INVALID");
  }

  const installedVersion = parseVersion(readOwnValue(value, "installedVersion"));
  const availability = readOwnValue(value, "availability");
  const taskReceiptAllowed = readOwnValue(value, "taskReceiptAllowed");
  if (
    !isStatus(availability) ||
    typeof taskReceiptAllowed !== "boolean" ||
    taskReceiptAllowed !== (availability === "AVAILABLE")
  ) {
    return fail("RUNNER_DISTRIBUTION_STATE_INVALID");
  }

  return Object.freeze({
    schemaVersion: RUNNER_LOCAL_STATE_SCHEMA_VERSION,
    installedVersion,
    availability,
    taskReceiptAllowed,
  });
}

/** Create the state written by a clean install; receipt always starts paused. */
export function createRunnerLocalState(installedVersion: string): RunnerLocalState {
  const version = parseVersion(installedVersion);
  return Object.freeze({
    schemaVersion: RUNNER_LOCAL_STATE_SCHEMA_VERSION,
    installedVersion: version,
    availability: "PAUSED" as const,
    taskReceiptAllowed: false,
  });
}

/**
 * Migrate only the explicitly supported legacy state. Unknown or future
 * versions fail closed so an update cannot silently discard local state.
 */
export function migrateRunnerLocalState(
  value: unknown,
  targetVersion: number = RUNNER_LOCAL_STATE_SCHEMA_VERSION,
): RunnerLocalState {
  if (targetVersion !== RUNNER_LOCAL_STATE_SCHEMA_VERSION) {
    return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");
  }

  if (isPlainRecord(value)) {
    const schemaVersion = readOwnValue(value, "schemaVersion");
    if (schemaVersion === RUNNER_LOCAL_STATE_SCHEMA_VERSION) {
      try {
        return parseRunnerLocalState(value);
      } catch {
        return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");
      }
    }
    if (schemaVersion === RUNNER_LOCAL_STATE_LEGACY_SCHEMA_VERSION) {
      try {
        const legacy = parseV1(value);
        return Object.freeze({
          schemaVersion: RUNNER_LOCAL_STATE_SCHEMA_VERSION,
          installedVersion: legacy.installedVersion,
          availability: legacy.status,
          taskReceiptAllowed: legacy.status === "AVAILABLE",
        });
      } catch {
        return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");
      }
    }
  }

  return fail("RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED");
}

/** Reset receipt eligibility after install, update, login, or restart. */
export function resetRunnerLocalState(
  value: RunnerLocalState,
  installedVersion: string,
): RunnerLocalState {
  parseRunnerLocalState(value);
  const version = parseVersion(installedVersion);
  return Object.freeze({
    schemaVersion: RUNNER_LOCAL_STATE_SCHEMA_VERSION,
    installedVersion: version,
    availability: "PAUSED" as const,
    taskReceiptAllowed: false,
  });
}

export function serializeRunnerLocalState(value: RunnerLocalState): string {
  const state = parseRunnerLocalState(value);
  return `${JSON.stringify(state)}\n`;
}

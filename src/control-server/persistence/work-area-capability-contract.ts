import {
  assertProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  type ProjectId,
} from "@/src/shared/contracts.js";

/** Standard values are data seeded by D1, not schema-level Work Area values. */
export const STANDARD_WORK_AREA_NAMES = Object.freeze([
  "Frontend",
  "Backend",
  "Database",
  "Infrastructure",
] as const);

export type StandardWorkAreaName = (typeof STANDARD_WORK_AREA_NAMES)[number];

export const WORK_AREA_STATUSES = Object.freeze([
  "ACTIVE",
  "DISABLED",
] as const);

export type WorkAreaStatus = (typeof WORK_AREA_STATUSES)[number];

export const MAX_WORK_AREA_NAME_LENGTH = 128 as const;
export const MAX_PERSISTED_VERSION = 2_147_483_647 as const;

export const WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE =
  "WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID" as const;
export const WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE =
  "WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION" as const;

/** Short aliases keep the error catalog discoverable beside the domain name. */
export const WORK_AREA_CAPABILITY_INPUT_INVALID_CODE =
  WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE;
export const WORK_AREA_CAPABILITY_PROJECT_SCOPE_VIOLATION_CODE =
  WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE;

export type WorkAreaCapabilityContractErrorCode =
  | typeof WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE
  | typeof WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE;

export type WorkAreaCapabilityContractField =
  | "projectId"
  | "workAreaId"
  | "name"
  | "status"
  | "userId"
  | "capabilitySetId"
  | "workArea"
  | "workAreas"
  | "standalone"
  | "combined"
  | "version";

const ERROR_MESSAGES: Readonly<
  Record<WorkAreaCapabilityContractErrorCode, string>
> = {
  [WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE]:
    "Invalid Work Area capability contract input.",
  [WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE]:
    "Work Area capability project scope rejected.",
};

export class WorkAreaCapabilityContractError extends Error {
  constructor(
    readonly code: WorkAreaCapabilityContractErrorCode =
      WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE,
    readonly field?: WorkAreaCapabilityContractField,
  ) {
    const message =
      code === WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Work Area capability contract input field: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "WorkAreaCapabilityContractError";
  }
}

export { WorkAreaCapabilityContractError as WorkAreaCapabilityError };

export type WorkAreaReference = Readonly<{
  projectId: ProjectId;
  workAreaId: string;
}>;

export type WorkAreaReferenceInput = Readonly<{
  projectId: unknown;
  workAreaId: unknown;
}>;

export type WorkAreaInput = Readonly<{
  projectId: unknown;
  workAreaId: unknown;
  name: unknown;
  status: unknown;
  version: unknown;
}>;

export type StandaloneCapabilityInput = Readonly<{
  projectId: unknown;
  userId: unknown;
  workAreaId: unknown;
  workArea?: unknown;
  version: unknown;
}>;

export type CapabilitySetInput = Readonly<{
  projectId: unknown;
  userId: unknown;
  capabilitySetId: unknown;
  workAreas: unknown;
  version: unknown;
}>;

export type WorkAreaRecord = Readonly<{
  projectId: ProjectId;
  workAreaId: string;
  name: string;
  status: WorkAreaStatus;
  version: number;
}>;

/** One Project/User-scoped row representing a standalone Work Area capability. */
export type StandaloneCapabilityRecord = Readonly<{
  projectId: ProjectId;
  userId: string;
  workAreaId: string;
  /** Normalized relation supplied for callers that need to inspect the boundary. */
  workArea: WorkAreaReference;
  version: number;
}>;

/** One Project/User-scoped combined capability and its relational Work Areas. */
export type CapabilitySetRecord = Readonly<{
  projectId: ProjectId;
  userId: string;
  capabilitySetId: string;
  workAreas: readonly WorkAreaReference[];
  version: number;
}>;

export type CombinedCapabilityRecord = CapabilitySetRecord;

/** The side-effect-free input D2 can compare before saving or evaluating. */
export type CapabilityProfile = Readonly<{
  projectId: ProjectId;
  userId: string;
  standalone: readonly StandaloneCapabilityRecord[];
  combined: readonly CapabilitySetRecord[];
}>;

export type CapabilityProfileInput = Readonly<{
  projectId: unknown;
  userId: unknown;
  standalone: unknown;
  combined: unknown;
}>;

const WORK_AREA_FIELDS = [
  "projectId",
  "workAreaId",
  "name",
  "status",
  "version",
] as const;
const WORK_AREA_REFERENCE_FIELDS = ["projectId", "workAreaId"] as const;
const STANDALONE_CAPABILITY_REQUIRED_FIELDS = [
  "projectId",
  "userId",
  "workAreaId",
  "version",
] as const;
const STANDALONE_CAPABILITY_OPTIONAL_FIELDS = ["workArea"] as const;
const CAPABILITY_SET_FIELDS = [
  "projectId",
  "userId",
  "capabilitySetId",
  "workAreas",
  "version",
] as const;
const CAPABILITY_PROFILE_FIELDS = [
  "projectId",
  "userId",
  "standalone",
  "combined",
] as const;

function failInput(field?: WorkAreaCapabilityContractField): never {
  throw new WorkAreaCapabilityContractError(
    WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE,
    field,
  );
}

function failScope(field: WorkAreaCapabilityContractField = "projectId"): never {
  throw new WorkAreaCapabilityContractError(
    WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
    field,
  );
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

function hasOwn(record: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function readDataProperty(
  record: object,
  field: string,
  errorField?: WorkAreaCapabilityContractField,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(errorField ?? (field as WorkAreaCapabilityContractField));
    }
    return descriptor.value;
  } catch {
    return failInput(errorField ?? (field as WorkAreaCapabilityContractField));
  }
}

function hasExactDataProperties(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  if (!isPlainRecord(value)) return false;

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
      if (!hasOwn(value, field)) return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    });
  } catch {
    return false;
  }
}

function requireExactRecord(
  value: unknown,
  fields: readonly string[],
  field?: WorkAreaCapabilityContractField,
): Record<string, unknown> {
  if (!hasExactDataProperties(value, fields)) return failInput(field);
  return value;
}

function hasAllowedDataProperties(
  value: unknown,
  requiredFields: readonly string[],
  optionalFields: readonly string[],
): value is Record<string, unknown> {
  if (!isPlainRecord(value)) return false;

  try {
    const allowed = new Set([...requiredFields, ...optionalFields]);
    const keys = Reflect.ownKeys(value);
    if (
      keys.some((key) => typeof key !== "string" || !allowed.has(key))
    ) {
      return false;
    }

    for (const field of requiredFields) {
      if (!hasOwn(value, field)) return false;
    }

    return keys.every((key) => {
      if (key === undefined || typeof key !== "string") return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor !== undefined && "value" in descriptor;
    });
  } catch {
    return false;
  }
}

function requireCapabilityRecord(value: unknown): Record<string, unknown> {
  if (
    !hasAllowedDataProperties(
      value,
      STANDALONE_CAPABILITY_REQUIRED_FIELDS,
      STANDALONE_CAPABILITY_OPTIONAL_FIELDS,
    )
  ) {
    return failInput();
  }
  return value;
}

function parseScopedProjectId(context: unknown, value: unknown): ProjectId {
  let projectId: ProjectId;
  try {
    projectId = parseProjectId(value);
  } catch {
    return failInput("projectId");
  }

  try {
    assertProjectContext(context, projectId);
  } catch {
    return failScope();
  }

  return projectId;
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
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

function parseOpaqueIdentifier(
  value: unknown,
  field: "workAreaId" | "userId" | "capabilitySetId",
): string {
  if (!isSafeOpaqueIdentifier(value)) return failInput(field);
  return value;
}

export function parseWorkAreaId(value: unknown): string {
  return parseOpaqueIdentifier(value, "workAreaId");
}

export function parseCapabilityUserId(value: unknown): string {
  return parseOpaqueIdentifier(value, "userId");
}

export function parseCapabilitySetId(value: unknown): string {
  return parseOpaqueIdentifier(value, "capabilitySetId");
}

export function parseWorkAreaName(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_WORK_AREA_NAME_LENGTH ||
    value !== value.trim() ||
    value.trim().length === 0 ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput("name");
  }
  return value;
}

export function isWorkAreaStatus(value: unknown): value is WorkAreaStatus {
  return (
    typeof value === "string" &&
    WORK_AREA_STATUSES.some((status) => status === value)
  );
}

export function parseWorkAreaStatus(value: unknown): WorkAreaStatus {
  if (!isWorkAreaStatus(value)) return failInput("status");
  return value;
}

export function isPersistedVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_PERSISTED_VERSION
  );
}

export function parsePersistedVersion(value: unknown): number {
  if (!isPersistedVersion(value)) return failInput("version");
  return value;
}

export const parseWorkAreaVersion = parsePersistedVersion;
export const parseCapabilityVersion = parsePersistedVersion;

function readArrayItems(
  value: unknown,
  field: "standalone" | "combined" | "workAreas",
): readonly unknown[] {
  if (!Array.isArray(value)) return failInput(field);

  let length: number;
  let keys: readonly PropertyKey[];
  try {
    length = value.length;
    keys = Reflect.ownKeys(value);
  } catch {
    return failInput(field);
  }

  if (!Number.isSafeInteger(length) || length < 0) return failInput(field);

  const indices = new Set<number>();
  for (const key of keys) {
    if (key === "length") continue;
    if (
      typeof key !== "string" ||
      !/^(0|[1-9][0-9]*)$/u.test(key)
    ) {
      return failInput(field);
    }

    const index = Number(key);
    if (index < 0 || index >= length || !Number.isSafeInteger(index)) {
      return failInput(field);
    }
    indices.add(index);

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return failInput(field);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field);
    }
  }

  if (indices.size !== length) return failInput(field);

  const items: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    items.push(readDataProperty(value, String(index), field));
  }
  return items;
}

function assertSameProject(
  expectedProjectId: ProjectId,
  actualProjectId: ProjectId,
  field: WorkAreaCapabilityContractField,
): void {
  if (expectedProjectId !== actualProjectId) return failScope(field);
}

function assertSameUser(
  expectedUserId: string,
  actualUserId: string,
): void {
  if (expectedUserId !== actualUserId) return failInput("userId");
}

/** Parse a relational Work Area reference without looking up or mutating it. */
export function parseWorkAreaReference(
  context: unknown,
  value: unknown,
): WorkAreaReference {
  const record = requireExactRecord(value, WORK_AREA_REFERENCE_FIELDS, "workArea");
  const projectId = parseScopedProjectId(
    context,
    readDataProperty(record, "projectId", "projectId"),
  );
  const workAreaId = parseWorkAreaId(
    readDataProperty(record, "workAreaId", "workAreaId"),
  );

  return Object.freeze({ projectId, workAreaId });
}

export const validateWorkAreaReference = parseWorkAreaReference;

/** Validate one Project-owned Work Area row; lifecycle mutations belong to D1. */
export function validateWorkArea(
  context: unknown,
  value: unknown,
): WorkAreaRecord {
  const record = requireExactRecord(value, WORK_AREA_FIELDS);
  const projectId = parseScopedProjectId(
    context,
    readDataProperty(record, "projectId", "projectId"),
  );
  const workAreaId = parseWorkAreaId(
    readDataProperty(record, "workAreaId", "workAreaId"),
  );
  const name = parseWorkAreaName(readDataProperty(record, "name", "name"));
  const status = parseWorkAreaStatus(
    readDataProperty(record, "status", "status"),
  );
  const version = parsePersistedVersion(
    readDataProperty(record, "version", "version"),
  );

  return Object.freeze({
    projectId,
    workAreaId,
    name,
    status,
    version,
  });
}

export const validateWorkAreaRecord = validateWorkArea;

/**
 * Validate one standalone capability. `workArea` is optional for a persisted
 * row-shaped input; when present it must match the Project and Work Area ID.
 */
export function validateStandaloneCapability(
  context: unknown,
  value: unknown,
): StandaloneCapabilityRecord {
  const record = requireCapabilityRecord(value);
  const projectId = parseScopedProjectId(
    context,
    readDataProperty(record, "projectId", "projectId"),
  );
  const userId = parseCapabilityUserId(
    readDataProperty(record, "userId", "userId"),
  );
  const workAreaId = parseWorkAreaId(
    readDataProperty(record, "workAreaId", "workAreaId"),
  );
  const version = parsePersistedVersion(
    readDataProperty(record, "version", "version"),
  );

  const workAreaValue = hasOwn(record, "workArea")
    ? parseWorkAreaReference(
        context,
        readDataProperty(record, "workArea", "workArea"),
      )
    : Object.freeze({ projectId, workAreaId });
  assertSameProject(projectId, workAreaValue.projectId, "workArea");
  if (workAreaId !== workAreaValue.workAreaId) {
    return failInput("workArea");
  }

  return Object.freeze({
    projectId,
    userId,
    workAreaId,
    workArea: workAreaValue,
    version,
  });
}

export const validateStandaloneCapabilityRecord =
  validateStandaloneCapability;

/** Validate one combined capability and all of its same-Project Work Areas. */
export function validateCapabilitySet(
  context: unknown,
  value: unknown,
): CapabilitySetRecord {
  const record = requireExactRecord(value, CAPABILITY_SET_FIELDS);
  const projectId = parseScopedProjectId(
    context,
    readDataProperty(record, "projectId", "projectId"),
  );
  const userId = parseCapabilityUserId(
    readDataProperty(record, "userId", "userId"),
  );
  const capabilitySetId = parseCapabilitySetId(
    readDataProperty(record, "capabilitySetId", "capabilitySetId"),
  );
  const version = parsePersistedVersion(
    readDataProperty(record, "version", "version"),
  );
  const workAreaValues = readArrayItems(
    readDataProperty(record, "workAreas", "workAreas"),
    "workAreas",
  );
  if (workAreaValues.length === 0) return failInput("workAreas");

  const workAreas: WorkAreaReference[] = [];
  const seenWorkAreaIds = new Set<string>();
  for (const workAreaValue of workAreaValues) {
    const workArea = parseWorkAreaReference(context, workAreaValue);
    assertSameProject(projectId, workArea.projectId, "workAreas");
    if (seenWorkAreaIds.has(workArea.workAreaId)) {
      return failInput("workAreas");
    }
    seenWorkAreaIds.add(workArea.workAreaId);
    workAreas.push(workArea);
  }

  return Object.freeze({
    projectId,
    userId,
    capabilitySetId,
    workAreas: Object.freeze(workAreas),
    version,
  });
}

export const validateCombinedCapability = validateCapabilitySet;
export const validateCapabilitySetRecord = validateCapabilitySet;

function validateStandaloneCapabilityCollection(
  context: unknown,
  value: unknown,
): readonly StandaloneCapabilityRecord[] {
  const values = readArrayItems(value, "standalone");
  const records: StandaloneCapabilityRecord[] = [];
  const seenWorkAreaIds = new Set<string>();
  for (const item of values) {
    const record = validateStandaloneCapability(context, item);
    if (seenWorkAreaIds.has(record.workAreaId)) {
      return failInput("standalone");
    }
    seenWorkAreaIds.add(record.workAreaId);
    records.push(record);
  }
  return Object.freeze(records);
}

function validateCapabilitySetCollection(
  context: unknown,
  value: unknown,
): readonly CapabilitySetRecord[] {
  const values = readArrayItems(value, "combined");
  const records: CapabilitySetRecord[] = [];
  const seenCapabilitySetIds = new Set<string>();
  for (const item of values) {
    const record = validateCapabilitySet(context, item);
    if (seenCapabilitySetIds.has(record.capabilitySetId)) {
      return failInput("combined");
    }
    seenCapabilitySetIds.add(record.capabilitySetId);
    records.push(record);
  }
  return Object.freeze(records);
}

/**
 * Normalize both capability kinds for D2. This checks ownership and
 * Project-boundary consistency but deliberately does not enforce the
 * standalone-subset rule; that policy belongs to D2's save/evaluation step.
 */
export function validateCapabilityProfile(
  context: unknown,
  value: unknown,
): CapabilityProfile {
  const record = requireExactRecord(value, CAPABILITY_PROFILE_FIELDS);
  const projectId = parseScopedProjectId(
    context,
    readDataProperty(record, "projectId", "projectId"),
  );
  const userId = parseCapabilityUserId(
    readDataProperty(record, "userId", "userId"),
  );
  const standalone = validateStandaloneCapabilityCollection(
    context,
    readDataProperty(record, "standalone", "standalone"),
  );
  const combined = validateCapabilitySetCollection(
    context,
    readDataProperty(record, "combined", "combined"),
  );

  for (const capability of standalone) {
    assertSameProject(projectId, capability.projectId, "standalone");
    assertSameUser(userId, capability.userId);
  }
  for (const capability of combined) {
    assertSameProject(projectId, capability.projectId, "combined");
    assertSameUser(userId, capability.userId);
  }

  return Object.freeze({ projectId, userId, standalone, combined });
}

export const validateCapabilityContract = validateCapabilityProfile;

/** Ensure a nested relation remains inside a trusted Project and matches an ID. */
export function assertWorkAreaRelation(
  context: unknown,
  projectId: unknown,
  workAreaId: unknown,
  reference: unknown,
): WorkAreaReference {
  const expectedProjectId = parseScopedProjectId(context, projectId);
  const expectedWorkAreaId = parseWorkAreaId(workAreaId);
  const parsedReference = parseWorkAreaReference(context, reference);
  assertSameProject(expectedProjectId, parsedReference.projectId, "workArea");
  if (expectedWorkAreaId !== parsedReference.workAreaId) {
    return failInput("workArea");
  }
  return parsedReference;
}

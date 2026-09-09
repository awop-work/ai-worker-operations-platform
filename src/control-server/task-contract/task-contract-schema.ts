import {
  parseProjectId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";

/**
 * Task Contract is an intentionally closed D0 schema.  A new contract field
 * is a versioned design change; callers cannot attach arbitrary JSON to an
 * otherwise valid contract.
 */
export const TASK_CONTRACT_FIELDS = [
  "goal",
  "acceptanceCriteria",
  "projectId",
  "repositoryIds",
  "scope",
  "forbiddenScope",
  "constraints",
  "nonGoals",
  "validationRequirements",
  "knownRisks",
  "humanGateConditions",
  "evidenceRefs",
] as const;

export type TaskContractField = (typeof TASK_CONTRACT_FIELDS)[number];

/**
 * Validation is deliberately a small closed vocabulary.  The later Verifier
 * contract maps these requirements to executable commands; a Task Contract
 * does not carry an arbitrary shell command or a validation DSL.
 */
export const TASK_CONTRACT_VALIDATION_KINDS = [
  "TEST",
  "TYPECHECK",
  "LINT",
  "BUILD",
] as const;

export type TaskContractValidationKind =
  (typeof TASK_CONTRACT_VALIDATION_KINDS)[number];

/** A repository-relative path owned by one declared Repository. */
export type TaskContractScopeEntry = Readonly<{
  repositoryId: string;
  path: string;
}>;

/** The smallest explicit representation of a required validation. */
export type TaskContractValidationRequirement = Readonly<{
  kind: TaskContractValidationKind;
  target: string;
}>;

export type TaskContractValidationCode =
  | "INVALID_CONTRACT"
  | "MISSING_FIELD"
  | "INVALID_FIELD"
  | "SCOPE_CONFLICT";

export const TASK_CONTRACT_INVALID_CODE = "INVALID_CONTRACT" as const;
export const TASK_CONTRACT_MISSING_FIELD_CODE = "MISSING_FIELD" as const;
export const TASK_CONTRACT_INVALID_FIELD_CODE = "INVALID_FIELD" as const;
export const TASK_CONTRACT_SCOPE_CONFLICT_CODE = "SCOPE_CONFLICT" as const;

/**
 * Validation failures expose only a stable code and a known field.  The
 * rejected value, unknown field name, and conflicting range are never copied
 * into an error message.
 */
export class TaskContractValidationError extends Error {
  constructor(
    readonly code: TaskContractValidationCode,
    readonly field?: TaskContractField,
  ) {
    const message =
      code === "MISSING_FIELD" && field !== undefined
        ? `Missing Task Contract field: ${field}`
        : code === "INVALID_FIELD" && field !== undefined
          ? `Invalid Task Contract field: ${field}`
          : code === "SCOPE_CONFLICT"
            ? "Task Contract scope conflicts with forbidden scope."
            : "Invalid Task Contract.";

    super(message);
    this.name = "TaskContractValidationError";
  }
}

export { TaskContractValidationError as TaskContractError };
export type TaskContractErrorCode = TaskContractValidationCode;

/**
 * The D0 content contract.  Persistence identifiers such as a Contract
 * Version ID, digest, and timestamps are intentionally owned by later
 * persistence/approval work and are not accepted here.
 */
export type TaskContract = Readonly<{
  goal: string;
  acceptanceCriteria: readonly string[];
  projectId: ProjectId;
  repositoryIds: readonly string[];
  scope: readonly TaskContractScopeEntry[];
  forbiddenScope: readonly TaskContractScopeEntry[];
  constraints: readonly string[];
  nonGoals: readonly string[];
  validationRequirements: readonly TaskContractValidationRequirement[];
  knownRisks: readonly string[];
  humanGateConditions: readonly string[];
  evidenceRefs: readonly string[];
}>;

/** Unknown values are accepted at this boundary and narrowed by the parser. */
export type TaskContractInput = Readonly<Record<string, unknown>>;
export type TaskContractSchema = TaskContract;
export type TaskContractSchemaInput = TaskContractInput;

type ContractRecord = Record<string, unknown>;

const MAX_TEXT_LENGTH = 4096;
const MAX_IDENTIFIER_LENGTH = 512;
const MAX_ARRAY_ITEMS = 256;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/u;
const ABSOLUTE_PATH_PATTERN = /^(?:\/|\\|[A-Za-z]:[\\/])/u;
const WILDCARD_PATTERN = /[*?\[\]{}]/u;
const PATH_TRAVERSAL_SEGMENT_PATTERN = /(?:^|\/)\.\.?(?:\/|$)/u;

function fail(
  code: TaskContractValidationCode,
  field?: TaskContractField,
): never {
  throw new TaskContractValidationError(code, field);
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
  return Object.prototype.hasOwnProperty.call(record, field);
}

function readDataProperty(
  record: ContractRecord,
  property: string,
  errorField?: TaskContractField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, property);
  } catch {
    return fail(
      errorField === undefined ? "INVALID_CONTRACT" : "INVALID_FIELD",
      errorField,
    );
  }

  if (descriptor === undefined || !("value" in descriptor)) {
    return fail("INVALID_FIELD", errorField);
  }

  return descriptor.value;
}

function isTaskContractField(value: string): value is TaskContractField {
  return TASK_CONTRACT_FIELDS.some((field) => field === value);
}

function readContractRecord(value: unknown): ContractRecord {
  if (!isPlainRecord(value)) {
    return fail("INVALID_CONTRACT");
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail("INVALID_CONTRACT");
  }

  for (const field of fields) {
    if (typeof field !== "string" || !isTaskContractField(field)) {
      // Unknown names are deliberately not echoed: they may contain a path,
      // credential, or another value from an untrusted caller.
      return fail("INVALID_FIELD");
    }

    readDataProperty(value, field, field);
  }

  return value;
}

function readRequiredField(
  record: ContractRecord,
  field: TaskContractField,
): unknown {
  if (!hasOwn(record, field)) {
    return fail("MISSING_FIELD", field);
  }

  return readDataProperty(record, field, field);
}

function readNestedRequiredField(
  record: ContractRecord,
  property: string,
  errorField: TaskContractField,
): unknown {
  if (!hasOwn(record, property)) {
    return fail("INVALID_FIELD", errorField);
  }

  return readDataProperty(record, property, errorField);
}

function readClosedRecord(
  value: unknown,
  allowedFields: readonly string[],
  errorField: TaskContractField,
): ContractRecord {
  if (!isPlainRecord(value)) {
    return fail("INVALID_FIELD", errorField);
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail("INVALID_FIELD", errorField);
  }

  const allowed = new Set(allowedFields);
  for (const field of fields) {
    if (typeof field !== "string" || !allowed.has(field)) {
      return fail("INVALID_FIELD", errorField);
    }

    readDataProperty(value, field, errorField);
  }

  return value;
}

function parseText(value: unknown, field: TaskContractField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_TEXT_LENGTH ||
    value !== value.trim() ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return fail("INVALID_FIELD", field);
  }

  return value;
}

function parseIdentifier(
  value: unknown,
  field: TaskContractField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return fail("INVALID_FIELD", field);
  }

  return value;
}

function readArrayItems(
  value: unknown,
  field: TaskContractField,
): readonly unknown[] {
  let array: readonly unknown[];
  try {
    if (!Array.isArray(value)) {
      return fail("INVALID_FIELD", field);
    }
    array = value;
  } catch {
    return fail("INVALID_FIELD", field);
  }

  let length: number;
  try {
    const descriptor = Object.getOwnPropertyDescriptor(array, "length");
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("INVALID_FIELD", field);
    }
    length = descriptor.value;
  } catch {
    return fail("INVALID_FIELD", field);
  }

  if (
    typeof length !== "number" ||
    !Number.isSafeInteger(length) ||
    length > MAX_ARRAY_ITEMS
  ) {
    return fail("INVALID_FIELD", field);
  }

  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(array);
  } catch {
    return fail("INVALID_FIELD", field);
  }

  if (keys.length !== length + 1) {
    return fail("INVALID_FIELD", field);
  }

  const expectedKeys = new Set<string>([
    "length",
    ...Array.from({ length }, (_, index) => String(index)),
  ]);
  for (const key of keys) {
    if (typeof key !== "string" || !expectedKeys.has(key)) {
      return fail("INVALID_FIELD", field);
    }
  }

  const items: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    const itemField = String(index);
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(array, itemField);
    } catch {
      return fail("INVALID_FIELD", field);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("INVALID_FIELD", field);
    }
    items.push(descriptor.value);
  }

  return items;
}

function parseStringArray(
  value: unknown,
  field: TaskContractField,
  options: Readonly<{ allowEmpty: boolean; identifiers?: boolean }>,
): readonly string[] {
  const items = readArrayItems(value, field);
  if (!options.allowEmpty && items.length === 0) {
    return fail("INVALID_FIELD", field);
  }

  const parsed = items.map((item) =>
    options.identifiers ? parseIdentifier(item, field) : parseText(item, field),
  );
  if (new Set(parsed).size !== parsed.length) {
    return fail("INVALID_FIELD", field);
  }

  return Object.freeze(parsed);
}

function parseScopeEntry(
  value: unknown,
  field: TaskContractField,
): TaskContractScopeEntry {
  const record = readClosedRecord(value, ["repositoryId", "path"], field);
  const repositoryId = parseIdentifier(
    readNestedRequiredField(record, "repositoryId", field),
    field,
  );
  const entry = parseText(
    readNestedRequiredField(record, "path", field),
    field,
  );
  if (
    ABSOLUTE_PATH_PATTERN.test(entry) ||
    entry.includes("\\") ||
    entry.includes("//") ||
    WILDCARD_PATTERN.test(entry) ||
    PATH_TRAVERSAL_SEGMENT_PATTERN.test(entry) ||
    entry === "." ||
    entry === ".."
  ) {
    return fail("INVALID_FIELD", field);
  }

  return Object.freeze({
    repositoryId,
    path: entry.replace(/\/+$/u, "") || entry,
  });
}

function parseScopeArray(
  value: unknown,
  field: "scope" | "forbiddenScope",
  allowEmpty: boolean,
): readonly TaskContractScopeEntry[] {
  const items = readArrayItems(value, field);
  if (!allowEmpty && items.length === 0) {
    return fail("INVALID_FIELD", field);
  }

  const parsed = items.map((item) => parseScopeEntry(item, field));
  for (let index = 0; index < parsed.length; index += 1) {
    for (let otherIndex = index + 1; otherIndex < parsed.length; otherIndex += 1) {
      if (
        parsed[index].repositoryId === parsed[otherIndex].repositoryId &&
        scopesOverlap(parsed[index].path, parsed[otherIndex].path)
      ) {
        return fail("INVALID_FIELD", field);
      }
    }
  }

  return Object.freeze(parsed);
}

function parseValidationKind(
  value: unknown,
  field: TaskContractField,
): TaskContractValidationKind {
  if (typeof value !== "string" || !isTaskContractValidationKind(value)) {
    return fail("INVALID_FIELD", field);
  }

  return value;
}

function isTaskContractValidationKind(
  value: string,
): value is TaskContractValidationKind {
  return TASK_CONTRACT_VALIDATION_KINDS.some((kind) => kind === value);
}

function parseValidationRequirement(
  value: unknown,
  field: TaskContractField,
): TaskContractValidationRequirement {
  const record = readClosedRecord(value, ["kind", "target"], field);
  const kind = parseValidationKind(
    readNestedRequiredField(record, "kind", field),
    field,
  );
  const target = parseText(
    readNestedRequiredField(record, "target", field),
    field,
  );

  return Object.freeze({ kind, target });
}

function parseValidationRequirements(
  value: unknown,
  field: TaskContractField,
): readonly TaskContractValidationRequirement[] {
  const items = readArrayItems(value, field);
  if (items.length === 0) {
    return fail("INVALID_FIELD", field);
  }

  const parsed = items.map((item) => parseValidationRequirement(item, field));
  for (let index = 0; index < parsed.length; index += 1) {
    for (let otherIndex = index + 1; otherIndex < parsed.length; otherIndex += 1) {
      if (
        parsed[index].kind === parsed[otherIndex].kind &&
        parsed[index].target === parsed[otherIndex].target
      ) {
        return fail("INVALID_FIELD", field);
      }
    }
  }

  return Object.freeze(parsed);
}

function scopesOverlap(left: string, right: string): boolean {
  const normalizedLeft = left.replace(/\/+$/u, "") || left;
  const normalizedRight = right.replace(/\/+$/u, "") || right;

  return (
    normalizedLeft === normalizedRight ||
    normalizedLeft.startsWith(`${normalizedRight}/`) ||
    normalizedRight.startsWith(`${normalizedLeft}/`)
  );
}

export function hasTaskContractScopeConflict(
  scope: readonly TaskContractScopeEntry[],
  forbiddenScope: readonly TaskContractScopeEntry[],
): boolean {
  return scope.some((allowed) =>
    forbiddenScope.some(
      (forbidden) =>
        allowed.repositoryId === forbidden.repositoryId &&
        scopesOverlap(allowed.path, forbidden.path),
    ),
  );
}

function requireDeclaredScopeRepositories(
  repositoryIds: readonly string[],
  entries: readonly TaskContractScopeEntry[],
  field: "scope" | "forbiddenScope",
): void {
  const declaredRepositories = new Set(repositoryIds);
  if (
    entries.some((entry) => !declaredRepositories.has(entry.repositoryId))
  ) {
    return fail("INVALID_FIELD", field);
  }
}

function parseTaskContractUnchecked(value: unknown): TaskContract {
  const record = readContractRecord(value);

  const goal = parseText(readRequiredField(record, "goal"), "goal");
  const acceptanceCriteria = parseStringArray(
    readRequiredField(record, "acceptanceCriteria"),
    "acceptanceCriteria",
    { allowEmpty: false },
  );

  let projectId: ProjectId;
  const projectIdValue = readRequiredField(record, "projectId");
  try {
    projectId = parseProjectId(projectIdValue);
  } catch {
    return fail("INVALID_FIELD", "projectId");
  }

  const repositoryIds = parseStringArray(
    readRequiredField(record, "repositoryIds"),
    "repositoryIds",
    { allowEmpty: false, identifiers: true },
  );
  const scope = parseScopeArray(
    readRequiredField(record, "scope"),
    "scope",
    false,
  );
  requireDeclaredScopeRepositories(repositoryIds, scope, "scope");
  const forbiddenScope = parseScopeArray(
    readRequiredField(record, "forbiddenScope"),
    "forbiddenScope",
    true,
  );
  requireDeclaredScopeRepositories(
    repositoryIds,
    forbiddenScope,
    "forbiddenScope",
  );
  if (hasTaskContractScopeConflict(scope, forbiddenScope)) {
    return fail("SCOPE_CONFLICT", "scope");
  }

  const constraints = parseStringArray(
    readRequiredField(record, "constraints"),
    "constraints",
    { allowEmpty: true },
  );
  const nonGoals = parseStringArray(
    readRequiredField(record, "nonGoals"),
    "nonGoals",
    { allowEmpty: true },
  );
  const validationRequirements = parseValidationRequirements(
    readRequiredField(record, "validationRequirements"),
    "validationRequirements",
  );
  const knownRisks = parseStringArray(
    readRequiredField(record, "knownRisks"),
    "knownRisks",
    { allowEmpty: true },
  );
  const humanGateConditions = parseStringArray(
    readRequiredField(record, "humanGateConditions"),
    "humanGateConditions",
    { allowEmpty: true },
  );
  const evidenceRefs = parseStringArray(
    readRequiredField(record, "evidenceRefs"),
    "evidenceRefs",
    { allowEmpty: true, identifiers: true },
  );

  return Object.freeze({
    goal,
    acceptanceCriteria,
    projectId,
    repositoryIds,
    scope,
    forbiddenScope,
    constraints,
    nonGoals,
    validationRequirements,
    knownRisks,
    humanGateConditions,
    evidenceRefs,
  });
}

/** Validate an untrusted Task Contract and return a fresh immutable value. */
export function validateTaskContract(value: unknown): TaskContract {
  try {
    return parseTaskContractUnchecked(value);
  } catch (error: unknown) {
    if (error instanceof TaskContractValidationError) {
      throw error;
    }

    // Normalize Proxy/getter failures without exposing the underlying error.
    throw new TaskContractValidationError("INVALID_CONTRACT");
  }
}

/** Parse an untrusted Task Contract through the same stable validation boundary. */
export function parseTaskContract(value: unknown): TaskContract {
  return validateTaskContract(value);
}

export function isTaskContract(value: unknown): value is TaskContract {
  try {
    validateTaskContract(value);
    return true;
  } catch (error: unknown) {
    if (error instanceof TaskContractValidationError) {
      return false;
    }

    return false;
  }
}

export const parseTaskContractSchema = validateTaskContract;
export const createTaskContract = validateTaskContract;
export const validateTaskContractSchema = validateTaskContract;
export const createTaskContractSchema = validateTaskContract;

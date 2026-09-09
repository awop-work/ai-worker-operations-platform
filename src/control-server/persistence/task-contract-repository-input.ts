import {
  validateTaskContract,
  type TaskContract,
} from "@/src/control-server/task-contract/task-contract-schema.js";
import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";
import type {
  TaskContractCreateInput,
  TaskContractReadInput,
  TaskContractRepositoryField,
} from "./task-contract-repository.js";
import type { ProjectId } from "@/src/awop-protocol/contracts";

export type PreparedCreate = Readonly<{
  projectId: ProjectId;
  contract: TaskContract;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string;
  versionNumber: number;
  contentDigest: string;
  scopeDigest: string;
  createdByUserId: string | null;
  createdAt: Date;
}>;

export type PreparedRead = Readonly<{
  projectId: ProjectId;
  contractVersionId: string;
}>;

export type TaskContractRepositoryInputFailures = Readonly<{
  input(field?: TaskContractRepositoryField): never;
  projectScope(field?: TaskContractRepositoryField): never;
}>;

export type TaskContractRepositoryInputParser = Readonly<{
  prepareCreateInput(value: TaskContractCreateInput): PreparedCreate;
  prepareReadInput(value: TaskContractReadInput): PreparedRead;
}>;

const CREATE_INPUT_FIELDS = [
  "projectContext",
  "contract",
  "contractRootId",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "versionNumber",
  "contentDigest",
  "createdAt",
  "createdByUserId",
  "scopeDigest",
] as const;
const CREATE_OPTIONAL_FIELDS = new Set<string>([
  "createdByUserId",
  "scopeDigest",
]);
const READ_INPUT_FIELDS = ["projectContext", "contractVersionId"] as const;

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

export function isSafeOpaqueIdentifier(value: unknown): value is string {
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

export function createTaskContractRepositoryInputParser(
  failures: TaskContractRepositoryInputFailures,
): TaskContractRepositoryInputParser {
  function failInput(field?: TaskContractRepositoryField): never {
    return failures.input(field);
  }

  function failProjectScope(field?: TaskContractRepositoryField): never {
    return failures.projectScope(field);
  }

  function hasOwn(value: Record<string, unknown>, property: string): boolean {
    return Object.prototype.hasOwnProperty.call(value, property);
  }

  function readInput(
    value: unknown,
    fields: readonly string[],
    optionalFields: ReadonlySet<string> = new Set(),
  ): Record<string, unknown> {
    if (!isPlainRecord(value)) return failInput();

    let ownKeys: readonly PropertyKey[];
    try {
      ownKeys = Reflect.ownKeys(value);
    } catch {
      return failInput();
    }

    const knownFields = new Set(fields);
    if (
      ownKeys.some(
        (key) => typeof key !== "string" || !knownFields.has(key),
      )
    ) {
      return failInput();
    }

    for (const field of fields) {
      if (!hasOwn(value, field)) {
        if (optionalFields.has(field)) continue;
        return failInput(field as TaskContractRepositoryField);
      }

      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failInput(field as TaskContractRepositoryField);
      }
      if (descriptor === undefined || !("value" in descriptor)) {
        return failInput(field as TaskContractRepositoryField);
      }
    }

    return value;
  }

  function readRequiredInputField(
    value: Record<string, unknown>,
    field: TaskContractRepositoryField,
  ): unknown {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput(field);
    }
    if (
      descriptor === undefined ||
      !("value" in descriptor) ||
      descriptor.value === undefined
    ) {
      return failInput(field);
    }
    return descriptor.value;
  }

  function readOptionalInputField(
    value: Record<string, unknown>,
    field: TaskContractRepositoryField,
  ): unknown {
    if (!hasOwn(value, field)) return undefined;

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput(field);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field);
    }
    return descriptor.value;
  }

  function parseIdentifier(
    value: unknown,
    field: TaskContractRepositoryField,
  ): string {
    if (!isSafeOpaqueIdentifier(value)) return failInput(field);
    return value;
  }

  function isSafeText(value: unknown): value is string {
    return (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= 8192 &&
      value === value.trim() &&
      !/[\u0000-\u001f\u007f]/u.test(value)
    );
  }

  function parseText(
    value: unknown,
    field: TaskContractRepositoryField,
  ): string {
    if (!isSafeText(value)) return failInput(field);
    return value;
  }

  function parseVersionNumber(value: unknown): number {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > 2_147_483_647
    ) {
      return failInput("versionNumber");
    }
    return value;
  }

  function parseDate(
    value: unknown,
    field: TaskContractRepositoryField,
  ): Date {
    if (!(value instanceof Date)) return failInput(field);

    let timestamp: number;
    try {
      timestamp = Date.prototype.getTime.call(value);
    } catch {
      return failInput(field);
    }
    if (!Number.isFinite(timestamp)) return failInput(field);
    return new Date(timestamp);
  }

  function parseOptionalUserId(value: unknown): string | null {
    if (value === undefined || value === null) return null;
    return parseIdentifier(value, "createdByUserId");
  }

  function projectIdFromContext(value: unknown): ProjectId {
    try {
      return projectScopeWhere(value).projectId;
    } catch {
      return failProjectScope("projectContext");
    }
  }

  function parseContract(value: unknown, projectId: ProjectId): TaskContract {
    const contract = validateTaskContract(value);
    if (contract.projectId !== projectId) return failProjectScope("projectId");
    return contract;
  }

  function prepareCreateInput(value: TaskContractCreateInput): PreparedCreate {
    const input = readInput(
      value,
      CREATE_INPUT_FIELDS,
      CREATE_OPTIONAL_FIELDS,
    );
    const projectId = projectIdFromContext(
      readRequiredInputField(input, "projectContext"),
    );
    const contract = parseContract(
      readRequiredInputField(input, "contract"),
      projectId,
    );
    const contentDigest = parseText(
      readRequiredInputField(input, "contentDigest"),
      "contentDigest",
    );
    const rawScopeDigest = readOptionalInputField(input, "scopeDigest");
    const scopeDigest =
      rawScopeDigest === undefined
        ? contentDigest
        : parseText(rawScopeDigest, "scopeDigest");

    return Object.freeze({
      projectId,
      contract,
      contractRootId: parseIdentifier(
        readRequiredInputField(input, "contractRootId"),
        "contractRootId",
      ),
      requestId: parseIdentifier(
        readRequiredInputField(input, "requestId"),
        "requestId",
      ),
      requesterUserId: parseIdentifier(
        readRequiredInputField(input, "requesterUserId"),
        "requesterUserId",
      ),
      contractVersionId: parseIdentifier(
        readRequiredInputField(input, "contractVersionId"),
        "contractVersionId",
      ),
      versionNumber: parseVersionNumber(
        readRequiredInputField(input, "versionNumber"),
      ),
      contentDigest,
      scopeDigest,
      createdByUserId: parseOptionalUserId(
        readOptionalInputField(input, "createdByUserId"),
      ),
      createdAt: parseDate(
        readRequiredInputField(input, "createdAt"),
        "createdAt",
      ),
    });
  }

  function prepareReadInput(value: TaskContractReadInput): PreparedRead {
    const input = readInput(value, READ_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        readRequiredInputField(input, "projectContext"),
      ),
      contractVersionId: parseIdentifier(
        readRequiredInputField(input, "contractVersionId"),
        "contractVersionId",
      ),
    });
  }

  return Object.freeze({
    prepareCreateInput,
    prepareReadInput,
  });
}

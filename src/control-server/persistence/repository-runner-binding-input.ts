import {
  evaluateProjectScope,
  PROJECT_SCOPE_ALLOWED_OUTCOME,
} from "@/src/control-server/authorization/project-scope.js";
import { parseProjectOperation } from "@/src/control-server/authorization/role-permissions-contract.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseRestoreGeneration } from "@/src/awop-protocol/contracts";
import type {
  RepositoryRunnerBindingAuthorizeInput,
  RepositoryRunnerBindingReadInput,
  RepositoryRunnerBindingRevokeInput,
} from "./repository-runner-binding.js";

export type PreparedIdentity = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  actorUserId?: string;
  ownerUserId?: string;
  expectedVersion?: number;
}>;

type PreparedAuthorization = Readonly<{
  projectContext: ProjectContext;
  projectId: string;
  actorUserId: string;
}>;

export type RepositoryRunnerBindingInputFailures = Readonly<{
  input(field?: string): never;
  authorization(): never;
}>;

export type RepositoryRunnerBindingInputParser = Readonly<{
  prepareAuthorizeInput(value: RepositoryRunnerBindingAuthorizeInput): PreparedIdentity;
  prepareRevokeInput(value: RepositoryRunnerBindingRevokeInput): PreparedIdentity;
  prepareReadInput(value: RepositoryRunnerBindingReadInput): PreparedIdentity;
}>;

const SAFE_ID_PATTERN = /^[^\s\u0000-\u001f\u007f\\/]+$/u;

export function isSafeOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    SAFE_ID_PATTERN.test(value)
  );
}

export function createRepositoryRunnerBindingInputParser(
  failures: RepositoryRunnerBindingInputFailures,
): RepositoryRunnerBindingInputParser {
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

  function isAllowedField(
    field: string,
    allowedFields: ReadonlySet<string>,
  ): boolean {
    return allowedFields.has(field);
  }

  function readInput(
    value: unknown,
    allowedFields: ReadonlySet<string>,
  ): Record<string, unknown> {
    if (!isPlainRecord(value)) {
      return failures.input();
    }

    let keys: readonly (string | symbol)[];
    try {
      keys = Reflect.ownKeys(value);
    } catch {
      return failures.input();
    }

    for (const key of keys) {
      if (typeof key !== "string" || !isAllowedField(key, allowedFields)) {
        return failures.input();
      }
    }

    return value;
  }

  function readOwnValue(
    input: Record<string, unknown>,
    field: string,
  ): { present: boolean; value?: unknown } {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(input, field);
    } catch {
      return failures.input(field);
    }

    if (descriptor === undefined) {
      return { present: false };
    }
    if (!("value" in descriptor) || descriptor.value === undefined) {
      return failures.input(field);
    }
    return { present: true, value: descriptor.value };
  }

  function requireOwnValue(
    input: Record<string, unknown>,
    field: string,
  ): unknown {
    const result = readOwnValue(input, field);
    if (!result.present) {
      return failures.input(field);
    }
    return result.value;
  }

  function parseIdentifier(value: unknown, field: string): string {
    if (!isSafeOpaqueIdentifier(value)) {
      return failures.input(field);
    }
    return value;
  }

  function parseExpectedVersion(value: unknown): number {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return failures.input("expectedVersion");
    }
    return value;
  }

  function parseProjectScope(value: unknown): ProjectContext {
    try {
      return requireProjectContext(value);
    } catch {
      return failures.input("projectContext");
    }
  }

  /**
   * Accept only the ALLOWED decision shape produced by the server Project
   * Scope boundary. The actor comes from that decision's principal; mutation
   * callers cannot supply a separate ownerUserId or actor field.
   */
  function parseAuthorization(value: unknown): PreparedAuthorization {
    const input = readInput(
      value,
      new Set([
        "outcome",
        "principal",
        "projectContext",
        "operationKey",
        "recordProjectId",
        "restoreGeneration",
      ]),
    );
    const outcome = requireOwnValue(input, "outcome");
    if (outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME) {
      return failures.authorization();
    }

    const principalValue = requireOwnValue(input, "principal");
    const principal = readInput(
      principalValue,
      new Set(["actorKind", "actorId"]),
    );
    const actorKind = requireOwnValue(principal, "actorKind");
    if (actorKind !== "USER") {
      return failures.authorization();
    }

    const actorUserId = parseIdentifier(
      requireOwnValue(principal, "actorId"),
      "actorId",
    );
    const projectContextValue = requireOwnValue(input, "projectContext");
    const projectContext = parseProjectScope(projectContextValue);
    const projectId = projectScopeWhere(projectContext).projectId;
    const operationKey = requireOwnValue(input, "operationKey");
    parseProjectOperation(operationKey);
    const recordProjectId = parseIdentifier(
      requireOwnValue(input, "recordProjectId"),
      "recordProjectId",
    );
    if (recordProjectId !== projectId) {
      return failures.authorization();
    }
    const restoreGenerationValue = requireOwnValue(input, "restoreGeneration");
    parseRestoreGeneration(restoreGenerationValue);

    // The decision is an in-process capability. Re-evaluate its source fields
    // through the Project Scope boundary so a structurally identical object
    // with a copied actor ID cannot authorize a mutation.
    const revalidated = evaluateProjectScope({
      principal: principalValue,
      projectContext: projectContextValue,
      operationKey,
      record: { projectId: recordProjectId },
      restoreGeneration: restoreGenerationValue,
      currentRestoreGeneration: restoreGenerationValue,
    });
    if (
      revalidated.decision.outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME ||
      revalidated.decision.principal.actorKind !== actorKind ||
      revalidated.decision.principal.actorId !== actorUserId
    ) {
      return failures.authorization();
    }

    return Object.freeze({
      projectContext,
      projectId,
      actorUserId,
    });
  }

  function prepareIdentity(
    value: unknown,
    mode: "authorize" | "revoke" | "read",
  ): PreparedIdentity {
    const allowedFields = new Set([
      ...(mode === "read" ? ["projectContext", "ownerUserId"] : ["authorization"]),
      "repositoryId",
      "runnerId",
      ...(mode === "revoke" ? ["expectedVersion"] : []),
      ...(mode === "authorize" ? ["expectedVersion"] : []),
    ]);
    const input = readInput(value, allowedFields);
    let projectContext: ProjectContext;
    let projectId: string;
    let actorUserId: string | undefined;
    if (mode === "read") {
      projectContext = parseProjectScope(
        requireOwnValue(input, "projectContext"),
      );
      projectId = projectScopeWhere(projectContext).projectId;
    } else {
      const authorization = parseAuthorization(
        requireOwnValue(input, "authorization"),
      );
      projectContext = authorization.projectContext;
      projectId = authorization.projectId;
      actorUserId = authorization.actorUserId;
    }
    const repositoryId = parseIdentifier(
      requireOwnValue(input, "repositoryId"),
      "repositoryId",
    );
    const runnerId = parseIdentifier(
      requireOwnValue(input, "runnerId"),
      "runnerId",
    );

    const ownerField =
      mode === "read"
        ? readOwnValue(input, "ownerUserId")
        : { present: false };
    const ownerUserId = ownerField.present
      ? parseIdentifier(ownerField.value, "ownerUserId")
      : undefined;

    const expectedField = readOwnValue(input, "expectedVersion");
    const expectedVersion = expectedField.present
      ? parseExpectedVersion(expectedField.value)
      : undefined;
    if (mode === "revoke" && expectedVersion === undefined) {
      return failures.input("expectedVersion");
    }

    return Object.freeze({
      projectContext,
      projectId,
      repositoryId,
      runnerId,
      ...(actorUserId === undefined ? {} : { actorUserId }),
      ...(ownerUserId === undefined ? {} : { ownerUserId }),
      ...(expectedVersion === undefined ? {} : { expectedVersion }),
    });
  }

  return Object.freeze({
    prepareAuthorizeInput: (value) => prepareIdentity(value, "authorize"),
    prepareRevokeInput: (value) => prepareIdentity(value, "revoke"),
    prepareReadInput: (value) => prepareIdentity(value, "read"),
  });
}

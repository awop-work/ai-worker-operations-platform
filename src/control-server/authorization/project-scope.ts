import {
  AUDIT_ACTOR_KINDS,
  type AuditActorKind,
} from "@/src/control-server/persistence/audit-context.js";
import {
  PROJECT_SCOPE_ERROR_CODE,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectOperation,
  type ProjectOperation,
} from "./role-permissions-contract.js";
import {
  parseRestoreGeneration,
  parseProjectId,
  type ProjectId,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";

/**
 * D0 is the common, side-effect-free contract for every Project-scoped
 * entrypoint. Authentication, Membership reads, and permission reads stay
 * in their owning boundaries; they hand this module only server-validated
 * values.
 */
export const PROJECT_SCOPE_ALLOWED_OUTCOME = "ALLOWED" as const;
export const PROJECT_SCOPE_DENIED_OUTCOME = "DENIED" as const;
export const PROJECT_SCOPE_DENIED_CODE = PROJECT_SCOPE_ERROR_CODE;

export type ProjectScopeActorKind = AuditActorKind;

export type ProjectScopePrincipal = Readonly<{
  actorKind: ProjectScopeActorKind;
  actorId: string;
}>;

export type ProjectScopeRecord = Readonly<{
  projectId: ProjectId;
}>;

export type ProjectScopeRequest = Readonly<{
  principal: unknown;
  projectContext: unknown;
  operationKey: unknown;
  record: unknown;
  restoreGeneration: unknown;
  currentRestoreGeneration: unknown;
}>;

export type ProjectScopeAuditTarget =
  | "PRINCIPAL"
  | "PROJECT"
  | "OPERATION"
  | "RECORD"
  | "GENERATION";

export const PROJECT_SCOPE_AUDIT_TARGETS = [
  "PRINCIPAL",
  "PROJECT",
  "OPERATION",
  "RECORD",
  "GENERATION",
] as const satisfies readonly ProjectScopeAuditTarget[];

export type ProjectScopeAuditReason =
  | "ALLOWED"
  | "INVALID_PRINCIPAL"
  | "INVALID_PROJECT_CONTEXT"
  | "INVALID_OPERATION"
  | "INVALID_RECORD"
  | "PROJECT_MISMATCH"
  | "INVALID_RESTORE_GENERATION"
  | "STALE_RESTORE_GENERATION";

export const PROJECT_SCOPE_AUDIT_REASONS = [
  "ALLOWED",
  "INVALID_PRINCIPAL",
  "INVALID_PROJECT_CONTEXT",
  "INVALID_OPERATION",
  "INVALID_RECORD",
  "PROJECT_MISMATCH",
  "INVALID_RESTORE_GENERATION",
  "STALE_RESTORE_GENERATION",
] as const satisfies readonly ProjectScopeAuditReason[];

export type ProjectScopeAuditInput = Readonly<{
  target: ProjectScopeAuditTarget;
  reason: ProjectScopeAuditReason;
}>;

export type ProjectScopeAllowed = Readonly<{
  outcome: typeof PROJECT_SCOPE_ALLOWED_OUTCOME;
  principal: ProjectScopePrincipal;
  projectContext: ProjectContext;
  operationKey: ProjectOperation;
  recordProjectId: ProjectId;
  restoreGeneration: RestoreGeneration;
}>;

export type ProjectScopeDenied = Readonly<{
  outcome: typeof PROJECT_SCOPE_DENIED_OUTCOME;
}>;

export type ProjectScopeDecision = ProjectScopeAllowed | ProjectScopeDenied;

export type ProjectScopeEvaluation = Readonly<{
  decision: ProjectScopeDecision;
  audit: ProjectScopeAuditInput;
}>;

export const PROJECT_SCOPE_CONTRACT_INVALID_CODE =
  "PROJECT_SCOPE_CONTRACT_INVALID" as const;

export type ProjectScopeContractErrorCode =
  typeof PROJECT_SCOPE_CONTRACT_INVALID_CODE;

export class ProjectScopeContractError extends Error {
  constructor(
    readonly code: ProjectScopeContractErrorCode =
      PROJECT_SCOPE_CONTRACT_INVALID_CODE,
  ) {
    super("Invalid Project scope contract input.");
    this.name = "ProjectScopeContractError";
  }
}

const principalTokens = new WeakSet<object>();
const DENIED_DECISION: ProjectScopeDenied = Object.freeze({
  outcome: PROJECT_SCOPE_DENIED_OUTCOME,
});

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  try {
    return fields.every((field) => {
      if (!Object.prototype.hasOwnProperty.call(value, field)) return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    });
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
    return (
      keys.length === fields.length &&
      keys.every(
        (key) => typeof key === "string" && fields.includes(key),
      ) &&
      hasDataProperties(value, fields)
    );
  } catch {
    return false;
  }
}

function isOpaqueActorId(value: unknown): value is string {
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

function parseActorKind(value: unknown): ProjectScopeActorKind | null {
  return typeof value === "string" &&
    AUDIT_ACTOR_KINDS.some((actorKind) => actorKind === value)
    ? value as ProjectScopeActorKind
    : null;
}

function isPrincipalShape(value: unknown): value is ProjectScopePrincipal {
  if (!isObject(value)) return false;
  if (!hasExactDataProperties(value, ["actorKind", "actorId"])) return false;

  const actorKind = parseActorKind(readDataProperty(value, "actorKind"));
  const actorId = readDataProperty(value, "actorId");
  return actorKind !== null && isOpaqueActorId(actorId);
}

function readPrincipal(value: unknown): ProjectScopePrincipal | null {
  if (!isPrincipalShape(value) || !principalTokens.has(value)) return null;

  try {
    return Object.isFrozen(value) ? value : null;
  } catch {
    return null;
  }
}

function readProjectContext(value: unknown): ProjectContext | null {
  try {
    return requireProjectContext(value);
  } catch {
    return null;
  }
}

function readRecordProjectId(value: unknown): ProjectId | null {
  if (!isObject(value) || !hasDataProperties(value, ["projectId"])) {
    return null;
  }

  const projectId = readDataProperty(value, "projectId");
  try {
    return parseProjectId(projectId);
  } catch {
    return null;
  }
}

function readGeneration(value: unknown): RestoreGeneration | null {
  try {
    return parseRestoreGeneration(value);
  } catch {
    return null;
  }
}

function isAuditTarget(value: unknown): value is ProjectScopeAuditTarget {
  return (
    typeof value === "string" &&
    PROJECT_SCOPE_AUDIT_TARGETS.some((target) => target === value)
  );
}

function isAuditReason(value: unknown): value is ProjectScopeAuditReason {
  return (
    typeof value === "string" &&
    PROJECT_SCOPE_AUDIT_REASONS.some((reason) => reason === value)
  );
}

function invalidContractInput(): never {
  throw new ProjectScopeContractError();
}

/** Parse the only data allowed to cross the Project Scope audit boundary. */
export function parseProjectScopeAuditInput(
  value: unknown,
): ProjectScopeAuditInput {
  if (
    !isObject(value) ||
    !hasExactDataProperties(value, ["target", "reason"])
  ) {
    return invalidContractInput();
  }

  const target = readDataProperty(value, "target");
  const reason = readDataProperty(value, "reason");
  if (!isAuditTarget(target) || !isAuditReason(reason)) {
    return invalidContractInput();
  }

  return Object.freeze({ target, reason });
}

export function isProjectScopeAuditInput(
  value: unknown,
): value is ProjectScopeAuditInput {
  try {
    parseProjectScopeAuditInput(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create an opaque principal only after an owning authentication boundary has
 * completed its server-side checks. Calling this does not perform auth.
 */
export function createProjectScopePrincipal(
  value: unknown,
): ProjectScopePrincipal {
  if (
    !isObject(value) ||
    !hasExactDataProperties(value, ["actorKind", "actorId"])
  ) {
    return invalidContractInput();
  }

  const actorKind = parseActorKind(readDataProperty(value, "actorKind"));
  const actorId = readDataProperty(value, "actorId");
  if (actorKind === null || !isOpaqueActorId(actorId)) {
    return invalidContractInput();
  }

  const principal = Object.freeze({ actorKind, actorId });
  principalTokens.add(principal);
  return principal;
}

function allowed(
  principal: ProjectScopePrincipal,
  projectContext: ProjectContext,
  operationKey: ProjectOperation,
  recordProjectId: ProjectId,
  restoreGeneration: RestoreGeneration,
): ProjectScopeEvaluation {
  return Object.freeze({
    decision: Object.freeze({
      outcome: PROJECT_SCOPE_ALLOWED_OUTCOME,
      principal,
      projectContext,
      operationKey,
      recordProjectId,
      restoreGeneration,
    }),
    audit: Object.freeze({
      target: "PROJECT",
      reason: "ALLOWED",
    }),
  });
}

function denied(
  target: ProjectScopeAuditTarget,
  reason: ProjectScopeAuditReason,
): ProjectScopeEvaluation {
  return Object.freeze({
    decision: DENIED_DECISION,
    audit: Object.freeze({ target, reason }),
  });
}

function readRequest(value: unknown): ProjectScopeRequest | null {
  if (
    !isObject(value) ||
    !hasExactDataProperties(value, [
      "principal",
      "projectContext",
      "operationKey",
      "record",
      "restoreGeneration",
      "currentRestoreGeneration",
    ])
  ) {
    return null;
  }

  return {
    principal: readDataProperty(value, "principal"),
    projectContext: readDataProperty(value, "projectContext"),
    operationKey: readDataProperty(value, "operationKey"),
    record: readDataProperty(value, "record"),
    restoreGeneration: readDataProperty(value, "restoreGeneration"),
    currentRestoreGeneration: readDataProperty(
      value,
      "currentRestoreGeneration",
    ),
  };
}

/**
 * Evaluate a request without reading a database or causing a side effect.
 * All failures return the same external decision; only the internal audit
 * projection retains a finite reason and target category.
 */
export function evaluateProjectScope(value: unknown): ProjectScopeEvaluation {
  const request = readRequest(value);
  if (request === null) return denied("PROJECT", "INVALID_PROJECT_CONTEXT");

  const principal = readPrincipal(request.principal);
  if (principal === null) return denied("PRINCIPAL", "INVALID_PRINCIPAL");

  const projectContext = readProjectContext(request.projectContext);
  if (projectContext === null) {
    return denied("PROJECT", "INVALID_PROJECT_CONTEXT");
  }

  let operationKey: ProjectOperation;
  try {
    operationKey = parseProjectOperation(request.operationKey);
  } catch {
    return denied("OPERATION", "INVALID_OPERATION");
  }

  const recordProjectId = readRecordProjectId(request.record);
  if (recordProjectId === null) return denied("RECORD", "INVALID_RECORD");
  if (recordProjectId !== projectContext.projectId) {
    return denied("RECORD", "PROJECT_MISMATCH");
  }

  const restoreGeneration = readGeneration(request.restoreGeneration);
  const currentRestoreGeneration = readGeneration(
    request.currentRestoreGeneration,
  );
  if (restoreGeneration === null || currentRestoreGeneration === null) {
    return denied("GENERATION", "INVALID_RESTORE_GENERATION");
  }
  if (restoreGeneration !== currentRestoreGeneration) {
    return denied("GENERATION", "STALE_RESTORE_GENERATION");
  }

  return allowed(
    principal,
    projectContext,
    operationKey,
    recordProjectId,
    restoreGeneration,
  );
}

/** Return only the external decision shape to callers such as HTTP routes. */
export function authorizeProjectScope(value: unknown): ProjectScopeDecision {
  return evaluateProjectScope(value).decision;
}

export const validateProjectScope = evaluateProjectScope;

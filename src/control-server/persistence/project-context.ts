import {
  parseProjectId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";

/**
 * All project-scope failures intentionally share one code and one message.
 * A caller must not be able to distinguish a missing context, a malformed
 * reference, or a reference to a different project.
 */
export const PROJECT_SCOPE_ERROR_CODE = "PROJECT_SCOPE_DENIED" as const;

export type ProjectScopeErrorCode = typeof PROJECT_SCOPE_ERROR_CODE;

export type ProjectContext = Readonly<{
  projectId: ProjectId;
}>;

/** The only project information exposed to a scoped persistence operation. */
export type ProjectScope = Readonly<{
  projectId: ProjectId;
}>;

export type ProjectScopedReference = Readonly<{
  projectId: unknown;
}>;

const projectContextTokens = new WeakSet<object>();

export class ProjectScopeError extends Error {
  constructor(readonly code: ProjectScopeErrorCode = PROJECT_SCOPE_ERROR_CODE) {
    super("Project scope is unavailable.");
    this.name = "ProjectScopeError";
  }
}

function rejectProjectScope(): never {
  throw new ProjectScopeError();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(record: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function scopeFromContext(context: ProjectContext): ProjectScope {
  return Object.freeze({ projectId: context.projectId });
}

function readReferenceProjectId(
  reference: unknown,
): ProjectId | undefined {
  if (!isRecord(reference) || !hasOwn(reference, "projectId")) {
    return undefined;
  }

  try {
    return parseProjectId(reference.projectId);
  } catch {
    return undefined;
  }
}

/**
 * Issue an in-process context token after the authorization boundary has
 * established the caller's project. This function creates a consistency
 * context; it is deliberately not an authorization check.
 */
export function createProjectContext(projectId: unknown): ProjectContext {
  let parsedProjectId: ProjectId;
  try {
    parsedProjectId = parseProjectId(projectId);
  } catch {
    return rejectProjectScope();
  }

  const context = Object.freeze({ projectId: parsedProjectId });
  projectContextTokens.add(context);
  return context;
}

/**
 * Return true only for a context issued by this module. A decoded object or a
 * client-provided `{ projectId }` object is not a valid persistence context.
 */
export function isProjectContext(value: unknown): value is ProjectContext {
  return isRecord(value) && projectContextTokens.has(value);
}

export function requireProjectContext(value: unknown): ProjectContext {
  if (!isProjectContext(value)) {
    return rejectProjectScope();
  }

  return value;
}

/**
 * Re-check a project ID against the trusted context before a scoped read or
 * write. The raw ID is never accepted as the context itself.
 */
export function assertProjectContext(
  context: unknown,
  projectId: unknown,
): ProjectScope {
  const trustedContext = requireProjectContext(context);

  let expectedProjectId: ProjectId;
  try {
    expectedProjectId = parseProjectId(projectId);
  } catch {
    return rejectProjectScope();
  }

  if (expectedProjectId !== trustedContext.projectId) {
    return rejectProjectScope();
  }

  return scopeFromContext(trustedContext);
}

/** Re-check one parent or child record before using its persistence key. */
export function assertProjectReference(
  context: unknown,
  reference: unknown,
): ProjectScope {
  const trustedContext = requireProjectContext(context);
  const referenceProjectId = readReferenceProjectId(reference);

  if (
    referenceProjectId === undefined ||
    referenceProjectId !== trustedContext.projectId
  ) {
    return rejectProjectScope();
  }

  return scopeFromContext(trustedContext);
}

/**
 * Re-check both sides of a parent/child relationship. This covers the
 * Project+Entity composite references used by Task/Repository and similar
 * tables without embedding model-specific persistence code here.
 */
export function assertProjectRelation(
  context: unknown,
  parent: unknown,
  child: unknown,
): ProjectScope {
  const trustedContext = requireProjectContext(context);
  const parentProjectId = readReferenceProjectId(parent);
  const childProjectId = readReferenceProjectId(child);

  if (
    parentProjectId === undefined ||
    childProjectId === undefined ||
    parentProjectId !== trustedContext.projectId ||
    childProjectId !== trustedContext.projectId
  ) {
    return rejectProjectScope();
  }

  return scopeFromContext(trustedContext);
}

/**
 * Build the only project predicate a scoped repository operation should pass
 * into its database query. No raw client Project ID can enter this helper.
 */
export function projectScopeWhere(context: unknown): ProjectScope {
  return scopeFromContext(requireProjectContext(context));
}

export function withProjectScope<T>(
  context: unknown,
  operation: (scope: ProjectScope) => T | PromiseLike<T>,
): T | PromiseLike<T> {
  if (typeof operation !== "function") {
    return rejectProjectScope();
  }

  return operation(projectScopeWhere(context));
}

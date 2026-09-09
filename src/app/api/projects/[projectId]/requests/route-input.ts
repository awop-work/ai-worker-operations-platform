import type { ProjectAuthorizationSession } from "@/src/control-server/authorization/project-authorization";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";
import {
  parseProjectId,
  parseRestoreGeneration,
} from "@/src/awop-protocol/contracts";

export type RouteObject = Record<string, unknown>;

export function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

export function isPlainRecord(value: unknown): value is RouteObject {
  if (!isObject(value) || Array.isArray(value)) return false;

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

export function readDataProperty(
  value: RouteObject,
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

export function hasExactDataKeys(
  value: RouteObject,
  expectedKeys: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  if (
    keys.length !== expectedKeys.length ||
    keys.some(
      (key) => typeof key !== "string" || !expectedKeys.includes(key),
    )
  ) {
    return false;
  }

  return expectedKeys.every((key) => {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor !== undefined && "value" in descriptor;
    } catch {
      return false;
    }
  });
}

export function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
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

export function parseRequestId(value: unknown): string | null {
  return isSafeOpaqueIdentifier(value) ? value : null;
}

export function isFiniteDate(value: unknown): value is Date {
  if (!(value instanceof Date)) return false;
  try {
    return Number.isFinite(Date.prototype.getTime.call(value));
  } catch {
    return false;
  }
}

export function isValidSession(value: unknown): value is ProjectAuthorizationSession {
  if (!isPlainRecord(value)) return false;
  const applicationSessionId = readDataProperty(value, "applicationSessionId");
  const userId = readDataProperty(value, "userId");
  const restoreGeneration = readDataProperty(value, "restoreGeneration");
  const idleExpiresAt = readDataProperty(value, "idleExpiresAt");
  const absoluteExpiresAt = readDataProperty(value, "absoluteExpiresAt");
  return (
    hasExactDataKeys(value, [
      "applicationSessionId",
      "userId",
      "restoreGeneration",
      "idleExpiresAt",
      "absoluteExpiresAt",
    ]) &&
    isSafeOpaqueIdentifier(applicationSessionId) &&
    isSafeOpaqueIdentifier(userId) &&
    typeof restoreGeneration === "bigint" &&
    restoreGeneration >= 0n &&
    isFiniteDate(idleExpiresAt) &&
    isFiniteDate(absoluteExpiresAt) &&
    idleExpiresAt.getTime() <= absoluteExpiresAt.getTime()
  );
}

export function sessionRestoreGenerationNumber(
  session: ProjectAuthorizationSession,
): number | null {
  if (
    typeof session.restoreGeneration !== "bigint" ||
    session.restoreGeneration < 0n ||
    session.restoreGeneration > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    return null;
  }

  try {
    return parseRestoreGeneration(Number(session.restoreGeneration));
  } catch {
    return null;
  }
}

export async function readRouteParams(
  context: unknown,
  expectedKeys: readonly string[],
): Promise<RouteObject | null> {
  if (!isPlainRecord(context)) return null;
  const rawParams = readDataProperty(context, "params");

  let params: unknown;
  try {
    params = await rawParams;
  } catch {
    return null;
  }
  if (!isPlainRecord(params) || !hasExactDataKeys(params, expectedKeys)) {
    return null;
  }

  for (const key of expectedKeys) {
    if (typeof readDataProperty(params, key) !== "string") return null;
  }
  return params;
}

export async function readProjectIdParam(
  context: unknown,
): Promise<string | null> {
  const params = await readRouteParams(context, ["projectId"]);
  if (params === null) return null;

  try {
    return parseProjectId(readDataProperty(params, "projectId"));
  } catch {
    return null;
  }
}

export async function readProjectAndRequestIdParams(
  context: unknown,
): Promise<Readonly<{ projectId: string; requestId: string }> | null> {
  const params = await readRouteParams(context, ["projectId", "requestId"]);
  if (params === null) return null;

  try {
    const projectId = parseProjectId(readDataProperty(params, "projectId"));
    const requestId = parseRequestId(readDataProperty(params, "requestId"));
    return requestId === null ? null : Object.freeze({ projectId, requestId });
  } catch {
    return null;
  }
}

export async function readRequestJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function parseCreateBody(value: unknown): boolean {
  // Request IDs are server-owned; the public create body intentionally has no
  // identifier field.
  return isPlainRecord(value) && hasExactDataKeys(value, []);
}

export function hasProjectContextShape(value: unknown): value is ProjectContext {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["projectId"])) {
    return false;
  }

  try {
    parseProjectId(readDataProperty(value, "projectId"));
    return true;
  } catch {
    return false;
  }
}

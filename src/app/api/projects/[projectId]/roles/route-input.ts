import {
  parseProjectOperation,
  parseProjectPermissionVersion,
  parseProjectRole,
  type ProjectOperation,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract";
import { parseProjectId } from "@/src/awop-protocol/contracts";
import type {
  RolePermissionRouteContext,
  RolePermissionRouteDependencies,
} from "@/src/app/api/projects/[projectId]/roles/route";

export type RouteObject = Record<string, unknown>;

export type ParsedRoleMutation = Readonly<{
  kind: "role";
  userId: string;
  roleKey: ProjectRole;
  expectedVersion: number;
}>;

export type ParsedPermissionMutation = Readonly<{
  kind: "permission";
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
  enabled: boolean;
  expectedVersion: number;
}>;

export type ParsedMutation =
  | ParsedRoleMutation
  | ParsedPermissionMutation;

export function isPlainRecord(value: unknown): value is RouteObject {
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

export function readDataProperty(value: RouteObject, field: string): unknown {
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

export function isValidRouteDependencies(
  value: unknown,
): value is RolePermissionRouteDependencies {
  if (!isPlainRecord(value)) return false;

  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "changeRole")) &&
    isCallable(readDataProperty(value, "changePermission")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string" &&
    (readDataProperty(value, "now") === undefined ||
      isCallable(readDataProperty(value, "now")))
  );
}

export function readProjectIdFromParams(value: unknown): string | null {
  if (!isPlainRecord(value) || !hasExactDataKeys(value, ["projectId"])) {
    return null;
  }

  try {
    return parseProjectId(readDataProperty(value, "projectId"));
  } catch {
    return null;
  }
}

export async function readProjectId(
  context: RolePermissionRouteContext,
): Promise<string | null> {
  try {
    return readProjectIdFromParams(await context.params);
  } catch {
    return null;
  }
}

export function readSingleQueryParameter(
  request: Request,
  name: string,
): unknown {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }

  const names = [...url.searchParams.keys()];
  if (names.some((candidate) => candidate !== name)) return null;

  const values = url.searchParams.getAll(name);
  if (values.length !== 1 || values[0] === undefined) return null;
  return values[0];
}

export function parseUserId(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return null;
  }

  return value;
}

export function parseMutation(value: unknown): ParsedMutation | null {
  if (!isPlainRecord(value)) return null;

  const kind = readDataProperty(value, "kind");
  try {
    if (
      kind === "role" &&
      hasExactDataKeys(value, ["kind", "userId", "roleKey", "expectedVersion"])
    ) {
      const userId = parseUserId(readDataProperty(value, "userId"));
      if (userId === null) return null;
      return Object.freeze({
        kind,
        userId,
        roleKey: parseProjectRole(readDataProperty(value, "roleKey")),
        expectedVersion: parseProjectPermissionVersion(
          readDataProperty(value, "expectedVersion"),
        ),
      });
    }

    if (
      kind === "permission" &&
      hasExactDataKeys(
        value,
        ["kind", "roleKey", "operationKey", "enabled", "expectedVersion"],
      )
    ) {
      const enabled = readDataProperty(value, "enabled");
      if (typeof enabled !== "boolean") return null;
      return Object.freeze({
        kind,
        roleKey: parseProjectRole(readDataProperty(value, "roleKey")),
        operationKey: parseProjectOperation(
          readDataProperty(value, "operationKey"),
        ),
        enabled,
        expectedVersion: parseProjectPermissionVersion(
          readDataProperty(value, "expectedVersion"),
        ),
      });
    }
  } catch {
    return null;
  }

  return null;
}

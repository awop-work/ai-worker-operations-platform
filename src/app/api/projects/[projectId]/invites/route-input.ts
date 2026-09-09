import { isProjectRole } from "@/src/control-server/authorization/role-permissions-contract";
import type { ProjectAuthorizationSession } from "@/src/control-server/authorization/project-authorization";
import type { InviteView } from "@/src/control-server/invite/invite-lifecycle";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";
import { parseProjectId, parseRestoreGeneration } from "@/src/awop-protocol/contracts";
import type {
  InviteAcceptanceTarget,
  InviteCollectionRouteDependencies,
} from "@/src/app/api/projects/[projectId]/invites/route";

export type RouteObject = Record<string, unknown>;
export type InviteStatus = InviteView["status"];

const INVITE_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "DECLINED",
  "REVOKED",
  "EXPIRED",
] as const satisfies readonly InviteStatus[];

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

export function parseInviteRole(value: unknown): InviteView["roleKey"] {
  if (!isProjectRole(value)) {
    throw new TypeError("Invite role is invalid.");
  }
  return value;
}

export function isInviteStatus(value: unknown): value is InviteStatus {
  return (
    typeof value === "string" &&
    INVITE_STATUSES.some((status) => status === value)
  );
}

export function parseInviteStatus(value: unknown): InviteStatus {
  if (!isInviteStatus(value)) {
    throw new TypeError("Invite status is invalid.");
  }
  return value;
}

export function parseInviteId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    throw new TypeError("Invite ID is invalid.");
  }
  return value;
}

export function normalizeInviteRecipientEmail(value: unknown): string {
  if (typeof value !== "string") {
    throw new TypeError("Invite recipient email is invalid.");
  }

  const normalized = value.trim().toLowerCase();
  const separator = normalized.indexOf("@");
  const lastSeparator = normalized.lastIndexOf("@");
  const localPart = separator > 0 ? normalized.slice(0, separator) : "";
  const domain = separator >= 0 ? normalized.slice(separator + 1) : "";
  if (
    normalized.length < 3 ||
    normalized.length > 320 ||
    separator <= 0 ||
    separator !== lastSeparator ||
    domain.length === 0 ||
    localPart.length > 64 ||
    domain.length > 255 ||
    /\s/u.test(normalized) ||
    /[\u0000-\u001f\u007f]/u.test(normalized) ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..")
  ) {
    throw new TypeError("Invite recipient email is invalid.");
  }

  return normalized;
}

export function parseInviteTokenHash(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new TypeError("Invite token hash is invalid.");
  }
  return value;
}

export function parseInviteExpectedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2_147_483_647
  ) {
    throw new TypeError("Invite version is invalid.");
  }
  return value;
}

export function isFiniteDate(value: unknown): value is Date {
  if (!(value instanceof Date)) return false;
  try {
    return Number.isFinite(Date.prototype.getTime.call(value));
  } catch {
    return false;
  }
}

export function isValidRouteDependencies(
  value: unknown,
): value is InviteCollectionRouteDependencies {
  if (!isPlainRecord(value)) return false;
  return (
    isCallable(readDataProperty(value, "authenticate")) &&
    isCallable(readDataProperty(value, "authorize")) &&
    isCallable(readDataProperty(value, "issue")) &&
    isCallable(readDataProperty(value, "reissue")) &&
    typeof readDataProperty(value, "allowedOrigin") === "string"
  );
}

export function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function isIssuedProjectContext(value: unknown): value is ProjectContext {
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

/** Keep the server-issued context object identity across the route boundary. */
export function requireProjectContext(value: unknown): ProjectContext {
  if (!isIssuedProjectContext(value)) {
    throw new TypeError("Invite project context is invalid.");
  }
  return value;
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

export async function readProjectAndInviteIdParams(
  context: unknown,
): Promise<Readonly<{ projectId: string; inviteId: string }> | null> {
  const params = await readRouteParams(context, ["projectId", "inviteId"]);
  if (params === null) return null;

  try {
    return Object.freeze({
      projectId: parseProjectId(readDataProperty(params, "projectId")),
      inviteId: parseInviteId(readDataProperty(params, "inviteId")),
    });
  } catch {
    return null;
  }
}

export async function readTokenParam(context: unknown): Promise<string | null> {
  const params = await readRouteParams(context, ["token"]);
  if (params === null) return null;
  const token = readDataProperty(params, "token");
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    token !== token.trim() ||
    /\s/u.test(token) ||
    /[\u0000-\u001f\u007f]/u.test(token) ||
    /[\\/]/u.test(token)
  ) {
    return null;
  }
  return token;
}

export async function readInviteJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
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

export function toInviteAcceptanceSession(
  session: ProjectAuthorizationSession,
): Readonly<{
  applicationSessionId: string;
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}> {
  return Object.freeze({
    applicationSessionId: session.applicationSessionId,
    userId: session.userId,
    restoreGeneration: session.restoreGeneration,
    idleExpiresAt: cloneDate(session.idleExpiresAt),
    absoluteExpiresAt: cloneDate(session.absoluteExpiresAt),
  });
}

export async function deriveInviteTokenHash(
  token: string,
  hashToken: (token: string) => unknown,
): Promise<string | null> {
  let value: unknown;
  try {
    value = await hashToken(token);
  } catch {
    return null;
  }

  try {
    if (typeof value !== "string" || value.length === 0) return null;
    if (value !== value.trim() || /\s/u.test(value)) return null;
    if (/[\u0000-\u001f\u007f]/u.test(value)) return null;
    return parseInviteTokenHash(value);
  } catch {
    return null;
  }
}

export function validateInviteAcceptanceTarget(
  value: unknown,
): InviteAcceptanceTarget | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataKeys(value, ["projectContext", "inviteId", "expectedVersion"])
  ) {
    return null;
  }

  try {
    return Object.freeze({
      projectContext: requireProjectContext(
        readDataProperty(value, "projectContext"),
      ),
      inviteId: parseInviteId(readDataProperty(value, "inviteId")),
      expectedVersion: parseInviteExpectedVersion(
        readDataProperty(value, "expectedVersion"),
      ),
    });
  } catch {
    return null;
  }
}

export function parseIssueBody(value: unknown): Readonly<{
  recipientEmail: string;
  roleKey: ReturnType<typeof parseInviteRole>;
  reissue: boolean;
}> | null {
  if (!isPlainRecord(value)) return null;

  const keys = hasExactDataKeys(value, ["recipientEmail", "roleKey"])
    ? ["recipientEmail", "roleKey"]
    : hasExactDataKeys(value, ["recipientEmail", "roleKey", "reissue"])
      ? ["recipientEmail", "roleKey", "reissue"]
      : null;
  if (keys === null) return null;

  try {
    const reissue =
      keys.length === 3 ? readDataProperty(value, "reissue") : false;
    if (typeof reissue !== "boolean") return null;
    return Object.freeze({
      recipientEmail: normalizeInviteRecipientEmail(
        readDataProperty(value, "recipientEmail"),
      ),
      roleKey: parseInviteRole(readDataProperty(value, "roleKey")),
      reissue,
    });
  } catch {
    return null;
  }
}

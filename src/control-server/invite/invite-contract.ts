import {
  isProjectRole,
  parseProjectRole,
  PROJECT_ROLES,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** The persisted Invite state machine is intentionally finite. */
export const INVITE_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "DECLINED",
  "REVOKED",
  "EXPIRED",
] as const;

export type InviteStatus = (typeof INVITE_STATUSES)[number];

export const INVITE_TERMINAL_STATUSES = [
  "ACCEPTED",
  "DECLINED",
  "REVOKED",
  "EXPIRED",
] as const;

export type InviteTerminalStatus = (typeof INVITE_TERMINAL_STATUSES)[number];

/** Invite roles are the existing finite Project Role catalog, not free text. */
export { PROJECT_ROLES };
export type { ProjectRole };

export const INVITE_CONTRACT_INPUT_INVALID_CODE =
  "INVITE_CONTRACT_INPUT_INVALID" as const;

export type InviteContractField =
  | "projectContext"
  | "inviteId"
  | "recipientEmail"
  | "issuedByUserId"
  | "roleKey"
  | "tokenHash"
  | "status"
  | "issuedAt"
  | "expiresAt"
  | "version"
  | "expectedVersion";

export class InviteContractError extends Error {
  constructor(
    readonly code: typeof INVITE_CONTRACT_INPUT_INVALID_CODE =
      INVITE_CONTRACT_INPUT_INVALID_CODE,
    readonly field?: InviteContractField,
  ) {
    const message =
      field === undefined
        ? "Invalid Invite contract input."
        : `Invalid Invite contract input field: ${field}`;
    super(message);
    this.name = "InviteContractError";
  }
}

export type InviteRecord = Readonly<{
  inviteId: string;
  projectId: string;
  recipientEmail: string;
  roleKey: ProjectRole;
  issuedByUserId: string;
  /** This is a digest only; the bearer token is never part of this record. */
  tokenHash: string;
  status: InviteStatus;
  issuedAt: Date;
  expiresAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type InviteIssueInput = Readonly<{
  /** A server-issued ProjectContext; a raw Project ID is not accepted. */
  projectContext: unknown;
  issuedByUserId: unknown;
  recipientEmail: unknown;
  roleKey: unknown;
  /** The caller supplies a digest, never the bearer token. */
  tokenHash: unknown;
}>;

export type InviteReadInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
}>;

export type InviteTokenHashReadInput = Readonly<{
  tokenHash: unknown;
}>;

export type InviteScopedTransitionInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  expectedVersion: unknown;
}>;

export type InviteTokenTransitionInput = InviteScopedTransitionInput &
  Readonly<{
    tokenHash: unknown;
  }>;

export function isInviteStatus(value: unknown): value is InviteStatus {
  return (
    typeof value === "string" &&
    INVITE_STATUSES.some((status) => status === value)
  );
}

export function parseInviteStatus(value: unknown): InviteStatus {
  if (!isInviteStatus(value)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "status",
    );
  }
  return value;
}

export function isInviteRole(value: unknown): value is ProjectRole {
  return isProjectRole(value);
}

export function parseInviteRole(value: unknown): ProjectRole {
  try {
    return parseProjectRole(value);
  } catch {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "roleKey",
    );
  }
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

export function parseInviteId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "inviteId",
    );
  }
  return value;
}

export function parseInviteIssuerUserId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "issuedByUserId",
    );
  }
  return value;
}

/**
 * Store one canonical email representation. The local part and domain are
 * kept opaque; this boundary only rejects malformed or unsafe separators.
 */
export function normalizeInviteRecipientEmail(value: unknown): string {
  if (typeof value !== "string") {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "recipientEmail",
    );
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
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "recipientEmail",
    );
  }

  return normalized;
}

/**
 * Keep the token hash opaque at D0. Only a storage-safe value is required;
 * its algorithm, namespace, and version belong to a later design decision.
 */
export function isInviteTokenHash(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

export function parseInviteTokenHash(value: unknown): string {
  if (!isInviteTokenHash(value)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "tokenHash",
    );
  }
  return value;
}

export function parseInviteVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2_147_483_647
  ) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "version",
    );
  }
  return value;
}

export function parseInviteExpectedVersion(value: unknown): number {
  try {
    return parseInviteVersion(value);
  } catch {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      "expectedVersion",
    );
  }
}

export function parseInviteTimestamp(
  value: unknown,
  field: "issuedAt" | "expiresAt",
): Date {
  if (!(value instanceof Date)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      field,
    );
  }

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      field,
    );
  }
  if (!Number.isFinite(timestamp)) {
    throw new InviteContractError(
      INVITE_CONTRACT_INPUT_INVALID_CODE,
      field,
    );
  }
  return new Date(timestamp);
}

export function isInviteLifetimeValid(
  issuedAt: Date,
  expiresAt: Date,
): boolean {
  return expiresAt.getTime() - issuedAt.getTime() === INVITE_TTL_MS;
}

export function canTransitionInviteStatus(
  from: InviteStatus,
  to: InviteStatus,
): boolean {
  return (
    isInviteStatus(from) &&
    isInviteStatus(to) &&
    from === "PENDING" &&
    to !== "PENDING"
  );
}

export function isInviteAcceptableAt(
  record: Pick<InviteRecord, "status" | "expiresAt">,
  now: Date,
): boolean {
  return (
    record.status === "PENDING" &&
    Number.isFinite(now.getTime()) &&
    now.getTime() < record.expiresAt.getTime()
  );
}

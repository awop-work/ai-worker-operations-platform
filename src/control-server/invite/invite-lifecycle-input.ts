import type {
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import {
  parseProjectRole,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import {
  normalizeInviteRecipientEmail,
  parseInviteExpectedVersion,
  parseInviteId,
  parseInviteTokenHash,
} from "@/src/control-server/invite/invite-contract.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
} from "@/src/awop-protocol/contracts";
import type {
  InviteLifecycleField,
} from "./invite-lifecycle.js";

export type InviteLifecycleInputFailures = Readonly<{
  input: (field?: InviteLifecycleField) => never;
  invariant: () => never;
  tokenIssuance: () => never;
}>;

export type PreparedAdminIssue = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: string;
  recipientEmail: string;
  roleKey: ProjectRole;
}>;

export type PreparedAdminRevoke = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: string;
  inviteId: string;
  expectedVersion: number;
}>;

export type PreparedTokenAction = Readonly<{
  inviteId: string;
  tokenHash: string;
  expectedVersion: number;
  actorId: string;
  actorKind: "USER" | "SYSTEM";
  restoreGeneration: number;
}>;

export type PreparedExpire = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  expectedVersion: number;
  restoreGeneration: number;
}>;

export type PreparedConfirmationCodeMail = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  recipientEmail?: string;
  confirmationCode: string;
}>;

export type PreparedTokenMaterial = Readonly<{
  token: string;
  tokenHash: string;
}>;

export type InviteLifecycleInputParser = Readonly<{
  prepareAdminIssue(input: unknown): PreparedAdminIssue;
  prepareAdminRevoke(input: unknown): PreparedAdminRevoke;
  prepareConfirmationCodeMail(input: unknown): PreparedConfirmationCodeMail;
  prepareTokenAction(
    input: unknown,
    systemActorId: string,
    systemRestoreGeneration: number,
  ): PreparedTokenAction;
  prepareExpire(input: unknown, systemRestoreGeneration: number): PreparedExpire;
  prepareTokenRead(input: unknown): string;
  parseTokenMaterial(value: unknown): PreparedTokenMaterial;
  parseTimestamp(value: unknown, field: InviteLifecycleField): Date;
}>;

const ADMIN_ISSUE_FIELDS = [
  "session",
  "projectId",
  "recipientEmail",
  "roleKey",
] as const;
const ADMIN_REVOKE_FIELDS = [
  "session",
  "projectId",
  "inviteId",
  "expectedVersion",
] as const;
const TOKEN_ACTION_FIELDS = [
  "inviteId",
  "tokenHash",
  "expectedVersion",
  "actorId",
  "restoreGeneration",
] as const;
const EXPIRE_FIELDS = [
  "projectContext",
  "inviteId",
  "expectedVersion",
  "restoreGeneration",
] as const;
const TOKEN_READ_FIELDS = ["tokenHash"] as const;
const CONFIRMATION_CODE_MAIL_FIELDS = [
  "projectContext",
  "inviteId",
  "recipientEmail",
  "confirmationCode",
] as const;
const SESSION_FIELDS = [
  "applicationSessionId",
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;

const CONFIRMATION_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CONFIRMATION_CODE_RAW_PATTERN = new RegExp(
  `^[${CONFIRMATION_CODE_ALPHABET}]{12}$`,
  "u",
);
const CONFIRMATION_CODE_DISPLAY_PATTERN = new RegExp(
  `^[${CONFIRMATION_CODE_ALPHABET}]{4}(?:-[${CONFIRMATION_CODE_ALPHABET}]{4}){2}$`,
  "u",
);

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

export function createInviteLifecycleInputParser(
  failures: InviteLifecycleInputFailures,
): InviteLifecycleInputParser {
  function hasOwn(value: Record<string, unknown>, field: string): boolean {
    return Object.prototype.hasOwnProperty.call(value, field);
  }

  function readInput(
    value: unknown,
    allowedFields: readonly string[],
    requiredFields: readonly string[],
  ): Record<string, unknown> {
    if (!isPlainRecord(value)) return failures.input();

    let fields: readonly PropertyKey[];
    try {
      fields = Reflect.ownKeys(value);
    } catch {
      return failures.input();
    }

    for (const field of fields) {
      if (
        typeof field !== "string" ||
        !allowedFields.some((allowed) => allowed === field)
      ) {
        return failures.input();
      }

      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failures.input();
      }
      if (
        descriptor === undefined ||
        !("value" in descriptor) ||
        descriptor.value === undefined
      ) {
        return failures.input(field as InviteLifecycleField);
      }
    }

    for (const field of requiredFields) {
      if (!hasOwn(value, field)) {
        return failures.input(field as InviteLifecycleField);
      }
    }

    return value;
  }

  function requiredInput(
    input: Record<string, unknown>,
    field: InviteLifecycleField,
  ): unknown {
    if (!hasOwn(input, field) || input[field] === undefined) {
      return failures.input(field);
    }
    return input[field];
  }

  function parseIdentifier(
    value: unknown,
    field: "actorId" | "inviteId" | "projectId",
  ): string {
    if (!isSafeOpaqueIdentifier(value)) return failures.input(field);
    return value;
  }

  function parseTimestamp(value: unknown, field: InviteLifecycleField): Date {
    if (!(value instanceof Date)) return failures.input(field);

    let timestamp: number;
    try {
      timestamp = Date.prototype.getTime.call(value);
    } catch {
      return failures.input(field);
    }
    if (!Number.isFinite(timestamp)) return failures.input(field);
    return new Date(timestamp);
  }

  function parseSession(value: unknown): ProjectAuthorizationSession {
    const input = readInput(value, SESSION_FIELDS, SESSION_FIELDS);
    const rawApplicationSessionId = input.applicationSessionId;
    const rawUserId = input.userId;
    if (!isSafeOpaqueIdentifier(rawApplicationSessionId)) {
      return failures.input("session");
    }
    if (!isSafeOpaqueIdentifier(rawUserId)) return failures.input("session");

    const restoreGeneration = input.restoreGeneration;
    if (typeof restoreGeneration !== "bigint" || restoreGeneration < 0n) {
      return failures.input("session");
    }

    const idleExpiresAt = parseTimestamp(input.idleExpiresAt, "session");
    const absoluteExpiresAt = parseTimestamp(input.absoluteExpiresAt, "session");
    if (idleExpiresAt.getTime() > absoluteExpiresAt.getTime()) {
      return failures.input("session");
    }

    return Object.freeze({
      applicationSessionId: rawApplicationSessionId,
      userId: rawUserId,
      restoreGeneration,
      idleExpiresAt,
      absoluteExpiresAt,
    });
  }

  function parseGeneration(value: unknown): number {
    try {
      return parseRestoreGeneration(value);
    } catch {
      return failures.input("restoreGeneration");
    }
  }

  function parseRole(value: unknown): ProjectRole {
    try {
      return parseProjectRole(value);
    } catch {
      return failures.input("roleKey");
    }
  }

  function parseProject(value: unknown): string {
    try {
      return parseProjectId(value);
    } catch {
      return failures.input("projectId");
    }
  }

  function parseInviteIdentifier(value: unknown): string {
    try {
      return parseInviteId(value);
    } catch {
      return failures.input("inviteId");
    }
  }

  function parseVersion(value: unknown): number {
    try {
      return parseInviteExpectedVersion(value);
    } catch {
      return failures.input("expectedVersion");
    }
  }

  function parseHash(value: unknown): string {
    try {
      return parseInviteTokenHash(value);
    } catch {
      return failures.input("tokenHash");
    }
  }

  function normalizeConfirmationCodeForMail(value: unknown): string {
    if (typeof value !== "string") return failures.input("confirmationCode");

    const upper = value.toUpperCase();
    if (
      !CONFIRMATION_CODE_RAW_PATTERN.test(upper) &&
      !CONFIRMATION_CODE_DISPLAY_PATTERN.test(upper)
    ) {
      return failures.input("confirmationCode");
    }
    return upper.replaceAll("-", "");
  }

  function parseOptionalActor(
    input: Record<string, unknown>,
    systemActorId: string,
    systemRestoreGeneration: number,
  ): Pick<PreparedTokenAction, "actorId" | "actorKind" | "restoreGeneration"> {
    if (!hasOwn(input, "actorId")) {
      const restoreGeneration = hasOwn(input, "restoreGeneration")
        ? parseGeneration(requiredInput(input, "restoreGeneration"))
        : systemRestoreGeneration;
      return {
        actorId: systemActorId,
        actorKind: "SYSTEM",
        restoreGeneration,
      };
    }

    const actorId = parseIdentifier(requiredInput(input, "actorId"), "actorId");
    const restoreGeneration = hasOwn(input, "restoreGeneration")
      ? parseGeneration(requiredInput(input, "restoreGeneration"))
      : systemRestoreGeneration;
    return { actorId, actorKind: "USER", restoreGeneration };
  }

  function parseTokenMaterial(value: unknown): PreparedTokenMaterial {
    const input = readInput(value, ["token", "tokenHash"], ["token", "tokenHash"]);
    const token = input.token;
    if (
      typeof token !== "string" ||
      token.length === 0 ||
      token.length > 2048 ||
      token !== token.trim() ||
      /\s/u.test(token) ||
      /[\u0000-\u001f\u007f]/u.test(token)
    ) {
      return failures.tokenIssuance();
    }

    let tokenHash: string;
    try {
      tokenHash = parseInviteTokenHash(input.tokenHash);
    } catch {
      return failures.tokenIssuance();
    }

    return Object.freeze({ token, tokenHash });
  }

  function prepareAdminIssue(input: unknown): PreparedAdminIssue {
    const value = readInput(input, ADMIN_ISSUE_FIELDS, ADMIN_ISSUE_FIELDS);
    const session = parseSession(requiredInput(value, "session"));
    const projectId = parseProject(requiredInput(value, "projectId"));
    let recipientEmail: string;
    try {
      recipientEmail = normalizeInviteRecipientEmail(
        requiredInput(value, "recipientEmail"),
      );
    } catch {
      return failures.input("recipientEmail");
    }
    const roleKey = parseRole(requiredInput(value, "roleKey"));
    return Object.freeze({ session, projectId, recipientEmail, roleKey });
  }

  function prepareAdminRevoke(input: unknown): PreparedAdminRevoke {
    const value = readInput(input, ADMIN_REVOKE_FIELDS, ADMIN_REVOKE_FIELDS);
    return Object.freeze({
      session: parseSession(requiredInput(value, "session")),
      projectId: parseProject(requiredInput(value, "projectId")),
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      expectedVersion: parseVersion(requiredInput(value, "expectedVersion")),
    });
  }

  function prepareConfirmationCodeMail(
    input: unknown,
  ): PreparedConfirmationCodeMail {
    const value = readInput(
      input,
      CONFIRMATION_CODE_MAIL_FIELDS,
      ["projectContext", "inviteId", "confirmationCode"],
    );
    let recipientEmail: string | undefined;
    if (hasOwn(value, "recipientEmail")) {
      try {
        recipientEmail = normalizeInviteRecipientEmail(
          requiredInput(value, "recipientEmail"),
        );
      } catch {
        return failures.input("recipientEmail");
      }
    }

    let projectContext: ProjectContext;
    try {
      projectContext = requireProjectContext(
        requiredInput(value, "projectContext"),
      );
    } catch {
      return failures.input("projectContext");
    }

    return Object.freeze({
      projectContext,
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      recipientEmail,
      confirmationCode: normalizeConfirmationCodeForMail(
        requiredInput(value, "confirmationCode"),
      ),
    });
  }

  function prepareTokenAction(
    input: unknown,
    systemActorId: string,
    systemRestoreGeneration: number,
  ): PreparedTokenAction {
    const value = readInput(input, TOKEN_ACTION_FIELDS, [
      "inviteId",
      "tokenHash",
      "expectedVersion",
    ]);
    const actor = parseOptionalActor(
      value,
      systemActorId,
      systemRestoreGeneration,
    );
    return Object.freeze({
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      tokenHash: parseHash(requiredInput(value, "tokenHash")),
      expectedVersion: parseVersion(requiredInput(value, "expectedVersion")),
      ...actor,
    });
  }

  function prepareExpire(
    input: unknown,
    systemRestoreGeneration: number,
  ): PreparedExpire {
    const value = readInput(input, EXPIRE_FIELDS, [
      "projectContext",
      "inviteId",
      "expectedVersion",
    ]);
    let projectContext: ProjectContext;
    try {
      projectContext = requireProjectContext(
        requiredInput(value, "projectContext"),
      );
    } catch {
      return failures.input("projectContext");
    }
    return Object.freeze({
      projectContext,
      inviteId: parseInviteIdentifier(requiredInput(value, "inviteId")),
      expectedVersion: parseVersion(requiredInput(value, "expectedVersion")),
      restoreGeneration: hasOwn(value, "restoreGeneration")
        ? parseGeneration(requiredInput(value, "restoreGeneration"))
        : systemRestoreGeneration,
    });
  }

  function prepareTokenRead(input: unknown): string {
    const value = readInput(input, TOKEN_READ_FIELDS, TOKEN_READ_FIELDS);
    return parseHash(requiredInput(value, "tokenHash"));
  }

  return Object.freeze({
    prepareAdminIssue,
    prepareAdminRevoke,
    prepareConfirmationCodeMail,
    prepareTokenAction,
    prepareExpire,
    prepareTokenRead,
    parseTokenMaterial,
    parseTimestamp,
  });
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

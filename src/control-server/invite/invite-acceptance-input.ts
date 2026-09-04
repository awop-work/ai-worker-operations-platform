import {
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeUserId,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  parseInviteId,
  parseInviteTokenHash,
} from "@/src/control-server/invite/invite-contract.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type {
  InviteAcceptanceField,
  InviteAcceptanceSession,
} from "./invite-acceptance.js";

export type PreparedInput = Readonly<{
  projectContext: ProjectContext;
  inviteId: string;
  tokenHash: string;
  session: InviteAcceptanceSession;
  code: unknown;
}>;

export type InviteAcceptanceInputFailures = Readonly<{
  input: (field?: InviteAcceptanceField) => never;
  invariant: () => never;
}>;

export type InviteAcceptanceInputParser = Readonly<{
  prepareInput(value: unknown): PreparedInput;
  readNow(now: () => Date): Date;
}>;

const REQUEST_FIELDS = [
  "projectContext",
  "inviteId",
  "tokenHash",
  "session",
  "code",
] as const;

const SESSION_FIELDS = [
  "applicationSessionId",
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;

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

export function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

export function createInviteAcceptanceInputParser(
  failures: InviteAcceptanceInputFailures,
): InviteAcceptanceInputParser {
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

  function readFixedInput(value: unknown): Record<string, unknown> {
    if (!isPlainRecord(value)) return failures.input();

    let ownKeys: readonly PropertyKey[];
    try {
      ownKeys = Reflect.ownKeys(value);
    } catch {
      return failures.input();
    }

    if (
      ownKeys.length !== REQUEST_FIELDS.length ||
      ownKeys.some(
        (key) =>
          typeof key !== "string" ||
          !REQUEST_FIELDS.some((field) => field === key),
      )
    ) {
      return failures.input();
    }

    for (const field of REQUEST_FIELDS) {
      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failures.input(field);
      }
      if (
        descriptor === undefined ||
        !("value" in descriptor) ||
        descriptor.value === undefined
      ) {
        return failures.input(field);
      }
    }

    return value;
  }

  function readTimestamp(value: unknown): Date | null {
    if (!(value instanceof Date)) return null;
    try {
      const timestamp = Date.prototype.getTime.call(value);
      return Number.isFinite(timestamp) ? new Date(timestamp) : null;
    } catch {
      return null;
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

  function readSession(value: unknown): InviteAcceptanceSession {
    if (!isPlainRecord(value)) return failures.input("session");

    let ownKeys: readonly PropertyKey[];
    try {
      ownKeys = Reflect.ownKeys(value);
    } catch {
      return failures.input("session");
    }

    if (
      ownKeys.length !== SESSION_FIELDS.length ||
      ownKeys.some(
        (key) =>
          typeof key !== "string" ||
          !SESSION_FIELDS.some((field) => field === key),
      )
    ) {
      return failures.input("session");
    }

    for (const field of SESSION_FIELDS) {
      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failures.input("session");
      }
      if (
        descriptor === undefined ||
        !("value" in descriptor) ||
        descriptor.value === undefined
      ) {
        return failures.input("session");
      }
    }

    const userIdValue = readDataProperty(value, "userId");
    const restoreGenerationValue = readDataProperty(
      value,
      "restoreGeneration",
    );
    const idleExpiresAt = readTimestamp(
      readDataProperty(value, "idleExpiresAt"),
    );
    const absoluteExpiresAt = readTimestamp(
      readDataProperty(value, "absoluteExpiresAt"),
    );

    try {
      const userId = parseConfirmationCodeUserId(userIdValue);
      const restoreGeneration = parseConfirmationCodeRestoreGeneration(
        restoreGenerationValue,
      );
      if (
        idleExpiresAt === null ||
        absoluteExpiresAt === null ||
        idleExpiresAt.getTime() > absoluteExpiresAt.getTime()
      ) {
        return failures.input("session");
      }

      const applicationSessionId = readDataProperty(
        value,
        "applicationSessionId",
      );
      if (!isSafeOpaqueIdentifier(applicationSessionId)) {
        return failures.input("session");
      }

      return Object.freeze({
        userId,
        restoreGeneration,
        idleExpiresAt,
        absoluteExpiresAt,
      });
    } catch {
      return failures.input("session");
    }
  }

  function readNow(now: () => Date): Date {
    try {
      const value = now();
      const timestamp =
        value instanceof Date ? Date.prototype.getTime.call(value) : NaN;
      if (!Number.isFinite(timestamp)) throw new Error();
      return new Date(timestamp);
    } catch {
      return failures.invariant();
    }
  }

  function prepareInput(value: unknown): PreparedInput {
    const input = readFixedInput(value);
    let projectContext: ProjectContext;
    try {
      projectContext = requireProjectContext(
        readDataProperty(input, "projectContext"),
      );
    } catch {
      return failures.input("projectContext");
    }

    let inviteId: string;
    try {
      inviteId = parseInviteId(readDataProperty(input, "inviteId"));
    } catch {
      return failures.input("inviteId");
    }

    let tokenHash: string;
    try {
      tokenHash = parseInviteTokenHash(readDataProperty(input, "tokenHash"));
    } catch {
      return failures.input("tokenHash");
    }

    return Object.freeze({
      projectContext,
      inviteId,
      tokenHash,
      session: readSession(readDataProperty(input, "session")),
      code: readDataProperty(input, "code"),
    });
  }

  return Object.freeze({ prepareInput, readNow });
}

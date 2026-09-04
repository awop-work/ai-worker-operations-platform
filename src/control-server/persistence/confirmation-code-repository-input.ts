import {
  parseConfirmationCodeDigest,
  parseConfirmationCodeEmail,
  parseConfirmationCodeExpectedVersion,
  parseConfirmationCodeGeneration,
  parseConfirmationCodeHmacEnvironment,
  parseConfirmationCodeId,
  parseConfirmationCodeInviteId,
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeUserId,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";
import type {
  ConfirmationCodeRepositoryError,
  ConfirmationCodeRepositoryField,
} from "./confirmation-code-repository.js";

export type PreparedIssue = Readonly<{
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
  restoreGeneration: bigint;
}>;

export type PreparedRead = Readonly<{
  projectId: string;
  confirmationCodeId: string;
}>;

export type PreparedGenerationRead = Readonly<{
  projectId: string;
  inviteId: string;
  generation: number;
}>;

export type PreparedLatestRead = Readonly<{
  projectId: string;
  inviteId: string;
}>;

export type PreparedDigestLookup = Readonly<{
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
}>;

export type PreparedScopedTransition = Readonly<{
  projectId: string;
  confirmationCodeId: string;
  expectedVersion: number;
}>;

export type PreparedVerification = PreparedScopedTransition &
  Readonly<{
    canonicalEmail: string;
    userId: string;
    generation: number;
    materialDigest: string;
    hmacEnvironment: string;
  }>;

export type ConfirmationCodeRepositoryInputFailures = Readonly<{
  input: (field?: ConfirmationCodeRepositoryField) => never;
  scope: () => never;
  isRepositoryError: (error: unknown) => error is ConfirmationCodeRepositoryError;
}>;

export type ConfirmationCodeRepositoryInputParser = Readonly<{
  parseEnvironment(value: unknown): string;
  prepareIssueInput(value: unknown): PreparedIssue;
  prepareReadInput(value: unknown): PreparedRead;
  prepareGenerationReadInput(value: unknown): PreparedGenerationRead;
  prepareLatestReadInput(value: unknown): PreparedLatestRead;
  prepareDigestLookupInput(value: unknown): PreparedDigestLookup;
  prepareScopedTransitionInput(value: unknown): PreparedScopedTransition;
  prepareVerificationInput(value: unknown): PreparedVerification;
}>;

const ISSUE_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
  "restoreGeneration",
] as const;

const READ_INPUT_FIELDS = ["projectContext", "confirmationCodeId"] as const;
const GENERATION_READ_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "generation",
] as const;
const LATEST_READ_INPUT_FIELDS = ["projectContext", "inviteId"] as const;
const DIGEST_LOOKUP_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
] as const;
const SCOPED_TRANSITION_INPUT_FIELDS = [
  "projectContext",
  "confirmationCodeId",
  "expectedVersion",
] as const;
const VERIFICATION_INPUT_FIELDS = [
  "projectContext",
  "confirmationCodeId",
  "expectedVersion",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
] as const;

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

export function createConfirmationCodeRepositoryInputParser(
  failures: ConfirmationCodeRepositoryInputFailures,
): ConfirmationCodeRepositoryInputParser {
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

  function readInput(
    value: unknown,
    fields: readonly string[],
  ): Record<string, unknown> {
    if (!isPlainRecord(value)) {
      return failures.input();
    }

    let ownKeys: readonly PropertyKey[];
    try {
      ownKeys = Reflect.ownKeys(value);
    } catch {
      return failures.input();
    }

    if (
      ownKeys.length !== fields.length ||
      ownKeys.some(
        (key) => typeof key !== "string" || !fields.includes(key),
      )
    ) {
      return failures.input();
    }

    for (const field of fields) {
      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failures.input();
      }
      if (descriptor === undefined || !("value" in descriptor)) {
        return failures.input(field as ConfirmationCodeRepositoryField);
      }
    }

    return value;
  }

  function requireInputField(
    input: Record<string, unknown>,
    field: ConfirmationCodeRepositoryField,
  ): unknown {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(input, field);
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
    return descriptor.value;
  }

  function parseContract<T>(operation: () => T): T {
    try {
      return operation();
    } catch (error: unknown) {
      if (failures.isRepositoryError(error)) {
        throw error;
      }
      const field =
        typeof error === "object" &&
        error !== null &&
        "field" in error &&
        typeof error.field === "string"
          ? error.field
          : undefined;
      return failures.input(
        field === undefined
          ? undefined
          : (field as ConfirmationCodeRepositoryField),
      );
    }
  }

  function projectIdFromContext(value: unknown): string {
    try {
      return projectScopeWhere(value).projectId;
    } catch {
      return failures.scope();
    }
  }

  function prepareIssueInput(value: unknown): PreparedIssue {
    const input = readInput(value, ISSUE_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      inviteId: parseContract(() =>
        parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
      ),
      canonicalEmail: parseContract(() =>
        parseConfirmationCodeEmail(
          requireInputField(input, "canonicalEmail"),
        ),
      ),
      userId: parseContract(() =>
        parseConfirmationCodeUserId(requireInputField(input, "userId")),
      ),
      generation: parseContract(() =>
        parseConfirmationCodeGeneration(requireInputField(input, "generation")),
      ),
      materialDigest: parseContract(() =>
        parseConfirmationCodeDigest(
          requireInputField(input, "materialDigest"),
        ),
      ),
      hmacEnvironment: parseContract(() =>
        parseConfirmationCodeHmacEnvironment(
          requireInputField(input, "hmacEnvironment"),
        ),
      ),
      restoreGeneration: parseContract(() =>
        parseConfirmationCodeRestoreGeneration(
          requireInputField(input, "restoreGeneration"),
        ),
      ),
    });
  }

  function prepareReadInput(value: unknown): PreparedRead {
    const input = readInput(value, READ_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      confirmationCodeId: parseContract(() =>
        parseConfirmationCodeId(
          requireInputField(input, "confirmationCodeId"),
        ),
      ),
    });
  }

  function prepareGenerationReadInput(
    value: unknown,
  ): PreparedGenerationRead {
    const input = readInput(value, GENERATION_READ_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      inviteId: parseContract(() =>
        parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
      ),
      generation: parseContract(() =>
        parseConfirmationCodeGeneration(requireInputField(input, "generation")),
      ),
    });
  }

  function prepareLatestReadInput(value: unknown): PreparedLatestRead {
    const input = readInput(value, LATEST_READ_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      inviteId: parseContract(() =>
        parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
      ),
    });
  }

  function prepareDigestLookupInput(
    value: unknown,
  ): PreparedDigestLookup {
    const input = readInput(value, DIGEST_LOOKUP_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      inviteId: parseContract(() =>
        parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
      ),
      canonicalEmail: parseContract(() =>
        parseConfirmationCodeEmail(
          requireInputField(input, "canonicalEmail"),
        ),
      ),
      userId: parseContract(() =>
        parseConfirmationCodeUserId(requireInputField(input, "userId")),
      ),
      generation: parseContract(() =>
        parseConfirmationCodeGeneration(requireInputField(input, "generation")),
      ),
      materialDigest: parseContract(() =>
        parseConfirmationCodeDigest(
          requireInputField(input, "materialDigest"),
        ),
      ),
      hmacEnvironment: parseContract(() =>
        parseConfirmationCodeHmacEnvironment(
          requireInputField(input, "hmacEnvironment"),
        ),
      ),
    });
  }

  function prepareScopedTransitionInput(
    value: unknown,
  ): PreparedScopedTransition {
    const input = readInput(value, SCOPED_TRANSITION_INPUT_FIELDS);
    return Object.freeze({
      projectId: projectIdFromContext(
        requireInputField(input, "projectContext"),
      ),
      confirmationCodeId: parseContract(() =>
        parseConfirmationCodeId(
          requireInputField(input, "confirmationCodeId"),
        ),
      ),
      expectedVersion: parseContract(() =>
        parseConfirmationCodeExpectedVersion(
          requireInputField(input, "expectedVersion"),
        ),
      ),
    });
  }

  function prepareVerificationInput(value: unknown): PreparedVerification {
    const input = readInput(value, VERIFICATION_INPUT_FIELDS);
    return Object.freeze({
      ...prepareScopedTransitionInput({
        projectContext: requireInputField(input, "projectContext"),
        confirmationCodeId: requireInputField(input, "confirmationCodeId"),
        expectedVersion: requireInputField(input, "expectedVersion"),
      }),
      canonicalEmail: parseContract(() =>
        parseConfirmationCodeEmail(
          requireInputField(input, "canonicalEmail"),
        ),
      ),
      userId: parseContract(() =>
        parseConfirmationCodeUserId(requireInputField(input, "userId")),
      ),
      generation: parseContract(() =>
        parseConfirmationCodeGeneration(requireInputField(input, "generation")),
      ),
      materialDigest: parseContract(() =>
        parseConfirmationCodeDigest(
          requireInputField(input, "materialDigest"),
        ),
      ),
      hmacEnvironment: parseContract(() =>
        parseConfirmationCodeHmacEnvironment(
          requireInputField(input, "hmacEnvironment"),
        ),
      ),
    });
  }

  function parseEnvironment(value: unknown): string {
    return parseContract(() => parseConfirmationCodeHmacEnvironment(value));
  }

  return Object.freeze({
    parseEnvironment,
    prepareIssueInput,
    prepareReadInput,
    prepareGenerationReadInput,
    prepareLatestReadInput,
    prepareDigestLookupInput,
    prepareScopedTransitionInput,
    prepareVerificationInput,
  });
}

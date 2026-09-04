import {
  REQUEST_STATE_INPUT_INVALID_CODE,
  parseRequestActor,
  parseRequestStatus,
  type RequestActor,
  type RequestStatus,
} from "@/src/control-server/request/request-state.js";
import { projectScopeWhere } from "./project-context.js";
import type {
  ConversationMessageCreateInput,
  RequestCreateInput,
  RequestReadInput,
  RequestTransitionInput,
  RequestWithdrawInput,
} from "./request-repository.js";

export const MAX_DATABASE_INT = 2_147_483_647;
export const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;

export type PreparedScope = Readonly<{
  projectId: string;
}>;

export type PreparedCreate = PreparedScope &
  Readonly<{
    requestId: string;
    requesterUserId: string;
    createdAt: Date;
  }>;

export type PreparedRead = PreparedScope &
  Readonly<{
    requestId: string;
  }>;

export type PreparedTransition = PreparedRead &
  Readonly<{
    expectedVersion: number;
    actor: RequestActor;
    toStatus: RequestStatus;
    updatedAt: Date;
  }>;

export type PreparedConversationCreate = PreparedRead &
  Readonly<{
    conversationMessageId: string;
    authorUserId: string;
    sequence: bigint;
    messageKind: "QUESTION" | "ANSWER";
    body: string;
    createdAt: Date;
  }>;

export type RequestRepositoryInputFailures = Readonly<{
  input(field?: string): never;
  scope(): never;
}>;

export type RequestRepositoryInputParser = Readonly<{
  prepareCreateInput(input: RequestCreateInput, now: () => Date): PreparedCreate;
  prepareReadInput(input: RequestReadInput): PreparedRead;
  prepareTransitionInput(
    input: RequestTransitionInput,
    now: () => Date,
  ): PreparedTransition;
  prepareWithdrawInput(
    input: RequestWithdrawInput,
    now: () => Date,
  ): PreparedTransition;
  prepareConversationCreateInput(
    input: ConversationMessageCreateInput,
    now: () => Date,
  ): PreparedConversationCreate;
}>;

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

export function createRequestRepositoryInputParser(
  failures: RequestRepositoryInputFailures,
): RequestRepositoryInputParser {
  const CREATE_INPUT_FIELDS = new Set([
    "projectContext",
    "requestId",
    "requesterUserId",
    "createdAt",
  ]);
  const READ_INPUT_FIELDS = new Set(["projectContext", "requestId"]);
  const TRANSITION_INPUT_FIELDS = new Set([
    "projectContext",
    "requestId",
    "expectedVersion",
    "actor",
    "toStatus",
  ]);
  const WITHDRAW_INPUT_FIELDS = new Set([
    "projectContext",
    "requestId",
    "expectedVersion",
    "actor",
  ]);
  const CONVERSATION_CREATE_INPUT_FIELDS = new Set([
    "projectContext",
    "requestId",
    "conversationMessageId",
    "authorUserId",
    "sequence",
    "messageKind",
    "body",
    "createdAt",
  ]);

  function failInput(field?: string): never {
    return failures.input(field);
  }

  function readInput(
    value: unknown,
    allowedFields: ReadonlySet<string>,
  ): Record<string, unknown> {
    if (!isPlainRecord(value)) return failInput();

    let fields: readonly PropertyKey[];
    try {
      fields = Reflect.ownKeys(value);
    } catch {
      return failInput();
    }

    for (const field of fields) {
      if (typeof field !== "string" || !allowedFields.has(field)) {
        return failInput();
      }

      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return failInput();
      }
      if (descriptor === undefined || !("value" in descriptor)) {
        return failInput();
      }
    }

    return value;
  }

  function requireInputField(
    input: Record<string, unknown>,
    field: string,
  ): unknown {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(input, field);
    } catch {
      return failInput(field);
    }
    if (
      descriptor === undefined ||
      !("value" in descriptor) ||
      descriptor.value === undefined
    ) {
      return failInput(field);
    }
    return descriptor.value;
  }

  function readOptionalInputField(
    input: Record<string, unknown>,
    field: string,
  ): Readonly<{ present: boolean; value?: unknown }> {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(input, field);
    } catch {
      return failInput(field);
    }
    if (descriptor === undefined) return { present: false };
    if (!("value" in descriptor)) return failInput(field);
    return { present: true, value: descriptor.value };
  }

  function parseIdentifier(value: unknown, field: string): string {
    if (
      typeof value !== "string" ||
      value.length === 0 ||
      value.length > 512 ||
      value !== value.trim() ||
      /\s/u.test(value) ||
      /[\u0000-\u001f\u007f]/u.test(value) ||
      /[\\/]/u.test(value)
    ) {
      return failInput(field);
    }

    return value;
  }

  function parseTimestamp(value: unknown, field: string): Date {
    if (!(value instanceof Date)) return failInput(field);

    let timestamp: number;
    try {
      timestamp = Date.prototype.getTime.call(value);
    } catch {
      return failInput(field);
    }
    if (!Number.isFinite(timestamp)) return failInput(field);
    return new Date(timestamp);
  }

  function resolveTimestamp(
    input: Record<string, unknown>,
    field: "createdAt",
    now: () => Date,
  ): Date {
    const provided = readOptionalInputField(input, field);
    if (provided.present) {
      return parseTimestamp(provided.value, field);
    }
    return parseTimestamp(now(), field);
  }

  function parseExpectedVersion(value: unknown): number {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 0 ||
      value > MAX_DATABASE_INT
    ) {
      return failInput("expectedVersion");
    }
    return value;
  }

  function parseSequence(value: unknown): bigint {
    if (typeof value === "bigint") {
      if (value < 0n || value > MAX_POSTGRES_BIGINT) {
        return failInput("sequence");
      }
      return value;
    }
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return failInput("sequence");
    }
    return BigInt(value);
  }

  function parseMessageKind(value: unknown): "QUESTION" | "ANSWER" {
    if (value === "QUESTION" || value === "ANSWER") return value;
    return failInput("messageKind");
  }

  function parseBody(value: unknown): string {
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.includes("\u0000")
    ) {
      return failInput("body");
    }
    return value;
  }

  function parseActor(value: unknown): RequestActor {
    try {
      return parseRequestActor(value);
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === REQUEST_STATE_INPUT_INVALID_CODE
      ) {
        return failInput("actor");
      }
      throw error;
    }
  }

  function parseStatus(value: unknown): RequestStatus {
    try {
      return parseRequestStatus(value);
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === REQUEST_STATE_INPUT_INVALID_CODE
      ) {
        return failInput("toStatus");
      }
      throw error;
    }
  }

  function parseScope(input: Record<string, unknown>): PreparedScope {
    const projectContext = requireInputField(input, "projectContext");
    try {
      const scope = projectScopeWhere(projectContext);
      return Object.freeze({ projectId: scope.projectId });
    } catch {
      return failures.scope();
    }
  }

  function prepareCreateInput(
    input: RequestCreateInput,
    now: () => Date,
  ): PreparedCreate {
    const value = readInput(input, CREATE_INPUT_FIELDS);
    const scope = parseScope(value);
    return Object.freeze({
      ...scope,
      requestId: parseIdentifier(
        requireInputField(value, "requestId"),
        "requestId",
      ),
      requesterUserId: parseIdentifier(
        requireInputField(value, "requesterUserId"),
        "requesterUserId",
      ),
      createdAt: resolveTimestamp(value, "createdAt", now),
    });
  }

  function prepareReadInput(input: RequestReadInput): PreparedRead {
    const value = readInput(input, READ_INPUT_FIELDS);
    const scope = parseScope(value);
    return Object.freeze({
      ...scope,
      requestId: parseIdentifier(
        requireInputField(value, "requestId"),
        "requestId",
      ),
    });
  }

  function prepareTransitionInput(
    input: RequestTransitionInput,
    now: () => Date,
  ): PreparedTransition {
    const value = readInput(input, TRANSITION_INPUT_FIELDS);
    const scope = parseScope(value);
    return Object.freeze({
      ...scope,
      requestId: parseIdentifier(
        requireInputField(value, "requestId"),
        "requestId",
      ),
      expectedVersion: parseExpectedVersion(
        requireInputField(value, "expectedVersion"),
      ),
      actor: parseActor(requireInputField(value, "actor")),
      toStatus: parseStatus(requireInputField(value, "toStatus")),
      updatedAt: parseTimestamp(now(), "updatedAt"),
    });
  }

  function prepareWithdrawInput(
    input: RequestWithdrawInput,
    now: () => Date,
  ): PreparedTransition {
    const value = readInput(input, WITHDRAW_INPUT_FIELDS);
    const scope = parseScope(value);
    return Object.freeze({
      ...scope,
      requestId: parseIdentifier(
        requireInputField(value, "requestId"),
        "requestId",
      ),
      expectedVersion: parseExpectedVersion(
        requireInputField(value, "expectedVersion"),
      ),
      actor: parseActor(requireInputField(value, "actor")),
      toStatus: "WITHDRAWN",
      updatedAt: parseTimestamp(now(), "updatedAt"),
    });
  }

  function prepareConversationCreateInput(
    input: ConversationMessageCreateInput,
    now: () => Date,
  ): PreparedConversationCreate {
    const value = readInput(input, CONVERSATION_CREATE_INPUT_FIELDS);
    const scope = parseScope(value);
    return Object.freeze({
      ...scope,
      requestId: parseIdentifier(
        requireInputField(value, "requestId"),
        "requestId",
      ),
      conversationMessageId: parseIdentifier(
        requireInputField(value, "conversationMessageId"),
        "conversationMessageId",
      ),
      authorUserId: parseIdentifier(
        requireInputField(value, "authorUserId"),
        "authorUserId",
      ),
      sequence: parseSequence(requireInputField(value, "sequence")),
      messageKind: parseMessageKind(
        requireInputField(value, "messageKind"),
      ),
      body: parseBody(requireInputField(value, "body")),
      createdAt: resolveTimestamp(value, "createdAt", now),
    });
  }

  return Object.freeze({
    prepareCreateInput,
    prepareReadInput,
    prepareTransitionInput,
    prepareWithdrawInput,
    prepareConversationCreateInput,
  });
}

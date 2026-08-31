import { createHash, randomBytes } from "node:crypto";

import {
  deriveHmacDigest,
  type HmacKeyResolver,
} from "@/src/auth/application-session-store.js";
import { normalizeInviteRecipientEmail } from "@/src/control-server/invite/invite-contract.js";

export const CONFIRMATION_CODE_HMAC_PURPOSE = "confirmation-code" as const;
export const CONFIRMATION_CODE_DIGEST_VERSION = 1 as const;
export const CONFIRMATION_CODE_TTL_MS = 10 * 60 * 1000;
export const CONFIRMATION_CODE_LENGTH = 12;
export const CONFIRMATION_CODE_DISPLAY_GROUP_SIZE = 4;
export const CONFIRMATION_CODE_MAX_ATTEMPTS = 5;
export const CONFIRMATION_CODE_MAX_GENERATIONS = 4;

/** Crockford Base32 without characters that are easy to confuse or omit. */
export const CROCKFORD_BASE32_ALPHABET =
  "0123456789ABCDEFGHJKMNPQRSTVWXYZ" as const;

export const CONFIRMATION_CODE_STATUSES = [
  "PENDING",
  "CONSUMED",
  "EXHAUSTED",
  "REVOKED",
  "EXPIRED",
] as const;

export type ConfirmationCodeStatus =
  (typeof CONFIRMATION_CODE_STATUSES)[number];

export type ConfirmationCodeContractField =
  | "projectContext"
  | "projectId"
  | "confirmationCodeId"
  | "inviteId"
  | "canonicalEmail"
  | "userId"
  | "generation"
  | "materialDigest"
  | "hmacEnvironment"
  | "hmacPurpose"
  | "digestVersion"
  | "restoreGeneration"
  | "status"
  | "attemptCount"
  | "issuedAt"
  | "expiresAt"
  | "consumedAt"
  | "version"
  | "expectedVersion"
  | "code"
  | "context";

export const CONFIRMATION_CODE_CONTRACT_INPUT_INVALID_CODE =
  "CONFIRMATION_CODE_CONTRACT_INPUT_INVALID" as const;

export class ConfirmationCodeContractError extends Error {
  constructor(
    readonly code: typeof CONFIRMATION_CODE_CONTRACT_INPUT_INVALID_CODE =
      CONFIRMATION_CODE_CONTRACT_INPUT_INVALID_CODE,
    readonly field?: ConfirmationCodeContractField,
  ) {
    const message =
      field === undefined
        ? "Invalid Confirmation Code contract input."
        : `Invalid Confirmation Code contract input field: ${field}`;
    super(message);
    this.name = "ConfirmationCodeContractError";
  }
}

export type ConfirmationCodeRecord = Readonly<{
  confirmationCodeId: string;
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  /** HMAC digest only; the displayed code is never part of this record. */
  materialDigest: string;
  hmacEnvironment: string;
  hmacPurpose: typeof CONFIRMATION_CODE_HMAC_PURPOSE;
  digestVersion: typeof CONFIRMATION_CODE_DIGEST_VERSION;
  restoreGeneration: bigint;
  status: ConfirmationCodeStatus;
  attemptCount: number;
  issuedAt: Date;
  expiresAt: Date;
  consumedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

/** All fields needed to create a record after the transient code is digested. */
export type ConfirmationCodeIssueInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  canonicalEmail: unknown;
  userId: unknown;
  generation: unknown;
  materialDigest: unknown;
  hmacEnvironment: unknown;
  restoreGeneration: unknown;
}>;

export type ConfirmationCodeReadInput = Readonly<{
  projectContext: unknown;
  confirmationCodeId: unknown;
}>;

export type ConfirmationCodeGenerationReadInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  generation: unknown;
}>;

export type ConfirmationCodeDigestLookupInput = Readonly<{
  projectContext: unknown;
  inviteId: unknown;
  canonicalEmail: unknown;
  userId: unknown;
  generation: unknown;
  materialDigest: unknown;
  hmacEnvironment: unknown;
}>;

export type ConfirmationCodeScopedTransitionInput = Readonly<{
  projectContext: unknown;
  confirmationCodeId: unknown;
  expectedVersion: unknown;
}>;

/** A comparison result binds every trusted context value before mutation. */
export type ConfirmationCodeVerificationInput =
  ConfirmationCodeScopedTransitionInput &
    Readonly<{
      canonicalEmail: unknown;
      userId: unknown;
      generation: unknown;
      materialDigest: unknown;
      hmacEnvironment: unknown;
    }>;

export type ConfirmationCodeDigestContext = Readonly<{
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
}>;

export type ConfirmationCodeDigestInput = Readonly<{
  code: unknown;
  context: Readonly<{
    projectId: unknown;
    inviteId: unknown;
    canonicalEmail: unknown;
    userId: unknown;
    generation: unknown;
  }>;
  environment: unknown;
  keyResolver: HmacKeyResolver;
}>;

const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;
const MAX_POSTGRES_INT = 2_147_483_647;

function fail(field?: ConfirmationCodeContractField): never {
  throw new ConfirmationCodeContractError(
    CONFIRMATION_CODE_CONTRACT_INPUT_INVALID_CODE,
    field,
  );
}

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

function readFixedInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return fail();
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return fail();
  }

  if (
    ownKeys.length !== fields.length ||
    ownKeys.some(
      (key) => typeof key !== "string" || !fields.includes(key),
    )
  ) {
    return fail();
  }

  for (const field of fields) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail();
    }
  }

  return value;
}

function readRequired(
  input: Record<string, unknown>,
  field: ConfirmationCodeContractField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return fail(field);
  }
  if (
    descriptor === undefined ||
    !("value" in descriptor) ||
    descriptor.value === undefined
  ) {
    return fail(field);
  }
  return descriptor.value;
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

function parseOpaqueIdentifier(
  value: unknown,
  field: "projectId" | "confirmationCodeId" | "inviteId" | "userId",
): string {
  return isSafeOpaqueIdentifier(value) ? value : fail(field);
}

export function isConfirmationCodeStatus(
  value: unknown,
): value is ConfirmationCodeStatus {
  return (
    typeof value === "string" &&
    CONFIRMATION_CODE_STATUSES.some((status) => status === value)
  );
}

export function parseConfirmationCodeStatus(
  value: unknown,
): ConfirmationCodeStatus {
  return isConfirmationCodeStatus(value) ? value : fail("status");
}

export function parseConfirmationCodeId(value: unknown): string {
  return parseOpaqueIdentifier(value, "confirmationCodeId");
}

export function parseConfirmationCodeInviteId(value: unknown): string {
  return parseOpaqueIdentifier(value, "inviteId");
}

export function parseConfirmationCodeUserId(value: unknown): string {
  return parseOpaqueIdentifier(value, "userId");
}

export function parseConfirmationCodeEmail(value: unknown): string {
  try {
    return normalizeInviteRecipientEmail(value);
  } catch {
    return fail("canonicalEmail");
  }
}

export function parseConfirmationCodeGeneration(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > CONFIRMATION_CODE_MAX_GENERATIONS
  ) {
    return fail("generation");
  }
  return value;
}

export function parseConfirmationCodeAttemptCount(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > CONFIRMATION_CODE_MAX_ATTEMPTS
  ) {
    return fail("attemptCount");
  }
  return value;
}

export function parseConfirmationCodeVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > MAX_POSTGRES_INT
  ) {
    return fail("version");
  }
  return value;
}

export function parseConfirmationCodeExpectedVersion(value: unknown): number {
  return parseConfirmationCodeVersion(value);
}

export function parseConfirmationCodeRestoreGeneration(value: unknown): bigint {
  if (
    typeof value !== "bigint" ||
    value < 0n ||
    value > MAX_POSTGRES_BIGINT
  ) {
    return fail("restoreGeneration");
  }
  return value;
}

export function parseConfirmationCodeTimestamp(
  value: unknown,
  field: "issuedAt" | "expiresAt" | "consumedAt",
): Date {
  if (!(value instanceof Date)) {
    return fail(field);
  }

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return fail(field);
  }
  if (!Number.isFinite(timestamp)) {
    return fail(field);
  }
  return new Date(timestamp);
}

export function parseConfirmationCodeHmacEnvironment(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value) || /\s/u.test(value)) {
    return fail("hmacEnvironment");
  }
  return value;
}

export function isConfirmationCodeDigest(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
}

export function parseConfirmationCodeDigest(value: unknown): string {
  return isConfirmationCodeDigest(value) ? value : fail("materialDigest");
}

export function parseConfirmationCodeHmacPurpose(
  value: unknown,
): typeof CONFIRMATION_CODE_HMAC_PURPOSE {
  return value === CONFIRMATION_CODE_HMAC_PURPOSE
    ? CONFIRMATION_CODE_HMAC_PURPOSE
    : fail("hmacPurpose");
}

export function parseConfirmationCodeDigestVersion(
  value: unknown,
): typeof CONFIRMATION_CODE_DIGEST_VERSION {
  return value === CONFIRMATION_CODE_DIGEST_VERSION
    ? CONFIRMATION_CODE_DIGEST_VERSION
    : fail("digestVersion");
}

export function isConfirmationCodeLifetimeValid(
  issuedAt: Date,
  expiresAt: Date,
): boolean {
  return expiresAt.getTime() - issuedAt.getTime() === CONFIRMATION_CODE_TTL_MS;
}

export function isConfirmationCodeUsableAt(
  record: Pick<ConfirmationCodeRecord, "status" | "attemptCount" | "expiresAt">,
  now: Date,
): boolean {
  return (
    record.status === "PENDING" &&
    record.attemptCount < CONFIRMATION_CODE_MAX_ATTEMPTS &&
    Number.isFinite(now.getTime()) &&
    now.getTime() < record.expiresAt.getTime()
  );
}

export function canTransitionConfirmationCodeStatus(
  from: ConfirmationCodeStatus,
  to: ConfirmationCodeStatus,
): boolean {
  return (
    isConfirmationCodeStatus(from) &&
    isConfirmationCodeStatus(to) &&
    from === "PENDING" &&
    to !== "PENDING"
  );
}

export function normalizeConfirmationCode(value: unknown): string {
  if (typeof value !== "string") {
    return fail("code");
  }

  const upper = value.toUpperCase();
  const isRaw = new RegExp(
    `^[${CROCKFORD_BASE32_ALPHABET}]{${CONFIRMATION_CODE_LENGTH}}$`,
    "u",
  ).test(upper);
  const isDisplayed = new RegExp(
    `^[${CROCKFORD_BASE32_ALPHABET}]{${CONFIRMATION_CODE_DISPLAY_GROUP_SIZE}}(?:-[${CROCKFORD_BASE32_ALPHABET}]{${CONFIRMATION_CODE_DISPLAY_GROUP_SIZE}}){2}$`,
    "u",
  ).test(upper);
  if (!isRaw && !isDisplayed) {
    return fail("code");
  }

  return upper.replaceAll("-", "");
}

export function formatConfirmationCode(value: unknown): string {
  const normalized = normalizeConfirmationCode(value);
  const groups: string[] = [];
  for (
    let offset = 0;
    offset < normalized.length;
    offset += CONFIRMATION_CODE_DISPLAY_GROUP_SIZE
  ) {
    groups.push(
      normalized.slice(offset, offset + CONFIRMATION_CODE_DISPLAY_GROUP_SIZE),
    );
  }
  return groups.join("-");
}

export type ConfirmationCodeRandomBytesSource = (
  size: number,
) => Uint8Array;

/** Generate exactly 60 bits from a CSPRNG; each byte contributes five bits. */
export function generateConfirmationCode(
  source: ConfirmationCodeRandomBytesSource = randomBytes,
): string {
  let bytes: Uint8Array;
  try {
    bytes = source(CONFIRMATION_CODE_LENGTH);
  } catch {
    return fail("code");
  }
  if (
    !(bytes instanceof Uint8Array) ||
    bytes.byteLength < CONFIRMATION_CODE_LENGTH
  ) {
    return fail("code");
  }

  let code = "";
  for (let index = 0; index < CONFIRMATION_CODE_LENGTH; index += 1) {
    const byte = bytes[index];
    if (byte === undefined) {
      return fail("code");
    }
    code += CROCKFORD_BASE32_ALPHABET[byte & 0x1f];
  }
  return code;
}

function lengthDelimitedPart(label: string, value: string): string {
  const length = Buffer.byteLength(value, "utf8");
  return `${label.length}:${label}:${length}:${value}`;
}

export function parseConfirmationCodeDigestContext(
  value: unknown,
): ConfirmationCodeDigestContext {
  const input = readFixedInput(value, [
    "projectId",
    "inviteId",
    "canonicalEmail",
    "userId",
    "generation",
  ]);
  return Object.freeze({
    projectId: parseOpaqueIdentifier(
      readRequired(input, "projectId"),
      "projectId",
    ),
    inviteId: parseOpaqueIdentifier(
      readRequired(input, "inviteId"),
      "inviteId",
    ),
    canonicalEmail: parseConfirmationCodeEmail(
      readRequired(input, "canonicalEmail"),
    ),
    userId: parseConfirmationCodeUserId(readRequired(input, "userId")),
    generation: parseConfirmationCodeGeneration(
      readRequired(input, "generation"),
    ),
  });
}

export function serializeConfirmationCodeDigestContext(
  code: unknown,
  context: Readonly<{
    projectId: unknown;
    inviteId: unknown;
    canonicalEmail: unknown;
    userId: unknown;
    generation: unknown;
  }>,
): string {
  const normalizedCode = normalizeConfirmationCode(code);
  const parsedContext = parseConfirmationCodeDigestContext(context);
  const fields: readonly [string, string][] = [
    ["code", normalizedCode],
    ["projectId", parsedContext.projectId],
    ["inviteId", parsedContext.inviteId],
    ["canonicalEmail", parsedContext.canonicalEmail],
    ["userId", parsedContext.userId],
    ["generation", String(parsedContext.generation)],
  ];
  return fields
    .map(([label, value]) => lengthDelimitedPart(label, value))
    .join("|");
}

/**
 * Derive the persisted digest from the transient code and trusted context.
 * The context is hashed first only to keep the shared helper's bounded
 * material input independent of identifier length; its fields remain
 * length-delimited in the preimage.
 */
export function deriveConfirmationCodeDigest(
  input: ConfirmationCodeDigestInput,
): string {
  const environment = parseConfirmationCodeHmacEnvironment(input.environment);
  const contextMaterial = serializeConfirmationCodeDigestContext(
    input.code,
    input.context,
  );
  const contextDigest = createHash("sha256")
    .update(contextMaterial, "utf8")
    .digest("hex");

  return deriveHmacDigest({
    material: `confirmation-context-sha256:${contextDigest}`,
    environment,
    purpose: CONFIRMATION_CODE_HMAC_PURPOSE,
    version: CONFIRMATION_CODE_DIGEST_VERSION,
    keyResolver: input.keyResolver,
  });
}

import { timingSafeEqual } from "node:crypto";
import type {
  ConfirmationCode as PrismaConfirmationCode,
  Prisma,
} from "@prisma/client";

import {
  canTransitionConfirmationCodeStatus,
  CONFIRMATION_CODE_DIGEST_VERSION,
  CONFIRMATION_CODE_HMAC_PURPOSE,
  CONFIRMATION_CODE_MAX_ATTEMPTS,
  parseConfirmationCodeAttemptCount,
  parseConfirmationCodeDigest,
  parseConfirmationCodeDigestVersion,
  parseConfirmationCodeEmail,
  parseConfirmationCodeGeneration,
  parseConfirmationCodeHmacEnvironment,
  parseConfirmationCodeHmacPurpose,
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeStatus,
  parseConfirmationCodeTimestamp,
  parseConfirmationCodeVersion,
  isConfirmationCodeDigest,
  isConfirmationCodeLifetimeValid,
  type ConfirmationCodeRecord,
  type ConfirmationCodeStatus,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import type {
  PreparedDigestLookup,
  PreparedVerification,
} from "./confirmation-code-repository-input.js";
import { isSafeOpaqueIdentifier } from "./confirmation-code-repository-input.js";

export type ConfirmationCodeRepositoryMappingFailures = Readonly<{
  invariant: () => never;
  storeUnavailable: () => never;
}>;

export type ConfirmationCodeCreateDataInput = Readonly<{
  confirmationCodeId: string;
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
  restoreGeneration: bigint;
  issuedAt: Date;
  expiresAt: Date;
}>;

export type ConfirmationCodeRepositoryMapping = Readonly<{
  readClock(now: () => Date): Date;
  toConfirmationCodeRecord(
    row: PrismaConfirmationCode,
    expectedProjectId?: string,
    expectedEnvironment?: string,
  ): ConfirmationCodeRecord;
  toCreateData(
    input: ConfirmationCodeCreateDataInput,
  ): Prisma.ConfirmationCodeUncheckedCreateInput;
  idWhere(projectId: string, confirmationCodeId: string): {
    projectId_confirmationCodeId: {
      projectId: string;
      confirmationCodeId: string;
    };
  };
  generationWhere(projectId: string, inviteId: string, generation: number): {
    projectId_inviteId_generation: {
      projectId: string;
      inviteId: string;
      generation: number;
    };
  };
  matchesVerification(
    record: ConfirmationCodeRecord,
    input: PreparedVerification,
  ): boolean;
  matchesDigestLookup(
    record: ConfirmationCodeRecord,
    input: PreparedDigestLookup,
  ): boolean;
  isSerializableTransactionConflict(error: unknown): boolean;
  canTransition(
    status: ConfirmationCodeStatus,
    target: ConfirmationCodeStatus,
  ): boolean;
}>;

export function createConfirmationCodeRepositoryMapping(
  failures: ConfirmationCodeRepositoryMappingFailures,
): ConfirmationCodeRepositoryMapping {
  function parsePersisted<T>(operation: () => T): T {
    try {
      return operation();
    } catch {
      return failures.invariant();
    }
  }

  function readClock(now: () => Date): Date {
    try {
      return parsePersisted(() => parseConfirmationCodeTimestamp(now(), "issuedAt"));
    } catch {
      return failures.storeUnavailable();
    }
  }

  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function parsePersistedDate(
    value: unknown,
    field: "issuedAt" | "expiresAt" | "consumedAt",
  ): Date {
    return parsePersisted(() => parseConfirmationCodeTimestamp(value, field));
  }

  function parseNullablePersistedDate(value: unknown): Date | null {
    return value === null ? null : parsePersistedDate(value, "consumedAt");
  }

  function isConstantTimeDigestEqual(left: string, right: string): boolean {
    if (!isConfirmationCodeDigest(left) || !isConfirmationCodeDigest(right)) {
      return false;
    }
    return timingSafeEqual(
      Buffer.from(left, "ascii"),
      Buffer.from(right, "ascii"),
    );
  }

  function toConfirmationCodeRecord(
    row: PrismaConfirmationCode,
    expectedProjectId?: string,
    expectedEnvironment?: string,
  ): ConfirmationCodeRecord {
    if (
      !isSafeOpaqueIdentifier(row.confirmationCodeId) ||
      !isSafeOpaqueIdentifier(row.projectId) ||
      (expectedProjectId !== undefined && row.projectId !== expectedProjectId) ||
      !isSafeOpaqueIdentifier(row.inviteId) ||
      !isSafeOpaqueIdentifier(row.userId)
    ) {
      return failures.invariant();
    }

    const canonicalEmail = parsePersisted(() =>
      parseConfirmationCodeEmail(row.canonicalEmail),
    );
    if (canonicalEmail !== row.canonicalEmail) {
      return failures.invariant();
    }

    const generation = parsePersisted(() =>
      parseConfirmationCodeGeneration(row.generation),
    );
    const materialDigest = parsePersisted(() =>
      parseConfirmationCodeDigest(row.materialDigest),
    );
    const hmacEnvironment = parsePersisted(() =>
      parseConfirmationCodeHmacEnvironment(row.hmacEnvironment),
    );
    if (
      expectedEnvironment !== undefined &&
      hmacEnvironment !== expectedEnvironment
    ) {
      return failures.invariant();
    }
    const hmacPurpose = parsePersisted(() =>
      parseConfirmationCodeHmacPurpose(row.hmacPurpose),
    );
    const digestVersion = parsePersisted(() =>
      parseConfirmationCodeDigestVersion(row.digestVersion),
    );
    const restoreGeneration = parsePersisted(() =>
      parseConfirmationCodeRestoreGeneration(row.restoreGeneration),
    );
    const status = parsePersisted(() => parseConfirmationCodeStatus(row.status));
    const attemptCount = parsePersisted(() =>
      parseConfirmationCodeAttemptCount(row.attemptCount),
    );
    const issuedAt = parsePersistedDate(row.issuedAt, "issuedAt");
    const expiresAt = parsePersistedDate(row.expiresAt, "expiresAt");
    if (!isConfirmationCodeLifetimeValid(issuedAt, expiresAt)) {
      return failures.invariant();
    }

    const consumedAt = parseNullablePersistedDate(row.consumedAt);
    if ((status === "CONSUMED") !== (consumedAt !== null)) {
      return failures.invariant();
    }
    if (
      status === "PENDING" &&
      attemptCount >= CONFIRMATION_CODE_MAX_ATTEMPTS
    ) {
      return failures.invariant();
    }
    if (
      status === "EXHAUSTED" &&
      attemptCount !== CONFIRMATION_CODE_MAX_ATTEMPTS
    ) {
      return failures.invariant();
    }
    if (status === "CONSUMED" && attemptCount < 1) {
      return failures.invariant();
    }

    const version = parsePersisted(() => parseConfirmationCodeVersion(row.version));
    const createdAt = parsePersistedDate(row.createdAt, "issuedAt");
    const updatedAt = parsePersistedDate(row.updatedAt, "issuedAt");

    return Object.freeze({
      confirmationCodeId: row.confirmationCodeId,
      projectId: row.projectId,
      inviteId: row.inviteId,
      canonicalEmail,
      userId: row.userId,
      generation,
      materialDigest,
      hmacEnvironment,
      hmacPurpose,
      digestVersion,
      restoreGeneration,
      status,
      attemptCount,
      issuedAt: cloneDate(issuedAt),
      expiresAt: cloneDate(expiresAt),
      consumedAt: consumedAt === null ? null : cloneDate(consumedAt),
      version,
      createdAt: cloneDate(createdAt),
      updatedAt: cloneDate(updatedAt),
    });
  }

  function toCreateData(
    input: ConfirmationCodeCreateDataInput,
  ): Prisma.ConfirmationCodeUncheckedCreateInput {
    return {
      confirmationCodeId: input.confirmationCodeId,
      projectId: input.projectId,
      inviteId: input.inviteId,
      canonicalEmail: input.canonicalEmail,
      userId: input.userId,
      generation: input.generation,
      materialDigest: input.materialDigest,
      hmacEnvironment: input.hmacEnvironment,
      hmacPurpose: CONFIRMATION_CODE_HMAC_PURPOSE,
      digestVersion: CONFIRMATION_CODE_DIGEST_VERSION,
      restoreGeneration: input.restoreGeneration,
      status: "PENDING",
      attemptCount: 0,
      issuedAt: cloneDate(input.issuedAt),
      expiresAt: cloneDate(input.expiresAt),
      consumedAt: null,
      version: 0,
    };
  }

  function isSerializableTransactionConflict(error: unknown): boolean {
    if (typeof error !== "object" || error === null) {
      return false;
    }

    try {
      return Reflect.get(error, "code") === "P2034";
    } catch {
      return false;
    }
  }

  function idWhere(projectId: string, confirmationCodeId: string) {
    return {
      projectId_confirmationCodeId: { projectId, confirmationCodeId },
    };
  }

  function generationWhere(projectId: string, inviteId: string, generation: number) {
    return {
      projectId_inviteId_generation: { projectId, inviteId, generation },
    };
  }

  function matchesVerification(
    record: ConfirmationCodeRecord,
    input: PreparedVerification,
  ): boolean {
    return (
      record.projectId === input.projectId &&
      record.confirmationCodeId === input.confirmationCodeId &&
      record.canonicalEmail === input.canonicalEmail &&
      record.userId === input.userId &&
      record.generation === input.generation &&
      record.hmacEnvironment === input.hmacEnvironment &&
      isConstantTimeDigestEqual(record.materialDigest, input.materialDigest)
    );
  }

  function matchesDigestLookup(
    record: ConfirmationCodeRecord,
    input: PreparedDigestLookup,
  ): boolean {
    return (
      record.projectId === input.projectId &&
      record.inviteId === input.inviteId &&
      record.canonicalEmail === input.canonicalEmail &&
      record.userId === input.userId &&
      record.generation === input.generation &&
      record.hmacEnvironment === input.hmacEnvironment &&
      isConstantTimeDigestEqual(record.materialDigest, input.materialDigest)
    );
  }

  return Object.freeze({
    readClock,
    toConfirmationCodeRecord,
    toCreateData,
    idWhere,
    generationWhere,
    matchesVerification,
    matchesDigestLookup,
    isSerializableTransactionConflict,
    canTransition: canTransitionConfirmationCodeStatus,
  });
}

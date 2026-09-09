import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

import type {
  ConfirmationCodeVerificationConsumed,
  ConfirmationCodeVerificationDecision,
  ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import {
  isInviteAcceptableAt,
  isInviteStatus,
  normalizeInviteRecipientEmail,
  parseInviteId,
  parseInviteIssuerUserId,
  parseInviteRole,
  parseInviteStatus,
  parseInviteTimestamp,
  parseInviteTokenHash,
  parseInviteVersion,
  type InviteRecord,
  type InviteStatus,
} from "@/src/control-server/invite/invite-contract.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type { MembershipRecord } from "@/src/control-server/persistence/membership-repository.js";
import {
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeUserId,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  type PayloadDigest,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";
import type {
  InviteAcceptanceSession,
} from "./invite-acceptance.js";
import {
  hasOwn,
  isPlainRecord,
  type PreparedInput,
} from "./invite-acceptance-input.js";

export type PreparedInvite = Readonly<{
  record: InviteRecord;
  recipientEmail: string;
  roleKey: InviteRecord["roleKey"];
  issuerUserId: string;
}>;

export type InviteAcceptanceMappingFailures = Readonly<{
  invariant: () => never;
}>;

export type InviteAcceptanceMapping = Readonly<{
  validateInviteRecord(
    record: InviteRecord | null,
    input: PreparedInput,
    now: Date,
  ): PreparedInvite | null;
  inviteContextFromRecord(
    prepared: PreparedInvite,
  ): ConfirmationCodeVerificationInput["inviteContext"];
  sessionForVerification(
    session: InviteAcceptanceSession,
  ): ConfirmationCodeVerificationInput["session"];
  isConsumedResult(
    result: ConfirmationCodeVerificationDecision,
  ): result is ConfirmationCodeVerificationConsumed;
  validateConsumedResult(
    result: ConfirmationCodeVerificationConsumed,
    input: PreparedInput,
    prepared: PreparedInvite,
  ): ConfirmationCodeVerificationConsumed;
  membershipRecordIsValid(
    value: MembershipRecord,
    projectContext: ProjectContext,
    userId: string,
    roleKey: InviteRecord["roleKey"],
  ): boolean;
  toMembershipGeneration(value: bigint): RestoreGeneration;
  inviteAcceptanceAuditInput(
    projectContext: ProjectContext,
    inviteId: string,
    actorId: string,
    restoreGeneration: RestoreGeneration,
    roleKey: InviteRecord["roleKey"],
    now: Date,
  ): {
    auditEventId: string;
    projectContext: ProjectContext;
    actorKind: "USER";
    actorId: string;
    inviteId: string;
    eventKind: "INVITE_ACCEPTED";
    outcome: "ACCEPTED";
    payloadDigest: PayloadDigest;
    safeMetadata: Readonly<{ inviteAction: "INVITE_ACCEPTED"; roleKey: InviteRecord["roleKey"] }>;
    restoreGeneration: RestoreGeneration;
    createdAt: Date;
  };
  constantTimeEqual(left: string, right: string): boolean;
}>;

export function createInviteAcceptanceMapping(
  failures: InviteAcceptanceMappingFailures,
): InviteAcceptanceMapping {
  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function constantTimeEqual(left: string, right: string): boolean {
    const leftBytes = Buffer.from(left, "utf8");
    const rightBytes = Buffer.from(right, "utf8");
    return (
      leftBytes.length === rightBytes.length &&
      timingSafeEqual(leftBytes, rightBytes)
    );
  }

  function toMembershipGeneration(value: bigint): RestoreGeneration {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failures.invariant();
    }
    try {
      return parseRestoreGeneration(Number(value));
    } catch {
      return failures.invariant();
    }
  }

  function validateInviteRecord(
    record: InviteRecord | null,
    input: PreparedInput,
    now: Date,
  ): PreparedInvite | null {
    if (record === null) return null;

    let recipientEmail: string;
    let roleKey: InviteRecord["roleKey"];
    let issuerUserId: string;
    let recordTokenHash: string;
    let status: InviteStatus;
    let expiresAt: Date;
    let inviteId: string;
    let projectId: string;
    let version: number;
    try {
      inviteId = parseInviteId(record.inviteId);
      projectId = parseProjectId(record.projectId);
      recipientEmail = normalizeInviteRecipientEmail(record.recipientEmail);
      roleKey = parseInviteRole(record.roleKey);
      issuerUserId = parseInviteIssuerUserId(record.issuedByUserId);
      recordTokenHash = parseInviteTokenHash(record.tokenHash);
      status = parseInviteStatus(record.status);
      expiresAt = parseInviteTimestamp(record.expiresAt, "expiresAt");
      version = parseInviteVersion(record.version);
    } catch {
      return failures.invariant();
    }

    if (
      projectId !== input.projectContext.projectId ||
      inviteId !== input.inviteId ||
      record.recipientEmail !== recipientEmail ||
      record.status !== status ||
      record.roleKey !== roleKey ||
      record.tokenHash !== recordTokenHash ||
      !constantTimeEqual(recordTokenHash, input.tokenHash) ||
      version !== record.version ||
      !isInviteStatus(status)
    ) {
      return null;
    }

    if (
      status !== "PENDING" ||
      !isInviteAcceptableAt({ status, expiresAt }, now)
    ) {
      return null;
    }

    return Object.freeze({
      record: Object.freeze({
        ...record,
        inviteId,
        projectId,
        recipientEmail,
        roleKey,
        issuedByUserId: issuerUserId,
        tokenHash: recordTokenHash,
        status,
        expiresAt: cloneDate(expiresAt),
      }),
      recipientEmail,
      roleKey,
      issuerUserId,
    });
  }

  function inviteContextFromRecord(
    prepared: PreparedInvite,
  ): ConfirmationCodeVerificationInput["inviteContext"] {
    return Object.freeze({
      inviteId: prepared.record.inviteId,
      projectId: prepared.record.projectId,
      recipientEmail: prepared.recipientEmail,
      status: prepared.record.status,
      expiresAt: cloneDate(prepared.record.expiresAt),
    });
  }

  function sessionForVerification(
    session: InviteAcceptanceSession,
  ): ConfirmationCodeVerificationInput["session"] {
    return Object.freeze({
      userId: session.userId,
      restoreGeneration: session.restoreGeneration,
      idleExpiresAt: cloneDate(session.idleExpiresAt),
      absoluteExpiresAt: cloneDate(session.absoluteExpiresAt),
    });
  }

  function isConsumedResult(
    result: ConfirmationCodeVerificationDecision,
  ): result is ConfirmationCodeVerificationConsumed {
    return isPlainRecord(result) && result.outcome === "CONSUMED";
  }

  function validateConsumedResult(
    result: ConfirmationCodeVerificationConsumed,
    input: PreparedInput,
    prepared: PreparedInvite,
  ): ConfirmationCodeVerificationConsumed {
    let consumedProjectContext: ProjectContext;
    let projectId: string;
    let inviteId: string;
    let userId: string;
    let restoreGeneration: bigint;
    if (
      !isPlainRecord(result) ||
      !hasOwn(result, "projectContext") ||
      !hasOwn(result, "inviteId") ||
      !hasOwn(result, "userId") ||
      !hasOwn(result, "restoreGeneration") ||
      !hasOwn(result, "generation")
    ) {
      return failures.invariant();
    }

    try {
      consumedProjectContext = requireProjectContext(result.projectContext);
      projectId = consumedProjectContext.projectId;
      inviteId = parseInviteId(result.inviteId);
      userId = parseConfirmationCodeUserId(result.userId);
      restoreGeneration = parseConfirmationCodeRestoreGeneration(
        result.restoreGeneration,
      );
    } catch {
      return failures.invariant();
    }

    const generation = result.generation;
    if (
      consumedProjectContext !== input.projectContext ||
      projectId !== input.projectContext.projectId ||
      inviteId !== prepared.record.inviteId ||
      userId !== input.session.userId ||
      restoreGeneration !== input.session.restoreGeneration ||
      !Number.isSafeInteger(generation) ||
      generation < 1
    ) {
      return failures.invariant();
    }

    return Object.freeze({
      outcome: "CONSUMED",
      projectContext: input.projectContext,
      inviteId,
      userId,
      restoreGeneration,
      generation,
    });
  }

  function membershipRecordIsValid(
    value: MembershipRecord,
    projectContext: ProjectContext,
    userId: string,
    roleKey: InviteRecord["roleKey"],
  ): boolean {
    if (!isPlainRecord(value)) return false;

    try {
      return (
        parseProjectId(value.projectId) === projectContext.projectId &&
        parseConfirmationCodeUserId(value.userId) === userId &&
        parseInviteRole(value.roleKey) === roleKey &&
        value.status === "ACTIVE" &&
        value.leftAt === null &&
        Number.isSafeInteger(value.version) &&
        value.version >= 0
      );
    } catch {
      return false;
    }
  }

  function inviteAcceptanceDigest(inviteId: string): PayloadDigest {
    const digest = createHash("sha256")
      .update(`invite-lifecycle:INVITE_ACCEPTED:${inviteId}`, "utf8")
      .digest("hex");
    try {
      return parsePayloadDigest(`sha256:${digest}`);
    } catch {
      return failures.invariant();
    }
  }

  function inviteAcceptanceAuditInput(
    projectContext: ProjectContext,
    inviteId: string,
    actorId: string,
    restoreGeneration: RestoreGeneration,
    roleKey: InviteRecord["roleKey"],
    now: Date,
  ) {
    return Object.freeze({
      auditEventId: randomUUID(),
      projectContext,
      actorKind: "USER" as const,
      actorId,
      inviteId,
      eventKind: "INVITE_ACCEPTED" as const,
      outcome: "ACCEPTED" as const,
      payloadDigest: inviteAcceptanceDigest(inviteId),
      safeMetadata: Object.freeze({
        inviteAction: "INVITE_ACCEPTED" as const,
        roleKey,
      }),
      restoreGeneration,
      createdAt: cloneDate(now),
    });
  }

  return Object.freeze({
    validateInviteRecord,
    inviteContextFromRecord,
    sessionForVerification,
    isConsumedResult,
    validateConsumedResult,
    membershipRecordIsValid,
    toMembershipGeneration,
    inviteAcceptanceAuditInput,
    constantTimeEqual,
  });
}

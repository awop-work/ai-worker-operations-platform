import { createHash, randomUUID } from "node:crypto";

import {
  PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
  type ProjectAuthorizationAllowed,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import { parseProjectRole } from "@/src/control-server/authorization/role-permissions-contract.js";
import type {
  InviteAuditAppendInput,
  InviteAuditEventKind,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  isInviteStatus,
  normalizeInviteRecipientEmail,
  type InviteRecord,
} from "@/src/control-server/invite/invite-contract.js";
import {
  projectScopeWhere,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type PayloadDigest,
} from "@/src/awop-protocol/contracts";
import type {
  InviteLifecycleAccepted,
  InviteView,
} from "./invite-lifecycle.js";
import {
  isSafeOpaqueIdentifier,
  type PreparedAdminIssue,
  type PreparedAdminRevoke,
} from "./invite-lifecycle-input.js";

export type PreparedAuthorization = Readonly<{
  projectContext: ProjectContext;
  userId: string;
  restoreGeneration: number;
}>;

export type InviteLifecycleMappingFailures = Readonly<{
  invariant: () => never;
}>;

export type InviteLifecycleMapping = Readonly<{
  cloneView(record: InviteRecord): InviteView;
  accepted<T>(value: T): InviteLifecycleAccepted<T>;
  inviteAuditInput(
    projectContext: ProjectContext,
    actorKind: "USER" | "SYSTEM",
    actorId: string,
    restoreGeneration: number,
    inviteId: string,
    eventKind: InviteAuditEventKind,
    now: Date,
    roleKey?: InviteView["roleKey"],
    replacedInviteId?: string,
  ): InviteAuditAppendInput;
  validAuthorization(
    decision: ProjectAuthorizationDecision,
    prepared: PreparedAdminIssue | PreparedAdminRevoke,
    expectedOperation: "MEMBERSHIP_MANAGE",
  ): decision is ProjectAuthorizationAllowed;
  preparedAuthorization(
    authorization: ProjectAuthorizationAllowed,
    session: ProjectAuthorizationSession,
  ): PreparedAuthorization;
}>;

export function createInviteLifecycleMapping(
  failures: InviteLifecycleMappingFailures,
): InviteLifecycleMapping {
  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function readFiniteDate(value: unknown): Date | null {
    if (!(value instanceof Date)) return null;

    try {
      const timestamp = Date.prototype.getTime.call(value);
      return Number.isFinite(timestamp) ? new Date(timestamp) : null;
    } catch {
      return null;
    }
  }

  function cloneView(record: InviteRecord): InviteView {
    const expiresAt = readFiniteDate(record.expiresAt);
    let recipientEmail: string;
    let roleKey: InviteView["roleKey"];
    try {
      recipientEmail = normalizeInviteRecipientEmail(record.recipientEmail);
      roleKey = parseProjectRole(record.roleKey);
    } catch {
      return failures.invariant();
    }

    if (
      !isSafeOpaqueIdentifier(record.inviteId) ||
      !isSafeOpaqueIdentifier(record.projectId) ||
      !isInviteStatus(record.status) ||
      recipientEmail !== record.recipientEmail ||
      expiresAt === null
    ) {
      return failures.invariant();
    }

    return Object.freeze({
      inviteId: record.inviteId,
      recipientEmail,
      roleKey,
      status: record.status,
      expiresAt: cloneDate(expiresAt),
    });
  }

  function accepted<T>(value: T): InviteLifecycleAccepted<T> {
    return Object.freeze({
      outcome: "ACCEPTED",
      value,
    });
  }

  function inviteAuditDigest(
    eventKind: InviteAuditEventKind,
    inviteId: string,
  ): PayloadDigest {
    const digest = createHash("sha256")
      .update(`invite-lifecycle:${eventKind}:${inviteId}`, "utf8")
      .digest("hex");
    try {
      return parsePayloadDigest(`sha256:${digest}`);
    } catch {
      return failures.invariant();
    }
  }

  function inviteAuditInput(
    projectContext: ProjectContext,
    actorKind: "USER" | "SYSTEM",
    actorId: string,
    restoreGeneration: number,
    inviteId: string,
    eventKind: InviteAuditEventKind,
    now: Date,
    roleKey?: InviteView["roleKey"],
    replacedInviteId?: string,
  ): InviteAuditAppendInput {
    const safeMetadata = {
      inviteAction: eventKind,
      ...(roleKey === undefined ? {} : { roleKey }),
      ...(replacedInviteId === undefined ? {} : { replacedInviteId }),
    };

    return Object.freeze({
      auditEventId: randomUUID(),
      projectContext,
      actorKind,
      actorId,
      inviteId,
      eventKind,
      outcome: "ACCEPTED",
      payloadDigest: inviteAuditDigest(eventKind, inviteId),
      safeMetadata: Object.freeze(safeMetadata),
      restoreGeneration,
      createdAt: cloneDate(now),
    });
  }

  function validAuthorization(
    decision: ProjectAuthorizationDecision,
    prepared: PreparedAdminIssue | PreparedAdminRevoke,
    expectedOperation: "MEMBERSHIP_MANAGE",
  ): decision is ProjectAuthorizationAllowed {
    try {
      if (decision.outcome !== PROJECT_AUTHORIZATION_ALLOWED_OUTCOME) {
        return false;
      }

      const projectId = projectScopeWhere(decision.projectContext).projectId;
      return (
        projectId === prepared.projectId &&
        decision.projectId === prepared.projectId &&
        decision.userId === prepared.session.userId &&
        isSafeOpaqueIdentifier(decision.userId) &&
        decision.roleKey === "PROJECT_ADMIN" &&
        decision.operationKey === expectedOperation &&
        Number.isSafeInteger(decision.permissionVersion) &&
        decision.permissionVersion >= 0
      );
    } catch {
      return false;
    }
  }

  function sessionRestoreGeneration(
    session: ProjectAuthorizationSession,
  ): number {
    if (
      typeof session.restoreGeneration !== "bigint" ||
      session.restoreGeneration < 0n ||
      session.restoreGeneration > BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      return failures.invariant();
    }

    try {
      return parseRestoreGeneration(Number(session.restoreGeneration));
    } catch {
      return failures.invariant();
    }
  }

  function preparedAuthorization(
    authorization: ProjectAuthorizationAllowed,
    session: ProjectAuthorizationSession,
  ): PreparedAuthorization {
    let projectId: string;
    try {
      projectId = projectScopeWhere(authorization.projectContext).projectId;
    } catch {
      return failures.invariant();
    }

    if (
      projectId !== authorization.projectId ||
      !isSafeOpaqueIdentifier(authorization.userId) ||
      authorization.userId !== session.userId
    ) {
      return failures.invariant();
    }

    return Object.freeze({
      projectContext: authorization.projectContext,
      userId: authorization.userId,
      restoreGeneration: sessionRestoreGeneration(session),
    });
  }

  return Object.freeze({
    cloneView,
    accepted,
    inviteAuditInput,
    validAuthorization,
    preparedAuthorization,
  });
}

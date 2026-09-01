import assert from "node:assert/strict";
import test from "node:test";
import type {
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
  PROJECT_AUTHORIZATION_DENIED_OUTCOME,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationRequest,
  type ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import type {
  InviteAuditAppendInput,
  InviteAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  INVITE_TTL_MS,
  normalizeInviteRecipientEmail,
  parseInviteExpectedVersion,
  parseInviteId,
  parseInviteRole,
  parseInviteTokenHash,
  type InviteIssueInput,
  type InviteRecord,
  type InviteReadInput,
  type InviteScopedTransitionInput,
  type InviteStatus,
  type InviteTokenHashReadInput,
  type InviteTokenTransitionInput,
} from "@/src/control-server/invite/invite-contract.js";
import {
  InviteLifecycle,
  INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE,
  INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
  INVITE_LIFECYCLE_INPUT_INVALID_CODE,
  INVITE_LIFECYCLE_MAIL_FAILED_CODE,
  INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
  INVITE_MAIL_DELIVERY_FAILED,
  INVITE_MAIL_DELIVERY_INVITATION,
  INVITE_MAIL_DELIVERY_SENT,
  type InviteLifecycleDecision,
  type InviteConfirmationCodeMailPayload,
  type InviteLifecycleOptions,
  type InviteMailDeliveryAttempt,
  type InviteMailPayload,
  type InviteTransactionRunner,
} from "@/src/control-server/invite/invite-lifecycle.js";
import {
  projectScopeWhere,
  createProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type {
  InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";

type Clock = {
  now(): Date;
  advance(milliseconds: number): void;
};

function createClock(): Clock {
  let timestamp = Date.parse("2026-08-31T00:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function cloneRecord(value: InviteRecord): InviteRecord {
  return Object.freeze({
    ...value,
    issuedAt: cloneDate(value.issuedAt),
    expiresAt: cloneDate(value.expiresAt),
    createdAt: cloneDate(value.createdAt),
    updatedAt: cloneDate(value.updatedAt),
  });
}

class MemoryInviteRepository implements InviteRepositoryPort {
  readonly rows = new Map<string, InviteRecord>();
  private nextInviteNumber = 1;

  readonly transactionClient = {
    invite: {
      findFirst: async (args: {
        where: {
          projectId: string;
          recipientEmail: string;
          status: InviteStatus;
        };
        orderBy: readonly Readonly<Record<string, string>>[];
        select: { inviteId: true };
      }): Promise<{ inviteId: string } | null> => {
        const candidates = [...this.rows.values()]
          .filter(
            (row) =>
              row.projectId === args.where.projectId &&
              row.recipientEmail === args.where.recipientEmail &&
              row.status === args.where.status,
          )
          .sort((left, right) => {
            const issuedAt = right.issuedAt.getTime() - left.issuedAt.getTime();
            return issuedAt === 0
              ? left.inviteId.localeCompare(right.inviteId)
              : issuedAt;
          });
        const first = candidates[0];
        return first === undefined ? null : { inviteId: first.inviteId };
      },
    },
  } as unknown as Prisma.TransactionClient;

  constructor(private readonly clock: Clock) {}

  snapshot(): Map<string, InviteRecord> {
    return new Map(
      [...this.rows.entries()].map(([key, value]) => [key, cloneRecord(value)]),
    );
  }

  restore(snapshot: Map<string, InviteRecord>): void {
    this.rows.clear();
    for (const [key, value] of snapshot) {
      this.rows.set(key, cloneRecord(value));
    }
  }

  issue(input: InviteIssueInput): Promise<InviteRecord> {
    const projectId = projectScopeWhere(input.projectContext).projectId;
    const recipientEmail = normalizeInviteRecipientEmail(input.recipientEmail);
    const roleKey = parseInviteRole(input.roleKey);
    const tokenHash = parseInviteTokenHash(input.tokenHash);
    const issuedAt = this.clock.now();
    const inviteId = `invite-${this.nextInviteNumber++}`;
    const record = Object.freeze({
      inviteId,
      projectId,
      recipientEmail,
      roleKey,
      issuedByUserId: String(input.issuedByUserId),
      tokenHash,
      status: "PENDING" as const,
      issuedAt: cloneDate(issuedAt),
      expiresAt: new Date(issuedAt.getTime() + INVITE_TTL_MS),
      version: 0,
      createdAt: cloneDate(issuedAt),
      updatedAt: cloneDate(issuedAt),
    });
    this.rows.set(inviteId, record);
    return Promise.resolve(cloneRecord(record));
  }

  create(input: InviteIssueInput): Promise<InviteRecord> {
    return this.issue(input);
  }

  read(input: InviteReadInput): Promise<InviteRecord | null> {
    const projectId = projectScopeWhere(input.projectContext).projectId;
    const inviteId = parseInviteId(input.inviteId);
    const record = this.rows.get(inviteId);
    return Promise.resolve(
      record === undefined || record.projectId !== projectId
        ? null
        : cloneRecord(record),
    );
  }

  findByTokenHash(
    input: InviteTokenHashReadInput,
  ): Promise<InviteRecord | null> {
    const tokenHash = parseInviteTokenHash(input.tokenHash);
    const record = [...this.rows.values()].find(
      (candidate) => candidate.tokenHash === tokenHash,
    );
    return Promise.resolve(record === undefined ? null : cloneRecord(record));
  }

  accept(input: InviteTokenTransitionInput): Promise<InviteRecord | null> {
    return this.transition(input, "ACCEPTED", input.tokenHash);
  }

  decline(input: InviteTokenTransitionInput): Promise<InviteRecord | null> {
    return this.transition(input, "DECLINED", input.tokenHash);
  }

  revoke(input: InviteScopedTransitionInput): Promise<InviteRecord | null> {
    return this.transition(input, "REVOKED");
  }

  expire(input: InviteScopedTransitionInput): Promise<InviteRecord | null> {
    return this.transition(input, "EXPIRED");
  }

  get(inviteId: string): InviteRecord | undefined {
    const record = this.rows.get(inviteId);
    return record === undefined ? undefined : cloneRecord(record);
  }

  private transition(
    input: InviteScopedTransitionInput,
    target: Exclude<InviteStatus, "PENDING">,
    tokenHash?: unknown,
  ): Promise<InviteRecord | null> {
    const projectId = projectScopeWhere(input.projectContext).projectId;
    const inviteId = parseInviteId(input.inviteId);
    const expectedVersion = parseInviteExpectedVersion(input.expectedVersion);
    const parsedTokenHash =
      tokenHash === undefined ? undefined : parseInviteTokenHash(tokenHash);
    const record = this.rows.get(inviteId);
    if (
      record === undefined ||
      record.projectId !== projectId ||
      record.status !== "PENDING" ||
      record.version !== expectedVersion ||
      (parsedTokenHash !== undefined && record.tokenHash !== parsedTokenHash)
    ) {
      return Promise.resolve(null);
    }

    const now = this.clock.now();
    const isAcceptable = now.getTime() < record.expiresAt.getTime();
    if (target === "EXPIRED" ? isAcceptable : !isAcceptable) {
      return Promise.resolve(null);
    }

    const updated = Object.freeze({
      ...record,
      status: target,
      version: record.version + 1,
      updatedAt: cloneDate(now),
    });
    this.rows.set(inviteId, updated);
    return Promise.resolve(cloneRecord(updated));
  }
}

type Harness = {
  clock: Clock;
  repository: MemoryInviteRepository;
  service: InviteLifecycle;
  audits: InviteAuditAppendInput[];
  mails: InviteMailPayload[];
  confirmationMails: InviteConfirmationCodeMailPayload[];
  deliveryAttempts: InviteMailDeliveryAttempt[];
  materials: Array<{ token: string; tokenHash: string }>;
  authorizationCalls: ProjectAuthorizationRequest[];
  providerState: MailProviderState;
  setAuditFailure(value: boolean): void;
  setMailFailure(value: boolean): void;
  setDeliveryRecordFailure(value: boolean): void;
};

type MailProviderState = {
  sentKeys: Set<string>;
  confirmationDeliveries: InviteConfirmationCodeMailPayload[];
};

type HarnessOptions = Readonly<{
  authorized?: boolean;
  roleKey?: "PROJECT_ADMIN" | "MEMBER";
  authorizationProjectId?: string;
  repository?: MemoryInviteRepository;
  providerState?: MailProviderState;
}>;

function session(userId = "admin-1"): ProjectAuthorizationSession {
  return Object.freeze({
    applicationSessionId: "application-session-1",
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: new Date("2026-09-01T00:00:00.000Z"),
    absoluteExpiresAt: new Date("2026-09-02T00:00:00.000Z"),
  });
}

function createHarness({
  authorized = true,
  roleKey = "PROJECT_ADMIN",
  authorizationProjectId,
  repository: suppliedRepository,
  providerState: suppliedProviderState,
}: HarnessOptions = {}): Harness {
  const clock = createClock();
  const repository = suppliedRepository ?? new MemoryInviteRepository(clock);
  const providerState =
    suppliedProviderState ?? {
      sentKeys: new Set<string>(),
      confirmationDeliveries: [],
    };
  const audits: InviteAuditAppendInput[] = [];
  const mails: InviteMailPayload[] = [];
  const confirmationMails: InviteConfirmationCodeMailPayload[] = [];
  const deliveryAttempts: InviteMailDeliveryAttempt[] = [];
  const materials: Array<{ token: string; tokenHash: string }> = [];
  const authorizationCalls: ProjectAuthorizationRequest[] = [];
  let auditFailure = false;
  let mailFailure = false;
  let deliveryRecordFailure = false;

  const authorization = {
    authorize: async (
      input: ProjectAuthorizationRequest,
    ): Promise<ProjectAuthorizationDecision> => {
      authorizationCalls.push(input);
      if (!authorized) {
        return { outcome: PROJECT_AUTHORIZATION_DENIED_OUTCOME };
      }
      const projectContext = createProjectContext(
        authorizationProjectId ?? input.projectId,
      );
      return {
        outcome: PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
        projectContext,
        projectId: projectContext.projectId,
        userId: input.session.userId,
        roleKey,
        operationKey: "MEMBERSHIP_MANAGE",
        permissionVersion: 0,
      };
    },
  };

  const auditAppendPort: InviteAuditAppendPort = {
    append: async (
      _transaction: Prisma.TransactionClient,
      input: InviteAuditAppendInput,
    ) => {
      if (auditFailure) throw new Error("audit failure");
      audits.push(input);
      return {
        ...input,
        projectId: projectScopeWhere(input.projectContext).projectId,
        subjectKind: "INVITE" as const,
        subjectId: String(input.inviteId),
        sequence: BigInt(audits.length - 1),
      } as never;
    },
  };

  const tokenIssuer = {
    issue: () => {
      const number = materials.length + 1;
      const material = {
        token: `invite-token-${number}`,
        tokenHash: `opaque-hash-${number}`,
      };
      materials.push(material);
      return material;
    },
  };

  const transactionRunner: InviteTransactionRunner = async <T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> => {
    const snapshot = repository.snapshot();
    try {
      return await operation(repository.transactionClient);
    } catch (error: unknown) {
      repository.restore(snapshot);
      throw error;
    }
  };

  const mailAdapter = {
    send: async (
      input: InviteMailPayload,
      options: { idempotencyKey: string },
    ): Promise<void> => {
      if (mailFailure) throw new Error("mail failure includes invite-token");
      if (!providerState.sentKeys.has(options.idempotencyKey)) {
        providerState.sentKeys.add(options.idempotencyKey);
        mails.push(input);
      }
    },
    sendConfirmationCode: async (
      input: InviteConfirmationCodeMailPayload,
      options: { idempotencyKey: string },
    ): Promise<void> => {
      if (mailFailure) throw new Error("mail failure includes confirmation-code");
      if (!providerState.sentKeys.has(options.idempotencyKey)) {
        providerState.sentKeys.add(options.idempotencyKey);
        confirmationMails.push(input);
        providerState.confirmationDeliveries.push(input);
      }
    },
  };

  const service = new InviteLifecycle({} as PrismaClient, {
    authorization,
    auditAppendPort,
    inviteRepository: repository,
    mailAdapter,
    now: clock.now,
    tokenIssuer,
    transactionRepositoryFactory: () => repository,
    transactionRunner,
    mailDeliveryRecorder: {
      record: async (input: InviteMailDeliveryAttempt): Promise<void> => {
        if (deliveryRecordFailure) {
          throw new Error("delivery record failure includes transient material");
        }
        deliveryAttempts.push(input);
      },
    },
  });

  return {
    clock,
    repository,
    service,
    audits,
    mails,
    confirmationMails,
    deliveryAttempts,
    materials,
    authorizationCalls,
    providerState,
    setAuditFailure: (value) => {
      auditFailure = value;
    },
    setMailFailure: (value) => {
      mailFailure = value;
    },
    setDeliveryRecordFailure: (value) => {
      deliveryRecordFailure = value;
    },
  };
}

function projectContext(): ReturnType<typeof createProjectContext> {
  return createProjectContext("project-a");
}

async function seedInvite(
  harness: Harness,
  recipientEmail = "invitee@example.test",
): Promise<InviteRecord> {
  return harness.repository.issue({
    projectContext: projectContext(),
    issuedByUserId: "admin-1",
    recipientEmail,
    roleKey: "MEMBER",
    tokenHash: "a".repeat(64),
  });
}

function acceptedValue<T>(
  decision: InviteLifecycleDecision<T>,
): T {
  assert.equal(decision.outcome, "ACCEPTED");
  if (decision.outcome !== "ACCEPTED") {
    throw new Error("expected accepted decision");
  }
  return decision.value;
}

test("issue authorizes the current admin and keeps Project data and plaintext token out of the result and audit", async () => {
  const harness = createHarness();
  const result = await harness.service.issue({
    session: session(),
    projectId: "project-a",
    recipientEmail: " Invitee@Example.test ",
    roleKey: "MEMBER",
  });
  const view = acceptedValue(result);

  assert.equal(view.recipientEmail, "invitee@example.test");
  assert.equal(view.roleKey, "MEMBER");
  assert.equal(view.status, "PENDING");
  assert.equal(view.expiresAt.getTime() - harness.clock.now().getTime(), INVITE_TTL_MS);
  assert.equal("projectId" in view, false);
  assert.equal(JSON.stringify(view).includes("invite-token-1"), false);
  assert.equal(harness.authorizationCalls[0]?.operationKey, "MEMBERSHIP_MANAGE");
  assert.equal(harness.mails.length, 1);
  assert.deepEqual(Object.keys(harness.mails[0] ?? {}).sort(), [
    "inviteUrl",
    "recipientEmail",
    "token",
  ]);
  assert.equal(harness.mails[0]?.recipientEmail, "invitee@example.test");
  assert.equal(harness.mails[0]?.token, "invite-token-1");
  assert.equal(
    harness.mails[0]?.inviteUrl,
    `https://awop.app/invites/${view.inviteId}?token=invite-token-1`,
  );
  assert.equal("projectId" in (harness.mails[0] ?? {}), false);
  assert.equal(harness.audits[0]?.eventKind, "INVITE_ISSUED");
  assert.equal(JSON.stringify(harness.audits[0]).includes("invite-token-1"), false);
  assert.deepEqual(harness.deliveryAttempts[0], {
    inviteId: view.inviteId,
    kind: INVITE_MAIL_DELIVERY_INVITATION,
    status: INVITE_MAIL_DELIVERY_SENT,
  });
});

test("confirmation-code delivery exposes only the recipient and transient code", async () => {
  const harness = createHarness();
  const invite = await seedInvite(harness);
  await harness.service.sendConfirmationCode({
    projectContext: projectContext(),
    inviteId: invite.inviteId,
    confirmationCode: "abcd-efgh-jkmn",
  });

  assert.deepEqual(harness.confirmationMails[0], {
    recipientEmail: "invitee@example.test",
    confirmationCode: "ABCDEFGHJKMN",
  });
  assert.deepEqual(Object.keys(harness.confirmationMails[0] ?? {}).sort(), [
    "confirmationCode",
    "recipientEmail",
  ]);
  assert.equal("projectId" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal("inviteUrl" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal("token" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal(
    JSON.stringify(harness.deliveryAttempts).includes("ABCDEFGHJKMN"),
    false,
  );
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: invite.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
  assert.equal(harness.repository.rows.size, 1);
});

test("confirmation-code delivery rejects a destination that is not bound to the Invite", async () => {
  const harness = createHarness();
  const invite = await seedInvite(harness);

  await assert.rejects(
    () =>
      harness.service.sendConfirmationCode({
        projectContext: projectContext(),
        inviteId: invite.inviteId,
        recipientEmail: "attacker@example.test",
        confirmationCode: "abcd-efgh-jkmn",
      }),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      return true;
    },
  );
  assert.equal(harness.confirmationMails.length, 0);
  assert.equal(harness.deliveryAttempts.length, 0);
});

test("confirmation-code delivery failure is recorded and retry leaves Invite state unchanged", async () => {
  const harness = createHarness();
  const invite = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "invitee@example.test",
      roleKey: "MEMBER",
    }),
  );
  const codeInput = {
    projectContext: projectContext(),
    inviteId: invite.inviteId,
    recipientEmail: invite.recipientEmail,
    confirmationCode: "0123-4567-89AB",
  };

  harness.setMailFailure(true);
  await assert.rejects(
    () => harness.service.sendConfirmationCode(codeInput),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /0123456789AB/u);
      return true;
    },
  );
  assert.deepEqual(harness.deliveryAttempts.slice(1), [
    {
      inviteId: invite.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_FAILED,
    },
  ]);
  assert.equal(harness.repository.get(invite.inviteId)?.status, "PENDING");
  assert.equal(harness.repository.get(invite.inviteId)?.version, 0);

  harness.setMailFailure(false);
  await harness.service.sendConfirmationCode(codeInput);
  assert.deepEqual(harness.deliveryAttempts.slice(1), [
    {
      inviteId: invite.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_FAILED,
    },
    {
      inviteId: invite.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
  assert.equal(harness.confirmationMails[0]?.confirmationCode, "0123456789AB");
  assert.equal(harness.repository.get(invite.inviteId)?.status, "PENDING");
  assert.equal(harness.repository.get(invite.inviteId)?.version, 0);
});

test("delivery record failure is surfaced and a restarted lifecycle retries recording without duplicate provider delivery", async () => {
  const providerState: MailProviderState = {
    sentKeys: new Set<string>(),
    confirmationDeliveries: [],
  };
  const harness = createHarness({ providerState });
  const invite = await seedInvite(harness);
  const codeInput = {
    projectContext: projectContext(),
    inviteId: invite.inviteId,
    recipientEmail: invite.recipientEmail,
    confirmationCode: "0123-4567-89AB",
  };

  harness.setDeliveryRecordFailure(true);
  await assert.rejects(
    () => harness.service.sendConfirmationCode(codeInput),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /0123456789AB/u);
      return true;
    },
  );
  assert.equal(harness.confirmationMails.length, 1);
  assert.deepEqual(harness.deliveryAttempts, []);

  const restarted = createHarness({
    providerState,
    repository: harness.repository,
  });
  await restarted.service.sendConfirmationCode(codeInput);
  assert.equal(providerState.confirmationDeliveries.length, 1);
  assert.deepEqual(restarted.deliveryAttempts, [
    {
      inviteId: invite.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
});

test("stable provider idempotency prevents duplicate delivery across lifecycle instances", async () => {
  const providerState: MailProviderState = {
    sentKeys: new Set<string>(),
    confirmationDeliveries: [],
  };
  const first = createHarness({ providerState });
  const invite = await seedInvite(first);
  const input = {
    projectContext: projectContext(),
    inviteId: invite.inviteId,
    recipientEmail: invite.recipientEmail,
    confirmationCode: "0123-4567-89AB",
  };
  const second = createHarness({
    providerState,
    repository: first.repository,
  });
  const third = createHarness({
    providerState,
    repository: first.repository,
  });

  await Promise.all([
    first.service.sendConfirmationCode(input),
    second.service.sendConfirmationCode(input),
    third.service.sendConfirmationCode(input),
  ]);
  await second.service.sendConfirmationCode(input);

  assert.equal(providerState.confirmationDeliveries.length, 1);
  assert.deepEqual(providerState.confirmationDeliveries[0], {
    recipientEmail: "invitee@example.test",
    confirmationCode: "0123456789AB",
  });
});

test("mail delivery cannot be constructed without a delivery recorder", () => {
  const optionsWithoutRecorder: Omit<
    InviteLifecycleOptions,
    "mailDeliveryRecorder"
  > = {
    auditAppendPort: {
      append: async () => undefined as never,
    },
    mailAdapter: {
      send: async () => undefined,
    },
    tokenIssuer: {
      issue: async () => ({
        token: "transient-token",
        tokenHash: "opaque-hash",
      }),
    },
  };

  assert.throws(
    () =>
      new InviteLifecycle(
        {} as PrismaClient,
        optionsWithoutRecorder as InviteLifecycleOptions,
      ),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
      );
      return true;
    },
  );
});

test("invitation mail failure is recorded after Invite commit and reissue records a separate delivery", async () => {
  const harness = createHarness();
  harness.setMailFailure(true);

  await assert.rejects(
    () =>
      harness.service.issue({
        session: session(),
        projectId: "project-a",
        recipientEmail: "invitee@example.test",
        roleKey: "MEMBER",
      }),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /invite-token-1/u);
      return true;
    },
  );
  assert.equal(harness.repository.get("invite-1")?.status, "PENDING");
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: "invite-1",
      kind: INVITE_MAIL_DELIVERY_INVITATION,
      status: INVITE_MAIL_DELIVERY_FAILED,
    },
  ]);

  harness.setMailFailure(false);
  const replacement = acceptedValue(
    await harness.service.reissue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "invitee@example.test",
      roleKey: "MEMBER",
    }),
  );
  assert.equal(harness.repository.get("invite-1")?.status, "REVOKED");
  assert.equal(harness.repository.get(replacement.inviteId)?.status, "PENDING");
  assert.deepEqual(harness.deliveryAttempts.slice(1), [
    {
      inviteId: replacement.inviteId,
      kind: INVITE_MAIL_DELIVERY_INVITATION,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
});

test("non-admin, non-member, revoked-session, and cross-project authorization denials have no side effect", async () => {
  const cases = [
    { authorized: true, roleKey: "MEMBER" as const },
    { authorized: false, roleKey: "PROJECT_ADMIN" as const },
    {
      authorized: true,
      roleKey: "PROJECT_ADMIN" as const,
      authorizationProjectId: "project-b",
    },
  ];
  for (const options of cases) {
    const harness = createHarness(options);
    const result = await harness.service.issue({
      session: session("caller-1"),
      projectId: "project-a",
      recipientEmail: "invitee@example.test",
      roleKey: "VIEWER",
    });
    assert.deepEqual(result, { outcome: "DENIED" });
    assert.equal(harness.repository.rows.size, 0);
    assert.equal(harness.materials.length, 0);
    assert.equal(harness.mails.length, 0);
    assert.equal(harness.audits.length, 0);
  }
});

test("unknown role is rejected before authorization or persistence", async () => {
  const harness = createHarness();
  await assert.rejects(
    () =>
      harness.service.issue({
        session: session(),
        projectId: "project-a",
        recipientEmail: "invitee@example.test",
        roleKey: "UNKNOWN",
      }),
    (error: unknown) => {
      assert.equal((error as { code?: unknown }).code, INVITE_LIFECYCLE_INPUT_INVALID_CODE);
      assert.doesNotMatch(String((error as Error).message), /UNKNOWN/u);
      return true;
    },
  );
  assert.equal(harness.authorizationCalls.length, 0);
  assert.equal(harness.repository.rows.size, 0);
  assert.equal(harness.materials.length, 0);
});

test("reissue invalidates the old pending Invite, and the old token cannot transition", async () => {
  const harness = createHarness();
  const first = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "invitee@example.test",
      roleKey: "MEMBER",
    }),
  );
  const replacement = acceptedValue(
    await harness.service.reissue({
      session: session(),
      projectId: "project-a",
      recipientEmail: " INVITEE@example.test ",
      roleKey: "VIEWER",
    }),
  );
  const oldRecord = harness.repository.get(first.inviteId);
  const replacementRecord = harness.repository.get(replacement.inviteId);

  assert.ok(oldRecord);
  assert.ok(replacementRecord);
  assert.equal(oldRecord.status, "REVOKED");
  assert.equal(oldRecord.version, 1);
  assert.equal(replacementRecord.status, "PENDING");
  assert.equal(replacementRecord.roleKey, "VIEWER");
  assert.notEqual(first.inviteId, replacement.inviteId);
  assert.equal(
    await harness.repository.accept({
      projectContext: createProjectContext("project-a"),
      inviteId: first.inviteId,
      expectedVersion: 1,
      tokenHash: harness.materials[0]?.tokenHash,
    }),
    null,
  );
  assert.deepEqual(
    harness.audits.map((audit) => audit.eventKind),
    ["INVITE_ISSUED", "INVITE_REISSUED"],
  );
  assert.equal(harness.mails[1]?.token, "invite-token-2");
});

test("revoke and decline only transition PENDING Invites, while terminal states reject replay", async () => {
  const harness = createHarness();
  const revoked = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "revoked@example.test",
      roleKey: "MEMBER",
    }),
  );
  const revokedResult = await harness.service.revoke({
    session: session(),
    projectId: "project-a",
    inviteId: revoked.inviteId,
    expectedVersion: 0,
  });
  assert.equal(acceptedValue(revokedResult).status, "REVOKED");

  const declined = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "declined@example.test",
      roleKey: "MEMBER",
    }),
  );
  const declinedResult = await harness.service.decline({
    inviteId: declined.inviteId,
    tokenHash: harness.materials[1]?.tokenHash,
    expectedVersion: 0,
    actorId: "invitee-user-1",
    restoreGeneration: 0,
  });
  assert.equal(acceptedValue(declinedResult).status, "DECLINED");
  assert.equal(harness.audits.at(-1)?.eventKind, "INVITE_DECLINED");
  assert.equal(harness.audits.at(-1)?.actorKind, "USER");

  assert.deepEqual(
    await harness.service.decline({
      inviteId: declined.inviteId,
      tokenHash: harness.materials[1]?.tokenHash,
      expectedVersion: 1,
    }),
    { outcome: "DENIED" },
  );
  assert.equal(harness.audits.filter((audit) => audit.eventKind === "INVITE_DECLINED").length, 1);

  const accepted = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "accepted@example.test",
      roleKey: "MEMBER",
    }),
  );
  const acceptedRecord = await harness.repository.accept({
    projectContext: createProjectContext("project-a"),
    inviteId: accepted.inviteId,
    expectedVersion: 0,
    tokenHash: harness.materials[2]?.tokenHash,
  });
  assert.equal(acceptedRecord?.status, "ACCEPTED");
  assert.equal(
    (await harness.service.readByTokenHash({
      tokenHash: harness.materials[2]?.tokenHash,
    }))?.status,
    "ACCEPTED",
  );
});

test("expiry uses just-before, equal, and just-after boundaries and terminal Invites cannot be accepted", async () => {
  const harness = createHarness();
  const justBefore = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "before@example.test",
      roleKey: "MEMBER",
    }),
  );
  harness.clock.advance(INVITE_TTL_MS - 1);
  assert.deepEqual(
    await harness.service.expire({
      projectContext: createProjectContext("project-a"),
      inviteId: justBefore.inviteId,
      expectedVersion: 0,
    }),
    { outcome: "DENIED" },
  );
  harness.clock.advance(1);
  const expired = acceptedValue(
    await harness.service.expire({
      projectContext: createProjectContext("project-a"),
      inviteId: justBefore.inviteId,
      expectedVersion: 0,
    }),
  );
  assert.equal(expired.status, "EXPIRED");
  assert.equal(
    await harness.repository.accept({
      projectContext: createProjectContext("project-a"),
      inviteId: justBefore.inviteId,
      expectedVersion: 1,
      tokenHash: harness.materials[0]?.tokenHash,
    }),
    null,
  );

  const justAfter = acceptedValue(
    await harness.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "after@example.test",
      roleKey: "MEMBER",
    }),
  );
  harness.clock.advance(INVITE_TTL_MS + 1);
  assert.equal(
    acceptedValue(
      await harness.service.expire({
        projectContext: createProjectContext("project-a"),
        inviteId: justAfter.inviteId,
        expectedVersion: 0,
      }),
    ).status,
    "EXPIRED",
  );
});

test("Audit Append failure rolls back issue and reissue without mail delivery", async () => {
  const harness = createHarness();
  harness.setAuditFailure(true);
  await assert.rejects(
    () =>
      harness.service.issue({
        session: session(),
        projectId: "project-a",
        recipientEmail: "rollback@example.test",
        roleKey: "MEMBER",
      }),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_AUDIT_APPEND_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /invite-token|project-name/u);
      return true;
    },
  );
  assert.equal(harness.repository.rows.size, 0);
  assert.equal(harness.mails.length, 0);

  const working = createHarness();
  const original = acceptedValue(
    await working.service.issue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "reissue-rollback@example.test",
      roleKey: "MEMBER",
    }),
  );
  working.setAuditFailure(true);
  await assert.rejects(() =>
    working.service.reissue({
      session: session(),
      projectId: "project-a",
      recipientEmail: "reissue-rollback@example.test",
      roleKey: "VIEWER",
    }),
  );
  assert.equal(working.repository.rows.size, 1);
  assert.equal(working.repository.get(original.inviteId)?.status, "PENDING");
  assert.equal(working.mails.length, 1);
});

test("untrusted Project context is rejected for expiry without a persistence call", async () => {
  const harness = createHarness();
  await assert.rejects(
    () =>
      harness.service.expire({
        projectContext: { projectId: "project-a" },
        inviteId: "invite-1",
        expectedVersion: 0,
      }),
    (error: unknown) => {
      assert.equal((error as { code?: unknown }).code, INVITE_LIFECYCLE_INPUT_INVALID_CODE);
      return true;
    },
  );
  assert.equal(harness.repository.rows.size, 0);
});

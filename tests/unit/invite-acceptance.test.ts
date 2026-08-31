import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import type {
  ConfirmationCodeVerificationDecision,
  ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import {
  InviteAcceptance,
  InviteAcceptanceError,
  INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE,
  INVITE_ACCEPTANCE_CONFLICT_CODE,
  type InviteAcceptanceInput,
  type InviteAcceptanceMembershipPort,
  type InviteAcceptanceIssuerAuthorizationPort,
  type InviteAcceptanceTransactionRunner,
} from "@/src/control-server/invite/invite-acceptance.js";
import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type {
  InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";
import type {
  InviteAuditAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import type { AuditEventRecord } from "@/src/control-server/audit/audit-event-contract.js";
import type {
  InviteRecord,
} from "@/src/control-server/invite/invite-contract.js";
import type {
  MembershipCreateInput,
  MembershipRecord,
} from "@/src/control-server/persistence/membership-repository.js";

const fixedNow = new Date("2026-08-31T00:00:00.000Z");
const projectContext = createProjectContext("project-a");

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function inviteRecord(
  overrides: Partial<InviteRecord> = {},
): InviteRecord {
  return Object.freeze({
    inviteId: "invite-1",
    projectId: "project-a",
    recipientEmail: "invitee@example.test",
    roleKey: "MEMBER",
    issuedByUserId: "admin-1",
    tokenHash: "hash-1",
    status: "PENDING",
    issuedAt: new Date("2026-08-30T00:00:00.000Z"),
    expiresAt: new Date("2026-09-06T00:00:00.000Z"),
    version: 0,
    createdAt: new Date("2026-08-30T00:00:00.000Z"),
    updatedAt: new Date("2026-08-30T00:00:00.000Z"),
    ...overrides,
  });
}

function session(userId = "user-1") {
  return {
    applicationSessionId: "application-session-1",
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: new Date("2026-09-01T00:00:00.000Z"),
    absoluteExpiresAt: new Date("2026-09-02T00:00:00.000Z"),
  };
}

function acceptedMembership(
  overrides: Partial<MembershipRecord> = {},
): MembershipRecord {
  return Object.freeze({
    projectId: "project-a",
    userId: "user-1",
    roleKey: "MEMBER",
    status: "ACTIVE",
    joinedAt: cloneDate(fixedNow),
    leftAt: null,
    changedByUserId: "user-1",
    version: 0,
    createdAt: cloneDate(fixedNow),
    updatedAt: cloneDate(fixedNow),
    ...overrides,
  });
}

class MemoryInviteRepository implements InviteRepositoryPort {
  record: InviteRecord;
  readonly transactions: unknown[] = [];

  constructor(record: InviteRecord = inviteRecord()) {
    this.record = record;
  }

  async issue(): Promise<InviteRecord> {
    throw new Error("unsupported");
  }

  async create(): Promise<InviteRecord> {
    throw new Error("unsupported");
  }

  async read(): Promise<InviteRecord | null> {
    return this.record.projectId === projectContext.projectId
      ? inviteRecord(this.record)
      : null;
  }

  async findByTokenHash(): Promise<InviteRecord | null> {
    throw new Error("unsupported");
  }

  async accept(input: Parameters<InviteRepositoryPort["accept"]>[0]): Promise<InviteRecord | null> {
    if (
      this.record.status !== "PENDING" ||
      this.record.version !== input.expectedVersion ||
      this.record.tokenHash !== input.tokenHash ||
      fixedNow.getTime() >= this.record.expiresAt.getTime()
    ) {
      return null;
    }
    this.record = inviteRecord({
      ...this.record,
      status: "ACCEPTED",
      version: this.record.version + 1,
      updatedAt: cloneDate(fixedNow),
    });
    return inviteRecord(this.record);
  }

  async decline(): Promise<InviteRecord | null> {
    throw new Error("unsupported");
  }

  async revoke(): Promise<InviteRecord | null> {
    throw new Error("unsupported");
  }

  async expire(): Promise<InviteRecord | null> {
    throw new Error("unsupported");
  }
}

class RecordingVerificationPort {
  readonly calls: Array<{
    transaction: Prisma.TransactionClient;
    input: ConfirmationCodeVerificationInput;
  }> = [];
  result: ConfirmationCodeVerificationDecision = {
    outcome: "CONSUMED",
    projectContext,
    inviteId: "invite-1",
    userId: "user-1",
    restoreGeneration: 0n,
    generation: 1,
  };

  async verify(
    transaction: Prisma.TransactionClient,
    input: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeVerificationDecision> {
    this.calls.push({ transaction, input });
    return this.result;
  }
}

class RecordingMembershipPort implements InviteAcceptanceMembershipPort {
  readonly calls: Array<{
    transaction: Prisma.TransactionClient;
    input: MembershipCreateInput;
  }> = [];
  result = acceptedMembership();

  async create(
    transaction: Prisma.TransactionClient,
    input: MembershipCreateInput,
  ): Promise<MembershipRecord> {
    this.calls.push({ transaction, input });
    return this.result;
  }
}

class RecordingIssuerAuthorizationPort
  implements InviteAcceptanceIssuerAuthorizationPort
{
  readonly calls: Array<{
    transaction: Prisma.TransactionClient;
    projectContext: ProjectContext;
    userId: string;
  }> = [];
  allowed = true;

  async isCurrentProjectAdmin(
    transaction: Prisma.TransactionClient,
    input: { projectContext: ProjectContext; userId: string },
  ): Promise<boolean> {
    this.calls.push({ transaction, ...input });
    return this.allowed;
  }
}

class RecordingAuditPort {
  readonly calls: Array<{
    transaction: Prisma.TransactionClient;
    input: InviteAuditAppendInput;
  }> = [];
  fails = false;

  async append(
    transaction: Prisma.TransactionClient,
    input: InviteAuditAppendInput,
  ): Promise<AuditEventRecord> {
    if (this.fails) throw new Error("audit failure contains secret-code");
    this.calls.push({ transaction, input });
    return {} as AuditEventRecord;
  }
}

function fakeTransaction(): Prisma.TransactionClient {
  return { membership: {} } as Prisma.TransactionClient;
}

function createHarness(overrides: {
  record?: InviteRecord;
  verification?: RecordingVerificationPort;
  membership?: RecordingMembershipPort;
  issuer?: RecordingIssuerAuthorizationPort;
  audit?: RecordingAuditPort;
  runner?: InviteAcceptanceTransactionRunner;
} = {}) {
  const repository = new MemoryInviteRepository(overrides.record);
  const verification = overrides.verification ?? new RecordingVerificationPort();
  const membership = overrides.membership ?? new RecordingMembershipPort();
  const issuer = overrides.issuer ?? new RecordingIssuerAuthorizationPort();
  const audit = overrides.audit ?? new RecordingAuditPort();
  const transaction = fakeTransaction();
  const repositoryTransactions: Prisma.TransactionClient[] = [];
  const runnerOptions: Array<
    Readonly<{
      isolationLevel?: Prisma.TransactionIsolationLevel;
    }> | undefined
  > = [];
  const runner =
    overrides.runner ??
    (async <T>(
      operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      options?: Readonly<{
        isolationLevel?: Prisma.TransactionIsolationLevel;
      }>,
    ): Promise<T> => {
      runnerOptions.push(options);
      const snapshot = repository.record;
      try {
        return await operation(transaction);
      } catch (error: unknown) {
        repository.record = snapshot;
        throw error;
      }
    });
  const service = new InviteAcceptance({} as PrismaClient, {
    confirmationCodeVerificationPort: verification,
    membershipPort: membership,
    auditAppendPort: audit,
    issuerAuthorizationPort: issuer,
    repositoryFactory: (boundTransaction) => {
      repositoryTransactions.push(boundTransaction);
      return repository;
    },
    transactionRunner: runner,
    now: () => cloneDate(fixedNow),
  });
  return {
    service,
    repository,
    verification,
    membership,
    issuer,
    audit,
    transaction,
    repositoryTransactions,
    runnerOptions,
  };
}

function acceptanceInput(overrides: Partial<InviteAcceptanceInput> = {}): InviteAcceptanceInput {
  return {
    projectContext,
    inviteId: "invite-1",
    tokenHash: "hash-1",
    session: session(),
    code: "ABCD-1234-5678",
    ...overrides,
  };
}

test("accepts once and passes one transaction to verification, Invite, Membership, and Audit", async () => {
  const harness = createHarness();
  const result = await harness.service.accept(acceptanceInput());

  assert.deepEqual(result, {
    outcome: "ACCEPTED",
    value: {
      inviteId: "invite-1",
      projectId: "project-a",
      userId: "user-1",
      roleKey: "MEMBER",
      membershipStatus: "ACTIVE",
      confirmationGeneration: 1,
    },
  });
  assert.equal(harness.repository.record.status, "ACCEPTED");
  assert.equal(harness.membership.calls.length, 1);
  assert.equal(harness.repositoryTransactions[0], harness.transaction);
  assert.deepEqual(harness.runnerOptions, [{ isolationLevel: "Serializable" }]);
  assert.equal(harness.verification.calls[0]?.transaction, harness.transaction);
  assert.equal(harness.membership.calls[0]?.transaction, harness.transaction);
  assert.equal(harness.audit.calls[0]?.transaction, harness.transaction);
  assert.equal(harness.issuer.calls.length, 2);
  assert.equal(harness.issuer.calls[0]?.userId, "admin-1");
  assert.equal(harness.membership.calls[0]?.input.userId, "user-1");
  assert.equal(harness.membership.calls[0]?.input.roleKey, "MEMBER");
  assert.equal(harness.audit.calls[0]?.input.eventKind, "INVITE_ACCEPTED");
  assert.equal(JSON.stringify(harness.audit.calls[0]?.input).includes("ABCD-1234-5678"), false);
  assert.equal(JSON.stringify(result).includes("ABCD-1234-5678"), false);
});

test("rechecks state, expiry, token digest, and issuer Admin before consuming the Code", async () => {
  const cases: InviteRecord[] = [
    inviteRecord({ status: "ACCEPTED" }),
    inviteRecord({ expiresAt: cloneDate(fixedNow) }),
    inviteRecord({ tokenHash: "old-hash" }),
  ];

  for (const record of cases) {
    const harness = createHarness({ record });
    const result = await harness.service.accept(acceptanceInput());
    assert.deepEqual(result, { outcome: "DENIED" });
    assert.equal(harness.verification.calls.length, 0);
    assert.equal(harness.membership.calls.length, 0);
    assert.equal(harness.audit.calls.length, 0);
  }

  const issuer = new RecordingIssuerAuthorizationPort();
  issuer.allowed = false;
  const harness = createHarness({ issuer });
  assert.deepEqual(
    await harness.service.accept(acceptanceInput()),
    { outcome: "DENIED" },
  );
  assert.equal(harness.verification.calls.length, 0);
  assert.equal(harness.membership.calls.length, 0);

  const expiredSessionHarness = createHarness({
    record: inviteRecord(),
  });
  const expiredSessionInput = acceptanceInput({
    session: {
      ...session(),
      idleExpiresAt: cloneDate(fixedNow),
    },
  });
  assert.deepEqual(
    await expiredSessionHarness.service.accept(expiredSessionInput),
    { outcome: "DENIED" },
  );
  assert.equal(expiredSessionHarness.verification.calls.length, 0);
  assert.equal(expiredSessionHarness.membership.calls.length, 0);
});

test("does not accept on Identity mismatch or Code failure", async () => {
  const mismatchVerification = new RecordingVerificationPort();
  mismatchVerification.result = {
    outcome: "CONSUMED",
    projectContext,
    inviteId: "invite-1",
    userId: "another-user",
    restoreGeneration: 0n,
    generation: 1,
  };
  const mismatchHarness = createHarness({ verification: mismatchVerification });
  await assert.rejects(
    () => mismatchHarness.service.accept(acceptanceInput()),
    (error: unknown) => {
      assert.ok(error instanceof InviteAcceptanceError);
      assert.equal(error.code, "INVITE_ACCEPTANCE_INVARIANT_VIOLATION");
      assert.equal(error.message.includes("another-user"), false);
      return true;
    },
  );
  assert.equal(mismatchHarness.repository.record.status, "PENDING");
  assert.equal(mismatchHarness.membership.calls.length, 0);
  assert.equal(mismatchHarness.audit.calls.length, 0);

  const verification = new RecordingVerificationPort();
  const harness = createHarness({ verification });

  verification.result = { outcome: "REJECTED" };
  assert.deepEqual(
    await harness.service.accept(acceptanceInput()),
    { outcome: "DENIED" },
  );
  assert.equal(harness.repository.record.status, "PENDING");
  assert.equal(harness.membership.calls.length, 0);

  verification.result = { outcome: "EXHAUSTED" };
  assert.deepEqual(
    await harness.service.accept(acceptanceInput()),
    { outcome: "DENIED" },
  );
  assert.equal(harness.repository.record.status, "PENDING");
  assert.equal(harness.membership.calls.length, 0);
});

test("rolls back the Invite when Membership creation or acceptance Audit fails", async () => {
  const membership = new RecordingMembershipPort();
  membership.create = async () => {
    throw new Error("membership failure contains project-data");
  };
  const membershipHarness = createHarness({ membership });
  await assert.rejects(
    () => membershipHarness.service.accept(acceptanceInput()),
    (error: unknown) => {
      assert.ok(error instanceof InviteAcceptanceError);
      assert.equal(error.code, "INVITE_ACCEPTANCE_MEMBERSHIP_FAILED");
      assert.equal(error.message.includes("project-data"), false);
      return true;
    },
  );
  assert.equal(membershipHarness.repository.record.status, "PENDING");

  const audit = new RecordingAuditPort();
  audit.fails = true;
  const auditHarness = createHarness({ audit });
  await assert.rejects(
    () => auditHarness.service.accept(acceptanceInput()),
    (error: unknown) => {
      assert.ok(error instanceof InviteAcceptanceError);
      assert.equal(error.code, INVITE_ACCEPTANCE_AUDIT_APPEND_FAILED_CODE);
      assert.equal(error.message.includes("secret-code"), false);
      return true;
    },
  );
  assert.equal(auditHarness.repository.record.status, "PENDING");
});

test("concurrent attempts have one winning conditional Invite transition", async () => {
  const harness = createHarness({
    runner: async <T>(
      operation: (transaction: Prisma.TransactionClient) => Promise<T>,
    ): Promise<T> => operation(harness.transaction),
  });
  const results = await Promise.allSettled([
    harness.service.accept(acceptanceInput()),
    harness.service.accept(acceptanceInput()),
  ]);

  assert.equal(
    results.filter(
      (result) => result.status === "fulfilled" && result.value.outcome === "ACCEPTED",
    ).length,
    1,
  );
  const conflicts = results.filter((result) => result.status === "rejected");
  assert.equal(conflicts.length, 1);
  assert.ok(conflicts[0]?.reason instanceof InviteAcceptanceError);
  assert.equal(conflicts[0]?.reason.code, INVITE_ACCEPTANCE_CONFLICT_CODE);
  assert.equal(harness.membership.calls.length, 1);
  assert.equal(harness.audit.calls.length, 1);
});

test("maps a Serializable conflict to a safe error and never exposes raw dependency details", async () => {
  const runner: InviteAcceptanceTransactionRunner = async () => {
    throw { code: "P2034", detail: "token-value" };
  };
  const harness = createHarness({ runner });
  await assert.rejects(
    () => harness.service.accept(acceptanceInput()),
    (error: unknown) => {
      assert.ok(error instanceof InviteAcceptanceError);
      assert.equal(error.code, INVITE_ACCEPTANCE_CONFLICT_CODE);
      assert.equal(error.message.includes("token-value"), false);
      return true;
    },
  );
});

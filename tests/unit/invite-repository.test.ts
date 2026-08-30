import assert from "node:assert/strict";
import test from "node:test";
import type {
  Invite as PrismaInvite,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  INVITE_STATUSES,
  INVITE_TTL_MS,
  canTransitionInviteStatus,
  type InviteIssueInput,
} from "@/src/control-server/invite/invite-contract.js";
import {
  createInviteRepository,
  createTransactionBoundInviteRepository,
  InviteRepositoryError,
  INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE,
  INVITE_REPOSITORY_INPUT_INVALID_CODE,
  INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  type InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

type InviteWhere = Readonly<{
  projectId?: string;
  inviteId?: string;
  tokenHash?: string;
  status?: string;
  version?: number;
  expiresAt?: Readonly<{
    gt?: Date;
    lte?: Date;
  }>;
  projectId_inviteId?: Readonly<{
    projectId: string;
    inviteId: string;
  }>;
}>;

type InviteUpdate = Readonly<{
  status?: string;
  version?: Readonly<{ increment: number }>;
  updatedAt?: Date;
}>;

class MemoryInviteClient {
  readonly rows = new Map<string, PrismaInvite>();
  readonly createCalls: Array<
    Readonly<{ data: Prisma.InviteUncheckedCreateInput }>
  > = [];
  readonly updateCalls: Array<
    Readonly<{ where: InviteWhere; data: InviteUpdate }>
  > = [];
  lastTransactionIsolation: Prisma.TransactionIsolationLevel | undefined;
  lastTransaction: unknown;
  transactionCalls = 0;
  transactionFailure: unknown;

  readonly invite = {
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.InviteUncheckedCreateInput;
    }>): Promise<PrismaInvite> => {
      this.createCalls.push({ data });
      const issuedAt = toDate(data.issuedAt);
      const row: PrismaInvite = {
        inviteId: data.inviteId,
        projectId: data.projectId,
        recipientEmail: data.recipientEmail,
        roleKey: data.roleKey,
        issuedByUserId: data.issuedByUserId,
        tokenHash: data.tokenHash,
        status: data.status,
        issuedAt,
        expiresAt: toDate(data.expiresAt),
        version: data.version ?? 0,
        createdAt: data.createdAt === undefined ? cloneDate(issuedAt) : toDate(data.createdAt),
        updatedAt: data.updatedAt === undefined ? cloneDate(issuedAt) : toDate(data.updatedAt),
      };
      this.rows.set(row.inviteId, row);
      return this.cloneRow(row);
    },
    findUnique: async ({
      where,
    }: Readonly<{
      where: InviteWhere;
    }>): Promise<PrismaInvite | null> => {
      const row = Array.from(this.rows.values()).find((candidate) =>
        this.matches(candidate, where),
      );
      return row === undefined ? null : this.cloneRow(row);
    },
    updateMany: async ({
      where,
      data,
    }: Readonly<{
      where: InviteWhere;
      data: InviteUpdate;
    }>): Promise<{ count: number }> => {
      this.updateCalls.push({ where, data });
      const row = Array.from(this.rows.values()).find((candidate) =>
        this.matches(candidate, where),
      );
      if (row === undefined) {
        return { count: 0 };
      }
      if (data.status !== undefined) row.status = data.status;
      if (data.version !== undefined) row.version += data.version.increment;
      if (data.updatedAt !== undefined) row.updatedAt = cloneDate(data.updatedAt);
      return { count: 1 };
    },
  };

  async $transaction<T>(
    callback: (transaction: this) => Promise<T>,
    options?: Readonly<{
      isolationLevel?: Prisma.TransactionIsolationLevel;
    }>,
  ): Promise<T> {
    this.transactionCalls += 1;
    this.lastTransactionIsolation = options?.isolationLevel;
    if (this.transactionFailure !== undefined) {
      throw this.transactionFailure;
    }
    this.lastTransaction = this;
    const snapshot = new Map<string, PrismaInvite>();
    for (const [key, row] of this.rows) {
      snapshot.set(key, this.cloneRow(row));
    }
    try {
      return await callback(this);
    } catch (error: unknown) {
      this.rows.clear();
      for (const [key, row] of snapshot) {
        this.rows.set(key, row);
      }
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }

  getRow(inviteId: string): PrismaInvite | undefined {
    const row = this.rows.get(inviteId);
    return row === undefined ? undefined : this.cloneRow(row);
  }

  mutateRow(
    inviteId: string,
    mutation: (row: PrismaInvite) => void,
  ): void {
    const row = this.rows.get(inviteId);
    assert.ok(row);
    mutation(row);
  }

  private matches(row: PrismaInvite, where: InviteWhere): boolean {
    if (
      where.projectId_inviteId !== undefined &&
      (row.projectId !== where.projectId_inviteId.projectId ||
        row.inviteId !== where.projectId_inviteId.inviteId)
    ) {
      return false;
    }
    if (where.projectId !== undefined && row.projectId !== where.projectId) {
      return false;
    }
    if (where.inviteId !== undefined && row.inviteId !== where.inviteId) {
      return false;
    }
    if (where.tokenHash !== undefined && row.tokenHash !== where.tokenHash) {
      return false;
    }
    if (where.status !== undefined && row.status !== where.status) {
      return false;
    }
    if (where.version !== undefined && row.version !== where.version) {
      return false;
    }
    const expiry = where.expiresAt;
    if (expiry?.gt !== undefined && row.expiresAt.getTime() <= expiry.gt.getTime()) {
      return false;
    }
    if (expiry?.lte !== undefined && row.expiresAt.getTime() > expiry.lte.getTime()) {
      return false;
    }
    return true;
  }

  private cloneRow(row: PrismaInvite): PrismaInvite {
    return {
      ...row,
      issuedAt: cloneDate(row.issuedAt),
      expiresAt: cloneDate(row.expiresAt),
      createdAt: cloneDate(row.createdAt),
      updatedAt: cloneDate(row.updatedAt),
    };
  }
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? cloneDate(value) : new Date(value);
}

function createClock(): {
  now: () => Date;
  advance: (milliseconds: number) => void;
} {
  let timestamp = Date.parse("2026-08-30T00:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function issueInput(
  projectContext: unknown,
  value: Readonly<{
    issuedByUserId?: unknown;
    recipientEmail?: unknown;
    roleKey?: unknown;
    tokenHash?: unknown;
  }> = {},
): InviteIssueInput {
  return {
    projectContext,
    issuedByUserId: value.issuedByUserId ?? "issuer-1",
    recipientEmail: value.recipientEmail ?? "Invitee@Example.test",
    roleKey: value.roleKey ?? "MEMBER",
    tokenHash: value.tokenHash ?? "opaque-hash-1",
  };
}

function repository(
  client: MemoryInviteClient,
  clock: ReturnType<typeof createClock>,
): InviteRepositoryPort {
  return createInviteRepository(client.asPrismaClient(), { now: clock.now });
}

function repositoryError(
  code: string,
  field?: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof InviteRepositoryError);
    assert.equal(error.code, code);
    if (field === undefined) {
      assert.equal(error.field, undefined);
    } else {
      assert.equal(error.field, field);
    }
    assert.doesNotMatch(error.message, /invite-token|project-secret|UNKNOWN/u);
    return true;
  };
}

test("Invite issue stores a normalized destination and hash-only seven-day record", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const projectContext = createProjectContext("project-a");
  const digest = "opaque-hash-1";
  const invite = await repository(client, clock).issue(
    issueInput(projectContext, {
      recipientEmail: "  Invitee@Example.test  ",
      tokenHash: digest,
    }),
  );

  const stored = client.getRow(invite.inviteId);
  assert.ok(stored);
  assert.equal(stored.projectId, "project-a");
  assert.equal(stored.issuedByUserId, "issuer-1");
  assert.equal(stored.recipientEmail, "invitee@example.test");
  assert.equal(stored.roleKey, "MEMBER");
  assert.equal(stored.status, "PENDING");
  assert.equal(stored.version, 0);
  assert.equal(stored.tokenHash, digest);
  assert.equal(stored.expiresAt.getTime() - stored.issuedAt.getTime(), INVITE_TTL_MS);
  assert.equal("token" in stored, false);
  assert.equal(JSON.stringify(stored).includes("invite-token-1"), false);
  assert.equal(client.createCalls.length, 1);
  assert.equal(client.createCalls[0]?.data.tokenHash, digest);
  assert.equal(client.createCalls[0]?.data.status, "PENDING");
});

test("Invite status catalog is finite and only PENDING can transition to a terminal state", () => {
  assert.deepEqual(INVITE_STATUSES, [
    "PENDING",
    "ACCEPTED",
    "DECLINED",
    "REVOKED",
    "EXPIRED",
  ]);
  assert.equal(canTransitionInviteStatus("PENDING", "ACCEPTED"), true);
  assert.equal(canTransitionInviteStatus("PENDING", "DECLINED"), true);
  assert.equal(canTransitionInviteStatus("PENDING", "REVOKED"), true);
  assert.equal(canTransitionInviteStatus("PENDING", "EXPIRED"), true);
  for (const status of INVITE_STATUSES) {
    assert.equal(canTransitionInviteStatus(status, "PENDING"), false);
    if (status !== "PENDING") {
      assert.equal(canTransitionInviteStatus(status, "ACCEPTED"), false);
    }
  }
});

test("accept applies the exact expiry boundary and rejects replay from every terminal state", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  const issued = await repo.issue(issueInput(context));

  clock.advance(INVITE_TTL_MS - 1);
  const accepted = await repo.accept({
    projectContext: context,
    inviteId: issued.inviteId,
    expectedVersion: 0,
    tokenHash: issued.tokenHash,
  });
  assert.equal(accepted?.status, "ACCEPTED");
  assert.equal(accepted?.version, 1);
  assert.equal(
    await repo.accept({
      projectContext: context,
      inviteId: issued.inviteId,
      expectedVersion: 1,
      tokenHash: issued.tokenHash,
    }),
    null,
  );

  const declined = await repo.issue(
    issueInput(context, { tokenHash: "opaque-hash-declined" }),
  );
  assert.equal(
    (
      await repo.decline({
        projectContext: context,
        inviteId: declined.inviteId,
        expectedVersion: 0,
        tokenHash: declined.tokenHash,
      })
    )?.status,
    "DECLINED",
  );

  const revoked = await repo.issue(
    issueInput(context, { tokenHash: "opaque-hash-revoked" }),
  );
  assert.equal(
    (
      await repo.revoke({
        projectContext: context,
        inviteId: revoked.inviteId,
        expectedVersion: 0,
      })
    )?.status,
    "REVOKED",
  );

  const expired = await repo.issue(
    issueInput(context, { tokenHash: "opaque-hash-expired" }),
  );
  clock.advance(INVITE_TTL_MS);
  assert.equal(
    (
      await repo.expire({
        projectContext: context,
        inviteId: expired.inviteId,
        expectedVersion: 0,
      })
    )?.status,
    "EXPIRED",
  );

  for (const record of [declined, revoked, expired]) {
    assert.equal(
      await repo.accept({
        projectContext: context,
        inviteId: record.inviteId,
        expectedVersion: 1,
        tokenHash: record.tokenHash,
      }),
      null,
    );
  }
});

test("accept at now >= expiresAt rejects without eagerly mutating PENDING", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  const issued = await repo.issue(issueInput(context));
  clock.advance(INVITE_TTL_MS);
  const storedBeforeAttempt = client.getRow(issued.inviteId);

  assert.equal(
    await repo.accept({
      projectContext: context,
      inviteId: issued.inviteId,
      expectedVersion: 0,
      tokenHash: issued.tokenHash,
    }),
    null,
  );
  assert.deepEqual(
    client.getRow(issued.inviteId),
    storedBeforeAttempt,
  );
  assert.equal(client.getRow(issued.inviteId)?.status, "PENDING");
  assert.equal(client.getRow(issued.inviteId)?.version, 0);
});

test("conditional acceptance has exactly one winner and uses the Project composite/version predicate", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  const issued = await repo.issue(issueInput(context));

  const input = {
    projectContext: context,
    inviteId: issued.inviteId,
    expectedVersion: 0,
    tokenHash: issued.tokenHash,
  };
  const [first, second] = await Promise.all([
    repo.accept(input),
    repo.accept(input),
  ]);
  assert.equal([first, second].filter((value) => value !== null).length, 1);
  assert.equal(client.getRow(issued.inviteId)?.status, "ACCEPTED");
  assert.equal(client.getRow(issued.inviteId)?.version, 1);
  assert.equal(client.lastTransactionIsolation, "Serializable");
  assert.equal(client.updateCalls.length, 2);
  assert.equal(client.updateCalls[0]?.where.projectId, "project-a");
  assert.equal(client.updateCalls[0]?.where.inviteId, issued.inviteId);
  assert.equal(client.updateCalls[0]?.where.version, 0);
  assert.deepEqual(client.updateCalls[0]?.where.expiresAt, { gt: issued.issuedAt });
});

test("Project scope, role, hash, and version inputs fail closed without a database write", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const projectA = createProjectContext("project-a");
  const projectB = createProjectContext("project-b");
  const repo = repository(client, clock);

  await assert.rejects(
    () => repo.issue(issueInput({ projectId: "project-a" })),
    repositoryError(INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE),
  );
  await assert.rejects(
    () => repo.issue(issueInput(projectA, { roleKey: "UNKNOWN" })),
    repositoryError(INVITE_REPOSITORY_INPUT_INVALID_CODE, "roleKey"),
  );
  await assert.rejects(
    () => repo.issue(issueInput(projectA, { tokenHash: " " })),
    repositoryError(INVITE_REPOSITORY_INPUT_INVALID_CODE, "tokenHash"),
  );
  await assert.rejects(
    () =>
      repo.issue({
        ...issueInput(projectA),
        token: "invite-token-plaintext",
      } as unknown as InviteIssueInput),
    repositoryError(INVITE_REPOSITORY_INPUT_INVALID_CODE),
  );
  assert.equal(client.createCalls.length, 0);

  const issued = await repo.issue(issueInput(projectA));
  assert.equal(
    await repo.accept({
      projectContext: projectB,
      inviteId: issued.inviteId,
      expectedVersion: 0,
      tokenHash: issued.tokenHash,
    }),
    null,
  );
  assert.equal(client.getRow(issued.inviteId)?.status, "PENDING");
  assert.equal(client.updateCalls.length, 0);

  for (const expectedVersion of [-1, 1.5, Number.MAX_SAFE_INTEGER, "0"]) {
    await assert.rejects(
      () =>
        repo.accept({
          projectContext: projectA,
          inviteId: issued.inviteId,
          expectedVersion,
          tokenHash: issued.tokenHash,
        } as unknown as Parameters<InviteRepositoryPort["accept"]>[0]),
      repositoryError(INVITE_REPOSITORY_INPUT_INVALID_CODE, "expectedVersion"),
    );
  }
});

test("token-hash lookup is internal and persisted-row corruption is an invariant failure", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  const issued = await repo.issue(issueInput(context));

  const found = await repo.findByTokenHash({ tokenHash: issued.tokenHash });
  assert.equal(found?.inviteId, issued.inviteId);
  assert.equal(found?.projectId, "project-a");
  assert.equal(
    await repo.findByTokenHash({ tokenHash: "opaque-hash-missing" }),
    null,
  );

  client.mutateRow(issued.inviteId, (row) => {
    row.roleKey = "UNKNOWN";
  });
  await assert.rejects(
    () => repo.read({ projectContext: context, inviteId: issued.inviteId }),
    repositoryError(INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE),
  );
});

test("transaction-bound Invite persistence composes reissue and rolls back callback or Audit failure", async () => {
  const client = new MemoryInviteClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const rootRepository = repository(client, clock);
  const auditTransactions: unknown[] = [];

  const attempts = [
    {
      oldHash: "opaque-hash-callback-old",
      newHash: "opaque-hash-callback-new",
      failure: async (): Promise<void> => {
        throw new Error("composed callback failed");
      },
      message: /composed callback failed/u,
    },
    {
      oldHash: "opaque-hash-audit-old",
      newHash: "opaque-hash-audit-new",
      failure: async (transaction: unknown): Promise<void> => {
        auditTransactions.push(transaction);
        throw new Error("audit append failed");
      },
      message: /audit append failed/u,
    },
  ] as const;

  for (const attempt of attempts) {
    const oldInvite = await rootRepository.issue(
      issueInput(context, { tokenHash: attempt.oldHash }),
    );

    await assert.rejects(
      () =>
        client.asPrismaClient().$transaction(async (transaction) => {
          const scopedRepository = createTransactionBoundInviteRepository(
            transaction,
            { now: clock.now },
          );
          const revoked = await scopedRepository.revoke({
            projectContext: context,
            inviteId: oldInvite.inviteId,
            expectedVersion: 0,
          });
          assert.equal(revoked?.status, "REVOKED");

          const replacement = await scopedRepository.issue(
            issueInput(context, { tokenHash: attempt.newHash }),
          );
          assert.equal(replacement.status, "PENDING");
          await attempt.failure(transaction);
        }),
      attempt.message,
    );

    const rolledBackOld = await rootRepository.read({
      projectContext: context,
      inviteId: oldInvite.inviteId,
    });
    assert.equal(rolledBackOld?.status, "PENDING");
    assert.equal(rolledBackOld?.version, 0);
    assert.equal(
      await rootRepository.findByTokenHash({ tokenHash: attempt.newHash }),
      null,
    );
  }

  assert.equal(client.transactionCalls, attempts.length);
  assert.equal(auditTransactions[0], client.lastTransaction);
});

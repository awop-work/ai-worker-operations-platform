import assert from "node:assert/strict";
import test from "node:test";
import type {
  ConfirmationCode as PrismaConfirmationCode,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  CONFIRMATION_CODE_DIGEST_VERSION,
  CONFIRMATION_CODE_HMAC_PURPOSE,
  CONFIRMATION_CODE_MAX_ATTEMPTS,
  CONFIRMATION_CODE_STATUSES,
  CONFIRMATION_CODE_TTL_MS,
  ConfirmationCodeContractError,
  deriveConfirmationCodeDigest,
  formatConfirmationCode,
  generateConfirmationCode,
  normalizeConfirmationCode,
  type ConfirmationCodeIssueInput,
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
  CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE,
  CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
  ConfirmationCodeRepositoryError,
  createConfirmationCodeRepository,
  type ConfirmationCodeRepositoryPort,
} from "@/src/control-server/persistence/confirmation-code-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

type ConfirmationCodeWhere = Readonly<{
  projectId?: string;
  inviteId?: string;
  confirmationCodeId?: string;
  canonicalEmail?: string;
  userId?: string;
  generation?: number;
  materialDigest?: string;
  hmacEnvironment?: string;
  hmacPurpose?: string;
  digestVersion?: number;
  status?: string;
  version?: number;
  attemptCount?: number | Readonly<{ lt: number }>;
  expiresAt?: Readonly<{
    gt?: Date;
    lte?: Date;
  }>;
  projectId_confirmationCodeId?: Readonly<{
    projectId: string;
    confirmationCodeId: string;
  }>;
  projectId_inviteId_generation?: Readonly<{
    projectId: string;
    inviteId: string;
    generation: number;
  }>;
}>;

type ConfirmationCodeUpdate = Readonly<{
  status?: string;
  attemptCount?: Readonly<{ increment: number }>;
  consumedAt?: Date | null;
  version?: Readonly<{ increment: number }>;
  updatedAt?: Date;
}>;

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? cloneDate(value) : new Date(value);
}

function cloneRow(row: PrismaConfirmationCode): PrismaConfirmationCode {
  return {
    ...row,
    issuedAt: cloneDate(row.issuedAt),
    expiresAt: cloneDate(row.expiresAt),
    consumedAt: row.consumedAt === null ? null : cloneDate(row.consumedAt),
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  };
}

class MemoryConfirmationCodeClient {
  readonly rows = new Map<string, PrismaConfirmationCode>();
  readonly createCalls: Array<
    Readonly<{ data: Prisma.ConfirmationCodeUncheckedCreateInput }>
  > = [];
  readonly updateCalls: Array<
    Readonly<{ where: ConfirmationCodeWhere; data: ConfirmationCodeUpdate }>
  > = [];
  transactionCalls = 0;
  lastTransactionIsolation: Prisma.TransactionIsolationLevel | undefined;
  createFailure: unknown;

  readonly confirmationCode = {
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.ConfirmationCodeUncheckedCreateInput;
    }>): Promise<PrismaConfirmationCode> => {
      this.createCalls.push({ data });
      if (this.createFailure !== undefined) {
        const failure = this.createFailure;
        this.createFailure = undefined;
        throw failure;
      }
      const issuedAt = toDate(data.issuedAt);
      const row: PrismaConfirmationCode = {
        confirmationCodeId: data.confirmationCodeId,
        projectId: data.projectId,
        inviteId: data.inviteId,
        canonicalEmail: data.canonicalEmail,
        userId: data.userId,
        generation: data.generation,
        materialDigest: data.materialDigest,
        hmacEnvironment: data.hmacEnvironment,
        hmacPurpose: data.hmacPurpose,
        digestVersion: data.digestVersion,
        restoreGeneration: BigInt(data.restoreGeneration),
        status: data.status,
        attemptCount: data.attemptCount,
        issuedAt,
        expiresAt: toDate(data.expiresAt),
        consumedAt:
          data.consumedAt === null || data.consumedAt === undefined
            ? null
            : toDate(data.consumedAt),
        version: data.version ?? 0,
        createdAt:
          data.createdAt === undefined ? cloneDate(issuedAt) : toDate(data.createdAt),
        updatedAt:
          data.updatedAt === undefined ? cloneDate(issuedAt) : toDate(data.updatedAt),
      };
      if (this.rows.has(row.confirmationCodeId)) {
        throw new Error("duplicate confirmation code");
      }
      this.rows.set(row.confirmationCodeId, row);
      return cloneRow(row);
    },
    findUnique: async ({
      where,
    }: Readonly<{
      where: ConfirmationCodeWhere;
    }>): Promise<PrismaConfirmationCode | null> => {
      const row = [...this.rows.values()].find((candidate) =>
        this.matches(candidate, where),
      );
      return row === undefined ? null : cloneRow(row);
    },
    findFirst: async ({
      where,
      orderBy,
    }: Readonly<{
      where: ConfirmationCodeWhere;
      orderBy?: ReadonlyArray<Readonly<Record<string, "asc" | "desc">>>;
    }>): Promise<PrismaConfirmationCode | null> => {
      const rows = [...this.rows.values()].filter((candidate) =>
        this.matches(candidate, where),
      );
      rows.sort((left, right) => {
        for (const ordering of orderBy ?? []) {
          if (ordering.generation !== undefined) {
            const difference = left.generation - right.generation;
            if (difference !== 0) {
              return ordering.generation === "asc" ? difference : -difference;
            }
          }
          if (ordering.issuedAt !== undefined) {
            const difference =
              left.issuedAt.getTime() - right.issuedAt.getTime();
            if (difference !== 0) {
              return ordering.issuedAt === "asc" ? difference : -difference;
            }
          }
        }
        return 0;
      });
      const row = rows[0];
      return row === undefined ? null : cloneRow(row);
    },
    updateMany: async ({
      where,
      data,
    }: Readonly<{
      where: ConfirmationCodeWhere;
      data: ConfirmationCodeUpdate;
    }>): Promise<{ count: number }> => {
      this.updateCalls.push({ where, data });
      const row = [...this.rows.values()].find((candidate) =>
        this.matches(candidate, where),
      );
      if (row === undefined) {
        return { count: 0 };
      }
      if (data.status !== undefined) row.status = data.status;
      if (data.attemptCount !== undefined) {
        row.attemptCount += data.attemptCount.increment;
      }
      if (data.consumedAt !== undefined) {
        row.consumedAt =
          data.consumedAt === null ? null : cloneDate(data.consumedAt);
      }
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
    const snapshot = new Map<string, PrismaConfirmationCode>();
    for (const [key, row] of this.rows) snapshot.set(key, cloneRow(row));
    try {
      return await callback(this);
    } catch (error: unknown) {
      this.rows.clear();
      for (const [key, row] of snapshot) this.rows.set(key, row);
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }

  getRow(confirmationCodeId: string): PrismaConfirmationCode | undefined {
    const row = this.rows.get(confirmationCodeId);
    return row === undefined ? undefined : cloneRow(row);
  }

  mutateRow(
    confirmationCodeId: string,
    mutation: (row: PrismaConfirmationCode) => void,
  ): void {
    const row = this.rows.get(confirmationCodeId);
    assert.ok(row);
    mutation(row);
  }

  private matches(
    row: PrismaConfirmationCode,
    where: ConfirmationCodeWhere,
  ): boolean {
    const compositeId = where.projectId_confirmationCodeId;
    if (
      compositeId !== undefined &&
      (row.projectId !== compositeId.projectId ||
        row.confirmationCodeId !== compositeId.confirmationCodeId)
    ) {
      return false;
    }
    const compositeGeneration = where.projectId_inviteId_generation;
    if (
      compositeGeneration !== undefined &&
      (row.projectId !== compositeGeneration.projectId ||
        row.inviteId !== compositeGeneration.inviteId ||
        row.generation !== compositeGeneration.generation)
    ) {
      return false;
    }
    if (where.projectId !== undefined && row.projectId !== where.projectId) return false;
    if (where.inviteId !== undefined && row.inviteId !== where.inviteId) return false;
    if (
      where.confirmationCodeId !== undefined &&
      row.confirmationCodeId !== where.confirmationCodeId
    ) {
      return false;
    }
    if (
      where.canonicalEmail !== undefined &&
      row.canonicalEmail !== where.canonicalEmail
    ) {
      return false;
    }
    if (where.userId !== undefined && row.userId !== where.userId) return false;
    if (where.generation !== undefined && row.generation !== where.generation) return false;
    if (
      where.materialDigest !== undefined &&
      row.materialDigest !== where.materialDigest
    ) {
      return false;
    }
    if (
      where.hmacEnvironment !== undefined &&
      row.hmacEnvironment !== where.hmacEnvironment
    ) {
      return false;
    }
    if (where.hmacPurpose !== undefined && row.hmacPurpose !== where.hmacPurpose) {
      return false;
    }
    if (where.digestVersion !== undefined && row.digestVersion !== where.digestVersion) {
      return false;
    }
    if (where.status !== undefined && row.status !== where.status) return false;
    if (where.version !== undefined && row.version !== where.version) return false;
    if (where.attemptCount !== undefined) {
      if (
        typeof where.attemptCount === "number" &&
        row.attemptCount !== where.attemptCount
      ) {
        return false;
      }
      if (
        typeof where.attemptCount === "object" &&
        row.attemptCount >= where.attemptCount.lt
      ) {
        return false;
      }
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
}

function createClock(): {
  now: () => Date;
  advance: (milliseconds: number) => void;
} {
  let timestamp = Date.parse("2026-08-31T00:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function issueInput(
  projectContext: unknown,
  overrides: Readonly<Partial<{
    inviteId: unknown;
    canonicalEmail: unknown;
    userId: unknown;
    generation: unknown;
    materialDigest: unknown;
    hmacEnvironment: unknown;
    restoreGeneration: unknown;
  }>> = {},
): ConfirmationCodeIssueInput {
  return {
    projectContext,
    inviteId: overrides.inviteId ?? "invite-1",
    canonicalEmail: overrides.canonicalEmail ?? "Invitee@Example.test",
    userId: overrides.userId ?? "user-1",
    generation: overrides.generation ?? 1,
    materialDigest:
      overrides.materialDigest ?? "a".repeat(64),
    hmacEnvironment: overrides.hmacEnvironment ?? "test",
    restoreGeneration: overrides.restoreGeneration ?? 0n,
  };
}

function repository(
  client: MemoryConfirmationCodeClient,
  clock: ReturnType<typeof createClock>,
  options: Readonly<{ environment?: unknown }> = {},
): ConfirmationCodeRepositoryPort {
  return createConfirmationCodeRepository(client.asPrismaClient(), {
    ...options,
    now: clock.now,
  });
}

function verificationInput(
  context: unknown,
  record: ConfirmationCodeRecord,
  overrides: Readonly<Partial<{
    expectedVersion: unknown;
    canonicalEmail: unknown;
    userId: unknown;
    generation: unknown;
    materialDigest: unknown;
    hmacEnvironment: unknown;
  }>> = {},
) {
  return {
    projectContext: context,
    confirmationCodeId: record.confirmationCodeId,
    expectedVersion: overrides.expectedVersion ?? record.version,
    canonicalEmail: overrides.canonicalEmail ?? record.canonicalEmail,
    userId: overrides.userId ?? record.userId,
    generation: overrides.generation ?? record.generation,
    materialDigest: overrides.materialDigest ?? record.materialDigest,
    hmacEnvironment: overrides.hmacEnvironment ?? record.hmacEnvironment,
  };
}

function assertRepositoryError(
  code: string,
  field?: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof ConfirmationCodeRepositoryError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    assert.doesNotMatch(error.message, /0123456789AB|Invitee@Example/u);
    return true;
  };
}

test("Confirmation Code format and digest bind the code to every context field", () => {
  const bytes = Uint8Array.from({ length: 12 }, (_, index) => index);
  const code = generateConfirmationCode(() => bytes);
  assert.equal(code, "0123456789AB");
  assert.equal(formatConfirmationCode(code), "0123-4567-89AB");
  assert.equal(
    normalizeConfirmationCode("0123-4567-89ab"),
    "0123456789AB",
  );
  assert.throws(
    () => normalizeConfirmationCode("0123-4567-89AI"),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeContractError);
      assert.equal(error.field, "code");
      return true;
    },
  );

  const resolver = {
    currentVersion: () => 1,
    versions: () => [1],
    resolve: () => new Uint8Array(32).fill(7),
  };
  const context = {
    projectId: "project-a",
    inviteId: "invite-1",
    canonicalEmail: "Invitee@Example.test",
    userId: "user-1",
    generation: 1,
  };
  const digest = deriveConfirmationCodeDigest({
    code,
    context,
    environment: "test",
    keyResolver: resolver,
  });
  const otherProjectDigest = deriveConfirmationCodeDigest({
    code,
    context: { ...context, projectId: "project-b" },
    environment: "test",
    keyResolver: resolver,
  });
  const otherGenerationDigest = deriveConfirmationCodeDigest({
    code,
    context: { ...context, generation: 2 },
    environment: "test",
    keyResolver: resolver,
  });
  assert.match(digest, /^[0-9a-f]{64}$/u);
  assert.notEqual(digest, otherProjectDigest);
  assert.notEqual(digest, otherGenerationDigest);
  assert.equal(digest.includes(code.toLowerCase()), false);
});

test("issue persists a canonical, hash-only ten-minute record", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const code = "0123456789AB";
  const digest = "b".repeat(64);
  const record = await repository(client, clock, { environment: "test" }).issue(
    issueInput(context, { materialDigest: digest }),
  );

  const stored = client.getRow(record.confirmationCodeId);
  assert.ok(stored);
  assert.equal(stored.projectId, "project-a");
  assert.equal(stored.inviteId, "invite-1");
  assert.equal(stored.canonicalEmail, "invitee@example.test");
  assert.equal(stored.userId, "user-1");
  assert.equal(stored.generation, 1);
  assert.equal(stored.materialDigest, digest);
  assert.equal(stored.hmacEnvironment, "test");
  assert.equal(stored.hmacPurpose, CONFIRMATION_CODE_HMAC_PURPOSE);
  assert.equal(stored.digestVersion, CONFIRMATION_CODE_DIGEST_VERSION);
  assert.equal(stored.status, "PENDING");
  assert.equal(stored.attemptCount, 0);
  assert.equal(stored.consumedAt, null);
  assert.equal(
    stored.expiresAt.getTime() - stored.issuedAt.getTime(),
    CONFIRMATION_CODE_TTL_MS,
  );
  assert.equal("code" in stored, false);
  assert.equal(
    JSON.stringify(stored, (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value,
    ).includes(code),
    false,
  );
  assert.equal(client.createCalls.length, 1);
  assert.equal(client.createCalls[0]?.data.hmacPurpose, CONFIRMATION_CODE_HMAC_PURPOSE);
});

test("all reads retain the trusted Project and Invite scope", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const contextA = createProjectContext("project-a");
  const contextB = createProjectContext("project-b");
  const repo = repository(client, clock, { environment: "test" });
  const first = await repo.issue(issueInput(contextA));
  const second = await repo.issue(
    issueInput(contextA, {
      generation: 2,
      materialDigest: "c".repeat(64),
    }),
  );

  assert.equal(
    (await repo.read({ projectContext: contextA, confirmationCodeId: first.confirmationCodeId }))?.generation,
    1,
  );
  assert.equal(
    await repo.read({ projectContext: contextB, confirmationCodeId: first.confirmationCodeId }),
    null,
  );
  assert.equal(
    (await repo.findLatest({ projectContext: contextA, inviteId: "invite-1" }))?.confirmationCodeId,
    second.confirmationCodeId,
  );
  assert.equal(
    await repo.findLatest({ projectContext: contextB, inviteId: "invite-1" }),
    null,
  );
  assert.equal(
    await repo.findByDigest({
      projectContext: contextB,
      inviteId: "invite-1",
      canonicalEmail: "invitee@example.test",
      userId: "user-1",
      generation: 1,
      materialDigest: first.materialDigest,
      hmacEnvironment: "test",
    }),
    null,
  );
});

test("unknown digest metadata, raw code fields, and environment mismatch fail closed", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock, { environment: "test" });

  await assert.rejects(
    repo.issue({
      ...issueInput(context),
      code: "0123456789AB",
    } as ConfirmationCodeIssueInput & Readonly<{ code: string }>),
    assertRepositoryError(CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE),
  );
  await assert.rejects(
    repo.issue(issueInput(context, { materialDigest: "not-a-digest" })),
    assertRepositoryError(
      CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
      "materialDigest",
    ),
  );
  await assert.rejects(
    repo.issue(issueInput(context, { hmacEnvironment: "other-environment" })),
    assertRepositoryError(
      CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
      "hmacEnvironment",
    ),
  );

  const record = await repo.issue(issueInput(context));
  client.mutateRow(record.confirmationCodeId, (row) => {
    row.hmacPurpose = "oauth-state";
  });
  await assert.rejects(
    repo.read({ projectContext: context, confirmationCodeId: record.confirmationCodeId }),
    assertRepositoryError(
      CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE,
    ),
  );

  const versionRecord = await repo.issue(
    issueInput(context, { materialDigest: "e".repeat(64) }),
  );
  client.mutateRow(versionRecord.confirmationCodeId, (row) => {
    row.digestVersion = 2;
  });
  await assert.rejects(
    repo.read({
      projectContext: context,
      confirmationCodeId: versionRecord.confirmationCodeId,
    }),
    assertRepositoryError(
      CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE,
    ),
  );
});

test("consume is conditional, one-time, and rejects the exact expiry boundary", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock, { environment: "test" });
  const record = await repo.issue(issueInput(context));

  clock.advance(CONFIRMATION_CODE_TTL_MS - 1);
  const consumed = await repo.consume(verificationInput(context, record));
  assert.equal(consumed?.status, "CONSUMED");
  assert.equal(consumed?.attemptCount, 1);
  assert.equal(consumed?.version, 1);
  assert.equal(
    await repo.consume(
      verificationInput(context, record, { expectedVersion: 0 }),
    ),
    null,
  );

  const expired = await repo.issue(
    issueInput(context, { generation: 2, materialDigest: "d".repeat(64) }),
  );
  clock.advance(CONFIRMATION_CODE_TTL_MS);
  assert.equal(
    await repo.consume(verificationInput(context, expired)),
    null,
  );
  const expiredRecord = await repo.expire({
    projectContext: context,
    confirmationCodeId: expired.confirmationCodeId,
    expectedVersion: 0,
  });
  assert.equal(expiredRecord?.status, "EXPIRED");
});

test("failed attempts consume five slots and end in EXHAUSTED", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock, { environment: "test" });
  let record = await repo.issue(issueInput(context));

  for (let attempt = 1; attempt <= CONFIRMATION_CODE_MAX_ATTEMPTS; attempt += 1) {
    const updated = await repo.recordFailedAttempt(
      verificationInput(context, record, { expectedVersion: record.version }),
    );
    assert.ok(updated);
    record = updated;
    assert.equal(record.attemptCount, attempt);
    assert.equal(
      record.status,
      attempt === CONFIRMATION_CODE_MAX_ATTEMPTS ? "EXHAUSTED" : "PENDING",
    );
  }

  assert.equal(
    await repo.recordFailedAttempt(
      verificationInput(context, record, { expectedVersion: record.version }),
    ),
    null,
  );
  assert.deepEqual(CONFIRMATION_CODE_STATUSES, [
    "PENDING",
    "CONSUMED",
    "EXHAUSTED",
    "REVOKED",
    "EXPIRED",
  ]);
});

test("withTransaction rolls back revocation when replacement issuance fails", async () => {
  const client = new MemoryConfirmationCodeClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = createConfirmationCodeRepository(client.asPrismaClient(), {
    now: clock.now,
    environment: "test",
  });
  const previous = await repo.issue(issueInput(context));
  client.createFailure = new Error("simulated replacement issuance failure");

  await assert.rejects(
    () =>
      repo.withTransaction(async (transactionRepository) => {
        const revoked = await transactionRepository.revoke({
          projectContext: context,
          confirmationCodeId: previous.confirmationCodeId,
          expectedVersion: previous.version,
        });
        assert.equal(revoked?.status, "REVOKED");
        await transactionRepository.issue(
          issueInput(context, {
            generation: 2,
            materialDigest: "b".repeat(64),
          }),
        );
      }),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeRepositoryError);
      assert.equal(error.code, CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE);
      return true;
    },
  );

  const restored = await repo.read({
    projectContext: context,
    confirmationCodeId: previous.confirmationCodeId,
  });
  assert.equal(restored?.status, "PENDING");
  assert.equal(restored?.version, previous.version);
  assert.equal(
    await repo.findByGeneration({
      projectContext: context,
      inviteId: previous.inviteId,
      generation: 2,
    }),
    null,
  );
  assert.equal(client.transactionCalls, 1);
  assert.equal(client.lastTransactionIsolation, "Serializable");
});

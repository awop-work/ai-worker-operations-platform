import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import type { HmacKeyResolver } from "@/src/auth/application-session-store.js";
import {
  CONFIRMATION_CODE_TTL_MS,
  deriveConfirmationCodeDigest,
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
  ConfirmationCodeVerificationPort,
  ConfirmationCodeVerificationPortError,
  type ConfirmationCodeAuditAppendInput,
  type ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import {
  createProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type {
  ConfirmationCodeRepositoryPort,
} from "@/src/control-server/persistence/confirmation-code-repository.js";

const now = new Date("2026-08-31T00:00:00.000Z");
const projectContext = createProjectContext("project-a");
const keyMaterial = Buffer.from("unit-confirmation-code-key", "utf8");
const keyResolver: HmacKeyResolver = Object.freeze({
  currentVersion: () => 1,
  versions: () => [1],
  resolve: () => keyMaterial,
});
const correctCode = "0123456789AB";
const wrongCode = "000000000000";

type RepositoryInput<K extends keyof ConfirmationCodeRepositoryPort> =
  Parameters<ConfirmationCodeRepositoryPort[K]>[0];

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function recordFor(
  overrides: Partial<ConfirmationCodeRecord> = {},
): ConfirmationCodeRecord {
  const generation = overrides.generation ?? 1;
  const canonicalEmail = overrides.canonicalEmail ?? "invitee@example.test";
  const userId = overrides.userId ?? "user-1";
  const inviteId = overrides.inviteId ?? "invite-1";
  const projectId = overrides.projectId ?? "project-a";
  const materialDigest =
    overrides.materialDigest ??
    deriveConfirmationCodeDigest({
      code: correctCode,
      context: {
        projectId,
        inviteId,
        canonicalEmail,
        userId,
        generation,
      },
      environment: "test",
      keyResolver,
    });
  const issuedAt = overrides.issuedAt ?? now;
  const expiresAt =
    overrides.expiresAt ??
    new Date(issuedAt.getTime() + CONFIRMATION_CODE_TTL_MS);

  return Object.freeze({
    confirmationCodeId: overrides.confirmationCodeId ?? "confirmation-1",
    projectId,
    inviteId,
    canonicalEmail,
    userId,
    generation,
    materialDigest,
    hmacEnvironment: overrides.hmacEnvironment ?? "test",
    hmacPurpose: "confirmation-code",
    digestVersion: 1,
    restoreGeneration: overrides.restoreGeneration ?? 0n,
    status: overrides.status ?? "PENDING",
    attemptCount: overrides.attemptCount ?? 0,
    issuedAt: cloneDate(issuedAt),
    expiresAt: cloneDate(expiresAt),
    consumedAt:
      overrides.consumedAt === undefined
        ? null
        : overrides.consumedAt === null
          ? null
          : cloneDate(overrides.consumedAt),
    version: overrides.version ?? 0,
    createdAt: cloneDate(overrides.createdAt ?? issuedAt),
    updatedAt: cloneDate(overrides.updatedAt ?? issuedAt),
  });
}

class StubConfirmationCodeRepository
  implements ConfirmationCodeRepositoryPort
{
  calls: string[] = [];
  latest: ConfirmationCodeRecord | null;
  consumed: ConfirmationCodeRecord | null = null;
  failed: ConfirmationCodeRecord | null = null;
  expired: ConfirmationCodeRecord | null = null;
  lastFailedInput: RepositoryInput<"recordFailedAttempt"> | undefined;

  constructor(latest: ConfirmationCodeRecord | null) {
    this.latest = latest;
  }

  async issue(): Promise<ConfirmationCodeRecord> {
    throw new Error("unsupported unit operation");
  }

  async create(): Promise<ConfirmationCodeRecord> {
    throw new Error("unsupported unit operation");
  }

  async read(): Promise<ConfirmationCodeRecord | null> {
    throw new Error("unsupported unit operation");
  }

  async findByGeneration(): Promise<ConfirmationCodeRecord | null> {
    throw new Error("unsupported unit operation");
  }

  async findLatest(): Promise<ConfirmationCodeRecord | null> {
    this.calls.push("findLatest");
    return this.latest;
  }

  async findByDigest(): Promise<ConfirmationCodeRecord | null> {
    throw new Error("unsupported unit operation");
  }

  async consume(): Promise<ConfirmationCodeRecord | null> {
    this.calls.push("consume");
    return this.consumed;
  }

  async recordFailedAttempt(
    input: RepositoryInput<"recordFailedAttempt">,
  ): Promise<ConfirmationCodeRecord | null> {
    this.calls.push("recordFailedAttempt");
    this.lastFailedInput = input;
    return this.failed;
  }

  async revoke(): Promise<ConfirmationCodeRecord | null> {
    throw new Error("unsupported unit operation");
  }

  async expire(): Promise<ConfirmationCodeRecord | null> {
    this.calls.push("expire");
    return this.expired;
  }
}

class RecordingAuditPort {
  readonly inputs: ConfirmationCodeAuditAppendInput[] = [];
  readonly transactions: Prisma.TransactionClient[] = [];

  append(
    transaction: Prisma.TransactionClient,
    input: ConfirmationCodeAuditAppendInput,
  ): void {
    this.transactions.push(transaction);
    this.inputs.push(input);
  }
}

class FailingAuditPort {
  append(): never {
    throw new Error("audit failure contains secret-code-value");
  }
}

function session(userId = "user-1", overrides: Record<string, unknown> = {}) {
  return {
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: new Date("2026-08-31T01:00:00.000Z"),
    absoluteExpiresAt: new Date("2026-09-01T00:00:00.000Z"),
    ...overrides,
  };
}

function invite(overrides: Record<string, unknown> = {}) {
  return {
    inviteId: "invite-1",
    projectId: "project-a",
    recipientEmail: "Invitee@Example.Test",
    status: "PENDING",
    expiresAt: new Date("2026-09-07T00:00:00.000Z"),
    ...overrides,
  };
}

function input(
  overrides: Partial<ConfirmationCodeVerificationInput> = {},
): ConfirmationCodeVerificationInput {
  return {
    projectContext,
    inviteContext: invite(),
    session: session(),
    code: correctCode,
    ...overrides,
  };
}

function port(
  repository: StubConfirmationCodeRepository,
  auditAppendPort: RecordingAuditPort | FailingAuditPort =
    new RecordingAuditPort(),
  transactionCalls: Prisma.TransactionClient[] = [],
): ConfirmationCodeVerificationPort {
  return new ConfirmationCodeVerificationPort({
    environment: "test",
    keyResolver,
    auditAppendPort,
    now: () => cloneDate(now),
    repositoryFactory: (transaction) => {
      transactionCalls.push(transaction);
      return repository;
    },
  });
}

function fakeTransaction(): Prisma.TransactionClient {
  return {} as Prisma.TransactionClient;
}

function safeStringify(value: unknown): string {
  return JSON.stringify(value, (_key, nested) =>
    typeof nested === "bigint" ? nested.toString() : nested,
  );
}

test("consumes through the caller transaction and returns only safe minimum data", async () => {
  const pending = recordFor();
  const consumed = recordFor({
    status: "CONSUMED",
    attemptCount: 1,
    consumedAt: now,
    version: 1,
  });
  const repository = new StubConfirmationCodeRepository(pending);
  repository.consumed = consumed;
  const audit = new RecordingAuditPort();
  const transaction = fakeTransaction();
  const transactionCalls: Prisma.TransactionClient[] = [];

  const result = await port(repository, audit, transactionCalls).verify(
    transaction,
    input(),
  );

  assert.deepEqual(result, {
    outcome: "CONSUMED",
    projectContext,
    inviteId: "invite-1",
    userId: "user-1",
    restoreGeneration: 0n,
    generation: 1,
  });
  assert.deepEqual(repository.calls, ["findLatest", "consume"]);
  assert.deepEqual(transactionCalls, [transaction]);
  assert.deepEqual(audit.transactions, [transaction]);
  assert.deepEqual(audit.inputs[0]?.intent, {
    subject: "CONFIRMATION_CODE",
    event: "CONSUMED",
  });
  assert.equal("record" in result, false);
  assert.equal("code" in result, false);
  assert.equal("materialDigest" in result, false);
  assert.equal(safeStringify(result).includes(correctCode), false);
  assert.equal(safeStringify(audit.inputs[0]).includes(correctCode), false);
});

test("rejects unauthenticated, expired, crossed, and malformed boundaries before D1", async () => {
  const repository = new StubConfirmationCodeRepository(recordFor());
  const audit = new RecordingAuditPort();
  const transactionCalls: Prisma.TransactionClient[] = [];
  const verificationPort = port(repository, audit, transactionCalls);
  const transaction = fakeTransaction();

  const cases: ConfirmationCodeVerificationInput[] = [
    input({ session: null }),
    input({
      projectContext: createProjectContext("project-b"),
    }),
    input({
      inviteContext: invite({
        status: "REVOKED",
      }),
    }),
    input({
      inviteContext: invite({
        expiresAt: new Date(now.getTime()),
      }),
    }),
    input({
      session: session("user-1", {
        idleExpiresAt: new Date(now.getTime()),
      }),
    }),
    input({ code: "malformed-code" }),
  ];

  for (const candidate of cases) {
    assert.deepEqual(
      await verificationPort.verify(transaction, candidate),
      { outcome: "REJECTED" },
    );
  }

  assert.deepEqual(repository.calls, []);
  assert.deepEqual(transactionCalls, []);
  assert.deepEqual(audit.inputs, []);
});

test("rejects an identity mismatch without consuming the current record", async () => {
  const repository = new StubConfirmationCodeRepository(recordFor());
  const audit = new RecordingAuditPort();
  const result = await port(repository, audit).verify(
    fakeTransaction(),
    input({ session: session("user-2") }),
  );

  assert.deepEqual(result, { outcome: "REJECTED" });
  assert.deepEqual(repository.calls, ["findLatest"]);
  assert.equal(audit.inputs[0]?.intent.event, "REJECTED");
  assert.equal(audit.inputs[0]?.actorId, "user-2");
});

test("passes the latest generation to D1 and exposes exhaustion without its record", async () => {
  const latest = recordFor({
    confirmationCodeId: "confirmation-2",
    generation: 2,
  });
  const exhausted = recordFor({
    confirmationCodeId: "confirmation-2",
    generation: 2,
    status: "EXHAUSTED",
    attemptCount: 5,
    version: 1,
  });
  const repository = new StubConfirmationCodeRepository(latest);
  repository.failed = exhausted;
  const audit = new RecordingAuditPort();

  const result = await port(repository, audit).verify(
    fakeTransaction(),
    input({ code: wrongCode }),
  );

  assert.deepEqual(result, { outcome: "EXHAUSTED" });
  assert.equal(repository.lastFailedInput?.generation, 2);
  assert.equal(audit.inputs[0]?.intent.event, "EXHAUSTED");
  assert.equal("record" in result, false);
});

test("expires a pending code at the strict boundary and keeps the returned shape safe", async () => {
  const expiresAt = new Date(now.getTime());
  const repository = new StubConfirmationCodeRepository(
    recordFor({ expiresAt }),
  );
  repository.expired = recordFor({
    status: "EXPIRED",
    expiresAt,
    version: 1,
  });
  const audit = new RecordingAuditPort();

  const result = await port(repository, audit).verify(
    fakeTransaction(),
    input(),
  );

  assert.deepEqual(result, { outcome: "REJECTED" });
  assert.deepEqual(repository.calls, ["findLatest", "expire"]);
  assert.equal(audit.inputs[0]?.intent.event, "REJECTED");
  assert.equal(safeStringify(result).includes(correctCode), false);
});

test("turns an Audit Append failure into a safe error for outer transaction rollback", async () => {
  const repository = new StubConfirmationCodeRepository(recordFor());
  repository.consumed = recordFor({
    status: "CONSUMED",
    attemptCount: 1,
    consumedAt: now,
    version: 1,
  });

  await assert.rejects(
    () =>
      port(repository, new FailingAuditPort()).verify(
        fakeTransaction(),
        input(),
      ),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeVerificationPortError);
      assert.equal(
        error.code,
        CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
      );
      assert.equal(error.message.includes("secret-code-value"), false);
      return true;
    },
  );
  assert.deepEqual(repository.calls, ["findLatest", "consume"]);
});

test("does not expose the raw code when the audit boundary records a failed attempt", async () => {
  const repository = new StubConfirmationCodeRepository(recordFor());
  repository.failed = recordFor({
    attemptCount: 1,
    version: 1,
  });
  const audit = new RecordingAuditPort();
  const result = await port(repository, audit).verify(
    fakeTransaction(),
    input({ code: wrongCode }),
  );

  assert.deepEqual(result, { outcome: "REJECTED" });
  assert.equal(safeStringify(audit.inputs[0]).includes(wrongCode), false);
  assert.equal(safeStringify(result).includes(wrongCode), false);
});

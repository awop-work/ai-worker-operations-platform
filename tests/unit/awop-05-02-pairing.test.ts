import assert from "node:assert/strict";
import test from "node:test";
import type {
  PairingCode as PrismaPairingCode,
  Prisma,
  PrismaClient,
  Runner as PrismaRunner,
} from "@prisma/client";

import {
  PAIRING_EXCHANGE_REJECTED_CODE,
  PairingExchange,
  PairingExchangeError,
} from "@/src/control-server/pairing-exchange.js";
import {
  PAIRING_CODE_DIGEST_PURPOSE,
  PAIRING_CODE_DIGEST_VERSION,
  PAIRING_CODE_INVARIANT_VIOLATION_CODE,
  PAIRING_CODE_STORE_UNAVAILABLE_CODE,
  PAIRING_CODE_TTL_MS,
  PairingCodeStoreError,
  PrismaPairingCodeStore,
  type PairingCodeRecord,
  type PairingCodeStore,
} from "@/src/control-server/persistence/pairing-code-store.js";
import {
  PairingClientError,
  parsePairingClientRequest,
  serializePairingClientRequest,
} from "@/src/local-runner/pairing-client.js";

type PairingCodeWhere = Readonly<{
  pairingCodeId?: string;
  materialDigest?: string;
  digestPurpose?: string;
  digestVersion?: number;
  ownerUserId?: string;
  canonicalOrigin?: string;
  restoreGeneration?: bigint;
  status?: string;
  registeredRunnerId?: string | null;
  version?: number;
  expiresAt?: Readonly<{ gt: Date }>;
}>;

type PairingCodeUpdate = Readonly<{
  status?: string;
  consumedAt?: Date;
  registeredRunnerId?: string | null;
  version?: Readonly<{ increment: number }>;
}>;

type RestoreGenerationWhere = Readonly<{
  generation?: bigint;
  isCurrent?: boolean;
}>;

type RestoreGenerationUpdate = Readonly<{
  isCurrent?: boolean;
}>;

type RunnerCreateArgs = Readonly<{
  data: Prisma.RunnerUncheckedCreateInput;
}>;

type RunnerWhere = Readonly<{ runnerId: string }>;

type PairingCodeDelegate = Readonly<{
  findFirst(input: Readonly<{ where: PairingCodeWhere }>): Promise<PrismaPairingCode | null>;
  create(input: Readonly<{ data: Prisma.PairingCodeUncheckedCreateInput }>): Promise<PrismaPairingCode>;
  findUnique(input: Readonly<{ where: Readonly<{ pairingCodeId: string }> }>): Promise<PrismaPairingCode | null>;
  updateMany(input: Readonly<{ where: PairingCodeWhere; data: PairingCodeUpdate }>): Promise<{ count: number }>;
}>;

type PairingTransaction = Readonly<{
  restoreGeneration: Readonly<{
    findFirst(input: unknown): Promise<{ generation: bigint } | null>;
    updateMany(input: Readonly<{
      where: RestoreGenerationWhere;
      data: RestoreGenerationUpdate;
    }>): Promise<{ count: number }>;
  }>;
  pairingCode: PairingCodeDelegate;
  runner: Readonly<{
    create(input: RunnerCreateArgs): Promise<PrismaRunner>;
    findUnique(input: Readonly<{ where: RunnerWhere }>): Promise<PrismaRunner | null>;
  }>;
}>;

function cloneDate(value: Date | string): Date {
  return value instanceof Date ? new Date(value.getTime()) : new Date(value);
}

/**
 * This fake exposes only the Prisma surface used by the store. Its update is
 * synchronous to model the database conditional update's single winner; the
 * integration test proves the same property against PostgreSQL.
 */
class MemoryPairingCodeClient {
  currentGeneration = 1n;
  transactionFailure: unknown;
  runnerCreateFailure: unknown;
  lastTransactionIsolation: string | undefined;
  private readonly records = new Map<string, PrismaPairingCode>();
  private readonly runners = new Map<string, PrismaRunner>();
  private readonly delegate: PairingCodeDelegate = {
    findFirst: (input) => this.findFirst(input),
    create: (input) => this.create(input),
    findUnique: (input) => this.findUnique(input),
    updateMany: (input) => this.updateMany(input),
  };
  private readonly transaction: PairingTransaction = {
    restoreGeneration: {
      findFirst: async () => ({ generation: this.currentGeneration }),
      updateMany: (input) => this.fenceGeneration(input),
    },
    pairingCode: this.delegate,
    runner: {
      create: (input) => this.createRunner(input),
      findUnique: (input) => this.findRunner(input),
    },
  };
  readonly pairingCode = this.delegate;
  readonly runner = this.transaction.runner;

  async $transaction<T>(
    callback: (transaction: PairingTransaction) => Promise<T>,
    options?: Readonly<{ isolationLevel?: string }>,
  ): Promise<T> {
    this.lastTransactionIsolation = options?.isolationLevel;
    if (this.transactionFailure !== undefined) {
      throw this.transactionFailure;
    }
    const records = new Map(
      [...this.records].map(([id, record]) => [id, this.cloneRecord(record)]),
    );
    const runners = new Map(
      [...this.runners].map(([id, runner]) => [id, this.cloneRunner(runner)]),
    );
    try {
      return await callback(this.transaction);
    } catch (error: unknown) {
      this.records.clear();
      for (const [id, record] of records) this.records.set(id, record);
      this.runners.clear();
      for (const [id, runner] of runners) this.runners.set(id, runner);
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }

  getRecord(pairingCodeId: string): PrismaPairingCode | undefined {
    const record = this.records.get(pairingCodeId);
    return record === undefined ? undefined : this.cloneRecord(record);
  }

  getRunner(runnerId: string): PrismaRunner | undefined {
    const runner = this.runners.get(runnerId);
    return runner === undefined ? undefined : this.cloneRunner(runner);
  }

  private async findFirst(input: Readonly<{ where: PairingCodeWhere }>): Promise<PrismaPairingCode | null> {
    for (const record of this.records.values()) {
      if (this.matches(record, input.where)) {
        return this.cloneRecord(record);
      }
    }
    return null;
  }

  private async fenceGeneration(input: Readonly<{
    where: RestoreGenerationWhere;
    data: RestoreGenerationUpdate;
  }>): Promise<{ count: number }> {
    if (
      input.where.generation === this.currentGeneration &&
      input.where.isCurrent === true &&
      input.data.isCurrent === true
    ) {
      return { count: 1 };
    }
    return { count: 0 };
  }

  private async create(
    input: Readonly<{ data: Prisma.PairingCodeUncheckedCreateInput }>,
  ): Promise<PrismaPairingCode> {
    const issuedAt = cloneDate(input.data.issuedAt);
    const record: PrismaPairingCode = {
      pairingCodeId: input.data.pairingCodeId,
      materialDigest: input.data.materialDigest,
      digestPurpose: input.data.digestPurpose,
      digestVersion: input.data.digestVersion,
      ownerUserId: input.data.ownerUserId,
      canonicalOrigin: input.data.canonicalOrigin,
      restoreGeneration: BigInt(input.data.restoreGeneration),
      status: input.data.status,
      issuedAt,
      expiresAt: cloneDate(input.data.expiresAt),
      consumedAt: null,
      registeredRunnerId: null,
      version: input.data.version ?? 0,
      createdAt: cloneDate(issuedAt),
      updatedAt: cloneDate(issuedAt),
    };
    this.records.set(record.pairingCodeId, record);
    return this.cloneRecord(record);
  }

  private async findUnique(
    input: Readonly<{ where: Readonly<{ pairingCodeId: string }> }>,
  ): Promise<PrismaPairingCode | null> {
    const record = this.records.get(input.where.pairingCodeId);
    return record === undefined ? null : this.cloneRecord(record);
  }

  private async updateMany(
    input: Readonly<{ where: PairingCodeWhere; data: PairingCodeUpdate }>,
  ): Promise<{ count: number }> {
    for (const record of this.records.values()) {
      if (!this.matches(record, input.where)) continue;

      if (input.data.status !== undefined) record.status = input.data.status;
      if (input.data.consumedAt !== undefined) {
        record.consumedAt = cloneDate(input.data.consumedAt);
        record.updatedAt = cloneDate(input.data.consumedAt);
      }
      if (input.data.registeredRunnerId !== undefined) {
        record.registeredRunnerId = input.data.registeredRunnerId;
      }
      if (input.data.version !== undefined) {
        record.version += input.data.version.increment;
      }
      return { count: 1 };
    }
    return { count: 0 };
  }

  private matches(record: PrismaPairingCode, where: PairingCodeWhere): boolean {
    if (where.pairingCodeId !== undefined && record.pairingCodeId !== where.pairingCodeId) return false;
    if (where.materialDigest !== undefined && record.materialDigest !== where.materialDigest) return false;
    if (where.digestPurpose !== undefined && record.digestPurpose !== where.digestPurpose) return false;
    if (where.digestVersion !== undefined && record.digestVersion !== where.digestVersion) return false;
    if (where.ownerUserId !== undefined && record.ownerUserId !== where.ownerUserId) return false;
    if (where.canonicalOrigin !== undefined && record.canonicalOrigin !== where.canonicalOrigin) return false;
    if (where.restoreGeneration !== undefined && record.restoreGeneration !== where.restoreGeneration) return false;
    if (where.status !== undefined && record.status !== where.status) return false;
    if (
      where.registeredRunnerId !== undefined &&
      record.registeredRunnerId !== where.registeredRunnerId
    ) return false;
    if (where.version !== undefined && record.version !== where.version) return false;
    if (
      where.expiresAt !== undefined &&
      record.expiresAt.getTime() <= where.expiresAt.gt.getTime()
    ) {
      return false;
    }
    return true;
  }

  private cloneRecord(record: PrismaPairingCode): PrismaPairingCode {
    return {
      ...record,
      issuedAt: cloneDate(record.issuedAt),
      expiresAt: cloneDate(record.expiresAt),
      consumedAt:
        record.consumedAt === null ? null : cloneDate(record.consumedAt),
      createdAt: cloneDate(record.createdAt),
      updatedAt: cloneDate(record.updatedAt),
    };
  }

  private async createRunner(input: RunnerCreateArgs): Promise<PrismaRunner> {
    if (this.runnerCreateFailure !== undefined) {
      throw this.runnerCreateFailure;
    }
    if (this.runners.has(input.data.runnerId)) {
      throw new Error("synthetic runner uniqueness failure");
    }
    const timestamp = new Date("2026-08-30T00:00:00.000Z");
    const runner: PrismaRunner = {
      runnerId: input.data.runnerId,
      ownerUserId: input.data.ownerUserId,
      displayName: input.data.displayName,
      platform: input.data.platform,
      status: input.data.status,
      version: input.data.version ?? 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.runners.set(runner.runnerId, runner);
    return this.cloneRunner(runner);
  }

  private async findRunner(
    input: Readonly<{ where: RunnerWhere }>,
  ): Promise<PrismaRunner | null> {
    const runner = this.runners.get(input.where.runnerId);
    return runner === undefined ? null : this.cloneRunner(runner);
  }

  private cloneRunner(runner: PrismaRunner): PrismaRunner {
    return {
      ...runner,
      createdAt: cloneDate(runner.createdAt),
      updatedAt: cloneDate(runner.updatedAt),
    };
  }
}

function createClock(): {
  now: () => Date;
  set: (value: string) => void;
  advance: (milliseconds: number) => void;
} {
  let timestamp = Date.parse("2026-08-30T00:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    set: (value) => {
      timestamp = Date.parse(value);
    },
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function createStore(
  client: MemoryPairingCodeClient,
  clock: ReturnType<typeof createClock>,
): PrismaPairingCodeStore {
  return new PrismaPairingCodeStore(client.asPrismaClient(), {
    now: clock.now,
  });
}

function serializedRecord(record: PrismaPairingCode): string {
  return JSON.stringify(record, (_key, value: unknown) =>
    typeof value === "bigint" ? value.toString() : value,
  );
}

test("Pairing issue stores only a versioned digest and server context", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);

  const issued = await store.issue({
    ownerUserId: "owner-1",
    canonicalOrigin: "https://control.example.test/",
  });
  const stored = client.getRecord(issued.record.pairingCodeId);

  assert.ok(stored);
  assert.equal(issued.record.issuedAt.getTime(), Date.parse("2026-08-30T00:00:00.000Z"));
  assert.equal(
    issued.record.expiresAt.getTime() - issued.record.issuedAt.getTime(),
    PAIRING_CODE_TTL_MS,
  );
  assert.equal(stored.status, "PENDING");
  assert.equal(stored.digestPurpose, PAIRING_CODE_DIGEST_PURPOSE);
  assert.equal(stored.digestVersion, PAIRING_CODE_DIGEST_VERSION);
  assert.equal(stored.ownerUserId, "owner-1");
  assert.equal(stored.canonicalOrigin, "https://control.example.test");
  assert.equal(stored.restoreGeneration, 1n);
  assert.equal(stored.registeredRunnerId, null);
  assert.equal(stored.materialDigest === issued.code, false);
  assert.equal(serializedRecord(stored).includes(issued.code), false);
  assert.equal("code" in stored, false);
});

test("Pairing consume accepts only before the ten-minute boundary and rejects replay", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const origin = "https://control.example.test";

  const beforeBoundary = await store.issue({ ownerUserId: "owner-before", canonicalOrigin: origin });
  clock.advance(PAIRING_CODE_TTL_MS - 1);
  const consumed = await store.consume({ code: beforeBoundary.code, canonicalOrigin: origin });
  assert.equal(consumed?.status, "CONSUMED");
  assert.equal(await store.consume({ code: beforeBoundary.code, canonicalOrigin: origin }), null);

  clock.set("2026-08-30T00:00:00.000Z");
  const atBoundary = await store.issue({ ownerUserId: "owner-boundary", canonicalOrigin: origin });
  clock.advance(PAIRING_CODE_TTL_MS);
  assert.equal(await store.consume({ code: atBoundary.code, canonicalOrigin: origin }), null);
  assert.equal(client.getRecord(atBoundary.record.pairingCodeId)?.status, "PENDING");

  clock.set("2026-08-30T00:00:00.000Z");
  const afterBoundary = await store.issue({ ownerUserId: "owner-after", canonicalOrigin: origin });
  clock.advance(PAIRING_CODE_TTL_MS + 1);
  assert.equal(await store.consume({ code: afterBoundary.code, canonicalOrigin: origin }), null);
  assert.equal(client.getRecord(afterBoundary.record.pairingCodeId)?.status, "PENDING");
});

test("Pairing consume rejects tampering, a different origin, and a stale generation without mutation", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const origin = "https://control.example.test";

  const originMismatch = await store.issue({ ownerUserId: "owner-origin", canonicalOrigin: origin });
  assert.equal(await store.consume({ code: originMismatch.code, canonicalOrigin: "https://other.example.test" }), null);
  assert.equal(client.getRecord(originMismatch.record.pairingCodeId)?.status, "PENDING");

  const tampered = await store.issue({ ownerUserId: "owner-tamper", canonicalOrigin: origin });
  assert.equal(await store.consume({ code: `${tampered.code}tampered`, canonicalOrigin: origin }), null);
  assert.equal(client.getRecord(tampered.record.pairingCodeId)?.status, "PENDING");

  const stale = await store.issue({ ownerUserId: "owner-stale", canonicalOrigin: origin });
  client.currentGeneration = 2n;
  assert.equal(await store.consume({ code: stale.code, canonicalOrigin: origin }), null);
  assert.equal(client.getRecord(stale.record.pairingCodeId)?.status, "PENDING");
});

test("conditional version consume has exactly one concurrent winner", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const issued = await store.issue({
    ownerUserId: "owner-concurrent",
    canonicalOrigin: "https://control.example.test",
  });
  assert.equal(client.lastTransactionIsolation, "Serializable");

  const [first, second] = await Promise.all([
    store.consume({ code: issued.code, canonicalOrigin: "https://control.example.test" }),
    store.consume({ code: issued.code, canonicalOrigin: "https://control.example.test" }),
  ]);
  assert.equal(client.lastTransactionIsolation, "Serializable");
  assert.equal([first, second].filter((value) => value !== null).length, 1);
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.status, "CONSUMED");
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.version, 1);
  assert.equal(await store.consume({ code: issued.code, canonicalOrigin: "https://control.example.test" }), null);
});

test("serializable transaction conflict is a harmless losing consume", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const issued = await store.issue({
    ownerUserId: "owner-serializable-conflict",
    canonicalOrigin: "https://control.example.test",
  });

  client.transactionFailure = Object.assign(new Error("serialization conflict"), {
    code: "P2034",
  });
  assert.equal(
    await store.consume({
      code: issued.code,
      canonicalOrigin: "https://control.example.test",
    }),
    null,
  );
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.status, "PENDING");
});

test("atomic registration rolls back a failed Runner create and replays its result", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const origin = "https://control.example.test";
  const issued = await store.issue({ ownerUserId: "owner-registration", canonicalOrigin: origin });
  const handler = async (
    transaction: Prisma.TransactionClient,
    record: PairingCodeRecord,
    existingRunnerId: string | null,
  ): Promise<string> => {
    if (existingRunnerId !== null) {
      const existing = await transaction.runner.findUnique({
        where: { runnerId: existingRunnerId },
      });
      assert.ok(existing);
      assert.equal(existing.ownerUserId, record.ownerUserId);
      return existingRunnerId;
    }
    const created = await transaction.runner.create({
      data: {
        runnerId: "server-runner-atomic",
        ownerUserId: record.ownerUserId,
        displayName: "Local Runner",
        platform: "MACOS",
        status: "PAUSED",
        version: 0,
      },
    });
    return created.runnerId;
  };

  client.runnerCreateFailure = new Error("synthetic Runner create failure");
  await assert.rejects(
    () =>
      store.consumeAndRegister(
        { code: issued.code, canonicalOrigin: origin },
        handler,
      ),
    (error: unknown) => {
      assert.ok(error instanceof PairingCodeStoreError);
      assert.equal(error.code, PAIRING_CODE_STORE_UNAVAILABLE_CODE);
      return true;
    },
  );
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.status, "PENDING");
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.registeredRunnerId, null);
  assert.equal(client.getRunner("server-runner-atomic"), undefined);

  client.runnerCreateFailure = undefined;
  const first = await store.consumeAndRegister(
    { code: issued.code, canonicalOrigin: origin },
    handler,
  );
  const replay = await store.consumeAndRegister(
    { code: issued.code, canonicalOrigin: origin },
    handler,
  );
  assert.equal(first?.runnerId, "server-runner-atomic");
  assert.equal(first?.replayed, false);
  assert.equal(replay?.runnerId, first?.runnerId);
  assert.equal(replay?.replayed, true);
  assert.equal(client.getRunner("server-runner-atomic")?.ownerUserId, "owner-registration");
});

test("atomic registration rolls back when Restore Generation changes before commit", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const origin = "https://control.example.test";
  const issued = await store.issue({ ownerUserId: "owner-generation", canonicalOrigin: origin });

  const result = await store.consumeAndRegister(
    { code: issued.code, canonicalOrigin: origin },
    async (transaction, record, existingRunnerId) => {
      assert.equal(existingRunnerId, null);
      const created = await transaction.runner.create({
        data: {
          runnerId: "server-runner-generation",
          ownerUserId: record.ownerUserId,
          displayName: "Local Runner",
          platform: "MACOS",
          status: "PAUSED",
          version: 0,
        },
      });
      client.currentGeneration = 2n;
      return created.runnerId;
    },
  );

  assert.equal(result, null);
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.status, "PENDING");
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.registeredRunnerId, null);
  assert.equal(client.getRunner("server-runner-generation"), undefined);
});

test("exchange returns only server-derived owner/origin and ignores no client context", async () => {
  const client = new MemoryPairingCodeClient();
  const clock = createClock();
  const store = createStore(client, clock);
  const exchange = new PairingExchange({
    store,
    controlServerOrigin: "https://control.example.test/",
  });
  const issued = await exchange.issue({ ownerUserId: "owner-server" });

  const attemptedOverride = await exchange.exchange({
    serverUrl: "https://control.example.test",
    pairingCode: issued.code,
    ownerUserId: "attacker",
    projectId: "project-from-client",
    restoreGeneration: 999,
  });
  assert.deepEqual(attemptedOverride, {
    status: "rejected",
    code: PAIRING_EXCHANGE_REJECTED_CODE,
  });
  assert.equal(client.getRecord(issued.record.pairingCodeId)?.status, "PENDING");

  const accepted = await exchange.exchange({
    serverUrl: "https://control.example.test/",
    pairingCode: issued.code,
  });
  assert.deepEqual(accepted, {
    status: "accepted",
    ownerUserId: "owner-server",
    canonicalOrigin: "https://control.example.test",
  });
  assert.equal("projectId" in accepted, false);
  assert.equal("pairingCode" in accepted, false);
  assert.equal("credential" in accepted, false);
});

test("client serialization contains only Server URL and Code, with stable invalid errors", () => {
  const code = "synthetic-pairing-code";
  const serialized = serializePairingClientRequest({
    serverUrl: "https://control.example.test/",
    pairingCode: code,
  });
  assert.deepEqual(JSON.parse(serialized), {
    serverUrl: "https://control.example.test",
    pairingCode: code,
  });
  assert.doesNotMatch(serialized, /ownerUserId|projectId|repository|credential/i);

  assert.throws(
    () => parsePairingClientRequest({ serverUrl: "https://control.example.test", pairingCode: code, ownerUserId: "attacker" }),
    (error: unknown) => {
      assert.ok(error instanceof PairingClientError);
      assert.equal(error.message, "Pairing client input is invalid.");
      assert.doesNotMatch(error.message, new RegExp(code));
      return true;
    },
  );
});

test("exchange maps storage failures to a stable error without exposing storage details", async () => {
  const secret = "synthetic-storage-secret";
  const failingStore: PairingCodeStore = {
    async issue(): Promise<never> {
      throw new Error(secret);
    },
    async consume(): Promise<never> {
      throw new Error(`${secret}-consume`);
    },
    async consumeAndRegister(): Promise<never> {
      throw new Error(`${secret}-register`);
    },
  };
  const exchange = new PairingExchange({
    store: failingStore,
    controlServerOrigin: "https://control.example.test",
  });

  await assert.rejects(
    () => exchange.issue({ ownerUserId: "owner" }),
    (error: unknown) => {
      assert.ok(error instanceof PairingExchangeError);
      assert.equal(error.message, "Pairing exchange is unavailable.");
      assert.doesNotMatch(error.message, new RegExp(secret));
      return true;
    },
  );

  await assert.rejects(
    () => exchange.exchange({ serverUrl: "https://control.example.test", pairingCode: "code" }),
    (error: unknown) => {
      assert.ok(error instanceof PairingExchangeError);
      assert.equal(error.code, "PAIRING_EXCHANGE_UNAVAILABLE");
      assert.doesNotMatch(error.message, new RegExp(secret));
      return true;
    },
  );
});

test("invalid Store configuration and invariant errors remain stable", () => {
  assert.equal(PAIRING_CODE_STORE_UNAVAILABLE_CODE, "PAIRING_CODE_STORE_UNAVAILABLE");
  assert.equal(PAIRING_CODE_INVARIANT_VIOLATION_CODE, "PAIRING_CODE_INVARIANT_VIOLATION");
  assert.throws(
    () => new PairingExchange({
      store: {
        issue: async () => {
          throw new Error("unused");
        },
        consume: async () => null,
        consumeAndRegister: async () => null,
      },
      controlServerOrigin: "https://control.example.test/path",
    }),
    (error: unknown) => {
      assert.ok(error instanceof PairingExchangeError);
      assert.equal(error.code, "PAIRING_EXCHANGE_CONFIGURATION_INVALID");
      return true;
    },
  );
});

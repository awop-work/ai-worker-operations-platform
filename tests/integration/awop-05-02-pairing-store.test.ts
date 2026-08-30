import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  PAIRING_CODE_STORE_UNAVAILABLE_CODE,
  PAIRING_CODE_TTL_MS,
  PairingCodeStoreError,
  PrismaPairingCodeStore,
  type PairingCodeRegistrationHandler,
} from "@/src/control-server/persistence/pairing-code-store.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const allowedOrigin = "https://control.example.test";

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

class DatabaseConfigurationError extends Error {
  constructor() {
    super("AWOP-05-02 dedicated database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let secondaryPrisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixturePairingCodeIds = new Set<string>();
const fixtureRunnerIds = new Set<string>();
const fixtureUserIds = new Set<string>();

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new DatabaseConfigurationError();
  }
  return prisma;
}

function secondaryDatabase(): PrismaClient {
  if (secondaryPrisma === undefined) {
    throw new DatabaseConfigurationError();
  }
  return secondaryPrisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-05-02-c0-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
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

async function insertUser(userId: string): Promise<void> {
  fixtureUserIds.add(userId);
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

async function currentGeneration(): Promise<bigint> {
  const current = await database().restoreGeneration.findFirst({
    where: { isCurrent: true },
    select: { generation: true },
  });
  assert.ok(current, "dedicated database must have a current restore generation");
  return current.generation;
}

before(async () => {
  if (!integrationOptIn) return;
  if (!databaseConfigurationValid) {
    throw new DatabaseConfigurationError();
  }

  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  secondaryPrisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  try {
    await prisma.$connect();
    await secondaryPrisma.$connect();
  } catch {
    throw new DatabaseConfigurationError();
  }
});

after(async () => {
  if (prisma === undefined) return;

  try {
    const pairingCodeIds = [...fixturePairingCodeIds];
    if (pairingCodeIds.length > 0) {
      await prisma.pairingCode.deleteMany({
        where: { pairingCodeId: { in: pairingCodeIds } },
      });
      assert.equal(
        await prisma.pairingCode.count({
          where: { pairingCodeId: { in: pairingCodeIds } },
        }),
        0,
      );
    }

    const userIds = [...fixtureUserIds];
    if (userIds.length > 0) {
      // Clean every Pairing row owned by a fixture User, including a row
      // created before an unexpected issue response prevented its ID from
      // being registered in fixturePairingCodeIds.
      await prisma.pairingCode.deleteMany({
        where: { ownerUserId: { in: userIds } },
      });
      assert.equal(
        await prisma.pairingCode.count({
          where: { ownerUserId: { in: userIds } },
        }),
        0,
      );
      await prisma.runner.deleteMany({
        where: { ownerUserId: { in: userIds } },
      });
      assert.equal(
        await prisma.runner.count({
          where: { ownerUserId: { in: userIds } },
        }),
        0,
      );
      await prisma.user.deleteMany({ where: { userId: { in: userIds } } });
      assert.equal(
        await prisma.user.count({ where: { userId: { in: userIds } } }),
        0,
      );
    }

    const runnerIds = [...fixtureRunnerIds];
    if (runnerIds.length > 0) {
      await prisma.runner.deleteMany({
        where: { runnerId: { in: runnerIds } },
      });
      assert.equal(
        await prisma.runner.count({ where: { runnerId: { in: runnerIds } } }),
        0,
      );
    }
  } finally {
    await secondaryPrisma?.$disconnect();
    await prisma.$disconnect();
    secondaryPrisma = undefined;
    prisma = undefined;
  }
});

test(
  "dedicated PostgreSQL Pairing record stores no bearer and honors server expiry",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("owner");
    await insertUser(userId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const issued = await store.issue({
      ownerUserId: userId,
      canonicalOrigin: `${allowedOrigin}/`,
    });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);

    const stored = await database().pairingCode.findUnique({
      where: { pairingCodeId: issued.record.pairingCodeId },
    });
    assert.ok(stored);
    assert.equal(stored.status, "PENDING");
    assert.equal(stored.ownerUserId, userId);
    assert.equal(stored.canonicalOrigin, allowedOrigin);
    assert.equal(stored.materialDigest === issued.code, false);
    assert.equal(stored.digestPurpose, "pairing-code");
    assert.equal(stored.digestVersion, 1);
    assert.equal(stored.restoreGeneration, await currentGeneration());

    clock.advance(PAIRING_CODE_TTL_MS);
    assert.equal(
      await store.consume({ code: issued.code, canonicalOrigin: allowedOrigin }),
      null,
    );
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.status,
      "PENDING",
    );
  },
);

test(
  "dedicated PostgreSQL atomic registration commits a Runner binding and replays it",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("registration-owner");
    await insertUser(userId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const issued = await store.issue({
      ownerUserId: userId,
      canonicalOrigin: allowedOrigin,
    });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);
    const runnerId = nextId("registered-runner");
    const registerRunner: PairingCodeRegistrationHandler = async (
      transaction,
      record,
      existingRunnerId,
    ) => {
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
          runnerId,
          ownerUserId: record.ownerUserId,
          displayName: "Local Runner",
          platform: "MACOS",
          status: "PAUSED",
        },
      });
      return created.runnerId;
    };

    const first = await store.consumeAndRegister(
      { code: issued.code, canonicalOrigin: allowedOrigin },
      registerRunner,
    );
    assert.ok(first);
    fixtureRunnerIds.add(first.runnerId);
    assert.equal(first.replayed, false);

    const replay = await store.consumeAndRegister(
      { code: issued.code, canonicalOrigin: allowedOrigin },
      registerRunner,
    );
    assert.ok(replay);
    assert.equal(replay.replayed, true);
    assert.equal(replay.runnerId, first.runnerId);
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.registeredRunnerId,
      runnerId,
    );
    assert.equal(
      await database().runner.count({ where: { ownerUserId: userId } }),
      1,
    );
  },
);

test(
  "dedicated PostgreSQL atomic registration rolls back Runner and Pairing on handler failure",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("rollback-owner");
    await insertUser(userId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const issued = await store.issue({
      ownerUserId: userId,
      canonicalOrigin: allowedOrigin,
    });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);
    const failedRunnerId = nextId("failed-runner");

    await assert.rejects(
      store.consumeAndRegister(
        { code: issued.code, canonicalOrigin: allowedOrigin },
        async (transaction, record, existingRunnerId) => {
          assert.equal(existingRunnerId, null);
          await transaction.runner.create({
            data: {
              runnerId: failedRunnerId,
              ownerUserId: record.ownerUserId,
              displayName: "Local Runner",
              platform: "MACOS",
              status: "PAUSED",
            },
          });
          throw new Error("synthetic registration failure");
        },
      ),
      (error: unknown) => {
        assert.ok(error instanceof PairingCodeStoreError);
        assert.equal(error.code, PAIRING_CODE_STORE_UNAVAILABLE_CODE);
        return true;
      },
    );
    const afterFailure = await database().pairingCode.findUnique({
      where: { pairingCodeId: issued.record.pairingCodeId },
    });
    assert.ok(afterFailure);
    assert.equal(afterFailure.status, "PENDING");
    assert.equal(afterFailure.registeredRunnerId, null);
    assert.equal(
      await database().runner.count({ where: { ownerUserId: userId } }),
      0,
    );

    const retriedRunnerId = nextId("retried-runner");
    const retried = await store.consumeAndRegister(
      { code: issued.code, canonicalOrigin: allowedOrigin },
      async (transaction, record, existingRunnerId) => {
        assert.equal(existingRunnerId, null);
        const created = await transaction.runner.create({
          data: {
            runnerId: retriedRunnerId,
            ownerUserId: record.ownerUserId,
            displayName: "Local Runner",
            platform: "MACOS",
            status: "PAUSED",
          },
        });
        return created.runnerId;
      },
    );
    assert.ok(retried);
    fixtureRunnerIds.add(retried.runnerId);
    assert.equal(retried.replayed, false);
    assert.equal(
      await database().runner.count({ where: { ownerUserId: userId } }),
      1,
    );
  },
);

test(
  "dedicated PostgreSQL conditional consume has one winner and rejects origin/replay",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("concurrent-owner");
    await insertUser(userId);
    const clock = createClock();
    const firstStore = new PrismaPairingCodeStore(database(), { now: clock.now });
    const secondStore = new PrismaPairingCodeStore(secondaryDatabase(), {
      now: clock.now,
    });
    const issued = await firstStore.issue({
      ownerUserId: userId,
      canonicalOrigin: allowedOrigin,
    });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);

    assert.equal(
      await firstStore.consume({
        code: issued.code,
        canonicalOrigin: "https://other.example.test",
      }),
      null,
    );
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.status,
      "PENDING",
    );

    const [first, second] = await Promise.all([
      firstStore.consume({ code: issued.code, canonicalOrigin: allowedOrigin }),
      secondStore.consume({ code: issued.code, canonicalOrigin: allowedOrigin }),
    ]);
    assert.equal([first, second].filter((value) => value !== null).length, 1);
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.status,
      "CONSUMED",
    );
    assert.equal(
      await secondStore.consume({ code: issued.code, canonicalOrigin: allowedOrigin }),
      null,
    );
  },
);

test(
  "dedicated PostgreSQL state transition rejects a revoked record without cleanup leakage",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("revoked-owner");
    await insertUser(userId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const issued = await store.issue({
      ownerUserId: userId,
      canonicalOrigin: allowedOrigin,
    });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);
    await database().pairingCode.update({
      where: { pairingCodeId: issued.record.pairingCodeId },
      data: { status: "REVOKED", version: { increment: 1 } },
    });

    assert.equal(
      await store.consume({ code: issued.code, canonicalOrigin: allowedOrigin }),
      null,
    );
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.status,
      "REVOKED",
    );
  },
);

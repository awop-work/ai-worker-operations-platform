import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  PairingExchange,
} from "@/src/control-server/pairing-exchange.js";
import {
  PAIRING_CODE_TTL_MS,
  PrismaPairingCodeStore,
} from "@/src/control-server/persistence/pairing-code-store.js";
import {
  PrismaRunnerRegistrationRepository,
  RUNNER_PLATFORM_MACOS,
  RUNNER_REGISTRATION_PAIRING_REJECTED_CODE,
  RUNNER_REGISTRATION_STATUS,
  RUNNER_REGISTRATION_UNAVAILABLE_CODE,
  RunnerRegistrationError,
} from "@/src/control-server/persistence/runner-registration.js";
import {
  runRunnerCli,
  type RunnerCliOperations,
  type RunnerRegistration,
} from "@/src/local-runner/cli.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const allowedOrigin = "https://control.example.test";
const baseTimestamp = "2026-08-30T00:00:00.000Z";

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
    super("AWOP-05-02 registration database configuration is invalid.");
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
  return `awop-05-02-c2-${process.pid}-${fixtureSequence}-${kind}`;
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
  set: (value: string) => void;
  advance: (milliseconds: number) => void;
} {
  let timestamp = Date.parse(baseTimestamp);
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

async function switchGeneration(
  from: bigint,
  to: bigint,
): Promise<void> {
  await secondaryDatabase().$transaction(async (transaction) => {
    await transaction.restoreGeneration.update({
      where: { generation: from },
      data: { isCurrent: false },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: to,
        isCurrent: true,
        activatedAt: new Date(baseTimestamp),
        reasonCode: "AWOP-05-02-R2-TEST",
      },
    });
  });
}

async function restoreGeneration(
  original: bigint,
  switched: bigint,
): Promise<void> {
  await database().$transaction(async (transaction) => {
    await transaction.restoreGeneration.update({
      where: { generation: switched },
      data: { isCurrent: false },
    });
    await transaction.restoreGeneration.update({
      where: { generation: original },
      data: { isCurrent: true },
    });
    await transaction.restoreGeneration.delete({
      where: { generation: switched },
    });
  });
}

function createRegistration(
  client: PrismaClient,
  pairingExchange: PairingExchange,
  runnerIdFactory?: () => string,
): PrismaRunnerRegistrationRepository {
  return new PrismaRunnerRegistrationRepository({
    client,
    pairingExchange,
    controlServerOrigin: allowedOrigin,
    ...(runnerIdFactory === undefined ? {} : { runnerIdFactory }),
  });
}

function cliOperations(
  registration: PrismaRunnerRegistrationRepository,
): RunnerCliOperations {
  return {
    register: (request) => registration.register(request),
    status: async () => ({ status: "unregistered" }),
    unregister: async () => ({ status: "unregistered" }),
  };
}

function registrationError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerRegistrationError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /control\.example|owner|project|path/iu);
    return true;
  };
}

before(async () => {
  if (!integrationOptIn) return;
  if (!databaseConfigurationValid) {
    throw new DatabaseConfigurationError();
  }

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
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
      await prisma.pairingCode.deleteMany({
        where: { ownerUserId: { in: userIds } },
      });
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
  "synthetic Issuer to C0 to C1 to C2 registers one PAUSED Runner with a safe response",
  { skip: !integrationOptIn },
  async () => {
    const ownerUserId = nextId("owner");
    await insertUser(ownerUserId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const exchange = new PairingExchange({
      store,
      controlServerOrigin: `${allowedOrigin}/`,
    });
    const registration = createRegistration(database(), exchange);
    const issued = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);

    const stdout: string[] = [];
    const stderr: string[] = [];
    const exitCode = await runRunnerCli(
      [
        "register",
        "--server-url",
        `${allowedOrigin}/`,
        "--pairing-code",
        issued.code,
      ],
      cliOperations(registration),
      {
        stdout: (message) => stdout.push(message),
        stderr: (message) => stderr.push(message),
      },
    );

    assert.equal(exitCode, 0);
    assert.deepEqual(stderr, []);
    assert.equal(stdout.length, 1);
    const response = JSON.parse(stdout[0] ?? "null") as Record<string, unknown>;
    assert.deepEqual(Object.keys(response).sort(), [
      "controlServerOrigin",
      "ownerUserId",
      "runnerId",
      "status",
    ]);
    assert.equal(response.status, "registered");
    assert.equal(response.ownerUserId, ownerUserId);
    assert.equal(response.controlServerOrigin, allowedOrigin);
    assert.equal(typeof response.runnerId, "string");
    assert.equal(stdout.join("").includes(issued.code), false);
    assert.doesNotMatch(stdout.join(""), /credential|project|repository|path/iu);

    const runnerId = response.runnerId;
    if (typeof runnerId !== "string") {
      throw new Error("registration response did not contain a Runner ID");
    }
    fixtureRunnerIds.add(runnerId);
    const stored = await database().runner.findUnique({
      where: { runnerId },
    });
    assert.ok(stored);
    assert.equal(stored.ownerUserId, ownerUserId);
    assert.equal(stored.platform, RUNNER_PLATFORM_MACOS);
    assert.equal(stored.status, RUNNER_REGISTRATION_STATUS);
    assert.equal(stored.version, 0);
    assert.equal(
      await database().runnerBinding.count({ where: { runnerId } }),
      0,
    );

    const replay = await registration.register({
      serverUrl: allowedOrigin,
      pairingCode: issued.code,
    });
    assert.deepEqual(replay, {
      status: "registered",
      runnerId,
      ownerUserId,
      controlServerOrigin: allowedOrigin,
    });
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.registeredRunnerId,
      runnerId,
    );
    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      1,
    );
  },
);

test(
  "expired, tampered, different-origin, and client-context requests have no Runner side effect",
  { skip: !integrationOptIn },
  async () => {
    const ownerUserId = nextId("failure-owner");
    await insertUser(ownerUserId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const exchange = new PairingExchange({
      store,
      controlServerOrigin: allowedOrigin,
    });
    const registration = createRegistration(database(), exchange);

    const expired = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(expired.record.pairingCodeId);
    clock.advance(PAIRING_CODE_TTL_MS);
    await assert.rejects(
      registration.register({
        serverUrl: allowedOrigin,
        pairingCode: expired.code,
      }),
      registrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
    );
    clock.set(baseTimestamp);

    const tampered = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(tampered.record.pairingCodeId);
    await assert.rejects(
      registration.register({
        serverUrl: allowedOrigin,
        pairingCode: `${tampered.code}-tampered`,
      }),
      registrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
    );

    const differentOrigin = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(differentOrigin.record.pairingCodeId);
    await assert.rejects(
      registration.register({
        serverUrl: "https://other.example.test",
        pairingCode: differentOrigin.code,
      }),
      registrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
    );

    const clientContext = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(clientContext.record.pairingCodeId);
    await assert.rejects(
      registration.register({
        serverUrl: allowedOrigin,
        pairingCode: clientContext.code,
        runnerId: "client-runner",
        ownerUserId: "client-owner",
        projectId: "client-project",
      }),
      registrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
    );

    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      0,
    );
    assert.equal(
      await database().runnerBinding.count({
        where: { runner: { ownerUserId } },
      }),
      0,
    );
    for (const pairingCodeId of [
      differentOrigin.record.pairingCodeId,
      clientContext.record.pairingCodeId,
    ]) {
      assert.equal(
        (await database().pairingCode.findUnique({ where: { pairingCodeId } }))
          ?.status,
        "PENDING",
      );
    }
  },
);

test(
  "Runner create failure rolls back Pairing consumption and permits a retry",
  { skip: !integrationOptIn },
  async () => {
    const ownerUserId = nextId("rollback-owner");
    await insertUser(ownerUserId);
    const clock = createClock();
    const store = new PrismaPairingCodeStore(database(), { now: clock.now });
    const exchange = new PairingExchange({
      store,
      controlServerOrigin: allowedOrigin,
    });
    const collisionRunnerId = nextId("collision");
    await database().runner.create({
      data: {
        runnerId: collisionRunnerId,
        ownerUserId,
        displayName: "Existing Runner",
        platform: RUNNER_PLATFORM_MACOS,
        status: RUNNER_REGISTRATION_STATUS,
      },
    });
    fixtureRunnerIds.add(collisionRunnerId);

    let attempts = 0;
    const registration = createRegistration(
      database(),
      exchange,
      () => {
        attempts += 1;
        return attempts === 1 ? collisionRunnerId : nextId("retry-runner");
      },
    );
    const issued = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);

    await assert.rejects(
      registration.register({
        serverUrl: allowedOrigin,
        pairingCode: issued.code,
      }),
      registrationError(RUNNER_REGISTRATION_UNAVAILABLE_CODE),
    );
    const afterFailure = await database().pairingCode.findUnique({
      where: { pairingCodeId: issued.record.pairingCodeId },
    });
    assert.ok(afterFailure);
    assert.equal(afterFailure.status, "PENDING");
    assert.equal(afterFailure.registeredRunnerId, null);
    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      1,
    );

    const retry = await registration.register({
      serverUrl: allowedOrigin,
      pairingCode: issued.code,
    });
    assert.equal(retry.status, "registered");
    fixtureRunnerIds.add(retry.runnerId);
    assert.notEqual(retry.runnerId, collisionRunnerId);
    assert.equal(
      (await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      }))?.registeredRunnerId,
      retry.runnerId,
    );
    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      2,
    );
  },
);

test(
  "Restore Generation switch before Pairing commit rolls back the Runner and Code",
  { skip: !integrationOptIn },
  async () => {
    const ownerUserId = nextId("generation-owner");
    await insertUser(ownerUserId);
    const clock = createClock();
    const originalGeneration = await currentGeneration();
    const switchedGeneration = originalGeneration + 1n;
    let generationSwitched = false;
    const hookedClient = database().$extends({
      query: {
        pairingCode: {
          async updateMany({ args, query }) {
            if (!generationSwitched) {
              generationSwitched = true;
              await switchGeneration(originalGeneration, switchedGeneration);
            }
            return query(args);
          },
        },
      },
    });
    const store = new PrismaPairingCodeStore(
      hookedClient as unknown as PrismaClient,
      { now: clock.now },
    );
    const exchange = new PairingExchange({
      store,
      controlServerOrigin: allowedOrigin,
    });
    const registration = createRegistration(database(), exchange);
    const issued = await exchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);

    try {
      await assert.rejects(
        registration.register({
          serverUrl: allowedOrigin,
          pairingCode: issued.code,
        }),
        registrationError(
          RUNNER_REGISTRATION_PAIRING_REJECTED_CODE,
        ),
      );
      assert.equal(generationSwitched, true);
      const afterRace = await database().pairingCode.findUnique({
        where: { pairingCodeId: issued.record.pairingCodeId },
      });
      assert.ok(afterRace);
      assert.equal(afterRace.status, "PENDING");
      assert.equal(afterRace.registeredRunnerId, null);
      assert.equal(
        await database().runner.count({ where: { ownerUserId } }),
        0,
      );
    } finally {
      if (generationSwitched) {
        await restoreGeneration(originalGeneration, switchedGeneration);
      }
    }
  },
);

test(
  "concurrent C2 registration consumes a valid Code once and creates one Runner",
  { skip: !integrationOptIn },
  async () => {
    const ownerUserId = nextId("concurrent-owner");
    await insertUser(ownerUserId);
    const clock = createClock();
    const firstStore = new PrismaPairingCodeStore(database(), { now: clock.now });
    const secondStore = new PrismaPairingCodeStore(secondaryDatabase(), {
      now: clock.now,
    });
    const firstExchange = new PairingExchange({
      store: firstStore,
      controlServerOrigin: allowedOrigin,
    });
    const secondExchange = new PairingExchange({
      store: secondStore,
      controlServerOrigin: allowedOrigin,
    });
    const firstRegistration = createRegistration(database(), firstExchange);
    const secondRegistration = createRegistration(
      secondaryDatabase(),
      secondExchange,
    );
    const issued = await firstExchange.issue({ ownerUserId });
    fixturePairingCodeIds.add(issued.record.pairingCodeId);
    const request = {
      serverUrl: allowedOrigin,
      pairingCode: issued.code,
    };

    const results = await Promise.allSettled([
      firstRegistration.register(request),
      secondRegistration.register(request),
    ]);
    const successful = results.filter(
      (result): result is PromiseFulfilledResult<RunnerRegistration> =>
        result.status === "fulfilled",
    );
    assert.equal(successful.length, 1);
    assert.equal(
      results.filter((result) => result.status === "rejected").length,
      1,
    );
    const winner = successful[0]?.value;
    assert.ok(winner);
    const runnerId = winner.runnerId;
    fixtureRunnerIds.add(runnerId);
    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      1,
    );
    assert.equal(
      await database().runnerBinding.count({ where: { runnerId } }),
      0,
    );

    assert.deepEqual(
      await firstRegistration.register(request),
      winner,
    );
    assert.equal(
      await database().runner.count({ where: { ownerUserId } }),
      1,
    );
  },
);

import assert from "node:assert/strict";
import test from "node:test";
import type {
  Prisma,
  PrismaClient,
  Runner as PrismaRunner,
} from "@prisma/client";

import {
  PairingExchange,
  type PairingExchangeResult,
} from "@/src/control-server/pairing-exchange.js";
import {
  PrismaRunnerRegistrationRepository,
  RUNNER_PLATFORM_MACOS,
  RUNNER_REGISTRATION_DISPLAY_NAME,
  RUNNER_REGISTRATION_PAIRING_REJECTED_CODE,
  RUNNER_REGISTRATION_STATUS,
  RUNNER_REGISTRATION_UNAVAILABLE_CODE,
  RunnerRegistrationError,
} from "@/src/control-server/persistence/runner-registration.js";
import {
  runRunnerCli,
  type RunnerCliOperations,
} from "@/src/local-runner/cli.js";
import type {
  IssuedPairingCode,
  PairingCodeConsumeInput,
  PairingCodeRegistrationHandler,
  PairingCodeRegistrationResult,
  PairingCodeRecord,
  PairingCodeStore,
} from "@/src/control-server/persistence/pairing-code-store.js";

const ORIGIN = "https://control.example.test";
const VALID_CODE = "synthetic-pairing-code";
const OWNER = "owner-server";
const FIXED_TIME = new Date("2026-08-30T00:00:00.000Z");

function pairingRecord(
  ownerUserId = OWNER,
  canonicalOrigin = ORIGIN,
  status: "PENDING" | "CONSUMED" = "PENDING",
  registeredRunnerId: string | null = null,
): PairingCodeRecord {
  return Object.freeze({
    pairingCodeId: "pairing-record-1",
    materialDigest: "a".repeat(64),
    digestPurpose: "pairing-code",
    digestVersion: 1,
    ownerUserId,
    canonicalOrigin,
    restoreGeneration: 1n,
    status,
    issuedAt: new Date(FIXED_TIME.getTime()),
    expiresAt: new Date(FIXED_TIME.getTime() + 10 * 60 * 1000),
    consumedAt:
      status === "CONSUMED" ? new Date(FIXED_TIME.getTime() + 1) : null,
    registeredRunnerId,
    version: status === "CONSUMED" ? 1 : 0,
    createdAt: new Date(FIXED_TIME.getTime()),
    updatedAt: new Date(FIXED_TIME.getTime() + 1),
  });
}

class MemoryPairingStore implements PairingCodeStore {
  private registrationInProgress = false;

  consumed = false;
  registeredRunnerId: string | null = null;
  consumeCalls = 0;
  accept = true;
  returnedOrigin = ORIGIN;

  constructor(private readonly transaction: Prisma.TransactionClient) {}

  async issue(): Promise<IssuedPairingCode> {
    return {
      code: VALID_CODE,
      record: pairingRecord(),
    };
  }

  async consume(input: PairingCodeConsumeInput): Promise<PairingCodeRecord | null> {
    this.consumeCalls += 1;
    if (
      !this.accept ||
      this.consumed ||
      input.code !== VALID_CODE ||
      input.canonicalOrigin !== ORIGIN
    ) {
      return null;
    }
    this.consumed = true;
    return pairingRecord(OWNER, this.returnedOrigin, "CONSUMED");
  }

  async consumeAndRegister(
    input: PairingCodeConsumeInput,
    handler: PairingCodeRegistrationHandler,
  ): Promise<PairingCodeRegistrationResult | null> {
    this.consumeCalls += 1;
    if (
      !this.accept ||
      input.code !== VALID_CODE ||
      input.canonicalOrigin !== ORIGIN
    ) {
      return null;
    }

    if (this.consumed) {
      if (this.registeredRunnerId === null) return null;
      const record = pairingRecord(
        OWNER,
        this.returnedOrigin,
        "CONSUMED",
        this.registeredRunnerId,
      );
      const replayedRunnerId = await handler(
        this.transaction,
        record,
        this.registeredRunnerId,
      );
      assert.equal(replayedRunnerId, this.registeredRunnerId);
      return {
        record,
        runnerId: this.registeredRunnerId,
        replayed: true,
      };
    }

    if (this.registrationInProgress) return null;
    this.registrationInProgress = true;
    try {
      if (this.returnedOrigin !== ORIGIN) {
        this.consumed = true;
        this.registeredRunnerId = "server-runner-origin-mismatch";
        return {
          record: pairingRecord(
            OWNER,
            this.returnedOrigin,
            "CONSUMED",
            this.registeredRunnerId,
          ),
          runnerId: this.registeredRunnerId,
          replayed: false,
        };
      }
      const record = pairingRecord(OWNER, this.returnedOrigin, "PENDING");
      const runnerId = await handler(this.transaction, record, null);
      this.registeredRunnerId = runnerId;
      this.consumed = true;
      const consumedRecord = pairingRecord(
        OWNER,
        this.returnedOrigin,
        "CONSUMED",
        runnerId,
      );
      return { record: consumedRecord, runnerId, replayed: false };
    } finally {
      this.registrationInProgress = false;
    }
  }
}

type RunnerCreateArgs = Readonly<{
  data: Prisma.RunnerUncheckedCreateInput;
}>;

function createMemoryRunnerClient(options: Readonly<{ fail?: boolean }> = {}) {
  const rows: PrismaRunner[] = [];
  let fail = options.fail === true;
  let createCalls = 0;

  const runner = {
    async create(input: RunnerCreateArgs): Promise<PrismaRunner> {
      createCalls += 1;
      if (fail) {
        throw new Error("synthetic persistence failure");
      }

      const timestamp = new Date(FIXED_TIME.getTime());
      const row: PrismaRunner = {
        runnerId: input.data.runnerId,
        ownerUserId: input.data.ownerUserId,
        displayName: input.data.displayName,
        platform: input.data.platform,
        status: input.data.status,
        version: input.data.version ?? 0,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      rows.push(row);
      return { ...row };
    },
    async findUnique(input: Readonly<{ where: { runnerId: string } }>): Promise<PrismaRunner | null> {
      const row = rows.find((candidate) => candidate.runnerId === input.where.runnerId);
      return row === undefined ? null : { ...row };
    },
  };

  const transaction = { runner } as unknown as Prisma.TransactionClient;
  const client = {
    runner,
    async $transaction<T>(
      callback: (transaction: Prisma.TransactionClient) => Promise<T>,
    ): Promise<T> {
      return callback(transaction);
    },
  } as unknown as PrismaClient;

  return {
    client,
    transaction,
    rows,
    setFail(value: boolean) {
      fail = value;
    },
    get createCalls() {
      return createCalls;
    },
  };
}

function createFixture(options: Readonly<{ fail?: boolean }> = {}) {
  const runnerClient = createMemoryRunnerClient(options);
  const pairingStore = new MemoryPairingStore(runnerClient.transaction);
  const pairingExchange = new PairingExchange({
    store: pairingStore,
    controlServerOrigin: `${ORIGIN}/`,
  });
  let runnerSequence = 0;
  const registration = new PrismaRunnerRegistrationRepository({
    client: runnerClient.client,
    pairingExchange,
    controlServerOrigin: ORIGIN,
    runnerIdFactory: () => {
      runnerSequence += 1;
      return `server-runner-${runnerSequence}`;
    },
  });

  return { pairingStore, runnerClient, registration };
}

function isRegistrationError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerRegistrationError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /synthetic-pairing-code|control\.example/iu);
    return true;
  };
}

function validRequest(): Record<string, string> {
  return {
    serverUrl: `${ORIGIN}/`,
    pairingCode: VALID_CODE,
  };
}

test("registration persists a server-issued Runner identity in PAUSED state", async () => {
  const { registration, runnerClient } = createFixture();

  const result = await registration.register(validRequest());

  assert.deepEqual(result, {
    status: "registered",
    runnerId: "server-runner-1",
    ownerUserId: OWNER,
    controlServerOrigin: ORIGIN,
  });
  assert.equal(runnerClient.createCalls, 1);
  assert.deepEqual(runnerClient.rows, [
    {
      runnerId: "server-runner-1",
      ownerUserId: OWNER,
      displayName: RUNNER_REGISTRATION_DISPLAY_NAME,
      platform: RUNNER_PLATFORM_MACOS,
      status: RUNNER_REGISTRATION_STATUS,
      version: 0,
      createdAt: FIXED_TIME,
      updatedAt: FIXED_TIME,
    },
  ]);
  assert.notEqual(runnerClient.rows[0]?.status, "AVAILABLE");
});

test("client-selected Runner, Owner, and Project context is rejected before persistence", async () => {
  const { registration, pairingStore, runnerClient } = createFixture();

  await assert.rejects(
    registration.register({
      ...validRequest(),
      runnerId: "client-runner",
      ownerUserId: "client-owner",
      projectId: "client-project",
    }),
    isRegistrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
  );

  assert.equal(pairingStore.consumeCalls, 0);
  assert.equal(runnerClient.createCalls, 0);
  assert.equal(runnerClient.rows.length, 0);
});

test("tampered, expired, different-origin, and different-owner inputs have no Runner side effect", async () => {
  const cases: Array<{
    name: string;
    request: unknown;
    configure?: (store: MemoryPairingStore) => void;
  }> = [
    {
      name: "tampered code",
      request: { serverUrl: ORIGIN, pairingCode: `${VALID_CODE}-tampered` },
    },
    {
      name: "expired code",
      request: validRequest(),
      configure: (store) => {
        store.accept = false;
      },
    },
    {
      name: "different origin",
      request: { serverUrl: "https://other.example.test", pairingCode: VALID_CODE },
    },
    {
      name: "different owner context",
      request: { ...validRequest(), ownerUserId: "other-owner" },
    },
  ];

  for (const currentCase of cases) {
    const { registration, pairingStore, runnerClient } = createFixture();
    currentCase.configure?.(pairingStore);

    await assert.rejects(
      registration.register(currentCase.request),
      isRegistrationError(RUNNER_REGISTRATION_PAIRING_REJECTED_CODE),
    );
    assert.equal(runnerClient.createCalls, 0);
    assert.equal(runnerClient.rows.length, 0);
  }
});

test("an accepted result with a mismatched Origin fails closed before Runner persistence", async () => {
  const { registration, pairingStore, runnerClient } = createFixture();
  pairingStore.returnedOrigin = "https://other.example.test";

  await assert.rejects(
    registration.register(validRequest()),
    isRegistrationError(RUNNER_REGISTRATION_UNAVAILABLE_CODE),
  );
  assert.equal(runnerClient.createCalls, 0);
  assert.equal(runnerClient.rows.length, 0);
});

test("a response-loss retry replays the same Runner without creating a second one", async () => {
  const { registration, pairingStore, runnerClient } = createFixture();

  const first = await registration.register(validRequest());
  const replay = await registration.register(validRequest());

  assert.deepEqual(replay, first);
  assert.equal(pairingStore.consumeCalls, 2);
  assert.equal(runnerClient.createCalls, 1);
  assert.equal(runnerClient.rows.length, 1);
});

test("concurrent registration has exactly one exchange winner and one Runner row", async () => {
  const { registration, pairingStore, runnerClient } = createFixture();

  const results = await Promise.allSettled([
    registration.register(validRequest()),
    registration.register(validRequest()),
  ]);

  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(pairingStore.consumeCalls, 2);
  assert.equal(runnerClient.createCalls, 1);
  assert.equal(runnerClient.rows.length, 1);

  const winner = results.find(
    (result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof registration.register>>> =>
      result.status === "fulfilled",
  );
  assert.ok(winner);
  assert.deepEqual(await registration.register(validRequest()), winner.value);
});

test("C1 CLI composition exposes only the safe server binding result", async () => {
  const { registration, runnerClient } = createFixture();
  const stdout: string[] = [];
  const stderr: string[] = [];
  const operations: RunnerCliOperations = {
    register: (request) => registration.register(request),
    status: async () => ({ status: "unregistered" }),
    unregister: async () => ({ status: "unregistered" }),
  };

  const exitCode = await runRunnerCli(
    [
      "register",
      "--server-url",
      `${ORIGIN}/`,
      "--pairing-code",
      VALID_CODE,
    ],
    operations,
    {
      stdout: (message) => stdout.push(message),
      stderr: (message) => stderr.push(message),
    },
  );

  assert.equal(exitCode, 0);
  assert.deepEqual(stderr, []);
  assert.equal(stdout.length, 1);
  const response = JSON.parse(stdout[0] ?? "null") as PairingExchangeResult & {
    runnerId?: string;
  };
  assert.deepEqual(response, {
    status: "registered",
    runnerId: "server-runner-1",
    ownerUserId: OWNER,
    controlServerOrigin: ORIGIN,
  });
  assert.doesNotMatch(stdout.join(""), /pairing-code|credential|project|path/iu);
  assert.equal(runnerClient.rows.length, 1);
  assert.equal(runnerClient.rows[0]?.status, RUNNER_REGISTRATION_STATUS);
});

test("Runner persistence failure rolls back Pairing consumption and can be retried", async () => {
  const { registration, pairingStore, runnerClient } = createFixture({ fail: true });

  await assert.rejects(
    registration.register(validRequest()),
    isRegistrationError(RUNNER_REGISTRATION_UNAVAILABLE_CODE),
  );
  assert.equal(pairingStore.consumed, false);
  assert.equal(pairingStore.registeredRunnerId, null);

  runnerClient.setFail(false);
  const retry = await registration.register(validRequest());
  assert.equal(retry.status, "registered");

  assert.equal(pairingStore.consumeCalls, 2);
  assert.equal(runnerClient.createCalls, 2);
  assert.equal(runnerClient.rows.length, 1);
});

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  PrismaApplicationSessionStore,
  type HmacKeyNamespace,
  type HmacKeyResolver,
} from "../../src/auth/application-session-store.js";
import { ApplicationSessionService } from "../../src/auth/application-session.js";
import { PrismaOAuthStateStore } from "../../src/auth/oauth-state-store.js";

const configuredDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const integrationEnabled =
  process.env.RUN_DATABASE_INTEGRATION === "1" &&
  configuredDatabaseUrl !== undefined &&
  (() => {
    try {
      const parsed = new URL(configuredDatabaseUrl);
      return (
        ["postgres:", "postgresql:"].includes(parsed.protocol) &&
        localHosts.has(parsed.hostname) &&
        parsed.pathname.slice(1) === "awop_test"
      );
    } catch {
      return false;
    }
  })();

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("database integration is not enabled");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `auth-session-${process.pid}-${fixtureSequence}-${kind}`;
}

function createKeyResolver(): HmacKeyResolver {
  const keys = new Map<string, Uint8Array>();
  const key = (namespace: HmacKeyNamespace, version: number): Uint8Array => {
    const keyId = `${namespace.environment}:${namespace.purpose}:${version}`;
    const existing = keys.get(keyId);
    if (existing !== undefined) return existing;
    const generated = randomBytes(32);
    keys.set(keyId, generated);
    return generated;
  };

  return {
    currentVersion: () => 1,
    versions: () => [1],
    resolve: (descriptor) => key(descriptor, descriptor.version),
  };
}

function createClock(): { now: () => Date; advance: (milliseconds: number) => void } {
  let timestamp = Date.parse("2026-08-25T00:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

async function execute(
  client: PrismaClient | Prisma.TransactionClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function withFixture(
  work: (fixture: Readonly<{ userId: string }>) => Promise<void>,
): Promise<void> {
  const userId = nextId("user");
  const githubNumericId = BigInt(Date.now()) * 1000n + BigInt(fixtureSequence);
  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      `
        INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      userId,
      githubNumericId,
      userId,
    );
  });

  try {
    await work({ userId });
  } finally {
    await database().$transaction(async (transaction) => {
      await execute(
        transaction,
        "DELETE FROM application_sessions WHERE user_id = $1",
        userId,
      );
      await execute(
        transaction,
        "DELETE FROM oauth_states WHERE hmac_environment = $1",
        "integration-test",
      );
      await execute(
        transaction,
        "DELETE FROM users WHERE user_id = $1",
        userId,
      );
    });
  }
}

before(async () => {
  if (!integrationEnabled) return;
  assert.ok(configuredDatabaseUrl);
  prisma = new PrismaClient({
    datasources: { db: { url: configuredDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "Prisma persistence survives reload and rejects rotated, revoked, and expired sessions",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async ({ userId }) => {
      const clock = createClock();
      const service = new ApplicationSessionService({
        store: new PrismaApplicationSessionStore(database()),
        environment: "integration-test",
        keyResolver: createKeyResolver(),
        idleExpiryMinutes: 30,
        now: clock.now,
      });

      const issued = await service.issue(userId);
      assert.ok(await service.authenticate(issued.material));
      const persisted = await database().applicationSession.findUnique({
        where: { applicationSessionId: issued.session.applicationSessionId },
      });
      assert.ok(persisted);
      assert.notEqual(persisted.materialDigest, issued.material);

      const rotated = await service.rotate(issued.material);
      assert.ok(rotated);
      assert.equal(await service.authenticate(issued.material), null);
      assert.ok(await service.authenticate(rotated.material));
      assert.equal(await service.revoke(rotated.material), true);
      assert.equal(await service.authenticate(rotated.material), null);
    });
  },
);

test(
  "Prisma Application Session expires at the idle boundary and is no longer active",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async ({ userId }) => {
      const clock = createClock();
      const service = new ApplicationSessionService({
        store: new PrismaApplicationSessionStore(database()),
        environment: "integration-test",
        keyResolver: createKeyResolver(),
        idleExpiryMinutes: 30,
        now: clock.now,
      });

      const issued = await service.issue(userId);
      clock.advance(30 * 60 * 1000);
      assert.equal(await service.authenticate(issued.material), null);

      const persisted = await database().applicationSession.findUnique({
        where: { applicationSessionId: issued.session.applicationSessionId },
      });
      assert.ok(persisted);
      assert.equal(persisted.status, "EXPIRED");
      assert.notEqual(persisted.status, "ACTIVE");
    });
  },
);

test(
  "Prisma OAuth State persistence consumes once and applies five-minute server expiry",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async () => {
      const clock = createClock();
      const stateStore = new PrismaOAuthStateStore(database(), {
        environment: "integration-test",
        keyResolver: createKeyResolver(),
        now: clock.now,
      });
      const issued = await stateStore.issue({
        providerId: "provider",
        callbackRouteId: "callback",
        transactionBinding: "transaction",
      });
      assert.equal(
        issued.state.expiresAt.getTime() - issued.state.issuedAt.getTime(),
        5 * 60 * 1000,
      );

      const consumed = await stateStore.consume({
        material: issued.material,
        providerId: "provider",
        callbackRouteId: "callback",
        transactionBinding: "transaction",
      });
      assert.equal(consumed?.status, "CONSUMED");
      assert.equal(
        await stateStore.consume({
          material: issued.material,
          providerId: "provider",
          callbackRouteId: "callback",
          transactionBinding: "transaction",
        }),
        null,
      );

      const expired = await stateStore.issue({
        providerId: "provider",
        callbackRouteId: "callback",
        transactionBinding: "transaction-2",
      });
      clock.advance(5 * 60 * 1000);
      assert.equal(
        await stateStore.consume({
          material: expired.material,
          providerId: "provider",
          callbackRouteId: "callback",
          transactionBinding: "transaction-2",
        }),
        null,
      );
    });
  },
);

test(
  "Prisma OAuth State rejects provider, callback, and transaction binding mismatches",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async () => {
      const clock = createClock();
      const stateStore = new PrismaOAuthStateStore(database(), {
        environment: "integration-test",
        keyResolver: createKeyResolver(),
        now: clock.now,
      });
      const input = {
        providerId: "provider",
        callbackRouteId: "callback",
        transactionBinding: "transaction",
      };

      const rejectMismatch = async (
        consumeInput: typeof input,
      ): Promise<void> => {
        const issued = await stateStore.issue(input);
        assert.equal(
          await stateStore.consume({ material: issued.material, ...consumeInput }),
          null,
        );
        const persisted = await database().oAuthState.findUnique({
          where: { oauthStateId: issued.state.oauthStateId },
        });
        assert.ok(persisted);
        assert.equal(persisted.status, "REVOKED");
        assert.notEqual(persisted.status, "PENDING");
      };

      await rejectMismatch({
        providerId: "other-provider",
        callbackRouteId: input.callbackRouteId,
        transactionBinding: input.transactionBinding,
      });
      await rejectMismatch({
        providerId: input.providerId,
        callbackRouteId: "other-callback",
        transactionBinding: input.transactionBinding,
      });
      await rejectMismatch({
        providerId: input.providerId,
        callbackRouteId: input.callbackRouteId,
        transactionBinding: "other-transaction",
      });
    });
  },
);

test(
  "Prisma OAuth State concurrent consume succeeds once and rejects replay",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async () => {
      const clock = createClock();
      const resolver = createKeyResolver();
      const firstStore = new PrismaOAuthStateStore(database(), {
        environment: "integration-test",
        keyResolver: resolver,
        now: clock.now,
      });
      const secondStore = new PrismaOAuthStateStore(database(), {
        environment: "integration-test",
        keyResolver: resolver,
        now: clock.now,
      });
      const input = {
        providerId: "provider",
        callbackRouteId: "callback",
        transactionBinding: "concurrent-transaction",
      };
      const issued = await firstStore.issue(input);

      // Each consume call opens an independent Prisma transaction against PostgreSQL.
      const [first, second] = await Promise.all([
        firstStore.consume({ material: issued.material, ...input }),
        secondStore.consume({ material: issued.material, ...input }),
      ]);
      assert.equal((first === null ? 0 : 1) + (second === null ? 0 : 1), 1);

      const persisted = await database().oAuthState.findUnique({
        where: { oauthStateId: issued.state.oauthStateId },
      });
      assert.ok(persisted);
      assert.equal(persisted.status, "CONSUMED");
      assert.equal(
        await firstStore.consume({ material: issued.material, ...input }),
        null,
      );
    });
  },
);

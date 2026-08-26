import assert from "node:assert/strict";
import test from "node:test";
import type {
  ApplicationSession as PrismaApplicationSession,
  OAuthState as PrismaOAuthState,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import { ApplicationSessionService } from "../../src/auth/application-session.js";
import {
  APPLICATION_SESSION_HMAC_PURPOSE,
  type HmacKeyResolver,
} from "../../src/auth/application-session-store.js";
import {
  OAUTH_STATE_HMAC_PURPOSE,
  OAUTH_STATE_TTL_MS,
  PrismaOAuthStateStore,
} from "../../src/auth/oauth-state-store.js";
import { createApplicationSessionRuntime } from "../../src/auth/application-session-runtime.js";

type SessionCreateArgs = Readonly<{
  data: Prisma.ApplicationSessionUncheckedCreateInput;
}>;

type OAuthStateCreateArgs = Readonly<{
  data: Prisma.OAuthStateUncheckedCreateInput;
}>;

function cloneDate(value: Date | string): Date {
  return value instanceof Date ? new Date(value.getTime()) : new Date(value);
}

class RuntimePrismaClient {
  readonly currentGeneration = 7n;
  readonly sessionRows: PrismaApplicationSession[] = [];
  readonly oauthStateRows: PrismaOAuthState[] = [];
  sessionCreateCount = 0;
  oauthStateCreateCount = 0;

  readonly restoreGeneration = {
    findFirst: async () => ({ generation: this.currentGeneration }),
  };

  readonly applicationSession = {
    create: async ({ data }: SessionCreateArgs): Promise<PrismaApplicationSession> => {
      const issuedAt = cloneDate(data.issuedAt);
      const row: PrismaApplicationSession = {
        applicationSessionId: data.applicationSessionId,
        materialDigest: data.materialDigest,
        hmacEnvironment: data.hmacEnvironment,
        hmacPurpose: data.hmacPurpose,
        digestVersion: data.digestVersion,
        userId: data.userId,
        restoreGeneration: BigInt(data.restoreGeneration),
        status: data.status,
        issuedAt,
        lastActivityAt: cloneDate(data.lastActivityAt),
        idleExpiresAt: cloneDate(data.idleExpiresAt),
        absoluteExpiresAt: cloneDate(data.absoluteExpiresAt),
        revokedAt: null,
        rotatedAt: null,
        version: data.version ?? 0,
        createdAt: cloneDate(issuedAt),
        updatedAt: cloneDate(issuedAt),
      };
      this.sessionRows.push(row);
      this.sessionCreateCount += 1;
      return row;
    },
  };

  readonly oAuthState = {
    create: async ({ data }: OAuthStateCreateArgs): Promise<PrismaOAuthState> => {
      const issuedAt = cloneDate(data.issuedAt);
      const row: PrismaOAuthState = {
        oauthStateId: data.oauthStateId,
        materialDigest: data.materialDigest,
        hmacEnvironment: data.hmacEnvironment,
        hmacPurpose: data.hmacPurpose,
        digestVersion: data.digestVersion,
        providerId: data.providerId,
        callbackRouteId: data.callbackRouteId,
        transactionBinding: data.transactionBinding,
        restoreGeneration: BigInt(data.restoreGeneration),
        status: data.status,
        issuedAt,
        expiresAt: cloneDate(data.expiresAt),
        consumedAt: null,
        revokedAt: null,
        version: data.version ?? 0,
        createdAt: cloneDate(issuedAt),
        updatedAt: cloneDate(issuedAt),
      };
      this.oauthStateRows.push(row);
      this.oauthStateCreateCount += 1;
      return row;
    },
  };

  async $transaction<T>(
    callback: (transaction: this) => Promise<T>,
  ): Promise<T> {
    return callback(this);
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

function createKeyResolver(): HmacKeyResolver & { readonly resolveCalls: number } {
  const key = new Uint8Array(32).fill(7);
  let resolveCalls = 0;
  return {
    get resolveCalls() {
      return resolveCalls;
    },
    currentVersion() {
      return 1;
    },
    versions() {
      return [1];
    },
    resolve() {
      resolveCalls += 1;
      return key;
    },
  };
}

test("composes the injected Prisma client and auth dependencies", async () => {
  const client = new RuntimePrismaClient();
  const keyResolver = createKeyResolver();
  const now = () => new Date("2026-08-25T00:00:00.000Z");
  const runtime = createApplicationSessionRuntime({
    prisma: client.asPrismaClient(),
    environment: "test",
    keyResolver,
    idleExpiryMinutes: 30,
    now,
  });

  assert.ok(runtime.applicationSession instanceof ApplicationSessionService);
  assert.ok(runtime.oauthState instanceof PrismaOAuthStateStore);
  assert.equal(Object.isFrozen(runtime), true);
  assert.equal(keyResolver.resolveCalls, 0);

  const issuedSession = await runtime.applicationSession.issue("user-1");
  const issuedOAuthState = await runtime.oauthState.issue({
    providerId: "provider",
    callbackRouteId: "callback",
    transactionBinding: "transaction",
  });

  assert.equal(client.sessionCreateCount, 1);
  assert.equal(client.oauthStateCreateCount, 1);
  assert.equal(client.sessionRows[0]?.hmacEnvironment, "test");
  assert.equal(client.sessionRows[0]?.hmacPurpose, APPLICATION_SESSION_HMAC_PURPOSE);
  assert.equal(client.oauthStateRows[0]?.hmacEnvironment, "test");
  assert.equal(client.oauthStateRows[0]?.hmacPurpose, OAUTH_STATE_HMAC_PURPOSE);
  assert.equal(
    issuedSession.session.idleExpiresAt.getTime() - issuedSession.session.issuedAt.getTime(),
    30 * 60 * 1000,
  );
  assert.equal(
    issuedOAuthState.state.expiresAt.getTime() - issuedOAuthState.state.issuedAt.getTime(),
    OAUTH_STATE_TTL_MS,
  );
  assert.ok(keyResolver.resolveCalls > 0);
});

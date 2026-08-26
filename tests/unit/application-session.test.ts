import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import type {
  OAuthState as PrismaOAuthState,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  APPLICATION_SESSION_HMAC_PURPOSE,
  APPLICATION_SESSION_IDLE_MINUTES,
  type ApplicationSessionRecord,
  type ApplicationSessionStore,
  type ApplicationSessionStoreRotation,
  type HmacKeyNamespace,
  type HmacKeyResolver,
  deriveHmacDigest,
} from "../../src/auth/application-session-store.js";
import { ApplicationSessionService } from "../../src/auth/application-session.js";
import {
  OAUTH_STATE_TTL_MS,
  PrismaOAuthStateStore,
} from "../../src/auth/oauth-state-store.js";

type MutableApplicationSessionRecord = {
  -readonly [Key in keyof ApplicationSessionRecord]: ApplicationSessionRecord[Key];
};

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

class MemoryApplicationSessionStore implements ApplicationSessionStore {
  currentGeneration = 1n;
  readonly records = new Map<string, MutableApplicationSessionRecord>();

  async getCurrentRestoreGeneration(): Promise<bigint> {
    return this.currentGeneration;
  }

  async create(input: Parameters<ApplicationSessionStore["create"]>[0]): Promise<ApplicationSessionRecord> {
    const createdAt = cloneDate(input.issuedAt);
    const record: MutableApplicationSessionRecord = {
      ...input,
      issuedAt: cloneDate(input.issuedAt),
      lastActivityAt: cloneDate(input.lastActivityAt),
      idleExpiresAt: cloneDate(input.idleExpiresAt),
      absoluteExpiresAt: cloneDate(input.absoluteExpiresAt),
      revokedAt: null,
      rotatedAt: null,
      createdAt,
      updatedAt: cloneDate(createdAt),
    };
    this.records.set(record.applicationSessionId, record);
    return record;
  }

  async findByDigest(
    input: Parameters<ApplicationSessionStore["findByDigest"]>[0],
  ): Promise<ApplicationSessionRecord | null> {
    for (const record of this.records.values()) {
      if (
        record.materialDigest === input.materialDigest &&
        record.hmacEnvironment === input.hmacEnvironment &&
        record.digestVersion === input.digestVersion
      ) {
        return record;
      }
    }
    return null;
  }

  async expire(input: Parameters<ApplicationSessionStore["expire"]>[0]): Promise<boolean> {
    const record = this.records.get(input.applicationSessionId);
    if (
      record === undefined ||
      record.status !== "ACTIVE" ||
      record.version !== input.expectedVersion
    ) {
      return false;
    }
    record.status = "EXPIRED";
    record.version += 1;
    return true;
  }

  async revoke(input: Parameters<ApplicationSessionStore["revoke"]>[0]): Promise<boolean> {
    const record = this.records.get(input.applicationSessionId);
    if (
      record === undefined ||
      record.status !== "ACTIVE" ||
      record.version !== input.expectedVersion
    ) {
      return false;
    }
    record.status = "REVOKED";
    record.revokedAt = cloneDate(input.now);
    record.version += 1;
    record.updatedAt = cloneDate(input.now);
    return true;
  }

  async touchIdle(input: Parameters<ApplicationSessionStore["touchIdle"]>[0]): Promise<ApplicationSessionRecord | null> {
    const record = this.records.get(input.applicationSessionId);
    if (
      record === undefined ||
      record.status !== "ACTIVE" ||
      record.version !== input.expectedVersion ||
      record.idleExpiresAt.getTime() <= input.now.getTime() ||
      record.absoluteExpiresAt.getTime() <= input.now.getTime()
    ) {
      return null;
    }
    record.lastActivityAt = cloneDate(input.now);
    record.idleExpiresAt = cloneDate(input.idleExpiresAt);
    record.version += 1;
    record.updatedAt = cloneDate(input.now);
    return record;
  }

  async rotate(input: ApplicationSessionStoreRotation): Promise<ApplicationSessionRecord | null> {
    const previous = this.records.get(input.previous.applicationSessionId);
    if (
      previous === undefined ||
      previous.status !== "ACTIVE" ||
      previous.version !== input.previous.version ||
      previous.restoreGeneration !== this.currentGeneration
    ) {
      return null;
    }
    previous.status = "ROTATED";
    previous.rotatedAt = cloneDate(input.now);
    previous.version += 1;
    previous.updatedAt = cloneDate(input.now);
    return this.create(input.replacement);
  }
}

type FakeOAuthStateWhere = Readonly<{
  oauthStateId?: string;
  materialDigest?: string;
  hmacEnvironment?: string;
  hmacPurpose?: string;
  digestVersion?: number;
  providerId?: string;
  callbackRouteId?: string;
  transactionBinding?: string;
  restoreGeneration?: bigint;
  status?: string;
  version?: number;
  expiresAt?: Readonly<{ gt: Date }>;
}>;

type FakeOAuthStateUpdate = Readonly<{
  status?: string;
  version?: Readonly<{ increment: number }>;
  consumedAt?: Date;
  revokedAt?: Date;
}>;

type FakeOAuthStateDelegate = Readonly<{
  findFirst(input: Readonly<{ where: FakeOAuthStateWhere }>): Promise<PrismaOAuthState | null>;
  create(input: Readonly<{ data: Prisma.OAuthStateUncheckedCreateInput }>): Promise<PrismaOAuthState>;
  findUnique(input: Readonly<{ where: Readonly<{ oauthStateId: string }> }>): Promise<PrismaOAuthState | null>;
  updateMany(input: Readonly<{ where: FakeOAuthStateWhere; data: FakeOAuthStateUpdate }>): Promise<{ count: number }>;
}>;

type FakeOAuthStateTransaction = Readonly<{
  restoreGeneration: Readonly<{
    findFirst(): Promise<{ generation: bigint } | null>;
  }>;
  oAuthState: FakeOAuthStateDelegate;
}>;

/**
 * Controlled unit-test fake for the narrow Prisma surface used by OAuth State.
 * updateMany applies its where/version check synchronously; it does not model
 * PostgreSQL transaction isolation or prove the production database behavior.
 */
class MemoryOAuthStateClient {
  currentGeneration = 1n;
  private readonly records = new Map<string, PrismaOAuthState>();
  private readonly delegate: FakeOAuthStateDelegate = {
    findFirst: (input) => this.findFirst(input),
    create: (input) => this.create(input),
    findUnique: (input) => this.findUnique(input),
    updateMany: (input) => this.updateMany(input),
  };
  private readonly transaction: FakeOAuthStateTransaction = {
    restoreGeneration: {
      findFirst: async () => ({ generation: this.currentGeneration }),
    },
    oAuthState: this.delegate,
  };
  readonly oAuthState = this.delegate;

  async $transaction<T>(
    callback: (transaction: FakeOAuthStateTransaction) => Promise<T>,
  ): Promise<T> {
    return callback(this.transaction);
  }

  getRecord(oauthStateId: string): PrismaOAuthState | undefined {
    const record = this.records.get(oauthStateId);
    return record === undefined ? undefined : this.cloneRecord(record);
  }

  /** The production store needs a PrismaClient, so keep the test-double cast at this boundary. */
  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }

  private async findFirst(input: Readonly<{ where: FakeOAuthStateWhere }>): Promise<PrismaOAuthState | null> {
    for (const record of this.records.values()) {
      if (this.matches(record, input.where)) {
        return this.cloneRecord(record);
      }
    }
    return null;
  }

  private async create(
    input: Readonly<{ data: Prisma.OAuthStateUncheckedCreateInput }>,
  ): Promise<PrismaOAuthState> {
    const issuedAt = this.cloneDate(input.data.issuedAt);
    const record: PrismaOAuthState = {
      oauthStateId: input.data.oauthStateId,
      materialDigest: input.data.materialDigest,
      hmacEnvironment: input.data.hmacEnvironment,
      hmacPurpose: input.data.hmacPurpose,
      digestVersion: input.data.digestVersion,
      providerId: input.data.providerId,
      callbackRouteId: input.data.callbackRouteId,
      transactionBinding: input.data.transactionBinding,
      restoreGeneration: BigInt(input.data.restoreGeneration),
      status: input.data.status,
      issuedAt,
      expiresAt: this.cloneDate(input.data.expiresAt),
      consumedAt: null,
      revokedAt: null,
      version: input.data.version ?? 0,
      createdAt: this.cloneDate(issuedAt),
      updatedAt: this.cloneDate(issuedAt),
    };
    this.records.set(record.oauthStateId, record);
    return this.cloneRecord(record);
  }

  private async findUnique(
    input: Readonly<{ where: Readonly<{ oauthStateId: string }> }>,
  ): Promise<PrismaOAuthState | null> {
    const record = this.records.get(input.where.oauthStateId);
    return record === undefined ? null : this.cloneRecord(record);
  }

  private async updateMany(
    input: Readonly<{ where: FakeOAuthStateWhere; data: FakeOAuthStateUpdate }>,
  ): Promise<{ count: number }> {
    const oauthStateId = input.where.oauthStateId;
    const record = oauthStateId === undefined ? undefined : this.records.get(oauthStateId);
    if (record === undefined || !this.matches(record, input.where)) {
      return { count: 0 };
    }

    if (input.data.status !== undefined) {
      record.status = input.data.status;
    }
    if (input.data.version !== undefined) {
      record.version += input.data.version.increment;
    }
    if (input.data.consumedAt !== undefined) {
      record.consumedAt = this.cloneDate(input.data.consumedAt);
    }
    if (input.data.revokedAt !== undefined) {
      record.revokedAt = this.cloneDate(input.data.revokedAt);
    }
    return { count: 1 };
  }

  private matches(record: PrismaOAuthState, where: FakeOAuthStateWhere): boolean {
    if (where.oauthStateId !== undefined && record.oauthStateId !== where.oauthStateId) return false;
    if (where.materialDigest !== undefined && record.materialDigest !== where.materialDigest) return false;
    if (where.hmacEnvironment !== undefined && record.hmacEnvironment !== where.hmacEnvironment) return false;
    if (where.hmacPurpose !== undefined && record.hmacPurpose !== where.hmacPurpose) return false;
    if (where.digestVersion !== undefined && record.digestVersion !== where.digestVersion) return false;
    if (where.providerId !== undefined && record.providerId !== where.providerId) return false;
    if (where.callbackRouteId !== undefined && record.callbackRouteId !== where.callbackRouteId) return false;
    if (where.transactionBinding !== undefined && record.transactionBinding !== where.transactionBinding) return false;
    if (where.restoreGeneration !== undefined && record.restoreGeneration !== where.restoreGeneration) return false;
    if (where.status !== undefined && record.status !== where.status) return false;
    if (where.version !== undefined && record.version !== where.version) return false;
    if (
      where.expiresAt !== undefined &&
      record.expiresAt.getTime() <= where.expiresAt.gt.getTime()
    ) {
      return false;
    }
    return true;
  }

  private cloneRecord(record: PrismaOAuthState): PrismaOAuthState {
    return {
      ...record,
      issuedAt: this.cloneDate(record.issuedAt),
      expiresAt: this.cloneDate(record.expiresAt),
      consumedAt: record.consumedAt === null ? null : this.cloneDate(record.consumedAt),
      revokedAt: record.revokedAt === null ? null : this.cloneDate(record.revokedAt),
      createdAt: this.cloneDate(record.createdAt),
      updatedAt: this.cloneDate(record.updatedAt),
    };
  }

  private cloneDate(value: Date | string): Date {
    return value instanceof Date ? new Date(value.getTime()) : new Date(value);
  }
}

function createKeyResolver(): HmacKeyResolver & { current: number } {
  const keys = new Map<string, Uint8Array>();
  let current = 1;
  const key = (namespace: HmacKeyNamespace, version: number): Uint8Array => {
    const keyId = `${namespace.environment}:${namespace.purpose}:${version}`;
    const existing = keys.get(keyId);
    if (existing !== undefined) return existing;
    const generated = randomBytes(32);
    keys.set(keyId, generated);
    return generated;
  };

  return {
    get current() {
      return current;
    },
    set current(value: number) {
      current = value;
    },
    currentVersion() {
      return current;
    },
    versions() {
      return [1, 2];
    },
    resolve(descriptor) {
      return key(descriptor, descriptor.version);
    },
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

function createService(
  store: MemoryApplicationSessionStore,
  resolver: HmacKeyResolver,
  clock: ReturnType<typeof createClock>,
  idleExpiryMinutes?: (typeof APPLICATION_SESSION_IDLE_MINUTES)[number],
): ApplicationSessionService {
  return new ApplicationSessionService({
    store,
    environment: "test",
    keyResolver: resolver,
    idleExpiryMinutes,
    now: clock.now,
  });
}

function createOAuthStateStore(
  client: MemoryOAuthStateClient,
  resolver: HmacKeyResolver,
  clock: ReturnType<typeof createClock>,
): PrismaOAuthStateStore {
  return new PrismaOAuthStateStore(client.asPrismaClient(), {
    environment: "test",
    keyResolver: resolver,
    now: clock.now,
  });
}

test("issue stores only the versioned digest and applies default idle and absolute expiry", async () => {
  const store = new MemoryApplicationSessionStore();
  const resolver = createKeyResolver();
  const clock = createClock();
  const service = createService(store, resolver, clock);

  const issued = await service.issue("user-1");
  assert.equal(issued.session.idleExpiresAt.getTime() - issued.session.issuedAt.getTime(), 60 * 60 * 1000);
  assert.equal(issued.session.absoluteExpiresAt.getTime() - issued.session.issuedAt.getTime(), 24 * 60 * 60 * 1000);
  const stored = [...store.records.values()][0];
  assert.ok(stored);
  assert.notEqual(stored.materialDigest, issued.material);
  assert.equal(
    JSON.stringify(stored, (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value,
    ).includes(issued.material),
    false,
  );
  assert.ok(await service.authenticate(issued.material));
});

test("only explicit user operation updates idle expiry and it never extends absolute expiry", async () => {
  const store = new MemoryApplicationSessionStore();
  const resolver = createKeyResolver();
  const clock = createClock();
  const service = createService(store, resolver, clock, 30);
  const issued = await service.issue("user-1");
  const absoluteExpiry = issued.session.absoluteExpiresAt.getTime();

  clock.advance(10 * 60 * 1000);
  const authenticated = await service.authenticate(issued.material);
  assert.ok(authenticated);
  assert.equal(authenticated.idleExpiresAt.getTime(), issued.session.idleExpiresAt.getTime());

  const updated = await service.recordUserOperation(issued.material);
  assert.ok(updated);
  assert.equal(updated.idleExpiresAt.getTime(), Date.parse("2026-08-25T00:40:00.000Z"));
  assert.equal(updated.absoluteExpiresAt.getTime(), absoluteExpiry);
});

test("rotation atomically rejects the old material and preserves the original absolute boundary", async () => {
  const store = new MemoryApplicationSessionStore();
  const resolver = createKeyResolver();
  const clock = createClock();
  const service = createService(store, resolver, clock);
  const issued = await service.issue("user-1");
  clock.advance(30 * 60 * 1000);

  const rotated = await service.rotate(issued.material);
  assert.ok(rotated);
  assert.notEqual(rotated.material, issued.material);
  assert.equal(rotated.session.absoluteExpiresAt.getTime(), issued.session.absoluteExpiresAt.getTime());
  assert.equal(rotated.session.version, issued.session.version + 1);
  assert.equal(await service.authenticate(issued.material), null);
  assert.ok(await service.authenticate(rotated.material));
});

test("expiry, logout revocation, and restore-generation changes reject reuse", async () => {
  const store = new MemoryApplicationSessionStore();
  const resolver = createKeyResolver();
  const clock = createClock();
  const service = createService(store, resolver, clock, 30);

  const expired = await service.issue("user-1");
  clock.advance(30 * 60 * 1000);
  assert.equal(await service.authenticate(expired.material), null);
  assert.equal([...store.records.values()][0]?.status, "EXPIRED");

  const loggedOut = await service.issue("user-1");
  assert.equal(await service.revoke(loggedOut.material), true);
  assert.equal(await service.revoke(loggedOut.material), false);
  assert.equal(await service.authenticate(loggedOut.material), null);

  const beforeRestore = await service.issue("user-1");
  store.currentGeneration = 2n;
  assert.equal(await service.authenticate(beforeRestore.material), null);
  const record = [...store.records.values()].find(
    (candidate) => candidate.applicationSessionId === beforeRestore.session.applicationSessionId,
  );
  assert.equal(record?.status, "REVOKED");
});

test("digest purpose and environment are part of the server-side HMAC boundary", () => {
  const resolver = createKeyResolver();
  const material = randomBytes(32).toString("base64url");
  const sessionDigest = deriveHmacDigest({
    material,
    environment: "test",
    purpose: APPLICATION_SESSION_HMAC_PURPOSE,
    version: 1,
    keyResolver: resolver,
  });
  const otherPurposeDigest = deriveHmacDigest({
    material,
    environment: "test",
    purpose: "oauth-state",
    version: 1,
    keyResolver: resolver,
  });
  const otherEnvironmentDigest = deriveHmacDigest({
    material,
    environment: "other-test",
    purpose: APPLICATION_SESSION_HMAC_PURPOSE,
    version: 1,
    keyResolver: resolver,
  });
  assert.notEqual(sessionDigest, otherPurposeDigest);
  assert.notEqual(sessionDigest, otherEnvironmentDigest);
});

test("OAuth State issue uses the Server clock, five-minute TTL, and exact expiry boundary", async () => {
  const client = new MemoryOAuthStateClient();
  const resolver = createKeyResolver();
  const clock = createClock();
  const store = createOAuthStateStore(client, resolver, clock);
  const input = {
    providerId: "provider",
    callbackRouteId: "callback",
    transactionBinding: "transaction",
  };

  const issued = await store.issue(input);
  assert.equal(issued.state.issuedAt.getTime(), Date.parse("2026-08-25T00:00:00.000Z"));
  assert.equal(
    issued.state.expiresAt.getTime() - issued.state.issuedAt.getTime(),
    OAUTH_STATE_TTL_MS,
  );
  const stored = client.getRecord(issued.state.oauthStateId);
  assert.ok(stored);
  assert.equal(stored.status, "PENDING");
  assert.notEqual(stored.materialDigest, issued.material);
  assert.equal(
    JSON.stringify(stored, (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value,
    ).includes(issued.material),
    false,
  );

  clock.advance(OAUTH_STATE_TTL_MS - 1);
  const beforeBoundary = await store.consume({ material: issued.material, ...input });
  assert.equal(beforeBoundary?.status, "CONSUMED");

  const boundary = await store.issue({ ...input, transactionBinding: "boundary" });
  clock.advance(OAUTH_STATE_TTL_MS);
  assert.equal(
    await store.consume({
      material: boundary.material,
      ...input,
      transactionBinding: "boundary",
    }),
    null,
  );
  assert.equal(client.getRecord(boundary.state.oauthStateId)?.status, "EXPIRED");
});

test("OAuth State rejects binding mismatch, tampering, restore mismatch, and expiry without success", async () => {
  const client = new MemoryOAuthStateClient();
  const resolver = createKeyResolver();
  const clock = createClock();
  const store = createOAuthStateStore(client, resolver, clock);
  const input = {
    providerId: "provider",
    callbackRouteId: "callback",
    transactionBinding: "transaction",
  };

  const providerMismatch = await store.issue(input);
  assert.equal(
    await store.consume({
      material: providerMismatch.material,
      providerId: "other-provider",
      callbackRouteId: input.callbackRouteId,
      transactionBinding: input.transactionBinding,
    }),
    null,
  );
  assert.equal(client.getRecord(providerMismatch.state.oauthStateId)?.status, "REVOKED");

  const callbackMismatch = await store.issue(input);
  assert.equal(
    await store.consume({
      material: callbackMismatch.material,
      providerId: input.providerId,
      callbackRouteId: "other-callback",
      transactionBinding: input.transactionBinding,
    }),
    null,
  );
  assert.equal(client.getRecord(callbackMismatch.state.oauthStateId)?.status, "REVOKED");

  const transactionMismatch = await store.issue(input);
  assert.equal(
    await store.consume({
      material: transactionMismatch.material,
      providerId: input.providerId,
      callbackRouteId: input.callbackRouteId,
      transactionBinding: "other-transaction",
    }),
    null,
  );
  assert.equal(client.getRecord(transactionMismatch.state.oauthStateId)?.status, "REVOKED");

  const tampered = await store.issue(input);
  assert.equal(
    await store.consume({ material: `${tampered.material}tampered`, ...input }),
    null,
  );
  assert.equal(client.getRecord(tampered.state.oauthStateId)?.status, "PENDING");

  const restoreMismatch = await store.issue(input);
  client.currentGeneration = 2n;
  assert.equal(
    await store.consume({ material: restoreMismatch.material, ...input }),
    null,
  );
  assert.equal(client.getRecord(restoreMismatch.state.oauthStateId)?.status, "EXPIRED");

  client.currentGeneration = 1n;
  const expired = await store.issue({ ...input, transactionBinding: "expired" });
  clock.advance(OAUTH_STATE_TTL_MS);
  assert.equal(
    await store.consume({
      material: expired.material,
      ...input,
      transactionBinding: "expired",
    }),
    null,
  );
  assert.equal(client.getRecord(expired.state.oauthStateId)?.status, "EXPIRED");
});

test("OAuth State conditional version update permits only one controlled concurrent consume", async () => {
  const client = new MemoryOAuthStateClient();
  const resolver = createKeyResolver();
  const clock = createClock();
  const store = createOAuthStateStore(client, resolver, clock);
  const input = {
    providerId: "provider",
    callbackRouteId: "callback",
    transactionBinding: "transaction",
  };
  const issued = await store.issue(input);

  const [first, second] = await Promise.all([
    store.consume({ material: issued.material, ...input }),
    store.consume({ material: issued.material, ...input }),
  ]);
  assert.equal([first, second].filter((result) => result !== null).length, 1);
  assert.equal(client.getRecord(issued.state.oauthStateId)?.status, "CONSUMED");
  assert.equal(
    await store.consume({ material: issued.material, ...input }),
    null,
  );
});

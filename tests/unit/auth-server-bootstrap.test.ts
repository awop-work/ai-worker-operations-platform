import assert from "node:assert/strict";
import test from "node:test";
import type {
  ApplicationSession as PrismaApplicationSession,
  OAuthState as PrismaOAuthState,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  AUTH_SERVER_PROVIDER_CONFIGURATION_INVALID,
  AuthServerProviderConfigurationError,
  createAuthServerProviderComposition,
  createAuthServerProvider,
  type AuthServerAuditRouteDependencies,
  type AuthServerProviderDependencies,
  type AuthServerRequestRouteDependencies,
} from "@/src/auth/server-bootstrap.js";
import {
  createOpaqueMaterial,
  type HmacKeyDescriptor,
  type HmacKeyResolver,
} from "@/src/auth/application-session-store.js";
import type { ProjectAuthorizationDecision } from
  "@/src/control-server/authorization/project-authorization.js";
import type { RequestApiPort } from "@/src/control-server/request/request-api.js";
import type {
  InternalApiLimitProfile,
  InternalApiRequest,
} from "@/src/awop-protocol/internal-api-contract";

class ProviderPrismaClient {
  findCalls = 0;
  readonly currentGeneration = 7n;
  readonly oauthStateRows: PrismaOAuthState[] = [];
  readonly sessionRows: PrismaApplicationSession[] = [];

  private cloneDate(value: Date | string): Date {
    return value instanceof Date ? new Date(value.getTime()) : new Date(value);
  }

  readonly applicationSession = {
    findFirst: async (): Promise<null> => {
      this.findCalls += 1;
      return null;
    },
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.ApplicationSessionUncheckedCreateInput;
    }>): Promise<PrismaApplicationSession> => {
      const issuedAt = this.cloneDate(data.issuedAt);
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
        lastActivityAt: this.cloneDate(data.lastActivityAt),
        idleExpiresAt: this.cloneDate(data.idleExpiresAt),
        absoluteExpiresAt: this.cloneDate(data.absoluteExpiresAt),
        revokedAt: null,
        rotatedAt: null,
        version: data.version ?? 0,
        createdAt: this.cloneDate(issuedAt),
        updatedAt: this.cloneDate(issuedAt),
      };
      this.sessionRows.push(row);
      return row;
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: this.currentGeneration,
    }),
  };

  readonly oAuthState = {
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.OAuthStateUncheckedCreateInput;
    }>): Promise<PrismaOAuthState> => {
      const issuedAt = this.cloneDate(data.issuedAt);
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
        expiresAt: this.cloneDate(data.expiresAt),
        consumedAt: null,
        revokedAt: null,
        version: data.version ?? 0,
        createdAt: this.cloneDate(issuedAt),
        updatedAt: this.cloneDate(issuedAt),
      };
      this.oauthStateRows.push(row);
      return row;
    },
    findFirst: async ({
      where,
    }: Readonly<{
      where: Readonly<Record<string, unknown>>;
    }>): Promise<PrismaOAuthState | null> => {
      const row = this.oauthStateRows.find((candidate) =>
        this.matchesState(candidate, where),
      );
      return row === undefined ? null : { ...row };
    },
    findUnique: async ({
      where,
    }: Readonly<{
      where: Readonly<{ oauthStateId: string }>;
    }>): Promise<PrismaOAuthState | null> => {
      const row = this.oauthStateRows.find(
        (candidate) => candidate.oauthStateId === where.oauthStateId,
      );
      return row === undefined ? null : { ...row };
    },
    updateMany: async ({
      where,
      data,
    }: Readonly<{
      where: Readonly<Record<string, unknown>>;
      data: Readonly<Record<string, unknown>>;
    }>): Promise<{ count: number }> => {
      const row = this.oauthStateRows.find((candidate) =>
        this.matchesState(candidate, where),
      );
      if (row === undefined) {
        return { count: 0 };
      }

      if (typeof data.status === "string") {
        row.status = data.status;
      }
      if (data.consumedAt instanceof Date) {
        row.consumedAt = this.cloneDate(data.consumedAt);
      }
      if (data.revokedAt instanceof Date) {
        row.revokedAt = this.cloneDate(data.revokedAt);
      }
      if (
        typeof data.version === "object" &&
        data.version !== null &&
        "increment" in data.version &&
        typeof data.version.increment === "number"
      ) {
        row.version += data.version.increment;
      }
      row.updatedAt = this.cloneDate(row.updatedAt);
      return { count: 1 };
    },
  };

  private matchesState(
    row: PrismaOAuthState,
    where: Readonly<Record<string, unknown>>,
  ): boolean {
    const scalarKeys = [
      "materialDigest",
      "hmacEnvironment",
      "hmacPurpose",
      "digestVersion",
      "providerId",
      "callbackRouteId",
      "transactionBinding",
      "restoreGeneration",
      "status",
      "version",
    ] as const;
    for (const key of scalarKeys) {
      if (where[key] !== undefined && where[key] !== row[key]) {
        return false;
      }
    }

    const expiresAt = where.expiresAt;
    if (
      typeof expiresAt === "object" &&
      expiresAt !== null &&
      "gt" in expiresAt &&
      expiresAt.gt instanceof Date &&
      row.expiresAt.getTime() <= expiresAt.gt.getTime()
    ) {
      return false;
    }

    return true;
  }

  async $transaction<T>(callback: (transaction: this) => Promise<T>): Promise<T> {
    return callback(this);
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class ProviderKeyResolver implements HmacKeyResolver {
  resolveCalls = 0;
  readonly descriptors: HmacKeyDescriptor[] = [];

  currentVersion(): number {
    return 1;
  }

  versions(): readonly number[] {
    return [1];
  }

  resolve(descriptor: HmacKeyDescriptor): Uint8Array {
    this.resolveCalls += 1;
    this.descriptors.push(descriptor);
    return new Uint8Array([1]);
  }
}

function createDependencies(): {
  dependencies: AuthServerProviderDependencies;
  keyResolver: ProviderKeyResolver;
  prisma: ProviderPrismaClient;
} {
  const prisma = new ProviderPrismaClient();
  const keyResolver = new ProviderKeyResolver();

  return {
    dependencies: {
      prisma: prisma.asPrismaClient(),
      hmacEnvironment: "test",
      keyResolver,
      appBaseUrl: "https://app.example.test/",
      secure: true,
      idleExpiryMinutes: 30,
      now: () => new Date("2026-08-25T00:00:00.000Z"),
      internalApiRequestValidator: <TPayload = unknown>(
        value: unknown,
        limitProfile: InternalApiLimitProfile,
      ): InternalApiRequest<TPayload> => {
        void limitProfile;
        return value as InternalApiRequest<TPayload>;
      },
    },
    keyResolver,
    prisma,
  };
}

function isProviderConfigurationError(error: unknown): boolean {
  assert.ok(error instanceof AuthServerProviderConfigurationError);
  assert.equal(error.code, AUTH_SERVER_PROVIDER_CONFIGURATION_INVALID);
  assert.equal(error.message, "Auth Server provider configuration is invalid.");
  return true;
}

function createRouteBridges(): Readonly<{
  request: AuthServerRequestRouteDependencies;
  audit: AuthServerAuditRouteDependencies;
}> {
  const authenticate = async () => null;
  const authorize = async (): Promise<ProjectAuthorizationDecision> => ({
    outcome: "DENIED",
  });
  const unavailable = async (): Promise<never> => {
    throw new Error("test route API method was not expected to run");
  };
  const requestApi: RequestApiPort = {
    create: unavailable,
    read: unavailable,
    transition: unavailable,
    withdraw: unavailable,
    appendConversationMessage: unavailable,
    listConversationMessages: unavailable,
  };

  return Object.freeze({
    request: Object.freeze({
      authenticate,
      authorize,
      requestApi,
      allowedOrigin: "https://app.example.test",
    }),
    audit: Object.freeze({
      authenticate,
      authorize,
      search: async () => [],
      resolveVisibility: async () => true,
      read: async () => null,
    }),
  });
}

test("forwards injected Request and Audit bridges by reference", () => {
  const { dependencies } = createDependencies();
  const bridges = createRouteBridges();
  const composition = createAuthServerProviderComposition({
    ...dependencies,
    internalApiLimitProfile: { maxPayloadBytes: 4096 },
    ...bridges,
  });

  assert.deepEqual(Object.keys(composition.route).sort(), [
    "allowedOrigin",
    "audit",
    "browserBoundary",
    "request",
    "revoke",
    "secure",
  ]);
  assert.equal(Object.isFrozen(composition.route), true);
  assert.equal(Object.isFrozen(composition.route.browserBoundary), true);
  assert.equal(composition.route.browserBoundary?.limitProfile.maxPayloadBytes, 4096);
  assert.strictEqual(
    composition.route.browserBoundary?.authenticate,
    bridges.request.authenticate,
  );
  assert.strictEqual(
    composition.route.browserBoundary?.authorize,
    bridges.request.authorize,
  );
  assert.strictEqual(composition.route.request, bridges.request);
  assert.strictEqual(composition.route.audit, bridges.audit);
  assert.strictEqual(
    composition.route.request?.authenticate,
    composition.route.audit?.authenticate,
  );
  assert.strictEqual(
    composition.route.request?.authorize,
    composition.route.audit?.authorize,
  );
  assert.strictEqual(
    composition.route.request?.requestApi,
    bridges.request.requestApi,
  );
  assert.strictEqual(composition.route.audit?.search, bridges.audit.search);
  assert.strictEqual(composition.route.audit?.read, bridges.audit.read);
});

test("rejects a Composition with different Browser auth boundaries", () => {
  const { dependencies } = createDependencies();
  const bridges = createRouteBridges();
  const differentAuthenticate = async () => null;

  assert.throws(
    () =>
      createAuthServerProviderComposition({
        ...dependencies,
        internalApiLimitProfile: { maxPayloadBytes: 4096 },
        request: bridges.request,
        audit: {
          ...bridges.audit,
          authenticate: differentAuthenticate,
        },
      }),
    isProviderConfigurationError,
  );
});

test("publishes only immutable Route dependencies", async () => {
  const { dependencies, keyResolver } = createDependencies();
  const provider = createAuthServerProvider(dependencies);

  assert.deepEqual(Object.keys(provider).sort(), [
    "allowedOrigin",
    "revoke",
    "secure",
  ]);
  assert.equal(Object.isFrozen(provider), true);
  assert.equal(provider.allowedOrigin, "https://app.example.test");
  assert.equal(provider.secure, true);
  assert.equal("applicationSession" in provider, false);
  assert.equal("oauthState" in provider, false);
  assert.equal("prisma" in provider, false);
  assert.equal("keyResolver" in provider, false);
  assert.equal("appBaseUrl" in provider, false);
  assert.equal(await provider.revoke(null), false);
  assert.equal(keyResolver.resolveCalls, 0);
});

test("publishes a narrow OAuth bridge when identity upsert is injected", async () => {
  const { dependencies } = createDependencies();
  const upsertInputs: unknown[] = [];
  const authorizationUrl = "https://provider.example.test/authorize";
  const githubProvider = {
    createAuthorizationUrl: (state: unknown): string => {
      assert.equal(typeof state, "string");
      return authorizationUrl;
    },
    authenticate: async (code: unknown) => {
      assert.equal(typeof code, "string");
      return Object.freeze({
        githubNumericId: 42n,
        githubAccountName: "account",
      });
    },
  };
  const upsertGithubIdentity = async (input: {
    githubNumericId: bigint;
    githubAccountName: string;
  }): Promise<{ userId: string }> => {
    upsertInputs.push(input);
    return { userId: "user-1" };
  };
  const composition = createAuthServerProviderComposition({
    ...dependencies,
    githubProvider,
    upsertGithubIdentity,
  });

  assert.deepEqual(Object.keys(composition).sort(), ["oauth", "route"]);
  assert.deepEqual(Object.keys(composition.route).sort(), [
    "allowedOrigin",
    "revoke",
    "secure",
  ]);
  assert.ok(composition.oauth);
  assert.deepEqual(Object.keys(composition.oauth).sort(), [
    "authenticate",
    "consumeState",
    "createAuthorizationUrl",
    "issueApplicationSession",
    "issueState",
    "secure",
    "upsertGithubIdentity",
  ]);
  assert.equal(
    composition.oauth.createAuthorizationUrl,
    githubProvider.createAuthorizationUrl,
  );
  assert.equal(composition.oauth.authenticate, githubProvider.authenticate);
  assert.equal(composition.oauth.upsertGithubIdentity, upsertGithubIdentity);
  assert.equal(composition.oauth.secure, true);

  assert.equal(
    composition.oauth.createAuthorizationUrl("opaque-state"),
    authorizationUrl,
  );
  assert.deepEqual(await composition.oauth.authenticate("authorization-code"), {
    githubNumericId: 42n,
    githubAccountName: "account",
  });

  const state = await composition.oauth.issueState({
    providerId: "github",
    callbackRouteId: "/api/auth/github/callback",
    transactionBinding: "github-login",
  });
  assert.equal(typeof state.material, "string");
  assert.equal(
    await composition.oauth.consumeState({
      material: state.material,
      providerId: "github",
      callbackRouteId: "/api/auth/github/callback",
      transactionBinding: "github-login",
    }),
    true,
  );

  const identity = await composition.oauth.upsertGithubIdentity({
    githubNumericId: 42n,
    githubAccountName: "account",
  });
  assert.deepEqual(identity, { userId: "user-1" });
  assert.deepEqual(upsertInputs, [
    { githubNumericId: 42n, githubAccountName: "account" },
  ]);

  const session = await composition.oauth.issueApplicationSession(identity.userId);
  assert.equal(typeof session.material, "string");
  assert.equal(
    session.idleExpiresAt.getTime(),
    Date.parse("2026-08-25T00:30:00.000Z"),
  );
  assert.equal(
    session.absoluteExpiresAt.getTime(),
    Date.parse("2026-08-26T00:00:00.000Z"),
  );
  assert.equal("applicationSessionId" in session, false);
  assert.equal("restoreGeneration" in session, false);
  assert.equal("oauthStateId" in state, false);
});

test("keeps the OAuth bridge unconfigured when Provider callbacks are absent", () => {
  const { dependencies } = createDependencies();
  const githubProvider = {
    createAuthorizationUrl: (): string =>
      "https://provider.example.test/authorize",
    authenticate: async () => ({
      githubNumericId: 42n,
      githubAccountName: "account",
    }),
  };
  const composition = createAuthServerProviderComposition({
    ...dependencies,
    upsertGithubIdentity: async () => ({ userId: "user-1" }),
  });
  const withoutIdentityUpsert = createAuthServerProviderComposition({
    ...dependencies,
    githubProvider,
  });

  assert.equal(composition.oauth, null);
  assert.equal(withoutIdentityUpsert.oauth, null);
  assert.deepEqual(Object.keys(composition.route).sort(), [
    "allowedOrigin",
    "revoke",
    "secure",
  ]);
});

test("normalizes APP_BASE_URL and preserves explicit Secure injection", () => {
  const { dependencies } = createDependencies();
  const provider = createAuthServerProvider({
    ...dependencies,
    appBaseUrl: "http://127.0.0.1:3100/",
    secure: false,
  });

  assert.equal(provider.allowedOrigin, "http://127.0.0.1:3100");
  assert.equal(provider.secure, false);
});

test("forwards opaque material to D2 revoke without exposing the Runtime", async () => {
  const { dependencies, keyResolver, prisma } = createDependencies();
  const provider = createAuthServerProvider(dependencies);

  assert.equal(await provider.revoke(createOpaqueMaterial()), false);
  assert.equal(prisma.findCalls, 1);
  assert.equal(keyResolver.resolveCalls, 1);
  assert.deepEqual(keyResolver.descriptors[0], {
    environment: "test",
    purpose: "application-session",
    version: 1,
  });
});

test("rejects invalid Secure settings without exposing input", () => {
  assert.throws(
    () =>
      createAuthServerProvider({
        ...createDependencies().dependencies,
        secure: "true" as never,
      }),
    isProviderConfigurationError,
  );
});

test("rejects invalid APP_BASE_URL forms without exposing input", () => {
  for (const appBaseUrl of [
    "",
    "ftp://app.example.test/",
    "https://app.example.test/path",
    "https://user@app.example.test/",
  ]) {
    assert.throws(
      () =>
        createAuthServerProvider({
          ...createDependencies().dependencies,
          appBaseUrl,
        }),
      isProviderConfigurationError,
    );
  }
});

test("rejects invalid HMAC environment and optional runtime settings safely", () => {
  assert.throws(
    () =>
      createAuthServerProvider({
        ...createDependencies().dependencies,
        hmacEnvironment: "test environment",
      }),
    isProviderConfigurationError,
  );

  assert.throws(
    () =>
      createAuthServerProvider({
        ...createDependencies().dependencies,
        idleExpiryMinutes: 45 as never,
      }),
    isProviderConfigurationError,
  );

  assert.throws(
    () =>
      createAuthServerProvider({
        ...createDependencies().dependencies,
        now: 1 as never,
      }),
    isProviderConfigurationError,
  );
});

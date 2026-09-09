import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  configureAuthServerRuntimeOwner,
  getAuthServerOAuthRouteDependencies,
  getAuthServerRouteDependencies,
  register,
} from "@/src/instrumentation.js";
import {
  createAuthServerRuntimeOwner,
  AuthServerRuntimeOwnerStartError,
  AuthServerRuntimeOwnerStateError,
  type AuthServerRuntimeOwnerDependencies,
} from "@/src/auth/server-runtime-owner.js";
import {
  AuthServerOAuthBridgeConfigurationError,
  type AuthServerAuditRouteDependencies,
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

type UserUpsertArguments = Readonly<{
  where: Readonly<{ githubNumericId: bigint }>;
  create: Readonly<{
    userId: string;
    githubNumericId: bigint;
    githubAccountName: string;
    displayName: null;
    version: 0;
  }>;
  update: Readonly<{ githubAccountName: string }>;
  select: Readonly<{ userId: true }>;
}>;

class OwnerPrismaClient {
  disconnectCalls = 0;
  readonly userUpsertCalls: UserUpsertArguments[] = [];

  readonly applicationSession = {
    findFirst: async (): Promise<null> => null,
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: 0n,
    }),
  };

  readonly user = {
    upsert: async (
      arguments_: UserUpsertArguments,
    ): Promise<Readonly<{ userId: string }>> => {
      this.userUpsertCalls.push(arguments_);
      return { userId: arguments_.create.userId };
    },
  };

  async $disconnect(): Promise<void> {
    this.disconnectCalls += 1;
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

class OwnerKeyResolver implements HmacKeyResolver {
  resolveCalls = 0;

  currentVersion(): number {
    return 1;
  }

  versions(): readonly number[] {
    return [1];
  }

  resolve(descriptor: HmacKeyDescriptor): Uint8Array {
    void descriptor;
    this.resolveCalls += 1;
    return new Uint8Array([1]);
  }
}

function createDependencies(
  client: OwnerPrismaClient,
  overrides: Partial<AuthServerRuntimeOwnerDependencies> = {},
): AuthServerRuntimeOwnerDependencies {
  return {
    createPrismaClient: () => client.asPrismaClient(),
    hmacEnvironment: "test",
    keyResolver: new OwnerKeyResolver(),
    appBaseUrl: "https://app.example.test/",
    secure: true,
    internalApiRequestValidator: <TPayload = unknown>(
      value: unknown,
      limitProfile: InternalApiLimitProfile,
    ): InternalApiRequest<TPayload> => {
      void limitProfile;
      return value as InternalApiRequest<TPayload>;
    },
    ...overrides,
  };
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

test("forwards injected Request and Audit bridges through the process owner", async () => {
  const client = new OwnerPrismaClient();
  const bridges = createRouteBridges();
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, {
      ...bridges,
      internalApiLimitProfile: { maxPayloadBytes: 4096 },
    }),
  );

  const routeDependencies = await owner.start();
  assert.strictEqual(routeDependencies.request, bridges.request);
  assert.strictEqual(routeDependencies.audit, bridges.audit);
  assert.strictEqual(
    routeDependencies.request?.authenticate,
    routeDependencies.audit?.authenticate,
  );
  assert.strictEqual(
    routeDependencies.request?.authorize,
    routeDependencies.audit?.authorize,
  );
  assert.equal(
    routeDependencies.browserBoundary?.limitProfile.maxPayloadBytes,
    4096,
  );
  assert.strictEqual(
    routeDependencies.browserBoundary?.authenticate,
    bridges.request.authenticate,
  );
  assert.strictEqual(
    routeDependencies.browserBoundary?.authorize,
    bridges.request.authorize,
  );
  assert.strictEqual(owner.getRouteDependencies(), routeDependencies);

  await owner.stop();
});

test("fails closed when Request and Audit use different Browser boundaries", async () => {
  const client = new OwnerPrismaClient();
  const bridges = createRouteBridges();
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, {
      internalApiLimitProfile: { maxPayloadBytes: 4096 },
      request: bridges.request,
      audit: {
        ...bridges.audit,
        authorize: async (): Promise<ProjectAuthorizationDecision> => ({
          outcome: "DENIED",
        }),
      },
    }),
  );

  await assert.rejects(owner.start(), AuthServerRuntimeOwnerStartError);
  assert.equal(owner.getState(), "STOPPED");
  assert.equal(client.disconnectCalls, 1);
});

test("starts once, exposes only Route dependencies, and disconnects on stop", async () => {
  const client = new OwnerPrismaClient();
  let createCalls = 0;
  const owner = createAuthServerRuntimeOwner({
    ...createDependencies(client),
    createPrismaClient: () => {
      createCalls += 1;
      return client.asPrismaClient();
    },
  });

  assert.equal(owner.getState(), "NOT_STARTED");
  assert.throws(() => owner.getRouteDependencies(), AuthServerRuntimeOwnerStateError);
  assert.throws(
    () => owner.getOAuthRouteDependencies(),
    AuthServerRuntimeOwnerStateError,
  );

  const first = await owner.start();
  const second = await owner.start();
  assert.strictEqual(first, second);
  assert.equal(createCalls, 1);
  assert.equal(owner.getState(), "STARTED");
  assert.deepEqual(Object.keys(first).sort(), [
    "allowedOrigin",
    "revoke",
    "secure",
  ]);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(first.allowedOrigin, "https://app.example.test");
  assert.equal(first.secure, true);
  assert.equal("prisma" in first, false);
  assert.equal("keyResolver" in first, false);
  assert.equal(await first.revoke(null), false);
  assert.equal(await first.revoke(createOpaqueMaterial()), false);
  assert.throws(
    () => owner.getOAuthRouteDependencies(),
    AuthServerOAuthBridgeConfigurationError,
  );

  assert.strictEqual(owner.getRouteDependencies(), first);
  await owner.stop();
  await owner.stop();
  assert.equal(client.disconnectCalls, 1);
  assert.equal(owner.getState(), "STOPPED");
  assert.throws(() => owner.getRouteDependencies(), AuthServerRuntimeOwnerStateError);
  await assert.rejects(owner.start(), AuthServerRuntimeOwnerStateError);
});

test("passes an injected identity callback only through the OAuth getter", async () => {
  const client = new OwnerPrismaClient();
  const githubProvider = {
    createAuthorizationUrl: (): string =>
      "https://provider.example.test/authorize",
    authenticate: async () => ({
      githubNumericId: 42n,
      githubAccountName: "account",
    }),
  };
  const upsertGithubIdentity = async (input: {
    githubNumericId: bigint;
    githubAccountName: string;
  }): Promise<{ userId: string }> => {
    void input;
    return { userId: "user-1" };
  };
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, { githubProvider, upsertGithubIdentity }),
  );

  const routeDependencies = await owner.start();
  const oauthDependencies = owner.getOAuthRouteDependencies();

  assert.deepEqual(Object.keys(routeDependencies).sort(), [
    "allowedOrigin",
    "revoke",
    "secure",
  ]);
  assert.deepEqual(Object.keys(oauthDependencies).sort(), [
    "authenticate",
    "consumeState",
    "createAuthorizationUrl",
    "issueApplicationSession",
    "issueState",
    "secure",
    "upsertGithubIdentity",
  ]);
  assert.equal(
    oauthDependencies.createAuthorizationUrl,
    githubProvider.createAuthorizationUrl,
  );
  assert.equal(oauthDependencies.authenticate, githubProvider.authenticate);
  assert.equal(oauthDependencies.upsertGithubIdentity, upsertGithubIdentity);
  assert.deepEqual(
    await oauthDependencies.upsertGithubIdentity({
      githubNumericId: 42n,
      githubAccountName: "account",
    }),
    { userId: "user-1" },
  );
  assert.equal(client.userUpsertCalls.length, 0);
  assert.equal("prisma" in oauthDependencies, false);
  assert.equal("keyResolver" in oauthDependencies, false);

  await owner.stop();
  assert.throws(() => owner.getOAuthRouteDependencies(), AuthServerRuntimeOwnerStateError);
});

test("defaults the OAuth identity callback to the owner Prisma client", async () => {
  const client = new OwnerPrismaClient();
  const githubProvider = {
    createAuthorizationUrl: (): string =>
      "https://provider.example.test/authorize",
    authenticate: async () => ({
      githubNumericId: 42n,
      githubAccountName: "account",
    }),
  };
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, { githubProvider }),
  );

  await owner.start();
  const oauthDependencies = owner.getOAuthRouteDependencies();
  const result = await oauthDependencies.upsertGithubIdentity({
    githubNumericId: 42n,
    githubAccountName: "account",
  });

  assert.match(
    result.userId,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu,
  );
  assert.equal(client.userUpsertCalls.length, 1);
  assert.deepEqual(client.userUpsertCalls[0], {
    where: { githubNumericId: 42n },
    create: {
      userId: result.userId,
      githubNumericId: 42n,
      githubAccountName: "account",
      displayName: null,
      version: 0,
    },
    update: { githubAccountName: "account" },
    select: { userId: true },
  });
  assert.equal("prisma" in oauthDependencies, false);
  assert.equal("user" in oauthDependencies, false);

  await owner.stop();
});

test("stop before start is terminal and does not create Prisma", async () => {
  const client = new OwnerPrismaClient();
  let createCalls = 0;
  const owner = createAuthServerRuntimeOwner({
    ...createDependencies(client),
    createPrismaClient: () => {
      createCalls += 1;
      return client.asPrismaClient();
    },
  });

  await owner.stop();
  await owner.stop();
  assert.equal(createCalls, 0);
  assert.equal(client.disconnectCalls, 0);
  assert.equal(owner.getState(), "STOPPED");
  await assert.rejects(owner.start(), AuthServerRuntimeOwnerStateError);
});

test("redacts startup failures and disconnects a partially created client", async () => {
  const client = new OwnerPrismaClient();
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, {
      appBaseUrl: "not-a-valid-origin-marker",
    }),
  );

  await assert.rejects(owner.start(), (error: unknown) => {
    if (!(error instanceof AuthServerRuntimeOwnerStartError)) {
      return false;
    }
    assert.equal(error.message, "Auth Server runtime owner failed to start.");
    assert.equal(error.message.includes("not-a-valid-origin-marker"), false);
    return true;
  });
  assert.equal(client.disconnectCalls, 1);
  assert.equal(owner.getState(), "STOPPED");
  await assert.rejects(owner.start(), AuthServerRuntimeOwnerStateError);
});

test("register starts the explicitly configured owner and publishes its narrow dependencies", async () => {
  const client = new OwnerPrismaClient();
  let createCalls = 0;
  const owner = createAuthServerRuntimeOwner(
    createDependencies(client, {
      createPrismaClient: () => {
        createCalls += 1;
        return client.asPrismaClient();
      },
      githubProvider: {
        createAuthorizationUrl: (): string =>
          "https://provider.example.test/authorize",
        authenticate: async () => ({
          githubNumericId: 42n,
          githubAccountName: "account",
        }),
      },
      upsertGithubIdentity: async () => ({ userId: "user-1" }),
    }),
  );
  const previousRuntime = process.env.NEXT_RUNTIME;
  const previousManualSignalHandling = process.env.NEXT_MANUAL_SIG_HANDLE;
  const previousExit = process.exit;
  const sigintListenersBeforeCleanup = process.listeners("SIGINT");
  const sigtermListenersBeforeCleanup = process.listeners("SIGTERM");
  const exitCodes: number[] = [];
  process.env.NEXT_RUNTIME = "nodejs";
  delete process.env.NEXT_MANUAL_SIG_HANDLE;
  process.exit = ((code?: number): never => {
    exitCodes.push(code ?? 0);
    return undefined as never;
  }) as typeof process.exit;

  try {
    configureAuthServerRuntimeOwner(owner);
    configureAuthServerRuntimeOwner(owner);

    process.env.NEXT_RUNTIME = "experimental-edge";
    await register();
    assert.equal(createCalls, 0);
    assert.equal(
      process.listeners("SIGINT").length,
      sigintListenersBeforeCleanup.length,
    );
    assert.equal(
      process.listeners("SIGTERM").length,
      sigtermListenersBeforeCleanup.length,
    );

    process.env.NEXT_RUNTIME = "nodejs";
    await register();
    await register();
    assert.equal(createCalls, 1);
    assert.equal(owner.getState(), "STARTED");
    assert.strictEqual(getAuthServerRouteDependencies(), owner.getRouteDependencies());
    const oauthDependencies = getAuthServerOAuthRouteDependencies();
    assert.deepEqual(Object.keys(oauthDependencies).sort(), [
      "authenticate",
      "consumeState",
      "createAuthorizationUrl",
      "issueApplicationSession",
      "issueState",
      "secure",
      "upsertGithubIdentity",
    ]);

    const sigintListenersBeforeManualHandling = process.listeners("SIGINT");
    const sigtermListenersBeforeManualHandling = process.listeners("SIGTERM");
    process.env.NEXT_MANUAL_SIG_HANDLE = "1";
    await register();
    await register();

    const sigintHandler = process
      .listeners("SIGINT")
      .find((listener) => !sigintListenersBeforeManualHandling.includes(listener)) as
      | (() => void)
      | undefined;
    const sigtermHandler = process
      .listeners("SIGTERM")
      .find((listener) => !sigtermListenersBeforeManualHandling.includes(listener)) as
      | (() => void)
      | undefined;
    assert.ok(sigintHandler);
    assert.ok(sigtermHandler);
    assert.equal(
      process.listeners("SIGINT").filter(
        (listener) => !sigintListenersBeforeManualHandling.includes(listener),
      ).length,
      1,
    );
    assert.equal(
      process.listeners("SIGTERM").filter(
        (listener) => !sigtermListenersBeforeManualHandling.includes(listener),
      ).length,
      1,
    );

    sigintHandler();
    sigtermHandler();
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(exitCodes, [130]);
    assert.equal(client.disconnectCalls, 1);
  } finally {
    for (const listener of process.listeners("SIGINT")) {
      if (!sigintListenersBeforeCleanup.includes(listener)) {
        process.removeListener("SIGINT", listener);
      }
    }
    for (const listener of process.listeners("SIGTERM")) {
      if (!sigtermListenersBeforeCleanup.includes(listener)) {
        process.removeListener("SIGTERM", listener);
      }
    }
    process.exit = previousExit;
    await owner.stop();
    if (previousRuntime === undefined) {
      delete process.env.NEXT_RUNTIME;
    } else {
      process.env.NEXT_RUNTIME = previousRuntime;
    }
    if (previousManualSignalHandling === undefined) {
      delete process.env.NEXT_MANUAL_SIG_HANDLE;
    } else {
      process.env.NEXT_MANUAL_SIG_HANDLE = previousManualSignalHandling;
    }
  }
});

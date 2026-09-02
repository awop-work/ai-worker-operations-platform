import type { PrismaClient } from "@prisma/client";

import { createGithubIdentityUpsert } from "./github-identity";
import {
  AuthServerOAuthBridgeConfigurationError,
  createAuthServerProviderComposition,
  type AuthServerProviderDependencies,
  type AuthServerOAuthRouteDependencies,
  type AuthServerRouteDependencies,
} from "./server-bootstrap";

export const AUTH_SERVER_RUNTIME_OWNER_CONFIGURATION_INVALID =
  "AUTH_SERVER_RUNTIME_OWNER_CONFIGURATION_INVALID" as const;
export const AUTH_SERVER_RUNTIME_OWNER_STATE_INVALID =
  "AUTH_SERVER_RUNTIME_OWNER_STATE_INVALID" as const;
export const AUTH_SERVER_RUNTIME_OWNER_START_FAILED =
  "AUTH_SERVER_RUNTIME_OWNER_START_FAILED" as const;
export const AUTH_SERVER_RUNTIME_OWNER_STOP_FAILED =
  "AUTH_SERVER_RUNTIME_OWNER_STOP_FAILED" as const;

export type AuthServerRuntimeOwnerState =
  | "NOT_STARTED"
  | "STARTING"
  | "STARTED"
  | "STOPPING"
  | "STOPPED";

export type AuthServerRuntimeOwnerDependencies = Readonly<
  Omit<AuthServerProviderDependencies, "prisma"> & {
    createPrismaClient: () => PrismaClient;
  }
>;

export class AuthServerRuntimeOwnerConfigurationError extends Error {
  readonly code = AUTH_SERVER_RUNTIME_OWNER_CONFIGURATION_INVALID;

  constructor() {
    super("Auth Server runtime owner configuration is invalid.");
    this.name = "AuthServerRuntimeOwnerConfigurationError";
  }
}

export class AuthServerRuntimeOwnerStateError extends Error {
  readonly code = AUTH_SERVER_RUNTIME_OWNER_STATE_INVALID;

  constructor() {
    super("Auth Server runtime owner is not available in the current state.");
    this.name = "AuthServerRuntimeOwnerStateError";
  }
}

export class AuthServerRuntimeOwnerStartError extends Error {
  readonly code = AUTH_SERVER_RUNTIME_OWNER_START_FAILED;

  constructor() {
    super("Auth Server runtime owner failed to start.");
    this.name = "AuthServerRuntimeOwnerStartError";
  }
}

export class AuthServerRuntimeOwnerStopError extends Error {
  readonly code = AUTH_SERVER_RUNTIME_OWNER_STOP_FAILED;

  constructor() {
    super("Auth Server runtime owner failed to stop.");
    this.name = "AuthServerRuntimeOwnerStopError";
  }
}

export type AuthServerRuntimeOwner = Readonly<{
  start(): Promise<AuthServerRouteDependencies>;
  getRouteDependencies(): AuthServerRouteDependencies;
  getOAuthRouteDependencies?: () => AuthServerOAuthRouteDependencies;
  stop(): Promise<void>;
  getState(): AuthServerRuntimeOwnerState;
}>;

export type AuthServerRuntimeOwnerWithOAuth = AuthServerRuntimeOwner &
  Readonly<{
    getOAuthRouteDependencies(): AuthServerOAuthRouteDependencies;
  }>;

function assertDependencies(
  dependencies: AuthServerRuntimeOwnerDependencies,
): void {
  if (
    typeof dependencies !== "object" ||
    dependencies === null ||
    typeof dependencies.createPrismaClient !== "function"
  ) {
    throw new AuthServerRuntimeOwnerConfigurationError();
  }
}

export function createAuthServerRuntimeOwner(
  dependencies: AuthServerRuntimeOwnerDependencies,
): AuthServerRuntimeOwnerWithOAuth {
  assertDependencies(dependencies);

  let state: AuthServerRuntimeOwnerState = "NOT_STARTED";
  let prisma: PrismaClient | undefined;
  let routeDependencies: AuthServerRouteDependencies | undefined;
  let oauthRouteDependencies: AuthServerOAuthRouteDependencies | null | undefined;
  let startPromise: Promise<AuthServerRouteDependencies> | undefined;
  let stopPromise: Promise<void> | undefined;

  async function initialize(): Promise<{
    route: AuthServerRouteDependencies;
    oauth: AuthServerOAuthRouteDependencies | null;
  }> {
    let client: PrismaClient | undefined;

    try {
      client = dependencies.createPrismaClient();
      if (
        typeof client !== "object" ||
        client === null ||
        typeof client.$disconnect !== "function"
      ) {
        throw new AuthServerRuntimeOwnerConfigurationError();
      }

      prisma = client;
      const upsertGithubIdentity =
        dependencies.upsertGithubIdentity === undefined
          ? dependencies.githubProvider === undefined
            ? undefined
            : createGithubIdentityUpsert(client)
          : dependencies.upsertGithubIdentity;

      return createAuthServerProviderComposition({
        prisma: client,
        hmacEnvironment: dependencies.hmacEnvironment,
        keyResolver: dependencies.keyResolver,
        appBaseUrl: dependencies.appBaseUrl,
        secure: dependencies.secure,
        ...(dependencies.idleExpiryMinutes === undefined
          ? {}
          : { idleExpiryMinutes: dependencies.idleExpiryMinutes }),
        ...(dependencies.now === undefined ? {} : { now: dependencies.now }),
        ...(dependencies.internalApiLimitProfile === undefined
          ? {}
          : { internalApiLimitProfile: dependencies.internalApiLimitProfile }),
        ...(dependencies.internalApiRequestValidator === undefined
          ? {}
          : {
              internalApiRequestValidator:
                dependencies.internalApiRequestValidator,
            }),
        ...(dependencies.githubProvider === undefined
          ? {}
          : { githubProvider: dependencies.githubProvider }),
        ...(upsertGithubIdentity === undefined ? {} : { upsertGithubIdentity }),
        ...(dependencies.invite === undefined
          ? {}
          : { invite: dependencies.invite }),
        ...(dependencies.request === undefined
          ? {}
          : { request: dependencies.request }),
        ...(dependencies.audit === undefined
          ? {}
          : { audit: dependencies.audit }),
      });
    } catch {
      if (client !== undefined && typeof client.$disconnect === "function") {
        try {
          await client.$disconnect();
        } catch {
          // The startup error remains fixed and must not expose client details.
        }
      }

      prisma = undefined;
      throw new AuthServerRuntimeOwnerStartError();
    }
  }

  function start(): Promise<AuthServerRouteDependencies> {
    if (state === "STARTED") {
      if (routeDependencies === undefined) {
        return Promise.reject(new AuthServerRuntimeOwnerStateError());
      }

      return Promise.resolve(routeDependencies);
    }

    if (state === "STARTING" && startPromise !== undefined) {
      return startPromise;
    }

    if (state !== "NOT_STARTED") {
      return Promise.reject(new AuthServerRuntimeOwnerStateError());
    }

    state = "STARTING";
    const pending = initialize().then(
      (createdComposition) => {
        routeDependencies = createdComposition.route;
        oauthRouteDependencies = createdComposition.oauth;
        state = "STARTED";
        return createdComposition.route;
      },
      () => {
        state = "STOPPED";
        startPromise = undefined;
        throw new AuthServerRuntimeOwnerStartError();
      },
    );
    startPromise = pending;
    return pending;
  }

  function getRouteDependencies(): AuthServerRouteDependencies {
    if (state !== "STARTED" || routeDependencies === undefined) {
      throw new AuthServerRuntimeOwnerStateError();
    }

    return routeDependencies;
  }

  function getOAuthRouteDependencies(): AuthServerOAuthRouteDependencies {
    if (state !== "STARTED" || routeDependencies === undefined) {
      throw new AuthServerRuntimeOwnerStateError();
    }

    if (oauthRouteDependencies === undefined || oauthRouteDependencies === null) {
      throw new AuthServerOAuthBridgeConfigurationError();
    }

    return oauthRouteDependencies;
  }

  async function stop(): Promise<void> {
    if (state === "STOPPED") {
      return;
    }

    if (state === "NOT_STARTED") {
      state = "STOPPED";
      return;
    }

    if (state === "STARTING") {
      const pendingStart = startPromise;
      if (pendingStart !== undefined) {
        try {
          await pendingStart;
        } catch {
          return;
        }
      }

      return stop();
    }

    if (state === "STOPPING") {
      if (stopPromise !== undefined) {
        return stopPromise;
      }

      return;
    }

    state = "STOPPING";
    const client = prisma;
    const pendingStop = (async (): Promise<void> => {
      try {
        if (client !== undefined) {
          await client.$disconnect();
        }
      } catch {
        throw new AuthServerRuntimeOwnerStopError();
      } finally {
        prisma = undefined;
        routeDependencies = undefined;
        oauthRouteDependencies = undefined;
        state = "STOPPED";
      }
    })();
    stopPromise = pendingStop;
    return pendingStop;
  }

  return Object.freeze({
    start,
    getRouteDependencies,
    getOAuthRouteDependencies,
    stop,
    getState: () => state,
  });
}

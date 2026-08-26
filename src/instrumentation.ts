import {
  AuthServerOAuthBridgeConfigurationError,
  type AuthServerOAuthRouteDependencies,
  type AuthServerRouteDependencies,
} from "./auth/server-bootstrap";
import type { AuthServerRuntimeOwner } from "./auth/server-runtime-owner";

export const AUTH_SERVER_RUNTIME_NOT_CONFIGURED =
  "AUTH_SERVER_RUNTIME_NOT_CONFIGURED" as const;

export class AuthServerRuntimeRegistrationError extends Error {
  readonly code = AUTH_SERVER_RUNTIME_NOT_CONFIGURED;

  constructor() {
    super("Auth Server runtime owner is not configured.");
    this.name = "AuthServerRuntimeRegistrationError";
  }
}

let configuredOwner: AuthServerRuntimeOwner | undefined;
let shutdownHandlersRegistered = false;
let shutdownPromise: Promise<void> | undefined;

type AuthServerShutdownSignal = "SIGINT" | "SIGTERM";

const AUTH_SERVER_SHUTDOWN_EXIT_CODES: Readonly<
  Record<AuthServerShutdownSignal, number>
> = {
  SIGINT: 130,
  SIGTERM: 143,
};

/**
 * Supply the process-owned Composition Root without introducing a concrete
 * Secret, environment-variable, or Prisma configuration into this entry.
 * Configuration is immutable after the first registration.
 */
export function configureAuthServerRuntimeOwner(
  owner: AuthServerRuntimeOwner,
): void {
  if (
    typeof owner !== "object" ||
    owner === null ||
    typeof owner.start !== "function" ||
    typeof owner.getRouteDependencies !== "function" ||
    typeof owner.stop !== "function"
  ) {
    throw new AuthServerRuntimeRegistrationError();
  }

  if (configuredOwner === undefined) {
    configuredOwner = owner;
    return;
  }

  if (configuredOwner !== owner) {
    throw new AuthServerRuntimeRegistrationError();
  }
}

export function getAuthServerRouteDependencies(): AuthServerRouteDependencies {
  if (configuredOwner === undefined) {
    throw new AuthServerRuntimeRegistrationError();
  }

  return configuredOwner.getRouteDependencies();
}

export function getAuthServerOAuthRouteDependencies(): AuthServerOAuthRouteDependencies {
  if (configuredOwner === undefined) {
    throw new AuthServerRuntimeRegistrationError();
  }

  const getOAuthRouteDependencies = configuredOwner.getOAuthRouteDependencies;
  if (typeof getOAuthRouteDependencies !== "function") {
    throw new AuthServerOAuthBridgeConfigurationError();
  }

  return getOAuthRouteDependencies.call(configuredOwner);
}

function registerShutdownHandlers(owner: AuthServerRuntimeOwner): void {
  // next start-server owns these signals unless manual handling is enabled.
  // The production start script opts in; next dev remains unchanged.
  if (
    process.env.NEXT_MANUAL_SIG_HANDLE !== "1" ||
    shutdownHandlersRegistered
  ) {
    return;
  }

  shutdownHandlersRegistered = true;

  const requestShutdown = (signal: AuthServerShutdownSignal): void => {
    if (shutdownPromise !== undefined) {
      return;
    }

    shutdownPromise = (async (): Promise<void> => {
      try {
        await owner.stop();
      } catch {
        // Shutdown errors are intentionally redacted; the signal exit code is fixed.
      }

      const exit = Reflect.get(process, "exit") as typeof process.exit;
      exit.call(process, AUTH_SERVER_SHUTDOWN_EXIT_CODES[signal]);
    })();
  };

  const on = Reflect.get(process, "on") as typeof process.on;
  on.call(process, "SIGTERM", () => requestShutdown("SIGTERM"));
  on.call(process, "SIGINT", () => requestShutdown("SIGINT"));
}

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  if (configuredOwner === undefined) {
    throw new AuthServerRuntimeRegistrationError();
  }

  await configuredOwner.start();
  registerShutdownHandlers(configuredOwner);
}

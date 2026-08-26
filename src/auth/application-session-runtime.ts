import type { PrismaClient } from "@prisma/client";

import { ApplicationSessionService } from "./application-session";
import {
  PrismaApplicationSessionStore,
  type HmacKeyResolver,
  type IdleExpiryMinutes,
} from "./application-session-store";
import { PrismaOAuthStateStore } from "./oauth-state-store";

export type ApplicationSessionRuntimeDependencies = Readonly<{
  prisma: PrismaClient;
  environment: string;
  keyResolver: HmacKeyResolver;
  idleExpiryMinutes?: IdleExpiryMinutes;
  now?: () => Date;
}>;

export type ApplicationSessionRuntime = Readonly<{
  applicationSession: ApplicationSessionService;
  oauthState: PrismaOAuthStateStore;
}>;

export function createApplicationSessionRuntime(
  dependencies: ApplicationSessionRuntimeDependencies,
): ApplicationSessionRuntime {
  const applicationSessionStore = new PrismaApplicationSessionStore(
    dependencies.prisma,
  );
  const applicationSession = new ApplicationSessionService({
    store: applicationSessionStore,
    environment: dependencies.environment,
    keyResolver: dependencies.keyResolver,
    ...(dependencies.idleExpiryMinutes === undefined
      ? {}
      : { idleExpiryMinutes: dependencies.idleExpiryMinutes }),
    ...(dependencies.now === undefined ? {} : { now: dependencies.now }),
  });
  const oauthState = new PrismaOAuthStateStore(dependencies.prisma, {
    environment: dependencies.environment,
    keyResolver: dependencies.keyResolver,
    ...(dependencies.now === undefined ? {} : { now: dependencies.now }),
  });

  return Object.freeze({ applicationSession, oauthState });
}

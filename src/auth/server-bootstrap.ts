import type { PrismaClient } from "@prisma/client";

import type { InviteCollectionRouteDependencies } from "@/src/app/api/projects/[projectId]/invites/route";
import type { InviteItemRouteDependencies } from "@/src/app/api/projects/[projectId]/invites/[inviteId]/route";
import type { InviteTokenReadRouteDependencies } from "@/src/app/api/invites/[token]/route";
import type { InviteAcceptRouteDependencies } from "@/src/app/api/invites/[token]/accept/route";
import type { InviteDeclineRouteDependencies } from "@/src/app/api/invites/[token]/decline/route";
import type { AuditCollectionRouteDependencies } from "@/src/app/api/projects/[projectId]/audit/route";
import type { AuditItemRouteDependencies } from "@/src/app/api/projects/[projectId]/audit/[auditEventId]/route";
import type {
  RequestRouteDependencies,
  RequestRouteInternalApiBoundary,
} from "@/src/app/api/projects/[projectId]/requests/route";
import type {
  InternalApiLimitProfile,
  InternalApiRequest,
} from "@/src/awop-protocol/internal-api-contract";

import {
  createApplicationSessionRuntime,
  type ApplicationSessionRuntime,
} from "./application-session-runtime";
import {
  APPLICATION_SESSION_IDLE_MINUTES,
  ApplicationSessionConfigurationError,
  type HmacKeyResolver,
  type IdleExpiryMinutes,
} from "./application-session-store";
import { readHttpOrigin } from "@/src/shared/runtime-configuration";

export const AUTH_SERVER_PROVIDER_CONFIGURATION_INVALID =
  "AUTH_SERVER_PROVIDER_CONFIGURATION_INVALID" as const;

export class AuthServerProviderConfigurationError extends Error {
  readonly code = AUTH_SERVER_PROVIDER_CONFIGURATION_INVALID;

  constructor() {
    super("Auth Server provider configuration is invalid.");
    this.name = "AuthServerProviderConfigurationError";
  }
}

export const AUTH_SERVER_OAUTH_BRIDGE_NOT_CONFIGURED =
  "AUTH_SERVER_OAUTH_BRIDGE_NOT_CONFIGURED" as const;

export class AuthServerOAuthBridgeConfigurationError extends Error {
  readonly code = AUTH_SERVER_OAUTH_BRIDGE_NOT_CONFIGURED;

  constructor() {
    super("Auth Server OAuth bridge is not configured.");
    this.name = "AuthServerOAuthBridgeConfigurationError";
  }
}

export type AuthServerProviderDependencies = Readonly<{
  prisma: PrismaClient;
  hmacEnvironment: string;
  keyResolver: HmacKeyResolver;
  appBaseUrl: string;
  secure: boolean;
  idleExpiryMinutes?: IdleExpiryMinutes;
  now?: () => Date;
  githubProvider?: AuthServerGithubOAuthProvider;
  upsertGithubIdentity?: AuthServerGithubIdentityUpsert;
  internalApiLimitProfile?: InternalApiLimitProfile;
  internalApiRequestValidator?: AuthServerInternalApiRequestValidator;
  invite?: AuthServerInviteRouteDependencies;
  request?: AuthServerRequestRouteDependencies;
  audit?: AuthServerAuditRouteDependencies;
}>;

export type AuthServerRouteDependencies = Readonly<{
  revoke: (material: unknown) => Promise<boolean>;
  allowedOrigin: string;
  secure: boolean;
  browserBoundary?: AuthServerBrowserBoundary;
  invite?: AuthServerInviteRouteDependencies;
  request?: AuthServerRequestRouteDependencies;
  audit?: AuthServerAuditRouteDependencies;
}>;

/** Route-only Request dependencies supplied by the process composition. */
export type AuthServerRequestRouteDependencies = RequestRouteDependencies;

/** Shared process-owned Browser C0, Session, and Project Scope boundary. */
export type AuthServerBrowserBoundary = RequestRouteInternalApiBoundary &
  Readonly<Pick<RequestRouteDependencies, "authenticate" | "authorize">>;

/** C0 validator supplied by the process-owned internal API composition. */
export type AuthServerInternalApiRequestValidator = <TPayload = unknown>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
) => InternalApiRequest<TPayload>;

/** Route-only Audit dependencies shared by collection and detail routes. */
export type AuthServerAuditRouteDependencies =
  AuditCollectionRouteDependencies &
  Readonly<Pick<AuditItemRouteDependencies, "read">>;

export type AuthServerInviteAdminRouteDependencies = Readonly<{
  authenticate: InviteCollectionRouteDependencies["authenticate"];
  authorize: InviteCollectionRouteDependencies["authorize"];
  issue: InviteCollectionRouteDependencies["issue"];
  reissue: InviteCollectionRouteDependencies["reissue"];
  read: InviteItemRouteDependencies["read"];
  revoke: InviteItemRouteDependencies["revoke"];
  allowedOrigin: string;
}>;

export type AuthServerInviteTokenRouteDependencies = Readonly<{
  authenticate: InviteAcceptRouteDependencies["authenticate"];
  hashToken: InviteTokenReadRouteDependencies["hashToken"];
  readByTokenHash: InviteTokenReadRouteDependencies["readByTokenHash"];
  now?: InviteTokenReadRouteDependencies["now"];
  resolveTarget: InviteAcceptRouteDependencies["resolveTarget"];
  accept: InviteAcceptRouteDependencies["accept"];
  decline: InviteDeclineRouteDependencies["decline"];
  allowedOrigin: string;
}>;

/** Route-only dependency contract supplied by the Node composition caller. */
export type AuthServerInviteRouteDependencies = Readonly<{
  admin: AuthServerInviteAdminRouteDependencies;
  token: AuthServerInviteTokenRouteDependencies;
}>;

export type AuthServerOAuthStateIssueInput = Readonly<{
  providerId: string;
  callbackRouteId: string;
  transactionBinding: string;
}>;

export type AuthServerOAuthStateConsumeInput = Readonly<{
  material: unknown;
  providerId: string;
  callbackRouteId: string;
  transactionBinding: string;
}>;

export type AuthServerGithubIdentity = Readonly<{
  githubNumericId: bigint;
  githubAccountName: string;
}>;

export type AuthServerGithubOAuthProvider = Readonly<{
  createAuthorizationUrl(state: unknown): string;
  authenticate(code: unknown): Promise<AuthServerGithubIdentity>;
}>;

export type AuthServerGithubIdentityUpsertInput = Readonly<{
  githubNumericId: bigint;
  githubAccountName: string;
}>;

export type AuthServerGithubIdentityUpsert = (
  input: AuthServerGithubIdentityUpsertInput,
) => Promise<Readonly<{ userId: string }>>;

export type AuthServerOAuthRouteDependencies = Readonly<{
  createAuthorizationUrl(state: unknown): string;
  authenticate(code: unknown): Promise<AuthServerGithubIdentity>;
  issueState(
    input: AuthServerOAuthStateIssueInput,
  ): Promise<Readonly<{ material: string }>>;
  consumeState(input: AuthServerOAuthStateConsumeInput): Promise<boolean>;
  upsertGithubIdentity: AuthServerGithubIdentityUpsert;
  issueApplicationSession(userId: string): Promise<
    Readonly<{
      material: string;
      idleExpiresAt: Date;
      absoluteExpiresAt: Date;
    }>
  >;
  secure: boolean;
}>;

export type AuthServerProviderComposition = Readonly<{
  route: AuthServerRouteDependencies;
  oauth: AuthServerOAuthRouteDependencies | null;
}>;

function assertString(value: unknown): asserts value is string {
  if (typeof value !== "string") {
    throw new AuthServerProviderConfigurationError();
  }
}

function assertSecure(value: unknown): asserts value is boolean {
  if (typeof value !== "boolean") {
    throw new AuthServerProviderConfigurationError();
  }
}

function assertClock(value: unknown): asserts value is (() => Date) | undefined {
  if (value !== undefined && typeof value !== "function") {
    throw new AuthServerProviderConfigurationError();
  }
}

function assertGithubIdentityUpsert(
  value: unknown,
): asserts value is AuthServerGithubIdentityUpsert | undefined {
  if (value !== undefined && typeof value !== "function") {
    throw new AuthServerProviderConfigurationError();
  }
}

function assertGithubOAuthProvider(
  value: unknown,
): asserts value is AuthServerGithubOAuthProvider | undefined {
  if (value === undefined) {
    return;
  }

  if (typeof value !== "object" || value === null) {
    throw new AuthServerProviderConfigurationError();
  }

  const provider = value as Readonly<{
    createAuthorizationUrl?: unknown;
    authenticate?: unknown;
  }>;
  if (
    typeof provider.createAuthorizationUrl !== "function" ||
    typeof provider.authenticate !== "function"
  ) {
    throw new AuthServerProviderConfigurationError();
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function assertInternalApiLimitProfile(
  value: unknown,
): asserts value is InternalApiLimitProfile {
  if (!isPlainRecord(value)) {
    throw new AuthServerProviderConfigurationError();
  }

  let keys: readonly PropertyKey[];
  let maxPayloadBytes: PropertyDescriptor | undefined;
  try {
    keys = Reflect.ownKeys(value);
    maxPayloadBytes = Object.getOwnPropertyDescriptor(value, "maxPayloadBytes");
  } catch {
    throw new AuthServerProviderConfigurationError();
  }

  if (
    keys.length !== 1 ||
    keys[0] !== "maxPayloadBytes" ||
    maxPayloadBytes === undefined
  ) {
    throw new AuthServerProviderConfigurationError();
  }

  if (
    !("value" in maxPayloadBytes) ||
    typeof maxPayloadBytes.value !== "number" ||
    !Number.isSafeInteger(maxPayloadBytes.value) ||
    maxPayloadBytes.value <= 0
  ) {
    throw new AuthServerProviderConfigurationError();
  }
}

function createBrowserBoundary(
  dependencies: AuthServerProviderDependencies,
): AuthServerBrowserBoundary | undefined {
  const request = dependencies.request;
  const audit = dependencies.audit;
  if (request === undefined && audit === undefined) return undefined;

  if (
    request !== undefined &&
    audit !== undefined &&
    (request.authenticate !== audit.authenticate ||
      request.authorize !== audit.authorize)
  ) {
    throw new AuthServerProviderConfigurationError();
  }

  assertInternalApiLimitProfile(dependencies.internalApiLimitProfile);
  const validator = dependencies.internalApiRequestValidator;
  if (typeof validator !== "function") {
    throw new AuthServerProviderConfigurationError();
  }
  const authenticate = request?.authenticate ?? audit?.authenticate;
  const authorize = request?.authorize ?? audit?.authorize;
  if (authenticate === undefined || authorize === undefined) {
    throw new AuthServerProviderConfigurationError();
  }
  const limitProfile = Object.freeze({
    maxPayloadBytes: dependencies.internalApiLimitProfile.maxPayloadBytes,
  });

  return Object.freeze({
    authenticate,
    authorize,
    limitProfile,
    validateRequest: <TPayload = unknown>(value: unknown) =>
      validator<TPayload>(value, limitProfile),
  });
}

function assertIdleExpiryMinutes(
  value: unknown,
): asserts value is IdleExpiryMinutes | undefined {
  if (value === undefined) {
    return;
  }

  for (const candidate of APPLICATION_SESSION_IDLE_MINUTES) {
    if (value === candidate) {
      return;
    }
  }

  throw new AuthServerProviderConfigurationError();
}

function readAllowedOrigin(appBaseUrl: unknown): string {
  assertString(appBaseUrl);

  try {
    return readHttpOrigin({ APP_BASE_URL: appBaseUrl }, "APP_BASE_URL");
  } catch {
    throw new AuthServerProviderConfigurationError();
  }
}

function createRuntime(
  dependencies: AuthServerProviderDependencies,
): ApplicationSessionRuntime {
  try {
    return createApplicationSessionRuntime({
      prisma: dependencies.prisma,
      environment: dependencies.hmacEnvironment,
      keyResolver: dependencies.keyResolver,
      ...(dependencies.idleExpiryMinutes === undefined
        ? {}
        : { idleExpiryMinutes: dependencies.idleExpiryMinutes }),
      ...(dependencies.now === undefined ? {} : { now: dependencies.now }),
    });
  } catch (error: unknown) {
    if (error instanceof ApplicationSessionConfigurationError) {
      throw new AuthServerProviderConfigurationError();
    }

    throw error;
  }
}

export function createAuthServerProviderComposition(
  dependencies: AuthServerProviderDependencies,
): AuthServerProviderComposition {
  assertString(dependencies.hmacEnvironment);
  assertSecure(dependencies.secure);
  assertClock(dependencies.now);
  assertIdleExpiryMinutes(dependencies.idleExpiryMinutes);
  assertGithubOAuthProvider(dependencies.githubProvider);
  assertGithubIdentityUpsert(dependencies.upsertGithubIdentity);
  const allowedOrigin = readAllowedOrigin(dependencies.appBaseUrl);
  const browserBoundary = createBrowserBoundary(dependencies);
  const runtime = createRuntime(dependencies);

  const route = Object.freeze({
    revoke: (material: unknown) => runtime.applicationSession.revoke(material),
    allowedOrigin,
    secure: dependencies.secure,
    ...(browserBoundary === undefined ? {} : { browserBoundary }),
    ...(dependencies.invite === undefined
      ? {}
      : { invite: dependencies.invite }),
    ...(dependencies.request === undefined
      ? {}
      : { request: dependencies.request }),
    ...(dependencies.audit === undefined ? {} : { audit: dependencies.audit }),
  });

  const oauth =
    dependencies.githubProvider === undefined ||
    dependencies.upsertGithubIdentity === undefined
      ? null
      : Object.freeze({
          createAuthorizationUrl:
            dependencies.githubProvider.createAuthorizationUrl,
          authenticate: dependencies.githubProvider.authenticate,
          issueState: async (
            input: AuthServerOAuthStateIssueInput,
          ): Promise<Readonly<{ material: string }>> => {
            const issued = await runtime.oauthState.issue(input);
            return Object.freeze({ material: issued.material });
          },
          consumeState: async (
            input: AuthServerOAuthStateConsumeInput,
          ): Promise<boolean> => {
            const consumed = await runtime.oauthState.consume(input);
            return consumed !== null;
          },
          upsertGithubIdentity: dependencies.upsertGithubIdentity,
          issueApplicationSession: async (
            userId: string,
          ): Promise<
            Readonly<{
              material: string;
              idleExpiresAt: Date;
              absoluteExpiresAt: Date;
            }>
          > => {
            const issued = await runtime.applicationSession.issue(userId);
            return Object.freeze({
              material: issued.material,
              idleExpiresAt: new Date(issued.session.idleExpiresAt.getTime()),
              absoluteExpiresAt: new Date(
                issued.session.absoluteExpiresAt.getTime(),
              ),
            });
          },
          secure: dependencies.secure,
        });

  return Object.freeze({
    route,
    oauth,
  });
}

export function createAuthServerProvider(
  dependencies: AuthServerProviderDependencies,
): AuthServerRouteDependencies {
  return createAuthServerProviderComposition(dependencies).route;
}

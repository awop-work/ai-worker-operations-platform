import type {
  OAuthState as PrismaOAuthState,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import {
  AuthKeyUnavailableError,
  ApplicationSessionConfigurationError,
  ApplicationSessionStoreError,
  createOpaqueMaterial,
  createOpaqueRecordId,
  deriveHmacDigest,
  digestsEqual,
  resolveDigestVersions,
  type HmacKeyResolver,
} from "./application-session-store";
import {
  assertEnvironment,
  assertIdentifier,
  assertTimestamp,
  parseMaterial,
} from "./auth-input-validation";

export const OAUTH_STATE_HMAC_PURPOSE = "oauth-state" as const;
export const OAUTH_STATE_TTL_MS = 5 * 60 * 1000;

export const OAUTH_STATE_STATUSES = [
  "PENDING",
  "CONSUMED",
  "EXPIRED",
  "REVOKED",
] as const;

export type OAuthStateStatus = (typeof OAUTH_STATE_STATUSES)[number];

export type OAuthStateRecord = Readonly<{
  oauthStateId: string;
  materialDigest: string;
  hmacEnvironment: string;
  hmacPurpose: typeof OAUTH_STATE_HMAC_PURPOSE;
  digestVersion: number;
  providerId: string;
  callbackRouteId: string;
  transactionBinding: string;
  restoreGeneration: bigint;
  status: OAuthStateStatus;
  issuedAt: Date;
  expiresAt: Date;
  consumedAt: Date | null;
  revokedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type IssuedOAuthState = Readonly<{
  material: string;
  state: OAuthStateRecord;
}>;

export type OAuthStateStore = Readonly<{
  issue(input: Readonly<{
    providerId: string;
    callbackRouteId: string;
    transactionBinding: string;
  }>): Promise<IssuedOAuthState>;
  consume(input: Readonly<{
    material: unknown;
    providerId: string;
    callbackRouteId: string;
    transactionBinding: string;
  }>): Promise<OAuthStateRecord | null>;
}>;

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toOAuthStateRecord(row: PrismaOAuthState): OAuthStateRecord {
  if (
    row.hmacPurpose !== OAUTH_STATE_HMAC_PURPOSE ||
    !OAUTH_STATE_STATUSES.includes(row.status as OAuthStateStatus)
  ) {
    throw new ApplicationSessionStoreError();
  }

  return {
    oauthStateId: row.oauthStateId,
    materialDigest: row.materialDigest,
    hmacEnvironment: row.hmacEnvironment,
    hmacPurpose: OAUTH_STATE_HMAC_PURPOSE,
    digestVersion: row.digestVersion,
    providerId: row.providerId,
    callbackRouteId: row.callbackRouteId,
    transactionBinding: row.transactionBinding,
    restoreGeneration: row.restoreGeneration,
    status: row.status as OAuthStateStatus,
    issuedAt: cloneDate(row.issuedAt),
    expiresAt: cloneDate(row.expiresAt),
    consumedAt: row.consumedAt === null ? null : cloneDate(row.consumedAt),
    revokedAt: row.revokedAt === null ? null : cloneDate(row.revokedAt),
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  };
}

function toCreateData(input: Readonly<{
  oauthStateId: string;
  materialDigest: string;
  hmacEnvironment: string;
  digestVersion: number;
  providerId: string;
  callbackRouteId: string;
  transactionBinding: string;
  restoreGeneration: bigint;
  issuedAt: Date;
  expiresAt: Date;
}>): Prisma.OAuthStateUncheckedCreateInput {
  return {
    oauthStateId: input.oauthStateId,
    materialDigest: input.materialDigest,
    hmacEnvironment: input.hmacEnvironment,
    hmacPurpose: OAUTH_STATE_HMAC_PURPOSE,
    digestVersion: input.digestVersion,
    providerId: input.providerId,
    callbackRouteId: input.callbackRouteId,
    transactionBinding: input.transactionBinding,
    restoreGeneration: input.restoreGeneration,
    status: "PENDING",
    issuedAt: assertTimestamp(input.issuedAt),
    expiresAt: assertTimestamp(input.expiresAt),
    version: 0,
  };
}

/** Prisma-backed server-side OAuth State persistence and one-time consume. */
export class PrismaOAuthStateStore implements OAuthStateStore {
  constructor(
    private readonly client: PrismaClient,
    private readonly options: Readonly<{
      environment: string;
      keyResolver: HmacKeyResolver;
      now?: () => Date;
    }>,
  ) {
    this.environment = assertEnvironment(options.environment);
    this.keyResolver = options.keyResolver;
    this.now = options.now ?? (() => new Date());
  }

  private readonly environment: string;
  private readonly keyResolver: HmacKeyResolver;
  private readonly now: () => Date;

  async issue(input: Readonly<{
    providerId: string;
    callbackRouteId: string;
    transactionBinding: string;
  }>): Promise<IssuedOAuthState> {
    const providerId = assertIdentifier(input.providerId);
    const callbackRouteId = assertIdentifier(input.callbackRouteId);
    const transactionBinding = assertIdentifier(input.transactionBinding);
    const issuedAt = assertTimestamp(this.now());
    const expiresAt = new Date(issuedAt.getTime() + OAUTH_STATE_TTL_MS);
    if (!Number.isFinite(expiresAt.getTime())) {
      throw new ApplicationSessionConfigurationError();
    }

    const version = this.currentKeyVersion();
    const material = createOpaqueMaterial();
    const materialDigest = deriveHmacDigest({
      material,
      environment: this.environment,
      purpose: OAUTH_STATE_HMAC_PURPOSE,
      version,
      keyResolver: this.keyResolver,
    });
    const row = await this.client.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const current = await transaction.restoreGeneration.findFirst({
          where: { isCurrent: true },
          select: { generation: true },
        });
        if (current === null || typeof current.generation !== "bigint") {
          throw new ApplicationSessionStoreError();
        }

        return transaction.oAuthState.create({
          data: toCreateData({
            oauthStateId: createOpaqueRecordId(),
            materialDigest,
            hmacEnvironment: this.environment,
            digestVersion: version,
            providerId,
            callbackRouteId,
            transactionBinding,
            restoreGeneration: current.generation,
            issuedAt,
            expiresAt,
          }),
        });
      },
    );

    return Object.freeze({
      material,
      state: toOAuthStateRecord(row),
    });
  }

  async consume(input: Readonly<{
    material: unknown;
    providerId: string;
    callbackRouteId: string;
    transactionBinding: string;
  }>): Promise<OAuthStateRecord | null> {
    const material = parseMaterial(input.material);
    if (material === null) {
      return null;
    }

    let providerId: string;
    let callbackRouteId: string;
    let transactionBinding: string;
    try {
      providerId = assertIdentifier(input.providerId);
      callbackRouteId = assertIdentifier(input.callbackRouteId);
      transactionBinding = assertIdentifier(input.transactionBinding);
    } catch (error: unknown) {
      if (error instanceof ApplicationSessionConfigurationError) {
        return null;
      }
      throw error;
    }

    const versions = resolveDigestVersions(this.keyResolver, {
      environment: this.environment,
      purpose: OAUTH_STATE_HMAC_PURPOSE,
    });
    for (const version of versions) {
      let materialDigest: string;
      try {
        materialDigest = deriveHmacDigest({
          material,
          environment: this.environment,
          purpose: OAUTH_STATE_HMAC_PURPOSE,
          version,
          keyResolver: this.keyResolver,
        });
      } catch (error: unknown) {
        if (error instanceof AuthKeyUnavailableError) {
          continue;
        }
        throw error;
      }

      const candidate = await this.client.oAuthState.findFirst({
        where: {
          materialDigest,
          hmacEnvironment: this.environment,
          hmacPurpose: OAUTH_STATE_HMAC_PURPOSE,
          digestVersion: version,
        },
      });
      if (
        candidate === null ||
        !digestsEqual(candidate.materialDigest, materialDigest)
      ) {
        continue;
      }

      return this.consumeCandidate({
        oauthStateId: candidate.oauthStateId,
        materialDigest,
        providerId,
        callbackRouteId,
        transactionBinding,
        now: assertTimestamp(this.now()),
      });
    }

    return null;
  }

  private currentKeyVersion(): number {
    const versions = resolveDigestVersions(this.keyResolver, {
      environment: this.environment,
      purpose: OAUTH_STATE_HMAC_PURPOSE,
    });
    const currentVersion = versions[0];
    if (currentVersion === undefined) {
      throw new ApplicationSessionConfigurationError();
    }
    return currentVersion;
  }

  private async consumeCandidate(input: Readonly<{
    oauthStateId: string;
    materialDigest: string;
    providerId: string;
    callbackRouteId: string;
    transactionBinding: string;
    now: Date;
  }>): Promise<OAuthStateRecord | null> {
    return this.client.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const current = await transaction.restoreGeneration.findFirst({
          where: { isCurrent: true },
          select: { generation: true },
        });
        const state = await transaction.oAuthState.findUnique({
          where: { oauthStateId: input.oauthStateId },
        });
        if (
          state === null ||
          state.hmacPurpose !== OAUTH_STATE_HMAC_PURPOSE ||
          !digestsEqual(state.materialDigest, input.materialDigest) ||
          state.status !== "PENDING"
        ) {
          return null;
        }

        const now = assertTimestamp(input.now);
        const bindingMatches =
          state.providerId === input.providerId &&
          state.callbackRouteId === input.callbackRouteId &&
          state.transactionBinding === input.transactionBinding;
        const generationMatches =
          current !== null &&
          typeof current.generation === "bigint" &&
          state.restoreGeneration === current.generation;
        const expired =
          current === null ||
          !generationMatches ||
          now.getTime() >= state.expiresAt.getTime();

        if (!bindingMatches || expired) {
          const invalidationData = expired
            ? { status: "EXPIRED" as const, version: { increment: 1 } }
            : {
                status: "REVOKED" as const,
                version: { increment: 1 },
                revokedAt: now,
              };
          await transaction.oAuthState.updateMany({
            where: {
              oauthStateId: state.oauthStateId,
              status: "PENDING",
              version: state.version,
            },
            data: invalidationData,
          });
          return null;
        }

        const consumed = await transaction.oAuthState.updateMany({
          where: {
            oauthStateId: state.oauthStateId,
            materialDigest: input.materialDigest,
            hmacEnvironment: this.environment,
            hmacPurpose: OAUTH_STATE_HMAC_PURPOSE,
            status: "PENDING",
            version: state.version,
            providerId: input.providerId,
            callbackRouteId: input.callbackRouteId,
            transactionBinding: input.transactionBinding,
            restoreGeneration: state.restoreGeneration,
            expiresAt: { gt: now },
          },
          data: {
            status: "CONSUMED",
            consumedAt: now,
            version: { increment: 1 },
          },
        });
        if (consumed.count !== 1) {
          return null;
        }

        const consumedState = await transaction.oAuthState.findUnique({
          where: { oauthStateId: state.oauthStateId },
        });
        return consumedState === null
          ? null
          : toOAuthStateRecord(consumedState);
      },
    );
  }
}

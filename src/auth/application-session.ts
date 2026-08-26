import {
  APPLICATION_SESSION_ABSOLUTE_TTL_MS,
  APPLICATION_SESSION_HMAC_PURPOSE,
  APPLICATION_SESSION_IDLE_MINUTES,
  ApplicationSessionConfigurationError,
  AuthenticationFailure,
  AuthKeyUnavailableError,
  createOpaqueMaterial,
  createOpaqueRecordId,
  deriveHmacDigest,
  digestsEqual,
  resolveDigestVersions,
  type ApplicationSessionRecord,
  type ApplicationSessionStore,
  type HmacKeyResolver,
  type IdleExpiryMinutes,
} from "./application-session-store";
import {
  assertEnvironment,
  assertIdentifier,
  assertTimestamp,
  parseMaterial,
} from "./auth-input-validation";

export const APPLICATION_SESSION_IDLE_DEFAULT_MINUTES: IdleExpiryMinutes = 60;

export type ApplicationSessionServiceOptions = Readonly<{
  store: ApplicationSessionStore;
  environment: string;
  keyResolver: HmacKeyResolver;
  idleExpiryMinutes?: IdleExpiryMinutes;
  now?: () => Date;
}>;

export type AuthenticatedApplicationSession = Readonly<{
  applicationSessionId: string;
  userId: string;
  restoreGeneration: bigint;
  issuedAt: Date;
  lastActivityAt: Date;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  version: number;
}>;

export type IssuedApplicationSession = Readonly<{
  material: string;
  session: AuthenticatedApplicationSession;
}>;

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function addMilliseconds(value: Date, milliseconds: number): Date {
  const timestamp = value.getTime() + milliseconds;
  if (!Number.isFinite(timestamp)) {
    throw new ApplicationSessionConfigurationError();
  }

  return new Date(timestamp);
}

function minDate(left: Date, right: Date): Date {
  return left.getTime() <= right.getTime() ? cloneDate(left) : cloneDate(right);
}

function parseIdleExpiryMinutes(value: IdleExpiryMinutes | undefined): IdleExpiryMinutes {
  if (value === undefined) {
    return APPLICATION_SESSION_IDLE_DEFAULT_MINUTES;
  }

  if (!APPLICATION_SESSION_IDLE_MINUTES.includes(value)) {
    throw new ApplicationSessionConfigurationError();
  }

  return value;
}

function publicSession(record: ApplicationSessionRecord): AuthenticatedApplicationSession {
  if (record.status !== "ACTIVE") {
    throw new AuthenticationFailure();
  }

  return Object.freeze({
    applicationSessionId: record.applicationSessionId,
    userId: record.userId,
    restoreGeneration: record.restoreGeneration,
    issuedAt: cloneDate(record.issuedAt),
    lastActivityAt: cloneDate(record.lastActivityAt),
    idleExpiresAt: cloneDate(record.idleExpiresAt),
    absoluteExpiresAt: cloneDate(record.absoluteExpiresAt),
    version: record.version,
  });
}

/**
 * Application Session lifecycle. The browser-facing material is returned only
 * from issue/rotation; all persistence methods receive only its digest.
 */
export class ApplicationSessionService {
  private readonly store: ApplicationSessionStore;
  private readonly environment: string;
  private readonly keyResolver: HmacKeyResolver;
  private readonly idleExpiryMinutes: IdleExpiryMinutes;
  private readonly now: () => Date;

  constructor(options: ApplicationSessionServiceOptions) {
    this.store = options.store;
    this.environment = assertEnvironment(options.environment);
    this.keyResolver = options.keyResolver;
    this.idleExpiryMinutes = parseIdleExpiryMinutes(options.idleExpiryMinutes);
    this.now = options.now ?? (() => new Date());
  }

  async issue(userId: string): Promise<IssuedApplicationSession> {
    const validUserId = assertIdentifier(userId);
    const now = assertTimestamp(this.now());
    const restoreGeneration = await this.store.getCurrentRestoreGeneration();
    const version = this.currentKeyVersion();
    const material = createOpaqueMaterial();
    const materialDigest = deriveHmacDigest({
      material,
      environment: this.environment,
      purpose: APPLICATION_SESSION_HMAC_PURPOSE,
      version,
      keyResolver: this.keyResolver,
    });
    const absoluteExpiresAt = addMilliseconds(
      now,
      APPLICATION_SESSION_ABSOLUTE_TTL_MS,
    );
    const idleExpiresAt = minDate(
      addMilliseconds(now, this.idleExpiryMinutes * 60 * 1000),
      absoluteExpiresAt,
    );
    const record = await this.store.create({
      applicationSessionId: createOpaqueRecordId(),
      materialDigest,
      hmacEnvironment: this.environment,
      hmacPurpose: APPLICATION_SESSION_HMAC_PURPOSE,
      digestVersion: version,
      userId: validUserId,
      restoreGeneration,
      status: "ACTIVE",
      issuedAt: now,
      lastActivityAt: now,
      idleExpiresAt,
      absoluteExpiresAt,
      version: 0,
    });

    return Object.freeze({
      material,
      session: publicSession(record),
    });
  }

  async authenticate(materialInput: unknown): Promise<AuthenticatedApplicationSession | null> {
    const material = parseMaterial(materialInput);
    if (material === null) {
      return null;
    }

    const record = await this.findByMaterial(material);
    if (record === null || record.status !== "ACTIVE") {
      return null;
    }

    const now = assertTimestamp(this.now());
    const currentGeneration = await this.store.getCurrentRestoreGeneration();
    if (record.restoreGeneration !== currentGeneration) {
      await this.store.revoke({
        applicationSessionId: record.applicationSessionId,
        expectedVersion: record.version,
        now,
      });
      return null;
    }

    if (
      now.getTime() >= record.idleExpiresAt.getTime() ||
      now.getTime() >= record.absoluteExpiresAt.getTime()
    ) {
      await this.store.expire({
        applicationSessionId: record.applicationSessionId,
        expectedVersion: record.version,
      });
      return null;
    }

    return publicSession(record);
  }

  /**
   * Update idle expiry only for an explicitly user-operated request. There is
   * intentionally no generic request or focus/polling refresh method.
   */
  async recordUserOperation(
    materialInput: unknown,
  ): Promise<AuthenticatedApplicationSession | null> {
    const material = parseMaterial(materialInput);
    if (material === null) {
      return null;
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const authenticated = await this.authenticate(material);
      if (authenticated === null) {
        return null;
      }

      const now = assertTimestamp(this.now());
      const idleExpiresAt = minDate(
        addMilliseconds(now, this.idleExpiryMinutes * 60 * 1000),
        authenticated.absoluteExpiresAt,
      );
      if (now.getTime() >= authenticated.absoluteExpiresAt.getTime()) {
        return null;
      }

      const updated = await this.store.touchIdle({
        applicationSessionId: authenticated.applicationSessionId,
        expectedVersion: authenticated.version,
        now,
        idleExpiresAt,
      });
      if (updated !== null) {
        return publicSession(updated);
      }
    }

    return null;
  }

  /**
   * Rotate material at Login/authentication-boundary changes. The original
   * absolute expiry is carried over so rotation cannot extend the 24-hour
   * boundary.
   */
  async rotate(materialInput: unknown): Promise<IssuedApplicationSession | null> {
    const material = parseMaterial(materialInput);
    if (material === null) {
      return null;
    }

    const previous = await this.authenticate(material);
    if (previous === null) {
      return null;
    }

    const now = assertTimestamp(this.now());
    if (now.getTime() >= previous.absoluteExpiresAt.getTime()) {
      return null;
    }

    const version = this.currentKeyVersion();
    const replacementMaterial = createOpaqueMaterial();
    const replacementDigest = deriveHmacDigest({
      material: replacementMaterial,
      environment: this.environment,
      purpose: APPLICATION_SESSION_HMAC_PURPOSE,
      version,
      keyResolver: this.keyResolver,
    });
    const replacementIdleExpiresAt = minDate(
      addMilliseconds(now, this.idleExpiryMinutes * 60 * 1000),
      previous.absoluteExpiresAt,
    );
    const replacement = await this.store.rotate({
      previous: {
        applicationSessionId: previous.applicationSessionId,
        restoreGeneration: previous.restoreGeneration,
        status: "ACTIVE",
        version: previous.version,
      },
      replacement: {
        applicationSessionId: createOpaqueRecordId(),
        materialDigest: replacementDigest,
        hmacEnvironment: this.environment,
        hmacPurpose: APPLICATION_SESSION_HMAC_PURPOSE,
        digestVersion: version,
        userId: previous.userId,
        restoreGeneration: previous.restoreGeneration,
        status: "ACTIVE",
        issuedAt: previous.issuedAt,
        lastActivityAt: now,
        idleExpiresAt: replacementIdleExpiresAt,
        absoluteExpiresAt: previous.absoluteExpiresAt,
        version: previous.version + 1,
      },
      now,
    });

    if (replacement === null) {
      return null;
    }

    return Object.freeze({
      material: replacementMaterial,
      session: publicSession(replacement),
    });
  }

  async revoke(materialInput: unknown): Promise<boolean> {
    const material = parseMaterial(materialInput);
    if (material === null) {
      return false;
    }

    const authenticated = await this.authenticate(material);
    if (authenticated === null) {
      return false;
    }

    return this.store.revoke({
      applicationSessionId: authenticated.applicationSessionId,
      expectedVersion: authenticated.version,
      now: assertTimestamp(this.now()),
    });
  }

  private currentKeyVersion(): number {
    try {
      const namespace = {
        environment: this.environment,
        purpose: APPLICATION_SESSION_HMAC_PURPOSE,
      } as const;
      const versions = resolveDigestVersions(this.keyResolver, namespace);
      const currentVersion = versions[0];
      if (currentVersion === undefined) {
        throw new ApplicationSessionConfigurationError();
      }

      return currentVersion;
    } catch (error: unknown) {
      if (error instanceof ApplicationSessionConfigurationError) {
        throw error;
      }

      throw new ApplicationSessionConfigurationError();
    }
  }

  private async findByMaterial(
    material: string,
  ): Promise<ApplicationSessionRecord | null> {
    const namespace = {
      environment: this.environment,
      purpose: APPLICATION_SESSION_HMAC_PURPOSE,
    } as const;
    const versions = resolveDigestVersions(this.keyResolver, namespace);
    for (const version of versions) {
      let materialDigest: string;
      try {
        materialDigest = deriveHmacDigest({
          material,
          environment: this.environment,
          purpose: APPLICATION_SESSION_HMAC_PURPOSE,
          version,
          keyResolver: this.keyResolver,
        });
      } catch (error: unknown) {
        if (error instanceof AuthKeyUnavailableError) {
          continue;
        }

        throw error;
      }

      const record = await this.store.findByDigest({
        materialDigest,
        hmacEnvironment: this.environment,
        digestVersion: version,
      });
      if (
        record !== null &&
        record.digestVersion === version &&
        record.hmacEnvironment === this.environment &&
        record.hmacPurpose === APPLICATION_SESSION_HMAC_PURPOSE &&
        digestsEqual(record.materialDigest, materialDigest)
      ) {
        return record;
      }
    }

    return null;
  }
}

import {
  parseCanonicalControlServerOrigin,
  parsePairingClientRequest,
  type PairingClientRequest,
} from "@/src/local-runner/pairing-client.js";
import {
  PairingCodeStoreError,
  type PairingCodeRegistrationHandler,
  type IssuedPairingCode,
  type PairingCodeIssueInput,
  type PairingCodeRegistrationResult,
  type PairingCodeRecord,
  type PairingCodeStore,
} from "./persistence/pairing-code-store.js";

export const PAIRING_EXCHANGE_REJECTED_CODE =
  "PAIRING_EXCHANGE_REJECTED" as const;
export const PAIRING_EXCHANGE_UNAVAILABLE_CODE =
  "PAIRING_EXCHANGE_UNAVAILABLE" as const;
export const PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE =
  "PAIRING_EXCHANGE_CONFIGURATION_INVALID" as const;

export type PairingExchangeErrorCode =
  | typeof PAIRING_EXCHANGE_UNAVAILABLE_CODE
  | typeof PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE;

const ERROR_MESSAGES: Readonly<Record<PairingExchangeErrorCode, string>> = {
  [PAIRING_EXCHANGE_UNAVAILABLE_CODE]: "Pairing exchange is unavailable.",
  [PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE]:
    "Pairing exchange configuration is invalid.",
};

/** Exchange errors never contain a Code, URL, database detail, or identity. */
export class PairingExchangeError extends Error {
  constructor(readonly code: PairingExchangeErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "PairingExchangeError";
  }
}

export type PairingExchangeRejected = Readonly<{
  status: "rejected";
  code: typeof PAIRING_EXCHANGE_REJECTED_CODE;
}>;

export type PairingExchangeAccepted = Readonly<{
  status: "accepted";
  ownerUserId: string;
  canonicalOrigin: string;
}>;

export type PairingExchangeResult =
  | PairingExchangeRejected
  | PairingExchangeAccepted;

export type PairingExchangeRegistrationAccepted = Readonly<{
  status: "accepted";
  runnerId: string;
  ownerUserId: string;
  canonicalOrigin: string;
}>;

export type PairingExchangeRegistrationResult =
  | PairingExchangeRejected
  | PairingExchangeRegistrationAccepted;

export type PairingExchangeRegistrationHandler = PairingCodeRegistrationHandler;

export type PairingExchangeOptions = Readonly<{
  store: PairingCodeStore;
  controlServerOrigin: unknown;
}>;

export type PairingExchangeIssueInput = Readonly<{
  /** Resolved from the authenticated Owner boundary, never from the CLI. */
  ownerUserId: unknown;
}>;

export type PairingExchangeRequest = PairingClientRequest;

const REJECTED_RESULT: PairingExchangeRejected = Object.freeze({
  status: "rejected",
  code: PAIRING_EXCHANGE_REJECTED_CODE,
});

function safeOwnerId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function safeRunnerId(value: unknown): value is string {
  return safeOwnerId(value);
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

function readIssueOwnerUserId(input: unknown): unknown {
  if (!isPlainRecord(input)) {
    throw new PairingExchangeError(
      PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE,
    );
  }

  let ownKeys: readonly PropertyKey[];
  let ownerUserIdDescriptor: PropertyDescriptor | undefined;
  try {
    ownKeys = Reflect.ownKeys(input);
    ownerUserIdDescriptor = Object.getOwnPropertyDescriptor(
      input,
      "ownerUserId",
    );
  } catch {
    throw new PairingExchangeError(
      PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE,
    );
  }

  if (
    ownKeys.length !== 1 ||
    ownerUserIdDescriptor === undefined ||
    !("value" in ownerUserIdDescriptor) ||
    ownerUserIdDescriptor.value === undefined
  ) {
    throw new PairingExchangeError(
      PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE,
    );
  }

  return ownerUserIdDescriptor.value;
}

function consumedPairingResult(
  record: PairingCodeRecord,
  expectedOrigin: string,
): PairingExchangeAccepted {
  if (
    record.status !== "CONSUMED" ||
    record.canonicalOrigin !== expectedOrigin ||
    !safeOwnerId(record.ownerUserId)
  ) {
    throw new PairingExchangeError(PAIRING_EXCHANGE_UNAVAILABLE_CODE);
  }

  return Object.freeze({
    status: "accepted" as const,
    ownerUserId: record.ownerUserId,
    canonicalOrigin: expectedOrigin,
  });
}

function registeredPairingResult(
  result: PairingCodeRegistrationResult,
  expectedOrigin: string,
): PairingExchangeRegistrationAccepted {
  if (
    result.record.status !== "CONSUMED" ||
    result.record.canonicalOrigin !== expectedOrigin ||
    !safeOwnerId(result.record.ownerUserId) ||
    result.record.registeredRunnerId !== result.runnerId ||
    !safeRunnerId(result.runnerId)
  ) {
    throw new PairingExchangeError(PAIRING_EXCHANGE_UNAVAILABLE_CODE);
  }

  return Object.freeze({
    status: "accepted" as const,
    runnerId: result.runnerId,
    ownerUserId: result.record.ownerUserId,
    canonicalOrigin: expectedOrigin,
  });
}

/**
 * Server-side Pairing exchange. The only client selectors are the submitted
 * Server URL and bearer Code. Owner and Restore Generation are read from the
 * persisted record/current server state by the store.
 */
export class PairingExchange {
  private readonly store: PairingCodeStore;
  private readonly controlServerOrigin: string;

  constructor(options: PairingExchangeOptions) {
    if (
      typeof options !== "object" ||
      options === null ||
      typeof options.store !== "object" ||
      options.store === null
    ) {
      throw new PairingExchangeError(
        PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE,
      );
    }

    let origin: string;
    try {
      origin = parseCanonicalControlServerOrigin(options.controlServerOrigin);
    } catch {
      throw new PairingExchangeError(
        PAIRING_EXCHANGE_CONFIGURATION_INVALID_CODE,
      );
    }

    this.store = options.store;
    this.controlServerOrigin = origin;
  }

  /** Issue uses the configured server origin, not an input-provided origin. */
  async issue(input: PairingExchangeIssueInput): Promise<IssuedPairingCode> {
    const issueInput: PairingCodeIssueInput = {
      ownerUserId: readIssueOwnerUserId(input),
      canonicalOrigin: this.controlServerOrigin,
    };
    try {
      return await this.store.issue(issueInput);
    } catch (error: unknown) {
      if (error instanceof PairingExchangeError) {
        throw error;
      }
      if (error instanceof PairingCodeStoreError) {
        throw new PairingExchangeError(
          PAIRING_EXCHANGE_UNAVAILABLE_CODE,
        );
      }
      throw new PairingExchangeError(PAIRING_EXCHANGE_UNAVAILABLE_CODE);
    }
  }

  async exchange(input: unknown): Promise<PairingExchangeResult> {
    let request: PairingClientRequest;
    try {
      request = parsePairingClientRequest(input);
    } catch {
      return REJECTED_RESULT;
    }

    // This comparison is deliberately performed before the store lookup. A
    // client cannot redirect a valid Code to another configured origin.
    if (request.serverUrl !== this.controlServerOrigin) {
      return REJECTED_RESULT;
    }

    let consumed: PairingCodeRecord | null;
    try {
      consumed = await this.store.consume({
        code: request.pairingCode,
        canonicalOrigin: this.controlServerOrigin,
      });
    } catch (error: unknown) {
      if (error instanceof PairingCodeStoreError) {
        throw new PairingExchangeError(
          PAIRING_EXCHANGE_UNAVAILABLE_CODE,
        );
      }
      throw new PairingExchangeError(PAIRING_EXCHANGE_UNAVAILABLE_CODE);
    }

    if (consumed === null) {
      return REJECTED_RESULT;
    }

    return consumedPairingResult(consumed, this.controlServerOrigin);
  }

  /**
   * Exchange and Runner registration share the Pairing Store transaction.
   * A consumed registration is replayed through the persisted Runner binding
   * without invoking a new-Runner creator.
   */
  async exchangeAndRegister(
    input: unknown,
    handler: PairingExchangeRegistrationHandler,
  ): Promise<PairingExchangeRegistrationResult> {
    let request: PairingClientRequest;
    try {
      request = parsePairingClientRequest(input);
    } catch {
      return REJECTED_RESULT;
    }

    if (request.serverUrl !== this.controlServerOrigin) {
      return REJECTED_RESULT;
    }

    let registered: PairingCodeRegistrationResult | null;
    try {
      registered = await this.store.consumeAndRegister(
        {
          code: request.pairingCode,
          canonicalOrigin: this.controlServerOrigin,
        },
        handler,
      );
    } catch (error: unknown) {
      if (error instanceof PairingCodeStoreError) {
        throw new PairingExchangeError(
          PAIRING_EXCHANGE_UNAVAILABLE_CODE,
        );
      }
      throw new PairingExchangeError(PAIRING_EXCHANGE_UNAVAILABLE_CODE);
    }

    if (registered === null) return REJECTED_RESULT;
    return registeredPairingResult(registered, this.controlServerOrigin);
  }
}

export function createPairingExchange(
  options: PairingExchangeOptions,
): PairingExchange {
  return new PairingExchange(options);
}

export const exchangePairingCode = (
  exchange: PairingExchange,
  input: unknown,
): Promise<PairingExchangeResult> => exchange.exchange(input);

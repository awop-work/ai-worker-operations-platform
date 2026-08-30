import { randomUUID } from "node:crypto";
import type {
  Prisma,
  PrismaClient,
  Runner as PrismaRunner,
} from "@prisma/client";

import {
  PairingExchange,
  PairingExchangeError,
} from "@/src/control-server/pairing-exchange.js";
import type { RunnerRegistration } from "@/src/local-runner/cli.js";
import {
  parseCanonicalControlServerOrigin,
  type PairingClientRequest,
} from "@/src/local-runner/pairing-client.js";

export const RUNNER_PLATFORM_MACOS = "MACOS" as const;
export const RUNNER_REGISTRATION_STATUS = "PAUSED" as const;
export const RUNNER_REGISTRATION_DISPLAY_NAME = "Local Runner" as const;

export const RUNNER_REGISTRATION_PAIRING_REJECTED_CODE =
  "RUNNER_REGISTRATION_PAIRING_REJECTED" as const;
export const RUNNER_REGISTRATION_UNAVAILABLE_CODE =
  "RUNNER_REGISTRATION_UNAVAILABLE" as const;
export const RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE =
  "RUNNER_REGISTRATION_CONFIGURATION_INVALID" as const;
export const RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE =
  "RUNNER_REGISTRATION_INVARIANT_VIOLATION" as const;

export type RunnerRegistrationErrorCode =
  | typeof RUNNER_REGISTRATION_PAIRING_REJECTED_CODE
  | typeof RUNNER_REGISTRATION_UNAVAILABLE_CODE
  | typeof RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE
  | typeof RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE;

const ERROR_MESSAGES: Readonly<
  Record<RunnerRegistrationErrorCode, string>
> = {
  [RUNNER_REGISTRATION_PAIRING_REJECTED_CODE]:
    "Runner registration Pairing Code was rejected.",
  [RUNNER_REGISTRATION_UNAVAILABLE_CODE]:
    "Runner registration is unavailable.",
  [RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE]:
    "Runner registration configuration is invalid.",
  [RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE]:
    "Runner registration persistence invariant violated.",
};

/** Registration errors never contain a Code, URL, identity, or database detail. */
export class RunnerRegistrationError extends Error {
  constructor(readonly code: RunnerRegistrationErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "RunnerRegistrationError";
  }
}

export type RunnerRegistrationRequest = PairingClientRequest;

export type RunnerRegistrationOptions = Readonly<{
  client: PrismaClient;
  pairingExchange: PairingExchange;
  controlServerOrigin: unknown;
  runnerIdFactory?: () => string;
}>;

export interface RunnerRegistrationPort {
  register(input: unknown): Promise<RunnerRegistration>;
}

function fail(code: RunnerRegistrationErrorCode): never {
  throw new RunnerRegistrationError(code);
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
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

function parseOwnerUserId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }
  return value;
}

function parseRunnerId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    return fail(RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE);
  }
  return value;
}

function parseControlServerOrigin(value: unknown): string {
  try {
    return parseCanonicalControlServerOrigin(value);
  } catch {
    return fail(RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE);
  }
}

function parseDate(value: unknown): Date {
  if (!(value instanceof Date)) {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }

  let timestamp: number;
  try {
    timestamp = value.getTime();
  } catch {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }
  if (!Number.isFinite(timestamp)) {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }
  return new Date(timestamp);
}

function parseVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }
  return value;
}

function toRegistration(
  row: PrismaRunner,
  expectedRunnerId: string,
  expectedOwnerUserId: string,
  expectedOrigin: string,
): RunnerRegistration {
  if (
    row.runnerId !== expectedRunnerId ||
    row.ownerUserId !== expectedOwnerUserId ||
    row.displayName !== RUNNER_REGISTRATION_DISPLAY_NAME ||
    row.platform !== RUNNER_PLATFORM_MACOS ||
    row.status !== RUNNER_REGISTRATION_STATUS ||
    parseVersion(row.version) !== 0
  ) {
    return fail(RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE);
  }
  parseDate(row.createdAt);
  parseDate(row.updatedAt);

  return Object.freeze({
    status: "registered" as const,
    runnerId: expectedRunnerId,
    ownerUserId: expectedOwnerUserId,
    controlServerOrigin: expectedOrigin,
  });
}

function validateOptions(options: RunnerRegistrationOptions): {
  client: PrismaClient;
  pairingExchange: PairingExchange;
  controlServerOrigin: string;
  runnerIdFactory: () => string;
} {
  if (
    typeof options !== "object" ||
    options === null ||
    typeof options.client !== "object" ||
    options.client === null ||
    typeof options.pairingExchange !== "object" ||
    options.pairingExchange === null ||
    (options.runnerIdFactory !== undefined &&
      typeof options.runnerIdFactory !== "function")
  ) {
    return fail(RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE);
  }

  return {
    client: options.client,
    pairingExchange: options.pairingExchange,
    controlServerOrigin: parseControlServerOrigin(options.controlServerOrigin),
    runnerIdFactory: options.runnerIdFactory ?? randomUUID,
  };
}

/**
 * Server-side registration adapter for the C0 exchange and C1 CLI contract.
 * Pairing consumption happens before Runner persistence; a rejected or
 * replayed Code never reaches the Runner table. Registration deliberately
 * persists PAUSED, so it cannot be mistaken for a Safety Gate approval.
 */
export class PrismaRunnerRegistrationRepository
  implements RunnerRegistrationPort
{
  private readonly client: PrismaClient;
  private readonly pairingExchange: PairingExchange;
  private readonly controlServerOrigin: string;
  private readonly runnerIdFactory: () => string;

  constructor(options: RunnerRegistrationOptions) {
    const validated = validateOptions(options);
    this.client = validated.client;
    this.pairingExchange = validated.pairingExchange;
    this.controlServerOrigin = validated.controlServerOrigin;
    this.runnerIdFactory = validated.runnerIdFactory;
  }

  async register(input: unknown): Promise<RunnerRegistration> {
    let exchanged: Awaited<
      ReturnType<PairingExchange["exchange"]>
    >;
    try {
      exchanged = await this.pairingExchange.exchange(input);
    } catch (error: unknown) {
      if (error instanceof PairingExchangeError) {
        throw new RunnerRegistrationError(
          RUNNER_REGISTRATION_UNAVAILABLE_CODE,
        );
      }
      throw new RunnerRegistrationError(
        RUNNER_REGISTRATION_UNAVAILABLE_CODE,
      );
    }

    if (exchanged.status === "rejected") {
      throw new RunnerRegistrationError(
        RUNNER_REGISTRATION_PAIRING_REJECTED_CODE,
      );
    }
    if (
      exchanged.status !== "accepted" ||
      exchanged.canonicalOrigin !== this.controlServerOrigin
    ) {
      throw new RunnerRegistrationError(
        RUNNER_REGISTRATION_INVARIANT_VIOLATION_CODE,
      );
    }

    const ownerUserId = parseOwnerUserId(exchanged.ownerUserId);
    let runnerId: string;
    try {
      runnerId = parseRunnerId(this.runnerIdFactory());
    } catch (error: unknown) {
      if (error instanceof RunnerRegistrationError) {
        throw error;
      }
      throw new RunnerRegistrationError(
        RUNNER_REGISTRATION_CONFIGURATION_INVALID_CODE,
      );
    }

    try {
      return await this.client.$transaction(
        async (transaction: Prisma.TransactionClient) =>
          toRegistration(
            await transaction.runner.create({
              data: {
                runnerId,
                ownerUserId,
                displayName: RUNNER_REGISTRATION_DISPLAY_NAME,
                platform: RUNNER_PLATFORM_MACOS,
                status: RUNNER_REGISTRATION_STATUS,
                version: 0,
              },
            }),
            runnerId,
            ownerUserId,
            this.controlServerOrigin,
          ),
      );
    } catch (error: unknown) {
      if (error instanceof RunnerRegistrationError) {
        throw error;
      }
      throw new RunnerRegistrationError(
        RUNNER_REGISTRATION_UNAVAILABLE_CODE,
      );
    }
  }
}

export function createRunnerRegistrationRepository(
  options: RunnerRegistrationOptions,
): PrismaRunnerRegistrationRepository {
  return new PrismaRunnerRegistrationRepository(options);
}

export const createRunnerRegistration = createRunnerRegistrationRepository;

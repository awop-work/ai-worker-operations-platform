import {
  parseRestoreGeneration,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";

export const GENERATION_FENCE_REJECTED_CODE = "GENERATION_FENCE_REJECTED" as const;

export class GenerationFenceError extends Error {
  readonly code = GENERATION_FENCE_REJECTED_CODE;

  constructor() {
    super("Restore generation fence rejected.");
    this.name = "GenerationFenceError";
  }
}

export type GenerationFenceResult = Readonly<{
  status: "accepted";
  generation: RestoreGeneration;
}>;

type CurrentGenerationRow = Readonly<{
  generation: unknown;
}>;

type CurrentGenerationQuery = Readonly<{
  where: Readonly<{
    isCurrent: true;
  }>;
  select: Readonly<{
    generation: true;
  }>;
}>;

export interface GenerationFenceTransaction {
  readonly restoreGeneration: {
    findFirst(
      args: CurrentGenerationQuery,
    ): PromiseLike<CurrentGenerationRow | null>;
  };
}

const MAX_SAFE_INTEGER_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

function rejectGeneration(): never {
  throw new GenerationFenceError();
}

function parseGeneration(value: unknown): RestoreGeneration {
  try {
    if (typeof value === "bigint") {
      if (value < 0n || value > MAX_SAFE_INTEGER_BIGINT) {
        return rejectGeneration();
      }

      return parseRestoreGeneration(Number(value));
    }

    return parseRestoreGeneration(value);
  } catch (error: unknown) {
    if (error instanceof GenerationFenceError) {
      throw error;
    }

    return rejectGeneration();
  }
}

async function readCurrentGeneration(
  transaction: GenerationFenceTransaction,
): Promise<RestoreGeneration> {
  const current = await transaction.restoreGeneration.findFirst({
    where: { isCurrent: true },
    select: { generation: true },
  });

  if (current === null) {
    return rejectGeneration();
  }

  return parseGeneration(current.generation);
}

/**
 * Read the unique current generation inside the caller's transaction and
 * accept only an equal, safe shared-envelope generation.
 */
export async function assertCurrentGeneration(
  transaction: GenerationFenceTransaction,
  inputGeneration: unknown,
): Promise<GenerationFenceResult> {
  const expected = parseGeneration(inputGeneration);
  const current = await readCurrentGeneration(transaction);

  if (expected !== current) {
    return rejectGeneration();
  }

  return Object.freeze({
    status: "accepted" as const,
    generation: current,
  });
}

/**
 * Run one Command, Result, Event, or Artifact write only after the common
 * generation fence has accepted it in the same transaction.
 */
export async function withGenerationFence<T>(
  transaction: GenerationFenceTransaction,
  inputGeneration: unknown,
  operation: (fence: GenerationFenceResult) => T | PromiseLike<T>,
): Promise<T> {
  if (typeof operation !== "function") {
    throw new TypeError("Generation fence operation must be a function.");
  }

  const fence = await assertCurrentGeneration(transaction, inputGeneration);
  return operation(fence);
}

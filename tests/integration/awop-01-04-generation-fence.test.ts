import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  GENERATION_FENCE_REJECTED_CODE,
  GenerationFenceError,
  withGenerationFence,
} from "../../src/control-server/persistence/generation-fence.js";

const configuredDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined) return false;

  try {
    const parsed = new URL(value);
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(parsed.hostname) &&
      parsed.pathname.slice(1) === "awop_test"
    );
  } catch {
    return false;
  }
}

const integrationEnabled =
  process.env.RUN_DATABASE_INTEGRATION === "1" &&
  isDedicatedDatabaseUrl(configuredDatabaseUrl);

let prisma: PrismaClient | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("database integration is not enabled");
  }

  return prisma;
}

async function execute(
  client: PrismaClient | Prisma.TransactionClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends Record<string, unknown>>(
  client: PrismaClient | Prisma.TransactionClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

function nextGeneration(): bigint {
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000);
}

function isFenceRejection(error: unknown): boolean {
  assert.ok(error instanceof GenerationFenceError);
  assert.equal(error.code, GENERATION_FENCE_REJECTED_CODE);
  assert.equal(error.message, "Restore generation fence rejected.");
  return true;
}

before(async () => {
  if (!integrationEnabled) return;

  prisma = new PrismaClient({
    datasources: { db: { url: configuredDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "the database current generation is unique and fences writes in one transaction",
  { skip: !integrationEnabled },
  async () => {
    const client = database();
    const fixtureGeneration = nextGeneration();

    try {
      await client.$transaction(async (transaction) => {
        await execute(
          transaction,
          "UPDATE restore_generations SET is_current = false WHERE is_current = true",
        );
        await execute(
          transaction,
          `
            INSERT INTO restore_generations
              (generation, is_current, activated_at, activated_by_user_id, reason_code)
            VALUES ($1, true, CURRENT_TIMESTAMP, NULL, $2)
          `,
          fixtureGeneration,
          "awop-01-16-test",
        );

        const currentRows = await query<{ generation: bigint }>(
          transaction,
          "SELECT generation FROM restore_generations WHERE is_current = true",
        );
        assert.deepEqual(currentRows.map((row) => row.generation), [fixtureGeneration]);

        let writes = 0;
        const accepted = await withGenerationFence(
          transaction,
          fixtureGeneration,
          (fence) => {
            writes += 1;
            return fence;
          },
        );
        assert.equal(accepted.status, "accepted");
        assert.equal(accepted.generation, Number(fixtureGeneration));
        assert.equal(writes, 1);

        for (const input of [fixtureGeneration - 1n, fixtureGeneration + 1n]) {
          await assert.rejects(
            () => withGenerationFence(transaction, input, () => {
              writes += 1;
            }),
            isFenceRejection,
          );
        }
        assert.equal(writes, 1);
      });
    } finally {
      await client.$transaction(async (transaction) => {
        await execute(
          transaction,
          "UPDATE restore_generations SET is_current = false WHERE is_current = true",
        );
        await execute(
          transaction,
          "DELETE FROM restore_generations WHERE generation = $1",
          fixtureGeneration,
        );
        await execute(
          transaction,
          "UPDATE restore_generations SET is_current = true WHERE generation = 0",
        );
      });
    }
  },
);

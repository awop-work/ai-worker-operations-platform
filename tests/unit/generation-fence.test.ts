import assert from "node:assert/strict";
import test from "node:test";

import {
  assertCurrentGeneration,
  GENERATION_FENCE_REJECTED_CODE,
  GenerationFenceError,
  type GenerationFenceTransaction,
  withGenerationFence,
} from "../../src/control-server/persistence/generation-fence.js";

function createTransaction(currentGeneration: unknown): {
  transaction: GenerationFenceTransaction;
  calls: unknown[];
} {
  const calls: unknown[] = [];
  const transaction: GenerationFenceTransaction = {
    restoreGeneration: {
      findFirst: async (args) => {
        calls.push(args);
        return currentGeneration === null
          ? null
          : { generation: currentGeneration };
      },
    },
  };

  return { transaction, calls };
}

function isFenceRejection(error: unknown): error is GenerationFenceError {
  if (!(error instanceof GenerationFenceError)) return false;

  assert.equal(error.code, GENERATION_FENCE_REJECTED_CODE);
  assert.equal(error.message, "Restore generation fence rejected.");
  return true;
}

test("the current safe generation is read once inside the transaction", async () => {
  const { transaction, calls } = createTransaction(7n);

  const result = await assertCurrentGeneration(transaction, 7);

  assert.deepEqual(result, { status: "accepted", generation: 7 });
  assert.deepEqual(calls, [
    {
      where: { isCurrent: true },
      select: { generation: true },
    },
  ]);
});

test("stale, future, missing, and invalid generations share one safe rejection", async () => {
  const cases: readonly [string, unknown, unknown][] = [
    ["stale", 6, 7n],
    ["future", 8, 7n],
    ["missing current row", 7, null],
    ["fractional input", 7.5, 7n],
    ["string input", "7", 7n],
    ["negative input", -1, 7n],
    ["unsafe input", Number.MAX_SAFE_INTEGER + 1, 7n],
    ["unsafe database value", Number.MAX_SAFE_INTEGER, BigInt(Number.MAX_SAFE_INTEGER) + 1n],
  ];

  for (const [label, input, current] of cases) {
    const { transaction } = createTransaction(current);
    await assert.rejects(
      () => assertCurrentGeneration(transaction, input),
      (error: unknown) => {
        if (!isFenceRejection(error)) return false;
        assert.equal(error.message.includes(String(input)), false, label);
        return true;
      },
    );
  }
});

test("invalid input is rejected before the transaction is queried", async () => {
  const { transaction, calls } = createTransaction(7n);

  await assert.rejects(
    () => assertCurrentGeneration(transaction, 7.25),
    isFenceRejection,
  );
  assert.equal(calls.length, 0);
});

test("the shared fence result is reusable for every write kind", async () => {
  const kinds = ["command", "result", "event", "artifact"] as const;

  for (const kind of kinds) {
    const { transaction } = createTransaction(3n);
    const observed = await withGenerationFence(
      transaction,
      3,
      (fence) => ({ kind, status: fence.status, generation: fence.generation }),
    );

    assert.deepEqual(observed, {
      kind,
      status: "accepted",
      generation: 3,
    });
  }
});

test("a rejected fence never invokes the write operation", async () => {
  const { transaction } = createTransaction(3n);
  let writes = 0;

  await assert.rejects(
    () =>
      withGenerationFence(transaction, 2, () => {
        writes += 1;
      }),
    isFenceRejection,
  );

  assert.equal(writes, 0);
});

test("the safe integer boundary is accepted without rounding", async () => {
  const boundary = Number.MAX_SAFE_INTEGER;
  const { transaction } = createTransaction(BigInt(boundary));

  const result = await assertCurrentGeneration(transaction, boundary);

  assert.equal(result.generation, boundary);
});

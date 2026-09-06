import assert from "node:assert/strict";
import test from "node:test";

import {
  ClaimReservationError,
  CLAIM_RESERVATION_INVALID_INPUT_CODE,
  reservationRangesOverlap,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";

test("receipt ranges treat a file and its child path as overlapping", () => {
  assert.equal(
    reservationRangesOverlap(
      [{ path: "src" }],
      [{ path: "src/control-server/task-assignment.ts" }],
    ),
    true,
  );
});

test("receipt ranges keep unrelated repositories out of this boundary", () => {
  assert.equal(
    reservationRangesOverlap(
      [{ path: "src/a.ts" }],
      [{ path: "src/b.ts" }],
    ),
    false,
  );
});

test("unstructured ranges fail closed", () => {
  assert.equal(reservationRangesOverlap({ unknown: true }, [{ path: "src/a.ts" }]), true);
});

test("partially structured ranges fail closed", () => {
  assert.equal(
    reservationRangesOverlap(
      [{ path: "src/a.ts" }, { unknown: true }],
      [{ path: "src/b.ts" }],
    ),
    true,
  );
});

test("path traversal that escapes the repository fails closed", () => {
  assert.equal(
    reservationRangesOverlap([{ path: "../../outside" }], [{ path: "src/a.ts" }]),
    true,
  );
});

test("invalid transaction input exposes only a stable field", () => {
  const error = new ClaimReservationError(CLAIM_RESERVATION_INVALID_INPUT_CODE, "taskId");
  assert.equal(error.code, CLAIM_RESERVATION_INVALID_INPUT_CODE);
  assert.match(error.message, /taskId/u);
});

-- Bind a consumed Pairing Code to the Runner created by the same
-- registration transaction. The column is nullable so existing pending and
-- consumed C0 records remain valid when this forward migration is applied.
ALTER TABLE "pairing_codes"
  ADD COLUMN "registered_runner_id" TEXT;

-- A Runner can be the registration result for at most one Pairing Code.
-- PostgreSQL permits multiple NULL values in a unique index, so legacy and
-- unconsumed rows remain valid while non-null bindings stay one-to-one.
CREATE UNIQUE INDEX "pairing_codes_registered_runner_id_key"
  ON "pairing_codes" ("registered_runner_id");

ALTER TABLE "pairing_codes"
  ADD CONSTRAINT "pairing_codes_registered_runner_status_check"
    CHECK ("registered_runner_id" IS NULL OR "status" = 'CONSUMED');

ALTER TABLE "pairing_codes"
  ADD CONSTRAINT "pairing_codes_registered_runner_id_fkey"
    FOREIGN KEY ("registered_runner_id") REFERENCES "runners"("runner_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

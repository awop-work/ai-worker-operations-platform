-- AWOP-06-02-C0: make receipt rows one atomic, database-enforced boundary.
-- Existing status checks make released_at NULL equivalent to an active row.

CREATE UNIQUE INDEX "claims_active_task_key"
  ON "claims" ("project_id", "task_id")
  WHERE "released_at" IS NULL;

CREATE INDEX "claims_project_id_task_id_status_released_at_idx"
  ON "claims" ("project_id", "task_id", "status", "released_at");

CREATE UNIQUE INDEX "leases_active_task_key"
  ON "leases" ("project_id", "task_id")
  WHERE "released_at" IS NULL;

CREATE INDEX "leases_project_id_task_id_status_released_at_idx"
  ON "leases" ("project_id", "task_id", "status", "released_at");

CREATE INDEX "executions_project_id_task_id_status_idx"
  ON "executions" ("project_id", "task_id", "status");

CREATE INDEX "change_reservations_project_id_repository_id_status_release_idx"
  ON "change_reservations" ("project_id", "repository_id", "status", "released_at");

-- A session may only be bound to the Runner that owns it.  The scalar
-- foreign keys remain in place for Prisma compatibility; this composite key
-- closes the cross-runner binding gap.
ALTER TABLE "runner_sessions"
  ADD CONSTRAINT "runner_sessions_runner_id_runner_session_id_key"
  UNIQUE ("runner_id", "runner_session_id");

ALTER TABLE "leases"
  ADD CONSTRAINT "leases_runner_id_runner_session_id_fkey"
  FOREIGN KEY ("runner_id", "runner_session_id")
  REFERENCES "runner_sessions" ("runner_id", "runner_session_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "executions"
  ADD CONSTRAINT "executions_runner_id_runner_session_id_fkey"
  FOREIGN KEY ("runner_id", "runner_session_id")
  REFERENCES "runner_sessions" ("runner_id", "runner_session_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- PostgreSQL has no exclusion operator for arbitrary JSONB ranges.  Keep an
-- immutable digest expression in the unique index for exact duplicate WRITE
-- ranges at the DB boundary; READ reservations are compatible with each other.
-- The transaction implementation locks the Repository and performs the
-- canonical path-prefix overlap check for every pair containing a WRITE before
-- inserting a new HELD row.  The expression remains database-only because
-- Prisma cannot model a generated column without adding a schema column that
-- the application does not own.
DROP INDEX IF EXISTS "change_reservations_active_range_key";

CREATE UNIQUE INDEX "change_reservations_active_range_key"
  ON "change_reservations" ("project_id", "repository_id", (md5("range"::text)))
  WHERE "status" IN ('HELD', 'REVIEW')
    AND "reservation_kind" = 'WRITE';

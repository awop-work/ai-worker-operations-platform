-- AWOP-07-03-C0 stores immutable Conflict Engine results and the complete
-- versioned input Snapshot used to produce them.
CREATE TABLE "conflict_decisions" (
    "conflict_decision_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "result" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "release_condition" TEXT NOT NULL,
    "evidence" JSONB NOT NULL,
    "conflicting_task_ids" JSONB NOT NULL,
    "target_node_ids" JSONB NOT NULL,
    "decided_by" TEXT NOT NULL,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,
    "input_snapshot_id" TEXT NOT NULL,
    "input_snapshot_hash" TEXT NOT NULL,
    "input_snapshot" JSONB NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "conflict_decisions_pkey" PRIMARY KEY ("conflict_decision_id")
);

ALTER TABLE "conflict_decisions"
  ADD CONSTRAINT "conflict_decisions_schema_version_check"
    CHECK ("schema_version" = 1),
  ADD CONSTRAINT "conflict_decisions_result_check"
    CHECK ("result" IN (
      'NO_CONFLICT',
      'DEPENDENCY',
      'WAITING_FOR_TURN',
      'CONFIRMED_CONFLICT',
      'NEEDS_HUMAN_DECISION'
    )),
  ADD CONSTRAINT "conflict_decisions_reason_check"
    CHECK (length("reason") BETWEEN 1 AND 512 AND "reason" = btrim("reason") AND "reason" !~ '[[:cntrl:]]'),
  ADD CONSTRAINT "conflict_decisions_release_condition_check"
    CHECK (length("release_condition") BETWEEN 1 AND 512 AND "release_condition" = btrim("release_condition") AND "release_condition" !~ '[[:cntrl:]]'),
  ADD CONSTRAINT "conflict_decisions_evidence_check"
    CHECK (
      (jsonb_typeof("evidence") = 'object' AND "evidence" <> '{}'::jsonb)
      OR (jsonb_typeof("evidence") = 'array' AND "evidence" <> '[]'::jsonb)
    ),
  ADD CONSTRAINT "conflict_decisions_conflicting_task_ids_check"
    CHECK (jsonb_typeof("conflicting_task_ids") = 'array'),
  ADD CONSTRAINT "conflict_decisions_target_node_ids_check"
    CHECK (jsonb_typeof("target_node_ids") = 'array'),
  ADD CONSTRAINT "conflict_decisions_input_snapshot_hash_check"
    CHECK ("input_snapshot_hash" ~ '^sha256:[0-9a-f]{64}$'),
  ADD CONSTRAINT "conflict_decisions_input_snapshot_check"
    CHECK (jsonb_typeof("input_snapshot") = 'object'),
  ADD CONSTRAINT "conflict_decisions_restore_generation_nonnegative"
    CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "conflict_decisions_version_nonnegative"
    CHECK ("version" >= 0);

CREATE UNIQUE INDEX "conflict_decisions_project_id_conflict_decision_id_key"
  ON "conflict_decisions" ("project_id", "conflict_decision_id");
CREATE UNIQUE INDEX "conflict_decisions_project_id_input_snapshot_id_key"
  ON "conflict_decisions" ("project_id", "input_snapshot_id");
CREATE INDEX "conflict_decisions_project_id_task_id_created_at_idx"
  ON "conflict_decisions" ("project_id", "task_id", "created_at");
CREATE INDEX "conflict_decisions_project_id_result_created_at_idx"
  ON "conflict_decisions" ("project_id", "result", "created_at");
CREATE INDEX "conflict_decisions_restore_generation_result_idx"
  ON "conflict_decisions" ("restore_generation", "result");

ALTER TABLE "conflict_decisions"
  ADD CONSTRAINT "conflict_decisions_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conflict_decisions"
  ADD CONSTRAINT "conflict_decisions_project_id_task_id_fkey"
    FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conflict_decisions"
  ADD CONSTRAINT "conflict_decisions_restore_generation_fkey"
    FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation")
    ON DELETE RESTRICT ON UPDATE CASCADE;

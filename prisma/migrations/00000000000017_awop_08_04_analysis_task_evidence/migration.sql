-- AWOP-08-04-R15: bind initial-analysis provenance to an existing EXPLORE Task.
ALTER TABLE "analysis_bindings"
  ADD COLUMN "task_id" TEXT;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "analysis_bindings" LIMIT 1) THEN
    RAISE EXCEPTION 'analysis_bindings must be empty before AWOP-08-04-R15 task binding migration';
  END IF;
END $$;

ALTER TABLE "analysis_bindings"
  ALTER COLUMN "task_id" SET NOT NULL,
  ADD CONSTRAINT "analysis_bindings_project_id_task_id_fkey"
    FOREIGN KEY ("project_id", "task_id")
    REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "analysis_bindings_task_id_nonempty"
    CHECK (length(btrim("task_id")) > 0);

CREATE INDEX "analysis_bindings_project_id_task_id_status_idx"
    ON "analysis_bindings"("project_id", "task_id", "status");

-- AWOP-06-04-R1: make the explicit child Task assignee durable.
-- Existing Group-level assignments must be migrated deliberately by their
-- owner; this forward migration never discards a non-empty table silently.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "task_group_assignments" LIMIT 1) THEN
    RAISE EXCEPTION 'task_group_assignments must be empty before AWOP-06-04-R1 migration';
  END IF;
END $$;

DROP TABLE "task_group_assignments";

ALTER TABLE "tasks"
  ADD COLUMN "assignee_user_id" TEXT;

ALTER TABLE "tasks"
  ADD CONSTRAINT "tasks_assignee_user_id_fkey"
  FOREIGN KEY ("assignee_user_id") REFERENCES "users"("user_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tasks"
  ADD CONSTRAINT "tasks_project_id_assignee_user_id_fkey"
  FOREIGN KEY ("project_id", "assignee_user_id") REFERENCES "memberships"("project_id", "user_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

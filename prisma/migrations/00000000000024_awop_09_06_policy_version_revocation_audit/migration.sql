-- AWOP-09-06-C1: fix the token-free provider permission policy used by an
-- Execution. Provider credentials and raw execution context are deliberately
-- absent from this table.
CREATE TABLE "execution_policy_snapshots" (
    "execution_policy_snapshot_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "runner_owner_user_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "adapter_id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "project_provider_permission_id" TEXT NOT NULL,
    "runner_provider_account_permission_id" TEXT NOT NULL,
    "policy_version" TEXT NOT NULL,
    "project_permission_version" INTEGER NOT NULL,
    "runner_owner_permission_version" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execution_policy_snapshots_pkey"
      PRIMARY KEY ("execution_policy_snapshot_id")
);

CREATE UNIQUE INDEX "execution_policy_snapshots_project_id_execution_id_key"
  ON "execution_policy_snapshots"("project_id", "execution_id");

CREATE INDEX "execution_policy_snapshots_project_id_policy_version_idx"
  ON "execution_policy_snapshots"("project_id", "policy_version");

ALTER TABLE "execution_policy_snapshots"
  ADD CONSTRAINT "execution_policy_snapshots_project_id_fkey"
  FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_execution_fkey"
  FOREIGN KEY ("project_id", "execution_id")
  REFERENCES "executions"("project_id", "execution_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_owner_fkey"
  FOREIGN KEY ("runner_owner_user_id") REFERENCES "users"("user_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_project_permission_fkey"
  FOREIGN KEY ("project_provider_permission_id")
  REFERENCES "project_provider_permissions"("project_provider_permission_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_owner_permission_fkey"
  FOREIGN KEY ("runner_provider_account_permission_id")
  REFERENCES "runner_provider_account_permissions"("runner_provider_account_permission_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_project_version_check"
  CHECK ("project_permission_version" >= 0),
  ADD CONSTRAINT "execution_policy_snapshots_owner_version_check"
  CHECK ("runner_owner_permission_version" >= 0);

-- AWOP-09-06-R2: make Runner Owner Provider Account consent project-scoped.
-- Existing global rows cannot be assigned to a Project safely. The migration
-- therefore fails closed instead of guessing an owner/project relationship.
ALTER TABLE "runner_provider_account_permissions"
  ADD COLUMN "project_id" TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "runner_provider_account_permissions"
    WHERE "project_id" IS NULL
  ) THEN
    RAISE EXCEPTION
      'Existing Runner Owner permission rows require an explicit Project mapping';
  END IF;
END
$$;

ALTER TABLE "runner_provider_account_permissions"
  ALTER COLUMN "project_id" SET NOT NULL;

DROP INDEX "runner_provider_account_permissions_owner_user_id_provider__key";
DROP INDEX "runner_provider_account_permissions_owner_user_id_status_idx";

CREATE UNIQUE INDEX "runner_provider_account_permissions_project_id_owner_user_i_key"
  ON "runner_provider_account_permissions"(
    "project_id",
    "owner_user_id",
    "provider_id",
    "account_id"
  );

CREATE INDEX "runner_provider_account_permissions_project_id_owner_user_i_idx"
  ON "runner_provider_account_permissions"(
    "project_id",
    "owner_user_id",
    "status"
  );

ALTER TABLE "runner_provider_account_permissions"
  ADD CONSTRAINT "runner_provider_account_permissions_project_id_fkey"
  FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Compound targets let the database enforce that a snapshot's permission IDs
-- belong to the same Project as the snapshot itself.
CREATE UNIQUE INDEX "project_provider_permissions_project_id_project_provider_pe_key"
  ON "project_provider_permissions"(
    "project_id",
    "project_provider_permission_id"
  );

CREATE UNIQUE INDEX "runner_provider_account_permissions_project_id_runner_provi_key"
  ON "runner_provider_account_permissions"(
    "project_id",
    "runner_provider_account_permission_id"
  );

ALTER TABLE "execution_policy_snapshots"
  DROP CONSTRAINT "execution_policy_snapshots_project_permission_fkey",
  DROP CONSTRAINT "execution_policy_snapshots_owner_permission_fkey";

ALTER TABLE "execution_policy_snapshots"
  ADD CONSTRAINT "execution_policy_snapshots_project_permission_scope_fkey"
  FOREIGN KEY ("project_id", "project_provider_permission_id")
  REFERENCES "project_provider_permissions"(
    "project_id",
    "project_provider_permission_id"
  )
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "execution_policy_snapshots_owner_permission_scope_fkey"
  FOREIGN KEY ("project_id", "runner_provider_account_permission_id")
  REFERENCES "runner_provider_account_permissions"(
    "project_id",
    "runner_provider_account_permission_id"
  )
  ON DELETE RESTRICT ON UPDATE CASCADE;

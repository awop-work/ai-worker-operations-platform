-- AWOP-09-06-C0: persist the two independent permissions required before an
-- AI provider adapter may be used.  No provider credential or token is part
-- of either record.
CREATE TABLE "project_provider_permissions" (
    "project_provider_permission_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "adapter_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "authorized_by_user_id" TEXT NOT NULL,
    "authorized_at" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_provider_permissions_pkey" PRIMARY KEY ("project_provider_permission_id")
);

CREATE TABLE "runner_provider_account_permissions" (
    "runner_provider_account_permission_id" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "authorized_at" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "runner_provider_account_permissions_pkey" PRIMARY KEY ("runner_provider_account_permission_id")
);

CREATE INDEX "project_provider_permissions_project_id_status_idx"
  ON "project_provider_permissions"("project_id", "status");

CREATE UNIQUE INDEX "project_provider_permissions_project_id_provider_id_adapter_key"
  ON "project_provider_permissions"("project_id", "provider_id", "adapter_id");

CREATE INDEX "runner_provider_account_permissions_owner_user_id_status_idx"
  ON "runner_provider_account_permissions"("owner_user_id", "status");

CREATE UNIQUE INDEX "runner_provider_account_permissions_owner_user_id_provider__key"
  ON "runner_provider_account_permissions"("owner_user_id", "provider_id", "account_id");

ALTER TABLE "project_provider_permissions"
  ADD CONSTRAINT "project_provider_permissions_project_id_fkey"
  FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_provider_permissions"
  ADD CONSTRAINT "project_provider_permissions_authorized_by_user_id_fkey"
  FOREIGN KEY ("authorized_by_user_id") REFERENCES "users"("user_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "runner_provider_account_permissions"
  ADD CONSTRAINT "runner_provider_account_permissions_owner_user_id_fkey"
  FOREIGN KEY ("owner_user_id") REFERENCES "users"("user_id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_provider_permissions"
  ADD CONSTRAINT "project_provider_permissions_status_check"
  CHECK ("status" IN ('ALLOWED', 'REVOKED')),
  ADD CONSTRAINT "project_provider_permissions_version_check"
  CHECK ("version" >= 0);

ALTER TABLE "runner_provider_account_permissions"
  ADD CONSTRAINT "runner_provider_account_permissions_status_check"
  CHECK ("status" IN ('ALLOWED', 'REVOKED')),
  ADD CONSTRAINT "runner_provider_account_permissions_version_check"
  CHECK ("version" >= 0);

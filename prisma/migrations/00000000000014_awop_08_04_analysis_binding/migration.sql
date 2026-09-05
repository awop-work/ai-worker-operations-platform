-- AWOP-08-04-R9: server-owned initial-analysis binding and Draft reference.
CREATE TABLE "analysis_bindings" (
    "analysis_binding_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "analyst_user_id" TEXT NOT NULL,
    "analysis_mode" TEXT NOT NULL,
    "capabilities" JSONB NOT NULL,
    "base_commit_sha" TEXT NOT NULL,
    "base_map_version_id" TEXT,
    "base_map_root_version" INTEGER NOT NULL,
    "base_source_digest" TEXT,
    "status" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "claimed_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "analysis_bindings_pkey" PRIMARY KEY ("analysis_binding_id")
);

CREATE UNIQUE INDEX "analysis_bindings_project_id_analysis_binding_id_key"
    ON "analysis_bindings"("project_id", "analysis_binding_id");
CREATE INDEX "analysis_bindings_project_id_status_expires_at_idx"
    ON "analysis_bindings"("project_id", "status", "expires_at");
CREATE INDEX "analysis_bindings_project_id_repository_id_status_idx"
    ON "analysis_bindings"("project_id", "repository_id", "status");
CREATE INDEX "analysis_bindings_analyst_user_id_status_idx"
    ON "analysis_bindings"("analyst_user_id", "status");

ALTER TABLE "analysis_bindings"
  ADD CONSTRAINT "analysis_bindings_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "analysis_bindings_project_id_repository_id_fkey"
    FOREIGN KEY ("project_id", "repository_id")
    REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "analysis_bindings_runner_id_fkey"
    FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "analysis_bindings_analyst_user_id_fkey"
    FOREIGN KEY ("analyst_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "analysis_bindings_project_id_base_map_version_id_fkey"
    FOREIGN KEY ("project_id", "base_map_version_id")
    REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "analysis_bindings"
  ADD CONSTRAINT "analysis_bindings_id_nonempty"
    CHECK (length(btrim("analysis_binding_id")) > 0),
  ADD CONSTRAINT "analysis_bindings_repository_id_nonempty"
    CHECK (length(btrim("repository_id")) > 0),
  ADD CONSTRAINT "analysis_bindings_runner_id_nonempty"
    CHECK (length(btrim("runner_id")) > 0),
  ADD CONSTRAINT "analysis_bindings_analyst_user_id_nonempty"
    CHECK (length(btrim("analyst_user_id")) > 0),
  ADD CONSTRAINT "analysis_bindings_mode_check"
    CHECK ("analysis_mode" = 'INITIAL'),
  ADD CONSTRAINT "analysis_bindings_capabilities_check"
    CHECK ("capabilities" = '["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"]'::jsonb),
  ADD CONSTRAINT "analysis_bindings_base_commit_sha_nonempty"
    CHECK (length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "analysis_bindings_base_map_root_version_nonnegative"
    CHECK ("base_map_root_version" >= 0),
  ADD CONSTRAINT "analysis_bindings_base_snapshot_check"
    CHECK (("base_map_version_id" IS NULL AND "base_source_digest" IS NULL AND "base_map_root_version" = 0)
        OR ("base_map_version_id" IS NOT NULL AND "base_source_digest" IS NOT NULL
            AND length(btrim("base_map_version_id")) > 0
            AND length(btrim("base_source_digest")) > 0)),
  ADD CONSTRAINT "analysis_bindings_status_check"
    CHECK ("status" IN ('ACTIVE', 'CLAIMED', 'EXPIRED', 'REVOKED')),
  ADD CONSTRAINT "analysis_bindings_expiry_check"
    CHECK ("expires_at" > "issued_at"),
  ADD CONSTRAINT "analysis_bindings_claimed_at_check"
    CHECK (("status" = 'ACTIVE' AND "claimed_at" IS NULL)
        OR ("status" = 'CLAIMED' AND "claimed_at" IS NOT NULL)
        OR "status" IN ('EXPIRED', 'REVOKED')),
  ADD CONSTRAINT "analysis_bindings_version_nonnegative"
    CHECK ("version" >= 0);

ALTER TABLE "baseline_drafts"
  ADD COLUMN "analysis_binding_id" TEXT;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "baseline_drafts" LIMIT 1) THEN
    RAISE EXCEPTION 'baseline_drafts must be empty before AWOP-08-04-R9 binding migration';
  END IF;
END $$;

ALTER TABLE "baseline_drafts"
  ALTER COLUMN "analysis_binding_id" SET NOT NULL,
  ADD CONSTRAINT "baseline_drafts_project_id_analysis_binding_id_fkey"
    FOREIGN KEY ("project_id", "analysis_binding_id")
    REFERENCES "analysis_bindings"("project_id", "analysis_binding_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "baseline_drafts_analysis_binding_id_nonempty"
    CHECK (length(btrim("analysis_binding_id")) > 0);

CREATE INDEX "baseline_drafts_project_id_analysis_binding_id_idx"
    ON "baseline_drafts"("project_id", "analysis_binding_id");

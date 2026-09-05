-- AWOP-08-04-R4: server-owned Baseline Draft bindings and mutable MapRoot version.
ALTER TABLE "baseline_drafts"
  ADD COLUMN "repository_id" TEXT NOT NULL;

ALTER TABLE "baseline_drafts"
  ADD COLUMN "base_commit_sha" TEXT NOT NULL;

ALTER TABLE "baseline_drafts"
  ADD COLUMN "base_map_version_id" TEXT;

ALTER TABLE "baseline_drafts"
  ADD COLUMN "base_map_root_version" INTEGER NOT NULL;

ALTER TABLE "baseline_drafts"
  ADD COLUMN "base_source_digest" TEXT;

ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_project_id_repository_id_fkey"
    FOREIGN KEY ("project_id", "repository_id")
    REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "baseline_drafts_project_id_base_map_version_id_fkey"
    FOREIGN KEY ("project_id", "base_map_version_id")
    REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_repository_id_nonempty"
    CHECK (length(btrim("repository_id")) > 0),
  ADD CONSTRAINT "baseline_drafts_base_commit_sha_nonempty"
    CHECK (length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "baseline_drafts_base_map_root_version_nonnegative"
    CHECK ("base_map_root_version" >= 0),
  ADD CONSTRAINT "baseline_drafts_base_source_digest_consistent"
    CHECK (("base_map_version_id" IS NULL AND "base_source_digest" IS NULL)
        OR ("base_map_version_id" IS NOT NULL AND "base_source_digest" IS NOT NULL
            AND length(btrim("base_source_digest")) > 0));

ALTER TABLE "map_roots"
  DROP CONSTRAINT "map_roots_version_zero";

ALTER TABLE "map_roots"
  ADD CONSTRAINT "map_roots_version_nonnegative"
    CHECK ("version_number" >= 0);

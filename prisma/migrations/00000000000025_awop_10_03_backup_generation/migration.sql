-- AWOP-10-03-C0: keep the DB snapshot, Artifact manifest, deletion records,
-- checksums, and approved destination metadata at one backup consistency point.
CREATE TABLE "backup_generations" (
    "backup_generation_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "consistency_point" TEXT NOT NULL,
    "target_version" TEXT NOT NULL,
    "captured_at" TIMESTAMPTZ(3) NOT NULL,
    "db_snapshot_present" BOOLEAN NOT NULL,
    "db_snapshot_id" TEXT,
    "db_snapshot_checksum" TEXT,
    "db_snapshot_version" TEXT,
    "db_snapshot_consistency_point" TEXT,
    "db_snapshot_complete" BOOLEAN,
    "artifact_manifest_present" BOOLEAN NOT NULL,
    "artifact_manifest_checksum" TEXT,
    "artifact_manifest_version" TEXT,
    "artifact_manifest" JSONB NOT NULL,
    "deletion_records" JSONB NOT NULL,
    "backup_checksum" TEXT NOT NULL,
    "verification_result" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "destination_provider" TEXT NOT NULL,
    "destination_region" TEXT NOT NULL,
    "destination_storage_class" TEXT NOT NULL,
    "destination_public" BOOLEAN NOT NULL,
    "destination_metadata" JSONB NOT NULL,
    "backup_encryption_algorithm" TEXT NOT NULL,
    "backup_encryption_required" BOOLEAN NOT NULL,
    "external_write_status" TEXT NOT NULL DEFAULT 'NOT_APPROVED',
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "backup_generations_pkey" PRIMARY KEY ("backup_generation_id")
);

ALTER TABLE "backup_generations"
  ADD CONSTRAINT "backup_generations_id_nonempty"
    CHECK (length(btrim("backup_generation_id")) > 0),
  ADD CONSTRAINT "backup_generations_project_id_nonempty"
    CHECK (length(btrim("project_id")) > 0),
  ADD CONSTRAINT "backup_generations_consistency_point_nonempty"
    CHECK (length(btrim("consistency_point")) > 0),
  ADD CONSTRAINT "backup_generations_target_version_nonempty"
    CHECK (length(btrim("target_version")) > 0),
  ADD CONSTRAINT "backup_generations_restore_generation_nonnegative"
    CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "backup_generations_version_nonnegative"
    CHECK ("version" >= 0),
  ADD CONSTRAINT "backup_generations_db_snapshot_checksum_format"
    CHECK ("db_snapshot_checksum" IS NULL OR "db_snapshot_checksum" ~ '^sha256:[0-9a-f]{64}$'),
  ADD CONSTRAINT "backup_generations_artifact_manifest_checksum_format"
    CHECK ("artifact_manifest_checksum" IS NULL OR "artifact_manifest_checksum" ~ '^sha256:[0-9a-f]{64}$'),
  ADD CONSTRAINT "backup_generations_backup_checksum_format"
    CHECK ("backup_checksum" ~ '^sha256:[0-9a-f]{64}$'),
  ADD CONSTRAINT "backup_generations_db_snapshot_fields_check"
    CHECK (
      (NOT "db_snapshot_present"
        AND "db_snapshot_id" IS NULL
        AND "db_snapshot_checksum" IS NULL
        AND "db_snapshot_version" IS NULL
        AND "db_snapshot_consistency_point" IS NULL
        AND "db_snapshot_complete" IS NULL)
      OR
      ("db_snapshot_present"
        AND "db_snapshot_id" IS NOT NULL
        AND length(btrim("db_snapshot_id")) > 0
        AND "db_snapshot_checksum" IS NOT NULL
        AND "db_snapshot_version" IS NOT NULL
        AND length(btrim("db_snapshot_version")) > 0
        AND "db_snapshot_complete" IS NOT NULL
        AND ("db_snapshot_consistency_point" IS NULL
          OR length(btrim("db_snapshot_consistency_point")) > 0))
    ),
  ADD CONSTRAINT "backup_generations_artifact_manifest_fields_check"
    CHECK (
      (NOT "artifact_manifest_present"
        AND "artifact_manifest_checksum" IS NULL
        AND "artifact_manifest_version" IS NULL)
      OR
      ("artifact_manifest_present"
        AND "artifact_manifest_checksum" IS NOT NULL
        AND "artifact_manifest_version" IS NOT NULL
        AND length(btrim("artifact_manifest_version")) > 0)
    ),
  ADD CONSTRAINT "backup_generations_json_shape_check"
    CHECK (
      jsonb_typeof("artifact_manifest") = 'array'
      AND jsonb_typeof("deletion_records") = 'array'
      AND jsonb_typeof("destination_metadata") = 'object'
    ),
  ADD CONSTRAINT "backup_generations_status_check"
    CHECK ("status" IN ('INCOMPLETE', 'FAILED', 'SUCCEEDED')),
  ADD CONSTRAINT "backup_generations_verification_result_check"
    CHECK ("verification_result" IN ('FAILED', 'PASSED')),
  ADD CONSTRAINT "backup_generations_status_verification_check"
    CHECK (("status" = 'SUCCEEDED') = ("verification_result" = 'PASSED')),
  ADD CONSTRAINT "backup_generations_success_components_check"
    CHECK ("status" <> 'SUCCEEDED'
      OR ("db_snapshot_present" AND "artifact_manifest_present" AND "db_snapshot_complete" = true)),
  ADD CONSTRAINT "backup_generations_destination_check"
    CHECK (
      "destination_provider" = 'AMAZON_S3'
      AND "destination_region" = 'ap-northeast-1'
      AND "destination_storage_class" = 'STANDARD'
      AND "destination_public" = false
    ),
  ADD CONSTRAINT "backup_generations_encryption_check"
    CHECK (
      "backup_encryption_algorithm" = 'AES-256-GCM'
      AND "backup_encryption_required" = true
    ),
  ADD CONSTRAINT "backup_generations_external_write_status_check"
    CHECK ("external_write_status" IN ('NOT_APPROVED', 'APPROVED'));

CREATE INDEX "backup_generations_project_id_status_captured_at_idx"
  ON "backup_generations"("project_id", "status", "captured_at");

CREATE INDEX "backup_generations_project_id_consistency_point_idx"
  ON "backup_generations"("project_id", "consistency_point");

CREATE INDEX "backup_generations_restore_generation_status_idx"
  ON "backup_generations"("restore_generation", "status");

CREATE UNIQUE INDEX "backup_generations_project_id_backup_generation_id_key"
  ON "backup_generations"("project_id", "backup_generation_id");

ALTER TABLE "backup_generations"
  ADD CONSTRAINT "backup_generations_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "backup_generations_restore_generation_fkey"
    FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

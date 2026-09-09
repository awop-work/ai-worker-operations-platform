-- AWOP-10-03-R1: persist the bytes captured for a backup generation.  The
-- database snapshot uses bytea; Artifact bodies are kept in a JSON array so a
-- generation remains one checksum-bound, project-scoped durable record.
ALTER TABLE "backup_generations"
  ADD COLUMN "db_snapshot_payload" BYTEA,
  ADD COLUMN "artifact_payloads" JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Rows written by the metadata-only C0 implementation cannot remain
-- successful after this forward migration.  They are retained as failed
-- history rather than being exposed as restore candidates.
UPDATE "backup_generations"
SET "status" = 'FAILED',
    "verification_result" = 'FAILED'
WHERE "status" = 'SUCCEEDED'
  AND (
    "db_snapshot_payload" IS NULL
    OR jsonb_array_length("artifact_payloads") <> jsonb_array_length("artifact_manifest")
  );

ALTER TABLE "backup_generations"
  ADD CONSTRAINT "backup_generations_payload_shape_check"
    CHECK (jsonb_typeof("artifact_payloads") = 'array'),
  ADD CONSTRAINT "backup_generations_payload_checksum_binding_check"
    CHECK (
      "status" <> 'SUCCEEDED'
      OR (
        "db_snapshot_payload" IS NOT NULL
        AND jsonb_array_length("artifact_payloads") = jsonb_array_length("artifact_manifest")
      )
    );

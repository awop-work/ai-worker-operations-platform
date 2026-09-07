-- AWOP-09-08-R2: persist the Artifact body lifecycle independently from the
-- external Artifact Volume.  Existing rows are preserved; legacy DELETED
-- rows receive a safe, explicit migration marker because their historical
-- deletion timestamp/reason was not stored by the previous schema.
ALTER TABLE "artifact_metadata"
  ADD COLUMN "reference_released_at" TIMESTAMPTZ(3);

ALTER TABLE "artifact_metadata"
  ADD COLUMN "deletion_planned_at" TIMESTAMPTZ(3);

ALTER TABLE "artifact_metadata"
  ADD COLUMN "last_attempt_at" TIMESTAMPTZ(3);

ALTER TABLE "artifact_metadata"
  ADD COLUMN "retry_at" TIMESTAMPTZ(3);

ALTER TABLE "artifact_metadata"
  ADD COLUMN "deleted_at" TIMESTAMPTZ(3);

ALTER TABLE "artifact_metadata"
  ADD COLUMN "deletion_reason" TEXT;

UPDATE "artifact_metadata"
SET
  "deleted_at" = COALESCE("deleted_at", "updated_at"),
  "deletion_reason" = COALESCE("deletion_reason", 'LEGACY_DELETED_STATE')
WHERE "body_state" = 'DELETED';

ALTER TABLE "artifact_metadata"
  DROP CONSTRAINT "artifact_metadata_body_state_check",
  ADD CONSTRAINT "artifact_metadata_body_state_check"
    CHECK ("body_state" IN (
      'NOT_STORED',
      'ATTACHED',
      'PENDING_DELETION',
      'DELETE_FAILED',
      'DELETED'
    )),
  ADD CONSTRAINT "artifact_metadata_deletion_reason_nonempty"
    CHECK ("deletion_reason" IS NULL OR length(btrim("deletion_reason")) > 0),
  ADD CONSTRAINT "artifact_metadata_lifecycle_fields_check"
    CHECK (
      (
        "body_state" = 'NOT_STORED'
        AND "reference_released_at" IS NULL
        AND "deletion_planned_at" IS NULL
        AND "last_attempt_at" IS NULL
        AND "retry_at" IS NULL
        AND "deleted_at" IS NULL
        AND "deletion_reason" IS NULL
      )
      OR (
        "body_state" = 'ATTACHED'
        AND "deletion_planned_at" IS NULL
        AND "last_attempt_at" IS NULL
        AND "retry_at" IS NULL
        AND "deleted_at" IS NULL
        AND "deletion_reason" IS NULL
      )
      OR (
        "body_state" = 'PENDING_DELETION'
        AND "reference_released_at" IS NOT NULL
        AND "deletion_planned_at" IS NOT NULL
        AND "retry_at" IS NULL
        AND "deletion_reason" IS NOT NULL
        AND "deleted_at" IS NULL
      )
      OR (
        "body_state" = 'DELETE_FAILED'
        AND "reference_released_at" IS NOT NULL
        AND "deletion_planned_at" IS NOT NULL
        AND "last_attempt_at" IS NOT NULL
        AND "retry_at" IS NOT NULL
        AND "deletion_reason" IS NOT NULL
        AND "deleted_at" IS NULL
      )
      OR (
        "body_state" = 'DELETED'
        AND "deleted_at" IS NOT NULL
        AND "retry_at" IS NULL
        AND "deletion_reason" IS NOT NULL
      )
    );

CREATE INDEX "artifact_metadata_project_id_body_state_retry_at_idx"
  ON "artifact_metadata"("project_id", "body_state", "retry_at");

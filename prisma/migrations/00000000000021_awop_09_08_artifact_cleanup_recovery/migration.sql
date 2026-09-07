-- AWOP-09-08-R6: keep ownership of an external Artifact body when the
-- transaction that created its Metadata has rolled back.  This table is
-- deliberately separate from artifact_metadata so recovery rows are never
-- shown or counted as committed Artifacts.
CREATE TABLE "artifact_cleanup_recovery" (
    "artifact_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "artifact_kind" TEXT NOT NULL,
    "content_digest" TEXT NOT NULL,
    "byte_size" BIGINT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "artifact_created_at" TIMESTAMPTZ(3) NOT NULL,
    "cleanup_state" TEXT NOT NULL,
    "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
    "last_attempt_at" TIMESTAMPTZ(3),
    "retry_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "failure_reason" TEXT,
    "audit_recorded" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "artifact_cleanup_recovery_pkey" PRIMARY KEY ("artifact_id")
);

ALTER TABLE "artifact_cleanup_recovery"
  ADD CONSTRAINT "artifact_cleanup_recovery_state_check"
    CHECK (
      (
        "cleanup_state" IN ('DELETE_FAILED', 'PENDING')
        AND "retry_at" IS NOT NULL
        AND "completed_at" IS NULL
      )
      OR (
        "cleanup_state" = 'COMPLETED'
        AND "retry_at" IS NULL
        AND "completed_at" IS NOT NULL
      )
    ),
  ADD CONSTRAINT "artifact_cleanup_recovery_byte_size_check"
    CHECK ("byte_size" >= 0),
  ADD CONSTRAINT "artifact_cleanup_recovery_version_check"
    CHECK ("version" >= 0),
  ADD CONSTRAINT "artifact_cleanup_recovery_failure_reason_check"
    CHECK (
      "failure_reason" IS NULL OR length(btrim("failure_reason")) > 0
    );

ALTER TABLE "artifact_cleanup_recovery"
  ADD CONSTRAINT "artifact_cleanup_recovery_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "artifact_cleanup_recovery_restore_generation_fkey"
    FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "artifact_cleanup_recovery_project_id_artifact_id_key"
  ON "artifact_cleanup_recovery"("project_id", "artifact_id");

CREATE INDEX "artifact_cleanup_recovery_project_id_cleanup_state_retry_at_idx"
  ON "artifact_cleanup_recovery"("project_id", "cleanup_state", "retry_at");

-- AWOP-09-08-R10: keep a durable owner for an external Artifact body before
-- writing it to the Volume.  STAGING is active until the Metadata transaction
-- commits or compensation/reconciliation completes.  COMMITTED is a
-- non-cleanup terminal marker for the successful Metadata handoff, including
-- recovery that observes committed Metadata before the owner can be retired.
ALTER TABLE "artifact_cleanup_recovery"
  DROP CONSTRAINT "artifact_cleanup_recovery_state_check",
  ADD CONSTRAINT "artifact_cleanup_recovery_state_check"
    CHECK (
      (
        "cleanup_state" = 'STAGING'
        AND "last_attempt_at" IS NULL
        AND "retry_at" IS NULL
        AND "completed_at" IS NULL
        AND "failure_reason" IS NULL
        AND "audit_recorded" = false
      )
      OR (
        "cleanup_state" = 'COMMITTED'
        AND "last_attempt_at" IS NULL
        AND "retry_at" IS NULL
        AND "completed_at" IS NOT NULL
        AND "failure_reason" IS NULL
        AND "audit_recorded" = false
      )
      OR (
        "cleanup_state" IN ('DELETE_FAILED', 'PENDING')
        AND "retry_at" IS NOT NULL
        AND "completed_at" IS NULL
      )
      OR (
        "cleanup_state" = 'COMPLETED'
        AND "retry_at" IS NULL
        AND "completed_at" IS NOT NULL
      )
    );

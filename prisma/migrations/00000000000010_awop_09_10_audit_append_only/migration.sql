-- AWOP-09-10-C0 extends the existing audit table with the approved Invite and
-- B-04 classifications and makes the table append-only at the database edge.

ALTER TABLE "audit_events"
  DROP CONSTRAINT "audit_events_subject_kind_check",
  DROP CONSTRAINT "audit_events_event_kind_check",
  DROP CONSTRAINT "audit_events_safe_metadata_json_check";

-- PostgreSQL CHECK expressions cannot safely express the complete sensitive
-- key policy inline. This immutable helper rejects reserved/raw keys and
-- nested values for direct SQL writes as a second line behind the TypeScript
-- contract boundary.
CREATE OR REPLACE FUNCTION "awop_audit_safe_metadata_is_safe"(value JSONB)
RETURNS BOOLEAN
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT value IS NULL OR (
    jsonb_typeof(value) = 'object'
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_each(value) AS metadata(metadata_name, metadata_value)
      WHERE jsonb_typeof(metadata.metadata_value) NOT IN ('string', 'number', 'boolean')
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) IN (
          'artifact',
          'body',
          'content',
          'diff',
          'payload',
          'patch',
          'raw',
          'sessionoutput',
          'stack',
          'stderr',
          'stdout'
        )
        OR (
          lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'body%'
          AND NOT (
            metadata.metadata_name = 'bodyState'
            AND metadata.metadata_value IN (
              '"NOT_STORED"'::jsonb,
              '"ATTACHED"'::jsonb,
              '"PENDING_DELETION"'::jsonb,
              '"DELETE_FAILED"'::jsonb,
              '"DELETED"'::jsonb
            )
          )
        )
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'artifactbody%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'raw%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE '%payload%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'diff%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'patch%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'sessionoutput%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'stack%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'stdout%'
        OR lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) LIKE 'stderr%'
        OR (
          lower(regexp_replace(metadata.metadata_name, '[^a-zA-Z0-9]', '', 'g')) ~
            '(apikey|authorization|credential|cookie|password|privatekey|secret|token)'
          AND metadata.metadata_value <> '"[REDACTED]"'::jsonb
        )
    )
  )
$$;

ALTER TABLE "audit_events"
  ADD CONSTRAINT "audit_events_subject_kind_check"
    CHECK ("subject_kind" IN (
      'PROJECT',
      'REQUEST',
      'CONTRACT',
      'TASK',
      'EXECUTION',
      'COMMAND',
      'ARTIFACT',
      'MAP',
      'RUNNER',
      'MEMBERSHIP',
      'INVITE',
      'OTHER'
    )),
  ADD CONSTRAINT "audit_events_event_kind_check"
    CHECK ("event_kind" IN (
      'AUTHORIZATION_DENIED',
      'CREDENTIAL_REVOKED',
      'GIT_OPERATION',
      'ARTIFACT_SHARED',
      'CANCEL',
      'STATE_CHANGE',
      'RECONCILIATION',
      'OTHER',
      'INVITE_ISSUED',
      'INVITE_REISSUED',
      'INVITE_ACCEPTED',
      'INVITE_DECLINED',
      'INVITE_REVOKED',
      'INVITE_EXPIRED',
      'ARTIFACT_DELETION_PLANNED',
      'ARTIFACT_DELETION_CANCELED',
      'ARTIFACT_DELETION_SUCCEEDED',
      'ARTIFACT_DELETION_FAILED',
      'ARTIFACT_DELETION_RETRIED'
    )),
  ADD CONSTRAINT "audit_events_invite_subject_event_check"
    CHECK (
      "subject_kind" <> 'INVITE'
      OR "event_kind" IN (
        'INVITE_ISSUED',
        'INVITE_REISSUED',
        'INVITE_ACCEPTED',
        'INVITE_DECLINED',
        'INVITE_REVOKED',
        'INVITE_EXPIRED'
      )
    ),
  ADD CONSTRAINT "audit_events_invite_event_subject_check"
    CHECK (
      "event_kind" NOT IN (
        'INVITE_ISSUED',
        'INVITE_REISSUED',
        'INVITE_ACCEPTED',
        'INVITE_DECLINED',
        'INVITE_REVOKED',
        'INVITE_EXPIRED'
      )
      OR "subject_kind" = 'INVITE'
    ),
  ADD CONSTRAINT "audit_events_artifact_lifecycle_subject_check"
    CHECK (
      "event_kind" NOT IN (
        'ARTIFACT_DELETION_PLANNED',
        'ARTIFACT_DELETION_CANCELED',
        'ARTIFACT_DELETION_SUCCEEDED',
        'ARTIFACT_DELETION_FAILED',
        'ARTIFACT_DELETION_RETRIED'
      )
      OR "subject_kind" = 'ARTIFACT'
    );

ALTER TABLE "audit_events"
  ADD CONSTRAINT "audit_events_safe_metadata_json_check"
    CHECK ("awop_audit_safe_metadata_is_safe"("safe_metadata"));

CREATE OR REPLACE FUNCTION "awop_audit_events_append_only_guard"()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  RAISE EXCEPTION USING
    ERRCODE = '55000',
    MESSAGE = 'audit_events is append-only';
  RETURN NULL;
END;
$$;

CREATE TRIGGER "audit_events_append_only_row_guard"
  BEFORE UPDATE OR DELETE ON "audit_events"
  FOR EACH ROW
  EXECUTE FUNCTION "awop_audit_events_append_only_guard"();

CREATE TRIGGER "audit_events_append_only_truncate_guard"
  BEFORE TRUNCATE ON "audit_events"
  FOR EACH STATEMENT
  EXECUTE FUNCTION "awop_audit_events_append_only_guard"();

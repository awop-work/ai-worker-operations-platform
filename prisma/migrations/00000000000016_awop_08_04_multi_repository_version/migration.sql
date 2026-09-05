-- AWOP-08-04-R11: allow an unbaselined Repository to join a non-zero Project-global MapRoot.
ALTER TABLE "analysis_bindings"
  DROP CONSTRAINT "analysis_bindings_base_snapshot_check",
  ADD CONSTRAINT "analysis_bindings_base_snapshot_check"
    CHECK (("base_map_version_id" IS NULL AND "base_source_digest" IS NULL)
        OR ("base_map_version_id" IS NOT NULL AND "base_source_digest" IS NOT NULL
            AND length(btrim("base_map_version_id")) > 0
            AND length(btrim("base_source_digest")) > 0));

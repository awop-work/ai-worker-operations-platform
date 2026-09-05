-- AWOP-08-04-R24: enforce MapNode Repository/Impact identity boundaries.
--
-- Migration 18 left repository_id nullable so existing rows could be
-- inspected. Resolve only Code Graph rows whose MapVersion membership points
-- to exactly one Repository. All preflight checks run before the UPDATE so an
-- ambiguous or unreferenced legacy row cannot cause a partial backfill.
DO $$
DECLARE
  unreferenced_code_graph_count BIGINT;
  ambiguous_code_graph_count BIGINT;
  duplicate_identity_count BIGINT;
  duplicate_impact_identity_count BIGINT;
  invalid_impact_repository_count BIGINT;
  missing_repository_count BIGINT;
BEGIN
  WITH legacy_code_graph AS (
    SELECT
      map_node.project_id,
      map_node.map_node_id,
      COUNT(DISTINCT map_version.repository_id) AS repository_count
    FROM "map_nodes" AS map_node
    LEFT JOIN "map_version_nodes" AS map_version_node
      ON map_version_node.project_id = map_node.project_id
     AND map_version_node.map_node_id = map_node.map_node_id
    LEFT JOIN "map_versions" AS map_version
      ON map_version.project_id = map_version_node.project_id
     AND map_version.map_version_id = map_version_node.map_version_id
    WHERE map_node.map_kind = 'REPOSITORY_CODE_GRAPH'
      AND map_node.repository_id IS NULL
    GROUP BY map_node.project_id, map_node.map_node_id
  )
  SELECT
    COUNT(*) FILTER (WHERE repository_count = 0),
    COUNT(*) FILTER (WHERE repository_count > 1)
  INTO unreferenced_code_graph_count, ambiguous_code_graph_count
  FROM legacy_code_graph;

  WITH effective_code_graph AS (
    SELECT
      map_node.project_id,
      map_node.map_node_id,
      map_node.repository_id,
      map_node.map_kind,
      map_node.identity_key,
      COALESCE(map_node.repository_id, MIN(map_version.repository_id)) AS effective_repository_id
    FROM "map_nodes" AS map_node
    LEFT JOIN "map_version_nodes" AS map_version_node
      ON map_version_node.project_id = map_node.project_id
     AND map_version_node.map_node_id = map_node.map_node_id
    LEFT JOIN "map_versions" AS map_version
      ON map_version.project_id = map_version_node.project_id
     AND map_version.map_version_id = map_version_node.map_version_id
    WHERE map_node.repository_id IS NOT NULL
       OR map_node.map_kind = 'REPOSITORY_CODE_GRAPH'
    GROUP BY
      map_node.project_id,
      map_node.map_node_id,
      map_node.repository_id,
      map_node.map_kind,
      map_node.identity_key
  )
  SELECT COUNT(*)
  INTO duplicate_identity_count
  FROM (
    SELECT project_id, effective_repository_id, map_kind, identity_key
    FROM effective_code_graph
    WHERE effective_repository_id IS NOT NULL
    GROUP BY project_id, effective_repository_id, map_kind, identity_key
    HAVING COUNT(*) > 1
  ) AS duplicate_groups;

  SELECT COUNT(*)
  INTO duplicate_impact_identity_count
  FROM (
    SELECT project_id, map_kind, identity_key
    FROM "map_nodes"
    WHERE map_kind = 'IMPACT'
      AND repository_id IS NULL
    GROUP BY project_id, map_kind, identity_key
    HAVING COUNT(*) > 1
  ) AS duplicate_impact_groups;

  SELECT COUNT(*)
  INTO invalid_impact_repository_count
  FROM "map_nodes"
  WHERE map_kind = 'IMPACT'
    AND repository_id IS NOT NULL;

  SELECT COUNT(*)
  INTO missing_repository_count
  FROM "map_nodes" AS map_node
  LEFT JOIN "repositories" AS repository
    ON repository.project_id = map_node.project_id
   AND repository.repository_id = map_node.repository_id
  WHERE map_node.repository_id IS NOT NULL
    AND repository.repository_id IS NULL;

  IF unreferenced_code_graph_count > 0
     OR ambiguous_code_graph_count > 0
     OR duplicate_identity_count > 0
     OR duplicate_impact_identity_count > 0
     OR invalid_impact_repository_count > 0
     OR missing_repository_count > 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = 'check_violation',
      MESSAGE = 'AWOP-08-04-R24 MapNode identity migration stopped.',
      DETAIL = format(
        'unreferenced_code_graph=%s; ambiguous_code_graph=%s; duplicate_identity=%s; duplicate_impact_identity=%s; invalid_impact_repository=%s; missing_repository=%s',
        unreferenced_code_graph_count,
        ambiguous_code_graph_count,
        duplicate_identity_count,
        duplicate_impact_identity_count,
        invalid_impact_repository_count,
        missing_repository_count
      ),
      HINT = 'Repair or rebuild the affected MapNode/MapVersionNode data, mark this failed migration rolled back with Prisma migrate resolve --rolled-back, then rerun deploy. No legacy rows were backfilled.';
  END IF;

  WITH resolved_code_graph AS (
    SELECT
      map_node.project_id,
      map_node.map_node_id,
      MIN(map_version.repository_id) AS repository_id
    FROM "map_nodes" AS map_node
    JOIN "map_version_nodes" AS map_version_node
      ON map_version_node.project_id = map_node.project_id
     AND map_version_node.map_node_id = map_node.map_node_id
    JOIN "map_versions" AS map_version
      ON map_version.project_id = map_version_node.project_id
     AND map_version.map_version_id = map_version_node.map_version_id
    WHERE map_node.map_kind = 'REPOSITORY_CODE_GRAPH'
      AND map_node.repository_id IS NULL
    GROUP BY map_node.project_id, map_node.map_node_id
  )
  UPDATE "map_nodes" AS map_node
  SET repository_id = resolved_code_graph.repository_id,
      updated_at = CURRENT_TIMESTAMP
  FROM resolved_code_graph
  WHERE map_node.project_id = resolved_code_graph.project_id
    AND map_node.map_node_id = resolved_code_graph.map_node_id;
END $$;

DROP INDEX "map_nodes_project_id_repository_id_map_kind_identity_key_key";

CREATE UNIQUE INDEX "map_nodes_project_id_repository_id_map_kind_identity_key_key"
  ON "map_nodes"("project_id", "repository_id", "map_kind", "identity_key")
  WHERE "repository_id" IS NOT NULL;

CREATE UNIQUE INDEX "map_nodes_project_id_map_kind_identity_key_null_repository_key"
  ON "map_nodes"("project_id", "map_kind", "identity_key")
  WHERE "repository_id" IS NULL;

ALTER TABLE "map_nodes"
  ADD CONSTRAINT "map_nodes_project_id_repository_id_fkey"
  FOREIGN KEY ("project_id", "repository_id")
  REFERENCES "repositories"("project_id", "repository_id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "map_nodes_repository_scope_check"
  CHECK (
    ("map_kind" = 'REPOSITORY_CODE_GRAPH' AND "repository_id" IS NOT NULL)
    OR ("map_kind" = 'IMPACT' AND "repository_id" IS NULL)
  );

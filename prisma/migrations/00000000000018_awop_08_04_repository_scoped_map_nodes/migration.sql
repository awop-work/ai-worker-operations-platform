-- AWOP-08-04-R17: scope canonical MapNode identity to a Repository.
ALTER TABLE "map_nodes"
  ADD COLUMN "repository_id" TEXT;

DROP INDEX "map_nodes_project_id_map_kind_identity_key_key";

CREATE UNIQUE INDEX "map_nodes_project_id_repository_id_map_kind_identity_key_key"
  ON "map_nodes"("project_id", "repository_id", "map_kind", "identity_key");

ALTER TABLE "map_nodes"
  ADD CONSTRAINT "map_nodes_repository_id_nonempty"
  CHECK ("repository_id" IS NULL OR length(btrim("repository_id")) > 0);

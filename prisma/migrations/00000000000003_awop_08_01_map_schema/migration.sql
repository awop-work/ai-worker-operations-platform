-- CreateTable
CREATE TABLE "map_roots" (
    "map_root_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'CURRENT',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "map_roots_pkey" PRIMARY KEY ("map_root_id")
);

-- CreateTable
CREATE TABLE "map_nodes" (
    "map_node_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "map_kind" TEXT NOT NULL,
    "node_kind" TEXT NOT NULL,
    "identity_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "map_nodes_pkey" PRIMARY KEY ("map_node_id")
);

-- CreateTable
CREATE TABLE "map_version_nodes" (
    "map_version_node_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "map_version_id" TEXT NOT NULL,
    "map_node_id" TEXT NOT NULL,
    "display_name" TEXT,
    "responsibility" TEXT,
    "parent_node_id" TEXT,
    "status" TEXT NOT NULL,
    "merge_target_node_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "map_version_nodes_pkey" PRIMARY KEY ("map_version_node_id")
);

-- CreateTable
CREATE TABLE "map_edges" (
    "map_edge_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "map_version_id" TEXT NOT NULL,
    "source_node_id" TEXT NOT NULL,
    "target_node_id" TEXT NOT NULL,
    "relation_kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "evidence_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "map_edges_pkey" PRIMARY KEY ("map_edge_id")
);

-- CreateTable
CREATE TABLE "map_change_sets" (
    "map_change_set_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "base_map_version_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "proposal" JSONB NOT NULL,
    "apply_status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "map_change_sets_pkey" PRIMARY KEY ("map_change_set_id")
);

-- CreateTable
CREATE TABLE "task_impacts" (
    "task_impact_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "map_version_id" TEXT NOT NULL,
    "map_node_id" TEXT NOT NULL,
    "access_mode" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "before_state" JSONB NOT NULL,
    "after_state" JSONB NOT NULL,
    "phase" TEXT NOT NULL,
    "evidence_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_impacts_pkey" PRIMARY KEY ("task_impact_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "map_roots_project_id_key" ON "map_roots"("project_id");

CREATE UNIQUE INDEX "map_nodes_project_id_map_node_id_key" ON "map_nodes"("project_id", "map_node_id");
CREATE UNIQUE INDEX "map_nodes_project_id_map_kind_identity_key_key" ON "map_nodes"("project_id", "map_kind", "identity_key");
CREATE INDEX "map_nodes_project_id_map_kind_node_kind_idx" ON "map_nodes"("project_id", "map_kind", "node_kind");

CREATE UNIQUE INDEX "map_version_nodes_project_id_map_version_node_id_key" ON "map_version_nodes"("project_id", "map_version_node_id");
CREATE UNIQUE INDEX "map_version_nodes_project_id_map_version_id_map_node_id_key" ON "map_version_nodes"("project_id", "map_version_id", "map_node_id");
CREATE INDEX "map_version_nodes_project_id_map_version_id_status_idx" ON "map_version_nodes"("project_id", "map_version_id", "status");

CREATE UNIQUE INDEX "map_edges_project_id_map_edge_id_key" ON "map_edges"("project_id", "map_edge_id");
CREATE UNIQUE INDEX "map_edges_project_id_map_version_id_source_node_id_target_n_key" ON "map_edges"("project_id", "map_version_id", "source_node_id", "target_node_id", "relation_kind");
CREATE INDEX "map_edges_project_id_map_version_id_status_idx" ON "map_edges"("project_id", "map_version_id", "status");
CREATE INDEX "map_edges_project_id_source_node_id_idx" ON "map_edges"("project_id", "source_node_id");
CREATE INDEX "map_edges_project_id_target_node_id_idx" ON "map_edges"("project_id", "target_node_id");

CREATE UNIQUE INDEX "map_change_sets_project_id_map_change_set_id_key" ON "map_change_sets"("project_id", "map_change_set_id");
CREATE INDEX "map_change_sets_project_id_base_map_version_id_idx" ON "map_change_sets"("project_id", "base_map_version_id");
CREATE INDEX "map_change_sets_project_id_task_id_idx" ON "map_change_sets"("project_id", "task_id");

CREATE UNIQUE INDEX "task_impacts_project_id_task_impact_id_key" ON "task_impacts"("project_id", "task_impact_id");
CREATE INDEX "task_impacts_project_id_task_id_map_version_id_idx" ON "task_impacts"("project_id", "task_id", "map_version_id");
CREATE INDEX "task_impacts_project_id_map_node_id_phase_idx" ON "task_impacts"("project_id", "map_node_id", "phase");

-- AddForeignKey
ALTER TABLE "map_roots" ADD CONSTRAINT "map_roots_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "map_nodes" ADD CONSTRAINT "map_nodes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "map_version_nodes" ADD CONSTRAINT "map_version_nodes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_version_nodes" ADD CONSTRAINT "map_version_nodes_project_id_map_version_id_fkey" FOREIGN KEY ("project_id", "map_version_id") REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_version_nodes" ADD CONSTRAINT "map_version_nodes_project_id_map_node_id_fkey" FOREIGN KEY ("project_id", "map_node_id") REFERENCES "map_nodes"("project_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_version_nodes" ADD CONSTRAINT "map_version_nodes_project_id_map_version_id_parent_node_id_fkey" FOREIGN KEY ("project_id", "map_version_id", "parent_node_id") REFERENCES "map_version_nodes"("project_id", "map_version_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_version_nodes" ADD CONSTRAINT "map_version_nodes_project_id_map_version_id_merge_target_n_fkey" FOREIGN KEY ("project_id", "map_version_id", "merge_target_node_id") REFERENCES "map_version_nodes"("project_id", "map_version_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_map_version_id_fkey" FOREIGN KEY ("project_id", "map_version_id") REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_map_version_id_source_node_id_fkey" FOREIGN KEY ("project_id", "map_version_id", "source_node_id") REFERENCES "map_version_nodes"("project_id", "map_version_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_map_version_id_target_node_id_fkey" FOREIGN KEY ("project_id", "map_version_id", "target_node_id") REFERENCES "map_version_nodes"("project_id", "map_version_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_evidence_id_fkey" FOREIGN KEY ("project_id", "evidence_id") REFERENCES "evidence"("project_id", "evidence_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "map_change_sets" ADD CONSTRAINT "map_change_sets_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_change_sets" ADD CONSTRAINT "map_change_sets_project_id_base_map_version_id_fkey" FOREIGN KEY ("project_id", "base_map_version_id") REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "map_change_sets" ADD CONSTRAINT "map_change_sets_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_map_version_id_fkey" FOREIGN KEY ("project_id", "map_version_id") REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_map_node_id_fkey" FOREIGN KEY ("project_id", "map_node_id") REFERENCES "map_nodes"("project_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_map_version_id_map_node_id_fkey" FOREIGN KEY ("project_id", "map_version_id", "map_node_id") REFERENCES "map_version_nodes"("project_id", "map_version_id", "map_node_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_evidence_id_fkey" FOREIGN KEY ("project_id", "evidence_id") REFERENCES "evidence"("project_id", "evidence_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "map_roots"
  ADD CONSTRAINT "map_roots_id_nonempty" CHECK (length(btrim("map_root_id")) > 0),
  ADD CONSTRAINT "map_roots_version_zero" CHECK ("version_number" = 0),
  ADD CONSTRAINT "map_roots_status_check" CHECK ("status" = 'CURRENT');

ALTER TABLE "map_nodes"
  ADD CONSTRAINT "map_nodes_id_nonempty" CHECK (length(btrim("map_node_id")) > 0),
  ADD CONSTRAINT "map_nodes_kind_check" CHECK ("map_kind" IN ('REPOSITORY_CODE_GRAPH', 'IMPACT')),
  ADD CONSTRAINT "map_nodes_node_kind_nonempty" CHECK (length(btrim("node_kind")) > 0),
  ADD CONSTRAINT "map_nodes_identity_key_nonempty" CHECK (length(btrim("identity_key")) > 0);

ALTER TABLE "map_version_nodes"
  ADD CONSTRAINT "map_version_nodes_id_nonempty" CHECK (length(btrim("map_version_node_id")) > 0),
  ADD CONSTRAINT "map_version_nodes_status_check" CHECK ("status" IN ('PROPOSED', 'ACTIVE', 'RETIRED', 'MERGED')),
  ADD CONSTRAINT "map_version_nodes_display_name_nonempty" CHECK ("display_name" IS NULL OR length(btrim("display_name")) > 0),
  ADD CONSTRAINT "map_version_nodes_responsibility_nonempty" CHECK ("responsibility" IS NULL OR length(btrim("responsibility")) > 0),
  ADD CONSTRAINT "map_version_nodes_parent_not_self" CHECK ("parent_node_id" IS NULL OR "parent_node_id" <> "map_node_id"),
  ADD CONSTRAINT "map_version_nodes_merge_target_not_self" CHECK ("merge_target_node_id" IS NULL OR "merge_target_node_id" <> "map_node_id"),
  ADD CONSTRAINT "map_version_nodes_merged_target_required" CHECK ("status" <> 'MERGED' OR "merge_target_node_id" IS NOT NULL);

ALTER TABLE "map_edges"
  ADD CONSTRAINT "map_edges_id_nonempty" CHECK (length(btrim("map_edge_id")) > 0),
  ADD CONSTRAINT "map_edges_relation_kind_nonempty" CHECK (length(btrim("relation_kind")) > 0),
  ADD CONSTRAINT "map_edges_status_nonempty" CHECK (length(btrim("status")) > 0),
  ADD CONSTRAINT "map_edges_not_self" CHECK ("source_node_id" <> "target_node_id");

ALTER TABLE "map_change_sets"
  ADD CONSTRAINT "map_change_sets_id_nonempty" CHECK (length(btrim("map_change_set_id")) > 0),
  ADD CONSTRAINT "map_change_sets_proposal_json_check" CHECK (jsonb_typeof("proposal") IN ('object', 'array')),
  ADD CONSTRAINT "map_change_sets_apply_status_nonempty" CHECK (length(btrim("apply_status")) > 0);

ALTER TABLE "task_impacts"
  ADD CONSTRAINT "task_impacts_id_nonempty" CHECK (length(btrim("task_impact_id")) > 0),
  ADD CONSTRAINT "task_impacts_access_mode_check" CHECK ("access_mode" IN ('READ', 'WRITE')),
  ADD CONSTRAINT "task_impacts_operation_nonempty" CHECK (length(btrim("operation")) > 0),
  ADD CONSTRAINT "task_impacts_before_state_json_check" CHECK (jsonb_typeof("before_state") IN ('object', 'array')),
  ADD CONSTRAINT "task_impacts_after_state_json_check" CHECK (jsonb_typeof("after_state") IN ('object', 'array')),
  ADD CONSTRAINT "task_impacts_phase_check" CHECK ("phase" IN ('PLANNED', 'VERIFIED', 'BASELINE'));

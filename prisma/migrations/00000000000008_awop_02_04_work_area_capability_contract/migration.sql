-- Work Area names are Project data, not a fixed enum. Capability rows are
-- Project/User scoped and combined capabilities use a relational join.
CREATE TABLE "work_areas" (
    "work_area_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "work_areas_pkey" PRIMARY KEY ("work_area_id")
);

CREATE TABLE "user_capabilities" (
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "work_area_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_capabilities_pkey" PRIMARY KEY ("project_id","user_id","work_area_id")
);

CREATE TABLE "capability_sets" (
    "capability_set_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "capability_sets_pkey" PRIMARY KEY ("capability_set_id")
);

CREATE TABLE "capability_set_work_areas" (
    "project_id" TEXT NOT NULL,
    "capability_set_id" TEXT NOT NULL,
    "work_area_id" TEXT NOT NULL,

    CONSTRAINT "capability_set_work_areas_pkey" PRIMARY KEY ("project_id","capability_set_id","work_area_id")
);

-- Composite unique keys make Project part of every child reference. This is
-- what prevents a valid identifier from resolving to another Project's row.
CREATE UNIQUE INDEX "work_areas_project_id_work_area_id_key"
  ON "work_areas" ("project_id", "work_area_id");
CREATE UNIQUE INDEX "work_areas_project_id_name_key"
  ON "work_areas" ("project_id", "name");
CREATE INDEX "work_areas_project_id_status_idx"
  ON "work_areas" ("project_id", "status");
CREATE INDEX "user_capabilities_user_id_project_id_idx"
  ON "user_capabilities" ("user_id", "project_id");
CREATE UNIQUE INDEX "capability_sets_project_id_capability_set_id_key"
  ON "capability_sets" ("project_id", "capability_set_id");
CREATE INDEX "capability_sets_project_id_user_id_idx"
  ON "capability_sets" ("project_id", "user_id");
CREATE INDEX "capability_set_work_areas_project_id_work_area_id_idx"
  ON "capability_set_work_areas" ("project_id", "work_area_id");

ALTER TABLE "work_areas"
  ADD CONSTRAINT "work_areas_status_check"
    CHECK ("status" IN ('ACTIVE', 'DISABLED')),
  ADD CONSTRAINT "work_areas_name_check"
    CHECK (
      length("name") BETWEEN 1 AND 128
      AND "name" = btrim("name")
      AND "name" !~ '[[:cntrl:]]'
    ),
  ADD CONSTRAINT "work_areas_version_nonnegative"
    CHECK ("version" >= 0);

ALTER TABLE "user_capabilities"
  ADD CONSTRAINT "user_capabilities_version_nonnegative"
    CHECK ("version" >= 0);

ALTER TABLE "capability_sets"
  ADD CONSTRAINT "capability_sets_version_nonnegative"
    CHECK ("version" >= 0);

ALTER TABLE "work_areas"
  ADD CONSTRAINT "work_areas_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_capabilities"
  ADD CONSTRAINT "user_capabilities_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_capabilities"
  ADD CONSTRAINT "user_capabilities_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_capabilities"
  ADD CONSTRAINT "user_capabilities_project_id_user_id_fkey"
    FOREIGN KEY ("project_id", "user_id") REFERENCES "memberships"("project_id", "user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_capabilities"
  ADD CONSTRAINT "user_capabilities_project_id_work_area_id_fkey"
    FOREIGN KEY ("project_id", "work_area_id") REFERENCES "work_areas"("project_id", "work_area_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_sets"
  ADD CONSTRAINT "capability_sets_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_sets"
  ADD CONSTRAINT "capability_sets_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_sets"
  ADD CONSTRAINT "capability_sets_project_id_user_id_fkey"
    FOREIGN KEY ("project_id", "user_id") REFERENCES "memberships"("project_id", "user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_set_work_areas"
  ADD CONSTRAINT "capability_set_work_areas_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_set_work_areas"
  ADD CONSTRAINT "capability_set_work_areas_project_id_capability_set_id_fkey"
    FOREIGN KEY ("project_id", "capability_set_id") REFERENCES "capability_sets"("project_id", "capability_set_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "capability_set_work_areas"
  ADD CONSTRAINT "capability_set_work_areas_project_id_work_area_id_fkey"
    FOREIGN KEY ("project_id", "work_area_id") REFERENCES "work_areas"("project_id", "work_area_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

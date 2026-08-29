-- CreateTable
CREATE TABLE "project_roles" (
    "project_id" TEXT NOT NULL,
    "role_key" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_roles_pkey" PRIMARY KEY ("project_id","role_key")
);

-- CreateTable
CREATE TABLE "project_role_permissions" (
    "project_id" TEXT NOT NULL,
    "role_key" TEXT NOT NULL,
    "operation_key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_role_permissions_pkey" PRIMARY KEY ("project_id","role_key","operation_key")
);

-- CreateIndex
CREATE INDEX "project_roles_project_id_idx" ON "project_roles"("project_id");
CREATE INDEX "project_role_permissions_project_id_operation_key_enabled_idx" ON "project_role_permissions"("project_id", "operation_key", "enabled");

-- AddForeignKey
ALTER TABLE "project_roles" ADD CONSTRAINT "project_roles_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "project_role_permissions" ADD CONSTRAINT "project_role_permissions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill standard roles for every existing project.
INSERT INTO "project_roles" ("project_id", "role_key", "created_at", "updated_at")
SELECT project_row."project_id", role_row."role_key", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "projects" AS project_row
CROSS JOIN (
    VALUES
        ('PROJECT_ADMIN'),
        ('MEMBER'),
        ('VIEWER')
) AS role_row("role_key");

-- Backfill the complete finite operation matrix for every standard role.
INSERT INTO "project_role_permissions" (
    "project_id",
    "role_key",
    "operation_key",
    "enabled",
    "created_at",
    "updated_at"
)
SELECT
    project_role."project_id",
    project_role."role_key",
    operation_row."operation_key",
    CASE
        WHEN project_role."role_key" = 'PROJECT_ADMIN' THEN TRUE
        WHEN project_role."role_key" = 'MEMBER'
            AND operation_row."operation_key" IN ('PROJECT_VIEW', 'REQUEST_CREATE', 'TASK_VIEW', 'TASK_RECEIVE', 'TASK_EXECUTE')
            THEN TRUE
        WHEN project_role."role_key" = 'VIEWER'
            AND operation_row."operation_key" IN ('PROJECT_VIEW', 'TASK_VIEW')
            THEN TRUE
        ELSE FALSE
    END,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "project_roles" AS project_role
CROSS JOIN (
    VALUES
        ('PROJECT_VIEW'),
        ('PROJECT_SETTINGS_MANAGE'),
        ('MEMBERSHIP_MANAGE'),
        ('ROLE_PERMISSION_MANAGE'),
        ('REQUEST_CREATE'),
        ('TASK_VIEW'),
        ('TASK_RECEIVE'),
        ('TASK_EXECUTE')
) AS operation_row("operation_key");

-- Keep the catalog finite and every optimistic version non-negative.
ALTER TABLE "project_roles"
  ADD CONSTRAINT "project_roles_role_key_check" CHECK ("role_key" IN ('PROJECT_ADMIN', 'MEMBER', 'VIEWER')),
  ADD CONSTRAINT "project_roles_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "project_role_permissions"
  ADD CONSTRAINT "project_role_permissions_role_key_check" CHECK ("role_key" IN ('PROJECT_ADMIN', 'MEMBER', 'VIEWER')),
  ADD CONSTRAINT "project_role_permissions_operation_key_check" CHECK ("operation_key" IN ('PROJECT_VIEW', 'PROJECT_SETTINGS_MANAGE', 'MEMBERSHIP_MANAGE', 'ROLE_PERMISSION_MANAGE', 'REQUEST_CREATE', 'TASK_VIEW', 'TASK_RECEIVE', 'TASK_EXECUTE')),
  ADD CONSTRAINT "project_role_permissions_version_nonnegative" CHECK ("version" >= 0);

-- Every permission and membership row must resolve within the same project.
ALTER TABLE "project_role_permissions" ADD CONSTRAINT "project_role_permissions_project_id_role_key_fkey" FOREIGN KEY ("project_id", "role_key") REFERENCES "project_roles"("project_id", "role_key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_project_id_role_key_fkey" FOREIGN KEY ("project_id", "role_key") REFERENCES "project_roles"("project_id", "role_key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AWOP-08-04-C1: taskless initial-analysis Draft lifecycle and history.
CREATE TABLE "baseline_drafts" (
    "baseline_draft_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" TEXT NOT NULL,
    "updated_by_user_id" TEXT NOT NULL,
    "submitted_by_user_id" TEXT,
    "confirmed_by_user_id" TEXT,
    "submitted_at" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "baseline_drafts_pkey" PRIMARY KEY ("baseline_draft_id")
);

CREATE TABLE "baseline_draft_history" (
    "baseline_draft_history_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "baseline_draft_id" TEXT NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "before_status" TEXT,
    "after_status" TEXT NOT NULL,
    "before_content" JSONB,
    "after_content" JSONB NOT NULL,
    "reason" TEXT,
    "draft_version" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "baseline_draft_history_pkey" PRIMARY KEY ("baseline_draft_history_id")
);

CREATE UNIQUE INDEX "baseline_drafts_project_id_baseline_draft_id_key"
    ON "baseline_drafts"("project_id", "baseline_draft_id");
CREATE INDEX "baseline_drafts_project_id_status_updated_at_idx"
    ON "baseline_drafts"("project_id", "status", "updated_at");
CREATE UNIQUE INDEX "baseline_draft_history_project_id_baseline_draft_history_id_key"
    ON "baseline_draft_history"("project_id", "baseline_draft_history_id");
CREATE INDEX "baseline_draft_history_project_id_baseline_draft_id_draft_v_idx"
    ON "baseline_draft_history"("project_id", "baseline_draft_id", "draft_version");

ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_created_by_user_id_fkey"
    FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_updated_by_user_id_fkey"
    FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_submitted_by_user_id_fkey"
    FOREIGN KEY ("submitted_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_confirmed_by_user_id_fkey"
    FOREIGN KEY ("confirmed_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "baseline_draft_history"
  ADD CONSTRAINT "baseline_draft_history_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_draft_history"
  ADD CONSTRAINT "baseline_draft_history_project_id_baseline_draft_id_fkey"
    FOREIGN KEY ("project_id", "baseline_draft_id")
    REFERENCES "baseline_drafts"("project_id", "baseline_draft_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "baseline_draft_history"
  ADD CONSTRAINT "baseline_draft_history_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "baseline_drafts"
  ADD CONSTRAINT "baseline_drafts_id_nonempty" CHECK (length(btrim("baseline_draft_id")) > 0),
  ADD CONSTRAINT "baseline_drafts_content_json_check" CHECK (jsonb_typeof("content") IN ('object', 'array')),
  ADD CONSTRAINT "baseline_drafts_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'CONFIRMED')),
  ADD CONSTRAINT "baseline_drafts_version_nonnegative" CHECK ("version" >= 0),
  ADD CONSTRAINT "baseline_drafts_confirmation_fields_check"
    CHECK (("status" = 'DRAFT' AND "submitted_at" IS NULL AND "confirmed_at" IS NULL)
        OR ("status" = 'SUBMITTED' AND "submitted_at" IS NOT NULL AND "confirmed_at" IS NULL)
        OR ("status" = 'CONFIRMED' AND "submitted_at" IS NOT NULL AND "confirmed_at" IS NOT NULL));

ALTER TABLE "baseline_draft_history"
  ADD CONSTRAINT "baseline_draft_history_id_nonempty" CHECK (length(btrim("baseline_draft_history_id")) > 0),
  ADD CONSTRAINT "baseline_draft_history_action_check" CHECK ("action" IN ('CREATED', 'EDITED', 'SUBMITTED', 'CONFIRMED')),
  ADD CONSTRAINT "baseline_draft_history_after_status_check" CHECK ("after_status" IN ('DRAFT', 'SUBMITTED', 'CONFIRMED')),
  ADD CONSTRAINT "baseline_draft_history_version_nonnegative" CHECK ("draft_version" >= 0),
  ADD CONSTRAINT "baseline_draft_history_after_content_json_check" CHECK (jsonb_typeof("after_content") IN ('object', 'array')),
  ADD CONSTRAINT "baseline_draft_history_before_content_json_check" CHECK ("before_content" IS NULL OR jsonb_typeof("before_content") IN ('object', 'array'));

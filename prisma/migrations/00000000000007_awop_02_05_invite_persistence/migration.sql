-- Persist only the server-generated Invite token hash. The bearer token is
-- deliberately absent from this table.
CREATE TABLE "invites" (
    "invite_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "role_key" TEXT NOT NULL,
    "issued_by_user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "invites_pkey" PRIMARY KEY ("invite_id")
);

-- Keep the state machine, role catalog, email canonicalization, optimistic
-- version, and seven-day lifetime database-enforced. The hash representation
-- remains opaque until its algorithm, namespace, and version are decided.
ALTER TABLE "invites"
  ADD CONSTRAINT "invites_recipient_email_check"
    CHECK (
      length("recipient_email") BETWEEN 3 AND 320
      AND "recipient_email" = lower("recipient_email")
      AND "recipient_email" !~ '[[:space:]]'
      AND "recipient_email" !~ '[[:cntrl:]]'
      AND "recipient_email" ~ '^[^@[:space:]]+@[^@[:space:]]+$'
    ),
  ADD CONSTRAINT "invites_status_check"
    CHECK ("status" IN ('PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED', 'EXPIRED')),
  ADD CONSTRAINT "invites_role_key_check"
    CHECK ("role_key" IN ('PROJECT_ADMIN', 'MEMBER', 'VIEWER')),
  ADD CONSTRAINT "invites_version_nonnegative"
    CHECK ("version" >= 0),
  ADD CONSTRAINT "invites_expiry_exactly_seven_days"
    CHECK ("expires_at" = "issued_at" + INTERVAL '7 days');

-- An Invite token hash is a one-time lookup key. The composite Project key
-- remains available for every Project-scoped operation and generated Prisma
-- client query.
CREATE UNIQUE INDEX "invites_project_id_invite_id_key"
  ON "invites" ("project_id", "invite_id");
CREATE UNIQUE INDEX "invites_token_hash_key"
  ON "invites" ("token_hash");
CREATE INDEX "invites_project_id_status_expires_at_idx"
  ON "invites" ("project_id", "status", "expires_at");
CREATE INDEX "invites_project_id_recipient_email_status_idx"
  ON "invites" ("project_id", "recipient_email", "status");
CREATE INDEX "invites_issued_by_user_id_status_idx"
  ON "invites" ("issued_by_user_id", "status");

-- Project and issuer are server-side relations. The composite ProjectRole FK
-- prevents an Invite from carrying an unknown or cross-Project standard Role.
ALTER TABLE "invites"
  ADD CONSTRAINT "invites_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "invites"
  ADD CONSTRAINT "invites_issued_by_user_id_fkey"
    FOREIGN KEY ("issued_by_user_id") REFERENCES "users"("user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "invites"
  ADD CONSTRAINT "invites_project_id_role_key_fkey"
    FOREIGN KEY ("project_id", "role_key")
    REFERENCES "project_roles"("project_id", "role_key")
    ON DELETE RESTRICT ON UPDATE CASCADE;

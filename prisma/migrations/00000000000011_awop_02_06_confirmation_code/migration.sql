-- Store only the HMAC digest and server-side binding for a Confirmation Code.
-- The displayed Crockford Base32 bearer value is intentionally absent.
CREATE TABLE "confirmation_codes" (
    "confirmation_code_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "invite_id" TEXT NOT NULL,
    "canonical_email" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "generation" INTEGER NOT NULL,
    "material_digest" TEXT NOT NULL,
    "hmac_environment" TEXT NOT NULL,
    "hmac_purpose" TEXT NOT NULL,
    "digest_version" INTEGER NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "attempt_count" INTEGER NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "confirmation_codes_pkey" PRIMARY KEY ("confirmation_code_id")
);

-- Keep the fixed state, digest, binding, generation, attempt, and lifetime
-- invariants database-enforced. Unknown Purpose or Version fails closed.
ALTER TABLE "confirmation_codes"
  ADD CONSTRAINT "confirmation_codes_canonical_email_check"
    CHECK (
      length("canonical_email") BETWEEN 3 AND 320
      AND "canonical_email" = lower("canonical_email")
      AND "canonical_email" !~ '[[:space:]]'
      AND "canonical_email" !~ '[[:cntrl:]]'
      AND "canonical_email" ~ '^[^@[:space:]]+@[^@[:space:]]+$'
    ),
  ADD CONSTRAINT "confirmation_codes_generation_check"
    CHECK ("generation" BETWEEN 1 AND 4),
  ADD CONSTRAINT "confirmation_codes_material_digest_check"
    CHECK ("material_digest" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "confirmation_codes_hmac_environment_check"
    CHECK (
      length("hmac_environment") BETWEEN 1 AND 512
      AND "hmac_environment" = btrim("hmac_environment")
      AND "hmac_environment" !~ '[[:space:]]'
      AND "hmac_environment" !~ '[[:cntrl:]]'
    ),
  ADD CONSTRAINT "confirmation_codes_hmac_purpose_check"
    CHECK ("hmac_purpose" = 'confirmation-code'),
  ADD CONSTRAINT "confirmation_codes_digest_version_check"
    CHECK ("digest_version" = 1),
  ADD CONSTRAINT "confirmation_codes_status_check"
    CHECK ("status" IN ('PENDING', 'CONSUMED', 'EXHAUSTED', 'REVOKED', 'EXPIRED')),
  ADD CONSTRAINT "confirmation_codes_attempt_count_check"
    CHECK ("attempt_count" BETWEEN 0 AND 5),
  ADD CONSTRAINT "confirmation_codes_pending_attempt_state_check"
    CHECK (
      ("status" <> 'PENDING' OR "attempt_count" < 5)
      AND ("status" <> 'EXHAUSTED' OR "attempt_count" = 5)
      AND ("status" <> 'CONSUMED' OR "attempt_count" >= 1)
    ),
  ADD CONSTRAINT "confirmation_codes_version_nonnegative"
    CHECK ("version" >= 0),
  ADD CONSTRAINT "confirmation_codes_expiry_exactly_ten_minutes"
    CHECK ("expires_at" = "issued_at" + INTERVAL '10 minutes'),
  ADD CONSTRAINT "confirmation_codes_consumed_at_state_check"
    CHECK (("status" = 'CONSUMED') = ("consumed_at" IS NOT NULL));

-- Project and Invite are both part of every lookup key. The composite Invite
-- foreign key prevents a valid Invite ID from crossing Project boundaries.
CREATE UNIQUE INDEX "confirmation_codes_project_id_confirmation_code_id_key"
  ON "confirmation_codes" ("project_id", "confirmation_code_id");
CREATE UNIQUE INDEX "confirmation_codes_project_id_invite_id_generation_key"
  ON "confirmation_codes" ("project_id", "invite_id", "generation");
CREATE UNIQUE INDEX "confirmation_codes_hmac_environment_hmac_purpose_digest_ver_key"
  ON "confirmation_codes" (
    "hmac_environment",
    "hmac_purpose",
    "digest_version",
    "material_digest"
  );
CREATE INDEX "confirmation_codes_project_id_invite_id_status_generation_idx"
  ON "confirmation_codes" ("project_id", "invite_id", "status", "generation");
CREATE INDEX "confirmation_codes_project_id_status_expires_at_idx"
  ON "confirmation_codes" ("project_id", "status", "expires_at");
CREATE INDEX "confirmation_codes_user_id_status_idx"
  ON "confirmation_codes" ("user_id", "status");
CREATE INDEX "confirmation_codes_restore_generation_status_idx"
  ON "confirmation_codes" ("restore_generation", "status");

ALTER TABLE "confirmation_codes"
  ADD CONSTRAINT "confirmation_codes_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("project_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "confirmation_codes"
  ADD CONSTRAINT "confirmation_codes_project_id_invite_id_fkey"
    FOREIGN KEY ("project_id", "invite_id")
    REFERENCES "invites"("project_id", "invite_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "confirmation_codes"
  ADD CONSTRAINT "confirmation_codes_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("user_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "confirmation_codes"
  ADD CONSTRAINT "confirmation_codes_restore_generation_fkey"
    FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation")
    ON DELETE RESTRICT ON UPDATE CASCADE;

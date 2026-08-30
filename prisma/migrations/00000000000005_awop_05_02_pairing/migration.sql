-- CreateTable
CREATE TABLE "pairing_codes" (
    "pairing_code_id" TEXT NOT NULL,
    "material_digest" TEXT NOT NULL,
    "digest_purpose" TEXT NOT NULL,
    "digest_version" INTEGER NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "canonical_origin" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pairing_codes_pkey" PRIMARY KEY ("pairing_code_id")
);

-- Keep the fixed Pairing purpose, state, time, and optimistic-version
-- invariants database-enforced without changing Prisma's table body shape.
ALTER TABLE "pairing_codes"
  ADD CONSTRAINT "pairing_codes_material_digest_check"
    CHECK ("material_digest" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "pairing_codes_digest_purpose_check"
    CHECK ("digest_purpose" = 'pairing-code'),
  ADD CONSTRAINT "pairing_codes_digest_version_positive"
    CHECK ("digest_version" >= 1),
  ADD CONSTRAINT "pairing_codes_status_check"
    CHECK ("status" IN ('PENDING', 'CONSUMED', 'EXPIRED', 'REVOKED')),
  ADD CONSTRAINT "pairing_codes_version_nonnegative"
    CHECK ("version" >= 0),
  ADD CONSTRAINT "pairing_codes_expiry_after_issue"
    CHECK ("expires_at" > "issued_at"),
  ADD CONSTRAINT "pairing_codes_consumed_at_state_check"
    CHECK (("status" = 'CONSUMED') = ("consumed_at" IS NOT NULL));

-- A digest is scoped by this record's dedicated purpose and version. The
-- bearer code itself is intentionally not a column in this table.
CREATE UNIQUE INDEX "pairing_codes_digest_purpose_digest_version_material_digest_key"
  ON "pairing_codes"("digest_purpose", "digest_version", "material_digest");
CREATE INDEX "pairing_codes_status_expires_at_idx"
  ON "pairing_codes"("status", "expires_at");
CREATE INDEX "pairing_codes_owner_user_id_status_idx"
  ON "pairing_codes"("owner_user_id", "status");
CREATE INDEX "pairing_codes_restore_generation_status_idx"
  ON "pairing_codes"("restore_generation", "status");

-- Pairing ownership and restore generation are server-side foreign-key
-- context; neither can be supplied as a replacement by the client.
ALTER TABLE "pairing_codes" ADD CONSTRAINT "pairing_codes_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pairing_codes" ADD CONSTRAINT "pairing_codes_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

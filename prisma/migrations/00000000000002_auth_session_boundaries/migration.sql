-- CreateTable
CREATE TABLE "application_sessions" (
    "application_session_id" TEXT NOT NULL,
    "material_digest" TEXT NOT NULL,
    "hmac_environment" TEXT NOT NULL,
    "hmac_purpose" TEXT NOT NULL,
    "digest_version" INTEGER NOT NULL,
    "user_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL,
    "idle_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "absolute_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "rotated_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "application_sessions_pkey" PRIMARY KEY ("application_session_id")
);

-- CreateTable
CREATE TABLE "oauth_states" (
    "oauth_state_id" TEXT NOT NULL,
    "material_digest" TEXT NOT NULL,
    "hmac_environment" TEXT NOT NULL,
    "hmac_purpose" TEXT NOT NULL,
    "digest_version" INTEGER NOT NULL,
    "provider_id" TEXT NOT NULL,
    "callback_route_id" TEXT NOT NULL,
    "transaction_binding" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "oauth_states_pkey" PRIMARY KEY ("oauth_state_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "application_sessions_hmac_environment_hmac_purpose_digest_v_key" ON "application_sessions"("hmac_environment", "hmac_purpose", "digest_version", "material_digest");

-- CreateIndex
CREATE INDEX "application_sessions_user_id_status_idx" ON "application_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "application_sessions_restore_generation_status_idx" ON "application_sessions"("restore_generation", "status");

-- CreateIndex
CREATE INDEX "application_sessions_status_idle_expires_at_idx" ON "application_sessions"("status", "idle_expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_states_hmac_environment_hmac_purpose_digest_version_m_key" ON "oauth_states"("hmac_environment", "hmac_purpose", "digest_version", "material_digest");

-- CreateIndex
CREATE INDEX "oauth_states_status_expires_at_idx" ON "oauth_states"("status", "expires_at");

-- CreateIndex
CREATE INDEX "oauth_states_restore_generation_status_idx" ON "oauth_states"("restore_generation", "status");

-- AddForeignKey
ALTER TABLE "application_sessions" ADD CONSTRAINT "application_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_sessions" ADD CONSTRAINT "application_sessions_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oauth_states" ADD CONSTRAINT "oauth_states_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

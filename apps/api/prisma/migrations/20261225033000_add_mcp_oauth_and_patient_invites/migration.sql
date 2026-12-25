-- CreateEnum
CREATE TYPE "AiClientStatus" AS ENUM ('ACTIVE', 'BLOCKED');
CREATE TYPE "AiClientRegistrationType" AS ENUM ('DYNAMIC', 'METADATA_DOCUMENT');
CREATE TYPE "AiConnectionStatus" AS ENUM ('ACTIVE', 'REVOKED', 'EXPIRED');
CREATE TYPE "AiConnectionEndReason" AS ENUM ('USER_REVOKED', 'PASSWORD_CHANGED', 'GLOBAL_LOGOUT', 'ACCOUNT_DEACTIVATED', 'ROLE_CHANGED', 'REPLACED_BY_RECONNECT', 'REFRESH_TOKEN_REUSE', 'CLIENT_BLOCKED', 'IDLE_EXPIRED');
CREATE TYPE "OAuthScope" AS ENUM ('READ', 'WRITE');
CREATE TYPE "OAuthConsentDecision" AS ENUM ('APPROVED', 'DENIED');
CREATE TYPE "AiAuditOperation" AS ENUM ('READ', 'WRITE');
CREATE TYPE "AiAuditOutcome" AS ENUM ('SUCCESS', 'DENIED', 'ERROR');
CREATE TYPE "PatientActivationStatus" AS ENUM ('PENDING_CONFIRMATION', 'INVITE_PENDING', 'ACTIVE');
CREATE TYPE "PatientCreationSource" AS ENUM ('PANEL', 'AI');
CREATE TYPE "PatientInviteStatus" AS ENUM ('SENT', 'SEND_FAILED', 'ACCEPTED', 'SUPERSEDED');

-- CreateTable ai_clients
CREATE TABLE "ai_clients" (
    "id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "registration_type" "AiClientRegistrationType" NOT NULL,
    "client_name" VARCHAR(120) NOT NULL,
    "client_uri" TEXT,
    "logo_uri" TEXT,
    "redirect_uris" TEXT[],
    "status" "AiClientStatus" NOT NULL DEFAULT 'ACTIVE',
    "metadata_fetched_at" TIMESTAMP(3),
    "registered_from_ip" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable ai_connections
CREATE TABLE "ai_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ai_client_id" TEXT NOT NULL,
    "scopes" "OAuthScope"[],
    "role_at_grant" "UserRole" NOT NULL,
    "status" "AiConnectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "expiry_warning_sent_at" TIMESTAMP(3),
    "ended_at" TIMESTAMP(3),
    "end_reason" "AiConnectionEndReason",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable oauth_authorization_requests
CREATE TABLE "oauth_authorization_requests" (
    "id" TEXT NOT NULL,
    "ai_client_id" TEXT NOT NULL,
    "redirect_uri" TEXT NOT NULL,
    "state" TEXT,
    "code_challenge" TEXT NOT NULL,
    "requested_scopes" "OAuthScope"[],
    "resource" TEXT NOT NULL,
    "user_id" TEXT,
    "decision" "OAuthConsentDecision",
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_authorization_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable oauth_authorization_codes
CREATE TABLE "oauth_authorization_codes" (
    "id" TEXT NOT NULL,
    "code_hash" VARCHAR(64) NOT NULL,
    "authorization_request_id" TEXT NOT NULL,
    "ai_connection_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_authorization_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable oauth_refresh_tokens
CREATE TABLE "oauth_refresh_tokens" (
    "id" TEXT NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "ai_connection_id" TEXT NOT NULL,
    "rotated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable oauth_access_tokens
CREATE TABLE "oauth_access_tokens" (
    "id" TEXT NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "ai_connection_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_access_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable ai_consent_acceptances
CREATE TABLE "ai_consent_acceptances" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "terms_version" VARCHAR(20) NOT NULL,
    "accepted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_consent_acceptances_pkey" PRIMARY KEY ("id")
);

-- CreateTable ai_audit_logs
CREATE TABLE "ai_audit_logs" (
    "id" TEXT NOT NULL,
    "ai_connection_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "tool_name" VARCHAR(60) NOT NULL,
    "operation" "AiAuditOperation" NOT NULL,
    "patient_id" TEXT,
    "outcome" "AiAuditOutcome" NOT NULL,
    "error_code" VARCHAR(60),
    "duration_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable patient_activation_invites
CREATE TABLE "patient_activation_invites" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "status" "PatientInviteStatus" NOT NULL DEFAULT 'SENT',
    "sent_by_user_id" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "failure_code" VARCHAR(60),

    CONSTRAINT "patient_activation_invites_pkey" PRIMARY KEY ("id")
);

-- AlterTable patients (additive, defaults preserve legacy records)
ALTER TABLE "patients"
    ADD COLUMN "activation_status" "PatientActivationStatus" NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN "creation_source" "PatientCreationSource" NOT NULL DEFAULT 'PANEL',
    ADD COLUMN "created_by_ai_connection_id" TEXT;

-- AlterTable therapeutic_plan_games (additive soft delete + initial level)
ALTER TABLE "therapeutic_plan_games"
    ADD COLUMN "released_level_number" INTEGER,
    ADD COLUMN "removed_at" TIMESTAMP(3),
    ADD COLUMN "removed_by_user_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ai_clients_client_id_key" ON "ai_clients"("client_id");
CREATE INDEX "ai_clients_status_idx" ON "ai_clients"("status");

CREATE INDEX "ai_connections_user_id_status_idx" ON "ai_connections"("user_id", "status");
CREATE INDEX "ai_connections_status_expires_at_idx" ON "ai_connections"("status", "expires_at");
CREATE INDEX "ai_connections_ai_client_id_idx" ON "ai_connections"("ai_client_id");
-- Invariante FR-009: no máximo uma conexão ACTIVE por (user_id, ai_client_id)
CREATE UNIQUE INDEX "ai_connections_user_client_active_idx" ON "ai_connections"("user_id", "ai_client_id") WHERE "status" = 'ACTIVE';

CREATE INDEX "oauth_authorization_requests_expires_at_idx" ON "oauth_authorization_requests"("expires_at");
CREATE UNIQUE INDEX "oauth_authorization_codes_code_hash_key" ON "oauth_authorization_codes"("code_hash");
CREATE UNIQUE INDEX "oauth_authorization_codes_authorization_request_id_key" ON "oauth_authorization_codes"("authorization_request_id");
CREATE INDEX "oauth_authorization_codes_expires_at_idx" ON "oauth_authorization_codes"("expires_at");

CREATE UNIQUE INDEX "oauth_refresh_tokens_token_hash_key" ON "oauth_refresh_tokens"("token_hash");
CREATE INDEX "oauth_refresh_tokens_ai_connection_id_idx" ON "oauth_refresh_tokens"("ai_connection_id");

CREATE UNIQUE INDEX "oauth_access_tokens_token_hash_key" ON "oauth_access_tokens"("token_hash");
CREATE INDEX "oauth_access_tokens_ai_connection_id_idx" ON "oauth_access_tokens"("ai_connection_id");
CREATE INDEX "oauth_access_tokens_expires_at_idx" ON "oauth_access_tokens"("expires_at");

CREATE UNIQUE INDEX "ai_consent_acceptances_user_id_terms_version_key" ON "ai_consent_acceptances"("user_id", "terms_version");

CREATE INDEX "ai_audit_logs_ai_connection_id_created_at_idx" ON "ai_audit_logs"("ai_connection_id", "created_at");
CREATE INDEX "ai_audit_logs_user_id_created_at_idx" ON "ai_audit_logs"("user_id", "created_at");
CREATE INDEX "ai_audit_logs_ai_connection_id_tool_name_created_at_idx" ON "ai_audit_logs"("ai_connection_id", "tool_name", "created_at");

CREATE UNIQUE INDEX "patient_activation_invites_token_hash_key" ON "patient_activation_invites"("token_hash");
CREATE INDEX "patient_activation_invites_patient_id_sent_at_idx" ON "patient_activation_invites"("patient_id", "sent_at");

CREATE INDEX "therapeutic_plan_games_plan_id_removed_at_idx" ON "therapeutic_plan_games"("plan_id", "removed_at");

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_created_by_ai_connection_id_fkey" FOREIGN KEY ("created_by_ai_connection_id") REFERENCES "ai_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "therapeutic_plan_games" ADD CONSTRAINT "therapeutic_plan_games_removed_by_user_id_fkey" FOREIGN KEY ("removed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "oauth_authorization_requests" ADD CONSTRAINT "oauth_authorization_requests_ai_client_id_fkey" FOREIGN KEY ("ai_client_id") REFERENCES "ai_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_authorization_requests" ADD CONSTRAINT "oauth_authorization_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "oauth_authorization_codes" ADD CONSTRAINT "oauth_authorization_codes_authorization_request_id_fkey" FOREIGN KEY ("authorization_request_id") REFERENCES "oauth_authorization_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_authorization_codes" ADD CONSTRAINT "oauth_authorization_codes_ai_connection_id_fkey" FOREIGN KEY ("ai_connection_id") REFERENCES "ai_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_connections" ADD CONSTRAINT "ai_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_connections" ADD CONSTRAINT "ai_connections_ai_client_id_fkey" FOREIGN KEY ("ai_client_id") REFERENCES "ai_clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oauth_refresh_tokens" ADD CONSTRAINT "oauth_refresh_tokens_ai_connection_id_fkey" FOREIGN KEY ("ai_connection_id") REFERENCES "ai_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_access_tokens" ADD CONSTRAINT "oauth_access_tokens_ai_connection_id_fkey" FOREIGN KEY ("ai_connection_id") REFERENCES "ai_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_consent_acceptances" ADD CONSTRAINT "ai_consent_acceptances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_audit_logs" ADD CONSTRAINT "ai_audit_logs_ai_connection_id_fkey" FOREIGN KEY ("ai_connection_id") REFERENCES "ai_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_audit_logs" ADD CONSTRAINT "ai_audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_audit_logs" ADD CONSTRAINT "ai_audit_logs_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "patient_activation_invites" ADD CONSTRAINT "patient_activation_invites_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient_activation_invites" ADD CONSTRAINT "patient_activation_invites_sent_by_user_id_fkey" FOREIGN KEY ("sent_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

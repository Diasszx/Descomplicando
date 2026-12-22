-- CreateEnum
CREATE TYPE "NotificationPlatform" AS ENUM ('ANDROID', 'IOS', 'WEB');

-- CreateEnum
CREATE TYPE "NotificationDispatchKind" AS ENUM ('DAILY_REMINDER', 'GOAL_COMPLETED');

-- CreateEnum
CREATE TYPE "NotificationDispatchStatus" AS ENUM ('SENT', 'SKIPPED', 'FAILED');

-- CreateTable
CREATE TABLE "patient_weekly_goals" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "days_of_week" INTEGER[],
    "reminder_time" VARCHAR(5),
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "patient_notifications_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_weekly_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_device_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" VARCHAR(512) NOT NULL,
    "platform" "NotificationPlatform" NOT NULL DEFAULT 'ANDROID',
    "device_label" VARCHAR(120),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_device_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_dispatch_logs" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "kind" "NotificationDispatchKind" NOT NULL,
    "week_key" VARCHAR(10) NOT NULL,
    "reference_date" VARCHAR(10) NOT NULL,
    "status" "NotificationDispatchStatus" NOT NULL,
    "target_count" INTEGER NOT NULL,
    "remaining_count" INTEGER NOT NULL,
    "error_code" VARCHAR(120),
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_dispatch_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "patient_weekly_goals_patient_id_key" ON "patient_weekly_goals"("patient_id");

-- CreateIndex
CREATE INDEX "patient_weekly_goals_is_enabled_reminder_time_idx" ON "patient_weekly_goals"("is_enabled", "reminder_time");

-- CreateIndex
CREATE UNIQUE INDEX "notification_device_tokens_token_key" ON "notification_device_tokens"("token");

-- CreateIndex
CREATE INDEX "notification_device_tokens_user_id_platform_is_active_idx" ON "notification_device_tokens"("user_id", "platform", "is_active");

-- CreateIndex
CREATE INDEX "notification_dispatch_logs_patient_id_week_key_idx" ON "notification_dispatch_logs"("patient_id", "week_key");

-- CreateIndex
CREATE UNIQUE INDEX "notification_dispatch_logs_patient_id_kind_week_key_referen_key" ON "notification_dispatch_logs"("patient_id", "kind", "week_key", "reference_date");

-- AddForeignKey
ALTER TABLE "patient_weekly_goals" ADD CONSTRAINT "patient_weekly_goals_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_device_tokens" ADD CONSTRAINT "notification_device_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_dispatch_logs" ADD CONSTRAINT "notification_dispatch_logs_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

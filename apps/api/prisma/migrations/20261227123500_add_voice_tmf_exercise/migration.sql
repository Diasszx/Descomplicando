-- CreateEnum
CREATE TYPE "VoiceTmfEvaluationStatus" AS ENUM ('BELOW_MIN', 'WITHIN_RANGE', 'ABOVE_MAX');

-- CreateTable
CREATE TABLE "voice_tmf_prescriptions" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "professional_id" TEXT NOT NULL,
    "target_phoneme" VARCHAR(10) NOT NULL,
    "repetitions" INTEGER NOT NULL,
    "min_duration_seconds" INTEGER NOT NULL,
    "max_duration_seconds" INTEGER NOT NULL,
    "interval_seconds" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_tmf_prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_tmf_sessions" (
    "id" TEXT NOT NULL,
    "prescription_id" TEXT,
    "patient_id" TEXT,
    "executed_by_user_id" TEXT NOT NULL,
    "origin" "GameSessionOrigin" NOT NULL,
    "status" "GameSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "target_phoneme" VARCHAR(10) NOT NULL,
    "repetitions" INTEGER NOT NULL,
    "min_duration_seconds" INTEGER NOT NULL,
    "max_duration_seconds" INTEGER NOT NULL,
    "interval_seconds" INTEGER NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    "average_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "min_recorded_ms" INTEGER NOT NULL DEFAULT 0,
    "max_recorded_ms" INTEGER NOT NULL DEFAULT 0,
    "below_min_count" INTEGER NOT NULL DEFAULT 0,
    "within_range_count" INTEGER NOT NULL DEFAULT 0,
    "above_max_count" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_tmf_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_tmf_attempts" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "evaluation_status" "VoiceTmfEvaluationStatus" NOT NULL,
    "audio_data" BYTEA,
    "audio_mime_type" VARCHAR(100),
    "audio_size_bytes" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voice_tmf_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "voice_tmf_prescriptions_patient_id_is_active_created_at_idx" ON "voice_tmf_prescriptions"("patient_id", "is_active", "created_at");

-- CreateIndex
CREATE INDEX "voice_tmf_prescriptions_professional_id_created_at_idx" ON "voice_tmf_prescriptions"("professional_id", "created_at");

-- CreateIndex
CREATE INDEX "voice_tmf_sessions_patient_id_started_at_deleted_at_idx" ON "voice_tmf_sessions"("patient_id", "started_at", "deleted_at");

-- CreateIndex
CREATE INDEX "voice_tmf_sessions_executed_by_user_id_started_at_idx" ON "voice_tmf_sessions"("executed_by_user_id", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "voice_tmf_attempts_session_id_attempt_number_key" ON "voice_tmf_attempts"("session_id", "attempt_number");

-- CreateIndex
CREATE INDEX "voice_tmf_attempts_session_id_attempt_number_idx" ON "voice_tmf_attempts"("session_id", "attempt_number");

-- AddForeignKey
ALTER TABLE "voice_tmf_prescriptions" ADD CONSTRAINT "voice_tmf_prescriptions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_tmf_prescriptions" ADD CONSTRAINT "voice_tmf_prescriptions_professional_id_fkey" FOREIGN KEY ("professional_id") REFERENCES "professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_tmf_sessions" ADD CONSTRAINT "voice_tmf_sessions_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "voice_tmf_prescriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_tmf_sessions" ADD CONSTRAINT "voice_tmf_sessions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_tmf_sessions" ADD CONSTRAINT "voice_tmf_sessions_executed_by_user_id_fkey" FOREIGN KEY ("executed_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_tmf_attempts" ADD CONSTRAINT "voice_tmf_attempts_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "voice_tmf_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

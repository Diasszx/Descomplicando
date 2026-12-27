import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import {
  VOICE_TMF_MAX_AUDIO_BYTES,
  evaluateTmfDuration,
  normalizeAudioMimeType,
  type ActiveVoiceTmfPrescriptionResponse,
  type CreateVoiceTmfPrescriptionRequest,
  type FinishVoiceTmfSessionRequest,
  type RecordVoiceTmfAttemptRequest,
  type StartVoiceTmfSessionRequest,
  type StartVoiceTmfSessionResponse,
  type VoiceTmfAttemptSummary,
  type VoiceTmfPrescription,
  type VoiceTmfSessionDetail,
  type VoiceTmfSessionHistoryResponse,
  type VoiceTmfSessionSummary,
} from '@fono/shared';
import type { GameSessionOrigin, GameSessionStatus, VoiceTmfEvaluationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';

const MIME_TO_EXTENSION: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
};

interface AttemptMetadataRecord {
  id: string;
  sessionId: string;
  attemptNumber: number;
  durationMs: number;
  evaluationStatus: VoiceTmfEvaluationStatus;
  audioMimeType: string | null;
  audioSizeBytes: number;
  createdAt: Date;
}

interface SessionSummaryRecord {
  id: string;
  prescriptionId: string | null;
  patientId: string | null;
  patient: { id: string; name: string; userId: string; professionalId: string } | null;
  executedByUserId: string;
  origin: GameSessionOrigin;
  status: GameSessionStatus;
  targetPhoneme: string;
  repetitions: number;
  minDurationSeconds: number;
  maxDurationSeconds: number;
  intervalSeconds: number;
  startedAt: Date;
  endedAt: Date | null;
  averageDurationMs: number;
  minRecordedMs: number;
  maxRecordedMs: number;
  belowMinCount: number;
  withinRangeCount: number;
  aboveMaxCount: number;
  _count?: { attempts: number };
}

@Injectable()
export class VoiceTmfService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureProfessionalAccessToPatient(
    actor: CurrentAuthUser,
    patientId: string,
  ): Promise<{ id: string; userId: string; professionalId: string; name: string }> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, deletedAt: null },
      select: { id: true, userId: true, professionalId: true, name: true },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    if (actor.role === 'ADMIN') {
      return patient;
    }

    if (actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') {
      const professional = await this.prisma.professional.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });

      if (!professional || patient.professionalId !== professional.id) {
        throw new ForbiddenException('Você não possui permissão para acessar este paciente.');
      }

      return patient;
    }

    throw new ForbiddenException('Acesso negado para gerenciar prescrições.');
  }

  private async getProfessionalIdForActor(actor: CurrentAuthUser): Promise<string | null> {
    if (actor.role !== 'PROFISSIONAL' && actor.role !== 'AUTONOMO') {
      return null;
    }
    const professional = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });
    return professional?.id ?? null;
  }

  private mapPrescription(record: {
    id: string;
    patientId: string;
    professionalId: string;
    targetPhoneme: string;
    repetitions: number;
    minDurationSeconds: number;
    maxDurationSeconds: number;
    intervalSeconds: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): VoiceTmfPrescription {
    return {
      id: record.id,
      patientId: record.patientId,
      professionalId: record.professionalId,
      targetPhoneme: record.targetPhoneme,
      repetitions: record.repetitions,
      minDurationSeconds: record.minDurationSeconds,
      maxDurationSeconds: record.maxDurationSeconds,
      intervalSeconds: record.intervalSeconds,
      isActive: record.isActive,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  private mapAttempt(record: AttemptMetadataRecord): VoiceTmfAttemptSummary {
    return {
      id: record.id,
      sessionId: record.sessionId,
      attemptNumber: record.attemptNumber,
      durationMs: record.durationMs,
      evaluationStatus: record.evaluationStatus,
      hasAudio: record.audioSizeBytes > 0 && Boolean(record.audioMimeType),
      audioMimeType: record.audioMimeType,
      audioSizeBytes: record.audioSizeBytes,
      createdAt: record.createdAt.toISOString(),
    };
  }

  private mapSessionSummary(record: SessionSummaryRecord, attemptsCount?: number): VoiceTmfSessionSummary {
    return {
      id: record.id,
      prescriptionId: record.prescriptionId,
      patientId: record.patientId,
      patientName: record.patient?.name ?? null,
      origin: record.origin,
      status: record.status,
      targetPhoneme: record.targetPhoneme,
      repetitions: record.repetitions,
      minDurationSeconds: record.minDurationSeconds,
      maxDurationSeconds: record.maxDurationSeconds,
      intervalSeconds: record.intervalSeconds,
      startedAt: record.startedAt.toISOString(),
      endedAt: record.endedAt ? record.endedAt.toISOString() : null,
      averageDurationMs: record.averageDurationMs,
      minRecordedMs: record.minRecordedMs,
      maxRecordedMs: record.maxRecordedMs,
      belowMinCount: record.belowMinCount,
      withinRangeCount: record.withinRangeCount,
      aboveMaxCount: record.aboveMaxCount,
      attemptsCount: attemptsCount ?? record._count?.attempts ?? 0,
    };
  }

  private async ensureSessionAccess(
    actor: CurrentAuthUser,
    sessionId: string,
  ): Promise<SessionSummaryRecord> {
    const session = await this.prisma.voiceTmfSession.findFirst({
      where: { id: sessionId, deletedAt: null },
      include: {
        patient: {
          select: { id: true, name: true, userId: true, professionalId: true },
        },
        _count: {
          select: { attempts: true },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão de Tempo Máximo de Fonação não encontrada.');
    }

    if (actor.role === 'ADMIN' || session.executedByUserId === actor.id) {
      return session;
    }

    if (actor.role === 'PACIENTE' && session.patient?.userId === actor.id) {
      return session;
    }

    if ((actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') && session.patient) {
      const professionalId = await this.getProfessionalIdForActor(actor);
      if (professionalId && session.patient.professionalId === professionalId) {
        return session;
      }
    }

    throw new ForbiddenException('Você não possui permissão para acessar esta sessão.');
  }

  private decodeAudioPayload(audioBase64: string, audioMimeType: string): {
    bytes: Uint8Array<ArrayBuffer>;
    mimeType: string;
  } {
    const cleaned = audioBase64.includes(',') ? (audioBase64.split(',').pop() ?? '') : audioBase64;
    const buffer = Buffer.from(cleaned.trim(), 'base64');

    if (buffer.length === 0) {
      throw new BadRequestException('O arquivo de áudio enviado está vazio.');
    }
    if (buffer.length > VOICE_TMF_MAX_AUDIO_BYTES) {
      throw new PayloadTooLargeException('O arquivo de áudio excede o limite máximo de 5 MB.');
    }

    const mimeType = normalizeAudioMimeType(audioMimeType);
    const bytes: Uint8Array<ArrayBuffer> = Uint8Array.from(buffer);
    return { bytes, mimeType };
  }

  async upsertPrescription(
    actor: CurrentAuthUser,
    body: CreateVoiceTmfPrescriptionRequest,
  ): Promise<VoiceTmfPrescription> {
    if (actor.role === 'PACIENTE') {
      throw new ForbiddenException('Pacientes não podem criar ou alterar prescrições.');
    }

    const patient = await this.ensureProfessionalAccessToPatient(actor, body.patientId);

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.voiceTmfPrescription.updateMany({
        where: { patientId: patient.id, isActive: true },
        data: { isActive: false },
      });

      return tx.voiceTmfPrescription.create({
        data: {
          patientId: patient.id,
          professionalId: patient.professionalId,
          targetPhoneme: body.targetPhoneme,
          repetitions: body.repetitions,
          minDurationSeconds: body.minDurationSeconds,
          maxDurationSeconds: body.maxDurationSeconds,
          intervalSeconds: body.intervalSeconds,
          isActive: true,
        },
      });
    });

    return this.mapPrescription(created);
  }

  async getActivePrescription(
    actor: CurrentAuthUser,
    patientIdQuery?: string,
  ): Promise<ActiveVoiceTmfPrescriptionResponse> {
    let targetPatientId: string | null = null;

    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });
      if (!patient) {
        return { prescription: null };
      }
      targetPatientId = patient.id;
    } else {
      if (!patientIdQuery) {
        throw new BadRequestException('Informe patientId para consultar a prescrição ativa.');
      }
      const patient = await this.ensureProfessionalAccessToPatient(actor, patientIdQuery);
      targetPatientId = patient.id;
    }

    const prescription = await this.prisma.voiceTmfPrescription.findFirst({
      where: { patientId: targetPatientId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    return {
      prescription: prescription ? this.mapPrescription(prescription) : null,
    };
  }

  async startSession(
    actor: CurrentAuthUser,
    body: StartVoiceTmfSessionRequest,
  ): Promise<StartVoiceTmfSessionResponse> {
    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });

      if (!patient) {
        throw new ForbiddenException('Perfil de paciente não encontrado.');
      }

      const prescription = await this.prisma.voiceTmfPrescription.findFirst({
        where: { patientId: patient.id, isActive: true },
        orderBy: { createdAt: 'desc' },
      });

      if (!prescription) {
        throw new NotFoundException(
          'Nenhuma prescrição ativa de Tempo Máximo de Fonação encontrada para você.',
        );
      }

      const session = await this.prisma.voiceTmfSession.create({
        data: {
          prescriptionId: prescription.id,
          patientId: patient.id,
          executedByUserId: actor.id,
          origin: 'CASA_REMOTO',
          status: 'IN_PROGRESS',
          targetPhoneme: prescription.targetPhoneme,
          repetitions: prescription.repetitions,
          minDurationSeconds: prescription.minDurationSeconds,
          maxDurationSeconds: prescription.maxDurationSeconds,
          intervalSeconds: prescription.intervalSeconds,
        },
      });

      return {
        sessionId: session.id,
        prescriptionId: session.prescriptionId,
        patientId: session.patientId,
        origin: session.origin,
        status: 'IN_PROGRESS',
        targetPhoneme: session.targetPhoneme,
        repetitions: session.repetitions,
        minDurationSeconds: session.minDurationSeconds,
        maxDurationSeconds: session.maxDurationSeconds,
        intervalSeconds: session.intervalSeconds,
        startedAt: session.startedAt.toISOString(),
      };
    }

    let linkedPatientId: string | null = null;
    if (body.patientId) {
      const patient = await this.ensureProfessionalAccessToPatient(actor, body.patientId);
      linkedPatientId = patient.id;
    }

    let targetPhoneme = body.targetPhoneme;
    let repetitions = body.repetitions;
    let minDurationSeconds = body.minDurationSeconds;
    let maxDurationSeconds = body.maxDurationSeconds;
    let intervalSeconds = body.intervalSeconds;
    let prescriptionId: string | null = null;

    if (body.prescriptionId) {
      const prescription = await this.prisma.voiceTmfPrescription.findUnique({
        where: { id: body.prescriptionId },
      });
      if (!prescription) {
        throw new NotFoundException('Prescrição não encontrada.');
      }
      if (!linkedPatientId) {
        const patient = await this.ensureProfessionalAccessToPatient(actor, prescription.patientId);
        linkedPatientId = patient.id;
      } else if (prescription.patientId !== linkedPatientId) {
        throw new BadRequestException('A prescrição não pertence ao paciente informado.');
      }
      prescriptionId = prescription.id;
      targetPhoneme = targetPhoneme ?? prescription.targetPhoneme;
      repetitions = repetitions ?? prescription.repetitions;
      minDurationSeconds = minDurationSeconds ?? prescription.minDurationSeconds;
      maxDurationSeconds = maxDurationSeconds ?? prescription.maxDurationSeconds;
      intervalSeconds = intervalSeconds ?? prescription.intervalSeconds;
    }

    if (
      !targetPhoneme ||
      repetitions === undefined ||
      minDurationSeconds === undefined ||
      maxDurationSeconds === undefined ||
      intervalSeconds === undefined
    ) {
      throw new BadRequestException(
        'Informe fonema alvo, repetições, tempo mínimo, tempo máximo e intervalo para iniciar.',
      );
    }

    if (maxDurationSeconds < minDurationSeconds) {
      throw new BadRequestException('O tempo máximo deve ser maior ou igual ao tempo mínimo.');
    }

    const origin: GameSessionOrigin = linkedPatientId
      ? 'CLINICA_PRESENCIAL'
      : 'TESTE_PROFISSIONAL_AUTONOMO';

    const session = await this.prisma.voiceTmfSession.create({
      data: {
        prescriptionId,
        patientId: linkedPatientId,
        executedByUserId: actor.id,
        origin,
        status: 'IN_PROGRESS',
        targetPhoneme,
        repetitions,
        minDurationSeconds,
        maxDurationSeconds,
        intervalSeconds,
      },
    });

    return {
      sessionId: session.id,
      prescriptionId: session.prescriptionId,
      patientId: session.patientId,
      origin: session.origin,
      status: 'IN_PROGRESS',
      targetPhoneme: session.targetPhoneme,
      repetitions: session.repetitions,
      minDurationSeconds: session.minDurationSeconds,
      maxDurationSeconds: session.maxDurationSeconds,
      intervalSeconds: session.intervalSeconds,
      startedAt: session.startedAt.toISOString(),
    };
  }

  async recordAttempt(
    actor: CurrentAuthUser,
    sessionId: string,
    body: RecordVoiceTmfAttemptRequest,
  ): Promise<VoiceTmfAttemptSummary> {
    const session = await this.ensureSessionAccess(actor, sessionId);

    if (session.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Não é possível registrar tentativas em uma sessão encerrada.');
    }

    if (body.attemptNumber > session.repetitions) {
      throw new BadRequestException(
        `A tentativa ${body.attemptNumber} excede o limite prescrito de ${session.repetitions} repetições.`,
      );
    }

    let audioBytes: Uint8Array<ArrayBuffer> | null = null;
    let audioMimeType: string | null = null;
    let audioSizeBytes = 0;

    if (body.audioBase64 && body.audioMimeType) {
      const decoded = this.decodeAudioPayload(body.audioBase64, body.audioMimeType);
      audioBytes = decoded.bytes;
      audioMimeType = decoded.mimeType;
      audioSizeBytes = decoded.bytes.byteLength;
    }

    const evaluationStatus = evaluateTmfDuration(
      body.durationMs,
      session.minDurationSeconds,
      session.maxDurationSeconds,
    );

    const attempt = await this.prisma.voiceTmfAttempt.upsert({
      where: {
        sessionId_attemptNumber: {
          sessionId: session.id,
          attemptNumber: body.attemptNumber,
        },
      },
      create: {
        sessionId: session.id,
        attemptNumber: body.attemptNumber,
        durationMs: body.durationMs,
        evaluationStatus,
        audioData: audioBytes,
        audioMimeType,
        audioSizeBytes,
      },
      update: {
        durationMs: body.durationMs,
        evaluationStatus,
        audioData: audioBytes,
        audioMimeType,
        audioSizeBytes,
      },
      select: {
        id: true,
        sessionId: true,
        attemptNumber: true,
        durationMs: true,
        evaluationStatus: true,
        audioMimeType: true,
        audioSizeBytes: true,
        createdAt: true,
      },
    });

    return this.mapAttempt(attempt);
  }

  async finishSession(
    actor: CurrentAuthUser,
    sessionId: string,
    body: FinishVoiceTmfSessionRequest,
  ): Promise<VoiceTmfSessionDetail> {
    const session = await this.ensureSessionAccess(actor, sessionId);

    const attempts = await this.prisma.voiceTmfAttempt.findMany({
      where: { sessionId: session.id },
      orderBy: { attemptNumber: 'asc' },
      select: {
        id: true,
        sessionId: true,
        attemptNumber: true,
        durationMs: true,
        evaluationStatus: true,
        audioMimeType: true,
        audioSizeBytes: true,
        createdAt: true,
      },
    });

    const total = attempts.length;
    const sumMs = attempts.reduce((acc, item) => acc + item.durationMs, 0);
    const averageDurationMs = total > 0 ? Math.round(sumMs / total) : 0;
    const minRecordedMs = total > 0 ? Math.min(...attempts.map((item) => item.durationMs)) : 0;
    const maxRecordedMs = total > 0 ? Math.max(...attempts.map((item) => item.durationMs)) : 0;
    const belowMinCount = attempts.filter((item) => item.evaluationStatus === 'BELOW_MIN').length;
    const withinRangeCount = attempts.filter((item) => item.evaluationStatus === 'WITHIN_RANGE').length;
    const aboveMaxCount = attempts.filter((item) => item.evaluationStatus === 'ABOVE_MAX').length;

    const updated = await this.prisma.voiceTmfSession.update({
      where: { id: session.id },
      data: {
        status: body.status,
        endedAt: session.endedAt ?? new Date(),
        averageDurationMs,
        minRecordedMs,
        maxRecordedMs,
        belowMinCount,
        withinRangeCount,
        aboveMaxCount,
      },
      include: {
        patient: {
          select: { id: true, name: true, userId: true, professionalId: true },
        },
      },
    });

    return {
      ...this.mapSessionSummary(updated, attempts.length),
      attempts: attempts.map((attempt) => this.mapAttempt(attempt)),
    };
  }

  async listHistory(
    actor: CurrentAuthUser,
    patientIdQuery?: string,
    limit = 20,
  ): Promise<VoiceTmfSessionHistoryResponse> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });
      if (!patient) {
        return { items: [] };
      }

      const sessions = await this.prisma.voiceTmfSession.findMany({
        where: { patientId: patient.id, deletedAt: null },
        orderBy: { startedAt: 'desc' },
        take: safeLimit,
        include: {
          patient: { select: { id: true, name: true, userId: true, professionalId: true } },
          _count: { select: { attempts: true } },
        },
      });

      return { items: sessions.map((session) => this.mapSessionSummary(session)) };
    }

    if (patientIdQuery) {
      const patient = await this.ensureProfessionalAccessToPatient(actor, patientIdQuery);
      const sessions = await this.prisma.voiceTmfSession.findMany({
        where: { patientId: patient.id, deletedAt: null },
        orderBy: { startedAt: 'desc' },
        take: safeLimit,
        include: {
          patient: { select: { id: true, name: true, userId: true, professionalId: true } },
          _count: { select: { attempts: true } },
        },
      });
      return { items: sessions.map((session) => this.mapSessionSummary(session)) };
    }

    if (actor.role === 'ADMIN') {
      const sessions = await this.prisma.voiceTmfSession.findMany({
        where: { deletedAt: null },
        orderBy: { startedAt: 'desc' },
        take: safeLimit,
        include: {
          patient: { select: { id: true, name: true, userId: true, professionalId: true } },
          _count: { select: { attempts: true } },
        },
      });
      return { items: sessions.map((session) => this.mapSessionSummary(session)) };
    }

    const professionalId = await this.getProfessionalIdForActor(actor);
    const sessions = await this.prisma.voiceTmfSession.findMany({
      where: {
        deletedAt: null,
        OR: [
          { executedByUserId: actor.id },
          ...(professionalId ? [{ patient: { professionalId } }] : []),
        ],
      },
      orderBy: { startedAt: 'desc' },
      take: safeLimit,
      include: {
        patient: { select: { id: true, name: true, userId: true, professionalId: true } },
        _count: { select: { attempts: true } },
      },
    });

    return { items: sessions.map((session) => this.mapSessionSummary(session)) };
  }

  async getSessionDetail(actor: CurrentAuthUser, sessionId: string): Promise<VoiceTmfSessionDetail> {
    const session = await this.ensureSessionAccess(actor, sessionId);
    const attempts = await this.prisma.voiceTmfAttempt.findMany({
      where: { sessionId: session.id },
      orderBy: { attemptNumber: 'asc' },
      select: {
        id: true,
        sessionId: true,
        attemptNumber: true,
        durationMs: true,
        evaluationStatus: true,
        audioMimeType: true,
        audioSizeBytes: true,
        createdAt: true,
      },
    });

    return {
      ...this.mapSessionSummary(session, attempts.length),
      attempts: attempts.map((attempt) => this.mapAttempt(attempt)),
    };
  }

  async getAttemptAudio(
    actor: CurrentAuthUser,
    attemptId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const attempt = await this.prisma.voiceTmfAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        sessionId: true,
        attemptNumber: true,
        audioData: true,
        audioMimeType: true,
        audioSizeBytes: true,
      },
    });

    if (!attempt) {
      throw new NotFoundException('Tentativa não encontrada.');
    }

    const session = await this.ensureSessionAccess(actor, attempt.sessionId);

    if (!attempt.audioData || !attempt.audioMimeType || attempt.audioSizeBytes <= 0) {
      throw new NotFoundException('Nenhum áudio gravado para esta tentativa.');
    }

    const mimeType = normalizeAudioMimeType(attempt.audioMimeType);
    const ext = MIME_TO_EXTENSION[mimeType] ?? 'webm';
    const phonemeSlug = session.targetPhoneme.toLowerCase().replace(/[^a-z0-9]/g, '') || 'tmf';

    return {
      buffer: Buffer.from(attempt.audioData),
      mimeType,
      fileName: `tmf-${phonemeSlug}-tentativa-${attempt.attemptNumber}.${ext}`,
    };
  }
}

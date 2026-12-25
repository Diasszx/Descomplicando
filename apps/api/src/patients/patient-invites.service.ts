import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AcceptPatientInviteRequest,
  AcceptPatientInviteResponse,
  ConfirmPatientInviteRequest,
  PatientInviteDisplayStatus,
  PatientLatestInvite,
  ValidatePatientInviteResponse,
} from '@fono/shared';
import type { PatientActivationInvite } from '@prisma/client';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import { env } from '../config/env';
import { EmailService } from '../email/email.service';
import { generateOpaqueToken, sha256Hex } from '../oauth/pkce.util';
import { PrismaService } from '../prisma/prisma.service';

const INVITE_TTL_HOURS = 72;
const INVITE_TTL_MS = INVITE_TTL_HOURS * 60 * 60 * 1000;

export function toLatestInviteSummary(
  invite: Pick<PatientActivationInvite, 'status' | 'sentAt' | 'expiresAt'> | null,
  now: Date = new Date(),
): PatientLatestInvite | null {
  if (!invite) return null;
  let displayStatus: PatientInviteDisplayStatus;
  if (invite.status === 'SENT' && invite.expiresAt.getTime() <= now.getTime()) {
    displayStatus = 'EXPIRED';
  } else if (invite.status === 'SUPERSEDED') {
    displayStatus = 'EXPIRED';
  } else {
    displayStatus = invite.status;
  }
  return {
    status: displayStatus,
    sentAt: invite.sentAt.toISOString(),
    expiresAt: invite.expiresAt.toISOString(),
  };
}

@Injectable()
export class PatientInvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly firebaseAdminService: FirebaseAdminService,
  ) {}

  async issueAndSendInvite(params: {
    patientId: string;
    patientName: string;
    recipientEmail: string;
    professionalName: string;
    sentByUserId: string;
  }): Promise<{ invite: PatientActivationInvite; inviteSent: boolean }> {
    const rawToken = generateOpaqueToken('fginv_');
    const tokenHash = sha256Hex(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

    // Invalida convites anteriores ainda SENT (FR-074)
    await this.prisma.patientActivationInvite.updateMany({
      where: { patientId: params.patientId, status: 'SENT' },
      data: { status: 'SUPERSEDED' },
    });

    const activationUrl = `${env.WEB_APP_URL}/ativar-conta?token=${encodeURIComponent(rawToken)}`;
    const firstName = params.patientName.trim().split(/\s+/)[0] || params.patientName;

    const sendResult = await this.emailService.sendPatientActivationInvite(
      params.recipientEmail,
      {
        professionalName: params.professionalName,
        patientFirstName: firstName,
        activationUrl,
        expiresInHours: INVITE_TTL_HOURS,
      },
    );

    const invite = await this.prisma.patientActivationInvite.create({
      data: {
        patientId: params.patientId,
        email: params.recipientEmail,
        tokenHash,
        status: sendResult.sent ? 'SENT' : 'SEND_FAILED',
        sentByUserId: params.sentByUserId,
        sentAt: now,
        expiresAt,
        failureCode: sendResult.sent ? null : (sendResult.errorCode ?? 'SEND_FAILED'),
      },
    });

    return { invite, inviteSent: sendResult.sent };
  }

  async confirmInvite(
    actor: CurrentAuthUser,
    patientId: string,
    input: ConfirmPatientInviteRequest,
  ): Promise<{ patientId: string; inviteSent: boolean }> {
    if (actor.role !== 'PROFISSIONAL') {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'FORBIDDEN_ROLE',
        message: 'Apenas profissionais podem confirmar convites de pacientes.',
      });
    }

    const professional = await this.prisma.professional.findUnique({
      where: { userId: actor.id },
      select: { id: true },
    });
    if (!professional) {
      throw new NotFoundException('Perfil profissional não encontrado.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, professionalId: professional.id, deletedAt: null },
      include: { user: { select: { id: true, email: true } } },
    });
    if (!patient) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'PATIENT_NOT_FOUND',
        message: 'Paciente não encontrado na sua carteira.',
      });
    }

    if (patient.activationStatus === 'ACTIVE') {
      throw new ConflictException({
        statusCode: 409,
        code: 'PATIENT_ALREADY_ACTIVE',
        message: 'Este paciente já está com a conta ativada.',
      });
    }

    let recipientEmail = patient.user.email;
    if (input.email && input.email.trim().toLowerCase() !== recipientEmail) {
      const normalized = input.email.trim().toLowerCase();
      const collision = await this.prisma.user.findUnique({
        where: { email: normalized },
        select: { id: true },
      });
      if (collision && collision.id !== patient.user.id) {
        throw new ConflictException({
          statusCode: 409,
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'Já existe uma conta cadastrada com este e-mail.',
        });
      }
      await this.prisma.user.update({
        where: { id: patient.user.id },
        data: { email: normalized },
      });
      recipientEmail = normalized;
    }

    const { inviteSent } = await this.issueAndSendInvite({
      patientId: patient.id,
      patientName: patient.name,
      recipientEmail,
      professionalName: actor.name,
      sentByUserId: actor.id,
    });

    await this.prisma.patient.update({
      where: { id: patient.id },
      data: { activationStatus: 'INVITE_PENDING' },
    });

    return { patientId: patient.id, inviteSent };
  }

  async resendInvite(
    actor: CurrentAuthUser,
    patientId: string,
  ): Promise<{ patientId: string; inviteSent: boolean }> {
    if (actor.role !== 'PROFISSIONAL') {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'FORBIDDEN_ROLE',
        message: 'Apenas profissionais podem reenviar convites.',
      });
    }

    const professional = await this.prisma.professional.findUnique({
      where: { userId: actor.id },
      select: { id: true },
    });
    if (!professional) {
      throw new NotFoundException('Perfil profissional não encontrado.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, professionalId: professional.id, deletedAt: null },
      include: { user: { select: { email: true } } },
    });
    if (!patient) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'PATIENT_NOT_FOUND',
        message: 'Paciente não encontrado na sua carteira.',
      });
    }

    if (patient.activationStatus !== 'INVITE_PENDING') {
      throw new ConflictException({
        statusCode: 409,
        code: 'PATIENT_NOT_INVITE_PENDING',
        message: 'Somente pacientes com convite pendente podem receber reenvio.',
      });
    }

    const { inviteSent } = await this.issueAndSendInvite({
      patientId: patient.id,
      patientName: patient.name,
      recipientEmail: patient.user.email,
      professionalName: actor.name,
      sentByUserId: actor.id,
    });

    return { patientId: patient.id, inviteSent };
  }

  async validateInviteToken(rawToken: string): Promise<ValidatePatientInviteResponse> {
    if (!rawToken || rawToken.trim().length < 16) {
      return { valid: false, reason: 'INVALID' };
    }

    const tokenHash = sha256Hex(rawToken.trim());
    const invite = await this.prisma.patientActivationInvite.findUnique({
      where: { tokenHash },
      include: {
        patient: {
          include: {
            professional: { include: { user: { select: { name: true } } } },
          },
        },
      },
    });

    if (!invite || invite.patient.deletedAt !== null) {
      return { valid: false, reason: 'INVALID' };
    }
    if (invite.status === 'ACCEPTED') {
      return { valid: false, reason: 'ALREADY_USED' };
    }
    if (invite.status === 'SUPERSEDED') {
      return { valid: false, reason: 'SUPERSEDED' };
    }
    if (invite.expiresAt.getTime() <= Date.now()) {
      return { valid: false, reason: 'EXPIRED' };
    }

    const firstName =
      invite.patient.name.trim().split(/\s+/)[0] || invite.patient.name;

    return {
      valid: true,
      patientFirstName: firstName,
      professionalName: invite.patient.professional.user.name,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async acceptInvite(
    input: AcceptPatientInviteRequest,
  ): Promise<AcceptPatientInviteResponse> {
    const tokenHash = sha256Hex(input.token.trim());
    const invite = await this.prisma.patientActivationInvite.findUnique({
      where: { tokenHash },
      include: {
        patient: {
          include: { user: { select: { id: true, email: true, firebaseUid: true } } },
        },
      },
    });

    if (!invite || invite.patient.deletedAt !== null) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVITE_INVALID_OR_EXPIRED',
        message: 'Convite inválido.',
      });
    }

    if (invite.status !== 'SENT' || invite.expiresAt.getTime() <= Date.now()) {
      throw new GoneException({
        statusCode: 410,
        code: 'INVITE_INVALID_OR_EXPIRED',
        message: 'Este convite expirou ou já foi utilizado. Solicite um novo ao profissional.',
      });
    }

    // Cria credencial no Firebase Auth apenas no momento do aceite (R7)
    let firebaseUid = invite.patient.user.firebaseUid;
    if (!firebaseUid) {
      const fbUser = await this.firebaseAdminService.createUser({
        email: invite.patient.user.email,
        password: input.password,
        displayName: invite.patient.name,
        emailVerified: true,
      });
      firebaseUid = fbUser.uid;
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: invite.patient.user.id },
        data: {
          firebaseUid,
          emailVerified: true,
          mustChangePassword: false,
          passwordChangedAt: now,
        },
      }),
      this.prisma.patient.update({
        where: { id: invite.patient.id },
        data: { activationStatus: 'ACTIVE' },
      }),
      this.prisma.patientActivationInvite.update({
        where: { id: invite.id },
        data: { status: 'ACCEPTED', acceptedAt: now },
      }),
    ]);

    return {
      activated: true,
      email: invite.patient.user.email,
    };
  }
}

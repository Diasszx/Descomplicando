import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  DEFAULT_WEEKLY_GOAL_TIMEZONE,
  type ClinicalPatientsContextResponse,
  type CreatePatientFormInput,
  type CreatePatientRequest,
  type CreatePatientResponse,
  type PatientReleasedGame,
  type PatientsListResponse,
  type PatientSummary,
  type UpdatePatientRequest,
  type UpdatePatientResponse,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  WeeklyGoalProgressService,
  type WeeklyGoalConfigRecord,
} from '../notifications/weekly-goal-progress.service';
import {
  PatientInvitesService,
  toLatestInviteSummary,
} from './patient-invites.service';

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateOnlyToUtc(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year ?? 2000, (month ?? 1) - 1, day ?? 1));
}

function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class PatientsService {
  private readonly logger = new StructuredLoggerService();

  private readonly weeklyGoalProgressService: WeeklyGoalProgressService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly firebaseAdminService: FirebaseAdminService,
    @Optional() weeklyGoalProgressService?: WeeklyGoalProgressService,
    @Optional() private readonly invitesService?: PatientInvitesService,
  ) {
    this.weeklyGoalProgressService =
      weeklyGoalProgressService ?? new WeeklyGoalProgressService(prisma);
  }

  private assertProfessional(actor: CurrentAuthUser, message: string): void {
    if (actor.role !== 'PROFISSIONAL' && actor.role !== 'AUTONOMO') {
      throw new ForbiddenException(message);
    }
  }

  private async ensureProfessionalProfile(actor: CurrentAuthUser): Promise<{ id: string }> {
    const existing = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.professional.upsert({
      where: { userId: actor.id },
      update: { deletedAt: null },
      create: {
        userId: actor.id,
        professionalRegistration: 'CRFa Pendente',
      },
      select: { id: true },
    });
  }

  async listContextOptions(actor: CurrentAuthUser): Promise<ClinicalPatientsContextResponse> {
    this.assertProfessional(
      actor,
      'Apenas profissionais podem listar pacientes para atendimento.',
    );

    const professional = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (!professional) {
      return { items: [] };
    }

    const patients = await this.prisma.patient.findMany({
      where: {
        professionalId: professional.id,
        deletedAt: null,
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        ageGroup: true,
        therapeuticPlans: {
          where: { deletedAt: null },
          orderBy: { startDate: 'desc' },
          take: 1,
          select: { status: true },
        },
      },
    });

    return {
      items: patients.map((patient) => ({
        id: patient.id,
        name: patient.name,
        ageGroup: patient.ageGroup,
        activePlanStatus: patient.therapeuticPlans[0]?.status ?? null,
      })),
    };
  }

  async listPatients(actor: CurrentAuthUser): Promise<PatientsListResponse> {
    this.assertProfessional(
      actor,
      'Apenas profissionais podem listar os pacientes da sua carteira.',
    );

    const professional = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (!professional) {
      return { items: [] };
    }

    const patients = await this.prisma.patient.findMany({
      where: {
        professionalId: professional.id,
        deletedAt: null,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        name: true,
        birthDate: true,
        ageGroup: true,
        activationStatus: true,
        creationSource: true,
        createdAt: true,
        activationInvites: {
          orderBy: { sentAt: 'desc' },
          take: 1,
          select: { status: true, sentAt: true, expiresAt: true },
        },
        user: {
          select: {
            email: true,
            lastLoginAt: true,
          },
        },
        weeklyGoal: {
          select: {
            daysOfWeek: true,
            reminderTime: true,
            timezone: true,
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        },
        therapeuticPlans: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            status: true,
            releasedGames: {
              where: {
                removedAt: null,
                game: {
                  isActive: true,
                  deletedAt: null,
                },
              },
              select: {
                game: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                    categoryLabel: true,
                    mechanicType: true,
                    _count: {
                      select: {
                        levels: { where: { isActive: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const progressMap = await this.weeklyGoalProgressService.getProgressMapForPatients(
      patients.map((patient) => ({
        id: patient.id,
        weeklyGoal: patient.weeklyGoal ?? null,
      })),
    );

    return {
      items: patients.map((patient): PatientSummary => {
        const latestPlan = patient.therapeuticPlans[0];
        const releasedGames: PatientReleasedGame[] = (latestPlan?.releasedGames ?? []).map(
          ({ game }) => ({
            id: game.id,
            slug: game.slug,
            name: game.name,
            categoryLabel: game.categoryLabel,
            mechanicType: game.mechanicType,
            levelsCount: game._count.levels,
          }),
        );

        const weeklyGoal =
          progressMap.get(patient.id) ??
          this.weeklyGoalProgressService.buildProgressFromCompletedDates(
            patient.weeklyGoal ?? null,
            [],
          );

        return {
          id: patient.id,
          userId: patient.userId,
          name: patient.name,
          email: patient.user.email,
          birthDate: formatDateOnly(patient.birthDate),
          ageGroup: patient.ageGroup,
          activePlanId: latestPlan?.id ?? null,
          activePlanStatus: latestPlan?.status ?? null,
          lastLoginAt: patient.user.lastLoginAt ? patient.user.lastLoginAt.toISOString() : null,
          createdAt: patient.createdAt.toISOString(),
          activationStatus: patient.activationStatus ?? 'ACTIVE',
          creationSource: patient.creationSource ?? 'PANEL',
          latestInvite: toLatestInviteSummary(patient.activationInvites?.[0] ?? null),
          releasedGames,
          weeklyGoal,
        };
      }),
    };
  }

  async createPatient(
    actor: CurrentAuthUser,
    input: CreatePatientRequest | CreatePatientFormInput,
  ): Promise<CreatePatientResponse> {
    this.assertProfessional(actor, 'Apenas profissionais podem cadastrar novos pacientes.');

    const normalizedEmail = input.email.trim().toLowerCase();
    const uniqueGameIds = Array.from(new Set(input.gameIds));

    // 1. Valida antecipadamente se o e-mail já está em uso no PostgreSQL
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException({
        statusCode: 409,
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'Já existe uma conta cadastrada com este e-mail.',
      });
    }

    // 2. Valida que todos os jogos solicitados realmente existem e estão ativos
    const activeGames = await this.prisma.game.findMany({
      where: {
        id: { in: uniqueGameIds },
        isActive: true,
        deletedAt: null,
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        slug: true,
        name: true,
        categoryLabel: true,
        mechanicType: true,
        _count: {
          select: {
            levels: { where: { isActive: true } },
          },
        },
      },
    });

    if (activeGames.length !== uniqueGameIds.length) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_OR_INACTIVE_GAMES',
        message:
          'Um ou mais jogos selecionados não existem ou estão inativos no catálogo oficial.',
      });
    }

    const professional = await this.ensureProfessionalProfile(actor);
    const activationMethod =
      input.activationMethod ?? (input.temporaryPassword ? 'TEMPORARY_PASSWORD' : 'INVITE');
    const useTemporaryPassword =
      activationMethod === 'TEMPORARY_PASSWORD' && Boolean(input.temporaryPassword);

    // 3. Provisiona credenciais no Firebase Auth apenas quando o modo é senha temporária
    const firebaseAccount = useTemporaryPassword
      ? await this.firebaseAdminService.createUser({
          email: normalizedEmail,
          password: input.temporaryPassword!,
          displayName: input.name,
          emailVerified: true,
        })
      : null;

    // 4. Persiste User + Patient + TherapeuticPlan + TherapeuticPlanGame atomicamente
    try {
      const birthDateUtc = parseDateOnlyToUtc(input.birthDate);
      const created = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            firebaseUid: firebaseAccount?.uid ?? null,
            name: input.name,
            email: normalizedEmail,
            emailVerified: useTemporaryPassword,
            role: 'PACIENTE',
            status: 'ACTIVE',
            mustChangePassword: useTemporaryPassword,
          },
          select: {
            id: true,
            email: true,
            lastLoginAt: true,
          },
        });

        const createdPatient = await tx.patient.create({
          data: {
            userId: createdUser.id,
            professionalId: professional.id,
            name: input.name,
            birthDate: birthDateUtc,
            ageGroup: input.ageGroup,
            activationStatus: useTemporaryPassword ? 'ACTIVE' : 'INVITE_PENDING',
            creationSource: 'PANEL',
          },
          select: {
            id: true,
            userId: true,
            name: true,
            birthDate: true,
            ageGroup: true,
            activationStatus: true,
            creationSource: true,
            createdAt: true,
          },
        });

        const createdPlan = await tx.therapeuticPlan.create({
          data: {
            patientId: createdPatient.id,
            professionalId: professional.id,
            startDate: new Date(),
            status: 'ACTIVE',
          },
          select: {
            id: true,
            status: true,
          },
        });

        await tx.therapeuticPlanGame.createMany({
          data: activeGames.map((game) => ({
            planId: createdPlan.id,
            gameId: game.id,
          })),
          skipDuplicates: true,
        });

        let createdWeeklyGoal: WeeklyGoalConfigRecord | null = null;
        if (input.weeklyGoal) {
          const isEnabled =
            input.weeklyGoal.daysOfWeek.length > 0 && Boolean(input.weeklyGoal.reminderTime);
          createdWeeklyGoal = await tx.patientWeeklyGoal.create({
            data: {
              patientId: createdPatient.id,
              daysOfWeek: input.weeklyGoal.daysOfWeek,
              reminderTime: isEnabled ? input.weeklyGoal.reminderTime : null,
              timezone: DEFAULT_WEEKLY_GOAL_TIMEZONE,
              isEnabled,
              patientNotificationsEnabled: true,
            },
            select: {
              daysOfWeek: true,
              reminderTime: true,
              timezone: true,
              isEnabled: true,
              patientNotificationsEnabled: true,
            },
          });
        }

        return {
          user: createdUser,
          patient: createdPatient,
          plan: createdPlan,
          weeklyGoal: createdWeeklyGoal,
        };
      });

      this.logger.log(
        {
          event: 'patient_created',
          professionalId: professional.id,
          patientId: created.patient.id,
          releasedGamesCount: activeGames.length,
        },
        'PatientsService',
      );

      const weeklyGoalProgress = this.weeklyGoalProgressService.buildProgressFromCompletedDates(
        created.weeklyGoal,
        [],
      );

      let latestInvite = null;
      if (!useTemporaryPassword && this.invitesService) {
        const sent = await this.invitesService.issueAndSendInvite({
          patientId: created.patient.id,
          patientName: created.patient.name,
          recipientEmail: normalizedEmail,
          professionalName: actor.name,
          sentByUserId: actor.id,
        });
        latestInvite = toLatestInviteSummary(sent.invite);
      }

      return {
        patient: {
          id: created.patient.id,
          userId: created.patient.userId,
          name: created.patient.name,
          email: created.user.email,
          birthDate: formatDateOnly(created.patient.birthDate),
          ageGroup: created.patient.ageGroup,
          activePlanId: created.plan.id,
          activePlanStatus: created.plan.status,
          lastLoginAt: created.user.lastLoginAt ? created.user.lastLoginAt.toISOString() : null,
          createdAt: created.patient.createdAt.toISOString(),
          activationStatus:
            created.patient.activationStatus ??
            (useTemporaryPassword ? 'ACTIVE' : 'INVITE_PENDING'),
          creationSource: created.patient.creationSource ?? 'PANEL',
          latestInvite,
          releasedGames: activeGames.map((game) => ({
            id: game.id,
            slug: game.slug,
            name: game.name,
            categoryLabel: game.categoryLabel,
            mechanicType: game.mechanicType,
            levelsCount: game._count.levels,
          })),
          weeklyGoal: weeklyGoalProgress,
        },
      };
    } catch (error) {
      // Compensação obrigatória para evitar conta órfã no Firebase Auth
      if (firebaseAccount) {
        await this.firebaseAdminService.deleteUser(firebaseAccount.uid);
      }

      if (isPrismaUniqueConstraintError(error)) {
        throw new ConflictException({
          statusCode: 409,
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'Já existe uma conta cadastrada com este e-mail.',
        });
      }

      throw error;
    }
  }

  async updatePatient(
    actor: CurrentAuthUser,
    patientId: string,
    input: UpdatePatientRequest,
  ): Promise<UpdatePatientResponse> {
    this.assertProfessional(actor, 'Apenas profissionais podem editar pacientes.');

    const professional = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (!professional) {
      throw new NotFoundException('Paciente não encontrado na sua carteira.');
    }

    const existingPatient = await this.prisma.patient.findFirst({
      where: {
        id: patientId,
        professionalId: professional.id,
        deletedAt: null,
      },
      select: {
        id: true,
        userId: true,
        user: { select: { email: true, lastLoginAt: true } },
        weeklyGoal: {
          select: {
            daysOfWeek: true,
            reminderTime: true,
            timezone: true,
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        },
        therapeuticPlans: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true },
        },
      },
    });

    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado na sua carteira.');
    }

    const uniqueGameIds = Array.from(new Set(input.gameIds));
    const activeGames = await this.prisma.game.findMany({
      where: {
        id: { in: uniqueGameIds },
        isActive: true,
        deletedAt: null,
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        slug: true,
        name: true,
        categoryLabel: true,
        mechanicType: true,
        _count: {
          select: {
            levels: { where: { isActive: true } },
          },
        },
      },
    });

    if (activeGames.length !== uniqueGameIds.length) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_OR_INACTIVE_GAMES',
        message:
          'Um ou mais jogos selecionados não existem ou estão inativos no catálogo oficial.',
      });
    }

    const birthDateUtc = parseDateOnlyToUtc(input.birthDate);
    const existingPlan = existingPatient.therapeuticPlans[0];

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existingPatient.userId },
        data: { name: input.name },
      });

      const updatedPatient = await tx.patient.update({
        where: { id: existingPatient.id },
        data: {
          name: input.name,
          birthDate: birthDateUtc,
          ageGroup: input.ageGroup,
        },
        select: {
          id: true,
          userId: true,
          name: true,
          birthDate: true,
          ageGroup: true,
          createdAt: true,
        },
      });

      let planId: string;
      let planStatus: 'ACTIVE' | 'PAUSED' | 'COMPLETED';

      if (existingPlan) {
        planId = existingPlan.id;
        planStatus = existingPlan.status;
        await tx.therapeuticPlanGame.deleteMany({
          where: { planId },
        });
      } else {
        const createdPlan = await tx.therapeuticPlan.create({
          data: {
            patientId: existingPatient.id,
            professionalId: professional.id,
            startDate: new Date(),
            status: 'ACTIVE',
          },
          select: { id: true, status: true },
        });
        planId = createdPlan.id;
        planStatus = createdPlan.status;
      }

      await tx.therapeuticPlanGame.createMany({
        data: activeGames.map((game) => ({
          planId,
          gameId: game.id,
        })),
        skipDuplicates: true,
      });

      let updatedWeeklyGoal: WeeklyGoalConfigRecord | null = existingPatient.weeklyGoal ?? null;
      if (input.weeklyGoal) {
        const isEnabled =
          input.weeklyGoal.daysOfWeek.length > 0 && Boolean(input.weeklyGoal.reminderTime);
        updatedWeeklyGoal = await tx.patientWeeklyGoal.upsert({
          where: { patientId: existingPatient.id },
          update: {
            daysOfWeek: input.weeklyGoal.daysOfWeek,
            reminderTime: isEnabled ? input.weeklyGoal.reminderTime : null,
            isEnabled,
          },
          create: {
            patientId: existingPatient.id,
            daysOfWeek: input.weeklyGoal.daysOfWeek,
            reminderTime: isEnabled ? input.weeklyGoal.reminderTime : null,
            timezone: DEFAULT_WEEKLY_GOAL_TIMEZONE,
            isEnabled,
            patientNotificationsEnabled: true,
          },
          select: {
            daysOfWeek: true,
            reminderTime: true,
            timezone: true,
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        });
      }

      return { patient: updatedPatient, planId, planStatus, weeklyGoal: updatedWeeklyGoal };
    });

    this.logger.log(
      {
        event: 'patient_updated',
        professionalId: professional.id,
        patientId: updated.patient.id,
        releasedGamesCount: activeGames.length,
      },
      'PatientsService',
    );

    const weeklyGoalProgress = await this.weeklyGoalProgressService.getProgressForPatient(
      updated.patient.id,
      updated.weeklyGoal,
    );

    return {
      patient: {
        id: updated.patient.id,
        userId: updated.patient.userId,
        name: updated.patient.name,
        email: existingPatient.user.email,
        birthDate: formatDateOnly(updated.patient.birthDate),
        ageGroup: updated.patient.ageGroup,
        activePlanId: updated.planId,
        activePlanStatus: updated.planStatus,
        lastLoginAt: existingPatient.user.lastLoginAt
          ? existingPatient.user.lastLoginAt.toISOString()
          : null,
        createdAt: updated.patient.createdAt.toISOString(),
        activationStatus: 'ACTIVE',
        creationSource: 'PANEL',
        latestInvite: null,
        releasedGames: activeGames.map((game) => ({
          id: game.id,
          slug: game.slug,
          name: game.name,
          categoryLabel: game.categoryLabel,
          mechanicType: game.mechanicType,
          levelsCount: game._count.levels,
        })),
        weeklyGoal: weeklyGoalProgress,
      },
    };
  }

  async deletePatient(actor: CurrentAuthUser, patientId: string): Promise<void> {
    this.assertProfessional(actor, 'Apenas profissionais podem excluir pacientes.');

    const professional = await this.prisma.professional.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (!professional) {
      throw new NotFoundException('Paciente não encontrado na sua carteira.');
    }

    const existingPatient = await this.prisma.patient.findFirst({
      where: {
        id: patientId,
        professionalId: professional.id,
        deletedAt: null,
      },
      select: { id: true, userId: true },
    });

    if (!existingPatient) {
      throw new NotFoundException('Paciente não encontrado na sua carteira.');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.therapeuticPlan.updateMany({
        where: { patientId: existingPatient.id, deletedAt: null },
        data: { deletedAt: now },
      });

      await tx.patient.update({
        where: { id: existingPatient.id },
        data: { deletedAt: now },
      });

      await tx.user.update({
        where: { id: existingPatient.userId },
        data: { status: 'INACTIVE', deletedAt: now },
      });
    });

    this.logger.log(
      {
        event: 'patient_deleted',
        professionalId: professional.id,
        patientId: existingPatient.id,
      },
      'PatientsService',
    );
  }
}

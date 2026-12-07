import { ForbiddenException, Injectable } from '@nestjs/common';
import type { ClinicalPatientsContextResponse } from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async listContextOptions(actor: CurrentAuthUser): Promise<ClinicalPatientsContextResponse> {
    if (actor.role !== 'PROFISSIONAL') {
      throw new ForbiddenException('Apenas profissionais podem listar pacientes para atendimento.');
    }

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
}

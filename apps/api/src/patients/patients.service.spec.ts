import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import type { FirebaseAdminService } from '../auth/firebase-admin.service';
import type { PrismaService } from '../prisma/prisma.service';
import { PatientsService } from './patients.service';

const PROFESSIONAL_ACTOR: CurrentAuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  firebaseUid: 'fb-pro-1',
  email: 'fono@fonogames.com',
  name: 'Dra. Marina',
  role: 'PROFISSIONAL',
  status: 'ACTIVE',
  emailVerified: true,
  mustChangePassword: false,
  mfaRequired: true,
  mfaEnabled: true,
  mfaVerifiedForCurrentLogin: true,
  firebaseAuthTime: 1700000000,
  nextStep: 'READY',
  lastLoginAt: null,
};

const PACIENTE_ACTOR: CurrentAuthUser = {
  ...PROFESSIONAL_ACTOR,
  id: '22222222-2222-4222-8222-222222222222',
  role: 'PACIENTE',
  mfaRequired: false,
};

const AUTONOMO_ACTOR: CurrentAuthUser = {
  ...PROFESSIONAL_ACTOR,
  id: '88888888-8888-4888-8888-888888888888',
  role: 'AUTONOMO',
  mfaRequired: false,
};

const REAL_GAME_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('PatientsService', () => {
  it('bloqueia acesso de perfil não autorizado ao listar ou cadastrar pacientes', async () => {
    const prisma = {} as unknown as PrismaService;
    const firebaseAdmin = {} as unknown as FirebaseAdminService;
    const service = new PatientsService(prisma, firebaseAdmin);

    await expect(service.listPatients(PACIENTE_ACTOR)).rejects.toThrow(ForbiddenException);
    await expect(
      service.createPatient(PACIENTE_ACTOR, {
        name: 'Pedro Henrique',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        email: 'pedro@paciente.fonogames.com',
        temporaryPassword: 'Fono@1234',
        gameIds: [REAL_GAME_ID],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('permite que usuário AUTONOMO liste pacientes retornando vazio quando ainda não possui perfil profissional', async () => {
    const prisma = {
      professional: { findFirst: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const firebaseAdmin = {} as unknown as FirebaseAdminService;
    const service = new PatientsService(prisma, firebaseAdmin);

    const response = await service.listPatients(AUTONOMO_ACTOR);
    expect(response).toEqual({ items: [] });
  });

  it('rejeita cadastro quando um ou mais jogos não existem ou estão inativos sem criar usuário no Firebase', async () => {
    const createUserMock = jest.fn();
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      game: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;
    const firebaseAdmin = {
      createUser: createUserMock,
      deleteUser: jest.fn(),
    } as unknown as FirebaseAdminService;

    const service = new PatientsService(prisma, firebaseAdmin);

    await expect(
      service.createPatient(PROFESSIONAL_ACTOR, {
        name: 'Pedro Henrique',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        email: 'pedro@paciente.fonogames.com',
        temporaryPassword: 'Fono@1234',
        gameIds: [REAL_GAME_ID],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(createUserMock).not.toHaveBeenCalled();
  });

  it('rejeita cadastro com e-mail duplicado no banco com 409 Conflict', async () => {
    const createUserMock = jest.fn();
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: 'existing-user-id' }) },
    } as unknown as PrismaService;
    const firebaseAdmin = {
      createUser: createUserMock,
      deleteUser: jest.fn(),
    } as unknown as FirebaseAdminService;

    const service = new PatientsService(prisma, firebaseAdmin);

    await expect(
      service.createPatient(PROFESSIONAL_ACTOR, {
        name: 'Pedro Henrique',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        email: 'pedro@paciente.fonogames.com',
        temporaryPassword: 'Fono@1234',
        gameIds: [REAL_GAME_ID],
      }),
    ).rejects.toThrow(ConflictException);

    expect(createUserMock).not.toHaveBeenCalled();
  });

  it('cria paciente com conta Firebase, User PACIENTE (mustChangePassword=true), plano ACTIVE e jogos reais liberados', async () => {
    const txUserCreate = jest.fn().mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      email: 'pedro@paciente.fonogames.com',
      lastLoginAt: null,
    });
    const txPatientCreate = jest.fn().mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      userId: '33333333-3333-4333-8333-333333333333',
      name: 'Pedro Henrique',
      birthDate: new Date(Date.UTC(2019, 4, 15)),
      ageGroup: 'Escolar (6-9)',
      createdAt: new Date('2026-12-22T14:00:00.000Z'),
    });
    const txPlanCreate = jest.fn().mockResolvedValue({
      id: '66666666-6666-4666-8666-666666666666',
      status: 'ACTIVE',
    });
    const txPlanGamesCreateMany = jest.fn().mockResolvedValue({ count: 1 });

    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      game: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            categoryLabel: 'Discriminação Auditiva',
            mechanicType: 'ASSOCIACAO',
            _count: { levels: 3 },
          },
        ]),
      },
      professional: {
        findFirst: jest.fn().mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777' }),
      },
      $transaction: jest
        .fn()
        .mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            user: { create: txUserCreate },
            patient: { create: txPatientCreate },
            therapeuticPlan: { create: txPlanCreate },
            therapeuticPlanGame: { createMany: txPlanGamesCreateMany },
          }),
        ),
    } as unknown as PrismaService;

    const firebaseAdmin = {
      createUser: jest.fn().mockResolvedValue({ uid: 'fb-patient-1' }),
      deleteUser: jest.fn(),
    } as unknown as FirebaseAdminService;

    const service = new PatientsService(prisma, firebaseAdmin);

    const response = await service.createPatient(PROFESSIONAL_ACTOR, {
      name: 'Pedro Henrique',
      birthDate: '2019-05-15',
      ageGroup: 'Escolar (6-9)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'Fono@1234',
      gameIds: [REAL_GAME_ID],
    });

    expect(response.patient.id).toBe('44444444-4444-4444-8444-444444444444');
    expect(response.patient.activePlanStatus).toBe('ACTIVE');
    expect(response.patient.releasedGames).toHaveLength(1);
    expect(response.patient.releasedGames[0]?.slug).toBe('associacao-som-imagem');
    expect(txUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: 'PACIENTE',
          emailVerified: true,
          mustChangePassword: true,
          firebaseUid: 'fb-patient-1',
        }),
      }),
    );
  });

  it('executa compensação deleteUser no Firebase se a transação no PostgreSQL falhar', async () => {
    const deleteUserMock = jest.fn().mockResolvedValue(undefined);
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      game: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            categoryLabel: 'Discriminação Auditiva',
            mechanicType: 'ASSOCIACAO',
            _count: { levels: 3 },
          },
        ]),
      },
      professional: {
        findFirst: jest.fn().mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777' }),
      },
      $transaction: jest.fn().mockRejectedValue(new Error('DB connection lost')),
    } as unknown as PrismaService;

    const firebaseAdmin = {
      createUser: jest.fn().mockResolvedValue({ uid: 'fb-orphan-uid' }),
      deleteUser: deleteUserMock,
    } as unknown as FirebaseAdminService;

    const service = new PatientsService(prisma, firebaseAdmin);

    await expect(
      service.createPatient(PROFESSIONAL_ACTOR, {
        name: 'Pedro Henrique',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        email: 'pedro@paciente.fonogames.com',
        temporaryPassword: 'Fono@1234',
        gameIds: [REAL_GAME_ID],
      }),
    ).rejects.toThrow('DB connection lost');

    expect(deleteUserMock).toHaveBeenCalledWith('fb-orphan-uid');
  });

  it('atualiza dados e jogos liberados de um paciente da carteira', async () => {
    const txUserUpdate = jest.fn().mockResolvedValue({});
    const txPatientUpdate = jest.fn().mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      userId: '33333333-3333-4333-8333-333333333333',
      name: 'Pedro Atualizado',
      birthDate: new Date(Date.UTC(2019, 4, 15)),
      ageGroup: 'Escolar (6-9)',
      createdAt: new Date('2026-12-22T14:00:00.000Z'),
    });
    const txPlanGamesDeleteMany = jest.fn().mockResolvedValue({ count: 1 });
    const txPlanGamesCreateMany = jest.fn().mockResolvedValue({ count: 1 });
    const txWeeklyGoalUpsert = jest.fn().mockResolvedValue({
      daysOfWeek: [1, 3, 5],
      reminderTime: '18:00',
      timezone: 'America/Sao_Paulo',
      isEnabled: true,
      patientNotificationsEnabled: true,
    });

    const prisma = {
      professional: {
        findFirst: jest.fn().mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777' }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue({
          id: '44444444-4444-4444-8444-444444444444',
          userId: '33333333-3333-4333-8333-333333333333',
          user: { email: 'pedro@paciente.fonogames.com', lastLoginAt: null },
          weeklyGoal: null,
          therapeuticPlans: [{ id: '66666666-6666-4666-8666-666666666666', status: 'ACTIVE' }],
        }),
      },
      game: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            categoryLabel: 'Discriminação Auditiva',
            mechanicType: 'ASSOCIACAO',
            _count: { levels: 3 },
          },
        ]),
      },
      gameSession: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      $transaction: jest
        .fn()
        .mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            user: { update: txUserUpdate },
            patient: { update: txPatientUpdate },
            therapeuticPlanGame: {
              deleteMany: txPlanGamesDeleteMany,
              createMany: txPlanGamesCreateMany,
            },
            patientWeeklyGoal: {
              upsert: txWeeklyGoalUpsert,
            },
          }),
        ),
    } as unknown as PrismaService;

    const service = new PatientsService(prisma, {} as FirebaseAdminService);
    const result = await service.updatePatient(
      AUTONOMO_ACTOR,
      '44444444-4444-4444-8444-444444444444',
      {
        name: 'Pedro Atualizado',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        gameIds: [REAL_GAME_ID],
        weeklyGoal: {
          daysOfWeek: [1, 3, 5],
          reminderTime: '18:00',
        },
      },
    );

    expect(result.patient.name).toBe('Pedro Atualizado');
    expect(result.patient.weeklyGoal.targetDaysPerWeek).toBe(3);
    expect(result.patient.weeklyGoal.reminderTime).toBe('18:00');
    expect(txWeeklyGoalUpsert).toHaveBeenCalled();
    expect(txUserUpdate).toHaveBeenCalled();
    expect(txPlanGamesDeleteMany).toHaveBeenCalledWith({
      where: { planId: '66666666-6666-4666-8666-666666666666' },
    });
    expect(txPlanGamesCreateMany).toHaveBeenCalled();
  });

  it('realiza soft-delete do paciente e inativa o usuário associado', async () => {
    const txPlanUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const txPatientUpdate = jest.fn().mockResolvedValue({});
    const txUserUpdate = jest.fn().mockResolvedValue({});

    const prisma = {
      professional: {
        findFirst: jest.fn().mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777' }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue({
          id: '44444444-4444-4444-8444-444444444444',
          userId: '33333333-3333-4333-8333-333333333333',
        }),
      },
      $transaction: jest
        .fn()
        .mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            therapeuticPlan: { updateMany: txPlanUpdateMany },
            patient: { update: txPatientUpdate },
            user: { update: txUserUpdate },
          }),
        ),
    } as unknown as PrismaService;

    const service = new PatientsService(prisma, {} as FirebaseAdminService);
    await service.deletePatient(AUTONOMO_ACTOR, '44444444-4444-4444-8444-444444444444');

    expect(txPlanUpdateMany).toHaveBeenCalled();
    expect(txPatientUpdate).toHaveBeenCalled();
    expect(txUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: '33333333-3333-4333-8333-333333333333' },
        data: expect.objectContaining({ status: 'INACTIVE' }),
      }),
    );
  });

  it('lança NotFoundException ao tentar excluir paciente fora da carteira', async () => {
    const prisma = {
      professional: {
        findFirst: jest.fn().mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777' }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new PatientsService(prisma, {} as FirebaseAdminService);
    await expect(
      service.deletePatient(AUTONOMO_ACTOR, '99999999-9999-4999-8999-999999999999'),
    ).rejects.toThrow(NotFoundException);
  });
});

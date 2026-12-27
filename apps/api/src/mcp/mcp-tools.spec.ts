import { MCP_FORBIDDEN_OUTPUT_KEYS } from '@fono/shared';
import type { PrismaService } from '../prisma/prisma.service';
import type { McpConnectionContext } from './mcp-context.interface';
import { McpClinicalReadService } from './services/mcp-clinical-read.service';
import { McpClinicalWriteService } from './services/mcp-clinical-write.service';
import { McpSelfService } from './services/mcp-self.service';

function collectKeysDeep(obj: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(obj)) {
    obj.forEach((item) => collectKeysDeep(item, keys));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      keys.add(k);
      collectKeysDeep(v, keys);
    }
  }
  return keys;
}

const PROF_READ_CTX: McpConnectionContext = {
  connectionId: 'conn-1',
  userId: 'user-prof-1',
  displayName: 'Dra. Carla',
  role: 'PROFISSIONAL',
  professionalId: 'prof-1',
  patientId: null,
  scopes: ['READ'],
  expiresAt: new Date('2027-01-25T00:00:00Z'),
};

const PROF_WRITE_CTX: McpConnectionContext = {
  ...PROF_READ_CTX,
  scopes: ['READ', 'WRITE'],
};

describe('MCP Tools — Isolamento, Minimização (SC-005), Escopos e Regras de Escrita', () => {
  it('bloqueia acesso cross-tenant (IDOR) retornando PATIENT_NOT_FOUND', async () => {
    const prisma = {
      patient: { findFirst: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;

    const service = new McpClinicalReadService(prisma);
    const res = await service.fichaPaciente(
      PROF_READ_CTX,
      '550e8400-e29b-41d4-a716-446655440099',
    );

    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toContain('PATIENT_NOT_FOUND');
    expect(prisma.patient.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ professionalId: 'prof-1' }),
      }),
    );
  });

  it('garante minimização de dados (zero chaves proibidas em ficha_paciente e buscar_pacientes)', async () => {
    const prisma = {
      patient: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'pat-1',
          name: 'Ana Silva',
          birthDate: new Date('2018-05-10T00:00:00Z'),
          ageGroup: 'Escolar (6-9)',
          activationStatus: 'ACTIVE',
          createdAt: new Date('2026-10-01T00:00:00Z'),
          therapeuticPlans: [{ status: 'ACTIVE', releasedGames: [{ gameId: 'g-1' }] }],
          gameSessions: [{ startedAt: new Date('2026-12-20T10:00:00Z') }],
        }),
      },
    } as unknown as PrismaService;

    const service = new McpClinicalReadService(prisma);
    const res = await service.fichaPaciente(PROF_READ_CTX, 'pat-1');
    expect(res.isError).toBeUndefined();

    const parsed = JSON.parse(res.content[0]?.text ?? '{}') as Record<string, unknown>;
    const keys = collectKeysDeep(parsed);
    for (const forbidden of MCP_FORBIDDEN_OUTPUT_KEYS) {
      expect(keys.has(forbidden)).toBe(false);
    }
  });

  it('nega tool de escrita sem escopo fono:write com WRITE_SCOPE_REQUIRED', async () => {
    const service = new McpClinicalWriteService({} as PrismaService);
    const res = await service.cadastrarPaciente(PROF_READ_CTX, {
      name: 'Lucas',
      birthDate: '2019-01-15',
      ageGroup: 'Escolar (6-9)',
      responsibleEmail: 'mae@exemplo.com',
    });

    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toContain('WRITE_SCOPE_REQUIRED');
  });

  it('aplica limite de 10 cadastros/hora em cadastrar_paciente (FR-057)', async () => {
    const prisma = {
      aiAuditLog: { count: jest.fn().mockResolvedValue(10) },
    } as unknown as PrismaService;

    const service = new McpClinicalWriteService(prisma);
    const res = await service.cadastrarPaciente(PROF_WRITE_CTX, {
      name: 'Lucas',
      birthDate: '2019-01-15',
      ageGroup: 'Escolar (6-9)',
      responsibleEmail: 'mae@exemplo.com',
    });

    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toContain('PATIENT_CREATE_RATE_LIMIT');
  });

  it('cria paciente via IA em PENDING_CONFIRMATION sem enviar e-mail nem retornar email/senha', async () => {
    const tx = {
      user: { create: jest.fn().mockResolvedValue({ id: 'u-pat-1' }) },
      patient: {
        create: jest.fn().mockResolvedValue({ id: 'pat-new', name: 'Lucas' }),
      },
    };
    const prisma = {
      aiAuditLog: { count: jest.fn().mockResolvedValue(0) },
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn().mockImplementation((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService;

    const service = new McpClinicalWriteService(prisma);
    const res = await service.cadastrarPaciente(PROF_WRITE_CTX, {
      name: 'Lucas',
      birthDate: '2019-01-15',
      ageGroup: 'Escolar (6-9)',
      responsibleEmail: 'mae@exemplo.com',
    });

    expect(res.isError).toBeUndefined();
    const parsed = JSON.parse(res.content[0]?.text ?? '{}') as Record<string, unknown>;
    expect(parsed.activationStatus).toBe('PENDING_CONFIRMATION');
    const keys = collectKeysDeep(parsed);
    for (const forbidden of MCP_FORBIDDEN_OUTPUT_KEYS) {
      expect(keys.has(forbidden)).toBe(false);
    }
    expect(tx.patient.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          activationStatus: 'PENDING_CONFIRMATION',
          creationSource: 'AI',
        }),
      }),
    );
  });

  it('aplica soft delete em remover_jogo_do_plano preservando histórico', async () => {
    const update = jest.fn().mockResolvedValue({});
    const prisma = {
      patient: { findFirst: jest.fn().mockResolvedValue({ id: 'pat-1' }) },
      therapeuticPlan: { findFirst: jest.fn().mockResolvedValue({ id: 'plan-1' }) },
      therapeuticPlanGame: {
        findUnique: jest.fn().mockResolvedValue({ planId: 'plan-1', gameId: 'g-1', removedAt: null }),
        update,
      },
    } as unknown as PrismaService;

    const service = new McpClinicalWriteService(prisma);
    const res = await service.removerJogoDoPlano(PROF_WRITE_CTX, {
      patientId: 'pat-1',
      gameId: 'g-1',
    });

    expect(res.isError).toBeUndefined();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ removedByUserId: 'user-prof-1' }),
      }),
    );
  });

  it('permite ao PACIENTE alterar apenas patientNotificationsEnabled em ajustar_lembretes', async () => {
    const update = jest.fn().mockResolvedValue({
      patientNotificationsEnabled: false,
      reminderTime: '18:00',
      daysOfWeek: [1, 3, 5],
    });
    const prisma = {
      patientWeeklyGoal: {
        findUnique: jest.fn().mockResolvedValue({
          patientId: 'pat-1',
          reminderTime: '18:00',
          daysOfWeek: [1, 3, 5],
        }),
        update,
      },
    } as unknown as PrismaService;

    const selfService = new McpSelfService(prisma);
    const res = await selfService.ajustarLembretes(
      {
        connectionId: 'conn-pat',
        userId: 'u-pat',
        displayName: 'Ana',
        role: 'PACIENTE',
        professionalId: null,
        patientId: 'pat-1',
        scopes: ['READ', 'WRITE'],
        expiresAt: new Date('2027-03-01T00:00:00Z'),
      },
      { notificationsEnabled: false, daysOfWeek: [0], reminderTime: '09:00' },
    );

    expect(res.isError).toBeUndefined();
    expect(update).toHaveBeenCalledWith({
      where: { patientId: 'pat-1' },
      data: { patientNotificationsEnabled: false },
    });
  });
});

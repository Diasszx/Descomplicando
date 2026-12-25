import { Injectable } from '@nestjs/common';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z, type ZodRawShape } from 'zod';
import {
  McpAdesaoMetaSemanalInputSchema,
  McpAjustarLembretesInputSchema,
  McpAtualizarPacienteInputSchema,
  McpBuscarPacientesInputSchema,
  McpCadastrarPacienteInputSchema,
  McpComparativoCarteiraInputSchema,
  McpConfigurarMetaSemanalInputSchema,
  McpDetalharJogoInputSchema,
  McpHistoricoSessoesPacienteInputSchema,
  McpListarJogosInputSchema,
  McpMetricasDesempenhoPacienteInputSchema,
  McpMeuHistoricoInputSchema,
  McpMeuProgressoInputSchema,
  McpPatientIdInputSchema,
  McpPrescreverJogoInputSchema,
  McpRemoverJogoDoPlanoInputSchema,
  McpResumoEvolucaoPacienteInputSchema,
  McpSalvarPlanoTerapeuticoInputSchema,
} from '@fono/shared';
import { scopesToStrings } from '../oauth/pkce.util';
import { McpAuditService } from './mcp-audit.service';
import {
  mcpErr,
  mcpOk,
  type McpConnectionContext,
  type McpToolExecutionResult,
} from './mcp-context.interface';
import { McpClinicalReadService } from './services/mcp-clinical-read.service';
import { McpClinicalWriteService } from './services/mcp-clinical-write.service';
import { McpSelfService } from './services/mcp-self.service';

function extractPatientIdFromResult(result: McpToolExecutionResult): string | null {
  if (result.isError) return null;
  try {
    const parsed = JSON.parse(result.content[0]?.text ?? '{}') as Record<string, unknown>;
    return typeof parsed.patientId === 'string' ? parsed.patientId : null;
  } catch {
    return null;
  }
}

function registerToolSafe(
  server: McpServer,
  name: string,
  description: string,
  shape: ZodRawShape,
  handler: (args: Record<string, unknown>) => Promise<McpToolExecutionResult>,
): void {
  const register = server.tool.bind(server) as (
    n: string,
    d: string,
    s: ZodRawShape,
    cb: (args: Record<string, unknown>) => Promise<McpToolExecutionResult>,
  ) => void;
  register(name, description, shape, handler);
}

@Injectable()
export class McpServerFactory {
  constructor(
    private readonly audit: McpAuditService,
    private readonly clinicalRead: McpClinicalReadService,
    private readonly clinicalWrite: McpClinicalWriteService,
    private readonly selfService: McpSelfService,
  ) {}

  createForContext(ctx: McpConnectionContext): McpServer {
    const server = new McpServer({
      name: 'fonogames-mcp',
      version: '1.0.0',
    });

    // --- Grupo 1: Comuns (todos os perfis) ---
    registerToolSafe(server, 
      'meu_perfil',
      'Retorna nome, perfil e permissões da conexão atual. / Returns display name, role and granted scopes of the current connection.',
      {},
      async () =>
        this.audit.wrapTool(ctx, 'meu_perfil', 'READ', {}, () => null, async () =>
          mcpOk({
            displayName: ctx.displayName,
            role: ctx.role,
            grantedScopes: scopesToStrings(ctx.scopes),
            connectionExpiresAt: ctx.expiresAt.toISOString(),
          }),
        ),
    );

    registerToolSafe(server, 
      'listar_jogos',
      'Lista jogos ativos do catálogo (para pacientes, apenas os liberados no plano). / Lists active games in catalog (for patients, only games released in their plan).',
      {
        areaId: z.string().uuid().optional(),
        skillId: z.string().uuid().optional(),
        mechanicType: z.enum(['ASSOCIACAO', 'MEMORIA', 'SEQUENCIA']).optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(50).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(ctx, 'listar_jogos', 'READ', rawArgs, () => null, async () => {
          const parsed = McpListarJogosInputSchema.safeParse(rawArgs);
          if (!parsed.success) {
            return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
          }
          return this.clinicalRead.listarJogos(ctx, parsed.data);
        }),
    );

    registerToolSafe(server, 
      'detalhar_jogo',
      'Retorna descrição, habilidades, objetivos terapêuticos e níveis de um jogo. / Returns game description, skills, therapeutic objectives and levels.',
      {
        slugOrId: z.string().min(1).max(120),
      },
      async (rawArgs) =>
        this.audit.wrapTool(ctx, 'detalhar_jogo', 'READ', rawArgs, () => null, async () => {
          const parsed = McpDetalharJogoInputSchema.safeParse(rawArgs);
          if (!parsed.success) {
            return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
          }
          return this.clinicalRead.detalharJogo(ctx, parsed.data);
        }),
    );

    registerToolSafe(server, 
      'listar_areas_terapeuticas',
      'Lista áreas terapêuticas, habilidades e objetivos ativos. / Lists active therapeutic areas, skills and objectives.',
      {},
      async () =>
        this.audit.wrapTool(
          ctx,
          'listar_areas_terapeuticas',
          'READ',
          {},
          () => null,
          async () => this.clinicalRead.listarAreasTerapeuticas(),
        ),
    );

    // --- Grupos 2, 3 e 4: Exclusivos para PROFISSIONAL ---
    if (ctx.role === 'PROFISSIONAL') {
      this.registerProfessionalTools(server, ctx);
    }

    // --- Grupo 5: Exclusivos para PACIENTE e AUTONOMO ---
    if (ctx.role === 'PACIENTE' || ctx.role === 'AUTONOMO') {
      this.registerSelfTools(server, ctx);
    }

    return server;
  }

  private registerProfessionalTools(server: McpServer, ctx: McpConnectionContext): void {
    registerToolSafe(server, 
      'buscar_pacientes',
      'Lista ou busca pacientes ativos da carteira do profissional. / Lists or searches active patients in the professional caseload.',
      {
        query: z.string().max(120).optional(),
        activationStatus: z
          .enum(['PENDING_CONFIRMATION', 'INVITE_PENDING', 'ACTIVE'])
          .optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(50).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(ctx, 'buscar_pacientes', 'READ', rawArgs, () => null, async () => {
          const parsed = McpBuscarPacientesInputSchema.safeParse(rawArgs);
          if (!parsed.success) {
            return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
          }
          return this.clinicalRead.buscarPacientes(ctx, parsed.data);
        }),
    );

    registerToolSafe(server, 
      'ficha_paciente',
      'Retorna ficha resumida de um paciente da carteira (sem dados sensíveis de contato). / Returns summarized patient profile from caseload (minimized data).',
      { patientId: z.string().uuid() },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'ficha_paciente',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpPatientIdInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', 'patientId inválido.');
            }
            return this.clinicalRead.fichaPaciente(ctx, parsed.data.patientId);
          },
        ),
    );

    registerToolSafe(server, 
      'plano_terapeutico_paciente',
      'Retorna o plano terapêutico ativo e jogos prescritos de um paciente. / Returns active therapeutic plan and prescribed games for a patient.',
      { patientId: z.string().uuid() },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'plano_terapeutico_paciente',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpPatientIdInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', 'patientId inválido.');
            }
            return this.clinicalRead.planoTerapeuticoPaciente(ctx, parsed.data.patientId);
          },
        ),
    );

    registerToolSafe(server, 
      'historico_sessoes_paciente',
      'Retorna histórico paginado de sessões de jogos de um paciente. / Returns paginated game session history for a patient.',
      {
        patientId: z.string().uuid(),
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
        gameId: z.string().uuid().optional(),
        origin: z
          .enum(['CLINICA_PRESENCIAL', 'CASA_REMOTO', 'TESTE_PROFISSIONAL_AUTONOMO'])
          .optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(50).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'historico_sessoes_paciente',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpHistoricoSessoesPacienteInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalRead.historicoSessoesPaciente(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'metricas_desempenho_paciente',
      'Consolida métricas de acerto, tempo de reação e tendência por jogo. / Aggregates accuracy, reaction time and trend metrics per game.',
      {
        patientId: z.string().uuid(),
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
        gameId: z.string().uuid().optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'metricas_desempenho_paciente',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpMetricasDesempenhoPacienteInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalRead.metricasDesempenhoPaciente(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'adesao_meta_semanal',
      'Consulta adesão à meta semanal de um paciente ou da carteira inteira. / Checks weekly goal adherence for a patient or entire caseload.',
      {
        patientId: z.string().uuid().optional(),
        weeks: z.number().int().min(1).max(12).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'adesao_meta_semanal',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpAdesaoMetaSemanalInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalRead.adesaoMetaSemanal(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'resumo_evolucao_paciente',
      'Gera resumo estruturado de evolução clínica de um paciente no período. / Generates structured clinical evolution summary for a patient in a period.',
      {
        patientId: z.string().uuid(),
        fromDate: z.string(),
        toDate: z.string(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'resumo_evolucao_paciente',
          'READ',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpResumoEvolucaoPacienteInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalRead.resumoEvolucaoPaciente(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'comparativo_carteira',
      'Compara adesão, sessões e acertos entre pacientes da carteira no período. / Compares adherence, sessions and accuracy across caseload patients.',
      {
        fromDate: z.string(),
        toDate: z.string(),
        sortBy: z.enum(['adherence', 'accuracy', 'sessions']).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'comparativo_carteira',
          'READ',
          rawArgs,
          () => null,
          async () => {
            const parsed = McpComparativoCarteiraInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalRead.comparativoCarteira(ctx, parsed.data);
          },
        ),
    );

    // --- Escrita (exige fono:write) ---
    registerToolSafe(server, 
      'cadastrar_paciente',
      'Cadastra novo paciente na carteira em status "aguardando ativação" (não envia e-mail automaticamente; exige confirmação humana no painel). / Creates a new patient in PENDING_CONFIRMATION status (no e-mail sent until human confirmation).',
      {
        name: z.string().min(2).max(120),
        birthDate: z.string(),
        ageGroup: z.enum([
          'Infantil I (3-5)',
          'Escolar (6-9)',
          'Juvenil (10-14)',
          'Adolescente/Adulto (15+)',
        ]),
        responsibleEmail: z.string().email(),
        gameIds: z.array(z.string().uuid()).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'cadastrar_paciente',
          'WRITE',
          rawArgs,
          (_a, res) => extractPatientIdFromResult(res),
          async () => {
            const parsed = McpCadastrarPacienteInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.cadastrarPaciente(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'atualizar_paciente',
      'Atualiza nome, data de nascimento ou faixa etária de um paciente da carteira. / Updates name, birth date or age group of a caseload patient.',
      {
        patientId: z.string().uuid(),
        name: z.string().min(2).max(120).optional(),
        birthDate: z.string().optional(),
        ageGroup: z
          .enum([
            'Infantil I (3-5)',
            'Escolar (6-9)',
            'Juvenil (10-14)',
            'Adolescente/Adulto (15+)',
          ])
          .optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'atualizar_paciente',
          'WRITE',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpAtualizarPacienteInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.atualizarPaciente(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'salvar_plano_terapeutico',
      'Cria ou atualiza o status e data de início do plano terapêutico do paciente. / Creates or updates status and start date of a patient therapeutic plan.',
      {
        patientId: z.string().uuid(),
        startDate: z.string().optional(),
        status: z.enum(['ACTIVE', 'PAUSED', 'COMPLETED']),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'salvar_plano_terapeutico',
          'WRITE',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpSalvarPlanoTerapeuticoInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.salvarPlanoTerapeutico(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'prescrever_jogo',
      'Libera um jogo (e nível inicial opcional) no plano terapêutico do paciente. / Prescribes a game (and optional starting level) to a patient plan.',
      {
        patientId: z.string().uuid(),
        gameId: z.string().uuid(),
        releasedLevelNumber: z.number().int().min(1).max(20).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'prescrever_jogo',
          'WRITE',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpPrescreverJogoInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.prescreverJogo(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'remover_jogo_do_plano',
      'Remove logicamente (soft delete) um jogo do plano do paciente preservando o histórico clínico. / Soft-removes a game from a patient plan while preserving clinical history.',
      {
        patientId: z.string().uuid(),
        gameId: z.string().uuid(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'remover_jogo_do_plano',
          'WRITE',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpRemoverJogoDoPlanoInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.removerJogoDoPlano(ctx, parsed.data);
          },
        ),
    );

    registerToolSafe(server, 
      'configurar_meta_semanal',
      'Configura dias da semana, horário e ativação da meta semanal do paciente. / Configures weekly goal days, reminder time and enabled flag for a patient.',
      {
        patientId: z.string().uuid(),
        daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7),
        reminderTime: z.string().nullable().optional(),
        timezone: z.string().optional(),
        isEnabled: z.boolean(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'configurar_meta_semanal',
          'WRITE',
          rawArgs,
          (a) => (typeof a.patientId === 'string' ? a.patientId : null),
          async () => {
            const parsed = McpConfigurarMetaSemanalInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.clinicalWrite.configurarMetaSemanal(ctx, parsed.data);
          },
        ),
    );
  }

  private registerSelfTools(server: McpServer, ctx: McpConnectionContext): void {
    registerToolSafe(server, 
      'meu_historico',
      'Retorna meu histórico pessoal de sessões de jogos. / Returns my personal game session history.',
      {
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
        gameId: z.string().uuid().optional(),
        page: z.number().int().min(1).optional(),
        pageSize: z.number().int().min(1).max(50).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(ctx, 'meu_historico', 'READ', rawArgs, () => ctx.patientId, async () => {
          const parsed = McpMeuHistoricoInputSchema.safeParse(rawArgs);
          if (!parsed.success) {
            return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
          }
          return this.selfService.meuHistorico(ctx, parsed.data);
        }),
    );

    registerToolSafe(server, 
      'meu_progresso',
      'Retorna meu desempenho consolidado e o status da minha meta semanal. / Returns my consolidated performance and weekly goal progress.',
      {
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(ctx, 'meu_progresso', 'READ', rawArgs, () => ctx.patientId, async () => {
          const parsed = McpMeuProgressoInputSchema.safeParse(rawArgs);
          if (!parsed.success) {
            return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
          }
          return this.selfService.meuProgresso(ctx, parsed.data);
        }),
    );

    registerToolSafe(server, 
      'ajustar_lembretes',
      'Ajusta minhas preferências de lembrete (requer permissão de Escrita). / Adjusts my reminder preferences (requires Write scope).',
      {
        notificationsEnabled: z.boolean(),
        reminderTime: z.string().nullable().optional(),
        daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
      },
      async (rawArgs) =>
        this.audit.wrapTool(
          ctx,
          'ajustar_lembretes',
          'WRITE',
          rawArgs,
          () => ctx.patientId,
          async () => {
            const parsed = McpAjustarLembretesInputSchema.safeParse(rawArgs);
            if (!parsed.success) {
              return mcpErr('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Parâmetros inválidos.');
            }
            return this.selfService.ajustarLembretes(ctx, parsed.data);
          },
        ),
    );
  }
}

import { describe, expect, it } from 'vitest';
import {
  assertMaxDateRangeDays,
  McpHistoricoSessoesPacienteInputSchema,
  McpResumoEvolucaoPacienteInputSchema,
} from './mcp.schema';

describe('MCP schemas', () => {
  it('rejeita janelas maiores que 366 dias ou invertidas', () => {
    expect(assertMaxDateRangeDays('2026-01-01', '2026-12-31')).toBe(true);
    expect(assertMaxDateRangeDays('2025-01-01', '2026-06-01')).toBe(false);
    expect(assertMaxDateRangeDays('2026-06-01', '2026-01-01')).toBe(false);
  });

  it('aplica paginação padrão em historico_sessoes_paciente', () => {
    const parsed = McpHistoricoSessoesPacienteInputSchema.parse({
      patientId: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(20);
  });

  it('rejeita resumo de evolução com intervalo maior que 366 dias', () => {
    expect(() =>
      McpResumoEvolucaoPacienteInputSchema.parse({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        fromDate: '2024-01-01',
        toDate: '2026-01-01',
      }),
    ).toThrow();
  });
});

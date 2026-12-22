import { describe, expect, it } from 'vitest';
import { CreatePatientRequestSchema } from './patients.schema';

const VALID_GAME_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('CreatePatientRequestSchema', () => {
  it('valida payload completo, normaliza e-mail, sanitiza nome e deduplica gameIds', () => {
    const parsed = CreatePatientRequestSchema.parse({
      name: '  <b>Pedro</b>   Henrique  ',
      birthDate: '2019-05-15',
      ageGroup: 'Escolar (6-9)',
      email: '  PEDRO.Henrique@Paciente.FonoGames.com  ',
      temporaryPassword: 'Fono@1234',
      gameIds: [VALID_GAME_ID, VALID_GAME_ID],
    });

    expect(parsed.name).toBe('Pedro Henrique');
    expect(parsed.email).toBe('pedro.henrique@paciente.fonogames.com');
    expect(parsed.gameIds).toEqual([VALID_GAME_ID]);
  });

  it('rejeita lista vazia de jogos', () => {
    const result = CreatePatientRequestSchema.safeParse({
      name: 'Pedro Henrique',
      birthDate: '2019-05-15',
      ageGroup: 'Escolar (6-9)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'Fono@1234',
      gameIds: [],
    });

    expect(result.success).toBe(false);
  });

  it('rejeita identificador de jogo que não seja UUID válido', () => {
    const result = CreatePatientRequestSchema.safeParse({
      name: 'Pedro Henrique',
      birthDate: '2019-05-15',
      ageGroup: 'Escolar (6-9)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'Fono@1234',
      gameIds: ['game-1'],
    });

    expect(result.success).toBe(false);
  });

  it('rejeita data de nascimento futura ou inválida', () => {
    const futureYear = new Date().getUTCFullYear() + 1;
    const futureResult = CreatePatientRequestSchema.safeParse({
      name: 'Pedro Henrique',
      birthDate: `${futureYear}-01-10`,
      ageGroup: 'Infantil I (3-5)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'Fono@1234',
      gameIds: [VALID_GAME_ID],
    });
    expect(futureResult.success).toBe(false);

    const invalidCalendarResult = CreatePatientRequestSchema.safeParse({
      name: 'Pedro Henrique',
      birthDate: '2019-02-31',
      ageGroup: 'Escolar (6-9)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'Fono@1234',
      gameIds: [VALID_GAME_ID],
    });
    expect(invalidCalendarResult.success).toBe(false);
  });

  it('rejeita senha fora da política mínima', () => {
    const result = CreatePatientRequestSchema.safeParse({
      name: 'Pedro Henrique',
      birthDate: '2019-05-15',
      ageGroup: 'Escolar (6-9)',
      email: 'pedro@paciente.fonogames.com',
      temporaryPassword: 'curta',
      gameIds: [VALID_GAME_ID],
    });

    expect(result.success).toBe(false);
  });
});

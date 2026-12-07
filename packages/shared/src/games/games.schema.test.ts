import { describe, expect, it } from 'vitest';
import {
  GameLevelConfigSchema,
  RecordGameAttemptRequestSchema,
  RelativeMediaPathSchema,
  UpsertAdminGameRequestSchema,
} from './index';

describe('Games Shared Schemas', () => {
  describe('RelativeMediaPathSchema', () => {
    it('deve aceitar caminho relativo limpo e aplicar trim', () => {
      const parsed = RelativeMediaPathSchema.parse('  associacao-som-imagem/nivel-1/audio/bola.mp3  ');
      expect(parsed).toBe('associacao-som-imagem/nivel-1/audio/bola.mp3');
    });

    it('deve rejeitar path traversal, barra inicial e URLs absolutas', () => {
      expect(() => RelativeMediaPathSchema.parse('../segredo.mp3')).toThrow();
      expect(() => RelativeMediaPathSchema.parse('/absoluto/bola.mp3')).toThrow();
      expect(() => RelativeMediaPathSchema.parse('https://evil.com/bola.mp3')).toThrow();
      expect(() => RelativeMediaPathSchema.parse('javascript:alert(1)')).toThrow();
    });
  });

  describe('GameLevelConfigSchema (SoundImage)', () => {
    it('deve aceitar configuração válida de Associação Som-Imagem', () => {
      const result = GameLevelConfigSchema.parse({
        mechanicType: 'ASSOCIACAO',
        rounds: [
          {
            stimulusId: 'bola',
            stimulusLabel: 'Bola',
            audioPath: 'associacao-som-imagem/nivel-1/audio/bola.mp3',
            correctOptionId: 'opt-bola',
            options: [
              {
                optionId: 'opt-bola',
                label: 'Bola',
                imagePath: 'associacao-som-imagem/nivel-1/img/bola.png',
                imageAlt: 'Ilustração de uma bola colorida',
              },
              {
                optionId: 'opt-casa',
                label: 'Casa',
                imagePath: 'associacao-som-imagem/nivel-1/img/casa.png',
                imageAlt: 'Ilustração de uma casa',
              },
            ],
          },
        ],
      });

      expect(result.mechanicType).toBe('ASSOCIACAO');
      expect(result.rounds).toHaveLength(1);
    });

    it('deve rejeitar rodada cujo correctOptionId não existe em options', () => {
      expect(() =>
        GameLevelConfigSchema.parse({
          mechanicType: 'ASSOCIACAO',
          rounds: [
            {
              stimulusId: 'bola',
              stimulusLabel: 'Bola',
              audioPath: 'associacao-som-imagem/nivel-1/audio/bola.mp3',
              correctOptionId: 'inexistente',
              options: [
                {
                  optionId: 'opt-bola',
                  label: 'Bola',
                  imagePath: 'associacao-som-imagem/nivel-1/img/bola.png',
                  imageAlt: 'Bola',
                },
                {
                  optionId: 'opt-casa',
                  label: 'Casa',
                  imagePath: 'associacao-som-imagem/nivel-1/img/casa.png',
                  imageAlt: 'Casa',
                },
              ],
            },
          ],
        }),
      ).toThrow(/correctOptionId/);
    });
  });

  describe('RecordGameAttemptRequestSchema', () => {
    it('deve validar limites de sequenceOrder e reactionTimeMs', () => {
      const parsed = RecordGameAttemptRequestSchema.parse({
        sequenceOrder: 1,
        roundNumber: 1,
        stimulusId: 'bola',
        stimulusLabel: 'Bola',
        selectedOptionId: 'opt-bola',
        selectedOptionLabel: 'Bola',
        isCorrect: true,
        reactionTimeMs: 1450,
      });
      expect(parsed.isCorrect).toBe(true);

      expect(() =>
        RecordGameAttemptRequestSchema.parse({
          sequenceOrder: 0,
          roundNumber: 1,
          stimulusId: 'bola',
          stimulusLabel: 'Bola',
          selectedOptionId: 'opt-bola',
          selectedOptionLabel: 'Bola',
          isCorrect: true,
          reactionTimeMs: -10,
        }),
      ).toThrow();
    });
  });

  describe('UpsertAdminGameRequestSchema', () => {
    it('deve exigir externalUrl quando runtimeType for EXTERNAL_IFRAME', () => {
      expect(() =>
        UpsertAdminGameRequestSchema.parse({
          slug: 'jogo-externo',
          name: 'Jogo Externo',
          categoryLabel: 'Linguagem',
          mechanicType: 'ASSOCIACAO',
          runtimeType: 'EXTERNAL_IFRAME',
        }),
      ).toThrow(/externalUrl/);
    });
  });
});

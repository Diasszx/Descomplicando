import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { SoundImageLevelConfig } from '@fono/shared';
import { SoundImageGame } from './sound-image-game';
import { shuffleArray } from './utils';

const MOCK_LEVEL: SoundImageLevelConfig = {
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
          imageAlt: 'Ilustração de uma bola',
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
};

describe('SoundImageGame & shuffleArray', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation(() => ({
        play: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
        currentTime: 0,
        onended: null,
        onerror: null,
      })),
    );
  });

  it('shuffleArray deve embaralhar de forma determinística quando rng for injetado', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = shuffleArray(items, () => 0);
    expect(result).toEqual(['b', 'c', 'd', 'a']);
    expect(items).toEqual(['a', 'b', 'c', 'd']);
  });

  it('deve permitir tentar novamente até acertar na mesma rodada e registrar erro + acerto como tentativas individuais', async () => {
    const onAttempt = vi.fn();
    const onComplete = vi.fn();
    const onAbortRequest = vi.fn();

    render(
      <SoundImageGame
        levelConfig={MOCK_LEVEL}
        resolveMediaUrl={(path) => `https://cdn.example/${path}`}
        onAttempt={onAttempt}
        onComplete={onComplete}
        onAbortRequest={onAbortRequest}
        rng={() => 0.99}
        transitionDelayMs={200}
      />,
    );

    // 1. Clica na figura incorreta ("Casa")
    fireEvent.click(screen.getByRole('button', { name: 'Selecionar Casa' }));

    expect(onAttempt).toHaveBeenCalledTimes(1);
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sequenceOrder: 1,
        roundNumber: 1,
        stimulusId: 'bola',
        selectedOptionId: 'opt-casa',
        isCorrect: false,
      }),
    );
    expect(screen.getByText(/Quase lá/i)).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();

    // 2. Clica na figura correta ("Bola") e tenta duplo clique rápido
    const correctBtn = screen.getByRole('button', { name: 'Selecionar Bola' });
    fireEvent.click(correctBtn);
    fireEvent.click(correctBtn);

    expect(onAttempt).toHaveBeenCalledTimes(2);
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sequenceOrder: 2,
        roundNumber: 1,
        stimulusId: 'bola',
        selectedOptionId: 'opt-bola',
        isCorrect: true,
      }),
    );

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

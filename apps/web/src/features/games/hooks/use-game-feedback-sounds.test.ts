import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { GAME_FEEDBACK_SOUND_PATHS, useGameFeedbackSounds } from './use-game-feedback-sounds';

describe('useGameFeedbackSounds', () => {
  const createdUrls: string[] = [];
  const playMock = vi.fn().mockResolvedValue(undefined);
  const pauseMock = vi.fn();

  beforeEach(() => {
    createdUrls.length = 0;
    playMock.mockClear();
    pauseMock.mockClear();

    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation((url: string) => {
        createdUrls.push(url);
        return {
          play: playMock,
          pause: pauseMock,
          currentTime: 0,
        };
      }),
    );
  });

  it('deve reproduzir os sons de acerto, erro e conclusão de nível com os caminhos corretos', () => {
    const { result } = renderHook(() => useGameFeedbackSounds());

    act(() => {
      result.current.playSuccess();
      result.current.playError();
      result.current.playLevelComplete();
    });

    expect(createdUrls).toEqual([
      GAME_FEEDBACK_SOUND_PATHS.success,
      GAME_FEEDBACK_SOUND_PATHS.error,
      GAME_FEEDBACK_SOUND_PATHS.levelComplete,
    ]);
    expect(playMock).toHaveBeenCalledTimes(3);
  });

  it('não deve reproduzir efeitos quando estiver silenciado (isMuted = true)', () => {
    const { result } = renderHook(() => useGameFeedbackSounds());

    act(() => {
      result.current.toggleMute();
    });

    expect(result.current.isMuted).toBe(true);

    act(() => {
      result.current.playSuccess();
      result.current.playError();
      result.current.playLevelComplete();
    });

    expect(playMock).not.toHaveBeenCalled();
  });
});

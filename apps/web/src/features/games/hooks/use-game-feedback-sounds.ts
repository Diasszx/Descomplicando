import { useCallback, useEffect, useRef, useState } from 'react';

export const GAME_FEEDBACK_SOUND_PATHS = {
  success: '/sounds/success.wav',
  error: '/sounds/error.wav',
  levelComplete: '/sounds/level-complete.wav',
} as const;

export type GameFeedbackSoundType = keyof typeof GAME_FEEDBACK_SOUND_PATHS;

export function useGameFeedbackSounds() {
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    return () => {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
    };
  }, []);

  const playSound = useCallback((type: GameFeedbackSoundType) => {
    if (isMutedRef.current || typeof Audio === 'undefined') {
      return;
    }

    try {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      }

      const audio = new Audio(GAME_FEEDBACK_SOUND_PATHS[type]);
      activeAudioRef.current = audio;
      void audio.play().catch(() => {
        // Ignora bloqueios de reprodução em navegadores restritos ou ambientes de teste
      });
    } catch {
      // Fallback silencioso para nunca interromper o fluxo do jogo
    }
  }, []);

  const playSuccess = useCallback(() => {
    playSound('success');
  }, [playSound]);

  const playError = useCallback(() => {
    playSound('error');
  }, [playSound]);

  const playLevelComplete = useCallback(() => {
    playSound('levelComplete');
  }, [playSound]);

  const toggleMute = useCallback(() => {
    setIsMuted((previous) => !previous);
  }, []);

  return {
    isMuted,
    toggleMute,
    playSuccess,
    playError,
    playLevelComplete,
  };
}

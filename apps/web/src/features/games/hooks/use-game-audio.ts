import { useCallback, useEffect, useRef, useState } from 'react';

export type GameAudioStatus = 'idle' | 'loading' | 'playing' | 'error';

export function useGameAudio(audioUrl: string | null) {
  const [status, setStatus] = useState<GameAudioStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setStatus('idle');
  }, []);

  const play = useCallback(async () => {
    if (!audioUrl) {
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setStatus('loading');
    setErrorMessage(null);

    try {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setStatus('idle');
      };

      audio.onerror = () => {
        setStatus('error');
        setErrorMessage('Não foi possível carregar o áudio deste estímulo.');
      };

      await audio.play();
      setStatus('playing');
    } catch {
      setStatus('error');
      setErrorMessage('Clique em "Ouvir som" para reproduzir o estímulo novamente.');
    }
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  return {
    status,
    errorMessage,
    play,
    stop,
  };
}

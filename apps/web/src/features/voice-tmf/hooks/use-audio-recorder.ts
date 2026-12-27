import * as React from 'react';

export interface RecordedAudioResult {
  blob: Blob;
  base64: string;
  mimeType: string;
  durationMs: number;
}

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
] as const;

function selectSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'audio/webm';
  }
  for (const candidate of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return 'audio/webm';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? (result.split(',').pop() ?? '') : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Falha ao processar o áudio gravado.'));
    reader.readAsDataURL(blob);
  });
}

export function formatDurationTimer(durationMs: number): string {
  const safeMs = Math.max(0, Math.floor(durationMs));
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function formatDurationSecondsLabel(durationMs: number): string {
  const seconds = (Math.max(0, durationMs) / 1000).toFixed(1).replace('.', ',');
  return `${seconds} s`;
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = React.useState(false);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [audioLevel, setAudioLevel] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const startTimeRef = React.useRef<number>(0);
  const timerRef = React.useRef<number | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const stopPromiseResolverRef = React.useRef<((result: RecordedAudioResult | null) => void) | null>(
    null,
  );
  const mimeTypeRef = React.useRef<string>('audio/webm');

  const cleanupResources = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setAudioLevel(0);
  }, []);

  React.useEffect(() => cleanupResources, [cleanupResources]);

  const startRecording = React.useCallback(async (): Promise<boolean> => {
    setError(null);
    setElapsedMs(0);
    chunksRef.current = [];

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setError('Seu navegador não suporta gravação de áudio pelo microfone.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const selectedMime = selectSupportedMimeType();
      mimeTypeRef.current = selectedMime;

      const recorder =
        typeof MediaRecorder !== 'undefined'
          ? new MediaRecorder(stream, MediaRecorder.isTypeSupported?.(selectedMime) ? { mimeType: selectedMime } : undefined)
          : null;

      if (!recorder) {
        cleanupResources();
        setError('Gravação de áudio indisponível neste navegador.');
        return false;
      }

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalDuration = Math.max(100, Math.round(performance.now() - startTimeRef.current));
        const finalMime = recorder.mimeType || mimeTypeRef.current || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        cleanupResources();
        setIsRecording(false);
        setElapsedMs(finalDuration);

        const resolver = stopPromiseResolverRef.current;
        stopPromiseResolverRef.current = null;

        if (!resolver) return;
        try {
          const base64 = blob.size > 0 ? await blobToBase64(blob) : '';
          resolver({
            blob,
            base64,
            mimeType: finalMime,
            durationMs: finalDuration,
          });
        } catch {
          setError('Não foi possível preparar o áudio gravado para envio.');
          resolver(null);
        }
      };

      // Monitoramento visual leve do volume do microfone
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevel = () => {
            if (!audioContextRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            const avg =
              dataArray.reduce((sum, value) => sum + value, 0) / Math.max(1, dataArray.length);
            setAudioLevel(Math.min(100, Math.round((avg / 140) * 100)));
            rafRef.current = window.requestAnimationFrame(updateLevel);
          };
          updateLevel();
        }
      } catch {
        // Medidor visual é opcional; gravação continua normalmente
      }

      startTimeRef.current = performance.now();
      recorder.start(100);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedMs(Math.max(0, Math.round(performance.now() - startTimeRef.current)));
      }, 50);

      return true;
    } catch {
      cleanupResources();
      setError('Não foi possível acessar o microfone. Verifique as permissões do navegador.');
      return false;
    }
  }, [cleanupResources]);

  const stopRecording = React.useCallback((): Promise<RecordedAudioResult | null> => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      return Promise.resolve(null);
    }

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return new Promise((resolve) => {
      stopPromiseResolverRef.current = resolve;
      recorder.stop();
    });
  }, []);

  const resetTimer = React.useCallback(() => {
    setElapsedMs(0);
    setError(null);
  }, []);

  return {
    isRecording,
    elapsedMs,
    audioLevel,
    error,
    startRecording,
    stopRecording,
    resetTimer,
  };
}

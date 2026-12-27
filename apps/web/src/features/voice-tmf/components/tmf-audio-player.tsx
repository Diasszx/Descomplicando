import * as React from 'react';
import { Download, Loader2, Play, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { voiceTmfApiService } from '../services/voice-tmf-api.service';

export interface TmfAudioPlayerProps {
  attemptId: string;
  attemptNumber: number;
  targetPhoneme: string;
  mimeType: string | null;
}

const MIME_EXT: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/aac': 'aac',
};

export const TmfAudioPlayer: React.FC<TmfAudioPlayerProps> = ({
  attemptId,
  attemptNumber,
  targetPhoneme,
  mimeType,
}) => {
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  const handleLoadAudio = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const blob = await voiceTmfApiService.fetchAttemptAudioBlob(attemptId);
      const nextUrl = URL.createObjectURL(blob);
      setObjectUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch {
      setError('Não foi possível carregar o áudio gravado.');
    } finally {
      setIsLoading(false);
    }
  };

  const ext = (mimeType && MIME_EXT[mimeType]) || 'webm';
  const fileName = `tmf-${targetPhoneme.toLowerCase()}-tentativa-${attemptNumber}.${ext}`;

  if (!objectUrl) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={() => void handleLoadAudio()}
          className="h-9 rounded-xl text-xs inline-flex items-center gap-1.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Carregando áudio...</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Ouvir gravação</span>
            </>
          )}
        </Button>
        {error && <span className="text-[11px] font-medium text-destructive">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5">
        <Volume2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
        <audio
          controls
          src={objectUrl}
          preload="metadata"
          aria-label={`Áudio da tentativa ${attemptNumber}`}
          className="h-8 max-w-[240px]"
        />
      </div>
      <a
        href={objectUrl}
        download={fileName}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span>Baixar</span>
      </a>
    </div>
  );
};

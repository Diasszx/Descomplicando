import { FlaskConical } from 'lucide-react';
import { webEnv, type AppEnv } from '@/lib/env';

export interface StagingBannerProps {
  appEnv?: AppEnv;
}

export function StagingBanner({ appEnv = webEnv.VITE_APP_ENV }: StagingBannerProps) {
  if (appEnv !== 'staging') {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full bg-brand-amber text-brand-amber-foreground border-b border-border px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2"
    >
      <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Ambiente de Testes (Staging) — dados fictícios, separados da produção.</span>
    </div>
  );
}

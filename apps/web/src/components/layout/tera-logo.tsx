import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TeraLogoMarkProps {
  className?: string;
}

/**
 * Símbolo vetorial oficial do Tera:
 * braços superiores curvos em folha formando o "T" e laço central entrelaçado em gota,
 * com fundo 100% transparente e degradê via tokens semânticos.
 */
export const TeraLogoMark: React.FC<TeraLogoMarkProps> = ({ className }) => {
  const uid = React.useId().replace(/:/g, '');
  const gradLeft = `tera-left-${uid}`;
  const gradRight = `tera-right-${uid}`;
  const gradRibbon = `tera-ribbon-${uid}`;

  return (
    <svg
      viewBox="0 0 64 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradLeft} x1="4" y1="8" x2="31" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="hsl(var(--highlight))" />
          <stop offset="100%" stopColor="hsl(var(--primary))" />
        </linearGradient>
        <linearGradient id={gradRight} x1="60" y1="8" x2="26" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="hsl(var(--highlight))" />
          <stop offset="55%" stopColor="hsl(var(--brand-light))" />
          <stop offset="100%" stopColor="hsl(var(--primary))" />
        </linearGradient>
        <linearGradient id={gradRibbon} x1="21" y1="50" x2="43" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="hsl(var(--highlight))" />
          <stop offset="100%" stopColor="hsl(var(--brand-light))" />
        </linearGradient>
      </defs>

      {/* Asa esquerda superior em folha */}
      <path
        d="M4 10H22C26.5 10 29.8 11.4 31.8 13.8C27.5 15.8 24.4 20.1 23.2 25.5H18.4C10.5 25.5 6.8 18.8 4 10Z"
        fill={`url(#${gradLeft})`}
      />

      {/* Tronco central descendo da asa esquerda com curva em gota */}
      <path
        d="M23.6 25.5C23.6 19.6 26.8 14.5 32 12.1C37.2 14.5 40.4 19.6 40.4 25.5C40.4 35.8 36.8 47.4 32 54.4C27.2 47.4 23.6 35.8 23.6 25.5Z"
        stroke={`url(#${gradRight})`}
        strokeWidth="5.2"
        strokeLinejoin="round"
      />

      {/* Asa direita superior fluida que se entrelaça no centro */}
      <path
        d="M60 10H42C33 10 26.8 15.8 24.2 24.8C27.2 22.8 30.8 21.8 35 21.8H44.6C52.8 21.8 57.2 17.8 60 10Z"
        fill={`url(#${gradRight})`}
      />

      {/* Fita diagonal luminosa formando o vínculo entrelaçado */}
      <path
        d="M22.8 43.2C25.2 35 32 30.2 38.2 22.6C39.2 21.4 40 20 40.6 18.5C41.8 22.2 41 27.6 36.8 32.8C32.4 38.2 26.4 42.6 24.8 49.4C23.4 47.6 22.4 45.6 22.8 43.2Z"
        fill={`url(#${gradRibbon})`}
      />
    </svg>
  );
};

export interface TeraLogoProps {
  showTagline?: boolean;
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export const TeraLogo: React.FC<TeraLogoProps> = ({
  showTagline = true,
  tone = 'light',
  compact = false,
  className,
}) => {
  const isLight = tone === 'light';

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <TeraLogoMark className={compact ? 'h-7 w-7' : 'h-9 w-9'} />
      <div className="min-w-0 leading-none">
        <span
          className={cn(
            'block font-extrabold tracking-tight',
            compact ? 'text-base' : 'text-xl',
            isLight ? 'text-topbar-foreground' : 'text-foreground',
          )}
        >
          Tera
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-0.5 block truncate text-[10px] font-medium tracking-wide',
              isLight ? 'text-topbar-muted' : 'text-muted-foreground',
            )}
          >
            terapia • vínculo • cuidado
          </span>
        )}
      </div>
    </div>
  );
};

export interface TeraSidebarFooterProps {
  collapsed?: boolean;
}

export const TeraSidebarFooter: React.FC<TeraSidebarFooterProps> = ({ collapsed = false }) => (
  <div
    className={cn(
      'border-t border-sidebar-foreground/15 pt-3.5 mt-4 flex items-center text-sidebar-muted',
      collapsed ? 'justify-center' : 'gap-2 px-2',
    )}
    title="Tera v1.0"
  >
    <TeraLogoMark className="h-5 w-5 opacity-90" />
    {!collapsed && (
      <span className="text-[11px] font-medium tracking-wide text-sidebar-muted">
        Tera v1.0
      </span>
    )}
  </div>
);

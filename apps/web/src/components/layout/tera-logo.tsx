import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TeraLogoMarkProps {
  className?: string;
}

/**
 * Símbolo oficial do Tera renderizado diretamente a partir do asset PNG
 * enviado (fundo transparente, preservando fielmente as cores e curvas originais).
 */
export const TeraLogoMark: React.FC<TeraLogoMarkProps> = ({ className }) => (
  <img
    src="/images/logo-tera.png"
    alt=""
    aria-hidden="true"
    draggable={false}
    className={cn('shrink-0 object-contain select-none', className)}
  />
);

export interface TeraLogoProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
  label?: string | undefined;
  className?: string;
}

export const TeraLogo: React.FC<TeraLogoProps> = ({
  tone = 'light',
  compact = false,
  label,
  className,
}) => {
  const isLight = tone === 'light';
  const trimmedLabel = label?.trim();
  const isSessionLabel = Boolean(trimmedLabel && trimmedLabel.toLowerCase() !== 'tera');
  const displayLabel = trimmedLabel || 'Tera';

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      {isLight ? (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-xl bg-cta-light p-1 shadow-sm ring-1 ring-topbar-foreground/20',
            compact ? 'h-8 w-8' : 'h-10 w-10',
          )}
        >
          <TeraLogoMark className="h-full w-full" />
        </span>
      ) : (
        <TeraLogoMark className={compact ? 'h-8 w-8' : 'h-11 w-11'} />
      )}
      <span
        className={cn(
          'block font-session uppercase leading-none truncate',
          isSessionLabel
            ? 'font-medium tracking-[0.18em] text-sm sm:text-base'
            : cn('font-semibold tracking-[0.22em]', compact ? 'text-base' : 'text-lg sm:text-xl'),
          isLight ? 'text-topbar-foreground' : 'text-foreground',
        )}
      >
        {displayLabel}
      </span>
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
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cta-light/95 p-0.5 shadow-2xs">
      <TeraLogoMark className="h-full w-full" />
    </span>
    {!collapsed && (
      <span className="font-session text-[10px] font-medium uppercase tracking-[0.16em] text-sidebar-muted">
        Tera v1.0
      </span>
    )}
  </div>
);

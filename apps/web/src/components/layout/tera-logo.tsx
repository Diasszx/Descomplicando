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
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cta-light/95 p-0.5 shadow-2xs">
      <TeraLogoMark className="h-full w-full" />
    </span>
    {!collapsed && (
      <span className="text-[11px] font-medium tracking-wide text-sidebar-muted">
        Tera v1.0
      </span>
    )}
  </div>
);

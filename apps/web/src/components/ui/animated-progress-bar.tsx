import * as React from 'react';
import { cn } from '@/lib/utils';

export interface AnimatedProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  label?: string;
  delayMs?: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AnimatedProgressBar({
  value,
  label = 'Progresso',
  delayMs = 0,
  className,
  ...props
}: AnimatedProgressBarProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const [renderedWidth, setRenderedWidth] = React.useState<number>(() =>
    prefersReducedMotion() ? clampedValue : 0,
  );

  React.useEffect(() => {
    if (prefersReducedMotion()) {
      setRenderedWidth(clampedValue);
      return;
    }

    let rafId = 0;
    const timeoutId = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        setRenderedWidth(clampedValue);
      });
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [clampedValue, delayMs]);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        'w-full bg-background h-2.5 rounded-full overflow-hidden border border-border/50 relative',
        className,
      )}
      {...props}
    >
      <div
        className="relative bg-primary h-full rounded-full overflow-hidden transition-[width] duration-700 ease-out"
        style={{ width: `${renderedWidth}%` }}
      >
        <span
          aria-hidden="true"
          className="animate-progress-shimmer absolute inset-y-0 left-0 w-1/2 pointer-events-none"
        />
      </div>
    </div>
  );
}

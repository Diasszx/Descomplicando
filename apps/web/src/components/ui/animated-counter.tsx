import * as React from 'react';
import { cn } from '@/lib/utils';

export interface AnimatedCounterProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  durationMs?: number;
  delayMs?: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AnimatedCounter({
  value,
  durationMs = 700,
  delayMs = 0,
  className,
  ...props
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = React.useState<number>(() =>
    prefersReducedMotion() ? value : 0,
  );

  React.useEffect(() => {
    if (prefersReducedMotion() || durationMs <= 0) {
      setDisplayValue(value);
      return;
    }

    let animationFrameId = 0;
    let startTime: number | null = null;

    const startAnimation = () => {
      const step = (timestamp: number) => {
        if (startTime === null) {
          startTime = timestamp;
        }
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        // easeOutCubic para desaceleração natural na chegada ao valor final
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(value * eased));

        if (progress < 1) {
          animationFrameId = window.requestAnimationFrame(step);
        }
      };

      animationFrameId = window.requestAnimationFrame(step);
    };

    const timeoutId =
      delayMs > 0 ? window.setTimeout(startAnimation, delayMs) : (startAnimation(), null);

    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [value, durationMs, delayMs]);

  return (
    <span className={cn('tabular-nums', className)} {...props}>
      {displayValue}
    </span>
  );
}

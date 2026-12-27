import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warm' | 'amber' | 'coral';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variantStyles = {
    default: 'border-transparent bg-primary text-primary-foreground',
    secondary: 'border-transparent bg-secondary text-secondary-foreground',
    destructive: 'border-transparent bg-destructive text-destructive-foreground',
    outline: 'text-foreground',
    success: 'border-transparent bg-status-easy text-brand-teal-foreground',
    warm: 'border-warm-peach-border bg-warm-peach text-warm-peach-foreground',
    amber: 'border-warm-amber/40 bg-warm-amber-subtle text-warm-amber-subtle-foreground',
    coral: 'border-transparent bg-warm-coral-strong text-warm-coral-foreground',
  }[variant];

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
        variantStyles,
        className,
      )}
      {...props}
    />
  );
}

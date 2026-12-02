import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-primary/15 text-blue-300',
        secondary: 'border-border bg-secondary/80 text-secondary-foreground',
        success: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
        destructive: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
        warning: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
        outline: 'border-border text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

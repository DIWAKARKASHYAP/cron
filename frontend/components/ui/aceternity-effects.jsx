'use client';

import { useEffect, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export function MovingBorderBox({ children, className, containerClassName }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl p-[1px] shadow-2xl shadow-blue-950/30',
        containerClassName
      )}
    >
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute -inset-[100%] bg-[conic-gradient(from_0deg,transparent_0deg_290deg,rgba(59,130,246,0.75)_330deg,rgba(129,140,248,0.85)_350deg,transparent_360deg)]"
      />
      <div className={cn('relative z-10 rounded-[15px] bg-card/95 backdrop-blur-xl', className)}>
        {children}
      </div>
    </div>
  );
}

export function AnimatedCounter({ value }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{displayValue}</span>;
}

export function LivePulseDot({ active = true, colorClass = 'bg-emerald-400' }) {
  if (!active) {
    return <span className="inline-block h-2 w-2 rounded-full bg-slate-500" />;
  }
  return (
    <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center">
      <span
        className={cn(
          'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
          colorClass
        )}
      />
      <span className={cn('relative inline-flex h-2 w-2 rounded-full', colorClass)} />
    </span>
  );
}

export function ShimmerPill({ children, className }) {
  return (
    <div
      className={cn(
        'relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-blue-500/35 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-300',
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        animate={{ x: ['-120%', '220%'] }}
        transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </div>
  );
}

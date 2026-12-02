'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(59, 130, 246, 0.18)',
  delay = 0,
}) {
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  function handleMouseMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setCoords({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true,
    });
  }

  function handleMouseLeave() {
    setCoords((prev) => ({ ...prev, active: false }));
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative overflow-hidden rounded-xl border border-border/80 bg-card/80 p-5 shadow-lg shadow-black/25 backdrop-blur-md transition-colors hover:border-blue-500/40',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-xl transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

export function AmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="bg-grid-pattern absolute inset-0 opacity-80" />

      {/* Animated drifting aurora orbs */}
      <motion.div
        animate={{
          x: [-40, 40, -40],
          y: [-20, 25, -20],
          scale: [1, 1.08, 1],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-44 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[135px]"
      />
      <motion.div
        animate={{
          x: [30, -35, 30],
          y: [20, -25, 20],
          scale: [1.05, 0.96, 1.05],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 right-0 h-[360px] w-[520px] rounded-full bg-indigo-500/15 blur-[130px]"
      />
      <motion.div
        animate={{
          x: [-20, 25, -20],
          y: [10, -30, 10],
          opacity: [0.25, 0.45, 0.25],
        }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-0 top-1/3 h-[280px] w-[360px] rounded-full bg-cyan-500/10 blur-[120px]"
      />

      {/* Sweeping light beams */}
      <svg
        className="absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="beam-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(59,130,246,0)" />
            <stop offset="50%" stopColor="rgba(96,165,250,0.65)" />
            <stop offset="100%" stopColor="rgba(129,140,248,0)" />
          </linearGradient>
          <linearGradient id="beam-grad-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(34,211,238,0)" />
            <stop offset="50%" stopColor="rgba(34,211,238,0.5)" />
            <stop offset="100%" stopColor="rgba(59,130,246,0)" />
          </linearGradient>
        </defs>

        <motion.path
          d="M-120 180 C 320 60, 760 280, 1560 120"
          stroke="url(#beam-grad-1)"
          strokeWidth="1.5"
          strokeDasharray="240 1200"
          animate={{ strokeDashoffset: [1440, -1440] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M-120 540 C 420 420, 920 660, 1560 480"
          stroke="url(#beam-grad-2)"
          strokeWidth="1.25"
          strokeDasharray="200 1300"
          animate={{ strokeDashoffset: [-1500, 1500] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        />
      </svg>
    </div>
  );
}

'use client';

import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export function AnimatedTabs({ tabs, activeTab, onTabChange, className }) {
  return (
    <div
      role="tablist"
      aria-label="Scheduler sections"
      className={cn(
        'inline-flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-card/90 p-1.5 shadow-lg shadow-black/30 backdrop-blur-md sm:w-auto',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors sm:flex-initial',
              isActive ? 'text-white' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {isActive && (
              <motion.span
                layoutId="active-scheduler-tab"
                transition={{ type: 'spring', bounce: 0.22, duration: 0.45 }}
                className="absolute inset-0 rounded-xl border border-blue-400/30 bg-gradient-to-r from-blue-600/90 to-indigo-600/90 shadow-md shadow-blue-950/50"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              {Icon && <Icon className="h-4 w-4" />}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

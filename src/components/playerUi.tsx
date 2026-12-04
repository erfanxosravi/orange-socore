import React from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * OVR Rating Color Hierarchy:
 * - 90+   -> Gold
 * - 80-89 -> Green
 * - 70-79 -> Yellow
 * - <70   -> Neutral grey
 */
export function getOvrBadgeClass(rating: number): string {
  if (rating >= 90) {
    return 'bg-amber-400/20 text-amber-800 border-amber-500/45 dark:bg-amber-400/20 dark:text-amber-300 dark:border-amber-400/40';
  }
  if (rating >= 80) {
    return 'bg-emerald-500/15 text-emerald-800 border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40';
  }
  if (rating >= 70) {
    return 'bg-yellow-400/20 text-yellow-800 border-yellow-500/45 dark:bg-yellow-400/18 dark:text-yellow-300 dark:border-yellow-400/35';
  }
  return 'bg-neutral-100 text-neutral-700 border-neutral-300 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
}

/**
 * High-contrast solid round avatar colors for Pitch & Bench nodes:
 * - 90+   -> Gold
 * - 80-89 -> Green
 * - 70-79 -> Yellow
 * - <70   -> Neutral grey
 */
export function getOvrCircleClass(rating: number): string {
  if (rating >= 90) {
    return 'bg-amber-400 text-neutral-950 border-amber-200 dark:border-amber-300';
  }
  if (rating >= 80) {
    return 'bg-emerald-500 text-white border-emerald-200 dark:border-emerald-300';
  }
  if (rating >= 70) {
    return 'bg-yellow-400 text-neutral-950 border-yellow-200 dark:border-yellow-300';
  }
  return 'bg-neutral-500 text-white border-neutral-300 dark:bg-neutral-600 dark:border-neutral-400';
}

export function getPlayerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

interface PlayerAvatarProps {
  name: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  primaryColor = '#404040',
  secondaryColor = '#e5e5e5',
  size = 'md',
}) => {
  const initials = getPlayerInitials(name);
  const sizeCls =
    size === 'sm'
      ? 'w-9 h-9 text-[11px] rounded-xl'
      : size === 'lg'
        ? 'w-12 h-12 text-sm rounded-2xl'
        : 'w-11 h-11 text-xs rounded-xl';

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center font-display font-bold tracking-wide border border-neutral-200 dark:border-neutral-700/80 select-none ${sizeCls}`}
      style={{
        background: `linear-gradient(145deg, ${primaryColor}22, ${primaryColor}45)`,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="20" cy="14" r="6.5" fill={primaryColor} />
        <path d="M8 36c1.5-6.5 6-10 12-10s10.5 3.5 12 10" fill={primaryColor} />
      </svg>
      <span
        className="relative z-10 text-neutral-900 dark:text-white drop-shadow-xs"
        style={{ textShadow: `0 1px 0 ${secondaryColor}22` }}
      >
        {initials}
      </span>
    </div>
  );
};

interface StyledSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

export const StyledSelect: React.FC<StyledSelectProps> = ({
  className = '',
  wrapperClassName = '',
  children,
  ...rest
}) => (
  <div className={`relative ${wrapperClassName}`}>
    <select
      {...rest}
      className={`w-full h-10 ps-3 pe-8 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium text-neutral-900 dark:text-white appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/60 focus:border-orange-500 cursor-pointer ${className}`}
    >
      {children}
    </select>
    <ChevronDown
      className="w-4 h-4 text-neutral-400 pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2"
      aria-hidden="true"
    />
  </div>
);

export function formatGoalScorerText(
  minute: number,
  scorerName: string,
  assistName?: string | null,
  lang: 'en' | 'fa' = 'en'
): string {
  const cleanAssist = assistName?.trim();
  const base = `⚽ ${minute}' ${scorerName}`;
  if (!cleanAssist) return base;
  return `${base} (${lang === 'fa' ? 'پاس گل' : 'assist'}: ${cleanAssist})`;
}

interface GoalScorerLineProps {
  minute: number;
  scorerName: string;
  assistName?: string | null;
  lang?: 'en' | 'fa';
  size?: 'xs' | 'sm';
  className?: string;
}

export const GoalScorerLine: React.FC<GoalScorerLineProps> = ({
  minute,
  scorerName,
  assistName,
  lang = 'en',
  size = 'xs',
  className = '',
}) => {
  const cleanAssist = assistName?.trim();
  const scorerCls = size === 'sm' ? 'text-xs' : 'text-[11px]';
  const assistCls = size === 'sm' ? 'text-[10.5px]' : 'text-[10px]';

  return (
    <span className={`inline-flex items-baseline flex-wrap gap-x-1 leading-snug ${className}`}>
      <span className={`font-semibold text-neutral-800 dark:text-neutral-100 ${scorerCls}`}>
        <span aria-hidden="true">⚽</span>{' '}
        <span className="font-mono-num ltr-nums text-orange-600 dark:text-orange-400">
          {minute}&apos;
        </span>{' '}
        <span>{scorerName}</span>
      </span>
      {cleanAssist && (
        <span className={`font-normal text-neutral-400 dark:text-neutral-500 ${assistCls}`}>
          ({lang === 'fa' ? 'پاس گل' : 'assist'}: {cleanAssist})
        </span>
      )}
    </span>
  );
};


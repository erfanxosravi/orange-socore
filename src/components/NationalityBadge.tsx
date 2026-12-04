import React from 'react';
import { getCountryInfo } from '../engine/nationality';
import { useLanguage } from './LanguageContext';

interface NationalityBadgeProps {
  nationality: string;
  secondaryNationality?: string;
  representedNation?: string;
  showName?: boolean;
  showDual?: boolean;
  compact?: boolean;
  className?: string;
}

const MiniFlagSvgInner: React.FC<{ code: string; className?: string }> = ({
  code,
  className = 'w-4 h-3',
}) => {
  const info = getCountryInfo(code);
  const [c1, c2, c3] = info.colors;
  const upper = info.code;

  // Special crisp geometric flags for England (St George Cross), Scotland (Saltire), Japan/Korea circles, etc.
  if (upper === 'ENG') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#ffffff" />
        <rect x="10" width="4" height="16" fill="#ce1124" />
        <rect y="6" width="24" height="4" fill="#ce1124" />
      </svg>
    );
  }
  if (upper === 'SCO') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#005eb8" />
        <path d="M0 0 L24 16 M24 0 L0 16" stroke="#ffffff" strokeWidth="3" />
      </svg>
    );
  }
  if (upper === 'JPN') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#ffffff" />
        <circle cx="12" cy="8" r="4.2" fill="#bc002d" />
      </svg>
    );
  }
  if (upper === 'SUI') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#ff0000" />
        <rect x="10.2" y="3" width="3.6" height="10" fill="#ffffff" />
        <rect x="7" y="6.2" width="10" height="3.6" fill="#ffffff" />
      </svg>
    );
  }

  // Vertical triband nations (FRA, ITA, BEL, IRL, NGA, CIV, SEN, ROU, CMR, POR, MEX, CAN)
  const isVertical = ['FRA', 'ITA', 'BEL', 'IRL', 'NGA', 'CIV', 'SEN', 'ROU', 'CMR', 'POR', 'MEX', 'CAN', 'PER'].includes(upper);

  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`}
      aria-hidden="true"
    >
      {isVertical ? (
        <>
          <rect x="0" y="0" width="8" height="16" fill={c1} />
          <rect x="8" y="0" width="8" height="16" fill={c2} />
          <rect x="16" y="0" width="8" height="16" fill={c3} />
        </>
      ) : (
        <>
          <rect x="0" y="0" width="24" height="5.33" fill={c1} />
          <rect x="0" y="5.33" width="24" height="5.34" fill={c2} />
          <rect x="0" y="10.67" width="24" height="5.33" fill={c3} />
        </>
      )}
    </svg>
  );
};

export const MiniFlagSvg = React.memo(MiniFlagSvgInner);

const NationalityBadgeInner: React.FC<NationalityBadgeProps> = ({
  nationality,
  secondaryNationality,
  representedNation,
  showName = false,
  showDual = false,
  compact = false,
  className = '',
}) => {
  const { lang } = useLanguage();
  const primary = representedNation || nationality || 'ENG';
  const info = getCountryInfo(primary);
  const label = showName ? (lang === 'fa' ? info.nameFa : info.nameEn) : info.code;
  const secInfo = secondaryNationality && secondaryNationality !== primary
    ? getCountryInfo(secondaryNationality)
    : null;

  return (
    <span
      className={`inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-300 ${
        compact ? 'text-[10px]' : 'text-[11px]'
      } font-semibold ${className}`}
      title={lang === 'fa' ? info.nameFa : info.nameEn}
    >
      <MiniFlagSvg code={primary} className={compact ? 'w-3.5 h-2.5' : 'w-4 h-3'} />
      <span className="truncate">{label}</span>
      {showDual && secInfo && (
        <span className="inline-flex items-center gap-0.5 text-neutral-400 dark:text-neutral-500">
          <span>/</span>
          <MiniFlagSvg code={secInfo.code} className="w-3 h-2" />
          <span>{showName ? (lang === 'fa' ? secInfo.nameFa : secInfo.nameEn) : secInfo.code}</span>
        </span>
      )}
    </span>
  );
};

export const NationalityBadge = React.memo(NationalityBadgeInner);

import React from 'react';

interface ClubCrestProps {
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const ClubCrestInner: React.FC<ClubCrestProps> = ({
  shortName,
  primaryColor,
  secondaryColor,
  size = 'md',
}) => {
  const dims =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
        ? 'w-7 h-7'
        : size === 'md'
          ? 'w-9 h-9'
          : size === 'lg'
            ? 'w-12 h-12'
            : 'w-16 h-16';

  const fontSize = shortName.length >= 4 ? 10 : shortName.length === 3 ? 11.5 : 13;

  return (
    <svg
      viewBox="0 0 40 44"
      className={`${dims} shrink-0 select-none perf-svg`}
      aria-hidden="true"
    >
      <path
        d="M20 2 L36 7 V21 C36 31.5 28.5 38.8 20 42 C11.5 38.8 4 31.5 4 21 V7 Z"
        fill={primaryColor}
        stroke={secondaryColor}
        strokeWidth="2.4"
      />
      <path
        d="M20 4.5 L33.5 8.8 V21 C33.5 29.8 27 36.2 20 39.2 V4.5 Z"
        fill={secondaryColor}
        fillOpacity="0.16"
      />
      <rect x="6" y="15.5" width="28" height="12" rx="2" fill="#0F172A" fillOpacity="0.72" />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={fontSize}
        fontWeight="800"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.5"
      >
        {shortName}
      </text>
    </svg>
  );
};

export const ClubCrest = React.memo(ClubCrestInner);

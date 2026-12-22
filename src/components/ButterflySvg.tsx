import type { CSSProperties } from 'react';
import { ButterflyColor } from '../types';

interface ButterflySvgProps {
  color?: ButterflyColor;
  size?: number;
  className?: string;
  flapSpeed?: string;
  idSuffix?: string;
}

const COLOR_MAP: Record<
  ButterflyColor,
  { upper: string; upperSoft: string; lower: string; vein: string; glow: string }
> = {
  lilac: {
    upper: '#C8AFE0',
    upperSoft: '#EFE4F6',
    lower: '#D7C1E7',
    vein: '#9C7AA8',
    glow: '#C7A366',
  },
  blush: {
    upper: '#E6B7C5',
    upperSoft: '#FAF0F3',
    lower: '#EDCBD5',
    vein: '#B88496',
    glow: '#C7A366',
  },
  champagne: {
    upper: '#E9DBC4',
    upperSoft: '#FCF8F0',
    lower: '#EFE4D2',
    vein: '#B38E55',
    glow: '#C9A462',
  },
  mauve: {
    upper: '#B895B8',
    upperSoft: '#EDE1ED',
    lower: '#CCB0CC',
    vein: '#7D5B7B',
    glow: '#C7A366',
  },
};

export function ButterflySvg({
  color = 'lilac',
  size = 44,
  className = '',
  flapSpeed = '1.35s',
  idSuffix = 'bf',
}: ButterflySvgProps) {
  const palette = COLOR_MAP[color];
  const gradL = `bf-l-${color}-${idSuffix}`;
  const gradR = `bf-r-${color}-${idSuffix}`;

  const style = { '--flap-speed': flapSpeed } as CSSProperties;

  return (
    <svg
      width={size}
      height={size * 0.84}
      viewBox="0 0 80 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradL} x1="8" y1="8" x2="39" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.upper} stopOpacity="0.92" />
          <stop offset="55%" stopColor={palette.upperSoft} stopOpacity="0.96" />
          <stop offset="100%" stopColor={palette.lower} stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={gradR} x1="72" y1="8" x2="41" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.upper} stopOpacity="0.92" />
          <stop offset="55%" stopColor={palette.upperSoft} stopOpacity="0.96" />
          <stop offset="100%" stopColor={palette.lower} stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {/* Left Wing Pair */}
      <g className="butterfly-wing-left">
        <path
          d="M39 32C35 16 20 5 8 10C1 13 3 26 11 33C18 39 31 38 39 35Z"
          fill={`url(#${gradL})`}
          stroke={palette.glow}
          strokeWidth="1"
          strokeOpacity="0.72"
        />
        <path
          d="M38.5 36C31 37 16 40 13 50C11 58 20 63 29 58C35 54 38 45 39 38Z"
          fill={`url(#${gradL})`}
          stroke={palette.glow}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <path
          d="M36 31C28 24 19 18 11 15M35 33C26 31 18 29 12 28M35 39C27 44 21 49 18 54"
          stroke={palette.vein}
          strokeWidth="0.75"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <circle cx="15" cy="17" r="1.4" fill="#FFFFFF" fillOpacity="0.75" />
        <circle cx="21" cy="51" r="1.2" fill="#FFFFFF" fillOpacity="0.7" />
      </g>

      {/* Right Wing Pair */}
      <g className="butterfly-wing-right">
        <path
          d="M41 32C45 16 60 5 72 10C79 13 77 26 69 33C62 39 49 38 41 35Z"
          fill={`url(#${gradR})`}
          stroke={palette.glow}
          strokeWidth="1"
          strokeOpacity="0.72"
        />
        <path
          d="M41.5 36C49 37 64 40 67 50C69 58 60 63 51 58C45 54 42 45 41 38Z"
          fill={`url(#${gradR})`}
          stroke={palette.glow}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <path
          d="M44 31C52 24 61 18 69 15M45 33C54 31 62 29 68 28M45 39C53 44 59 49 62 54"
          stroke={palette.vein}
          strokeWidth="0.75"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <circle cx="65" cy="17" r="1.4" fill="#FFFFFF" fillOpacity="0.75" />
        <circle cx="59" cy="51" r="1.2" fill="#FFFFFF" fillOpacity="0.7" />
      </g>

      {/* Antennae & delicate gold pearl body */}
      <path
        d="M39 24C36.5 18 34 15 31 14M41 24C43.5 18 46 15 49 14"
        stroke={palette.glow}
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <ellipse cx="40" cy="36" rx="2.1" ry="11.5" fill="#9A7643" fillOpacity="0.82" />
      <circle cx="40" cy="25.5" r="2.2" fill="#B59056" />
      <circle cx="40" cy="33" r="0.95" fill="#FAF4E8" fillOpacity="0.85" />
      <circle cx="40" cy="37.5" r="0.9" fill="#FAF4E8" fillOpacity="0.75" />
    </svg>
  );
}

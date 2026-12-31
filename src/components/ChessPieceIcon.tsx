import { useId } from 'react';
import { PieceType } from '../game/types';

interface ChessPieceIconProps {
  type: PieceType;
  className?: string;
}

const PALETTES: Record<
  PieceType,
  {
    light: string;
    mid: string;
    dark: string;
    stroke: string;
    rim: string;
    highlight: string;
    baseLight: string;
    baseDark: string;
  }
> = {
  queen: {
    light: '#FB7185',
    mid: '#E11D48',
    dark: '#881337',
    stroke: '#2C0612',
    rim: '#FFE4E6',
    highlight: '#FDA4AF',
    baseLight: '#F6D365',
    baseDark: '#B7791F',
  },
  rook: {
    light: '#60A5FA',
    mid: '#2563EB',
    dark: '#1E3A8A',
    stroke: '#0A173B',
    rim: '#DBEAFE',
    highlight: '#93C5FD',
    baseLight: '#F6D365',
    baseDark: '#B7791F',
  },
  bishop: {
    light: '#34D399',
    mid: '#059669',
    dark: '#064E3B',
    stroke: '#032219',
    rim: '#D1FAE5',
    highlight: '#6EE7B7',
    baseLight: '#F6D365',
    baseDark: '#B7791F',
  },
  knight: {
    light: '#A78BFA',
    mid: '#7C3AED',
    dark: '#4C1D95',
    stroke: '#1E0B42',
    rim: '#EDE9FE',
    highlight: '#C4B5FD',
    baseLight: '#F6D365',
    baseDark: '#B7791F',
  },
  king: {
    light: '#FDE047',
    mid: '#D97706',
    dark: '#92400E',
    stroke: '#361904',
    rim: '#FEF9C3',
    highlight: '#FEF08A',
    baseLight: '#FEF08A',
    baseDark: '#B45309',
  },
  pawn: {
    light: '#64748B',
    mid: '#27303F',
    dark: '#0F172A',
    stroke: '#F8FAFC',
    rim: '#E2E8F0',
    highlight: '#CBD5E1',
    baseLight: '#E2E8F0',
    baseDark: '#94A3B8',
  },
};

export function ChessPieceIcon({ type, className = 'w-full h-full' }: ChessPieceIconProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'piece';
  const p = PALETTES[type];
  const bodyGrad = `gm-body-${uid}`;
  const baseGrad = `gm-base-${uid}`;
  const isPawn = type === 'pawn';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGrad} x1="16" y1="8" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="48%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.dark} />
        </linearGradient>
        <linearGradient id={baseGrad} x1="14" y1="48" x2="50" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.baseLight} />
          <stop offset="100%" stopColor={p.baseDark} />
        </linearGradient>
      </defs>

      {/* Soft grounding shadow under pedestal */}
      <ellipse cx="32" cy="57" rx="19" ry="4" fill="#0B0E14" fillOpacity="0.42" />

      {type === 'king' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Cross Finial */}
          <path d="M32 6V16M27.5 10.5H36.5" stroke={p.stroke} strokeWidth="5.2" />
          <path d="M32 6V16M27.5 10.5H36.5" stroke={p.light} strokeWidth="2.4" />
          {/* Crown Cup */}
          <path
            d="M21 20C21 16.5 25.5 15 32 15C38.5 15 43 16.5 43 20C43 24.5 39.5 29 38.5 32H25.5C24.5 29 21 24.5 21 20Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Stem & Waist */}
          <path
            d="M24 32H40L43 47H21L24 32Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Collar Band */}
          <rect x="22" y="30" width="20" height="4" rx="2" fill={`url(#${baseGrad})`} />
          {/* Specular gleam */}
          <path d="M26 20.5C26 19 28.5 18 31 18" stroke={p.highlight} strokeWidth="1.8" opacity="0.85" />
          <path d="M27.5 36.5L26 44" stroke={p.highlight} strokeWidth="1.8" opacity="0.7" />
          {/* Pedestal Base */}
          <path d="M17 47H47C48.5 47 49.5 48.2 49.5 49.8V52.5C49.5 54 48.2 55 46.5 55H17.5C15.8 55 14.5 54 14.5 52.5V49.8C14.5 48.2 15.5 47 17 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'queen' && (
        <g stroke={p.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Five-point Coronet */}
          <path
            d="M15 21L22 33L25.5 17L32 31L38.5 17L42 33L49 21L44.5 47H19.5L15 21Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Coronet Pearls */}
          <circle cx="14.5" cy="18.5" r="2.6" fill={p.baseLight} />
          <circle cx="25.5" cy="14" r="2.8" fill={p.baseLight} />
          <circle cx="32" cy="12" r="3.1" fill={p.baseLight} />
          <circle cx="38.5" cy="14" r="2.8" fill={p.baseLight} />
          <circle cx="49.5" cy="18.5" r="2.6" fill={p.baseLight} />
          {/* Waist Ring */}
          <rect x="20.5" y="34" width="23" height="4" rx="2" fill={`url(#${baseGrad})`} />
          {/* Specular gleam */}
          <path d="M24 40L23 44.5" stroke={p.highlight} strokeWidth="2" opacity="0.75" />
          {/* Pedestal Base */}
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'rook' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Battlements */}
          <path
            d="M17 13H23V18H28.5V13H35.5V18H41V13H47V24L43 28V47H21V28L17 24V13Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Collar Band */}
          <rect x="20" y="25.5" width="24" height="3.8" rx="1.6" fill={`url(#${baseGrad})`} />
          {/* Masonry Highlight */}
          <path d="M25.5 32.5V43.5" stroke={p.highlight} strokeWidth="2.2" opacity="0.75" />
          <path d="M32 32.5V43.5" stroke={p.dark} strokeWidth="1.6" opacity="0.45" />
          {/* Pedestal Base */}
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'bishop' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Top Finial */}
          <circle cx="32" cy="11" r="3.4" fill={p.baseLight} />
          {/* Mitre Head */}
          <path
            d="M32 14.5C24 18.5 21 25.5 23.5 33.5H40.5C43 25.5 40 18.5 32 14.5Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Signature Diagonal Mitre Cleft */}
          <path d="M35.5 20.5L28.5 27.5" stroke={p.stroke} strokeWidth="3.2" />
          <path d="M35.5 20.5L28.5 27.5" stroke={p.rim} strokeWidth="1.3" opacity="0.85" />
          {/* Body Stem */}
          <path d="M24.5 35.5H39.5L43 47H21L24.5 35.5Z" fill={`url(#${bodyGrad})`} />
          {/* Collar */}
          <rect x="22" y="32.5" width="20" height="4" rx="2" fill={`url(#${baseGrad})`} />
          {/* Highlight */}
          <path d="M26.5 22.5C26 25 26 27.5 26.8 29.5" stroke={p.highlight} strokeWidth="1.8" opacity="0.8" />
          {/* Pedestal Base */}
          <path d="M17 47H47C48.5 47 49.5 48.2 49.5 49.8V52.5C49.5 54 48.2 55 46.5 55H17.5C15.8 55 14.5 54 14.5 52.5V49.8C14.5 48.2 15.5 47 17 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'knight' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Sculpted Staunton Horse Head & Neck */}
          <path
            d="M21 47C21.5 39 24.5 34.5 28 31.5C24.5 31.5 20 33 17 32.5C14.8 32.2 14.5 29.5 15.8 27.5C17.8 24.3 20.5 21 23.5 18.2L22.5 12.5C25.8 13.3 28.5 15 30.2 16.5C35.8 15.5 42.5 18.8 45.5 25.5C48 31.2 47.5 39.5 44.5 47H21Z"
            fill={`url(#${bodyGrad})`}
          />
          {/* Eye & Bridle */}
          <circle cx="24" cy="22.8" r="1.7" fill={p.rim} stroke="none" />
          {/* Mane Ridge Highlight */}
          <path
            d="M34.5 20.5C39.2 22.8 42.2 28.2 42.2 35.5C42.2 39 41.4 41.8 40.5 44"
            stroke={p.highlight}
            strokeWidth="2.1"
            opacity="0.78"
          />
          {/* Nostril accent */}
          <circle cx="18.2" cy="29.4" r="1" fill={p.stroke} stroke="none" />
          {/* Pedestal Base */}
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {isPawn && (
        <g stroke="#090D14" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer crisp ivory halo for effortless readability on walnut squares */}
          <circle cx="32" cy="20" r="8.8" fill={`url(#${bodyGrad})`} stroke={p.rim} strokeWidth="2.2" />
          {/* Collar */}
          <rect x="23" y="28.5" width="18" height="4.2" rx="2.1" fill={`url(#${baseGrad})`} stroke="#090D14" strokeWidth="1.8" />
          {/* Flared Pawn Body */}
          <path
            d="M25.5 33H38.5L43 47H21L25.5 33Z"
            fill={`url(#${bodyGrad})`}
            stroke={p.rim}
            strokeWidth="2"
          />
          {/* Specular Pearl Gleam */}
          <path d="M28.2 17.2C29.2 15.6 31 15 32.5 15.2" stroke="#F8FAFC" strokeWidth="2" opacity="0.9" />
          <path d="M27.5 36.5L25.5 43.8" stroke="#CBD5E1" strokeWidth="1.8" opacity="0.7" />
          {/* Pedestal Base */}
          <path
            d="M17.5 47H46.5C48 47 49 48.2 49 49.8V52.5C49 54 47.8 55 46 55H18C16.2 55 15 54 15 52.5V49.8C15 48.2 16 47 17.5 47Z"
            fill={`url(#${baseGrad})`}
            stroke="#090D14"
            strokeWidth="1.8"
          />
        </g>
      )}
    </svg>
  );
}

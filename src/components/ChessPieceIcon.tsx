import { useId } from 'react';
import { ColorMode, PieceColor, PieceMood, PieceStyle, PieceType } from '../game/types';

interface ChessPieceIconProps {
  type: PieceType;
  pieceStyle?: PieceStyle;
  colorMode?: ColorMode;
  side?: PieceColor;
  quirkyEyes?: boolean;
  mood?: PieceMood;
  lookDx?: number;
  lookDy?: number;
  className?: string;
}

interface QuirkyPalette {
  bodyFill: string;
  shadeFill: string;
  highlight: string;
  outline: string;
  jewelFill?: string;
  outerRim?: string;
}

const QUIRKY_SIX_COLOR: Record<PieceType, QuirkyPalette> = {
  queen: {
    bodyFill: '#FB7185',
    shadeFill: '#BE123C',
    highlight: '#FFE4E6',
    outline: '#2C0612',
    jewelFill: '#FACC15',
  },
  rook: {
    bodyFill: '#60A5FA',
    shadeFill: '#1D4ED8',
    highlight: '#DBEAFE',
    outline: '#0A173B',
  },
  bishop: {
    bodyFill: '#34D399',
    shadeFill: '#047857',
    highlight: '#D1FAE5',
    outline: '#032219',
  },
  knight: {
    bodyFill: '#A78BFA',
    shadeFill: '#6D28D9',
    highlight: '#EDE9FE',
    outline: '#1E0B42',
  },
  king: {
    bodyFill: '#FDE047',
    shadeFill: '#D97706',
    highlight: '#FEF9C3',
    outline: '#361904',
  },
  pawn: {
    bodyFill: '#94A3B8',
    shadeFill: '#475569',
    highlight: '#F1F5F9',
    outline: '#0F172A',
  },
};

const QUIRKY_TWO_COLOR: Record<PieceColor, QuirkyPalette> = {
  w: {
    bodyFill: '#FFFBF2',
    shadeFill: '#E5DAC8',
    highlight: '#FFFFFF',
    outline: '#1D1E22',
    jewelFill: '#FACC15',
  },
  b: {
    bodyFill: '#242730',
    shadeFill: '#14161C',
    highlight: '#68718C',
    outline: '#0B0C0F',
    jewelFill: '#FACC15',
    outerRim: 'rgba(255, 255, 255, 0.34)',
  },
};

const STAUNTON_SIX_COLOR: Record<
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

const STAUNTON_TWO_COLOR: Record<
  PieceColor,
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
  w: {
    light: '#FFFDF7',
    mid: '#F3E7D2',
    dark: '#CDBBA0',
    stroke: '#1D1E22',
    rim: '#FFFFFF',
    highlight: '#FFFFFF',
    baseLight: '#F6D365',
    baseDark: '#B7791F',
  },
  b: {
    light: '#474D5E',
    mid: '#242730',
    dark: '#111318',
    stroke: '#090A0D',
    rim: '#D1D5DB',
    highlight: '#8B95B0',
    baseLight: '#6B7280',
    baseDark: '#1F2937',
  },
};

export function ChessPieceIcon({
  type,
  pieceStyle = 'quirky',
  colorMode = 'six-color',
  side = 'w',
  quirkyEyes = true,
  mood = 'normal',
  lookDx = 0,
  lookDy = 0,
  className = 'w-full h-full',
}: ChessPieceIconProps) {
  if (pieceStyle === 'staunton') {
    return (
      <StauntonPieceSvg
        type={type}
        colorMode={colorMode}
        side={side}
        className={className}
      />
    );
  }

  return (
    <QuirkyPieceSvg
      type={type}
      colorMode={colorMode}
      side={side}
      quirkyEyes={quirkyEyes}
      mood={mood}
      lookDx={lookDx}
      lookDy={lookDy}
      className={className}
    />
  );
}

function QuirkyPieceSvg({
  type,
  colorMode,
  side,
  quirkyEyes,
  mood,
  lookDx,
  lookDy,
  className,
}: {
  type: PieceType;
  colorMode: ColorMode;
  side: PieceColor;
  quirkyEyes: boolean;
  mood: PieceMood;
  lookDx: number;
  lookDy: number;
  className: string;
}) {
  const palette =
    colorMode === 'two-color' ? QUIRKY_TWO_COLOR[side] : QUIRKY_SIX_COLOR[type];

  const pedestalHalfW =
    type === 'pawn'
      ? 28
      : type === 'bishop'
        ? 29
        : type === 'queen'
          ? 31
          : type === 'king'
            ? 32
            : 30;

  return (
    <svg
      viewBox="-50 -52 100 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={
        palette.outerRim
          ? { filter: `drop-shadow(0 0 1px ${palette.outerRim})` }
          : undefined
      }
      aria-hidden="true"
    >
      {/* Grounding shadow */}
      <ellipse cx="0" cy="37" rx="28" ry="6.5" fill="#000000" fillOpacity="0.28" />

      {type === 'pawn' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Torso skirt */}
          <path
            d="M -24 32 Q -18 6 -11 -4 L 11 -4 Q 18 6 24 32 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Shading curve on right */}
          <path
            d="M 6 -2 Q 13 10 19 30 L 11 30 Q 7 12 2 -2 Z"
            fill={palette.shadeFill}
          />
          {/* Collar ring */}
          <rect
            x="-14"
            y="-9"
            width="28"
            height="7"
            rx="3.5"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="3.6"
          />
          {/* Round head */}
          <circle
            cx="0"
            cy="-21"
            r="15"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Gloss arc */}
          <path
            d="M -9.4 -25.7 A 4.5 4.5 0 0 1 -3 -29.1"
            stroke={palette.highlight}
            strokeWidth="2.6"
          />
        </g>
      )}

      {type === 'rook' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Tower shaft */}
          <path
            d="M -23 30 L -18 -14 L 18 -14 L 23 30 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Right shadow stripe */}
          <path d="M 8 -12 L 16 -12 L 20 28 L 11 28 Z" fill={palette.shadeFill} />
          {/* Battlement crown */}
          <path
            d="M -24 -14 L -24 -34 L -13 -34 L -13 -25 L -6 -25 L -6 -34 L 6 -34 L 6 -25 L 13 -25 L 13 -34 L 24 -34 L 24 -14 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Rim highlight */}
          <line
            x1="-18"
            y1="-18"
            x2="18"
            y2="-18"
            stroke={palette.highlight}
            strokeWidth="2.2"
          />
        </g>
      )}

      {type === 'knight' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Bold horse silhouette */}
          <path
            d="M -24 30 Q -22 8 -8 -4 L -24 1 Q -32 -2 -30 -11 L -16 -25 L -12 -39 L -1 -30 C 22 -32 30 -8 25 30 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Mane shade accent */}
          <path
            d="M 4 -27 C 18 -24 24 -4 20 27 L 12 27 C 15 0 10 -18 0 -24 Z"
            fill={palette.shadeFill}
          />
          {/* Nostril dot */}
          <circle cx="-23" cy="-7" r="2.2" fill={palette.outline} />
          {/* Snout highlight */}
          <line
            x1="-22"
            y1="-16"
            x2="-13"
            y2="-24"
            stroke={palette.highlight}
            strokeWidth="2.4"
          />
        </g>
      )}

      {type === 'bishop' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Robe body */}
          <path
            d="M -24 30 Q -20 4 -13 -4 L 13 -4 Q 20 4 24 30 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Mitre head */}
          <path
            d="M -16 -4 C -22 -20 -10 -34 0 -38 C 10 -34 22 -20 16 -4 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Diagonal mitre slash */}
          <line
            x1="4"
            y1="-29"
            x2="13"
            y2="-18"
            stroke={palette.outline}
            strokeWidth="3.4"
          />
          {/* Top finial orb */}
          <circle
            cx="0"
            cy="-42"
            r="4.8"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="3.2"
          />
          {/* Collar */}
          <rect
            x="-16"
            y="-7"
            width="32"
            height="6.5"
            rx="3"
            fill={palette.shadeFill}
            stroke={palette.outline}
            strokeWidth="3.2"
          />
          {/* Highlight */}
          <path
            d="M -10 -24 Q -7 -30 -2 -33"
            stroke={palette.highlight}
            strokeWidth="2.2"
          />
        </g>
      )}

      {type === 'queen' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Royal crown with 5 spikes */}
          <path
            d="M -24 30 L -19 -2 L -30 -27 L -14 -14 L -10 -33 L 0 -16 L 10 -33 L 14 -14 L 30 -27 L 19 -2 L 24 30 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Right side shading */}
          <path d="M 8 0 L 17 0 L 21 28 L 11 28 Z" fill={palette.shadeFill} />
          {/* Crown pearls */}
          {[
            [-30, -29],
            [-10, -36],
            [10, -36],
            [30, -29],
          ].map(([tx, ty], i) => (
            <circle
              key={i}
              cx={tx}
              cy={ty}
              r="4"
              fill={palette.bodyFill}
              stroke={palette.outline}
              strokeWidth="3"
            />
          ))}
          {/* Center jewel */}
          <circle
            cx="0"
            cy="-39"
            r="4.5"
            fill={palette.jewelFill ?? '#FACC15'}
            stroke={palette.outline}
            strokeWidth="3"
          />
          {/* Belt */}
          <rect
            x="-20"
            y="-4"
            width="40"
            height="6.5"
            rx="3"
            fill={palette.shadeFill}
            stroke={palette.outline}
            strokeWidth="3.2"
          />
          {/* Highlight */}
          <line
            x1="-14"
            y1="1"
            x2="-18"
            y2="24"
            stroke={palette.highlight}
            strokeWidth="2.2"
          />
        </g>
      )}

      {type === 'king' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* Cross on top */}
          <rect
            x="-3.8"
            y="-46"
            width="7.6"
            height="17"
            rx="2"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="3.4"
          />
          <rect
            x="-10"
            y="-41"
            width="20"
            height="6.5"
            rx="2"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="3.4"
          />
          {/* Imperial lobed crown */}
          <path
            d="M -24 30 L -19 -2 C -34 -14 -26 -32 -8 -28 Q 0 -34 8 -28 C 26 -32 34 -14 19 -2 L 24 30 Z"
            fill={palette.bodyFill}
            stroke={palette.outline}
            strokeWidth="4.2"
          />
          {/* Right shade */}
          <path d="M 7 -2 L 17 -2 L 21 28 L 11 28 Z" fill={palette.shadeFill} />
          {/* Royal headband */}
          <rect
            x="-20"
            y="-4"
            width="40"
            height="7"
            rx="3"
            fill={palette.shadeFill}
            stroke={palette.outline}
            strokeWidth="3.2"
          />
          {/* Rim highlight */}
          <path
            d="M -22 -16 Q -18 -25 -9 -24"
            stroke={palette.highlight}
            strokeWidth="2.4"
          />
        </g>
      )}

      {/* Pedestal base */}
      <g>
        <rect
          x={-pedestalHalfW}
          y={27}
          width={pedestalHalfW * 2}
          height={11}
          rx={5}
          fill={palette.bodyFill}
          stroke={palette.outline}
          strokeWidth="4"
        />
        <rect
          x={-pedestalHalfW + 3}
          y={33}
          width={pedestalHalfW * 2 - 6}
          height={3.5}
          rx={2}
          fill={palette.shadeFill}
        />
      </g>

      {/* Expressive LikeMakta Quirky Eyes */}
      {quirkyEyes && (
        <QuirkyEyesSvg type={type} mood={mood} lookDx={lookDx} lookDy={lookDy} />
      )}
    </svg>
  );
}

function QuirkyEyesSvg({
  type,
  mood,
  lookDx,
  lookDy,
}: {
  type: PieceType;
  mood: PieceMood;
  lookDx: number;
  lookDy: number;
}) {
  let cx = 0;
  let cy = -18;
  let spread = 6.2;
  let eyeR = 4.6;

  if (type === 'pawn') {
    cy = -21;
    spread = 5.4;
    eyeR = 4.2;
  } else if (type === 'rook') {
    cy = -4;
    spread = 6.8;
    eyeR = 4.6;
  } else if (type === 'knight') {
    cx = -7;
    cy = -17;
    spread = 5.4;
    eyeR = 4.3;
  } else if (type === 'bishop') {
    cy = -16;
    spread = 5.6;
    eyeR = 4.2;
  } else if (type === 'queen') {
    cy = 10;
    spread = 6.8;
    eyeR = 4.6;
  } else if (type === 'king') {
    cy = 10;
    spread = 7.0;
    eyeR = 4.8;
  }

  if (mood === 'cool') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect
          x={-spread - 6}
          y={-4.5}
          width={11}
          height={8}
          rx={2}
          fill="#09090B"
          stroke="#18181B"
          strokeWidth={1.8}
        />
        <rect
          x={spread - 5}
          y={-4.5}
          width={11}
          height={8}
          rx={2}
          fill="#09090B"
          stroke="#18181B"
          strokeWidth={1.8}
        />
        <line
          x1={-spread + 5}
          y1={-2}
          x2={spread - 5}
          y2={-2}
          stroke="#18181B"
          strokeWidth={2.4}
        />
        <path
          d={`M ${-spread - 3.5} -2 L ${-spread - 1} 1.5 M ${spread - 2.5} -2 L ${spread} 1.5`}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (mood === 'dizzy') {
    return (
      <g stroke="#EF4444" strokeWidth={2.6} strokeLinecap="round">
        {[-1, 1].map((s) => {
          const ex = cx + s * spread;
          return (
            <g key={s}>
              <line x1={ex - 3.5} y1={cy - 3.5} x2={ex + 3.5} y2={cy + 3.5} />
              <line x1={ex + 3.5} y1={cy - 3.5} x2={ex - 3.5} y2={cy + 3.5} />
            </g>
          );
        })}
      </g>
    );
  }

  const r = mood === 'shocked' ? eyeR * 1.32 : mood === 'excited' ? eyeR * 1.15 : eyeR;
  const pupilR = mood === 'shocked' ? 1.5 : 2.3;

  const mag = Math.hypot(lookDx, lookDy);
  const px = mag > 0.01 ? (lookDx / mag) * (r * 0.36) : 0;
  const py = mag > 0.01 ? (lookDy / mag) * (r * 0.36) : 0;

  return (
    <g>
      {[-1, 1].map((s) => {
        const ex = cx + s * spread;
        const jitterY = mood === 'confused' && s === 1 ? -1.4 : 0;
        return (
          <g key={s}>
            <circle
              cx={ex}
              cy={cy}
              r={r}
              fill="#FFFFFF"
              stroke="#141518"
              strokeWidth={1.8}
            />
            <circle
              cx={ex + px}
              cy={cy + py + jitterY}
              r={pupilR}
              fill="#111114"
            />
            <circle
              cx={ex + px - 0.8}
              cy={cy + py - 0.9 + jitterY}
              r={0.8}
              fill="#FFFFFF"
            />
          </g>
        );
      })}

      {mood === 'confused' && (
        <path
          d={`M ${cx - spread - 4} ${cy - r - 2.5} L ${cx - spread + 4} ${cy - r - 0.5} M ${cx + spread - 4} ${cy - r - 3.5} L ${cx + spread + 4} ${cy - r - 5}`}
          stroke="#E11D48"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      )}

      {mood === 'shocked' && (
        <path
          d={`M ${cx + spread + r + 5} ${cy - r - 4} Q ${cx + spread + r + 9} ${cy + 2} ${cx + spread + r + 5} ${cy + 4} Q ${cx + spread + r + 1} ${cy + 2} ${cx + spread + r + 5} ${cy - r - 4} Z`}
          fill="#38BDF8"
        />
      )}
    </g>
  );
}

function StauntonPieceSvg({
  type,
  colorMode,
  side,
  className,
}: {
  type: PieceType;
  colorMode: ColorMode;
  side: PieceColor;
  className: string;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'piece';
  const p =
    colorMode === 'two-color' ? STAUNTON_TWO_COLOR[side] : STAUNTON_SIX_COLOR[type];
  const bodyGrad = `gm-body-${uid}`;
  const baseGrad = `gm-base-${uid}`;
  const isPawn = type === 'pawn';
  const isDarkTwoColor = colorMode === 'two-color' && side === 'b';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={
        isDarkTwoColor
          ? { filter: 'drop-shadow(0 0 1px rgba(255,255,255,0.34))' }
          : undefined
      }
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

      <ellipse cx="32" cy="57" rx="19" ry="4" fill="#0B0E14" fillOpacity="0.42" />

      {type === 'king' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 6V16M27.5 10.5H36.5" stroke={p.stroke} strokeWidth="5.2" />
          <path d="M32 6V16M27.5 10.5H36.5" stroke={p.light} strokeWidth="2.4" />
          <path
            d="M21 20C21 16.5 25.5 15 32 15C38.5 15 43 16.5 43 20C43 24.5 39.5 29 38.5 32H25.5C24.5 29 21 24.5 21 20Z"
            fill={`url(#${bodyGrad})`}
          />
          <path d="M24 32H40L43 47H21L24 32Z" fill={`url(#${bodyGrad})`} />
          <rect x="22" y="30" width="20" height="4" rx="2" fill={`url(#${baseGrad})`} />
          <path d="M26 20.5C26 19 28.5 18 31 18" stroke={p.highlight} strokeWidth="1.8" opacity="0.85" />
          <path d="M27.5 36.5L26 44" stroke={p.highlight} strokeWidth="1.8" opacity="0.7" />
          <path d="M17 47H47C48.5 47 49.5 48.2 49.5 49.8V52.5C49.5 54 48.2 55 46.5 55H17.5C15.8 55 14.5 54 14.5 52.5V49.8C14.5 48.2 15.5 47 17 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'queen' && (
        <g stroke={p.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M15 21L22 33L25.5 17L32 31L38.5 17L42 33L49 21L44.5 47H19.5L15 21Z"
            fill={`url(#${bodyGrad})`}
          />
          <circle cx="14.5" cy="18.5" r="2.6" fill={p.baseLight} />
          <circle cx="25.5" cy="14" r="2.8" fill={p.baseLight} />
          <circle cx="32" cy="12" r="3.1" fill={p.baseLight} />
          <circle cx="38.5" cy="14" r="2.8" fill={p.baseLight} />
          <circle cx="49.5" cy="18.5" r="2.6" fill={p.baseLight} />
          <rect x="20.5" y="34" width="23" height="4" rx="2" fill={`url(#${baseGrad})`} />
          <path d="M24 40L23 44.5" stroke={p.highlight} strokeWidth="2" opacity="0.75" />
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'rook' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M17 13H23V18H28.5V13H35.5V18H41V13H47V24L43 28V47H21V28L17 24V13Z"
            fill={`url(#${bodyGrad})`}
          />
          <rect x="20" y="25.5" width="24" height="3.8" rx="1.6" fill={`url(#${baseGrad})`} />
          <path d="M25.5 32.5V43.5" stroke={p.highlight} strokeWidth="2.2" opacity="0.75" />
          <path d="M32 32.5V43.5" stroke={p.dark} strokeWidth="1.6" opacity="0.45" />
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'bishop' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="11" r="3.4" fill={p.baseLight} />
          <path
            d="M32 14.5C24 18.5 21 25.5 23.5 33.5H40.5C43 25.5 40 18.5 32 14.5Z"
            fill={`url(#${bodyGrad})`}
          />
          <path d="M35.5 20.5L28.5 27.5" stroke={p.stroke} strokeWidth="3.2" />
          <path d="M35.5 20.5L28.5 27.5" stroke={p.rim} strokeWidth="1.3" opacity="0.85" />
          <path d="M24.5 35.5H39.5L43 47H21L24.5 35.5Z" fill={`url(#${bodyGrad})`} />
          <rect x="22" y="32.5" width="20" height="4" rx="2" fill={`url(#${baseGrad})`} />
          <path d="M26.5 22.5C26 25 26 27.5 26.8 29.5" stroke={p.highlight} strokeWidth="1.8" opacity="0.8" />
          <path d="M17 47H47C48.5 47 49.5 48.2 49.5 49.8V52.5C49.5 54 48.2 55 46.5 55H17.5C15.8 55 14.5 54 14.5 52.5V49.8C14.5 48.2 15.5 47 17 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {type === 'knight' && (
        <g stroke={p.stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M21 47C21.5 39 24.5 34.5 28 31.5C24.5 31.5 20 33 17 32.5C14.8 32.2 14.5 29.5 15.8 27.5C17.8 24.3 20.5 21 23.5 18.2L22.5 12.5C25.8 13.3 28.5 15 30.2 16.5C35.8 15.5 42.5 18.8 45.5 25.5C48 31.2 47.5 39.5 44.5 47H21Z"
            fill={`url(#${bodyGrad})`}
          />
          <circle cx="24" cy="22.8" r="1.7" fill={p.rim} stroke="none" />
          <path
            d="M34.5 20.5C39.2 22.8 42.2 28.2 42.2 35.5C42.2 39 41.4 41.8 40.5 44"
            stroke={p.highlight}
            strokeWidth="2.1"
            opacity="0.78"
          />
          <circle cx="18.2" cy="29.4" r="1" fill={p.stroke} stroke="none" />
          <path d="M16.5 47H47.5C49 47 50 48.2 50 49.8V52.5C50 54 48.8 55 47 55H17C15.2 55 14 54 14 52.5V49.8C14 48.2 15 47 16.5 47Z" fill={`url(#${baseGrad})`} />
        </g>
      )}

      {isPawn && (
        <g stroke={p.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="20" r="8.8" fill={`url(#${bodyGrad})`} stroke={p.rim} strokeWidth="2.2" />
          <rect x="23" y="28.5" width="18" height="4.2" rx="2.1" fill={`url(#${baseGrad})`} stroke={p.stroke} strokeWidth="1.8" />
          <path
            d="M25.5 33H38.5L43 47H21L25.5 33Z"
            fill={`url(#${bodyGrad})`}
            stroke={p.rim}
            strokeWidth="2"
          />
          <path d="M28.2 17.2C29.2 15.6 31 15 32.5 15.2" stroke={p.highlight} strokeWidth="2" opacity="0.9" />
          <path d="M27.5 36.5L25.5 43.8" stroke={p.highlight} strokeWidth="1.8" opacity="0.7" />
          <path
            d="M17.5 47H46.5C48 47 49 48.2 49 49.8V52.5C49 54 47.8 55 46 55H18C16.2 55 15 54 15 52.5V49.8C15 48.2 16 47 17.5 47Z"
            fill={`url(#${baseGrad})`}
            stroke={p.stroke}
            strokeWidth="1.8"
          />
        </g>
      )}
    </svg>
  );
}

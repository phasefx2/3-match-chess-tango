import { useMemo } from 'react';
import { MATERIAL_SORT_ORDER } from '../game/chessRules';
import { DuelTargetMargin, PieceColor, PieceStyle, PieceType } from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';

interface CapturedTrayProps {
  side: PieceColor;
  capturedPieces: PieceType[];
  advantage: number;
  isPlayer?: boolean;
  targetMargin?: DuelTargetMargin;
  pieceStyle: PieceStyle;
  quirkyEyes: boolean;
  accentHex?: string;
}

export function CapturedTray({
  side,
  capturedPieces,
  advantage,
  isPlayer = false,
  targetMargin,
  pieceStyle,
  quirkyEyes,
  accentHex = '#F0A23A',
}: CapturedTrayProps) {
  const sorted = useMemo(() => {
    const rank = new Map<PieceType, number>();
    MATERIAL_SORT_ORDER.forEach((t, idx) => rank.set(t, idx));
    return [...capturedPieces].sort((a, b) => (rank.get(a) ?? 99) - (rank.get(b) ?? 99));
  }, [capturedPieces]);

  // Captured pieces shown in a player's tray are of the opposite color!
  const capturedColor: PieceColor = side === 'w' ? 'b' : 'w';
  const sideLabel = side === 'w' ? 'White' : 'Black';

  return (
    <div className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg bg-[#141820]/90 border border-white/10 min-h-[34px]">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span
          className={`w-3 h-3 rounded-full shrink-0 border ${
            side === 'w'
              ? 'bg-[#FFFBF2] border-[#1D1E22]'
              : 'bg-[#242730] border-[#8B95B0]'
          }`}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold text-[#F1ECE2] whitespace-nowrap">
          {sideLabel}
        </span>
        {isPlayer && (
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide text-[#11151B] whitespace-nowrap"
            style={{ backgroundColor: accentHex }}
          >
            You
          </span>
        )}

        <div className="flex items-center flex-wrap gap-0.5 min-w-0 ml-1">
          {sorted.length === 0 ? (
            <span className="text-[11px] text-[#7D7870] italic truncate">
              No captures yet
            </span>
          ) : (
            sorted.map((type, idx) => (
              <div
                key={`${type}-${idx}`}
                className="w-5 h-5 shrink-0"
                title={`Captured ${capturedColor === 'w' ? 'White' : 'Black'} ${type}`}
              >
                <ChessPieceIcon
                  type={type}
                  pieceStyle={pieceStyle}
                  colorMode="two-color"
                  side={capturedColor}
                  quirkyEyes={quirkyEyes}
                  mood="shocked"
                />
              </div>
            ))
          )}
        </div>
      </div>

      {advantage > 0 && (
        <div
          className="px-2 py-0.5 rounded-md bg-[#222834] border border-white/10 font-mono tabular-nums text-xs font-semibold whitespace-nowrap shrink-0"
          style={{ color: accentHex }}
        >
          {targetMargin ? `+${advantage} / +${targetMargin}` : `+${advantage}`}
        </div>
      )}
    </div>
  );
}

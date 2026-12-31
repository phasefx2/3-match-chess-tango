import { PIECE_META } from '../game/chessRules';
import { BOARD_THEMES, BoardThemeSpec } from '../game/themes';
import { ColorMode, PieceColor, PieceStyle, PieceType } from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';

interface MovementPreviewGridProps {
  type: PieceType;
  size?: 'sm' | 'md';
  pieceStyle?: PieceStyle;
  colorMode?: ColorMode;
  side?: PieceColor;
  quirkyEyes?: boolean;
  boardTheme?: BoardThemeSpec;
  flipped?: boolean;
}

export function MovementPreviewGrid({
  type,
  size = 'sm',
  pieceStyle = 'quirky',
  colorMode = 'six-color',
  side = 'w',
  quirkyEyes = true,
  boardTheme = BOARD_THEMES.walnut,
  flipped = false,
}: MovementPreviewGridProps) {
  const meta = PIECE_META[type];
  const invertPawn =
    type === 'pawn' &&
    ((colorMode === 'two-color' && side === 'b' && !flipped) ||
      ((colorMode !== 'two-color' || side === 'w') && flipped));

  const targetSet = new Set(
    meta.previewTargets.map(([r, c]) => {
      const displayR = invertPawn ? 4 - r : r;
      return `${displayR},${c}`;
    })
  );
  const doubleRow = invertPawn ? 4 : 0;
  const cellSize = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';

  return (
    <div
      className="inline-grid grid-cols-5 rounded-md overflow-hidden border shrink-0"
      style={{ borderColor: boardTheme.frameBorder }}
      role="img"
      aria-label={`${meta.name} movement pattern: ${meta.movementSummary}`}
    >
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => {
          const isLight = (r + c) % 2 === 0;
          const isCenter = r === 2 && c === 2;
          const isTarget = targetSet.has(`${r},${c}`);
          const isPawnDouble = type === 'pawn' && r === doubleRow && c === 2;

          return (
            <div
              key={`${r}-${c}`}
              className={`${cellSize} relative flex items-center justify-center`}
              style={{
                backgroundColor: isCenter
                  ? `${boardTheme.accent}55`
                  : isLight
                    ? boardTheme.lightSquare
                    : boardTheme.darkSquare,
              }}
            >
              {isCenter && (
                <div className="w-[84%] h-[84%]">
                  <ChessPieceIcon
                    type={type}
                    pieceStyle={pieceStyle}
                    colorMode={colorMode}
                    side={side}
                    quirkyEyes={quirkyEyes}
                  />
                </div>
              )}
              {isTarget && (
                <span
                  className={`rounded-full ${
                    isPawnDouble
                      ? 'w-2 h-2 border-2 bg-[#14181F]/80'
                      : 'w-2.5 h-2.5 shadow-[0_0_0_2px_rgba(20,24,31,0.55)]'
                  }`}
                  style={
                    isPawnDouble
                      ? { borderColor: boardTheme.accent }
                      : { backgroundColor: boardTheme.accent }
                  }
                />
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

import { PIECE_META } from '../game/chessRules';
import { PieceType } from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';

interface MovementPreviewGridProps {
  type: PieceType;
  size?: 'sm' | 'md';
}

export function MovementPreviewGrid({ type, size = 'sm' }: MovementPreviewGridProps) {
  const meta = PIECE_META[type];
  const targetSet = new Set(meta.previewTargets.map(([r, c]) => `${r},${c}`));
  const cellSize = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';

  return (
    <div
      className="inline-grid grid-cols-5 rounded-md overflow-hidden border border-[#3B332B] shrink-0"
      role="img"
      aria-label={`${meta.name} movement pattern: ${meta.movementSummary}`}
    >
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => {
          const isLight = (r + c) % 2 === 0;
          const isCenter = r === 2 && c === 2;
          const isTarget = targetSet.has(`${r},${c}`);
          const isPawnDouble = type === 'pawn' && r === 0 && c === 2;

          return (
            <div
              key={`${r}-${c}`}
              className={`${cellSize} relative flex items-center justify-center ${
                isCenter
                  ? 'bg-[#D99B26]/35'
                  : isLight
                    ? 'bg-[#EAE2D1]'
                    : 'bg-[#81654F]'
              }`}
            >
              {isCenter && (
                <div className="w-[82%] h-[82%]">
                  <ChessPieceIcon type={type} />
                </div>
              )}
              {isTarget && (
                <span
                  className={`rounded-full ${
                    isPawnDouble
                      ? 'w-2 h-2 border-2 border-[#D99B26] bg-[#14181F]/80'
                      : 'w-2.5 h-2.5 bg-[#D99B26] shadow-[0_0_0_2px_rgba(20,24,31,0.55)]'
                  }`}
                />
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

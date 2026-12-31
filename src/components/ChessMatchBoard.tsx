import React, { useMemo, useRef, useState } from 'react';
import { BOARD_SIZE, coordsEqual, FILES, PIECE_META, RANKS, toAlgebraic } from '../game/chessRules';
import { BoardGrid, BoardPiece, Coord, FloatingCallout, ValidSwap } from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';

interface ChessMatchBoardProps {
  board: BoardGrid;
  selected: Coord | null;
  legalTargets: Coord[];
  hintSwap: ValidSwap | null;
  lastSwap: { from: Coord; to: Coord } | null;
  clearingKeys: Set<string>;
  floatingCallouts: FloatingCallout[];
  isAnimating: boolean;
  onSquareClick: (coord: Coord) => void;
  onDirectSwap: (from: Coord, to: Coord) => void;
  onHoverPiece: (coord: Coord | null) => void;
}

export function ChessMatchBoard({
  board,
  selected,
  legalTargets,
  hintSwap,
  lastSwap,
  clearingKeys,
  floatingCallouts,
  isAnimating,
  onSquareClick,
  onDirectSwap,
  onHoverPiece,
}: ChessMatchBoardProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const dragStartRef = useRef<{ coord: Coord; x: number; y: number; dragged: boolean } | null>(null);

  const legalTargetSet = useMemo(() => {
    const s = new Set<string>();
    for (const t of legalTargets) {
      s.add(`${t.row},${t.col}`);
    }
    return s;
  }, [legalTargets]);

  const pieces = useMemo(() => {
    const list: BoardPiece[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const p = board[r][c];
        if (p) list.push(p);
      }
    }
    // Stable sort by id so React DOM nodes stay anchored during swaps/gravity
    list.sort((a, b) => a.id - b.id);
    return list;
  }, [board]);

  const selectedPiece = selected ? board[selected.row]?.[selected.col] ?? null : null;

  // Build trajectory line for hovered legal target OR active hint
  const trajectory = useMemo(() => {
    if (selected && hoveredCoord && legalTargetSet.has(`${hoveredCoord.row},${hoveredCoord.col}`)) {
      return {
        from: selected,
        to: hoveredCoord,
        isKnight: selectedPiece?.type === 'knight',
        isHint: false,
      };
    }
    if (hintSwap) {
      return {
        from: hintSwap.from,
        to: hintSwap.to,
        isKnight: hintSwap.pieceType === 'knight',
        isHint: true,
      };
    }
    return null;
  }, [selected, hoveredCoord, legalTargetSet, selectedPiece, hintSwap]);

  const getCoordFromPointer = (clientX: number, clientY: number): Coord | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) return null;
    const col = Math.min(BOARD_SIZE - 1, Math.max(0, Math.floor((relX / rect.width) * BOARD_SIZE)));
    const row = Math.min(BOARD_SIZE - 1, Math.max(0, Math.floor((relY / rect.height) * BOARD_SIZE)));
    return { row, col };
  };

  const handlePointerDown = (coord: Coord, e: React.PointerEvent) => {
    if (isAnimating) return;
    if (e.button !== 0) return;

    // If clicking a legal swap target of the currently selected piece, handle immediately via click
    if (selected && legalTargetSet.has(`${coord.row},${coord.col}`)) {
      dragStartRef.current = null;
      onSquareClick(coord);
      return;
    }

    dragStartRef.current = {
      coord,
      x: e.clientX,
      y: e.clientY,
      dragged: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const start = dragStartRef.current;
    if (!start || isAnimating) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.dragged && Math.hypot(dx, dy) > 14) {
      start.dragged = true;
      // Select the dragged piece immediately so its legal targets light up while dragging
      if (!coordsEqual(selected, start.coord)) {
        onSquareClick(start.coord);
      }
    }

    if (start.dragged) {
      const over = getCoordFromPointer(e.clientX, e.clientY);
      setHoveredCoord(over);
    }
  };

  const handlePointerUp = (coord: Coord, e: React.PointerEvent) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || isAnimating) return;

    if (start.dragged) {
      const dropCoord = getCoordFromPointer(e.clientX, e.clientY);
      if (dropCoord && !coordsEqual(dropCoord, start.coord)) {
        onDirectSwap(start.coord, dropCoord);
      }
      return;
    }

    onSquareClick(coord);
  };

  const buildTrajectoryPath = (from: Coord, to: Coord, isKnight: boolean) => {
    const x1 = (from.col + 0.5) * 100;
    const y1 = (from.row + 0.5) * 100;
    const x2 = (to.col + 0.5) * 100;
    const y2 = (to.row + 0.5) * 100;

    if (isKnight) {
      const dRow = Math.abs(to.row - from.row);
      const dCol = Math.abs(to.col - from.col);
      // Bend along the 2-square leg first for classic L-shape visual clarity
      const midX = dCol === 2 ? x2 : x1;
      const midY = dRow === 2 ? y2 : y1;
      return `M ${x1} ${y1} L ${midX} ${midY} L ${x2} ${y2}`;
    }

    return `M ${x1} ${y1} L ${x2} ${y2}`;
  };

  return (
    <div className="relative select-none">
      {/* Walnut Tournament Frame */}
      <div className="rounded-xl bg-[#271E17] p-2.5 sm:p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.6)] border border-[#46362A]">
        <div className="flex">
          {/* Left Rank Labels (8 to 1) */}
          <div className="hidden sm:grid grid-rows-8 pr-2.5 text-[11px] font-mono tabular-nums text-[#A69784]">
            {RANKS.map((rank) => (
              <div key={rank} className="flex items-center justify-center leading-none">
                {rank}
              </div>
            ))}
          </div>

          <div className="flex-1">
            {/* Inner Gold Hairline Inset */}
            <div className="rounded-md p-[2px] bg-[#594433]">
              <div
                ref={gridRef}
                onPointerMove={handlePointerMove}
                onPointerCancel={() => {
                  dragStartRef.current = null;
                }}
                onPointerLeave={() => {
                  setHoveredCoord(null);
                  onHoverPiece(null);
                  dragStartRef.current = null;
                }}
                className="relative aspect-square w-full overflow-hidden rounded-[4px] touch-none"
              >
                {/* Layer 1: 8x8 Interactive Squares */}
                <div className="relative z-0 grid grid-cols-8 grid-rows-8 w-full h-full">
                  {Array.from({ length: BOARD_SIZE }, (_, row) =>
                    Array.from({ length: BOARD_SIZE }, (_, col) => {
                      const isLight = (row + col) % 2 === 0;
                      const key = `${row},${col}`;
                      const coord = { row, col };
                      const isSelected = coordsEqual(selected, coord);
                      const isLegalTarget = legalTargetSet.has(key);
                      const isHovered = coordsEqual(hoveredCoord, coord);
                      const isHintFrom = hintSwap ? coordsEqual(hintSwap.from, coord) : false;
                      const isHintTo = hintSwap ? coordsEqual(hintSwap.to, coord) : false;
                      const isLastSwap =
                        lastSwap &&
                        (coordsEqual(lastSwap.from, coord) || coordsEqual(lastSwap.to, coord));
                      const isClearing = clearingKeys.has(key);
                      const piece = board[row][col];

                      const squareLabel = piece
                        ? `${toAlgebraic(coord)}: ${PIECE_META[piece.type].name}${
                            isLegalTarget ? ' (legal swap target)' : ''
                          }`
                        : toAlgebraic(coord);

                      return (
                        <button
                          key={key}
                          type="button"
                          aria-label={squareLabel}
                          onPointerDown={(e) => handlePointerDown(coord, e)}
                          onPointerUp={(e) => handlePointerUp(coord, e)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSquareClick(coord);
                            }
                          }}
                          onPointerEnter={() => {
                            setHoveredCoord(coord);
                            onHoverPiece(coord);
                          }}
                          className={`relative w-full h-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F5C04F] transition-colors duration-150 cursor-pointer ${
                            isLight ? 'bg-[#EBE3D2]' : 'bg-[#836750]'
                          }`}
                        >
                          {/* Last swap subtle warm highlight */}
                          {isLastSwap && !isSelected && (
                            <span
                              className="absolute inset-0 bg-[#D99B26]/20 pointer-events-none"
                              aria-hidden="true"
                            />
                          )}

                          {/* Selected piece glow */}
                          {isSelected && (
                            <span
                              className="absolute inset-0 bg-[#D99B26]/42 ring-[3px] ring-inset ring-[#F6C453] pointer-events-none"
                              aria-hidden="true"
                            />
                          )}

                          {/* Legal chess swap target indicator */}
                          {isLegalTarget && !isSelected && (
                            <>
                              <span
                                className={`absolute inset-0 pointer-events-none transition-opacity duration-150 ${
                                  isHovered ? 'bg-[#D99B26]/38' : 'bg-[#D99B26]/14'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`absolute inset-[5px] rounded-full border-2 pointer-events-none transition-transform duration-150 ${
                                  isHovered
                                    ? 'border-[#1A140F] scale-95 bg-[#F6C453]/25'
                                    : isLight
                                      ? 'border-[#9A6708]/75'
                                      : 'border-[#F7D174]/85'
                                }`}
                                aria-hidden="true"
                              />
                            </>
                          )}

                          {/* Hint highlight */}
                          {(isHintFrom || isHintTo) && !isSelected && (
                            <span
                              className={`absolute inset-[3px] rounded-[4px] border-[3px] pointer-events-none gm-hint-active ${
                                isHintFrom
                                  ? 'border-[#F5C04F] bg-[#F5C04F]/25'
                                  : 'border-[#10B981] bg-[#10B981]/22'
                              }`}
                              aria-hidden="true"
                            />
                          )}

                          {/* Match clear burst ring */}
                          {isClearing && (
                            <span
                              className="absolute inset-[10%] rounded-full border-[3px] border-[#FDE047] bg-[#F59E0B]/30 gm-burst-ring pointer-events-none"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Layer 2: SVG Trajectory Preview Overlay */}
                {trajectory && (
                  <svg
                    viewBox="0 0 800 800"
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    aria-hidden="true"
                  >
                    <path
                      d={buildTrajectoryPath(trajectory.from, trajectory.to, trajectory.isKnight)}
                      fill="none"
                      stroke="#14181F"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity="0.45"
                    />
                    <path
                      d={buildTrajectoryPath(trajectory.from, trajectory.to, trajectory.isKnight)}
                      fill="none"
                      stroke={trajectory.isHint ? '#34D399' : '#F6C453'}
                      strokeWidth="6"
                      strokeDasharray={trajectory.isHint ? '14 10' : 'none'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={(trajectory.from.col + 0.5) * 100}
                      cy={(trajectory.from.row + 0.5) * 100}
                      r="11"
                      fill={trajectory.isHint ? '#34D399' : '#F6C453'}
                      stroke="#14181F"
                      strokeWidth="4"
                    />
                    <circle
                      cx={(trajectory.to.col + 0.5) * 100}
                      cy={(trajectory.to.row + 0.5) * 100}
                      r="14"
                      fill={trajectory.isHint ? '#34D399' : '#F6C453'}
                      stroke="#14181F"
                      strokeWidth="4"
                    />
                  </svg>
                )}

                {/* Layer 3: Animated Staunton Pieces */}
                <div className="absolute inset-0 pointer-events-none z-20">
                  {pieces.map((piece) => {
                    const isSel = selected?.row === piece.row && selected?.col === piece.col;
                    const isLegal = legalTargetSet.has(`${piece.row},${piece.col}`);
                    const isClear = clearingKeys.has(`${piece.row},${piece.col}`);

                    return (
                      <div
                        key={piece.id}
                        style={{
                          transform: `translate3d(${piece.col * 100}%, ${piece.row * 100}%, 0)`,
                        }}
                        className="absolute top-0 left-0 w-[12.5%] h-[12.5%] flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                      >
                        <div
                          className={`w-[86%] h-[86%] transition-transform duration-150 ${
                            isClear
                              ? 'gm-piece-clearing'
                              : piece.isNew
                                ? 'gm-drop-enter'
                                : ''
                          } ${
                            isSel
                              ? 'scale-110 -translate-y-[3px] drop-shadow-[0_10px_10px_rgba(0,0,0,0.55)]'
                              : isLegal
                                ? 'scale-105 drop-shadow-[0_4px_5px_rgba(0,0,0,0.38)]'
                                : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]'
                          }`}
                        >
                          <ChessPieceIcon type={piece.type} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Layer 4: Floating Tactical Score & Bonus Callouts */}
                <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
                  {floatingCallouts.map((callout) => {
                    const leftPct = Math.min(84, Math.max(16, (callout.col + 0.5) * 12.5));
                    const topPct = Math.min(86, Math.max(12, (callout.row + 0.35) * 12.5));
                    const accentColor =
                      callout.accent === 'gold'
                        ? 'text-[#FDE047]'
                        : callout.accent === 'crimson'
                          ? 'text-[#FDA4AF]'
                          : callout.accent === 'emerald'
                            ? 'text-[#6EE7B7]'
                            : 'text-[#F8FAFC]';

                    return (
                      <div
                        key={callout.id}
                        style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                        className="absolute gm-float-text text-center whitespace-nowrap"
                      >
                        <div
                          className={`font-mono tabular-nums text-base sm:text-lg font-semibold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${accentColor}`}
                        >
                          {callout.text}
                        </div>
                        {callout.subtext && (
                          <div className="text-[11px] font-semibold text-[#F8F3E8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                            {callout.subtext}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom File Labels (a to h) */}
            <div className="hidden sm:grid grid-cols-8 pt-2 text-[11px] font-mono text-[#A69784]">
              {FILES.map((file) => (
                <div key={file} className="text-center leading-none">
                  {file}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

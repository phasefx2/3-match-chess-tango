import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_SIZE, coordsEqual, FILES, PIECE_META, RANKS, toAlgebraic } from '../game/chessRules';
import { computeMaterialAdvantage } from '../game/engine';
import { BoardThemeSpec } from '../game/themes';
import {
  BoardGrid,
  BoardPiece,
  CapturedPiecesState,
  ColorMode,
  Coord,
  DuelTargetMargin,
  FloatingCallout,
  MoveMechanic,
  PieceColor,
  PieceMood,
  PieceStyle,
  PieceType,
  SwapAnimState,
  ValidSwap,
} from '../game/types';
import { CapturedTray } from './CapturedTray';
import { ChessPieceIcon } from './ChessPieceIcon';

interface ChessMatchBoardProps {
  board: BoardGrid;
  boardTheme: BoardThemeSpec;
  pieceStyle: PieceStyle;
  quirkyEyes: boolean;
  colorMode: ColorMode;
  moveMechanic: MoveMechanic;
  flipped: boolean;
  captured?: CapturedPiecesState;
  duelSide?: PieceColor | null;
  duelTarget?: DuelTargetMargin;
  selected: Coord | null;
  legalTargets: Coord[];
  hintSwap: ValidSwap | null;
  lastSwap: { from: Coord; to: Coord } | null;
  swapAnim: SwapAnimState | null;
  clearingKeys: Set<string>;
  celebrationKeys: Set<string>;
  boardShake: boolean;
  confettiAnchor: Coord | null;
  floatingCallouts: FloatingCallout[];
  isAnimating: boolean;
  onSquareClick: (coord: Coord) => void;
  onDirectSwap: (from: Coord, to: Coord) => void;
  onHoverPiece: (coord: Coord | null) => void;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Ports LikeMakta's computeQuirkyPieceTransform physics for SVG pieces:
 * Windup anticipation squash -> energetic flight (Knight 360 flip, Pawn hop, Slider lean) -> elastic land.
 */
function computeQuirkyTransform(
  type: PieceType,
  progress: number,
  dx: number,
  dy: number
): {
  travelT: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  liftPct: number;
} {
  const windupEnd = 0.12;
  const flightEnd = 0.68;
  const dirSign = dx !== 0 ? Math.sign(dx) : dy < 0 ? 1 : -1;

  if (progress < windupEnd) {
    const w = progress / windupEnd;
    const squash = Math.sin(w * Math.PI) * 0.14;
    return {
      travelT: 0,
      scaleX: 1 + squash,
      scaleY: 1 - squash,
      rotationDeg: -dirSign * squash * 38,
      liftPct: 0,
    };
  }

  if (progress < flightEnd) {
    const f = (progress - windupEnd) / (flightEnd - windupEnd);
    const travelT = easeInOutQuad(f);
    const arc = Math.sin(f * Math.PI);

    if (type === 'knight') {
      return {
        travelT,
        scaleX: 1 - arc * 0.14,
        scaleY: 1 + arc * 0.2,
        rotationDeg: dirSign * f * 360,
        liftPct: arc * 42,
      };
    }

    if (type === 'pawn') {
      return {
        travelT,
        scaleX: 1 - arc * 0.1,
        scaleY: 1 + arc * 0.16,
        rotationDeg: dirSign * arc * 11,
        liftPct: arc * 22,
      };
    }

    return {
      travelT,
      scaleX: 1 + arc * 0.12,
      scaleY: 1 - arc * 0.08,
      rotationDeg: dirSign * arc * 9,
      liftPct: arc * 16,
    };
  }

  const land = (progress - flightEnd) / (1 - flightEnd);
  const bounce = Math.sin(land * Math.PI * 2) * Math.exp(-land * 3.6);
  return {
    travelT: 1,
    scaleX: 1 + bounce * 0.24,
    scaleY: 1 - bounce * 0.22,
    rotationDeg: dirSign * bounce * 5,
    liftPct: Math.max(0, -bounce * 4),
  };
}

const CONFETTI_PARTICLES = [
  { tx: '-42px', ty: '-52px', rot: '-210deg', color: '#FACC15' },
  { tx: '44px', ty: '-48px', rot: '220deg', color: '#FB7185' },
  { tx: '-56px', ty: '-14px', rot: '-160deg', color: '#34D399' },
  { tx: '58px', ty: '-10px', rot: '180deg', color: '#60A5FA' },
  { tx: '-26px', ty: '40px', rot: '-140deg', color: '#A78BFA' },
  { tx: '28px', ty: '42px', rot: '165deg', color: '#F97316' },
  { tx: '0px', ty: '-62px', rot: '290deg', color: '#FDE047' },
  { tx: '0px', ty: '48px', rot: '-250deg', color: '#38BDF8' },
];

export function ChessMatchBoard({
  board,
  boardTheme,
  pieceStyle,
  quirkyEyes,
  colorMode,
  moveMechanic,
  flipped,
  captured,
  duelSide = null,
  duelTarget,
  selected,
  legalTargets,
  hintSwap,
  lastSwap,
  swapAnim,
  clearingKeys,
  celebrationKeys,
  boardShake,
  confettiAnchor,
  floatingCallouts,
  isAnimating,
  onSquareClick,
  onDirectSwap,
  onHoverPiece,
}: ChessMatchBoardProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const [animProgress, setAnimProgress] = useState(1);
  const dragStartRef = useRef<{ coord: Coord; x: number; y: number; dragged: boolean } | null>(null);

  // Run rAF physics curve during swaps when in Quirky mode
  useEffect(() => {
    if (!swapAnim || pieceStyle !== 'quirky') {
      setAnimProgress(1);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setAnimProgress(1);
      return;
    }

    let rafId = 0;
    const duration = 220;
    const start = performance.now();
    setAnimProgress(0);

    const tick = (now: number) => {
      const p = clamp01((now - start) / duration);
      setAnimProgress(p);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [swapAnim, pieceStyle]);

  const toDisplayRow = (row: number) => (flipped ? BOARD_SIZE - 1 - row : row);
  const toDisplayCol = (col: number) => (flipped ? BOARD_SIZE - 1 - col : col);
  const fromDisplayRow = (dRow: number) => (flipped ? BOARD_SIZE - 1 - dRow : dRow);
  const fromDisplayCol = (dCol: number) => (flipped ? BOARD_SIZE - 1 - dCol : dCol);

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
    list.sort((a, b) => a.id - b.id);
    return list;
  }, [board]);

  const selectedPiece = selected ? board[selected.row]?.[selected.col] ?? null : null;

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
    const dCol = Math.min(BOARD_SIZE - 1, Math.max(0, Math.floor((relX / rect.width) * BOARD_SIZE)));
    const dRow = Math.min(BOARD_SIZE - 1, Math.max(0, Math.floor((relY / rect.height) * BOARD_SIZE)));
    return { row: fromDisplayRow(dRow), col: fromDisplayCol(dCol) };
  };

  const handlePointerDown = (coord: Coord, e: React.PointerEvent) => {
    if (isAnimating) return;
    if (e.button !== 0) return;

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
    const x1 = (toDisplayCol(from.col) + 0.5) * 100;
    const y1 = (toDisplayRow(from.row) + 0.5) * 100;
    const x2 = (toDisplayCol(to.col) + 0.5) * 100;
    const y2 = (toDisplayRow(to.row) + 0.5) * 100;

    if (isKnight) {
      const dRow = Math.abs(to.row - from.row);
      const dCol = Math.abs(to.col - from.col);
      const midX = dCol === 2 ? x2 : x1;
      const midY = dRow === 2 ? y2 : y1;
      return `M ${x1} ${y1} L ${midX} ${midY} L ${x2} ${y2}`;
    }

    return `M ${x1} ${y1} L ${x2} ${y2}`;
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  const netAdv = captured ? computeMaterialAdvantage(captured) : 0;
  const topSide: PieceColor = flipped ? 'w' : 'b';
  const bottomSide: PieceColor = flipped ? 'b' : 'w';

  const topAdv = topSide === 'w' ? Math.max(0, netAdv) : Math.max(0, -netAdv);
  const bottomAdv = bottomSide === 'w' ? Math.max(0, netAdv) : Math.max(0, -netAdv);

  const gazeTarget = selected ?? hoveredCoord;

  return (
    <div className="relative select-none space-y-2">
      {/* Top Captured Pieces Edge Tray (2-Color / Duel Mode) */}
      {colorMode === 'two-color' && captured && (
        <CapturedTray
          side={topSide}
          capturedPieces={topSide === 'w' ? captured.byWhite : captured.byBlack}
          advantage={topAdv}
          isPlayer={duelSide === topSide}
          targetMargin={duelSide ? duelTarget : undefined}
          pieceStyle={pieceStyle}
          quirkyEyes={quirkyEyes}
          accentHex={boardTheme.accent}
        />
      )}

      {/* Board Frame */}
      <div
        className={`rounded-xl p-2.5 sm:p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.6)] border transition-colors ${
          boardShake ? 'gm-board-shake' : ''
        }`}
        style={{
          backgroundColor: boardTheme.frameBg,
          borderColor: boardTheme.frameBorder,
        }}
      >
        <div className="flex">
          {/* Left Rank Labels */}
          <div className="hidden sm:grid grid-rows-8 pr-2.5 text-[11px] font-mono tabular-nums text-[#C9C1B4]">
            {displayRanks.map((rank) => (
              <div key={rank} className="flex items-center justify-center leading-none">
                {rank}
              </div>
            ))}
          </div>

          <div className="flex-1">
            <div
              className="rounded-md p-[2px]"
              style={{ backgroundColor: boardTheme.frameBorder }}
            >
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
                  {Array.from({ length: BOARD_SIZE }, (_, dRow) =>
                    Array.from({ length: BOARD_SIZE }, (_, dCol) => {
                      const row = fromDisplayRow(dRow);
                      const col = fromDisplayCol(dCol);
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
                        ? `${toAlgebraic(coord)}: ${
                            colorMode === 'two-color'
                              ? piece.color === 'w'
                                ? 'White '
                                : 'Black '
                              : ''
                          }${PIECE_META[piece.type].name}${
                            isLegalTarget
                              ? moveMechanic === 'capture'
                                ? ' (legal capture target)'
                                : ' (legal swap target)'
                              : ''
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
                          style={{
                            backgroundColor: isLight
                              ? boardTheme.lightSquare
                              : boardTheme.darkSquare,
                          }}
                          className="relative w-full h-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F5C04F] transition-colors duration-150 cursor-pointer"
                        >
                          {/* Last swap highlight */}
                          {isLastSwap && !isSelected && (
                            <span
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                backgroundColor: isLight
                                  ? boardTheme.lastMoveLight
                                  : boardTheme.lastMoveDark,
                                opacity: 0.45,
                              }}
                              aria-hidden="true"
                            />
                          )}

                          {/* Selected piece glow */}
                          {isSelected && (
                            <span
                              className="absolute inset-0 pointer-events-none ring-[3px] ring-inset"
                              style={{
                                backgroundColor: `${boardTheme.accent}52`,
                                boxShadow: `inset 0 0 0 3px ${boardTheme.accent}`,
                              }}
                              aria-hidden="true"
                            />
                          )}

                          {/* Legal chess swap target indicator */}
                          {isLegalTarget && !isSelected && (
                            <>
                              <span
                                className="absolute inset-0 pointer-events-none transition-opacity duration-150"
                                style={{
                                  backgroundColor: isHovered
                                    ? `${boardTheme.accent}55`
                                    : `${boardTheme.accent}22`,
                                }}
                                aria-hidden="true"
                              />
                              <span
                                className={`absolute inset-[5px] rounded-full border-2 pointer-events-none transition-transform duration-150 ${
                                  isHovered ? 'scale-95' : ''
                                }`}
                                style={{
                                  borderColor: isHovered
                                    ? '#1A140F'
                                    : isLight
                                      ? 'rgba(29, 30, 34, 0.52)'
                                      : 'rgba(255, 251, 242, 0.78)',
                                  backgroundColor: isHovered
                                    ? `${boardTheme.accent}35`
                                    : 'transparent',
                                }}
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

                          {/* Match clear burst ring + LikeMakta impact rays */}
                          {isClearing && (
                            <>
                              <span
                                className="absolute inset-[10%] rounded-full border-[3px] border-[#FDE047] bg-[#F59E0B]/30 gm-burst-ring pointer-events-none"
                                aria-hidden="true"
                              />
                              {pieceStyle === 'quirky' && (
                                <svg
                                  viewBox="0 0 64 64"
                                  className="absolute inset-0 w-full h-full gm-impact-rays pointer-events-none"
                                  aria-hidden="true"
                                >
                                  {Array.from({ length: 8 }, (_, rayIdx) => {
                                    const angle = (rayIdx / 8) * Math.PI * 2 + 0.25;
                                    const x1 = 32 + Math.cos(angle) * 12;
                                    const y1 = 32 + Math.sin(angle) * 12;
                                    const x2 = 32 + Math.cos(angle) * 28;
                                    const y2 = 32 + Math.sin(angle) * 28;
                                    return (
                                      <line
                                        key={rayIdx}
                                        x1={x1}
                                        y1={y1}
                                        x2={x2}
                                        y2={y2}
                                        stroke="#FFE880"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                      />
                                    );
                                  })}
                                </svg>
                              )}
                            </>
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
                      stroke={trajectory.isHint ? '#34D399' : boardTheme.accent}
                      strokeWidth="6"
                      strokeDasharray={trajectory.isHint ? '14 10' : 'none'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={(toDisplayCol(trajectory.from.col) + 0.5) * 100}
                      cy={(toDisplayRow(trajectory.from.row) + 0.5) * 100}
                      r="11"
                      fill={trajectory.isHint ? '#34D399' : boardTheme.accent}
                      stroke="#14181F"
                      strokeWidth="4"
                    />
                    <circle
                      cx={(toDisplayCol(trajectory.to.col) + 0.5) * 100}
                      cy={(toDisplayRow(trajectory.to.row) + 0.5) * 100}
                      r="14"
                      fill={trajectory.isHint ? '#34D399' : boardTheme.accent}
                      stroke="#14181F"
                      strokeWidth="4"
                    />
                  </svg>
                )}

                {/* Layer 3: Animated Pieces */}
                <div className="absolute inset-0 pointer-events-none z-20">
                  {pieces.map((piece) => {
                    const isSel = selected?.row === piece.row && selected?.col === piece.col;
                    const isLegal = legalTargetSet.has(`${piece.row},${piece.col}`);
                    const isClear = clearingKeys.has(`${piece.row},${piece.col}`);
                    const isCelebrating = celebrationKeys.has(`${piece.row},${piece.col}`);

                    const dRow = toDisplayRow(piece.row);
                    const dCol = toDisplayCol(piece.col);

                    // Determine Quirky mood & eye gaze direction
                    let mood: PieceMood = 'normal';
                    if (isClear) {
                      mood = 'shocked';
                    } else if (isCelebrating || piece.isPromoted) {
                      mood = 'cool';
                    } else if (swapAnim?.phase === 'bounce' && (coordsEqual(swapAnim.from, piece) || coordsEqual(swapAnim.to, piece))) {
                      mood = 'confused';
                    } else if (isSel) {
                      mood = 'excited';
                    }

                    const lookDx = gazeTarget ? toDisplayCol(gazeTarget.col) - dCol : 0;
                    const lookDy = gazeTarget ? toDisplayRow(gazeTarget.row) - dRow : 0;

                    // Compute physics transform if this piece is part of active Quirky swapAnim
                    let customInnerStyle: React.CSSProperties | undefined;
                    let isSwappingPiece = false;
                    if (pieceStyle === 'quirky' && swapAnim && animProgress < 1) {
                      if (coordsEqual(swapAnim.to, piece)) {
                        isSwappingPiece = true;
                        const dx = toDisplayCol(swapAnim.to.col) - toDisplayCol(swapAnim.from.col);
                        const dy = toDisplayRow(swapAnim.to.row) - toDisplayRow(swapAnim.from.row);
                        const phys = computeQuirkyTransform(piece.type, animProgress, dx, dy);
                        customInnerStyle = {
                          transform: `translateY(${-phys.liftPct}%) scale(${phys.scaleX}, ${phys.scaleY}) rotate(${phys.rotationDeg}deg)`,
                        };
                      } else if (
                        swapAnim.mechanic !== 'capture' &&
                        coordsEqual(swapAnim.from, piece)
                      ) {
                        isSwappingPiece = true;
                        const dx = toDisplayCol(swapAnim.from.col) - toDisplayCol(swapAnim.to.col);
                        const dy = toDisplayRow(swapAnim.from.row) - toDisplayRow(swapAnim.to.row);
                        const phys = computeQuirkyTransform(piece.type, animProgress, dx, dy);
                        customInnerStyle = {
                          transform: `translateY(${-phys.liftPct * 0.65}%) scale(${phys.scaleX}, ${phys.scaleY}) rotate(${phys.rotationDeg * 0.65}deg)`,
                        };
                      }
                    }

                    return (
                      <div
                        key={piece.id}
                        style={{
                          transform: `translate3d(${dCol * 100}%, ${dRow * 100}%, 0)`,
                        }}
                        className={`absolute top-0 left-0 w-[12.5%] h-[12.5%] flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                          isSwappingPiece ? 'z-30' : ''
                        }`}
                      >
                        <div
                          style={customInnerStyle}
                          className={`w-[88%] h-[88%] ${
                            isSwappingPiece ? '' : 'transition-transform duration-150'
                          } ${
                            isClear
                              ? pieceStyle === 'quirky'
                                ? 'gm-piece-quirky-clearing'
                                : 'gm-piece-clearing'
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
                          <ChessPieceIcon
                            type={piece.type}
                            pieceStyle={pieceStyle}
                            colorMode={colorMode}
                            side={piece.color}
                            quirkyEyes={quirkyEyes}
                            mood={mood}
                            lookDx={lookDx}
                            lookDy={lookDy}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* Captured Victim Bonk-Launch (Capture & Shift mode) */}
                  {swapAnim?.mechanic === 'capture' && swapAnim.capturedVictim && (
                    <div
                      key={`victim-${swapAnim.id}`}
                      style={{
                        transform: `translate3d(${toDisplayCol(swapAnim.capturedVictim.col) * 100}%, ${toDisplayRow(swapAnim.capturedVictim.row) * 100}%, 0)`,
                      }}
                      className="absolute top-0 left-0 w-[12.5%] h-[12.5%] flex items-center justify-center pointer-events-none z-40"
                    >
                      <svg
                        viewBox="0 0 64 64"
                        className="absolute inset-0 w-full h-full gm-impact-rays pointer-events-none"
                        aria-hidden="true"
                      >
                        {Array.from({ length: 8 }, (_, rayIdx) => {
                          const angle = (rayIdx / 8) * Math.PI * 2 + 0.25;
                          const x1 = 32 + Math.cos(angle) * 12;
                          const y1 = 32 + Math.sin(angle) * 12;
                          const x2 = 32 + Math.cos(angle) * 28;
                          const y2 = 32 + Math.sin(angle) * 28;
                          return (
                            <line
                              key={rayIdx}
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke="#FFE880"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          );
                        })}
                      </svg>
                      <div className="w-[86%] h-[86%] gm-victim-launch">
                        <ChessPieceIcon
                          type={swapAnim.capturedVictim.type}
                          pieceStyle={pieceStyle}
                          colorMode={colorMode}
                          side={swapAnim.capturedVictim.color}
                          quirkyEyes={quirkyEyes}
                          mood="shocked"
                        />
                      </div>
                    </div>
                  )}

                  {/* Landing Dust Ring Puff (Quirky mode) */}
                  {pieceStyle === 'quirky' && swapAnim && swapAnim.phase === 'forward' && (
                    <div
                      key={`dust-${swapAnim.id}`}
                      style={{
                        left: `${(toDisplayCol(swapAnim.to.col) + 0.5) * 12.5}%`,
                        top: `${(toDisplayRow(swapAnim.to.row) + 0.8) * 12.5}%`,
                      }}
                      className="absolute w-[12%] h-[5%] rounded-full border-2 border-white/55 gm-dust-puff pointer-events-none"
                    />
                  )}

                  {/* Checkmate Confetti Burst (Quirky mode) */}
                  {pieceStyle === 'quirky' && confettiAnchor && (
                    <div
                      style={{
                        left: `${(toDisplayCol(confettiAnchor.col) + 0.5) * 12.5}%`,
                        top: `${(toDisplayRow(confettiAnchor.row) + 0.5) * 12.5}%`,
                      }}
                      className="absolute w-0 h-0 pointer-events-none z-40"
                    >
                      {CONFETTI_PARTICLES.map((p, idx) => (
                        <span
                          key={idx}
                          style={
                            {
                              backgroundColor: p.color,
                              '--tx': p.tx,
                              '--ty': p.ty,
                              '--rot': p.rot,
                            } as React.CSSProperties
                          }
                          className="absolute w-2.5 h-1.5 rounded-[1px] gm-confetti-piece"
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Layer 4: Floating Tactical Score & Bonus Callouts */}
                <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
                  {floatingCallouts.map((callout) => {
                    const dRow = toDisplayRow(callout.row);
                    const dCol = toDisplayCol(callout.col);
                    const leftPct = Math.min(82, Math.max(18, (dCol + 0.5) * 12.5));
                    const topPct = Math.min(86, Math.max(12, (dRow + 0.35) * 12.5));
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

            {/* Bottom File Labels */}
            <div className="hidden sm:grid grid-cols-8 pt-2 text-[11px] font-mono text-[#C9C1B4]">
              {displayFiles.map((file) => (
                <div key={file} className="text-center leading-none">
                  {file}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Captured Pieces Edge Tray (2-Color / Duel Mode) */}
      {colorMode === 'two-color' && captured && (
        <CapturedTray
          side={bottomSide}
          capturedPieces={bottomSide === 'w' ? captured.byWhite : captured.byBlack}
          advantage={bottomAdv}
          isPlayer={duelSide === bottomSide}
          targetMargin={duelSide ? duelTarget : undefined}
          pieceStyle={pieceStyle}
          quirkyEyes={quirkyEyes}
          accentHex={boardTheme.accent}
        />
      )}
    </div>
  );
}

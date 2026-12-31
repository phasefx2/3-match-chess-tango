import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Pause, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { ChessMatchBoard } from './components/ChessMatchBoard';
import { ChessPieceIcon } from './components/ChessPieceIcon';
import {
  GameOverModal,
  HighScoresModal,
  PauseModal,
  PieceGuideModal,
} from './components/Modals';
import { MovementPreviewGrid } from './components/MovementPreviewGrid';
import { TitleScreen } from './components/TitleScreen';
import {
  coordsEqual,
  getLegalSwapTargets,
  getRankForScore,
  isLegalSwapTarget,
  PIECE_META,
  PIECE_ORDER,
  toAlgebraic,
} from './game/chessRules';
import {
  collapseAndRefillBoard,
  createInitialBoard,
  expandMatchedCells,
  findAllValidSwaps,
  findMatches,
  reshuffleBoard,
  scoreMatchGroups,
  swapPiecesOnBoard,
} from './game/engine';
import {
  BoardGrid,
  Coord,
  FloatingCallout,
  GameMode,
  GameState,
  HighScoreRecord,
  MoveLogEntry,
  PieceType,
  ValidSwap,
} from './game/types';
import { sound } from './utils/sound';
import {
  loadHighScores,
  loadMutedPreference,
  saveGameResult,
  saveMutedPreference,
  updateLiveHighScore,
} from './utils/storage';

const CLASSIC_START_MOVES = 25;
const BLITZ_START_SECONDS = 90;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('classic');
  const [board, setBoard] = useState<BoardGrid>(() => createInitialBoard());
  const [selected, setSelected] = useState<Coord | null>(null);
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const [inspectedPieceOverride, setInspectedPieceOverride] = useState<PieceType>('queen');

  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(CLASSIC_START_MOVES);
  const [timeLeft, setTimeLeft] = useState(BLITZ_START_SECONDS);
  const [shufflesLeft, setShufflesLeft] = useState(2);
  const [activeCascade, setActiveCascade] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [matchesCleared, setMatchesCleared] = useState(0);
  const [promotionsCount, setPromotionsCount] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const [isAnimating, setIsAnimating] = useState(false);
  const [clearingKeys, setClearingKeys] = useState<Set<string>>(() => new Set());
  const [lastSwap, setLastSwap] = useState<{ from: Coord; to: Coord } | null>(null);
  const [hintSwap, setHintSwap] = useState<ValidSwap | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [floatingCallouts, setFloatingCallouts] = useState<FloatingCallout[]>([]);
  const [moveLog, setMoveLog] = useState<MoveLogEntry[]>([]);

  const [showGuide, setShowGuide] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const [highScores, setHighScores] = useState<HighScoreRecord>(() => loadHighScores());
  const [muted, setMuted] = useState<boolean>(() => {
    const pref = loadMutedPreference();
    sound.setMuted(pref);
    return pref;
  });

  // Cancellation token & latest state refs for safe async animation loops
  const sessionIdRef = useRef(0);
  const calloutIdRef = useRef(1);
  const logIdRef = useRef(1);
  const scoreRef = useRef(0);
  const maxComboRef = useRef(0);
  const movesLeftRef = useRef(CLASSIC_START_MOVES);
  const modeRef = useRef<GameMode>(mode);
  const gameStateRef = useRef<GameState>(gameState);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    maxComboRef.current = maxCombo;
  }, [maxCombo]);

  useEffect(() => {
    movesLeftRef.current = movesLeft;
  }, [movesLeft]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const spawnCallout = useCallback(
    (
      row: number,
      col: number,
      text: string,
      accent: FloatingCallout['accent'],
      subtext?: string
    ) => {
      const id = calloutIdRef.current++;
      setFloatingCallouts((prev) => [...prev.slice(-5), { id, row, col, text, subtext, accent }]);
      window.setTimeout(() => {
        setFloatingCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 980);
    },
    []
  );

  const flashBanner = useCallback((message: string, durationMs = 2400) => {
    setStatusBanner(message);
    window.setTimeout(() => {
      setStatusBanner((curr) => (curr === message ? null : curr));
    }, durationMs);
  }, []);

  const finishGame = useCallback(
    (finalScore: number, finalMaxCombo: number, activeMode: GameMode) => {
      const priorBest = loadHighScores()[activeMode];
      const updated = saveGameResult(activeMode, finalScore, finalMaxCombo);
      setHighScores(updated);
      setIsNewBest(finalScore > priorBest && finalScore > 0);
      setGameState('GAME_OVER');
      setSelected(null);
      setHintSwap(null);
      sound.playGameOver();
    },
    []
  );

  const startNewGame = useCallback((targetMode: GameMode) => {
    sessionIdRef.current += 1;
    const freshBoard = createInitialBoard();

    setMode(targetMode);
    modeRef.current = targetMode;
    setBoard(freshBoard);
    setSelected(null);
    setHoveredCoord(null);
    setScore(0);
    scoreRef.current = 0;
    setMovesLeft(CLASSIC_START_MOVES);
    movesLeftRef.current = CLASSIC_START_MOVES;
    setTimeLeft(BLITZ_START_SECONDS);
    setShufflesLeft(targetMode === 'zen' ? 99 : 2);
    setActiveCascade(0);
    setMaxCombo(0);
    maxComboRef.current = 0;
    setMatchesCleared(0);
    setPromotionsCount(0);
    setIsNewBest(false);
    setIsAnimating(false);
    setClearingKeys(new Set());
    setLastSwap(null);
    setHintSwap(null);
    setStatusBanner(null);
    setFloatingCallouts([]);
    setMoveLog([]);
    setShowGuide(false);
    setShowScores(false);
    setGameState('PLAYING');
    sound.playSelect();
  }, []);

  // Blitz chess clock countdown
  useEffect(() => {
    if (gameState !== 'PLAYING' || mode !== 'blitz' || showGuide || showScores) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [gameState, mode, showGuide, showScores]);

  // Trigger game over when Blitz timer hits 0 and no cascade is mid-resolution
  useEffect(() => {
    if (gameState === 'PLAYING' && mode === 'blitz' && timeLeft === 0 && !isAnimating) {
      finishGame(scoreRef.current, maxComboRef.current, 'blitz');
    }
  }, [gameState, mode, timeLeft, isAnimating, finishGame]);

  const legalTargets = useMemo(() => {
    if (!selected || isAnimating) return [];
    return getLegalSwapTargets(board, selected);
  }, [board, selected, isAnimating]);

  const executeSwap = useCallback(
    async (from: Coord, to: Coord) => {
      if (isAnimating || gameStateRef.current !== 'PLAYING') return;
      if (!isLegalSwapTarget(board, from, to)) return;

      const session = sessionIdRef.current;
      const movingPiece = board[from.row][from.col];
      if (!movingPiece) return;

      setIsAnimating(true);
      setSelected(null);
      setHintSwap(null);

      // Step 1: Animate swap
      const swappedBoard = swapPiecesOnBoard(board, from, to);
      setBoard(swappedBoard);
      sound.playSwap();
      await sleep(220);
      if (sessionIdRef.current !== session) return;

      let workingBoard = swappedBoard;
      let matches = findMatches(workingBoard);

      // Invalid swap — does not form a 3-in-a-row, bounce smoothly back with no move penalty
      if (matches.length === 0) {
        sound.playInvalidSwap();
        setBoard(board);
        flashBanner('Swap must form 3 or more matching pieces — no move spent', 1800);
        await sleep(220);
        if (sessionIdRef.current !== session) return;
        setIsAnimating(false);
        return;
      }

      // Valid match swap!
      setLastSwap({ from, to });
      let remainingMoves = movesLeftRef.current;
      if (modeRef.current === 'classic') {
        remainingMoves = Math.max(0, remainingMoves - 1);
        movesLeftRef.current = remainingMoves;
        setMovesLeft(remainingMoves);
      }

      let cascadeDepth = 0;
      let totalMovePoints = 0;
      let moveBestTier: 'standard' | 'check' | 'checkmate' | 'promotion' = 'standard';
      let totalGroupsInMove = 0;

      while (matches.length > 0) {
        cascadeDepth += 1;
        totalGroupsInMove += matches.length;
        setActiveCascade(cascadeDepth);

        if (cascadeDepth > maxComboRef.current) {
          maxComboRef.current = cascadeDepth;
          setMaxCombo(cascadeDepth);
        }

        const clearedKeys = expandMatchedCells(matches);
        const { points, bonusMoves, bonusSeconds, bestTier, promotionCols } = scoreMatchGroups(
          matches,
          clearedKeys.size,
          cascadeDepth
        );

        totalMovePoints += points;
        if (promotionCols.length > 0) {
          moveBestTier = 'promotion';
        } else if (bestTier === 'checkmate' && moveBestTier !== 'promotion') {
          moveBestTier = 'checkmate';
        } else if (bestTier === 'check' && moveBestTier === 'standard') {
          moveBestTier = 'check';
        }

        // Update score & bonuses
        const nextScore = scoreRef.current + points;
        scoreRef.current = nextScore;
        setScore(nextScore);
        setMatchesCleared((prev) => prev + matches.length);

        if (modeRef.current === 'classic' && bonusMoves > 0) {
          remainingMoves += bonusMoves;
          movesLeftRef.current = remainingMoves;
          setMovesLeft(remainingMoves);
        }

        if (modeRef.current === 'blitz' && bonusSeconds > 0) {
          setTimeLeft((prev) => prev + bonusSeconds);
        }

        if (promotionCols.length > 0) {
          setPromotionsCount((prev) => prev + promotionCols.length);
          sound.playPromotion();
        } else {
          sound.playMatch(cascadeDepth, bestTier);
        }

        // Floating tactical callout at primary match anchor
        const leadGroup = matches[0];
        let subtext: string | undefined;
        let accent: FloatingCallout['accent'] = cascadeDepth >= 2 ? 'gold' : 'ivory';

        if (promotionCols.length > 0) {
          subtext = 'Rank 8 Promotion · Queen +1';
          accent = 'gold';
        } else if (bestTier === 'checkmate') {
          subtext =
            modeRef.current === 'classic'
              ? 'Checkmate · Royal Blast · +2 Moves'
              : modeRef.current === 'blitz'
                ? 'Checkmate · Royal Blast · +4s'
                : 'Checkmate · Royal Blast';
          accent = 'crimson';
        } else if (bestTier === 'check') {
          subtext =
            modeRef.current === 'classic'
              ? 'Check · +1 Move'
              : modeRef.current === 'blitz'
                ? 'Check · +2s'
                : 'Check · 4-Piece Line';
          accent = 'emerald';
        } else if (cascadeDepth >= 2) {
          subtext = `${cascadeDepth}× Cascade`;
          accent = 'gold';
        }

        spawnCallout(
          leadGroup.anchor.row,
          leadGroup.anchor.col,
          `+${points.toLocaleString()}`,
          accent,
          subtext
        );

        // Animate matched pieces clearing
        setClearingKeys(clearedKeys);
        await sleep(240);
        if (sessionIdRef.current !== session) return;

        // Collapse surviving pieces & refill from top
        setClearingKeys(new Set());
        workingBoard = collapseAndRefillBoard(workingBoard, clearedKeys, promotionCols);
        setBoard(workingBoard);
        await sleep(255);
        if (sessionIdRef.current !== session) return;

        matches = findMatches(workingBoard);
      }

      // Append chess-notation entry to move log
      const notation = `${PIECE_META[movingPiece.type].notation}${toAlgebraic(from)} ↔ ${toAlgebraic(to)}`;
      const detailParts: string[] = [];
      if (moveBestTier === 'promotion') detailParts.push('Promotion');
      else if (moveBestTier === 'checkmate') detailParts.push('Checkmate');
      else if (moveBestTier === 'check') detailParts.push('Check');
      else detailParts.push(`${totalGroupsInMove} match${totalGroupsInMove > 1 ? 'es' : ''}`);
      if (cascadeDepth >= 2) detailParts.push(`${cascadeDepth}× cascade`);

      setMoveLog((prev) => [
        {
          id: logIdRef.current++,
          notation,
          detail: detailParts.join(' · '),
          points: totalMovePoints,
          tier: moveBestTier,
        },
        ...prev.slice(0, 7),
      ]);

      // Persist live personal best in localStorage
      setHighScores(updateLiveHighScore(modeRef.current, scoreRef.current, maxComboRef.current));
      setActiveCascade(0);

      // Check end-of-game for Classic mode
      if (modeRef.current === 'classic' && remainingMoves <= 0) {
        setIsAnimating(false);
        finishGame(scoreRef.current, maxComboRef.current, 'classic');
        return;
      }

      // Deadlock check: guarantee playable chess swaps exist
      const availableSwaps = findAllValidSwaps(workingBoard);
      if (availableSwaps.length === 0) {
        flashBanner('No legal matching swaps left — reshuffling board', 2500);
        sound.playReshuffle();
        await sleep(360);
        if (sessionIdRef.current !== session) return;
        const fresh = reshuffleBoard(workingBoard);
        setBoard(fresh);
        await sleep(260);
        if (sessionIdRef.current !== session) return;
      }

      setIsAnimating(false);
    },
    [board, isAnimating, flashBanner, spawnCallout, finishGame]
  );

  const handleSquareClick = useCallback(
    (coord: Coord) => {
      if (isAnimating || gameState !== 'PLAYING') return;
      const clickedPiece = board[coord.row][coord.col];
      if (!clickedPiece) return;

      // Deselect if clicking the currently selected square
      if (coordsEqual(selected, coord)) {
        setSelected(null);
        return;
      }

      // Attempt swap if target is a legal chess destination for the selected piece
      if (selected && isLegalSwapTarget(board, selected, coord)) {
        void executeSwap(selected, coord);
        return;
      }

      // Otherwise select the clicked piece
      setSelected(coord);
      setInspectedPieceOverride(clickedPiece.type);
      setHintSwap(null);
      sound.playSelect();

      // Friendly note if a Rank 8 Pawn is selected
      if (clickedPiece.type === 'pawn' && coord.row === 0) {
        flashBanner('Rank 8 Pawn cannot advance further — swap another piece into it or match to promote', 2600);
      }
    },
    [board, selected, isAnimating, gameState, executeSwap, flashBanner]
  );

  const handleDirectSwap = useCallback(
    (from: Coord, to: Coord) => {
      if (isAnimating || gameState !== 'PLAYING') return;
      if (isLegalSwapTarget(board, from, to)) {
        void executeSwap(from, to);
      } else {
        sound.playInvalidSwap();
        const piece = board[from.row][from.col];
        if (piece) {
          flashBanner(`${PIECE_META[piece.type].name} cannot move to ${toAlgebraic(to)}`, 1800);
        }
      }
    },
    [board, isAnimating, gameState, executeSwap, flashBanner]
  );

  const handleRequestHint = useCallback(() => {
    if (isAnimating || gameState !== 'PLAYING') return;
    const swaps = findAllValidSwaps(board);
    if (swaps.length > 0) {
      setHintSwap(swaps[0]);
      setSelected(null);
      setInspectedPieceOverride(swaps[0].pieceType);
      sound.playSelect();
      flashBanner(
        `Hint: ${PIECE_META[swaps[0].pieceType].name} ${toAlgebraic(swaps[0].from)} ↔ ${toAlgebraic(swaps[0].to)}`,
        2600
      );
    } else {
      const fresh = reshuffleBoard(board);
      setBoard(fresh);
      sound.playReshuffle();
      flashBanner('Board reshuffled for new tactical lines', 2200);
    }
  }, [board, isAnimating, gameState, flashBanner]);

  const handleManualReshuffle = useCallback(() => {
    if (isAnimating || gameState !== 'PLAYING') return;
    if (mode !== 'zen' && shufflesLeft <= 0) return;

    setSelected(null);
    setHintSwap(null);
    const fresh = reshuffleBoard(board);
    setBoard(fresh);
    if (mode !== 'zen') {
      setShufflesLeft((prev) => Math.max(0, prev - 1));
    }
    sound.playReshuffle();
    flashBanner('Board reshuffled', 1600);
  }, [board, isAnimating, gameState, mode, shufflesLeft, flashBanner]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      saveMutedPreference(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts during play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        if (showGuide) {
          setShowGuide(false);
        } else if (showScores) {
          setShowScores(false);
        } else if (selected) {
          setSelected(null);
        } else if (gameState === 'PLAYING') {
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          setGameState('PLAYING');
        }
      } else if ((e.key === 'h' || e.key === 'H') && gameState === 'PLAYING' && !showGuide && !showScores) {
        handleRequestHint();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, selected, showGuide, showScores, handleRequestHint, handleToggleMute]);

  // Determine which piece to display in the live Tactical Inspector
  const inspectedPieceType: PieceType = useMemo(() => {
    if (selected && board[selected.row]?.[selected.col]) {
      return board[selected.row][selected.col]!.type;
    }
    if (hoveredCoord && board[hoveredCoord.row]?.[hoveredCoord.col]) {
      return board[hoveredCoord.row][hoveredCoord.col]!.type;
    }
    return inspectedPieceOverride;
  }, [selected, hoveredCoord, board, inspectedPieceOverride]);

  const inspectedMeta = PIECE_META[inspectedPieceType];
  const rankInfo = getRankForScore(score);
  const currentBest = Math.max(highScores[mode], score);

  return (
    <div className="min-h-screen flex flex-col bg-[#11151B] text-[#F1ECE2]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="w-full border-b border-white/8 bg-[#13171F]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              sessionIdRef.current += 1;
              setIsAnimating(false);
              setGameState('TITLE_MENU');
            }}
            className="font-display text-lg font-semibold tracking-tight text-[#F6F1E7] hover:text-[#F0C15A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Gambit Match
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation Links */}
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#B6B0A6]">
            <button
              type="button"
              onClick={() => {
                sessionIdRef.current += 1;
                setIsAnimating(false);
                setGameState('TITLE_MENU');
              }}
              className="hover:text-[#F6F1E7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Modes
            </button>
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="hover:text-[#F6F1E7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Piece Guide
            </button>
            <button
              type="button"
              onClick={() => setShowScores(true)}
              className="hover:text-[#F6F1E7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              High Scores
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="hover:text-[#F6F1E7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? 'Audio Off' : 'Audio On'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => startNewGame(mode)}
              className="px-4 py-2 rounded-lg bg-[#D99B26] hover:bg-[#E5A935] text-[#11151B] font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C04F]"
            >
              {gameState === 'TITLE_MENU' ? 'Start Game' : 'New Game'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {gameState === 'TITLE_MENU' ? (
        <TitleScreen
          selectedMode={mode}
          highScores={highScores}
          onSelectMode={setMode}
          onStartGame={startNewGame}
          onOpenGuide={() => setShowGuide(true)}
        />
      ) : (
        <main className="flex-1 mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Center-Left Focal Anchor: 8x8 Chessboard */}
            <div className="lg:col-span-7 xl:col-span-7 flex flex-col items-center">
              <div className="w-full max-w-[min(600px,calc(100vh-148px))]">
                {/* Compact Board Context Line */}
                <div className="mb-2.5 flex items-center justify-between gap-4 text-xs text-[#B6B0A6] min-h-[20px]">
                  <span className="truncate">
                    {statusBanner ? (
                      <span className="text-[#F0C15A] font-medium">{statusBanner}</span>
                    ) : selected && board[selected.row]?.[selected.col] ? (
                      <span>
                        Selected{' '}
                        <strong className="text-[#F6F1E7] font-semibold">
                          {PIECE_META[board[selected.row][selected.col]!.type].name} at{' '}
                          {toAlgebraic(selected)}
                        </strong>{' '}
                        · {legalTargets.length} legal swap{legalTargets.length === 1 ? '' : 's'}
                      </span>
                    ) : (
                      <span>
                        Select or drag any chess piece to swap along its legal movement pattern
                      </span>
                    )}
                  </span>

                  {activeCascade >= 2 && (
                    <span className="font-mono tabular-nums font-semibold text-[#F0C15A] whitespace-nowrap shrink-0">
                      {activeCascade}× Cascade
                    </span>
                  )}
                </div>

                <div className={gameState === 'PAUSED' ? 'opacity-15 blur-sm pointer-events-none transition-opacity' : 'transition-opacity'}>
                  <ChessMatchBoard
                    board={board}
                    selected={selected}
                    legalTargets={legalTargets}
                    hintSwap={hintSwap}
                    lastSwap={lastSwap}
                    clearingKeys={clearingKeys}
                    floatingCallouts={floatingCallouts}
                    isAnimating={isAnimating}
                    onSquareClick={handleSquareClick}
                    onDirectSwap={handleDirectSwap}
                    onHoverPiece={setHoveredCoord}
                  />
                </div>
              </div>
            </div>

            {/* Right Tactical HUD Sidebar (Single-Elevation Surface) */}
            <aside className="lg:col-span-5 xl:col-span-5 w-full max-w-[460px] mx-auto lg:mx-0 rounded-xl bg-[#161A22] border border-[#282E3A] p-5 flex flex-col gap-5">
              {/* Primary Match Metrics */}
              <div>
                <div className="flex items-baseline justify-between gap-2 text-xs text-[#A39D94]">
                  <span className="capitalize">{mode} Match · {rankInfo.title}</span>
                  <span className="font-mono tabular-nums">
                    Best {currentBest.toLocaleString()}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-4 items-end">
                  <div>
                    <div className="text-xs text-[#9C978E]">Score</div>
                    <div className="mt-0.5 font-mono tabular-nums text-3xl font-semibold text-[#F6F1E7] tracking-tight">
                      {score.toLocaleString()}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[#9C978E]">
                      {mode === 'classic'
                        ? 'Moves Left'
                        : mode === 'blitz'
                          ? 'Clock'
                          : 'Format'}
                    </div>
                    <div
                      className={`mt-0.5 font-mono tabular-nums text-3xl font-semibold tracking-tight ${
                        (mode === 'classic' && movesLeft <= 5) ||
                        (mode === 'blitz' && timeLeft <= 15)
                          ? 'text-[#FB7185]'
                          : 'text-[#F0C15A]'
                      }`}
                    >
                      {mode === 'classic'
                        ? movesLeft
                        : mode === 'blitz'
                          ? formatClock(timeLeft)
                          : 'Endless'}
                    </div>
                  </div>
                </div>

                {/* Progress bar toward next Chess Rank or Blitz Clock */}
                {mode === 'blitz' ? (
                  <div className="mt-3 h-1.5 w-full rounded-full bg-[#242B36] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        timeLeft <= 15 ? 'bg-[#FB7185]' : 'bg-[#D99B26]'
                      }`}
                      style={{
                        width: `${Math.min(100, (timeLeft / BLITZ_START_SECONDS) * 100)}%`,
                      }}
                    />
                  </div>
                ) : (
                  rankInfo.nextTitle &&
                  rankInfo.nextScore && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-[#9C978E] font-mono tabular-nums">
                        <span>Next · {rankInfo.nextTitle}</span>
                        <span>{rankInfo.nextScore.toLocaleString()}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#242B36] overflow-hidden">
                        <div
                          className="h-full bg-[#D99B26] transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                4,
                                ((score - rankInfo.minScore) /
                                  (rankInfo.nextScore - rankInfo.minScore)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Divider */}
              <div className="h-px bg-white/8" />

              {/* Live Interactive Piece Movement Inspector */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-medium text-[#C9B99F]">
                    Piece Movement Inspector
                  </span>
                  <div className="flex items-center gap-1">
                    {PIECE_ORDER.map((type) => {
                      const active = inspectedPieceType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => {
                            setSelected(null);
                            setInspectedPieceOverride(type);
                          }}
                          title={`Inspect ${PIECE_META[type].name}`}
                          aria-label={`Inspect ${PIECE_META[type].name}`}
                          className={`w-7 h-7 rounded p-0.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D99B26]/25 ring-1 ring-[#D99B26]'
                              : 'hover:bg-white/6 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <ChessPieceIcon type={type} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <MovementPreviewGrid type={inspectedPieceType} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F6F1E7]">
                        {inspectedMeta.name}
                      </span>
                      <span className="text-xs text-[#8E8980]">·</span>
                      <span className="text-xs text-[#B6B0A6]">{inspectedMeta.colorName}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#B6B0A6] leading-relaxed">
                      {inspectedMeta.movementDetail}
                    </p>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-white/8" />

              {/* Tactical Action Controls */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRequestHint}
                  disabled={isAnimating}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1F2531] hover:bg-[#283040] disabled:opacity-45 border border-[#313949] text-xs font-medium text-[#F1ECE2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#F0C15A]" />
                  <span>Hint (H)</span>
                </button>

                <button
                  type="button"
                  onClick={handleManualReshuffle}
                  disabled={isAnimating || (mode !== 'zen' && shufflesLeft <= 0)}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1F2531] hover:bg-[#283040] disabled:opacity-40 border border-[#313949] text-xs font-medium text-[#F1ECE2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#C9B99F]" />
                  <span>
                    {mode === 'zen' ? 'Reshuffle' : `Reshuffle (${shufflesLeft})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1B202A] hover:bg-[#242B38] border border-[#2B3240] text-xs font-medium text-[#CFCAC0] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1B202A] hover:bg-[#242B38] border border-[#2B3240] text-xs font-medium text-[#CFCAC0] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {muted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Muted</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Sound On</span>
                    </>
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="h-px bg-white/8" />

              {/* Recent Match Notation Log */}
              <div className="flex-1 min-h-[126px]">
                <div className="flex items-center justify-between text-xs text-[#9C978E] mb-2">
                  <span>Move Notation</span>
                  <button
                    type="button"
                    onClick={() => startNewGame(mode)}
                    className="inline-flex items-center gap-1 text-[#B6B0A6] hover:text-[#F6F1E7] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restart</span>
                  </button>
                </div>

                {moveLog.length === 0 ? (
                  <p className="text-xs text-[#817C74] py-3">
                    Make your first legal chess swap to record moves here.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {moveLog.slice(0, 5).map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-3 py-1 border-b border-white/5 last:border-b-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono tabular-nums font-medium text-[#F1ECE2] shrink-0">
                            {entry.notation}
                          </span>
                          <span className="text-[#8E8980] truncate">{entry.detail}</span>
                        </div>
                        <span
                          className={`font-mono tabular-nums font-medium shrink-0 ${
                            entry.tier === 'promotion' || entry.tier === 'checkmate'
                              ? 'text-[#F0C15A]'
                              : entry.tier === 'check'
                                ? 'text-[#6EE7B7]'
                                : 'text-[#C9B99F]'
                          }`}
                        >
                          +{entry.points.toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* Modals */}
      {showGuide && <PieceGuideModal onClose={() => setShowGuide(false)} />}
      {showScores && <HighScoresModal records={highScores} onClose={() => setShowScores(false)} />}

      {gameState === 'PAUSED' && (
        <PauseModal
          mode={mode}
          onResume={() => setGameState('PLAYING')}
          onRestart={() => startNewGame(mode)}
          onReturnTitle={() => {
            sessionIdRef.current += 1;
            setIsAnimating(false);
            setGameState('TITLE_MENU');
          }}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <GameOverModal
          mode={mode}
          score={score}
          bestScore={highScores[mode]}
          isNewBest={isNewBest}
          maxCombo={maxCombo}
          matchesCleared={matchesCleared}
          promotions={promotionsCount}
          onPlayAgain={() => startNewGame(mode)}
          onReturnTitle={() => {
            sessionIdRef.current += 1;
            setIsAnimating(false);
            setGameState('TITLE_MENU');
          }}
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  applyCaptureOnly,
  captureAndShiftBoard,
  collapseAndRefillBoard,
  computeMaterialAdvantage,
  createInitialBoard,
  expandMatchedCells,
  findAllValidSwaps,
  findMatches,
  reshuffleBoard,
  scoreMatchGroups,
  shiftVacatedColumn,
  swapPiecesOnBoard,
} from './game/engine';
import { BOARD_THEME_ORDER, BOARD_THEMES, BoardThemeId } from './game/themes';
import {
  AppearancePrefs,
  BoardGrid,
  CapturedPiecesState,
  ColorMode,
  Coord,
  DuelOutcome,
  DuelTargetMargin,
  FloatingCallout,
  GameMode,
  GameState,
  HighScoreRecord,
  MoveLogEntry,
  MoveMechanic,
  PieceColor,
  PieceStyle,
  PieceType,
  SwapAnimState,
  ValidSwap,
} from './game/types';
import { sound } from './utils/sound';
import {
  loadAppearancePrefs,
  loadHighScores,
  loadMutedPreference,
  saveAppearancePrefs,
  saveDuelOutcome,
  saveGameResult,
  saveMutedPreference,
  updateLiveHighScore,
} from './utils/storage';

const CLASSIC_START_MOVES = 25;
const BLITZ_START_SECONDS = 90;

const EMPTY_CAPTURED: CapturedPiecesState = { byWhite: [], byBlack: [] };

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
  const [prefs, setPrefs] = useState<AppearancePrefs>(() => loadAppearancePrefs());
  const [duelSide, setDuelSide] = useState<PieceColor>('w');
  const [duelTarget, setDuelTarget] = useState<DuelTargetMargin>(18);
  const [duelOutcome, setDuelOutcome] = useState<DuelOutcome>(null);
  const [flipped, setFlipped] = useState<boolean>(false);

  const [board, setBoard] = useState<BoardGrid>(() => {
    const initialPrefs = loadAppearancePrefs();
    return createInitialBoard(
      initialPrefs.colorMode === 'two-color',
      initialPrefs.moveMechanic,
      false
    );
  });
  const [captured, setCaptured] = useState<CapturedPiecesState>(EMPTY_CAPTURED);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const [inspectedPieceOverride, setInspectedPieceOverride] = useState<PieceType>('queen');

  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(CLASSIC_START_MOVES);
  const [movesMade, setMovesMade] = useState(0);
  const [timeLeft, setTimeLeft] = useState(BLITZ_START_SECONDS);
  const [shufflesLeft, setShufflesLeft] = useState(2);
  const [activeCascade, setActiveCascade] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [matchesCleared, setMatchesCleared] = useState(0);
  const [promotionsCount, setPromotionsCount] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const [isAnimating, setIsAnimating] = useState(false);
  const [swapAnim, setSwapAnim] = useState<SwapAnimState | null>(null);
  const [clearingKeys, setClearingKeys] = useState<Set<string>>(() => new Set());
  const [celebrationKeys, setCelebrationKeys] = useState<Set<string>>(() => new Set());
  const [boardShake, setBoardShake] = useState(false);
  const [confettiAnchor, setConfettiAnchor] = useState<Coord | null>(null);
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

  // Effective color mode: Material Duel always uses 2-color Light & Dark
  const effectiveColorMode: ColorMode = mode === 'duel' ? 'two-color' : prefs.colorMode;
  const twoColorMode = effectiveColorMode === 'two-color';
  const boardTheme = BOARD_THEMES[prefs.boardTheme];

  // Cancellation token & latest state refs for safe async animation loops
  const sessionIdRef = useRef(0);
  const calloutIdRef = useRef(1);
  const logIdRef = useRef(1);
  const swapAnimIdRef = useRef(1);
  const scoreRef = useRef(0);
  const maxComboRef = useRef(0);
  const movesLeftRef = useRef(CLASSIC_START_MOVES);
  const modeRef = useRef<GameMode>(mode);
  const gameStateRef = useRef<GameState>(gameState);
  const flippedRef = useRef(flipped);
  const twoColorRef = useRef(twoColorMode);
  const duelSideRef = useRef(duelSide);
  const duelTargetRef = useRef(duelTarget);
  const capturedRef = useRef<CapturedPiecesState>(EMPTY_CAPTURED);
  const moveMechanicRef = useRef<MoveMechanic>(prefs.moveMechanic);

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
  useEffect(() => {
    flippedRef.current = flipped;
  }, [flipped]);
  useEffect(() => {
    twoColorRef.current = twoColorMode;
  }, [twoColorMode]);
  useEffect(() => {
    duelSideRef.current = duelSide;
  }, [duelSide]);
  useEffect(() => {
    duelTargetRef.current = duelTarget;
  }, [duelTarget]);
  useEffect(() => {
    capturedRef.current = captured;
  }, [captured]);
  useEffect(() => {
    moveMechanicRef.current = prefs.moveMechanic;
  }, [prefs.moveMechanic]);

  const updatePrefs = useCallback((patch: Partial<AppearancePrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveAppearancePrefs(next);
      return next;
    });
  }, []);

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

  const triggerBoardShake = useCallback(() => {
    setBoardShake(true);
    window.setTimeout(() => setBoardShake(false), 260);
  }, []);

  const triggerConfetti = useCallback((anchor: Coord) => {
    setConfettiAnchor(anchor);
    window.setTimeout(() => setConfettiAnchor(null), 700);
  }, []);

  const finishGame = useCallback(
    (
      finalScore: number,
      finalMaxCombo: number,
      activeMode: GameMode,
      outcome: DuelOutcome = null
    ) => {
      const priorBest = loadHighScores()[activeMode];
      const updated =
        activeMode === 'duel' && outcome
          ? saveDuelOutcome(outcome, finalScore, finalMaxCombo)
          : saveGameResult(activeMode, finalScore, finalMaxCombo);
      setHighScores(updated);
      setIsNewBest(finalScore > priorBest && finalScore > 0);
      setDuelOutcome(outcome);
      setGameState('GAME_OVER');
      setSelected(null);
      setHintSwap(null);
      if (outcome === 'victory') {
        sound.playVictory();
      } else {
        sound.playGameOver();
      }
    },
    []
  );

  const startNewGame = useCallback(
    (targetMode: GameMode) => {
      sessionIdRef.current += 1;
      const nextTwoColor = targetMode === 'duel' ? true : prefs.colorMode === 'two-color';
      const initialFlipped = targetMode === 'duel' ? duelSide === 'b' : false;
      const freshBoard = createInitialBoard(
        nextTwoColor,
        prefs.moveMechanic,
        initialFlipped
      );

      setMode(targetMode);
      modeRef.current = targetMode;
      setFlipped(initialFlipped);
      flippedRef.current = initialFlipped;
      setBoard(freshBoard);
      setCaptured(EMPTY_CAPTURED);
      capturedRef.current = EMPTY_CAPTURED;
      setDuelOutcome(null);
      setSelected(null);
      setHoveredCoord(null);
      setScore(0);
      scoreRef.current = 0;
      setMovesLeft(CLASSIC_START_MOVES);
      movesLeftRef.current = CLASSIC_START_MOVES;
      setMovesMade(0);
      setTimeLeft(BLITZ_START_SECONDS);
      setShufflesLeft(targetMode === 'zen' ? 99 : targetMode === 'duel' ? 3 : 2);
      setActiveCascade(0);
      setMaxCombo(0);
      maxComboRef.current = 0;
      setMatchesCleared(0);
      setPromotionsCount(0);
      setIsNewBest(false);
      setIsAnimating(false);
      setSwapAnim(null);
      setClearingKeys(new Set());
      setCelebrationKeys(new Set());
      setBoardShake(false);
      setConfettiAnchor(null);
      setLastSwap(null);
      setHintSwap(null);
      setStatusBanner(null);
      setFloatingCallouts([]);
      setMoveLog([]);
      setShowGuide(false);
      setShowScores(false);
      setGameState('PLAYING');
      sound.playSelect();
    },
    [prefs.colorMode, prefs.moveMechanic, duelSide]
  );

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
    return getLegalSwapTargets(
      board,
      selected,
      twoColorMode,
      prefs.moveMechanic === 'capture'
    );
  }, [board, selected, isAnimating, twoColorMode, prefs.moveMechanic]);

  const executeSwap = useCallback(
    async (from: Coord, to: Coord) => {
      if (isAnimating || gameStateRef.current !== 'PLAYING') return;
      const isTwoColor = twoColorRef.current;
      const mechanic = moveMechanicRef.current;
      if (!isLegalSwapTarget(board, from, to, isTwoColor, mechanic === 'capture')) return;

      const session = sessionIdRef.current;
      const movingPiece = board[from.row][from.col];
      const targetPiece = board[to.row][to.col];
      if (!movingPiece || !targetPiece) return;

      setIsAnimating(true);
      setSelected(null);
      setHintSwap(null);

      let workingBoard: BoardGrid;
      let matches: ReturnType<typeof findMatches>;

      if (mechanic === 'capture') {
        const deterministic = captureAndShiftBoard(
          board,
          from,
          to,
          flippedRef.current,
          false
        );
        const preMatches = findMatches(deterministic, isTwoColor);

        if (preMatches.length === 0) {
          // Brief bounce preview, no move spent
          setSwapAnim({
            id: swapAnimIdRef.current++,
            from,
            to,
            fromType: movingPiece.type,
            toType: targetPiece.type,
            phase: 'forward',
          });
          setBoard(swapPiecesOnBoard(board, from, to));
          sound.playSwap();
          await sleep(180);
          if (sessionIdRef.current !== session) return;

          sound.playInvalidSwap();
          setSwapAnim({
            id: swapAnimIdRef.current++,
            from: to,
            to: from,
            fromType: targetPiece.type,
            toType: movingPiece.type,
            phase: 'bounce',
          });
          setBoard(board);
          flashBanner('Capture + shift must form 3 or more matching pieces — no move spent', 1800);
          await sleep(220);
          if (sessionIdRef.current !== session) return;
          setSwapAnim(null);
          setIsAnimating(false);
          return;
        }

        // Beat 1: Capture impact & victim bonk-launch
        const capturedBoard = applyCaptureOnly(board, from, to);
        setSwapAnim({
          id: swapAnimIdRef.current++,
          from,
          to,
          fromType: movingPiece.type,
          toType: targetPiece.type,
          phase: 'forward',
          mechanic: 'capture',
          capturedVictim: {
            type: targetPiece.type,
            color: targetPiece.color,
            row: to.row,
            col: to.col,
          },
        });
        setBoard(capturedBoard);
        sound.playSwap();
        await sleep(210);
        if (sessionIdRef.current !== session) return;

        // Beat 2: Gravity column shift into vacated square
        workingBoard = shiftVacatedColumn(capturedBoard, from, flippedRef.current, true);
        setSwapAnim(null);
        setBoard(workingBoard);
        await sleep(220);
        if (sessionIdRef.current !== session) return;

        matches = findMatches(workingBoard, isTwoColor);
      } else {
        // Step 1: Animate swap with Quirky physics
        const swappedBoard = swapPiecesOnBoard(board, from, to);
        setSwapAnim({
          id: swapAnimIdRef.current++,
          from,
          to,
          fromType: movingPiece.type,
          toType: targetPiece.type,
          phase: 'forward',
        });
        setBoard(swappedBoard);
        sound.playSwap();
        await sleep(230);
        if (sessionIdRef.current !== session) return;

        workingBoard = swappedBoard;
        matches = findMatches(workingBoard, isTwoColor);

        // Invalid swap — does not form a 3-in-a-row, bounce smoothly back with no move penalty
        if (matches.length === 0) {
          sound.playInvalidSwap();
          setSwapAnim({
            id: swapAnimIdRef.current++,
            from: to,
            to: from,
            fromType: targetPiece.type,
            toType: movingPiece.type,
            phase: 'bounce',
          });
          setBoard(board);
          flashBanner('Swap must form 3 or more matching pieces — no move spent', 1800);
          await sleep(230);
          if (sessionIdRef.current !== session) return;
          setSwapAnim(null);
          setIsAnimating(false);
          return;
        }
      }

      setSwapAnim(null);
      setLastSwap({ from, to });
      setMovesMade((prev) => prev + 1);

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
      let workingCaptured: CapturedPiecesState = {
        byWhite: [...capturedRef.current.byWhite],
        byBlack: [...capturedRef.current.byBlack],
      };
      const moveCaptureNotes: string[] = [];
      let lastCapturedBy: PieceColor | null = null;

      while (matches.length > 0) {
        cascadeDepth += 1;
        totalGroupsInMove += matches.length;
        setActiveCascade(cascadeDepth);

        if (cascadeDepth > maxComboRef.current) {
          maxComboRef.current = cascadeDepth;
          setMaxCombo(cascadeDepth);
        }

        const clearedKeys = expandMatchedCells(matches);
        const {
          points,
          bonusMoves,
          bonusSeconds,
          bestTier,
          promotions,
          capturedByWhite,
          capturedByBlack,
        } = scoreMatchGroups(matches, clearedKeys.size, cascadeDepth);

        totalMovePoints += points;
        if (promotions.length > 0) {
          moveBestTier = 'promotion';
        } else if (bestTier === 'checkmate' && moveBestTier !== 'promotion') {
          moveBestTier = 'checkmate';
        } else if (bestTier === 'check' && moveBestTier === 'standard') {
          moveBestTier = 'check';
        }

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

        // Apply pure-color captures in 2-color mode
        const hasCaptures =
          isTwoColor && (capturedByWhite.length > 0 || capturedByBlack.length > 0);
        if (hasCaptures) {
          workingCaptured = {
            byWhite: [...workingCaptured.byWhite, ...capturedByWhite],
            byBlack: [...workingCaptured.byBlack, ...capturedByBlack],
          };
          capturedRef.current = workingCaptured;
          setCaptured(workingCaptured);

          for (const capType of capturedByWhite) {
            const val = PIECE_META[capType].materialValue;
            moveCaptureNotes.push(`W captures ${PIECE_META[capType].name} (+${val})`);
            lastCapturedBy = 'w';
          }
          for (const capType of capturedByBlack) {
            const val = PIECE_META[capType].materialValue;
            moveCaptureNotes.push(`B captures ${PIECE_META[capType].name} (+${val})`);
            lastCapturedBy = 'b';
          }

          const favorable =
            modeRef.current === 'duel'
              ? duelSideRef.current === 'w'
                ? capturedByWhite.length >= capturedByBlack.length
                : capturedByBlack.length >= capturedByWhite.length
              : true;
          sound.playCapture(favorable);
        }

        if (promotions.length > 0) {
          setPromotionsCount((prev) => prev + promotions.length);
          sound.playPromotion();
        } else {
          sound.playMatch(cascadeDepth, bestTier);
        }

        // Quirky Checkmate / Promotion flair
        const leadGroup = matches[0];
        if (bestTier === 'checkmate') {
          triggerBoardShake();
          triggerConfetti(leadGroup.anchor);
        } else if (bestTier === 'check' || hasCaptures) {
          triggerBoardShake();
        }

        // Floating tactical callout at primary match anchor
        let subtext: string | undefined;
        let accent: FloatingCallout['accent'] = cascadeDepth >= 2 ? 'gold' : 'ivory';

        if (promotions.length > 0) {
          subtext = 'Promotion · Queen +1';
          accent = 'gold';
        } else if (hasCaptures) {
          if (capturedByWhite.length > 0 && capturedByBlack.length === 0) {
            const cap = capturedByWhite[0];
            subtext = `White captures Black ${PIECE_META[cap].name} (+${PIECE_META[cap].materialValue})`;
            accent =
              modeRef.current === 'duel' && duelSideRef.current === 'b' ? 'crimson' : 'emerald';
          } else if (capturedByBlack.length > 0 && capturedByWhite.length === 0) {
            const cap = capturedByBlack[0];
            subtext = `Black captures White ${PIECE_META[cap].name} (+${PIECE_META[cap].materialValue})`;
            accent =
              modeRef.current === 'duel' && duelSideRef.current === 'w' ? 'crimson' : 'emerald';
          } else {
            subtext = 'Dual Color Capture!';
            accent = 'gold';
          }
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
        await sleep(250);
        if (sessionIdRef.current !== session) return;

        // Collapse surviving pieces & refill from visual top
        setClearingKeys(new Set());
        workingBoard = collapseAndRefillBoard(
          workingBoard,
          clearedKeys,
          promotions,
          flippedRef.current
        );
        setBoard(workingBoard);

        if (promotions.length > 0) {
          const celKeys = new Set<string>();
          for (let r = 0; r < workingBoard.length; r++) {
            for (let c = 0; c < workingBoard[r].length; c++) {
              if (workingBoard[r][c]?.isPromoted) celKeys.add(`${r},${c}`);
            }
          }
          setCelebrationKeys(celKeys);
          window.setTimeout(() => setCelebrationKeys(new Set()), 850);
        }

        await sleep(255);
        if (sessionIdRef.current !== session) return;

        matches = findMatches(workingBoard, isTwoColor);
      }

      // Append chess-notation entry to move log
      const sep = mechanic === 'capture' ? '×' : '↔';
      const notation = `${PIECE_META[movingPiece.type].notation}${toAlgebraic(from)} ${sep} ${toAlgebraic(to)}`;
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
          captureDetail: moveCaptureNotes[0],
          capturedBy: lastCapturedBy,
        },
        ...prev.slice(0, 7),
      ]);

      setHighScores(updateLiveHighScore(modeRef.current, scoreRef.current, maxComboRef.current));
      setActiveCascade(0);

      // Evaluate Material Duel win/loss condition
      if (modeRef.current === 'duel') {
        const netAdv = computeMaterialAdvantage(workingCaptured);
        const playerAdv = duelSideRef.current === 'w' ? netAdv : -netAdv;
        const margin = duelTargetRef.current;

        if (playerAdv >= margin) {
          setIsAnimating(false);
          finishGame(scoreRef.current, maxComboRef.current, 'duel', 'victory');
          return;
        }
        if (playerAdv <= -margin) {
          setIsAnimating(false);
          finishGame(scoreRef.current, maxComboRef.current, 'duel', 'defeat');
          return;
        }
      }

      // Check end-of-game for Classic mode
      if (modeRef.current === 'classic' && remainingMoves <= 0) {
        setIsAnimating(false);
        finishGame(scoreRef.current, maxComboRef.current, 'classic');
        return;
      }

      // Deadlock check: guarantee playable chess moves exist
      const availableSwaps = findAllValidSwaps(workingBoard, {
        twoColorMode: isTwoColor,
        preferredSide: modeRef.current === 'duel' ? duelSideRef.current : null,
        moveMechanic: mechanic,
        flipped: flippedRef.current,
      });
      if (availableSwaps.length === 0) {
        flashBanner('No legal matching moves left — reshuffling board', 2500);
        sound.playReshuffle();
        await sleep(360);
        if (sessionIdRef.current !== session) return;
        const fresh = reshuffleBoard(
          workingBoard,
          isTwoColor,
          mechanic,
          flippedRef.current
        );
        setBoard(fresh);
        await sleep(260);
        if (sessionIdRef.current !== session) return;
      }

      setIsAnimating(false);
    },
    [
      board,
      isAnimating,
      flashBanner,
      spawnCallout,
      finishGame,
      triggerBoardShake,
      triggerConfetti,
    ]
  );

  const handleSquareClick = useCallback(
    (coord: Coord) => {
      if (isAnimating || gameState !== 'PLAYING') return;
      const clickedPiece = board[coord.row][coord.col];
      if (!clickedPiece) return;

      if (coordsEqual(selected, coord)) {
        setSelected(null);
        return;
      }

      if (
        selected &&
        isLegalSwapTarget(
          board,
          selected,
          coord,
          twoColorMode,
          prefs.moveMechanic === 'capture'
        )
      ) {
        void executeSwap(selected, coord);
        return;
      }

      setSelected(coord);
      setInspectedPieceOverride(clickedPiece.type);
      setHintSwap(null);
      sound.playSelect();

      if (clickedPiece.type === 'pawn') {
        const isBlack = twoColorMode && clickedPiece.color === 'b';
        if (!isBlack && coord.row === 0) {
          flashBanner(
            'White Pawn at Rank 8 — swap another piece into it or match to promote!',
            2600
          );
        } else if (isBlack && coord.row === 7) {
          flashBanner(
            'Black Pawn at Rank 1 — swap another piece into it or match to promote!',
            2600
          );
        }
      }
    },
    [board, selected, isAnimating, gameState, twoColorMode, prefs.moveMechanic, executeSwap, flashBanner]
  );

  const handleDirectSwap = useCallback(
    (from: Coord, to: Coord) => {
      if (isAnimating || gameState !== 'PLAYING') return;
      if (isLegalSwapTarget(board, from, to, twoColorMode, prefs.moveMechanic === 'capture')) {
        void executeSwap(from, to);
      } else {
        sound.playInvalidSwap();
        const piece = board[from.row][from.col];
        if (piece) {
          flashBanner(`${PIECE_META[piece.type].name} cannot move to ${toAlgebraic(to)}`, 1800);
        }
      }
    },
    [board, isAnimating, gameState, twoColorMode, prefs.moveMechanic, executeSwap, flashBanner]
  );

  const handleRequestHint = useCallback(() => {
    if (isAnimating || gameState !== 'PLAYING') return;
    const swaps = findAllValidSwaps(board, {
      twoColorMode,
      preferredSide: mode === 'duel' ? duelSide : null,
      moveMechanic: prefs.moveMechanic,
      flipped,
    });
    if (swaps.length > 0) {
      setHintSwap(swaps[0]);
      setSelected(null);
      setInspectedPieceOverride(swaps[0].pieceType);
      sound.playSelect();
      const sep = prefs.moveMechanic === 'capture' ? '×' : '↔';
      flashBanner(
        `Hint: ${PIECE_META[swaps[0].pieceType].name} ${toAlgebraic(swaps[0].from)} ${sep} ${toAlgebraic(swaps[0].to)}`,
        2600
      );
    } else {
      const fresh = reshuffleBoard(board, twoColorMode, prefs.moveMechanic, flipped);
      setBoard(fresh);
      sound.playReshuffle();
      flashBanner('Board reshuffled for new tactical lines', 2200);
    }
  }, [board, isAnimating, gameState, twoColorMode, mode, duelSide, prefs.moveMechanic, flipped, flashBanner]);

  const handleManualReshuffle = useCallback(() => {
    if (isAnimating || gameState !== 'PLAYING') return;
    if (mode !== 'zen' && shufflesLeft <= 0) return;

    setSelected(null);
    setHintSwap(null);
    const fresh = reshuffleBoard(board, twoColorMode, prefs.moveMechanic, flipped);
    setBoard(fresh);
    if (mode !== 'zen') {
      setShufflesLeft((prev) => Math.max(0, prev - 1));
    }
    sound.playReshuffle();
    flashBanner('Board reshuffled', 1600);
  }, [board, isAnimating, gameState, mode, shufflesLeft, twoColorMode, prefs.moveMechanic, flipped, flashBanner]);

  const handleFlipBoard = useCallback(() => {
    if (isAnimating) return;
    setFlipped((prev) => {
      const next = !prev;
      flippedRef.current = next;
      return next;
    });
    sound.playSelect();
  }, [isAnimating]);

  const handleToggleColorMode = useCallback(() => {
    if (mode === 'duel' || isAnimating) return;
    const nextColorMode: ColorMode = prefs.colorMode === 'two-color' ? 'six-color' : 'two-color';
    updatePrefs({ colorMode: nextColorMode });
    flashBanner(
      nextColorMode === 'two-color'
        ? '2-Color Mode: Pawns move by color & pure matches capture pieces'
        : '6-Color Gemstone Mode active',
      2400
    );
  }, [mode, isAnimating, prefs.colorMode, updatePrefs, flashBanner]);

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
      } else if ((e.key === 'f' || e.key === 'F') && gameState === 'PLAYING' && !showGuide && !showScores) {
        handleFlipBoard();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    selected,
    showGuide,
    showScores,
    handleRequestHint,
    handleFlipBoard,
    handleToggleMute,
  ]);

  // Determine which piece to display in the live Tactical Inspector
  const inspectedPiece = useMemo(() => {
    if (selected && board[selected.row]?.[selected.col]) {
      return board[selected.row][selected.col]!;
    }
    if (hoveredCoord && board[hoveredCoord.row]?.[hoveredCoord.col]) {
      return board[hoveredCoord.row][hoveredCoord.col]!;
    }
    return null;
  }, [selected, hoveredCoord, board]);

  const inspectedPieceType: PieceType = inspectedPiece?.type ?? inspectedPieceOverride;
  const inspectedPieceSide: PieceColor = inspectedPiece?.color ?? 'w';
  const inspectedMeta = PIECE_META[inspectedPieceType];
  const rankInfo = getRankForScore(score);
  const currentBest = Math.max(highScores[mode], score);

  const netAdvantage = computeMaterialAdvantage(captured);
  const playerMaterialLead = duelSide === 'w' ? netAdvantage : -netAdvantage;

  return (
    <div className="min-h-screen flex flex-col bg-[#11151B] text-[#F1ECE2]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="w-full border-b border-white/8 bg-[#13171F]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              sessionIdRef.current += 1;
              setIsAnimating(false);
              setGameState('TITLE_MENU');
            }}
            className="font-display text-lg font-semibold tracking-tight text-[#F6F1E7] hover:text-[#F0C15A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Match-3 Chess Piece Tango
          </button>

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
          prefs={prefs}
          duelSide={duelSide}
          duelTarget={duelTarget}
          onSelectMode={setMode}
          onUpdatePrefs={updatePrefs}
          onSelectDuelSide={setDuelSide}
          onSelectDuelTarget={setDuelTarget}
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
                <div className="mb-2 flex items-center justify-between gap-4 text-xs text-[#B6B0A6] min-h-[20px]">
                  <span className="truncate">
                    {statusBanner ? (
                      <span className="text-[#F0C15A] font-medium">{statusBanner}</span>
                    ) : selected && board[selected.row]?.[selected.col] ? (
                      <span>
                        Selected{' '}
                        <strong className="text-[#F6F1E7] font-semibold">
                          {twoColorMode
                            ? `${board[selected.row][selected.col]!.color === 'w' ? 'White' : 'Black'} `
                            : ''}
                          {PIECE_META[board[selected.row][selected.col]!.type].name} at{' '}
                          {toAlgebraic(selected)}
                        </strong>{' '}
                        · {legalTargets.length} legal swap{legalTargets.length === 1 ? '' : 's'}
                      </span>
                    ) : (
                      <span>
                        {prefs.moveMechanic === 'capture'
                          ? 'Capture any piece & shift the vacated file to form a Match-3'
                          : twoColorMode
                            ? 'Match any 3+ by type · Pure-color matches capture pieces'
                            : 'Select or drag any chess piece to swap along its legal movement pattern'}
                      </span>
                    )}
                  </span>

                  {activeCascade >= 2 && (
                    <span className="font-mono tabular-nums font-semibold text-[#F0C15A] whitespace-nowrap shrink-0">
                      {activeCascade}× Cascade
                    </span>
                  )}
                </div>

                <div
                  className={
                    gameState === 'PAUSED'
                      ? 'opacity-15 blur-sm pointer-events-none transition-opacity'
                      : 'transition-opacity'
                  }
                >
                  <ChessMatchBoard
                    board={board}
                    boardTheme={boardTheme}
                    pieceStyle={prefs.pieceStyle}
                    quirkyEyes={prefs.quirkyEyes}
                    colorMode={effectiveColorMode}
                    moveMechanic={prefs.moveMechanic}
                    flipped={flipped}
                    captured={twoColorMode ? captured : undefined}
                    duelSide={mode === 'duel' ? duelSide : null}
                    duelTarget={mode === 'duel' ? duelTarget : undefined}
                    selected={selected}
                    legalTargets={legalTargets}
                    hintSwap={hintSwap}
                    lastSwap={lastSwap}
                    swapAnim={swapAnim}
                    clearingKeys={clearingKeys}
                    celebrationKeys={celebrationKeys}
                    boardShake={boardShake}
                    confettiAnchor={confettiAnchor}
                    floatingCallouts={floatingCallouts}
                    isAnimating={isAnimating}
                    onSquareClick={handleSquareClick}
                    onDirectSwap={handleDirectSwap}
                    onHoverPiece={setHoveredCoord}
                  />
                </div>
              </div>
            </div>

            {/* Right Tactical HUD Sidebar */}
            <aside className="lg:col-span-5 xl:col-span-5 w-full max-w-[460px] mx-auto lg:mx-0 rounded-xl bg-[#161A22] border border-[#282E3A] p-5 flex flex-col gap-4">
              {/* Primary Match Metrics */}
              <div>
                <div className="flex items-baseline justify-between gap-2 text-xs text-[#A39D94]">
                  <span className="capitalize">
                    {mode === 'duel'
                      ? `Material Duel · ${duelSide === 'w' ? 'White' : 'Black'} (±${duelTarget})`
                      : `${mode} Match · ${rankInfo.title}`}
                  </span>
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
                          : mode === 'duel'
                            ? 'Material Lead'
                            : 'Format'}
                    </div>
                    <div
                      className={`mt-0.5 font-mono tabular-nums text-3xl font-semibold tracking-tight ${
                        mode === 'duel'
                          ? playerMaterialLead > 0
                            ? 'text-[#6EE7B7]'
                            : playerMaterialLead < 0
                              ? 'text-[#FB7185]'
                              : 'text-[#F0C15A]'
                          : (mode === 'classic' && movesLeft <= 5) ||
                              (mode === 'blitz' && timeLeft <= 15)
                            ? 'text-[#FB7185]'
                            : 'text-[#F0C15A]'
                      }`}
                    >
                      {mode === 'classic'
                        ? movesLeft
                        : mode === 'blitz'
                          ? formatClock(timeLeft)
                          : mode === 'duel'
                            ? playerMaterialLead > 0
                              ? `+${playerMaterialLead}`
                              : `${playerMaterialLead}`
                            : 'Endless'}
                    </div>
                  </div>
                </div>

                {/* Progress / Tug-of-war bar */}
                {mode === 'duel' ? (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-[#9C978E] font-mono tabular-nums mb-1.5">
                      <span className="text-[#FB7185]">-{duelTarget} Loss</span>
                      <span>Moves: {movesMade}</span>
                      <span className="text-[#6EE7B7]">+{duelTarget} Win</span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-[#242B36] overflow-hidden">
                      <div className="absolute inset-y-0 left-1/2 w-px bg-white/30 z-10" />
                      {playerMaterialLead !== 0 && (
                        <div
                          className={`absolute inset-y-0 transition-all duration-300 ${
                            playerMaterialLead > 0 ? 'bg-[#34D399]' : 'bg-[#FB7185]'
                          }`}
                          style={{
                            left:
                              playerMaterialLead > 0
                                ? '50%'
                                : `${Math.max(0, 50 - (Math.abs(playerMaterialLead) / duelTarget) * 50)}%`,
                            width: `${Math.min(50, (Math.abs(playerMaterialLead) / duelTarget) * 50)}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                ) : mode === 'blitz' ? (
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

              <div className="h-px bg-white/8" />

              {/* Compact Appearance & Board Controls */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#9C978E]">Theme &amp; Style</span>
                  <div className="flex items-center gap-1.5">
                    {BOARD_THEME_ORDER.map((id: BoardThemeId) => {
                      const t = BOARD_THEMES[id];
                      const active = prefs.boardTheme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          title={t.name}
                          aria-label={`${t.name} board theme`}
                          onClick={() => updatePrefs({ boardTheme: id })}
                          className={`w-5 h-5 rounded overflow-hidden border grid grid-cols-2 grid-rows-2 cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#F0C15A] border-white/70'
                              : 'border-white/15 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <span style={{ backgroundColor: t.lightSquare }} />
                          <span style={{ backgroundColor: t.darkSquare }} />
                          <span style={{ backgroundColor: t.darkSquare }} />
                          <span style={{ backgroundColor: t.lightSquare }} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
                    {(
                      [
                        { id: 'quirky', label: 'Quirky' },
                        { id: 'staunton', label: 'Staunton' },
                      ] as { id: PieceStyle; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updatePrefs({ pieceStyle: s.id })}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                          prefs.pieceStyle === s.id
                            ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                            : 'text-[#CFCAC0] hover:text-white'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {prefs.pieceStyle === 'quirky' && (
                    <button
                      type="button"
                      onClick={() => updatePrefs({ quirkyEyes: !prefs.quirkyEyes })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                        prefs.quirkyEyes
                          ? 'bg-[#1F2531] border-[#3B4457] text-[#F1ECE2]'
                          : 'bg-[#141820] border-white/10 text-[#8E8980]'
                      }`}
                      title="Toggle expressive googly eyes"
                    >
                      {prefs.quirkyEyes ? (
                        <Eye className="w-3 h-3 text-[#F0C15A]" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                      <span>Eyes</span>
                    </button>
                  )}

                  {mode !== 'duel' && (
                    <button
                      type="button"
                      onClick={handleToggleColorMode}
                      disabled={isAnimating}
                      className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                        twoColorMode
                          ? 'bg-[#221D18] border-[#D99B26] text-[#F0C15A]'
                          : 'bg-[#1F2531] border-[#313949] text-[#CFCAC0]'
                      }`}
                      title="Toggle 2-Color Light & Dark mode"
                    >
                      {twoColorMode ? '2-Color' : '6-Color'}
                    </button>
                  )}

                  <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
                    {(
                      [
                        { id: 'swap', label: 'Swap' },
                        { id: 'capture', label: 'Capture' },
                      ] as { id: MoveMechanic; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isAnimating}
                        onClick={() => updatePrefs({ moveMechanic: m.id })}
                        title={
                          m.id === 'capture'
                            ? 'Capture & Shift: capture any piece and drop the vacated column'
                            : 'Classic Swap: swap two pieces along a legal chess move'
                        }
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                          prefs.moveMechanic === m.id
                            ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                            : 'text-[#CFCAC0] hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleFlipBoard}
                    disabled={isAnimating}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1F2531] hover:bg-[#283040] border border-[#313949] text-[11px] font-medium text-[#F1ECE2] transition-colors cursor-pointer disabled:opacity-45"
                    title="Flip Board (F)"
                  >
                    <ArrowUpDown className="w-3 h-3 text-[#C9B99F]" />
                    <span>Flip (F)</span>
                  </button>
                </div>
              </div>

              <div className="h-px bg-white/8" />

              {/* Live Interactive Piece Movement Inspector */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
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
                          <ChessPieceIcon
                            type={type}
                            pieceStyle={prefs.pieceStyle}
                            colorMode={effectiveColorMode}
                            side={inspectedPieceSide}
                            quirkyEyes={prefs.quirkyEyes}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <MovementPreviewGrid
                    type={inspectedPieceType}
                    size="sm"
                    pieceStyle={prefs.pieceStyle}
                    colorMode={effectiveColorMode}
                    side={inspectedPieceSide}
                    quirkyEyes={prefs.quirkyEyes}
                    boardTheme={boardTheme}
                    flipped={flipped}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F6F1E7]">
                        {twoColorMode
                          ? `${inspectedPieceSide === 'w' ? 'White' : 'Black'} ${inspectedMeta.name}`
                          : inspectedMeta.name}
                      </span>
                      <span className="text-xs text-[#8E8980]">·</span>
                      <span className="text-xs text-[#B6B0A6]">
                        {twoColorMode
                          ? `${inspectedMeta.materialValue} pt${inspectedMeta.materialValue === 1 ? '' : 's'}`
                          : inspectedMeta.colorName}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#B6B0A6] leading-relaxed">
                      {inspectedMeta.movementDetail}
                    </p>
                  </div>
                </div>
              </div>

              <div className="h-px bg-white/8" />

              {/* Tactical Action Controls */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRequestHint}
                  disabled={isAnimating}
                  className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#1F2531] hover:bg-[#283040] disabled:opacity-45 border border-[#313949] text-xs font-medium text-[#F1ECE2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#F0C15A]" />
                  <span>Hint (H)</span>
                </button>

                <button
                  type="button"
                  onClick={handleManualReshuffle}
                  disabled={isAnimating || (mode !== 'zen' && shufflesLeft <= 0)}
                  className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#1F2531] hover:bg-[#283040] disabled:opacity-40 border border-[#313949] text-xs font-medium text-[#F1ECE2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#C9B99F]" />
                  <span>
                    {mode === 'zen' ? 'Reshuffle' : `Reshuffle (${shufflesLeft})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                  className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#1B202A] hover:bg-[#242B38] border border-[#2B3240] text-xs font-medium text-[#CFCAC0] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#1B202A] hover:bg-[#242B38] border border-[#2B3240] text-xs font-medium text-[#CFCAC0] transition-colors cursor-pointer whitespace-nowrap"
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

              <div className="h-px bg-white/8" />

              {/* Recent Match Notation Log */}
              <div className="flex-1 min-h-[112px]">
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
                          <span className="text-[#8E8980] truncate">
                            {entry.captureDetail ? entry.captureDetail : entry.detail}
                          </span>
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
      {showGuide && (
        <PieceGuideModal
          pieceStyle={prefs.pieceStyle}
          colorMode={effectiveColorMode}
          quirkyEyes={prefs.quirkyEyes}
          boardTheme={boardTheme}
          onClose={() => setShowGuide(false)}
        />
      )}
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
          duelOutcome={duelOutcome}
          duelSide={duelSide}
          duelTarget={duelTarget}
          captured={captured}
          movesMade={movesMade}
          pieceStyle={prefs.pieceStyle}
          quirkyEyes={prefs.quirkyEyes}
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

import { X } from 'lucide-react';
import { getRankForScore, MATERIAL_SORT_ORDER, PIECE_META, PIECE_ORDER } from '../game/chessRules';
import { computeMaterialAdvantage } from '../game/engine';
import { BoardThemeSpec } from '../game/themes';
import {
  CapturedPiecesState,
  ColorMode,
  DuelOutcome,
  DuelTargetMargin,
  GameMode,
  HighScoreRecord,
  PieceColor,
  PieceStyle,
} from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';
import { MovementPreviewGrid } from './MovementPreviewGrid';

interface PieceGuideModalProps {
  pieceStyle: PieceStyle;
  colorMode: ColorMode;
  quirkyEyes: boolean;
  boardTheme: BoardThemeSpec;
  onClose: () => void;
}

export function PieceGuideModal({
  pieceStyle,
  colorMode,
  quirkyEyes,
  boardTheme,
  onClose,
}: PieceGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="piece-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#161A21] border border-[#2E3542] shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 id="piece-guide-title" className="text-2xl font-semibold text-[#F6F1E7]">
              Piece Movement &amp; Scoring Guide
            </h2>
            <p className="mt-1 text-sm text-[#A39D94]">
              Swap any piece with a different piece along its legal chess pattern to form lines of
              three or more.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-2 rounded-lg text-[#B6B0A6] hover:text-[#F6F1E7] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {PIECE_ORDER.map((type, idx) => {
            const meta = PIECE_META[type];
            const side: PieceColor = idx % 2 === 0 ? 'w' : 'b';
            return (
              <div
                key={type}
                className="flex items-start gap-4 rounded-lg bg-[#1C212A] border border-[#2B3240] p-4"
              >
                <MovementPreviewGrid
                  type={type}
                  size="sm"
                  pieceStyle={pieceStyle}
                  colorMode={colorMode}
                  side={side}
                  quirkyEyes={quirkyEyes}
                  boardTheme={boardTheme}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 shrink-0">
                      <ChessPieceIcon
                        type={type}
                        pieceStyle={pieceStyle}
                        colorMode={colorMode}
                        side={side}
                        quirkyEyes={quirkyEyes}
                      />
                    </div>
                    <h3 className="text-base font-semibold text-[#F6F1E7]">{meta.name}</h3>
                    <span className="text-xs font-mono text-[#9C978E]">
                      ({meta.notation} · {meta.materialValue} pt{meta.materialValue === 1 ? '' : 's'})
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#C6C0B6] leading-relaxed">
                    {meta.movementDetail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="font-semibold text-[#F6F1E7]">Check (Match 4) &amp; Checkmate (5+)</div>
            <p className="mt-1 text-[#A39D94] leading-relaxed">
              Match 4 for 220 base pts (+1 move / +2s). Match 5+ or L/T intersections for a 3×3
              Royal Blast, 450+ base pts, and +2 moves / +4s.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#F6F1E7]">2-Color, Capture &amp; Material Duel</div>
            <p className="mt-1 text-[#A39D94] leading-relaxed">
              White pawns advance toward Rank 8; Black pawns advance toward Rank 1. Enable{' '}
              <strong>Capture &amp; Shift</strong> to capture any piece and drop the vacated file
              down to form a Match-3. Pure same-color matches capture an opposite-color piece
              (P=1, N=3, B=3, K=4, R=5, Q=9) to the board edge!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HighScoresModalProps {
  records: HighScoreRecord;
  onClose: () => void;
}

export function HighScoresModal({ records, onClose }: HighScoresModalProps) {
  const rows = [
    { label: 'Classic (25 Moves)', score: records.classic, sub: '' },
    { label: 'Blitz (90 Seconds)', score: records.blitz, sub: '' },
    { label: 'Zen (Endless)', score: records.zen, sub: '' },
    {
      label: 'Material Duel (±12 / ±18 / ±24)',
      score: records.duel,
      sub: `${records.duelWins}W – ${records.duelLosses}L`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="high-scores-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#161A21] border border-[#2E3542] shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <h2 id="high-scores-title" className="text-xl font-semibold text-[#F6F1E7]">
            Personal Records
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close records"
            className="p-2 rounded-lg text-[#B6B0A6] hover:text-[#F6F1E7] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-white/8">
          {rows.map((row) => {
            const rank = getRankForScore(row.score);
            return (
              <div key={row.label} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[#F1ECE2]">{row.label}</div>
                  <div className="text-xs text-[#9C978E]">
                    {row.sub
                      ? row.sub
                      : row.score > 0
                        ? rank.title
                        : 'Unplayed'}
                  </div>
                </div>
                <div className="font-mono tabular-nums text-lg font-semibold text-[#F0C15A]">
                  {row.score.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#A39D94] font-mono tabular-nums">
          <span>Best Cascade · {records.bestCombo}×</span>
          <span>Games Finished · {records.gamesPlayed}</span>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  mode: GameMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  maxCombo: number;
  matchesCleared: number;
  promotions: number;
  duelOutcome?: DuelOutcome;
  duelSide?: PieceColor;
  duelTarget?: DuelTargetMargin;
  captured?: CapturedPiecesState;
  movesMade?: number;
  pieceStyle?: PieceStyle;
  quirkyEyes?: boolean;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  mode,
  score,
  bestScore,
  isNewBest,
  maxCombo,
  matchesCleared,
  promotions,
  duelOutcome = null,
  duelSide = 'w',
  duelTarget = 18,
  captured,
  movesMade = 0,
  pieceStyle = 'quirky',
  quirkyEyes = true,
  onPlayAgain,
  onReturnTitle,
}: GameOverModalProps) {
  const rank = getRankForScore(score);
  const modeLabel =
    mode === 'classic'
      ? 'Classic'
      : mode === 'blitz'
        ? 'Blitz'
        : mode === 'duel'
          ? 'Material Duel'
          : 'Zen';

  const netAdv = captured ? computeMaterialAdvantage(captured) : 0;
  const playerLead = duelSide === 'w' ? netAdv : -netAdv;
  const isVictory = mode === 'duel' && duelOutcome === 'victory';
  const isDefeat = mode === 'duel' && duelOutcome === 'defeat';

  const sortByValue = (list: CapturedPiecesState['byWhite']) => {
    const order = new Map(MATERIAL_SORT_ORDER.map((t, i) => [t, i]));
    return [...list].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#161A21] border border-[#3A3228] shadow-2xl p-6 text-center">
        <p className="text-xs text-[#C9B99F]">
          {modeLabel}
          {mode === 'duel'
            ? ` · Playing ${duelSide === 'w' ? 'White' : 'Black'} (±${duelTarget})`
            : ` · ${rank.title}`}
        </p>
        <h2
          id="game-over-title"
          className={`mt-1.5 text-3xl font-semibold ${
            isVictory
              ? 'text-[#6EE7B7]'
              : isDefeat
                ? 'text-[#FDA4AF]'
                : 'text-[#F6F1E7]'
          }`}
        >
          {isVictory ? 'Victory!' : isDefeat ? 'Defeat' : 'Match Concluded'}
        </h2>

        {mode === 'duel' && (
          <p className="mt-1 text-xs text-[#B6B0A6]">
            {isVictory
              ? `Reached ${playerLead >= 0 ? `+${playerLead}` : playerLead} material lead in ${movesMade} moves.`
              : `Opponent reached ${Math.abs(playerLead)} material lead after ${movesMade} moves.`}
          </p>
        )}

        <div className="mt-5 py-4 border-y border-white/10">
          <div className="text-xs text-[#9C978E]">Final Score</div>
          <div className="mt-1 font-mono tabular-nums text-4xl font-semibold text-[#F0C15A]">
            {score.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-[#B6B0A6] font-mono tabular-nums">
            {isNewBest
              ? 'New personal best!'
              : `Personal best · ${bestScore.toLocaleString()}`}
          </div>
        </div>

        {mode === 'duel' && captured && (
          <div className="mt-4 rounded-lg bg-[#11151B] border border-white/8 p-3 space-y-2 text-left text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#CFCAC0] font-medium">White captured:</span>
              <div className="flex items-center gap-0.5 flex-wrap justify-end">
                {captured.byWhite.length === 0 ? (
                  <span className="text-[#7D7870]">None</span>
                ) : (
                  sortByValue(captured.byWhite).map((t, i) => (
                    <div key={i} className="w-4 h-4">
                      <ChessPieceIcon
                        type={t}
                        pieceStyle={pieceStyle}
                        colorMode="two-color"
                        side="b"
                        quirkyEyes={quirkyEyes}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#CFCAC0] font-medium">Black captured:</span>
              <div className="flex items-center gap-0.5 flex-wrap justify-end">
                {captured.byBlack.length === 0 ? (
                  <span className="text-[#7D7870]">None</span>
                ) : (
                  sortByValue(captured.byBlack).map((t, i) => (
                    <div key={i} className="w-4 h-4">
                      <ChessPieceIcon
                        type={t}
                        pieceStyle={pieceStyle}
                        colorMode="two-color"
                        side="w"
                        quirkyEyes={quirkyEyes}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#F1ECE2]">
              {matchesCleared}
            </div>
            <div className="text-[11px] text-[#9C978E]">Matches</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#F1ECE2]">
              {maxCombo}×
            </div>
            <div className="text-[11px] text-[#9C978E]">Peak Cascade</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#F1ECE2]">
              {mode === 'duel' ? movesMade : promotions}
            </div>
            <div className="text-[11px] text-[#9C978E]">
              {mode === 'duel' ? 'Moves' : 'Promotions'}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-6 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E5A935] text-[#11151B] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 py-2.5 rounded-lg bg-[#1F2530] hover:bg-[#293140] border border-[#323B4B] text-[#E5DEC9] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Change Mode
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  mode: GameMode;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({ mode, onResume, onRestart, onReturnTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm rounded-xl bg-[#161A21] border border-[#2E3542] shadow-2xl p-6 text-center">
        <p className="text-xs text-[#A39D94] capitalize">{mode} Mode</p>
        <h2 id="pause-title" className="mt-1 text-2xl font-semibold text-[#F6F1E7]">
          Game Paused
        </h2>
        <p className="mt-2 text-xs text-[#9C978E]">
          The board is hidden while paused so the clock stays fair.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full px-4 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E5A935] text-[#11151B] font-semibold text-sm transition-colors cursor-pointer"
          >
            Resume Game
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full px-4 py-2.5 rounded-lg bg-[#1F2530] hover:bg-[#293140] border border-[#323B4B] text-[#E5DEC9] font-medium text-sm transition-colors cursor-pointer"
          >
            Restart Match
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full px-4 py-2.5 rounded-lg text-[#B6B0A6] hover:text-[#F6F1E7] text-sm font-medium transition-colors cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

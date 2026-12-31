import { X } from 'lucide-react';
import { getRankForScore, PIECE_META, PIECE_ORDER } from '../game/chessRules';
import { GameMode, HighScoreRecord } from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';
import { MovementPreviewGrid } from './MovementPreviewGrid';

interface PieceGuideModalProps {
  onClose: () => void;
}

export function PieceGuideModal({ onClose }: PieceGuideModalProps) {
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
              Piece Movement & Scoring Guide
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
          {PIECE_ORDER.map((type) => {
            const meta = PIECE_META[type];
            return (
              <div
                key={type}
                className="flex items-start gap-4 rounded-lg bg-[#1C212A] border border-[#2B3240] p-4"
              >
                <MovementPreviewGrid type={type} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 shrink-0">
                      <ChessPieceIcon type={type} />
                    </div>
                    <h3 className="text-base font-semibold text-[#F6F1E7]">{meta.name}</h3>
                    <span className="text-xs font-mono text-[#9C978E]">({meta.notation})</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#C6C0B6] leading-relaxed">
                    {meta.movementDetail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="font-semibold text-[#F6F1E7]">Check (Match 4)</div>
            <p className="mt-1 text-[#A39D94] leading-relaxed">
              Scores 220 base points and awards +1 bonus move in Classic or +2 seconds in Blitz.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#F6F1E7]">Checkmate (Match 5 / L / T)</div>
            <p className="mt-1 text-[#A39D94] leading-relaxed">
              Triggers a 3×3 Royal Blast around the match center, scores 450+ base points, and
              awards +2 moves or +4 seconds.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#F6F1E7]">Rank 8 Promotion</div>
            <p className="mt-1 text-[#A39D94] leading-relaxed">
              Matching a Pawn on the top row (Rank 8) awards a +250 promotion bonus and drops a new
              Queen onto that file.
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
    { label: 'Classic (25 Moves)', score: records.classic },
    { label: 'Blitz (90 Seconds)', score: records.blitz },
    { label: 'Zen (Endless)', score: records.zen },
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
                    {row.score > 0 ? rank.title : 'Unplayed'}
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
  onPlayAgain,
  onReturnTitle,
}: GameOverModalProps) {
  const rank = getRankForScore(score);
  const modeLabel = mode === 'classic' ? 'Classic' : mode === 'blitz' ? 'Blitz' : 'Zen';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#161A21] border border-[#3A3228] shadow-2xl p-6 text-center">
        <p className="text-xs text-[#C9B99F]">
          {modeLabel} Complete · {rank.title}
        </p>
        <h2 id="game-over-title" className="mt-1.5 text-3xl font-semibold text-[#F6F1E7]">
          Match Concluded
        </h2>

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
              {promotions}
            </div>
            <div className="text-[11px] text-[#9C978E]">Promotions</div>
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

import { useState } from 'react';
import { PIECE_META, PIECE_ORDER } from '../game/chessRules';
import { BOARD_THEME_ORDER, BOARD_THEMES, BoardThemeId } from '../game/themes';
import {
  AppearancePrefs,
  ColorMode,
  DuelTargetMargin,
  GameMode,
  HighScoreRecord,
  MoveMechanic,
  PieceColor,
  PieceStyle,
} from '../game/types';
import { ChessPieceIcon } from './ChessPieceIcon';
import { MovementPreviewGrid } from './MovementPreviewGrid';

interface TitleScreenProps {
  selectedMode: GameMode;
  highScores: HighScoreRecord;
  prefs: AppearancePrefs;
  duelSide: PieceColor;
  duelTarget: DuelTargetMargin;
  onSelectMode: (mode: GameMode) => void;
  onUpdatePrefs: (patch: Partial<AppearancePrefs>) => void;
  onSelectDuelSide: (side: PieceColor) => void;
  onSelectDuelTarget: (margin: DuelTargetMargin) => void;
  onStartGame: (mode: GameMode) => void;
  onOpenGuide: () => void;
}

const MODE_OPTIONS: {
  id: GameMode;
  name: string;
  rule: string;
  summary: string;
}[] = [
  {
    id: 'classic',
    name: 'Classic',
    rule: '25 Moves',
    summary: 'Deliberate tactical play. Match 4+ pieces to earn bonus moves.',
  },
  {
    id: 'blitz',
    name: 'Blitz',
    rule: '90 Seconds',
    summary: 'Play against the chess clock. Big matches and cascades add seconds.',
  },
  {
    id: 'zen',
    name: 'Zen',
    rule: 'Endless',
    summary: 'No move cap or timer. Explore long-range chess combinations freely.',
  },
  {
    id: 'duel',
    name: 'Material Duel',
    rule: '±12 / ±18 / ±24',
    summary: '2-color battle. Pure-color matches capture enemy pieces—win by material lead.',
  },
];

const HERO_IMAGE_PATH = '/src/assets/images/chess_parlor_hero_1798690234590.jpg';

export function TitleScreen({
  selectedMode,
  highScores,
  prefs,
  duelSide,
  duelTarget,
  onSelectMode,
  onUpdatePrefs,
  onSelectDuelSide,
  onSelectDuelTarget,
  onStartGame,
  onOpenGuide,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const boardTheme = BOARD_THEMES[prefs.boardTheme];
  const effectiveColorMode: ColorMode =
    selectedMode === 'duel' ? 'two-color' : prefs.colorMode;

  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Primary Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-3.5">
            <p className="text-xs font-medium text-[#C9B99F]">
              8×8 Chessboard · Authentic Piece Movement · Match-3 Tactics
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#F6F1E7] leading-[1.08] [text-wrap:balance]">
              Every swap obeys the laws of chess.
            </h1>
            <p className="text-[15px] sm:text-base text-[#B6B0A6] leading-relaxed max-w-[54ch]">
              Slide Queens across full diagonals, leap Knights in L-shaped flips, and line up
              three or more matching pieces. Play 6-color gems or 2-color Light &amp; Dark with
              true pawn directions and material captures.
            </p>
          </div>

          {/* Mode Selector (2x2 Grid) */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-[#A39D94]">Choose Match Format</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MODE_OPTIONS.map((mode) => {
                const active = selectedMode === mode.id;
                const best = highScores[mode.id];
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSelectMode(mode.id)}
                    className={`text-left rounded-lg p-3.5 border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] ${
                      active
                        ? 'bg-[#221D18] border-[#D99B26] text-[#F6F1E7]'
                        : 'bg-[#181C23] border-[#2A303B] text-[#CFCAC0] hover:border-[#4B443B]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold whitespace-nowrap">{mode.name}</span>
                      <span className="text-xs font-mono tabular-nums text-[#C9B99F] whitespace-nowrap">
                        {mode.rule}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9C978E] leading-snug">{mode.summary}</p>
                    <div className="mt-2 pt-1.5 border-t border-white/8 text-[11px] text-[#9C978E] font-mono tabular-nums flex items-center justify-between">
                      <span>Best {best.toLocaleString()}</span>
                      {mode.id === 'duel' && (
                        <span>
                          {highScores.duelWins}W – {highScores.duelLosses}L
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode-Specific Options */}
          {selectedMode === 'duel' ? (
            <div className="rounded-lg bg-[#161A22] border border-[#2A303B] p-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-[#A39D94]">Play As</div>
                <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
                  {(['w', 'b'] as PieceColor[]).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => onSelectDuelSide(side)}
                      className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                        duelSide === side
                          ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                          : 'text-[#CFCAC0] hover:text-white'
                      }`}
                    >
                      {side === 'w' ? 'White' : 'Black'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-medium text-[#A39D94]">Win / Lose Margin</div>
                <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
                  {([12, 18, 24] as DuelTargetMargin[]).map((margin) => (
                    <button
                      key={margin}
                      type="button"
                      onClick={() => onSelectDuelTarget(margin)}
                      className={`px-3 py-1 rounded text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                        duelTarget === margin
                          ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                          : 'text-[#CFCAC0] hover:text-white'
                      }`}
                    >
                      ±{margin}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-[#161A22] border border-[#2A303B] p-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#F1ECE2]">Piece Colors</div>
                <div className="text-[11px] text-[#9C978E]">
                  {prefs.colorMode === 'two-color'
                    ? '2-Color Light & Dark · True pawn direction & captures'
                    : '6-Color Gemstone · Classic Match-3 readability'}
                </div>
              </div>
              <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
                {(
                  [
                    { id: 'six-color', label: '6-Color' },
                    { id: 'two-color', label: '2-Color' },
                  ] as { id: ColorMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ colorMode: opt.id })}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      prefs.colorMode === opt.id
                        ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                        : 'text-[#CFCAC0] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Move Style Toggle (Applies to all modes) */}
          <div className="rounded-lg bg-[#161A22] border border-[#2A303B] p-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#F1ECE2]">Move Style</div>
              <div className="text-[11px] text-[#9C978E]">
                {prefs.moveMechanic === 'capture'
                  ? 'Capture any piece & shift the vacated file down to form a Match-3'
                  : 'Swap two pieces along a legal chess movement pattern'}
              </div>
            </div>
            <div className="inline-flex rounded-md bg-[#11151B] p-0.5 border border-white/10">
              {(
                [
                  { id: 'swap', label: 'Swap' },
                  { id: 'capture', label: 'Capture & Shift' },
                ] as { id: MoveMechanic; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ moveMechanic: opt.id })}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    prefs.moveMechanic === opt.id
                      ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                      : 'text-[#CFCAC0] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Style & Board Theme Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#161A22] border border-[#2A303B] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#A39D94]">Board</span>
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
                      onClick={() => onUpdatePrefs({ boardTheme: id })}
                      className={`w-6 h-6 rounded-md overflow-hidden border transition-transform cursor-pointer grid grid-cols-2 grid-rows-2 ${
                        active
                          ? 'ring-2 ring-[#F0C15A] scale-105 border-white/60'
                          : 'border-white/15 opacity-80 hover:opacity-100'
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

            <div className="flex items-center gap-2">
              <span className="text-xs text-[#A39D94]">Pieces</span>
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
                    onClick={() => onUpdatePrefs({ pieceStyle: s.id })}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      prefs.pieceStyle === s.id
                        ? 'bg-[#D99B26] text-[#11151B] font-semibold'
                        : 'text-[#CFCAC0] hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartGame(selectedMode)}
              className="px-6 py-3 rounded-lg bg-[#D99B26] hover:bg-[#E5A935] text-[#11151B] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#11151B] focus-visible:ring-[#F5C04F]"
            >
              Start Game
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-5 py-3 rounded-lg bg-[#1A2029] hover:bg-[#232A36] border border-[#2D3543] text-[#E6E0D5] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26]"
            >
              Piece Movement Guide
            </button>
          </div>
        </div>

        {/* Right Editorial Artwork */}
        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-[#2D323B] bg-[#181C23]">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Luxury walnut and alabaster chessboard with Staunton chess pieces"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#231B15] via-[#191E26] to-[#11151B] p-8">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14">
                    <ChessPieceIcon
                      type="queen"
                      pieceStyle={prefs.pieceStyle}
                      colorMode={effectiveColorMode}
                      side="w"
                      quirkyEyes={prefs.quirkyEyes}
                      mood="cool"
                    />
                  </div>
                  <div className="w-14 h-14">
                    <ChessPieceIcon
                      type="king"
                      pieceStyle={prefs.pieceStyle}
                      colorMode={effectiveColorMode}
                      side="b"
                      quirkyEyes={prefs.quirkyEyes}
                      mood="excited"
                    />
                  </div>
                  <div className="w-14 h-14">
                    <ChessPieceIcon
                      type="knight"
                      pieceStyle={prefs.pieceStyle}
                      colorMode={effectiveColorMode}
                      side="w"
                      quirkyEyes={prefs.quirkyEyes}
                    />
                  </div>
                </div>
                <p className="text-sm text-[#B6B0A6]">Tournament 8×8 Match-3 Chessboard</p>
              </div>
            )}
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D1015]/90 via-[#0D1015]/45 to-transparent p-5 pt-16"
              aria-hidden="true"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E5DEC9]">
                <span>Select any piece to illuminate its legal chess swaps</span>
                <span className="font-mono tabular-nums text-[#F0C15A]">
                  {highScores.gamesPlayed > 0
                    ? `${highScores.gamesPlayed} games · ${highScores.bestCombo}× best cascade`
                    : 'Rank 8 / Rank 1 Pawns promote to Queens'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 6-Piece Movement Reference Strip */}
      <section className="mt-10 pt-8 border-t border-white/8">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 className="text-xl font-semibold text-[#F6F1E7]">Piece Swap Patterns</h2>
          <span className="text-xs text-[#9C978E]">
            Sliding pieces reach across the full board along their legal lines
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PIECE_ORDER.map((type, idx) => {
            const meta = PIECE_META[type];
            const previewSide: PieceColor = idx % 2 === 0 ? 'w' : 'b';
            return (
              <div
                key={type}
                className="flex items-center gap-4 rounded-lg bg-[#171B22] border border-[#262C36] p-4"
              >
                <MovementPreviewGrid
                  type={type}
                  size="sm"
                  pieceStyle={prefs.pieceStyle}
                  colorMode={effectiveColorMode}
                  side={previewSide}
                  quirkyEyes={prefs.quirkyEyes}
                  boardTheme={boardTheme}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#F6F1E7]">{meta.name}</span>
                    <span className="text-xs text-[#8E8980]">·</span>
                    <span className="text-xs text-[#B6B0A6]">
                      {effectiveColorMode === 'two-color'
                        ? `${meta.materialValue} pt${meta.materialValue === 1 ? '' : 's'}`
                        : meta.colorName}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A39D94] leading-relaxed">
                    {meta.movementSummary}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

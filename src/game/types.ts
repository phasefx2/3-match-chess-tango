import type { BoardThemeId } from './themes';

export type PieceType = 'queen' | 'rook' | 'bishop' | 'knight' | 'king' | 'pawn';

export type PieceColor = 'w' | 'b';

export type PieceStyle = 'quirky' | 'staunton';

export type ColorMode = 'six-color' | 'two-color';

export type MoveMechanic = 'swap' | 'capture';

export type PieceMood = 'normal' | 'excited' | 'shocked' | 'dizzy' | 'cool' | 'confused';

export type GameMode = 'classic' | 'blitz' | 'zen' | 'duel';

export type DuelTargetMargin = 12 | 18 | 24;

export type DuelOutcome = 'victory' | 'defeat' | null;

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Coord {
  row: number;
  col: number;
}

export interface BoardPiece {
  id: number;
  type: PieceType;
  color: PieceColor;
  row: number;
  col: number;
  isNew?: boolean;
  isClearing?: boolean;
  isPromoted?: boolean;
}

export type BoardGrid = (BoardPiece | null)[][];

export type MatchTier = 'standard' | 'check' | 'checkmate';

export interface MatchGroup {
  type: PieceType;
  cells: Coord[];
  tier: MatchTier;
  anchor: Coord;
  hasPromotionPawn: boolean;
  promotionColor: PieceColor | null;
  /** Non-null only in 2-color mode when every matched piece shares the same color. */
  pureColor: PieceColor | null;
}

export interface CapturedPiecesState {
  byWhite: PieceType[];
  byBlack: PieceType[];
}

export interface ValidSwap {
  from: Coord;
  to: Coord;
  pieceType: PieceType;
  estimatedScore: number;
  bestTier: MatchTier;
  netPlayerMaterialDelta?: number;
}

export interface MoveLogEntry {
  id: number;
  notation: string;
  detail: string;
  points: number;
  tier: MatchTier | 'promotion';
  captureDetail?: string;
  capturedBy?: PieceColor | null;
}

export interface FloatingCallout {
  id: number;
  row: number;
  col: number;
  text: string;
  subtext?: string;
  accent: 'gold' | 'crimson' | 'emerald' | 'ivory';
}

export interface HighScoreRecord {
  classic: number;
  blitz: number;
  zen: number;
  duel: number;
  duelWins: number;
  duelLosses: number;
  bestCombo: number;
  gamesPlayed: number;
}

export interface AppearancePrefs {
  pieceStyle: PieceStyle;
  quirkyEyes: boolean;
  boardTheme: BoardThemeId;
  colorMode: ColorMode;
  moveMechanic: MoveMechanic;
}

export interface SwapAnimState {
  id: number;
  from: Coord;
  to: Coord;
  fromType: PieceType;
  toType: PieceType;
  phase: 'forward' | 'bounce';
  mechanic?: MoveMechanic;
  capturedVictim?: {
    type: PieceType;
    color: PieceColor;
    row: number;
    col: number;
  } | null;
}

export interface RankInfo {
  title: string;
  minScore: number;
  nextTitle: string | null;
  nextScore: number | null;
}

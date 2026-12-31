export type PieceType = 'queen' | 'rook' | 'bishop' | 'knight' | 'king' | 'pawn';

export type GameMode = 'classic' | 'blitz' | 'zen';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Coord {
  row: number;
  col: number;
}

export interface BoardPiece {
  id: number;
  type: PieceType;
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
  hasRank8Pawn: boolean;
}

export interface ValidSwap {
  from: Coord;
  to: Coord;
  pieceType: PieceType;
  estimatedScore: number;
  bestTier: MatchTier;
}

export interface MoveLogEntry {
  id: number;
  notation: string;
  detail: string;
  points: number;
  tier: MatchTier | 'promotion';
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
  bestCombo: number;
  gamesPlayed: number;
}

export interface RankInfo {
  title: string;
  minScore: number;
  nextTitle: string | null;
  nextScore: number | null;
}

import { BoardGrid, Coord, PieceType, RankInfo } from './types';

export const BOARD_SIZE = 8;

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export const PIECE_ORDER: PieceType[] = ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'];

export const MATERIAL_SORT_ORDER: PieceType[] = ['queen', 'rook', 'king', 'bishop', 'knight', 'pawn'];

export interface PieceMeta {
  type: PieceType;
  name: string;
  notation: string;
  colorName: string;
  accentHex: string;
  surfaceHex: string;
  materialValue: number;
  movementSummary: string;
  movementDetail: string;
  /** 5x5 relative offsets shown on the live Piece Inspector mini-board (center is [2,2]) */
  previewTargets: [number, number][];
  /** Spawn probability weight */
  weight: number;
}

export const PIECE_META: Record<PieceType, PieceMeta> = {
  queen: {
    type: 'queen',
    name: 'Queen',
    notation: 'Q',
    colorName: 'Ruby',
    accentHex: '#E11D48',
    surfaceHex: '#4C0D1C',
    materialValue: 9,
    movementSummary: 'Any rank, file, or diagonal',
    movementDetail: 'Swaps with any different piece along all 8 straight and diagonal lines across the full board.',
    previewTargets: [
      [0, 0], [0, 2], [0, 4],
      [1, 1], [1, 2], [1, 3],
      [2, 0], [2, 1], [2, 3], [2, 4],
      [3, 1], [3, 2], [3, 3],
      [4, 0], [4, 2], [4, 4],
    ],
    weight: 15,
  },
  rook: {
    type: 'rook',
    name: 'Rook',
    notation: 'R',
    colorName: 'Sapphire',
    accentHex: '#2563EB',
    surfaceHex: '#102350',
    materialValue: 5,
    movementSummary: 'Any square along rank or file',
    movementDetail: 'Swaps with any different piece horizontally or vertically across the entire row or column.',
    previewTargets: [
      [0, 2], [1, 2], [3, 2], [4, 2],
      [2, 0], [2, 1], [2, 3], [2, 4],
    ],
    weight: 17,
  },
  bishop: {
    type: 'bishop',
    name: 'Bishop',
    notation: 'B',
    colorName: 'Emerald',
    accentHex: '#059669',
    surfaceHex: '#093427',
    materialValue: 3,
    movementSummary: 'Any square along diagonals',
    movementDetail: 'Swaps with any different piece along all four diagonal rays to the edge of the board.',
    previewTargets: [
      [0, 0], [0, 4],
      [1, 1], [1, 3],
      [3, 1], [3, 3],
      [4, 0], [4, 4],
    ],
    weight: 17,
  },
  knight: {
    type: 'knight',
    name: 'Knight',
    notation: 'N',
    colorName: 'Amethyst',
    accentHex: '#7C3AED',
    surfaceHex: '#2A1454',
    materialValue: 3,
    movementSummary: 'L-shape leap (2 + 1 squares)',
    movementDetail: 'Leaps in a classic chess L-pattern to swap with any different piece two squares away plus one perpendicular.',
    previewTargets: [
      [0, 1], [0, 3],
      [1, 0], [1, 4],
      [3, 0], [3, 4],
      [4, 1], [4, 3],
    ],
    weight: 17,
  },
  king: {
    type: 'king',
    name: 'King',
    notation: 'K',
    colorName: 'Gold',
    accentHex: '#D97706',
    surfaceHex: '#472B08',
    materialValue: 4,
    movementSummary: '1 square in any direction',
    movementDetail: 'Swaps with any immediately adjacent different piece horizontally, vertically, or diagonally.',
    previewTargets: [
      [1, 1], [1, 2], [1, 3],
      [2, 1], [2, 3],
      [3, 1], [3, 2], [3, 3],
    ],
    weight: 16,
  },
  pawn: {
    type: 'pawn',
    name: 'Pawn',
    notation: 'P',
    colorName: 'Obsidian',
    accentHex: '#94A3B8',
    surfaceHex: '#1E2532',
    materialValue: 1,
    movementSummary: '1 forward, diagonal-forward, or 2 from start rank',
    movementDetail: 'Advances one square straight or diagonally toward its promotion rank, plus a two-square advance from its starting rank. Matching on the promotion rank promotes a new Queen.',
    previewTargets: [
      [1, 1], [1, 2], [1, 3],
      [0, 2],
    ],
    weight: 18,
  },
};

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function toAlgebraic(coord: Coord): string {
  return `${FILES[coord.col]}${RANKS[coord.row]}`;
}

export function coordsEqual(a: Coord | null, b: Coord | null): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

/**
 * Computes every legal chess-movement swap target from `from`.
 * Because a Match-3 board is fully occupied, sliding pieces (Queen, Rook, Bishop)
 * reach along their entire unobstructed geometric ray so their chess identities shine.
 * Same-type targets are excluded because swapping two identical pieces never changes the board.
 */
export function getLegalSwapTargets(
  board: BoardGrid,
  from: Coord,
  enforceColorDirection = false,
  allowSameType = false
): Coord[] {
  const piece = board[from.row]?.[from.col];
  if (!piece) return [];

  const targets: Coord[] = [];
  const tryAdd = (r: number, c: number) => {
    if (!inBounds(r, c)) return;
    const targetPiece = board[r][c];
    if (!targetPiece) return;
    if (!allowSameType && targetPiece.type === piece.type) return;
    targets.push({ row: r, col: c });
  };

  const addRays = (directions: [number, number][]) => {
    for (const [dr, dc] of directions) {
      let r = from.row + dr;
      let c = from.col + dc;
      while (inBounds(r, c)) {
        tryAdd(r, c);
        r += dr;
        c += dc;
      }
    }
  };

  switch (piece.type) {
    case 'queen':
      addRays([
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1],
      ]);
      break;
    case 'rook':
      addRays([
        [-1, 0], [1, 0], [0, -1], [0, 1],
      ]);
      break;
    case 'bishop':
      addRays([
        [-1, -1], [-1, 1], [1, -1], [1, 1],
      ]);
      break;
    case 'knight': {
      const jumps: [number, number][] = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of jumps) {
        tryAdd(from.row + dr, from.col + dc);
      }
      break;
    }
    case 'king': {
      const steps: [number, number][] = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1],
      ];
      for (const [dr, dc] of steps) {
        tryAdd(from.row + dr, from.col + dc);
      }
      break;
    }
    case 'pawn': {
      const isBlack = enforceColorDirection && piece.color === 'b';
      const dir = isBlack ? 1 : -1;
      const startRow = isBlack ? 1 : 6;
      // Forward 1 & diagonal-forward 1
      tryAdd(from.row + dir, from.col);
      tryAdd(from.row + dir, from.col - 1);
      tryAdd(from.row + dir, from.col + 1);
      // Starting rank double-step (Rank 2 for White / row 6; Rank 7 for Black / row 1)
      if (from.row === startRow) {
        tryAdd(from.row + dir * 2, from.col);
      }
      break;
    }
  }

  return targets;
}

export function isLegalSwapTarget(
  board: BoardGrid,
  from: Coord,
  to: Coord,
  enforceColorDirection = false,
  allowSameType = false
): boolean {
  const targets = getLegalSwapTargets(board, from, enforceColorDirection, allowSameType);
  return targets.some((t) => t.row === to.row && t.col === to.col);
}

const RANK_THRESHOLDS: { title: string; minScore: number }[] = [
  { title: 'Club Novice', minScore: 0 },
  { title: 'Tactician', minScore: 1500 },
  { title: 'Club Master', minScore: 4000 },
  { title: 'Candidate Master', minScore: 8000 },
  { title: 'FIDE Master', minScore: 13500 },
  { title: 'International Master', minScore: 21000 },
  { title: 'Grandmaster', minScore: 32000 },
];

export function getRankForScore(score: number): RankInfo {
  let idx = 0;
  for (let i = 0; i < RANK_THRESHOLDS.length; i++) {
    if (score >= RANK_THRESHOLDS[i].minScore) {
      idx = i;
    }
  }
  const current = RANK_THRESHOLDS[idx];
  const next = RANK_THRESHOLDS[idx + 1] ?? null;
  return {
    title: current.title,
    minScore: current.minScore,
    nextTitle: next ? next.title : null,
    nextScore: next ? next.minScore : null,
  };
}

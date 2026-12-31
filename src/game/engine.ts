import { BOARD_SIZE, getLegalSwapTargets, inBounds, PIECE_META, PIECE_ORDER } from './chessRules';
import { BoardGrid, BoardPiece, Coord, MatchGroup, MatchTier, PieceType, ValidSwap } from './types';

let nextPieceId = 1;

export function allocatePieceId(): number {
  return nextPieceId++;
}

const TOTAL_WEIGHT = PIECE_ORDER.reduce((sum, type) => sum + PIECE_META[type].weight, 0);

export function randomPieceType(excludeTypes?: Set<PieceType>): PieceType {
  const candidates = excludeTypes
    ? PIECE_ORDER.filter((t) => !excludeTypes.has(t))
    : PIECE_ORDER;

  const pool = candidates.length > 0 ? candidates : PIECE_ORDER;
  const weightSum = pool.reduce((sum, type) => sum + PIECE_META[type].weight, 0);
  let r = Math.random() * (excludeTypes ? weightSum : TOTAL_WEIGHT);

  for (const type of pool) {
    r -= PIECE_META[type].weight;
    if (r <= 0) return type;
  }
  return pool[pool.length - 1];
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function swapPiecesOnBoard(board: BoardGrid, a: Coord, b: Coord): BoardGrid {
  const next = cloneBoard(board);
  const pieceA = next[a.row][a.col];
  const pieceB = next[b.row][b.col];

  next[a.row][a.col] = pieceB ? { ...pieceB, row: a.row, col: a.col, isNew: false } : null;
  next[b.row][b.col] = pieceA ? { ...pieceA, row: b.row, col: b.col, isNew: false } : null;

  return next;
}

/**
 * Finds all horizontal and vertical matches of 3+ identical pieces,
 * merging overlapping runs of the same piece type into unified MatchGroups.
 */
export function findMatches(board: BoardGrid): MatchGroup[] {
  interface RawRun {
    type: PieceType;
    cells: Coord[];
    orientation: 'h' | 'v';
  }

  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const start = board[r][c];
      if (!start) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < BOARD_SIZE && board[r][end]?.type === start.type) {
        end++;
      }
      if (end - c >= 3) {
        const cells: Coord[] = [];
        for (let k = c; k < end; k++) cells.push({ row: r, col: k });
        runs.push({ type: start.type, cells, orientation: 'h' });
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const start = board[r][c];
      if (!start) {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < BOARD_SIZE && board[end][c]?.type === start.type) {
        end++;
      }
      if (end - r >= 3) {
        const cells: Coord[] = [];
        for (let k = r; k < end; k++) cells.push({ row: k, col: c });
        runs.push({ type: start.type, cells, orientation: 'v' });
      }
      r = end;
    }
  }

  if (runs.length === 0) return [];

  // Merge runs of the same type that share at least one square (L, T, or cross shapes)
  const visited = new Array(runs.length).fill(false);
  const groups: MatchGroup[] = [];

  const shareCell = (a: RawRun, b: RawRun) =>
    a.type === b.type &&
    a.cells.some((ca) => b.cells.some((cb) => ca.row === cb.row && ca.col === cb.col));

  for (let i = 0; i < runs.length; i++) {
    if (visited[i]) continue;
    visited[i] = true;

    const queue: RawRun[] = [runs[i]];
    const mergedRuns: RawRun[] = [runs[i]];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < runs.length; j++) {
        if (!visited[j] && shareCell(curr, runs[j])) {
          visited[j] = true;
          queue.push(runs[j]);
          mergedRuns.push(runs[j]);
        }
      }
    }

    const cellMap = new Map<string, Coord>();
    let hasH = false;
    let hasV = false;
    for (const run of mergedRuns) {
      if (run.orientation === 'h') hasH = true;
      if (run.orientation === 'v') hasV = true;
      for (const cell of run.cells) {
        cellMap.set(`${cell.row},${cell.col}`, cell);
      }
    }

    const cells = Array.from(cellMap.values());
    const isIntersection = hasH && hasV;
    let tier: MatchTier = 'standard';
    if (cells.length >= 5 || isIntersection) {
      tier = 'checkmate';
    } else if (cells.length === 4) {
      tier = 'check';
    }

    // Anchor at visual center cell of the group
    const avgRow = Math.round(cells.reduce((s, cell) => s + cell.row, 0) / cells.length);
    const avgCol = Math.round(cells.reduce((s, cell) => s + cell.col, 0) / cells.length);
    let anchor = cells[0];
    let bestDist = Infinity;
    for (const cell of cells) {
      const d = Math.abs(cell.row - avgRow) + Math.abs(cell.col - avgCol);
      if (d < bestDist) {
        bestDist = d;
        anchor = cell;
      }
    }

    const hasRank8Pawn =
      runs[i].type === 'pawn' && cells.some((cell) => cell.row === 0);

    groups.push({
      type: runs[i].type,
      cells,
      tier,
      anchor,
      hasRank8Pawn,
    });
  }

  return groups;
}

/**
 * Expands matched squares to include the 3x3 Royal Blast around any Checkmate (5+ / L / T) group.
 */
export function expandMatchedCells(groups: MatchGroup[]): Set<string> {
  const clearSet = new Set<string>();

  for (const group of groups) {
    for (const cell of group.cells) {
      clearSet.add(`${cell.row},${cell.col}`);
    }
    if (group.tier === 'checkmate') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = group.anchor.row + dr;
          const nc = group.anchor.col + dc;
          if (inBounds(nr, nc)) {
            clearSet.add(`${nr},${nc}`);
          }
        }
      }
    }
  }

  return clearSet;
}

/**
 * Computes score, bonus moves, and bonus seconds for a single cascade resolution step.
 */
export function scoreMatchGroups(
  groups: MatchGroup[],
  totalClearedCells: number,
  cascadeDepth: number
): {
  points: number;
  bonusMoves: number;
  bonusSeconds: number;
  bestTier: MatchTier;
  promotionCols: number[];
} {
  let basePoints = 0;
  let bonusMoves = 0;
  let bonusSeconds = 0;
  let bestTier: MatchTier = 'standard';
  const promotionCols = new Set<number>();

  for (const group of groups) {
    if (group.tier === 'checkmate') {
      basePoints += 450;
      bonusMoves += 2;
      bonusSeconds += 4;
      bestTier = 'checkmate';
    } else if (group.tier === 'check') {
      basePoints += 220;
      bonusMoves += 1;
      bonusSeconds += 2;
      if (bestTier !== 'checkmate') bestTier = 'check';
    } else {
      basePoints += 100;
    }

    if (group.hasRank8Pawn) {
      basePoints += 250;
      for (const cell of group.cells) {
        if (cell.row === 0) promotionCols.add(cell.col);
      }
    }
  }

  // Extra points for Royal Blast collateral clears
  const directCells = groups.reduce((s, g) => s + g.cells.length, 0);
  const blastBonus = Math.max(0, totalClearedCells - directCells) * 35;

  const multiplier = Math.min(cascadeDepth, 6);
  if (cascadeDepth >= 3) {
    bonusSeconds += 2;
  }

  return {
    points: (basePoints + blastBonus) * multiplier,
    bonusMoves,
    bonusSeconds,
    bestTier,
    promotionCols: Array.from(promotionCols),
  };
}

/**
 * Removes cleared cells, applies downward gravity preserving piece IDs,
 * and spawns fresh pieces from the top (promoting to a Queen in any promoted column).
 */
export function collapseAndRefillBoard(
  board: BoardGrid,
  clearedKeys: Set<string>,
  promotionCols: number[] = []
): BoardGrid {
  const next: BoardGrid = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
  const promotedSet = new Set(promotionCols);

  for (let col = 0; col < BOARD_SIZE; col++) {
    const survivors: BoardPiece[] = [];
    for (let row = BOARD_SIZE - 1; row >= 0; row--) {
      const piece = board[row][col];
      if (piece && !clearedKeys.has(`${row},${col}`)) {
        survivors.push(piece);
      }
    }

    let writeRow = BOARD_SIZE - 1;
    for (const piece of survivors) {
      next[writeRow][col] = {
        ...piece,
        row: writeRow,
        col,
        isNew: false,
        isClearing: false,
      };
      writeRow--;
    }

    let promotionGranted = false;
    while (writeRow >= 0) {
      const shouldPromote = promotedSet.has(col) && !promotionGranted;
      if (shouldPromote) promotionGranted = true;

      next[writeRow][col] = {
        id: allocatePieceId(),
        type: shouldPromote ? 'queen' : randomPieceType(),
        row: writeRow,
        col,
        isNew: true,
        isClearing: false,
        isPromoted: shouldPromote,
      };
      writeRow--;
    }
  }

  return next;
}

/**
 * Finds all match-producing legal chess swaps on the board, sorted by tactical strength.
 */
export function findAllValidSwaps(board: BoardGrid): ValidSwap[] {
  const valid: ValidSwap[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const from: Coord = { row: r, col: c };
      const targets = getLegalSwapTargets(board, from);

      for (const to of targets) {
        const simulated = swapPiecesOnBoard(board, from, to);
        const matches = findMatches(simulated);
        if (matches.length > 0) {
          const cleared = expandMatchedCells(matches);
          const { points, bestTier } = scoreMatchGroups(matches, cleared.size, 1);
          valid.push({
            from,
            to,
            pieceType: piece.type,
            estimatedScore: points,
            bestTier,
          });
        }
      }
    }
  }

  valid.sort((a, b) => b.estimatedScore - a.estimatedScore);
  return valid;
}

/**
 * Generates an initial 8x8 chessboard with zero pre-existing 3-matches
 * and at least 5 valid chess-movement match swaps.
 */
export function createInitialBoard(): BoardGrid {
  for (let attempt = 0; attempt < 40; attempt++) {
    const board: BoardGrid = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => null)
    );

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const forbidden = new Set<PieceType>();

        if (
          c >= 2 &&
          board[r][c - 1]?.type &&
          board[r][c - 1]?.type === board[r][c - 2]?.type
        ) {
          forbidden.add(board[r][c - 1]!.type);
        }

        if (
          r >= 2 &&
          board[r - 1][c]?.type &&
          board[r - 1][c]?.type === board[r - 2][c]?.type
        ) {
          forbidden.add(board[r - 1][c]!.type);
        }

        board[r][c] = {
          id: allocatePieceId(),
          type: randomPieceType(forbidden),
          row: r,
          col: c,
          isNew: false,
          isClearing: false,
        };
      }
    }

    if (findAllValidSwaps(board).length >= 5) {
      return board;
    }
  }

  // Fallback guaranteed board
  return createInitialBoardFallback();
}

function createInitialBoardFallback(): BoardGrid {
  const board: BoardGrid = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ({
      id: allocatePieceId(),
      type: PIECE_ORDER[(r * 2 + c) % PIECE_ORDER.length],
      row: r,
      col: c,
    }))
  );
  return board;
}

/**
 * Shuffles the board's existing piece types cleanly so there are zero immediate matches
 * and at least 3 playable chess swaps, preserving piece IDs for crisp visual transition.
 */
export function reshuffleBoard(board: BoardGrid): BoardGrid {
  const pieces: BoardPiece[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) pieces.push(board[r][c]!);
    }
  }

  for (let attempt = 0; attempt < 35; attempt++) {
    const shuffled = [...pieces];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const candidate: BoardGrid = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => null)
    );

    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const p = shuffled[idx++];
        candidate[r][c] = {
          ...p,
          row: r,
          col: c,
          isNew: false,
          isClearing: false,
        };
      }
    }

    if (findMatches(candidate).length === 0 && findAllValidSwaps(candidate).length >= 3) {
      return candidate;
    }
  }

  return createInitialBoard();
}

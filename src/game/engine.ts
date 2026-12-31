import { BOARD_SIZE, getLegalSwapTargets, inBounds, PIECE_META, PIECE_ORDER } from './chessRules';
import {
  BoardGrid,
  BoardPiece,
  CapturedPiecesState,
  Coord,
  MatchGroup,
  MatchTier,
  MoveMechanic,
  PieceColor,
  PieceType,
  ValidSwap,
} from './types';

let nextPieceId = 1;

export function allocatePieceId(): number {
  return nextPieceId++;
}

const TOTAL_WEIGHT = PIECE_ORDER.reduce((sum, type) => sum + PIECE_META[type].weight, 0);

export function randomPieceColor(): PieceColor {
  return Math.random() < 0.5 ? 'w' : 'b';
}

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
 * Moves the attacking piece at `from` onto `to` (removing the victim) and vacates `from`.
 */
export function applyCaptureOnly(board: BoardGrid, from: Coord, to: Coord): BoardGrid {
  const next = cloneBoard(board);
  const attacker = next[from.row][from.col];
  next[from.row][from.col] = null;
  next[to.row][to.col] = attacker
    ? { ...attacker, row: to.row, col: to.col, isNew: false }
    : null;
  return next;
}

/**
 * Shifts column `vacated.col` downward toward the visual bottom to fill the vacated square.
 * When `refillTop` is true, spawns a fresh random piece at the visual top; when false, leaves it null
 * for deterministic Match-3 validation.
 */
export function shiftVacatedColumn(
  board: BoardGrid,
  vacated: Coord,
  flipped = false,
  refillTop = true
): BoardGrid {
  const next = cloneBoard(board);
  const col = vacated.col;
  const survivors: BoardPiece[] = [];

  if (!flipped) {
    for (let row = BOARD_SIZE - 1; row >= 0; row--) {
      const piece = next[row][col];
      if (piece) survivors.push(piece);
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

    while (writeRow >= 0) {
      next[writeRow][col] = refillTop
        ? {
            id: allocatePieceId(),
            type: randomPieceType(),
            color: randomPieceColor(),
            row: writeRow,
            col,
            isNew: true,
            isClearing: false,
          }
        : null;
      writeRow--;
    }
  } else {
    for (let row = 0; row < BOARD_SIZE; row++) {
      const piece = next[row][col];
      if (piece) survivors.push(piece);
    }

    let writeRow = 0;
    for (const piece of survivors) {
      next[writeRow][col] = {
        ...piece,
        row: writeRow,
        col,
        isNew: false,
        isClearing: false,
      };
      writeRow++;
    }

    while (writeRow < BOARD_SIZE) {
      next[writeRow][col] = refillTop
        ? {
            id: allocatePieceId(),
            type: randomPieceType(),
            color: randomPieceColor(),
            row: writeRow,
            col,
            isNew: true,
            isClearing: false,
          }
        : null;
      writeRow++;
    }
  }

  return next;
}

/**
 * Performs a Capture & Shift move: captures the piece at `to` with `from` and shifts `from.col`.
 */
export function captureAndShiftBoard(
  board: BoardGrid,
  from: Coord,
  to: Coord,
  flipped = false,
  refillTop = true
): BoardGrid {
  return shiftVacatedColumn(applyCaptureOnly(board, from, to), from, flipped, refillTop);
}

/**
 * Finds all horizontal and vertical matches of 3+ identical piece types,
 * merging overlapping runs of the same piece type into unified MatchGroups.
 * Mixed colors always match by type; in 2-color mode, `pureColor` is set when
 * every piece in the group shares the same color.
 */
export function findMatches(board: BoardGrid, twoColorMode = false): MatchGroup[] {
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

    let pureColor: PieceColor | null = null;
    if (twoColorMode && cells.length > 0) {
      const firstColor = board[cells[0].row][cells[0].col]?.color ?? null;
      if (
        firstColor &&
        cells.every((cell) => board[cell.row][cell.col]?.color === firstColor)
      ) {
        pureColor = firstColor;
      }
    }

    let hasPromotionPawn = false;
    let promotionColor: PieceColor | null = null;
    if (runs[i].type === 'pawn') {
      if (!twoColorMode) {
        if (cells.some((cell) => cell.row === 0)) {
          hasPromotionPawn = true;
          promotionColor = 'w';
        }
      } else {
        for (const cell of cells) {
          const piece = board[cell.row][cell.col];
          if (!piece) continue;
          if (piece.color === 'w' && cell.row === 0) {
            hasPromotionPawn = true;
            promotionColor = 'w';
            break;
          }
          if (piece.color === 'b' && cell.row === BOARD_SIZE - 1) {
            hasPromotionPawn = true;
            promotionColor = 'b';
            break;
          }
        }
      }
    }

    groups.push({
      type: runs[i].type,
      cells,
      tier,
      anchor,
      hasPromotionPawn,
      promotionColor,
      pureColor,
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

export function computeMaterialTotal(pieces: PieceType[]): number {
  return pieces.reduce((sum, t) => sum + PIECE_META[t].materialValue, 0);
}

/**
 * Net material advantage: positive = White ahead, negative = Black ahead.
 */
export function computeMaterialAdvantage(captured: CapturedPiecesState): number {
  return computeMaterialTotal(captured.byWhite) - computeMaterialTotal(captured.byBlack);
}

/**
 * Computes score, bonus moves, bonus seconds, promotions, and pure-color captures
 * for a single cascade resolution step.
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
  promotions: { col: number; color: PieceColor }[];
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
} {
  let basePoints = 0;
  let bonusMoves = 0;
  let bonusSeconds = 0;
  let bestTier: MatchTier = 'standard';
  const promoMap = new Map<string, { col: number; color: PieceColor }>();
  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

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

    if (group.hasPromotionPawn && group.promotionColor) {
      basePoints += 250;
      const targetRow = group.promotionColor === 'w' ? 0 : BOARD_SIZE - 1;
      for (const cell of group.cells) {
        if (cell.row === targetRow) {
          promoMap.set(`${cell.col},${group.promotionColor}`, {
            col: cell.col,
            color: group.promotionColor,
          });
        }
      }
    }

    if (group.pureColor === 'w') {
      capturedByWhite.push(group.type);
    } else if (group.pureColor === 'b') {
      capturedByBlack.push(group.type);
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
    promotions: Array.from(promoMap.values()),
    capturedByWhite,
    capturedByBlack,
  };
}

/**
 * Removes cleared cells, applies visual-downward gravity preserving piece IDs,
 * and spawns fresh pieces from the visual top (promoting to a Queen in any promoted column).
 */
export function collapseAndRefillBoard(
  board: BoardGrid,
  clearedKeys: Set<string>,
  promotions: { col: number; color: PieceColor }[] = [],
  flipped = false
): BoardGrid {
  const next: BoardGrid = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
  const promoByCol = new Map<number, PieceColor>();
  for (const p of promotions) {
    if (!promoByCol.has(p.col)) {
      promoByCol.set(p.col, p.color);
    }
  }

  for (let col = 0; col < BOARD_SIZE; col++) {
    const survivors: BoardPiece[] = [];

    if (!flipped) {
      // Visual bottom is row 7: pack survivors toward row 7, refill from row 0..writeRow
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
      const promoColor = promoByCol.get(col);
      while (writeRow >= 0) {
        const shouldPromote = Boolean(promoColor) && !promotionGranted;
        if (shouldPromote) promotionGranted = true;

        next[writeRow][col] = {
          id: allocatePieceId(),
          type: shouldPromote ? 'queen' : randomPieceType(),
          color: shouldPromote && promoColor ? promoColor : randomPieceColor(),
          row: writeRow,
          col,
          isNew: true,
          isClearing: false,
          isPromoted: shouldPromote,
        };
        writeRow--;
      }
    } else {
      // Flipped: visual bottom is row 0, visual top is row 7
      for (let row = 0; row < BOARD_SIZE; row++) {
        const piece = board[row][col];
        if (piece && !clearedKeys.has(`${row},${col}`)) {
          survivors.push(piece);
        }
      }

      let writeRow = 0;
      for (const piece of survivors) {
        next[writeRow][col] = {
          ...piece,
          row: writeRow,
          col,
          isNew: false,
          isClearing: false,
        };
        writeRow++;
      }

      let promotionGranted = false;
      const promoColor = promoByCol.get(col);
      while (writeRow < BOARD_SIZE) {
        const shouldPromote = Boolean(promoColor) && !promotionGranted;
        if (shouldPromote) promotionGranted = true;

        next[writeRow][col] = {
          id: allocatePieceId(),
          type: shouldPromote ? 'queen' : randomPieceType(),
          color: shouldPromote && promoColor ? promoColor : randomPieceColor(),
          row: writeRow,
          col,
          isNew: true,
          isClearing: false,
          isPromoted: shouldPromote,
        };
        writeRow++;
      }
    }
  }

  return next;
}

/**
 * Finds all match-producing legal chess swaps on the board, sorted by tactical strength
 * (and player material delta in Duel mode).
 */
export function findAllValidSwaps(
  board: BoardGrid,
  options?: {
    twoColorMode?: boolean;
    preferredSide?: PieceColor | null;
    moveMechanic?: MoveMechanic;
    flipped?: boolean;
  }
): ValidSwap[] {
  const twoColorMode = options?.twoColorMode ?? false;
  const preferredSide = options?.preferredSide ?? null;
  const mechanic: MoveMechanic = options?.moveMechanic ?? 'swap';
  const flipped = options?.flipped ?? false;
  const allowSameType = mechanic === 'capture';
  const valid: ValidSwap[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const from: Coord = { row: r, col: c };
      const targets = getLegalSwapTargets(board, from, twoColorMode, allowSameType);

      for (const to of targets) {
        const simulated =
          mechanic === 'capture'
            ? captureAndShiftBoard(board, from, to, flipped, false)
            : swapPiecesOnBoard(board, from, to);
        const matches = findMatches(simulated, twoColorMode);
        if (matches.length > 0) {
          const cleared = expandMatchedCells(matches);
          const { points, bestTier, capturedByWhite, capturedByBlack } = scoreMatchGroups(
            matches,
            cleared.size,
            1
          );
          let netPlayerMaterialDelta: number | undefined;
          if (twoColorMode && preferredSide) {
            const whiteGain = computeMaterialTotal(capturedByWhite);
            const blackGain = computeMaterialTotal(capturedByBlack);
            netPlayerMaterialDelta =
              preferredSide === 'w' ? whiteGain - blackGain : blackGain - whiteGain;
          }

          valid.push({
            from,
            to,
            pieceType: piece.type,
            estimatedScore: points,
            bestTier,
            netPlayerMaterialDelta,
          });
        }
      }
    }
  }

  valid.sort((a, b) => {
    if (preferredSide && twoColorMode) {
      const da = a.netPlayerMaterialDelta ?? 0;
      const db = b.netPlayerMaterialDelta ?? 0;
      if (db !== da) return db - da;
    }
    return b.estimatedScore - a.estimatedScore;
  });
  return valid;
}

/**
 * Generates an initial 8x8 chessboard with zero pre-existing 3-matches
 * and at least 5 valid chess-movement match swaps.
 */
export function createInitialBoard(
  twoColorMode = false,
  moveMechanic: MoveMechanic = 'swap',
  flipped = false
): BoardGrid {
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
          color: randomPieceColor(),
          row: r,
          col: c,
          isNew: false,
          isClearing: false,
        };
      }
    }

    if (findAllValidSwaps(board, { twoColorMode, moveMechanic, flipped }).length >= 5) {
      return board;
    }
  }

  return createInitialBoardFallback();
}

function createInitialBoardFallback(): BoardGrid {
  const board: BoardGrid = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ({
      id: allocatePieceId(),
      type: PIECE_ORDER[(r * 2 + c) % PIECE_ORDER.length],
      color: (r + c) % 2 === 0 ? 'w' : 'b',
      row: r,
      col: c,
    }))
  );
  return board;
}

/**
 * Shuffles the board's existing pieces cleanly so there are zero immediate matches
 * and at least 3 playable chess swaps, preserving piece IDs for crisp visual transition.
 */
export function reshuffleBoard(
  board: BoardGrid,
  twoColorMode = false,
  moveMechanic: MoveMechanic = 'swap',
  flipped = false
): BoardGrid {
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

    if (
      findMatches(candidate, twoColorMode).length === 0 &&
      findAllValidSwaps(candidate, { twoColorMode, moveMechanic, flipped }).length >= 3
    ) {
      return candidate;
    }
  }

  return createInitialBoard(twoColorMode, moveMechanic, flipped);
}

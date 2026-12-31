import assert from 'node:assert/strict';
import { BOARD_SIZE, getLegalSwapTargets } from './chessRules';
import {
  allocatePieceId,
  captureAndShiftBoard,
  collapseAndRefillBoard,
  computeMaterialAdvantage,
  findAllValidSwaps,
  findMatches,
  scoreMatchGroups,
} from './engine';
import { BoardGrid, BoardPiece, PieceColor, PieceType } from './types';

function makeEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

function fillBoard(type: PieceType = 'rook', color: PieceColor = 'w'): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => ({
      id: allocatePieceId(),
      type,
      color,
      row: r,
      col: c,
    }))
  );
}

function place(
  board: BoardGrid,
  row: number,
  col: number,
  type: PieceType,
  color: PieceColor
): BoardPiece {
  const piece: BoardPiece = {
    id: allocatePieceId(),
    type,
    color,
    row,
    col,
  };
  board[row][col] = piece;
  return piece;
}

// 1. White vs Black pawn legal moves & double-step ranks with enforceColorDirection = true
{
  const board = fillBoard('rook', 'w');
  place(board, 6, 3, 'pawn', 'w'); // Rank 2 White pawn
  place(board, 1, 4, 'pawn', 'b'); // Rank 7 Black pawn

  const wTargets = getLegalSwapTargets(board, { row: 6, col: 3 }, true);
  const wKeys = new Set(wTargets.map((t) => `${t.row},${t.col}`));
  assert.ok(wKeys.has('5,3'), 'White pawn moves up 1');
  assert.ok(wKeys.has('5,2'), 'White pawn moves diag-up-left');
  assert.ok(wKeys.has('5,4'), 'White pawn moves diag-up-right');
  assert.ok(wKeys.has('4,3'), 'White pawn double-steps from Rank 2');
  assert.ok(!wKeys.has('7,3'), 'White pawn cannot move downward');

  const bTargets = getLegalSwapTargets(board, { row: 1, col: 4 }, true);
  const bKeys = new Set(bTargets.map((t) => `${t.row},${t.col}`));
  assert.ok(bKeys.has('2,4'), 'Black pawn moves down 1');
  assert.ok(bKeys.has('2,3'), 'Black pawn moves diag-down-left');
  assert.ok(bKeys.has('2,5'), 'Black pawn moves diag-down-right');
  assert.ok(bKeys.has('3,4'), 'Black pawn double-steps from Rank 7');
  assert.ok(!bKeys.has('0,4'), 'Black pawn cannot move upward');
}

// 2. Mixed-color 3-match yields pureColor === null and zero captured pieces
{
  const board = makeEmptyBoard();
  place(board, 2, 1, 'knight', 'w');
  place(board, 2, 2, 'knight', 'b');
  place(board, 2, 3, 'knight', 'w');

  const groups = findMatches(board, true);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].pureColor, null);
  const scored = scoreMatchGroups(groups, 3, 1);
  assert.deepEqual(scored.capturedByWhite, []);
  assert.deepEqual(scored.capturedByBlack, []);
  assert.ok(scored.points > 0);
}

// 3. Pure White 3-match adds piece to capturedByWhite; pure Black 3-match adds to capturedByBlack
{
  const board = makeEmptyBoard();
  place(board, 0, 0, 'bishop', 'w');
  place(board, 0, 1, 'bishop', 'w');
  place(board, 0, 2, 'bishop', 'w');

  place(board, 4, 4, 'queen', 'b');
  place(board, 5, 4, 'queen', 'b');
  place(board, 6, 4, 'queen', 'b');

  const groups = findMatches(board, true);
  assert.equal(groups.length, 2);
  const scored = scoreMatchGroups(groups, 6, 1);
  assert.deepEqual(scored.capturedByWhite, ['bishop']);
  assert.deepEqual(scored.capturedByBlack, ['queen']);
}

// 4. computeMaterialAdvantage matches P=1, N=3, B=3, K=4, R=5, Q=9
{
  const adv = computeMaterialAdvantage({
    byWhite: ['queen', 'pawn'], // 9 + 1 = 10
    byBlack: ['rook', 'knight'], // 5 + 3 = 8
  });
  assert.equal(adv, 2);

  const adv2 = computeMaterialAdvantage({
    byWhite: ['king'], // 4
    byBlack: ['queen'], // 9
  });
  assert.equal(adv2, -5);
}

// 5. collapseAndRefillBoard packs downward toward row 7 when unflipped, toward row 0 when flipped
{
  const boardUnflipped = makeEmptyBoard();
  const survivorTop = place(boardUnflipped, 1, 2, 'rook', 'w');
  place(boardUnflipped, 4, 2, 'pawn', 'w'); // cleared
  const collapsedNormal = collapseAndRefillBoard(
    boardUnflipped,
    new Set(['4,2']),
    [{ col: 2, color: 'b' }],
    false
  );
  // All 8 cells in col 2 should be filled; survivorTop was above row 4, only 0..6? Wait: rows 0,2,3,5,6,7 were null, so only survivorTop survives at row 7!
  assert.equal(collapsedNormal[7][2]?.id, survivorTop.id);
  assert.equal(collapsedNormal[6][2]?.type, 'queen');
  assert.equal(collapsedNormal[6][2]?.color, 'b');
  assert.equal(collapsedNormal[6][2]?.isPromoted, true);

  const boardFlipped = makeEmptyBoard();
  const survivorBottom = place(boardFlipped, 6, 5, 'knight', 'b');
  place(boardFlipped, 2, 5, 'pawn', 'b'); // cleared
  const collapsedFlipped = collapseAndRefillBoard(
    boardFlipped,
    new Set(['2,5']),
    [{ col: 5, color: 'w' }],
    true
  );
  // Flipped: visual bottom is row 0, so survivorBottom packs to row 0, new Queen spawns at row 1
  assert.equal(collapsedFlipped[0][5]?.id, survivorBottom.id);
  assert.equal(collapsedFlipped[1][5]?.type, 'queen');
  assert.equal(collapsedFlipped[1][5]?.color, 'w');
  assert.equal(collapsedFlipped[1][5]?.isPromoted, true);
}

// 6. findAllValidSwaps with preferredSide ranks player-favorable captures above opponent-favorable captures
{
  const board = makeEmptyBoard();
  // Fill checkerboard of alternating types so no accidental matches exist
  const pattern: PieceType[] = ['rook', 'bishop', 'knight', 'king', 'pawn'];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      place(board, r, c, pattern[(r * 2 + c) % pattern.length], (r + c) % 2 === 0 ? 'w' : 'b');
    }
  }
  // Set up a pure Black 3-match swap (bad for White): b-queens at (0,0), (0,1), and (1,2)
  place(board, 0, 0, 'queen', 'b');
  place(board, 0, 1, 'queen', 'b');
  place(board, 0, 2, 'king', 'w');
  place(board, 1, 2, 'queen', 'b'); // King at (0,2) can swap with Queen at (1,2) -> 3 Black Queens (+9 for Black)

  // Set up a pure White 3-match swap (good for White): w-pawns at (5,0), (5,1), and (6,2)
  place(board, 5, 0, 'pawn', 'w');
  place(board, 5, 1, 'pawn', 'w');
  place(board, 5, 2, 'king', 'b');
  place(board, 6, 2, 'pawn', 'w'); // King at (5,2) can swap with Pawn at (6,2) -> 3 White Pawns (+1 for White)

  const swapsForWhite = findAllValidSwaps(board, {
    twoColorMode: true,
    preferredSide: 'w',
  });
  assert.ok(swapsForWhite.length >= 2);
  assert.ok(
    (swapsForWhite[0].netPlayerMaterialDelta ?? 0) > 0,
    'Best hint for White should have positive material delta'
  );
}

// 7. allowSameType = true allows capturing same-type pieces (e.g. White Rook capturing Black Rook)
{
  const board = fillBoard('pawn', 'w');
  place(board, 3, 2, 'rook', 'w');
  place(board, 3, 5, 'rook', 'b');

  const swapTargets = getLegalSwapTargets(board, { row: 3, col: 2 }, true, false);
  const captureTargets = getLegalSwapTargets(board, { row: 3, col: 2 }, true, true);

  assert.ok(!swapTargets.some((t) => t.row === 3 && t.col === 5));
  assert.ok(captureTargets.some((t) => t.row === 3 && t.col === 5));
}

// 8. captureAndShiftBoard removes victim, shifts vacated column toward visual bottom, and handles refillTop
{
  // Cross-column capture (unflipped)
  const board = makeEmptyBoard();
  const attacker = place(board, 4, 1, 'rook', 'w');
  const aboveVacated = place(board, 2, 1, 'knight', 'w');
  place(board, 4, 5, 'queen', 'b'); // victim

  const shiftedDet = captureAndShiftBoard(
    board,
    { row: 4, col: 1 },
    { row: 4, col: 5 },
    false,
    false
  );
  assert.equal(shiftedDet[4][5]?.id, attacker.id, 'Attacker moves to target square');
  assert.equal(shiftedDet[7][1]?.id, aboveVacated.id, 'Piece above vacated square drops to row 7');
  assert.equal(shiftedDet[0][1], null, 'Visual top is null when refillTop = false');

  const shiftedLive = captureAndShiftBoard(
    board,
    { row: 4, col: 1 },
    { row: 4, col: 5 },
    false,
    true
  );
  assert.ok(shiftedLive[0][1] !== null, 'Visual top refills when refillTop = true');

  // Same-column upward capture (unflipped): attacker drops 1 square with its own column
  const sameColBoard = makeEmptyBoard();
  const rook = place(sameColBoard, 5, 3, 'rook', 'w');
  place(sameColBoard, 2, 3, 'pawn', 'b'); // victim above in same col
  const sameColShifted = captureAndShiftBoard(
    sameColBoard,
    { row: 5, col: 3 },
    { row: 2, col: 3 },
    false,
    false
  );
  assert.equal(sameColShifted[7][3]?.id, rook.id, 'Attacker in same col packs to bottom of vacated col');
  assert.equal(sameColShifted[0][3], null);

  // Flipped cross-column capture: visual bottom is row 0, visual top is row 7
  const flippedBoard = makeEmptyBoard();
  const fAttacker = place(flippedBoard, 3, 2, 'bishop', 'b');
  const fBelow = place(flippedBoard, 6, 2, 'pawn', 'b');
  place(flippedBoard, 4, 3, 'king', 'w');
  const flippedDet = captureAndShiftBoard(
    flippedBoard,
    { row: 3, col: 2 },
    { row: 4, col: 3 },
    true,
    false
  );
  assert.equal(flippedDet[4][3]?.id, fAttacker.id);
  assert.equal(flippedDet[0][2]?.id, fBelow.id, 'Flipped mode packs toward row 0');
  assert.equal(flippedDet[7][2], null, 'Flipped visual top (row 7) is null when refillTop = false');
}

// 9. findAllValidSwaps with moveMechanic: 'capture' discovers shift-formed matches & same-type color conversions
{
  const board = makeEmptyBoard();
  const pattern: PieceType[] = ['rook', 'bishop', 'knight', 'king', 'pawn'];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      place(board, r, c, pattern[(r * 2 + c) % pattern.length], (r + c) % 2 === 0 ? 'w' : 'b');
    }
  }
  // White Rook at (4, 1) captures Black Rook at (4, 5) where (4, 4) and (4, 6) are White Rooks -> pure White Rook 3-match!
  place(board, 4, 1, 'rook', 'w');
  place(board, 4, 4, 'rook', 'w');
  place(board, 4, 5, 'rook', 'b');
  place(board, 4, 6, 'rook', 'w');

  const swaps = findAllValidSwaps(board, {
    twoColorMode: true,
    preferredSide: 'w',
    moveMechanic: 'capture',
    flipped: false,
  });
  const foundSameTypeCapture = swaps.some(
    (s) => s.from.row === 4 && s.from.col === 1 && s.to.row === 4 && s.to.col === 5
  );
  assert.ok(foundSameTypeCapture, 'Should find same-type Rook capture forming pure White 3-match');
}

console.log('All engine and chessRules unit tests passed!');

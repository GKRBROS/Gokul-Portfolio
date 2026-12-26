import { AIDifficulty } from '../../types/arcade';

export const C4_ROWS = 6;
export const C4_COLS = 7;

export interface C4Result {
  winner: 0 | 1 | 2 | 3; // 0=ongoing, 1=P1, 2=P2, 3=draw
  line: number[] | null;
}

export function createEmptyConnectFourBoard(): number[] {
  return new Array<number>(C4_ROWS * C4_COLS).fill(0);
}

export function getAvailableRow(board: number[], col: number): number {
  if (col < 0 || col >= C4_COLS) return -1;
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (board[r * C4_COLS + col] === 0) return r;
  }
  return -1;
}

export function getValidColumns(board: number[]): number[] {
  const order = [3, 2, 4, 1, 5, 0, 6]; // center-first ordering improves alpha-beta pruning
  return order.filter((c) => getAvailableRow(board, c) !== -1);
}

export function checkConnectFourWinner(board: number[]): C4Result {
  const directions = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diag down-right
    [1, -1], // diag down-left
  ];

  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const player = board[r * C4_COLS + c];
      if (player === 0) continue;

      for (const [dr, dc] of directions) {
        const endR = r + dr * 3;
        const endC = c + dc * 3;
        if (endR < 0 || endR >= C4_ROWS || endC < 0 || endC >= C4_COLS) continue;

        const line = [
          r * C4_COLS + c,
          (r + dr) * C4_COLS + (c + dc),
          (r + dr * 2) * C4_COLS + (c + dc * 2),
          endR * C4_COLS + endC,
        ];

        if (line.every((idx) => board[idx] === player)) {
          return { winner: player as 1 | 2, line };
        }
      }
    }
  }

  // Draw if top row is completely full
  let full = true;
  for (let c = 0; c < C4_COLS; c++) {
    if (board[c] === 0) {
      full = false;
      break;
    }
  }

  return { winner: full ? 3 : 0, line: null };
}

function evaluateWindow(windowCells: number[], aiPlayer: 1 | 2, humanPlayer: 1 | 2): number {
  let aiCount = 0;
  let humanCount = 0;
  let emptyCount = 0;

  for (const v of windowCells) {
    if (v === aiPlayer) aiCount++;
    else if (v === humanPlayer) humanCount++;
    else emptyCount++;
  }

  if (aiCount === 4) return 10000;
  if (humanCount === 4) return -10000;
  if (aiCount === 3 && emptyCount === 1) return 18;
  if (aiCount === 2 && emptyCount === 2) return 4;
  if (humanCount === 3 && emptyCount === 1) return -22;
  if (humanCount === 2 && emptyCount === 2) return -3;
  return 0;
}

function scoreBoard(board: number[], aiPlayer: 1 | 2, humanPlayer: 1 | 2): number {
  let score = 0;

  // Center column preference
  const centerCol = Math.floor(C4_COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < C4_ROWS; r++) {
    if (board[r * C4_COLS + centerCol] === aiPlayer) centerCount++;
  }
  score += centerCount * 5;

  // Horizontal
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c <= C4_COLS - 4; c++) {
      const idx = r * C4_COLS + c;
      score += evaluateWindow(
        [board[idx], board[idx + 1], board[idx + 2], board[idx + 3]],
        aiPlayer,
        humanPlayer
      );
    }
  }

  // Vertical
  for (let c = 0; c < C4_COLS; c++) {
    for (let r = 0; r <= C4_ROWS - 4; r++) {
      const idx = r * C4_COLS + c;
      score += evaluateWindow(
        [board[idx], board[idx + C4_COLS], board[idx + C4_COLS * 2], board[idx + C4_COLS * 3]],
        aiPlayer,
        humanPlayer
      );
    }
  }

  // Diagonals
  for (let r = 0; r <= C4_ROWS - 4; r++) {
    for (let c = 0; c <= C4_COLS - 4; c++) {
      const idx = r * C4_COLS + c;
      score += evaluateWindow(
        [
          board[idx],
          board[idx + C4_COLS + 1],
          board[idx + (C4_COLS + 1) * 2],
          board[idx + (C4_COLS + 1) * 3],
        ],
        aiPlayer,
        humanPlayer
      );
    }
    for (let c = 3; c < C4_COLS; c++) {
      const idx = r * C4_COLS + c;
      score += evaluateWindow(
        [
          board[idx],
          board[idx + C4_COLS - 1],
          board[idx + (C4_COLS - 1) * 2],
          board[idx + (C4_COLS - 1) * 3],
        ],
        aiPlayer,
        humanPlayer
      );
    }
  }

  return score;
}

function alphaBeta(
  board: number[],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiPlayer: 1 | 2,
  humanPlayer: 1 | 2
): { col: number; score: number } {
  const validCols = getValidColumns(board);
  const res = checkConnectFourWinner(board);

  if (res.winner === aiPlayer) return { col: -1, score: 100000 + depth };
  if (res.winner === humanPlayer) return { col: -1, score: -100000 - depth };
  if (res.winner === 3 || validCols.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: scoreBoard(board, aiPlayer, humanPlayer) };

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];

    for (const col of validCols) {
      const row = getAvailableRow(board, col);
      const idx = row * C4_COLS + col;
      board[idx] = aiPlayer;
      const { score } = alphaBeta(board, depth - 1, alpha, beta, false, aiPlayer, humanPlayer);
      board[idx] = 0;

      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  } else {
    let bestScore = Infinity;
    let bestCol = validCols[0];

    for (const col of validCols) {
      const row = getAvailableRow(board, col);
      const idx = row * C4_COLS + col;
      board[idx] = humanPlayer;
      const { score } = alphaBeta(board, depth - 1, alpha, beta, true, aiPlayer, humanPlayer);
      board[idx] = 0;

      if (score < bestScore) {
        bestScore = score;
        bestCol = col;
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  }
}

export function getConnectFourAIMove(
  board: number[],
  aiPlayer: 1 | 2,
  difficulty: AIDifficulty
): number {
  const validCols = getValidColumns(board);
  if (validCols.length === 0) return -1;

  const humanPlayer: 1 | 2 = aiPlayer === 1 ? 2 : 1;

  if (difficulty === 'easy') {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  // Immediate win or block check
  for (const col of validCols) {
    const r = getAvailableRow(board, col);
    board[r * C4_COLS + col] = aiPlayer;
    const win = checkConnectFourWinner(board).winner === aiPlayer;
    board[r * C4_COLS + col] = 0;
    if (win) return col;
  }

  for (const col of validCols) {
    const r = getAvailableRow(board, col);
    board[r * C4_COLS + col] = humanPlayer;
    const block = checkConnectFourWinner(board).winner === humanPlayer;
    board[r * C4_COLS + col] = 0;
    if (block) return col;
  }

  const copy = [...board];
  const depth = difficulty === 'medium' ? 3 : 5;
  const { col } = alphaBeta(copy, depth, -Infinity, Infinity, true, aiPlayer, humanPlayer);
  return col !== -1 ? col : validCols[0];
}

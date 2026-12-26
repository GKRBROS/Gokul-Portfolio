import { AIDifficulty } from '../../types/arcade';

export const TTT_WIN_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export interface TTTResult {
  winner: 0 | 1 | 2 | 3; // 0=ongoing, 1=P1(X), 2=P2(O), 3=draw
  line: number[] | null;
}

export function checkTicTacToeWinner(board: number[]): TTTResult {
  for (const line of TTT_WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] !== 0 && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as 1 | 2, line };
    }
  }
  if (board.every((cell) => cell !== 0)) {
    return { winner: 3, line: null };
  }
  return { winner: 0, line: null };
}

function getEmptyIndices(board: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === 0) out.push(i);
  }
  return out;
}

function findImmediateWinningMove(board: number[], player: 1 | 2): number | null {
  for (const idx of getEmptyIndices(board)) {
    board[idx] = player;
    const res = checkTicTacToeWinner(board);
    board[idx] = 0;
    if (res.winner === player) return idx;
  }
  return null;
}

function minimax(
  board: number[],
  depth: number,
  isMaximizing: boolean,
  aiPlayer: 1 | 2,
  humanPlayer: 1 | 2
): number {
  const res = checkTicTacToeWinner(board);
  if (res.winner === aiPlayer) return 10 - depth;
  if (res.winner === humanPlayer) return depth - 10;
  if (res.winner === 3) return 0;

  const empties = getEmptyIndices(board);
  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of empties) {
      board[idx] = aiPlayer;
      best = Math.max(best, minimax(board, depth + 1, false, aiPlayer, humanPlayer));
      board[idx] = 0;
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of empties) {
      board[idx] = humanPlayer;
      best = Math.min(best, minimax(board, depth + 1, true, aiPlayer, humanPlayer));
      board[idx] = 0;
    }
    return best;
  }
}

export function getTicTacToeAIMove(
  board: number[],
  aiPlayer: 1 | 2,
  difficulty: AIDifficulty
): number {
  const empties = getEmptyIndices(board);
  if (empties.length === 0) return -1;

  const humanPlayer: 1 | 2 = aiPlayer === 1 ? 2 : 1;

  if (difficulty === 'easy') {
    return empties[Math.floor(Math.random() * empties.length)];
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(board, aiPlayer);
    if (winMove !== null) return winMove;

    const blockMove = findImmediateWinningMove(board, humanPlayer);
    if (blockMove !== null) return blockMove;

    if (board[4] === 0 && Math.random() < 0.75) return 4;
    const corners = [0, 2, 6, 8].filter((c) => board[c] === 0);
    if (corners.length > 0 && Math.random() < 0.7) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return empties[Math.floor(Math.random() * empties.length)];
  }

  // Hard: optimal Minimax
  if (empties.length === 9) return 4;

  const copy = [...board];
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of empties) {
    copy[idx] = aiPlayer;
    const score = minimax(copy, 0, false, aiPlayer, humanPlayer);
    copy[idx] = 0;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

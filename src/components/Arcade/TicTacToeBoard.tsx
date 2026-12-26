import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import { AIDifficulty, ArcadeMode, ArcadeRoom } from '../../types/arcade';
import {
  checkTicTacToeWinner,
  getTicTacToeAIMove,
} from '../../services/arcade/ticTacToeEngine';
import { arcadeSound } from '../../services/arcade/soundEffects';

interface TicTacToeBoardProps {
  mode: ArcadeMode;
  difficulty: AIDifficulty;
  room?: ArcadeRoom | null;
  mySessionId?: string;
  onOnlineMove?: (cellIndex: number) => Promise<void>;
  onRequestRematch?: () => Promise<void>;
  onMatchFinish?: (result: 'win' | 'loss' | 'draw', opponent: string) => void;
}

export const TicTacToeBoard: React.FC<TicTacToeBoardProps> = ({
  mode,
  difficulty,
  room,
  mySessionId,
  onOnlineMove,
  onRequestRematch,
  onMatchFinish,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const isOnline = mode === 'visitor' || mode === 'gokul';

  const [localBoard, setLocalBoard] = useState<number[]>(() => Array(9).fill(0));
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [aiThinking, setAiThinking] = useState(false);
  const [soloStreak, setSoloStreak] = useState(0);
  const [reportedMatchKey, setReportedMatchKey] = useState<string>('');
  const [movePending, setMovePending] = useState(false);

  const board = isOnline && room ? room.board_state : localBoard;
  const currentTurn = isOnline && room ? room.current_turn : localTurn;

  const localResult = checkTicTacToeWinner(localBoard);
  const winner = isOnline && room ? room.winner : localResult.winner;
  const winningLine = isOnline && room ? room.winning_line : localResult.line;

  const myPlayerNum: 1 | 2 =
    isOnline && room && mySessionId === room.guest_session_id ? 2 : 1;

  // Reset local board when mode or difficulty changes
  useEffect(() => {
    if (!isOnline) {
      setLocalBoard(Array(9).fill(0));
      setLocalTurn(1);
      setAiThinking(false);
    }
  }, [mode, difficulty, isOnline]);

  // Trigger AI move when it's AI's turn (player 2)
  useEffect(() => {
    if (isOnline || (mode !== 'ai' && mode !== 'solo')) return;
    if (winner !== 0 || localTurn !== 2) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const effectiveDiff: AIDifficulty = mode === 'solo' ? 'medium' : difficulty;
      const move = getTicTacToeAIMove(localBoard, 2, effectiveDiff);
      if (move !== -1) {
        const next = [...localBoard];
        next[move] = 2;
        setLocalBoard(next);
        setLocalTurn(1);
        const res = checkTicTacToeWinner(next);
        if (res.winner === 2) {
          arcadeSound.playDraw();
          setSoloStreak(0);
          onMatchFinish?.('loss', mode === 'solo' ? 'Solo Challenge AI' : `AI (${effectiveDiff})`);
        } else if (res.winner === 3) {
          arcadeSound.playDraw();
          onMatchFinish?.('draw', mode === 'solo' ? 'Solo Challenge AI' : `AI (${effectiveDiff})`);
        } else {
          arcadeSound.playMove(2);
        }
      }
      setAiThinking(false);
    }, shouldReduceMotion ? 80 : 320);

    return () => window.clearTimeout(timer);
  }, [localTurn, localBoard, winner, mode, difficulty, isOnline, shouldReduceMotion, onMatchFinish]);

  // Report online match completion once per room move_count
  useEffect(() => {
    if (!isOnline || !room || room.winner === 0) return;
    const key = `${room.id}-${room.move_count}`;
    if (reportedMatchKey === key) return;
    setReportedMatchKey(key);

    const opponent =
      myPlayerNum === 1 ? room.guest_name || 'Opponent' : room.host_name || 'Host';
    if (room.winner === 3) {
      arcadeSound.playDraw();
      onMatchFinish?.('draw', opponent);
    } else if (room.winner === myPlayerNum) {
      arcadeSound.playWin();
      onMatchFinish?.('win', opponent);
    } else {
      arcadeSound.playDraw();
      onMatchFinish?.('loss', opponent);
    }
  }, [isOnline, room, myPlayerNum, reportedMatchKey, onMatchFinish]);

  const handleCellClick = async (idx: number) => {
    if (winner !== 0 || board[idx] !== 0) {
      arcadeSound.playError();
      return;
    }

    if (isOnline) {
      if (!room || room.status !== 'playing' || room.current_turn !== myPlayerNum || movePending) {
        arcadeSound.playError();
        return;
      }
      setMovePending(true);
      try {
        arcadeSound.playMove(myPlayerNum);
        await onOnlineMove?.(idx);
      } finally {
        setMovePending(false);
      }
      return;
    }

    if ((mode === 'ai' || mode === 'solo') && (localTurn !== 1 || aiThinking)) return;

    const next = [...localBoard];
    next[idx] = localTurn;
    setLocalBoard(next);

    const res = checkTicTacToeWinner(next);
    if (res.winner === 1) {
      arcadeSound.playWin();
      if (mode === 'solo') setSoloStreak((s) => s + 1);
      if (mode === 'ai' || mode === 'solo') {
        onMatchFinish?.('win', mode === 'solo' ? 'Solo Challenge AI' : `AI (${difficulty})`);
      } else {
        onMatchFinish?.('win', 'Local Player 2');
      }
    } else if (res.winner === 2) {
      arcadeSound.playWin();
      onMatchFinish?.('loss', 'Local Player 1');
    } else if (res.winner === 3) {
      arcadeSound.playDraw();
      onMatchFinish?.(
        'draw',
        mode === 'local' ? 'Local Player 2' : `AI (${difficulty})`
      );
    } else {
      arcadeSound.playMove(localTurn);
      setLocalTurn(localTurn === 1 ? 2 : 1);
    }
  };

  const handleRestart = async () => {
    if (isOnline) {
      await onRequestRematch?.();
      return;
    }
    setLocalBoard(Array(9).fill(0));
    setLocalTurn(1);
    setAiThinking(false);
  };

  const getStatusText = () => {
    if (isOnline && room) {
      if (room.status === 'waiting') return 'Waiting for both players to ready up…';
      if (room.winner === 3) return 'Match Draw — Well played!';
      if (room.winner === myPlayerNum) return 'Victory! You won the match.';
      if (room.winner !== 0) {
        const opp = myPlayerNum === 1 ? room.guest_name : room.host_name;
        return `${opp || 'Opponent'} wins this round.`;
      }
      if (room.current_turn === myPlayerNum) return 'Your Turn';
      const opp = myPlayerNum === 1 ? room.guest_name : room.host_name;
      return `${opp || 'Opponent'}'s Turn…`;
    }

    if (winner === 3) return 'Draw — Evenly matched.';
    if (winner === 1) {
      return mode === 'local' ? 'Player 1 (X) Wins!' : 'You Win!';
    }
    if (winner === 2) {
      return mode === 'local' ? 'Player 2 (O) Wins!' : 'AI Wins!';
    }
    if (aiThinking) return 'AI is thinking…';
    if (mode === 'local') return `Player ${localTurn} (${localTurn === 1 ? 'X' : 'O'}) Turn`;
    return 'Your Turn (X)';
  };

  const rematchRequestedByMe =
    isOnline && room
      ? myPlayerNum === 1
        ? room.rematch_host
        : room.rematch_guest
      : false;

  return (
    <div className="arcade-board-shell">
      <div className="arcade-status-bar">
        <div className={`arcade-turn-pill ${winner !== 0 ? 'is-finished' : ''}`}>
          {winner !== 0 && winner !== 3 && <Trophy size={14} aria-hidden="true" />}
          <span>{getStatusText()}</span>
        </div>

        {mode === 'solo' && (
          <span className="badge">Win Streak: {soloStreak}</span>
        )}
      </div>

      <div
        className="ttt-grid"
        role="grid"
        aria-label="Tic-Tac-Toe board"
      >
        {board.map((cell, idx) => {
          const isWinningCell = winningLine?.includes(idx) ?? false;
          const row = Math.floor(idx / 3) + 1;
          const col = (idx % 3) + 1;
          const symbol = cell === 1 ? 'X' : cell === 2 ? 'O' : 'Empty';
          const canPlay =
            winner === 0 &&
            cell === 0 &&
            (!isOnline || (room?.status === 'playing' && currentTurn === myPlayerNum));

          return (
            <button
              key={idx}
              type="button"
              className={`ttt-cell ${cell === 1 ? 'is-x' : cell === 2 ? 'is-o' : ''} ${
                isWinningCell ? 'is-win' : ''
              }`}
              onClick={() => void handleCellClick(idx)}
              disabled={!canPlay && cell === 0 && isOnline}
              aria-label={`Row ${row} Column ${col}: ${symbol}`}
            >
              {cell !== 0 && (
                <motion.span
                  initial={shouldReduceMotion ? false : { scale: 0.55, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  {cell === 1 ? 'X' : 'O'}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      <div className="arcade-board-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void handleRestart()}
          disabled={isOnline && (room?.status !== 'finished' || rematchRequestedByMe)}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>
            {isOnline
              ? rematchRequestedByMe
                ? 'Rematch Requested…'
                : 'Request Rematch'
              : 'New Round'}
          </span>
        </button>
      </div>
    </div>
  );
};

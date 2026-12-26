import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import { AIDifficulty, ArcadeMode, ArcadeRoom } from '../../types/arcade';
import {
  C4_COLS,
  C4_ROWS,
  checkConnectFourWinner,
  createEmptyConnectFourBoard,
  getAvailableRow,
  getConnectFourAIMove,
} from '../../services/arcade/connectFourEngine';
import { arcadeSound } from '../../services/arcade/soundEffects';

interface ConnectFourBoardProps {
  mode: ArcadeMode;
  difficulty: AIDifficulty;
  room?: ArcadeRoom | null;
  mySessionId?: string;
  onOnlineMove?: (col: number) => Promise<void>;
  onRequestRematch?: () => Promise<void>;
  onMatchFinish?: (result: 'win' | 'loss' | 'draw', opponent: string) => void;
}

export const ConnectFourBoard: React.FC<ConnectFourBoardProps> = ({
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

  const [localBoard, setLocalBoard] = useState<number[]>(() => createEmptyConnectFourBoard());
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [soloWins, setSoloWins] = useState(0);
  const [reportedMatchKey, setReportedMatchKey] = useState('');
  const [movePending, setMovePending] = useState(false);

  const board = isOnline && room ? room.board_state : localBoard;
  const currentTurn = isOnline && room ? room.current_turn : localTurn;

  const localResult = checkConnectFourWinner(localBoard);
  const winner = isOnline && room ? room.winner : localResult.winner;
  const winningLine = isOnline && room ? room.winning_line : localResult.line;

  const myPlayerNum: 1 | 2 =
    isOnline && room && mySessionId === room.guest_session_id ? 2 : 1;

  useEffect(() => {
    if (!isOnline) {
      setLocalBoard(createEmptyConnectFourBoard());
      setLocalTurn(1);
      setAiThinking(false);
    }
  }, [mode, difficulty, isOnline]);

  useEffect(() => {
    if (isOnline || (mode !== 'ai' && mode !== 'solo')) return;
    if (winner !== 0 || localTurn !== 2) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const effectiveDiff: AIDifficulty = mode === 'solo' ? 'medium' : difficulty;
      const col = getConnectFourAIMove(localBoard, 2, effectiveDiff);
      if (col !== -1) {
        const row = getAvailableRow(localBoard, col);
        if (row !== -1) {
          const next = [...localBoard];
          next[row * C4_COLS + col] = 2;
          setLocalBoard(next);
          setLocalTurn(1);
          const res = checkConnectFourWinner(next);
          if (res.winner === 2) {
            arcadeSound.playDraw();
            setSoloWins(0);
            onMatchFinish?.('loss', mode === 'solo' ? 'Solo Challenge AI' : `AI (${effectiveDiff})`);
          } else if (res.winner === 3) {
            arcadeSound.playDraw();
            onMatchFinish?.('draw', mode === 'solo' ? 'Solo Challenge AI' : `AI (${effectiveDiff})`);
          } else {
            arcadeSound.playDrop();
          }
        }
      }
      setAiThinking(false);
    }, shouldReduceMotion ? 90 : 340);

    return () => window.clearTimeout(timer);
  }, [localTurn, localBoard, winner, mode, difficulty, isOnline, shouldReduceMotion, onMatchFinish]);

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

  const handleColumnClick = async (col: number) => {
    if (winner !== 0 || getAvailableRow(board, col) === -1) {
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
        arcadeSound.playDrop();
        await onOnlineMove?.(col);
      } finally {
        setMovePending(false);
      }
      return;
    }

    if ((mode === 'ai' || mode === 'solo') && (localTurn !== 1 || aiThinking)) return;

    const row = getAvailableRow(localBoard, col);
    if (row === -1) return;

    const next = [...localBoard];
    next[row * C4_COLS + col] = localTurn;
    setLocalBoard(next);

    const res = checkConnectFourWinner(next);
    if (res.winner === 1) {
      arcadeSound.playWin();
      if (mode === 'solo') setSoloWins((w) => w + 1);
      onMatchFinish?.(
        'win',
        mode === 'local' ? 'Local Player 2' : mode === 'solo' ? 'Solo Challenge AI' : `AI (${difficulty})`
      );
    } else if (res.winner === 2) {
      arcadeSound.playWin();
      onMatchFinish?.('loss', 'Local Player 1');
    } else if (res.winner === 3) {
      arcadeSound.playDraw();
      onMatchFinish?.('draw', mode === 'local' ? 'Local Player 2' : `AI (${difficulty})`);
    } else {
      arcadeSound.playDrop();
      setLocalTurn(localTurn === 1 ? 2 : 1);
    }
  };

  const handleRestart = async () => {
    if (isOnline) {
      await onRequestRematch?.();
      return;
    }
    setLocalBoard(createEmptyConnectFourBoard());
    setLocalTurn(1);
    setAiThinking(false);
  };

  const getStatusText = () => {
    if (isOnline && room) {
      if (room.status === 'waiting') return 'Waiting for both players to ready up…';
      if (room.winner === 3) return 'Match Draw — Board full!';
      if (room.winner === myPlayerNum) return 'Victory! Four in a row.';
      if (room.winner !== 0) {
        const opp = myPlayerNum === 1 ? room.guest_name : room.host_name;
        return `${opp || 'Opponent'} connected four!`;
      }
      if (room.current_turn === myPlayerNum) return 'Your Turn — Drop a disc';
      const opp = myPlayerNum === 1 ? room.guest_name : room.host_name;
      return `${opp || 'Opponent'}'s Turn…`;
    }

    if (winner === 3) return 'Draw — Board full!';
    if (winner === 1) return mode === 'local' ? 'Player 1 (Accent) Wins!' : 'You Win!';
    if (winner === 2) return mode === 'local' ? 'Player 2 (Gold) Wins!' : 'AI Wins!';
    if (aiThinking) return 'AI is evaluating board…';
    if (mode === 'local') return `Player ${localTurn}'s Turn`;
    return 'Your Turn — Choose a column';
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
        {mode === 'solo' && <span className="badge">Challenge Wins: {soloWins}</span>}
      </div>

      {/* Column Drop Controls for Keyboard & Click */}
      <div className="c4-col-buttons" role="group" aria-label="Drop disc in column">
        {Array.from({ length: C4_COLS }, (_, col) => {
          const colAvailable = getAvailableRow(board, col) !== -1;
          const canDrop =
            winner === 0 &&
            colAvailable &&
            (!isOnline || (room?.status === 'playing' && currentTurn === myPlayerNum));
          return (
            <button
              key={col}
              type="button"
              className={`c4-col-btn ${hoverCol === col ? 'is-hovered' : ''}`}
              onClick={() => void handleColumnClick(col)}
              onMouseEnter={() => setHoverCol(col)}
              onMouseLeave={() => setHoverCol(null)}
              disabled={!canDrop}
              aria-label={`Drop disc in column ${col + 1}`}
            >
              ↓
            </button>
          );
        })}
      </div>

      <div className="c4-grid" role="grid" aria-label="Connect Four board">
        {Array.from({ length: C4_ROWS }, (_, r) =>
          Array.from({ length: C4_COLS }, (__, c) => {
            const idx = r * C4_COLS + c;
            const val = board[idx] ?? 0;
            const isWin = winningLine?.includes(idx) ?? false;
            const isColHover = hoverCol === c && winner === 0;
            return (
              <button
                key={idx}
                type="button"
                className={`c4-cell ${isColHover ? 'is-col-hover' : ''} ${isWin ? 'is-win' : ''}`}
                onClick={() => void handleColumnClick(c)}
                onMouseEnter={() => setHoverCol(c)}
                onMouseLeave={() => setHoverCol(null)}
                aria-label={`Row ${r + 1} Column ${c + 1}: ${
                  val === 1 ? 'Player 1' : val === 2 ? 'Player 2' : 'Empty'
                }`}
              >
                <span className="c4-slot">
                  {val !== 0 && (
                    <motion.span
                      className={`c4-disc is-p${val} ${isWin ? 'is-win' : ''}`}
                      initial={shouldReduceMotion ? false : { y: -120, opacity: 0.7 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.28,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })
        )}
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

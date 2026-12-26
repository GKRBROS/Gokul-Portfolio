import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Gamepad2,
  Link2,
  LogOut,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { usePortfolio } from '../../context/PortfolioContext';
import { isSupabaseConfigured, supabase } from '../../services/supabase/client';
import {
  AIDifficulty,
  ArcadeGameId,
  ArcadeMode,
  ArcadeRoom,
  ArcadeStats,
  ChallengeInvite,
  GokulAvailability,
  OnlinePlayerPresence,
} from '../../types/arcade';
import {
  connectArcadeLobbyChannel,
  createMultiplayerRoom,
  fetchOpenRooms,
  getOrCreateGuestSessionId,
  getStoredDisplayName,
  joinMultiplayerRoom,
  leaveMultiplayerRoom,
  makeServerValidatedMove,
  requestRoomRematch,
  setRoomReadyState,
  setStoredDisplayName,
  subscribeToRoom,
} from '../../services/arcade/arcadeMultiplayer';
import {
  clearLocalArcadeStats,
  loadLocalArcadeStats,
  recordLocalArcadeMatch,
} from '../../services/arcade/arcadeStats';
import { arcadeSound } from '../../services/arcade/soundEffects';
import { Reveal } from '../common/MotionPrimitives';
import { TicTacToeBoard } from './TicTacToeBoard';
import { ConnectFourBoard } from './ConnectFourBoard';
import './ArcadeSection.css';

export const ArcadeSection: React.FC = () => {
  const { profile } = usePortfolio();
  const shouldReduceMotion = useReducedMotion();

  const arcadeConfig = profile.arcade ?? {
    enabled: true,
    multiplayerEnabled: true,
    games: { tictactoe: true, connect4: true },
    defaultDifficulty: 'medium' as AIDifficulty,
    gokulDisplayName: profile.shortName || 'Gokul Kiran',
    gokulAvailability: 'offline' as GokulAvailability,
  };

  const [selectedGame, setSelectedGame] = useState<ArcadeGameId>(() =>
    arcadeConfig.games.tictactoe ? 'tictactoe' : 'connect4'
  );
  const [mode, setMode] = useState<ArcadeMode>('ai');
  const [difficulty, setDifficulty] = useState<AIDifficulty>(
    arcadeConfig.defaultDifficulty || 'medium'
  );
  const [muted, setMuted] = useState<boolean>(() => arcadeSound.isMuted());
  const [stats, setStats] = useState<ArcadeStats>(() => loadLocalArcadeStats());

  // Multiplayer & Lobby state
  const [sessionId] = useState<string>(() => getOrCreateGuestSessionId());
  const [displayName, setDisplayName] = useState<string>(() => getStoredDisplayName());
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerPresence[]>([]);
  const [openRooms, setOpenRooms] = useState<ArcadeRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ArcadeRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [lobbyLoading, setLobbyLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [incomingInvite, setIncomingInvite] = useState<ChallengeInvite | null>(null);
  const [challengeStatus, setChallengeStatus] = useState<string | null>(null);

  const lobbyHandleRef = useRef<ReturnType<typeof connectArcadeLobbyChannel> | null>(null);

  // Detect if current user is authenticated admin (Gokul)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setIsAdminSession(Boolean(data.session?.user));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setIsAdminSession(Boolean(session?.user));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Connect to Supabase Realtime Presence & Challenge Broadcast when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !arcadeConfig.multiplayerEnabled) return;

    const myAvailability: GokulAvailability = isAdminSession
      ? arcadeConfig.gokulAvailability
      : 'available';

    const handle = connectArcadeLobbyChannel({
      sessionId,
      displayName: isAdminSession ? arcadeConfig.gokulDisplayName || 'Gokul Kiran' : displayName,
      isGokul: isAdminSession,
      availability: myAvailability,
      onPresenceChange: (players) => setOnlinePlayers(players),
      onChallengeReceived: (invite) => {
        arcadeSound.playInvite();
        setIncomingInvite(invite);
      },
      onChallengeResponse: (res) => {
        if (res.accepted) {
          setChallengeStatus('Challenge accepted! Match is starting…');
        } else {
          setChallengeStatus('Challenge was declined.');
        }
        window.setTimeout(() => setChallengeStatus(null), 4000);
      },
    });

    lobbyHandleRef.current = handle;
    void fetchOpenRooms().then(setOpenRooms);

    return () => {
      handle.disconnect();
      lobbyHandleRef.current = null;
    };
  }, [
    sessionId,
    displayName,
    isAdminSession,
    arcadeConfig.multiplayerEnabled,
    arcadeConfig.gokulAvailability,
    arcadeConfig.gokulDisplayName,
  ]);

  // Subscribe to active room updates via Postgres Changes
  useEffect(() => {
    if (!activeRoom?.id) return;
    const unsub = subscribeToRoom(activeRoom.id, (updated) => {
      setActiveRoom(updated);
      if (updated.status === 'closed') {
        setLobbyError('The room was closed.');
      }
    });
    return unsub;
  }, [activeRoom?.id]);

  // Handle ?room=CODE invite URL parameter
  useEffect(() => {
    if (!isSupabaseConfigured || !arcadeConfig.multiplayerEnabled) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && code.trim().length >= 4) {
      setMode('visitor');
      setJoinCodeInput(code.trim().toUpperCase());
      void (async () => {
        try {
          const joined = await joinMultiplayerRoom(code, sessionId, displayName);
          setActiveRoom(joined);
          setSelectedGame(joined.game);
        } catch (err) {
          setLobbyError(err instanceof Error ? err.message : 'Unable to join room from link.');
        }
      })();
    }
  }, [arcadeConfig.multiplayerEnabled, sessionId, displayName]);

  // Determine Gokul's TRUE live availability (only online if actually present in Realtime + admin toggle is available/busy)
  const gokulPresence = useMemo(
    () => onlinePlayers.find((p) => p.isGokul),
    [onlinePlayers]
  );

  const gokulLiveStatus: GokulAvailability = useMemo(() => {
    if (!isSupabaseConfigured || !gokulPresence) return 'offline';
    return gokulPresence.availability;
  }, [gokulPresence]);

  const toggleMute = () => {
    const next = !muted;
    arcadeSound.setMuted(next);
    setMuted(next);
  };

  const handleNameBlur = () => {
    const clean = setStoredDisplayName(displayName);
    setDisplayName(clean);
    lobbyHandleRef.current?.updatePresence({ displayName: clean, currentGame: selectedGame });
  };

  const handleCreateRoom = async (isGokulMatch = false) => {
    setLobbyError(null);
    setLobbyLoading(true);
    try {
      const room = await createMultiplayerRoom(selectedGame, sessionId, displayName, isGokulMatch);
      setActiveRoom(room);
      void fetchOpenRooms().then(setOpenRooms);
      return room;
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Failed to create room.');
      return null;
    } finally {
      setLobbyLoading(false);
    }
  };

  const handleJoinRoom = async (codeToJoin?: string) => {
    const code = (codeToJoin ?? joinCodeInput).trim().toUpperCase();
    if (!code) {
      setLobbyError('Enter a 6-character room code.');
      return;
    }
    setLobbyError(null);
    setLobbyLoading(true);
    try {
      const room = await joinMultiplayerRoom(code, sessionId, displayName);
      setActiveRoom(room);
      setSelectedGame(room.game);
      setMode(room.is_gokul_match ? 'gokul' : 'visitor');
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to join room.');
    } finally {
      setLobbyLoading(false);
    }
  };

  const handleChallengeGokul = async () => {
    if (gokulLiveStatus !== 'available' || !gokulPresence) {
      setLobbyError('Gokul is currently offline or busy. Try AI or Visitor Multiplayer!');
      return;
    }
    const room = await handleCreateRoom(true);
    if (!room) return;
    setMode('gokul');
    lobbyHandleRef.current?.sendChallenge({
      id: `${Date.now()}`,
      fromSessionId: sessionId,
      fromName: displayName,
      toSessionId: gokulPresence.sessionId,
      game: selectedGame,
      roomCode: room.code,
      createdAt: new Date().toISOString(),
    });
    setChallengeStatus(`Challenge sent to ${arcadeConfig.gokulDisplayName}! Waiting for response…`);
  };

  const handleRespondInvite = async (accept: boolean) => {
    if (!incomingInvite) return;
    const invite = incomingInvite;
    setIncomingInvite(null);
    lobbyHandleRef.current?.respondChallenge({
      inviteId: invite.id,
      toSessionId: invite.fromSessionId,
      accepted: accept,
      roomCode: invite.roomCode,
    });
    if (accept) {
      await handleJoinRoom(invite.roomCode);
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoom) return;
    const id = activeRoom.id;
    setActiveRoom(null);
    await leaveMultiplayerRoom(id, sessionId);
    void fetchOpenRooms().then(setOpenRooms);
  };

  const handleCopyInviteLink = async () => {
    if (!activeRoom) return;
    const url = `${window.location.origin}/?room=${activeRoom.code}#arcade`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleMatchFinish = useCallback(
    (result: 'win' | 'loss' | 'draw', opponent: string) => {
      const updated = recordLocalArcadeMatch(selectedGame, mode, result, opponent);
      setStats(updated);
    },
    [selectedGame, mode]
  );

  if (!arcadeConfig.enabled) return null;

  const isOnlineMode = mode === 'visitor' || mode === 'gokul';
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  return (
    <section id="arcade" className="section arcade-section">
      <div className="container">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="section-eyebrow">
                <Gamepad2 size={14} aria-hidden="true" /> 07 / GK Arcade
              </span>
              <h2 className="section-title">GK Arcade</h2>
              <p className="section-subtitle">
                Take a break. Challenge the AI. Play with me.
              </p>
            </div>

            <div className="arcade-header-controls">
              <div
                className={`arcade-presence-pill is-${gokulLiveStatus}`}
                title="Live server-verified status"
              >
                <span className="arcade-presence-dot" aria-hidden="true" />
                <span>
                  {arcadeConfig.gokulDisplayName || 'Gokul'}:{' '}
                  {gokulLiveStatus === 'available'
                    ? 'Available to Play'
                    : gokulLiveStatus === 'busy'
                      ? 'In Match / Busy'
                      : 'Offline'}
                </span>
              </div>

              <button
                type="button"
                className="navbar__icon-control"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute game sounds' : 'Mute game sounds'}
                title={muted ? 'Unmute sounds' : 'Mute sounds'}
              >
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{muted ? 'Muted' : 'SFX'}</span>
              </button>
            </div>
          </div>
        </Reveal>

        {/* Incoming Challenge Notification */}
        <AnimatePresence>
          {incomingInvite && (
            <motion.div
              className="arcade-invite-banner glass-card"
              initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              role="alert"
            >
              <div className="arcade-invite-banner__info">
                <Radio size={16} className="arcade-invite-icon" />
                <span>
                  <strong>{incomingInvite.fromName}</strong> challenged you to{' '}
                  <strong>
                    {incomingInvite.game === 'tictactoe' ? 'Tic-Tac-Toe' : 'Connect Four'}
                  </strong>{' '}
                  (Room {incomingInvite.roomCode})
                </span>
              </div>
              <div className="arcade-invite-banner__actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleRespondInvite(true)}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void handleRespondInvite(false)}
                >
                  Decline
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Selection Cards */}
        <div className="arcade-games-grid">
          {arcadeConfig.games.tictactoe && (
            <article
              className={`glass-card arcade-game-card ${
                selectedGame === 'tictactoe' ? 'is-selected' : ''
              }`}
            >
              <div className="arcade-game-card__preview" aria-hidden="true">
                <div className="ttt-mini-preview">
                  <span>X</span><span>O</span><span />
                  <span /><span>X</span><span>O</span>
                  <span /><span /><span>X</span>
                </div>
              </div>
              <div className="arcade-game-card__body">
                <div className="arcade-game-card__meta">
                  <span className="badge">Strategy · 3×3</span>
                  <span className="badge">Minimax AI</span>
                </div>
                <h3>Tic-Tac-Toe</h3>
                <p>
                  Classic tactical duel featuring an unbeatable Minimax AI on Hard, local 2-player,
                  solo streak practice, and real-time multiplayer rooms.
                </p>
                <button
                  type="button"
                  className={`btn ${selectedGame === 'tictactoe' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setSelectedGame('tictactoe');
                    if (activeRoom && activeRoom.game !== 'tictactoe') void handleLeaveRoom();
                  }}
                >
                  <Play size={14} aria-hidden="true" />
                  <span>{selectedGame === 'tictactoe' ? 'Active Game' : 'Select Tic-Tac-Toe'}</span>
                </button>
              </div>
            </article>
          )}

          {arcadeConfig.games.connect4 && (
            <article
              className={`glass-card arcade-game-card ${
                selectedGame === 'connect4' ? 'is-selected' : ''
              }`}
            >
              <div className="arcade-game-card__preview" aria-hidden="true">
                <div className="c4-mini-preview">
                  {Array.from({ length: 12 }, (_, i) => (
                    <span
                      key={i}
                      className={
                        i === 10 || i === 7 || i === 4 ? 'is-p1' : i === 9 || i === 6 ? 'is-p2' : ''
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="arcade-game-card__body">
                <div className="arcade-game-card__meta">
                  <span className="badge">4-in-a-Row · 6×7</span>
                  <span className="badge">Alpha-Beta AI</span>
                </div>
                <h3>Connect Four</h3>
                <p>
                  Drop discs into the 6×7 vertical grid against an alpha-beta heuristic AI, challenge
                  a friend locally, or play live online.
                </p>
                <button
                  type="button"
                  className={`btn ${selectedGame === 'connect4' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setSelectedGame('connect4');
                    if (activeRoom && activeRoom.game !== 'connect4') void handleLeaveRoom();
                  }}
                >
                  <Play size={14} aria-hidden="true" />
                  <span>{selectedGame === 'connect4' ? 'Active Game' : 'Select Connect Four'}</span>
                </button>
              </div>
            </article>
          )}
        </div>

        {/* Main Play Workspace */}
        <div className="arcade-workspace">
          {/* LEFT: Mode, Difficulty, Lobby & Stats */}
          <div className="arcade-sidebar">
            <div className="glass-card arcade-panel">
              <span className="arcade-panel__label">Game Mode</span>
              <div className="arcade-mode-grid" role="tablist" aria-label="Select game mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'ai'}
                  className={`arcade-mode-btn ${mode === 'ai' ? 'is-active' : ''}`}
                  onClick={() => setMode('ai')}
                >
                  <Bot size={15} /> vs AI
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'local'}
                  className={`arcade-mode-btn ${mode === 'local' ? 'is-active' : ''}`}
                  onClick={() => setMode('local')}
                >
                  <Users size={15} /> Local 2P
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'solo'}
                  className={`arcade-mode-btn ${mode === 'solo' ? 'is-active' : ''}`}
                  onClick={() => setMode('solo')}
                >
                  <Sparkles size={15} /> Solo Streak
                </button>
                {arcadeConfig.multiplayerEnabled && (
                  <>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'visitor'}
                      className={`arcade-mode-btn ${mode === 'visitor' ? 'is-active' : ''}`}
                      onClick={() => setMode('visitor')}
                    >
                      <Link2 size={15} /> Online Room
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'gokul'}
                      className={`arcade-mode-btn ${mode === 'gokul' ? 'is-active' : ''}`}
                      onClick={() => setMode('gokul')}
                    >
                      <UserCheck size={15} /> Play Gokul
                    </button>
                  </>
                )}
              </div>

              {(mode === 'ai' || mode === 'solo') && (
                <div className="arcade-difficulty-row">
                  <span className="arcade-panel__label">AI Difficulty</span>
                  <div className="arcade-diff-pills">
                    {(['easy', 'medium', 'hard'] as AIDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`arcade-diff-pill ${difficulty === d ? 'is-active' : ''}`}
                        onClick={() => setDifficulty(d)}
                        disabled={mode === 'solo'}
                      >
                        {d.charAt(0).toUpperCase() + d.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Online Multiplayer Lobby */}
            {isOnlineMode && (
              <div className="glass-card arcade-panel">
                <div className="arcade-panel__head">
                  <span className="arcade-panel__label">Multiplayer Lobby</span>
                  {isSupabaseConfigured && (
                    <span className="badge">
                      {onlinePlayers.length} Online
                    </span>
                  )}
                </div>

                {!isSupabaseConfigured ? (
                  <p className="arcade-notice">
                    Online multiplayer requires Supabase configuration (<code>VITE_SUPABASE_URL</code>,{' '}
                    <code>VITE_SUPABASE_ANON_KEY</code>, and running <code>supabase/arcade_schema.sql</code>).
                    AI, Local 2-Player, and Solo modes work offline right now!
                  </p>
                ) : (
                  <>
                    <div className="arcade-name-row">
                      <label htmlFor="arcade-display-name">Guest Name</label>
                      <input
                        id="arcade-display-name"
                        type="text"
                        maxLength={24}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        onBlur={handleNameBlur}
                        placeholder="Your nickname"
                      />
                    </div>

                    {mode === 'gokul' && (
                      <div className="arcade-gokul-box">
                        {gokulLiveStatus === 'available' ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            onClick={() => void handleChallengeGokul()}
                            disabled={lobbyLoading}
                          >
                            <ShieldCheck size={15} /> Challenge {arcadeConfig.gokulDisplayName} Now
                          </button>
                        ) : (
                          <p className="arcade-notice">
                            {arcadeConfig.gokulDisplayName} is currently{' '}
                            <strong>{gokulLiveStatus}</strong>. Switch to{' '}
                            <strong>Online Room</strong> to play another visitor or{' '}
                            <strong>vs AI</strong>.
                          </p>
                        )}
                      </div>
                    )}

                    {challengeStatus && (
                      <p className="arcade-status-note" role="status">
                        {challengeStatus}
                      </p>
                    )}

                    {!activeRoom ? (
                      <div className="arcade-lobby-controls">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleCreateRoom(false)}
                          disabled={lobbyLoading}
                        >
                          Create Invitation Room
                        </button>

                        <div className="arcade-join-row">
                          <input
                            type="text"
                            maxLength={8}
                            value={joinCodeInput}
                            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                            placeholder="ROOM CODE"
                            aria-label="Enter room invitation code"
                          />
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => void handleJoinRoom()}
                            disabled={lobbyLoading}
                          >
                            Join
                          </button>
                        </div>

                        {openRooms.length > 0 && (
                          <div className="arcade-open-rooms">
                            <span className="arcade-panel__label">Open Waiting Rooms</span>
                            {openRooms
                              .filter((r) => r.status === 'waiting' && !r.guest_session_id)
                              .slice(0, 4)
                              .map((r) => (
                                <button
                                  key={r.id}
                                  type="button"
                                  className="arcade-room-row"
                                  onClick={() => void handleJoinRoom(r.code)}
                                >
                                  <span>
                                    <strong>{r.host_name}</strong> ·{' '}
                                    {r.game === 'tictactoe' ? 'Tic-Tac-Toe' : 'Connect Four'}
                                  </span>
                                  <code>{r.code}</code>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="arcade-active-room">
                        <div className="arcade-room-code-bar">
                          <div>
                            <span className="arcade-panel__label">Room Code</span>
                            <strong className="arcade-room-code">{activeRoom.code}</strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => void handleCopyInviteLink()}
                          >
                            {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                            <span>{copiedLink ? 'Copied' : 'Invite Link'}</span>
                          </button>
                        </div>

                        <div className="arcade-players-status">
                          <div>
                            <span>Host: {activeRoom.host_name}</span>
                            <span className="badge">
                              {activeRoom.host_ready ? 'Ready' : 'Not Ready'}
                            </span>
                          </div>
                          <div>
                            <span>Guest: {activeRoom.guest_name || 'Waiting for player…'}</span>
                            {activeRoom.guest_session_id && (
                              <span className="badge">
                                {activeRoom.guest_ready ? 'Ready' : 'Not Ready'}
                              </span>
                            )}
                          </div>
                        </div>

                        {activeRoom.status === 'waiting' && activeRoom.guest_session_id && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              const amHost = sessionId === activeRoom.host_session_id;
                              const myReady = amHost
                                ? activeRoom.host_ready
                                : activeRoom.guest_ready;
                              void setRoomReadyState(activeRoom.id, sessionId, !myReady).then(
                                setActiveRoom
                              );
                            }}
                          >
                            Toggle Ready
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => void handleLeaveRoom()}
                        >
                          <LogOut size={14} /> Leave Room
                        </button>
                      </div>
                    )}

                    {lobbyError && (
                      <p className="arcade-error-note" role="alert">
                        <X size={14} /> {lobbyError}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Guest Session Statistics */}
            <div className="glass-card arcade-panel">
              <div className="arcade-panel__head">
                <span className="arcade-panel__label">
                  <Trophy size={13} /> Session Stats
                </span>
                {stats.gamesPlayed > 0 && (
                  <button
                    type="button"
                    className="arcade-reset-stats"
                    onClick={() => setStats(clearLocalArcadeStats())}
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="arcade-stats-grid">
                <div>
                  <strong>{stats.gamesPlayed}</strong>
                  <span>Played</span>
                </div>
                <div>
                  <strong>{stats.wins}</strong>
                  <span>Wins</span>
                </div>
                <div>
                  <strong>{stats.losses}</strong>
                  <span>Losses</span>
                </div>
                <div>
                  <strong>{winRate}%</strong>
                  <span>Win Rate</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Active Game Board Stage */}
          <div className="glass-card arcade-stage">
            <div className="arcade-stage__head">
              <div>
                <span className="badge">
                  {selectedGame === 'tictactoe' ? 'Tic-Tac-Toe' : 'Connect Four'}
                </span>
                <span className="arcade-stage__mode">
                  {mode === 'ai'
                    ? `vs AI (${difficulty})`
                    : mode === 'local'
                      ? 'Local 2-Player'
                      : mode === 'solo'
                        ? 'Solo Challenge'
                        : mode === 'gokul'
                          ? `Match vs ${arcadeConfig.gokulDisplayName}`
                          : 'Online Visitor Match'}
                </span>
              </div>
            </div>

            {selectedGame === 'tictactoe' ? (
              <TicTacToeBoard
                mode={mode}
                difficulty={difficulty}
                room={activeRoom}
                mySessionId={sessionId}
                onOnlineMove={async (cell) => {
                  if (!activeRoom) return;
                  try {
                    const updated = await makeServerValidatedMove(activeRoom.id, sessionId, cell);
                    setActiveRoom(updated);
                  } catch (err) {
                    setLobbyError(err instanceof Error ? err.message : 'Invalid move');
                  }
                }}
                onRequestRematch={async () => {
                  if (!activeRoom) return;
                  const updated = await requestRoomRematch(activeRoom.id, sessionId);
                  setActiveRoom(updated);
                }}
                onMatchFinish={handleMatchFinish}
              />
            ) : (
              <ConnectFourBoard
                mode={mode}
                difficulty={difficulty}
                room={activeRoom}
                mySessionId={sessionId}
                onOnlineMove={async (col) => {
                  if (!activeRoom) return;
                  try {
                    const updated = await makeServerValidatedMove(activeRoom.id, sessionId, col);
                    setActiveRoom(updated);
                  } catch (err) {
                    setLobbyError(err instanceof Error ? err.message : 'Invalid move');
                  }
                }}
                onRequestRematch={async () => {
                  if (!activeRoom) return;
                  const updated = await requestRoomRematch(activeRoom.id, sessionId);
                  setActiveRoom(updated);
                }}
                onMatchFinish={handleMatchFinish}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

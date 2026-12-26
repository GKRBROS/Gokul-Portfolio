export type ArcadeGameId = 'tictactoe' | 'connect4';
export type ArcadeMode = 'ai' | 'local' | 'solo' | 'visitor' | 'gokul';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type GokulAvailability = 'available' | 'busy' | 'offline';

export interface ArcadeSettings {
  enabled: boolean;
  multiplayerEnabled: boolean;
  games: {
    tictactoe: boolean;
    connect4: boolean;
  };
  defaultDifficulty: AIDifficulty;
  gokulDisplayName: string;
  gokulAvailability: GokulAvailability;
}

export interface ArcadeStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  recentMatches: {
    id: string;
    game: ArcadeGameId;
    mode: ArcadeMode;
    result: 'win' | 'loss' | 'draw';
    opponent: string;
    timestamp: string;
  }[];
}

export interface ArcadeRoom {
  id: string;
  code: string;
  game: ArcadeGameId;
  status: 'waiting' | 'playing' | 'finished' | 'closed';
  host_session_id: string;
  host_name: string;
  guest_session_id: string | null;
  guest_name: string | null;
  host_ready: boolean;
  guest_ready: boolean;
  board_state: number[];
  current_turn: 1 | 2;
  winner: 0 | 1 | 2 | 3; // 0 = ongoing, 1 = host, 2 = guest, 3 = draw
  winning_line: number[] | null;
  move_count: number;
  rematch_host: boolean;
  rematch_guest: boolean;
  is_gokul_match: boolean;
  last_activity_at: string;
  created_at: string;
}

export interface OnlinePlayerPresence {
  sessionId: string;
  displayName: string;
  isGokul: boolean;
  availability: GokulAvailability;
  currentGame?: ArcadeGameId;
  joinedAt: string;
}

export interface ChallengeInvite {
  id: string;
  fromSessionId: string;
  fromName: string;
  toSessionId: string;
  game: ArcadeGameId;
  roomCode: string;
  createdAt: string;
}

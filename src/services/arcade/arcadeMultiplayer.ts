import { supabase, isSupabaseConfigured } from '../supabase/client';
import {
  ArcadeGameId,
  ArcadeRoom,
  ChallengeInvite,
  GokulAvailability,
  OnlinePlayerPresence,
} from '../../types/arcade';

const SESSION_ID_KEY = 'gk_arcade_session_id_v1';
const DISPLAY_NAME_KEY = 'gk_arcade_display_name_v1';

export function getOrCreateGuestSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_ID_KEY, id);
    return id;
  } catch {
    return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.replace(/[<>'"`\r\n\t]/g, '').trim();
  return cleaned ? cleaned.slice(0, 24) : 'Guest';
}

export function getStoredDisplayName(): string {
  try {
    const v = localStorage.getItem(DISPLAY_NAME_KEY);
    return v ? sanitizeDisplayName(v) : `Player-${getOrCreateGuestSessionId().slice(0, 4).toUpperCase()}`;
  } catch {
    return 'Guest';
  }
}

export function setStoredDisplayName(name: string): string {
  const clean = sanitizeDisplayName(name);
  try {
    localStorage.setItem(DISPLAY_NAME_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}

export async function createMultiplayerRoom(
  game: ArcadeGameId,
  hostSessionId: string,
  hostName: string,
  isGokulMatch = false
): Promise<ArcadeRoom> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Online multiplayer requires Supabase configuration.');
  }
  const { data, error } = await supabase.rpc('arcade_create_room', {
    p_game: game,
    p_host_session_id: hostSessionId,
    p_host_name: sanitizeDisplayName(hostName),
    p_is_gokul_match: isGokulMatch,
  });
  if (error) throw new Error(error.message);
  return data as ArcadeRoom;
}

export async function joinMultiplayerRoom(
  code: string,
  guestSessionId: string,
  guestName: string
): Promise<ArcadeRoom> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Online multiplayer requires Supabase configuration.');
  }
  const { data, error } = await supabase.rpc('arcade_join_room', {
    p_code: code.trim().toUpperCase(),
    p_guest_session_id: guestSessionId,
    p_guest_name: sanitizeDisplayName(guestName),
  });
  if (error) throw new Error(error.message);
  return data as ArcadeRoom;
}

export async function setRoomReadyState(
  roomId: string,
  sessionId: string,
  ready: boolean
): Promise<ArcadeRoom> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase.rpc('arcade_set_ready', {
    p_room_id: roomId,
    p_session_id: sessionId,
    p_ready: ready,
  });
  if (error) throw new Error(error.message);
  return data as ArcadeRoom;
}

export async function makeServerValidatedMove(
  roomId: string,
  sessionId: string,
  move: number
): Promise<ArcadeRoom> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase.rpc('arcade_make_move', {
    p_room_id: roomId,
    p_session_id: sessionId,
    p_move: move,
  });
  if (error) throw new Error(error.message);
  return data as ArcadeRoom;
}

export async function requestRoomRematch(
  roomId: string,
  sessionId: string
): Promise<ArcadeRoom> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase.rpc('arcade_request_rematch', {
    p_room_id: roomId,
    p_session_id: sessionId,
  });
  if (error) throw new Error(error.message);
  return data as ArcadeRoom;
}

export async function leaveMultiplayerRoom(roomId: string, sessionId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('arcade_leave_room', {
    p_room_id: roomId,
    p_session_id: sessionId,
  });
}

export async function fetchOpenRooms(): Promise<ArcadeRoom[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('arcade_rooms')
    .select('*')
    .in('status', ['waiting', 'playing'])
    .gt('last_activity_at', thirtyMinAgo)
    .order('created_at', { ascending: false })
    .limit(12);
  if (error || !data) return [];
  return data as ArcadeRoom[];
}

export async function adminCloseRoom(roomId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('arcade_admin_close_room', { p_room_id: roomId });
  if (error) throw new Error(error.message);
}

export async function fetchServerArcadeSummary(): Promise<{
  totalMatches: number;
  tttMatches: number;
  c4Matches: number;
  gokulMatches: number;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { totalMatches: 0, tttMatches: 0, c4Matches: 0, gokulMatches: 0 };
  }
  const { data, error } = await supabase
    .from('arcade_matches')
    .select('game, is_gokul_match')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error || !data) {
    return { totalMatches: 0, tttMatches: 0, c4Matches: 0, gokulMatches: 0 };
  }
  return {
    totalMatches: data.length,
    tttMatches: data.filter((r) => r.game === 'tictactoe').length,
    c4Matches: data.filter((r) => r.game === 'connect4').length,
    gokulMatches: data.filter((r) => r.is_gokul_match).length,
  };
}

export function subscribeToRoom(
  roomId: string,
  onUpdate: (room: ArcadeRoom) => void
): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`arcade_room_${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'arcade_rooms',
        filter: `id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as ArcadeRoom);
        }
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export function connectArcadeLobbyChannel(params: {
  sessionId: string;
  displayName: string;
  isGokul: boolean;
  availability: GokulAvailability;
  onPresenceChange: (players: OnlinePlayerPresence[]) => void;
  onChallengeReceived: (invite: ChallengeInvite) => void;
  onChallengeResponse: (res: { inviteId: string; accepted: boolean; roomCode: string }) => void;
}) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      updatePresence: () => {},
      sendChallenge: () => {},
      respondChallenge: () => {},
      disconnect: () => {},
    };
  }

  const channel = supabase.channel('gk_arcade_lobby', {
    config: {
      presence: { key: params.sessionId },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<OnlinePlayerPresence>();
      const list: OnlinePlayerPresence[] = [];
      for (const entries of Object.values(state)) {
        if (entries && entries.length > 0) {
          list.push(entries[0]);
        }
      }
      params.onPresenceChange(list);
    })
    .on('broadcast', { event: 'challenge_invite' }, ({ payload }) => {
      const invite = payload as ChallengeInvite;
      if (invite.toSessionId === params.sessionId) {
        params.onChallengeReceived(invite);
      }
    })
    .on('broadcast', { event: 'challenge_response' }, ({ payload }) => {
      const res = payload as {
        inviteId: string;
        toSessionId: string;
        accepted: boolean;
        roomCode: string;
      };
      if (res.toSessionId === params.sessionId) {
        params.onChallengeResponse(res);
      }
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          sessionId: params.sessionId,
          displayName: sanitizeDisplayName(params.displayName),
          isGokul: params.isGokul,
          availability: params.availability,
          joinedAt: new Date().toISOString(),
        });
      }
    });

  return {
    updatePresence: (next: Partial<OnlinePlayerPresence>) => {
      void channel.track({
        sessionId: params.sessionId,
        displayName: sanitizeDisplayName(next.displayName ?? params.displayName),
        isGokul: next.isGokul ?? params.isGokul,
        availability: next.availability ?? params.availability,
        currentGame: next.currentGame,
        joinedAt: new Date().toISOString(),
      });
    },
    sendChallenge: (invite: ChallengeInvite) => {
      void channel.send({
        type: 'broadcast',
        event: 'challenge_invite',
        payload: invite,
      });
    },
    respondChallenge: (payload: {
      inviteId: string;
      toSessionId: string;
      accepted: boolean;
      roomCode: string;
    }) => {
      void channel.send({
        type: 'broadcast',
        event: 'challenge_response',
        payload,
      });
    },
    disconnect: () => {
      void channel.untrack();
      void supabase?.removeChannel(channel);
    },
  };
}

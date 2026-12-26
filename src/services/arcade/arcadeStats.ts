import { ArcadeGameId, ArcadeMode, ArcadeStats } from '../../types/arcade';

const STATS_KEY = 'gk_arcade_guest_stats_v1';

const EMPTY_STATS: ArcadeStats = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  recentMatches: [],
};

export function loadLocalArcadeStats(): ArcadeStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<ArcadeStats>;
    return {
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      wins: Number(parsed.wins) || 0,
      losses: Number(parsed.losses) || 0,
      draws: Number(parsed.draws) || 0,
      recentMatches: Array.isArray(parsed.recentMatches) ? parsed.recentMatches.slice(0, 12) : [],
    };
  } catch {
    return EMPTY_STATS;
  }
}

export function recordLocalArcadeMatch(
  game: ArcadeGameId,
  mode: ArcadeMode,
  result: 'win' | 'loss' | 'draw',
  opponent: string
): ArcadeStats {
  const prev = loadLocalArcadeStats();
  const next: ArcadeStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (result === 'win' ? 1 : 0),
    losses: prev.losses + (result === 'loss' ? 1 : 0),
    draws: prev.draws + (result === 'draw' ? 1 : 0),
    recentMatches: [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        game,
        mode,
        result,
        opponent,
        timestamp: new Date().toISOString(),
      },
      ...prev.recentMatches,
    ].slice(0, 12),
  };

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearLocalArcadeStats(): ArcadeStats {
  try {
    localStorage.removeItem(STATS_KEY);
  } catch {
    // ignore
  }
  return EMPTY_STATS;
}

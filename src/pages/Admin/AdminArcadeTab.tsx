import React, { useEffect, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import {
  AIDifficulty,
  ArcadeRoom,
  ArcadeSettings,
  GokulAvailability,
} from '../../types/arcade';
import {
  adminCloseRoom,
  fetchOpenRooms,
  fetchServerArcadeSummary,
} from '../../services/arcade/arcadeMultiplayer';
import { isSupabaseConfigured } from '../../services/supabase/client';

interface AdminArcadeTabProps {
  arcade: ArcadeSettings;
  onChange: (next: ArcadeSettings) => void;
}

export const AdminArcadeTab: React.FC<AdminArcadeTabProps> = ({ arcade, onChange }) => {
  const [rooms, setRooms] = useState<ArcadeRoom[]>([]);
  const [summary, setSummary] = useState({
    totalMatches: 0,
    tttMatches: 0,
    c4Matches: 0,
    gokulMatches: 0,
  });
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([fetchOpenRooms(), fetchServerArcadeSummary()]);
      setRooms(r);
      setSummary(s);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSupabaseConfigured) {
      void loadData();
    }
  }, []);

  const handleCloseRoom = async (roomId: string) => {
    await adminCloseRoom(roomId);
    await loadData();
  };

  return (
    <div className="admin-panel-stack">
      <h2>GK Arcade &amp; Multiplayer Controls</h2>

      <div className="admin-card-box">
        <h3>Availability &amp; Identity</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label>Your Availability Status</label>
            <select
              value={arcade.gokulAvailability}
              onChange={(e) =>
                onChange({ ...arcade, gokulAvailability: e.target.value as GokulAvailability })
              }
            >
              <option value="available">Available to Play</option>
              <option value="busy">Busy / In Match</option>
              <option value="offline">Offline</option>
            </select>
          </div>
          <div className="admin-field">
            <label>Player Display Name</label>
            <input
              maxLength={24}
              value={arcade.gokulDisplayName}
              onChange={(e) => onChange({ ...arcade, gokulDisplayName: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-row-2">
          <div className="admin-field">
            <label>Default AI Difficulty</label>
            <select
              value={arcade.defaultDifficulty}
              onChange={(e) =>
                onChange({ ...arcade, defaultDifficulty: e.target.value as AIDifficulty })
              }
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
      </div>

      <div className="admin-card-box">
        <h3>Feature &amp; Game Toggles</h3>
        <label className="admin-checkbox-row">
          <input
            type="checkbox"
            checked={arcade.enabled}
            onChange={(e) => onChange({ ...arcade, enabled: e.target.checked })}
          />
          <span>Enable GK Arcade Section</span>
        </label>
        <label className="admin-checkbox-row">
          <input
            type="checkbox"
            checked={arcade.multiplayerEnabled}
            onChange={(e) => onChange({ ...arcade, multiplayerEnabled: e.target.checked })}
          />
          <span>Enable Online Multiplayer &amp; Presence</span>
        </label>
        <label className="admin-checkbox-row">
          <input
            type="checkbox"
            checked={arcade.games.tictactoe}
            onChange={(e) =>
              onChange({ ...arcade, games: { ...arcade.games, tictactoe: e.target.checked } })
            }
          />
          <span>Enable Tic-Tac-Toe</span>
        </label>
        <label className="admin-checkbox-row">
          <input
            type="checkbox"
            checked={arcade.games.connect4}
            onChange={(e) =>
              onChange({ ...arcade, games: { ...arcade.games, connect4: e.target.checked } })
            }
          />
          <span>Enable Connect Four</span>
        </label>
      </div>

      <div className="admin-card-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Aggregate Server Statistics &amp; Active Rooms</h3>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadData()}
            disabled={loading || !isSupabaseConfigured}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <p className="admin-muted">
            Connect Supabase and run <code>supabase/arcade_schema.sql</code> to view live multiplayer
            rooms and server match totals.
          </p>
        ) : (
          <>
            <p className="admin-muted">
              Total Matches: <strong>{summary.totalMatches}</strong> · Tic-Tac-Toe:{' '}
              <strong>{summary.tttMatches}</strong> · Connect Four:{' '}
              <strong>{summary.c4Matches}</strong> · Matches vs Gokul:{' '}
              <strong>{summary.gokulMatches}</strong>
            </p>

            {rooms.length === 0 ? (
              <p className="admin-muted">No active rooms right now.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.6rem 0.75rem',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span>
                      <code>{r.code}</code> · {r.game} · {r.status} · Host: {r.host_name}
                      {r.guest_name ? ` vs ${r.guest_name}` : ''}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void handleCloseRoom(r.id)}
                    >
                      <Trash2 size={14} /> Close
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

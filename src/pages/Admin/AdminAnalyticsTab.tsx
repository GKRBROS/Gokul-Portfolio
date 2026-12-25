import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { AnalyticsEvent } from '../../types/portfolio';
import { fetchAnalyticsEvents } from '../../services/analytics/tracker';

interface AdminAnalyticsTabProps {
  ga4MeasurementId: string;
}

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({ ga4MeasurementId }) => {
  const [range, setRange] = useState<'7' | '30' | '90' | 'custom'>('30');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const days = range === '7' ? 7 : range === '90' ? 90 : range === 'custom' ? 365 : 30;
    fetchAnalyticsEvents(days).then((data) => {
      setEvents(data);
      setLoading(false);
    });
  }, [range]);

  const filtered = useMemo(() => {
    if (range !== 'custom' || (!customStart && !customEnd)) return events;
    return events.filter((e) => {
      const d = e.created_at.slice(0, 10);
      if (customStart && d < customStart) return false;
      if (customEnd && d > customEnd) return false;
      return true;
    });
  }, [events, range, customStart, customEnd]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((e) => {
      map[e.event_type] = (map[e.event_type] || 0) + 1;
    });
    return map;
  }, [filtered]);

  const topProjects = useMemo(() => {
    const map: Record<string, number> = {};
    filtered
      .filter((e) => e.event_type === 'project_view' && e.target)
      .forEach((e) => {
        map[e.target!] = (map[e.target!] || 0) + 1;
      });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [filtered]);

  const dailyActivity = useMemo(() => {
    const map: Record<string, { views: number; interactions: number }> = {};
    filtered.forEach((e) => {
      const day = e.created_at.slice(0, 10);
      if (!map[day]) map[day] = { views: 0, interactions: 0 };
      if (e.event_type === 'page_view') map[day].views += 1;
      else map[day].interactions += 1;
    });
    return Object.entries(map)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 10);
  }, [filtered]);

  const resumeClicks = counts.resume_click || 0;
  const resumeSuccess = counts.resume_download_success || 0;
  const resumeRate = resumeClicks > 0 ? Math.round((resumeSuccess / resumeClicks) * 100) : 0;

  const exportCsv = () => {
    const rows = [
      ['id', 'event_type', 'target', 'created_at'],
      ...filtered.map((e) => [e.id, e.event_type, e.target || '', e.created_at]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-analytics-${range}d.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="admin-panel-stack">
      <div className="admin-panel-head">
        <div>
          <h2>Structured Analytics &amp; Conversions</h2>
          <p className="admin-muted">
            Privacy-respecting aggregate event tracking (no IP addresses, no PII, no chatbot or
            contact message contents).
          </p>
        </div>
        <button className="btn btn-secondary" onClick={exportCsv}>
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="admin-notice">
        GTM Container: <strong>GTM-5P2LL5J9</strong> (Consent Mode v2 active) ·{' '}
        {ga4MeasurementId ? (
          <span>
            GA4 ID: <strong>{ga4MeasurementId}</strong>
          </span>
        ) : (
          <span>Optional direct GA4 ID not set (managed via GTM).</span>
        )}
      </div>

      <div className="admin-range-row">
        {(['7', '30', '90', 'custom'] as const).map((r) => (
          <button
            key={r}
            className={`projects-filter-btn ${range === r ? 'is-active' : ''}`}
            onClick={() => setRange(r)}
          >
            {r === 'custom' ? 'Custom Range' : `Last ${r} Days`}
          </button>
        ))}
        {range === 'custom' && (
          <div className="admin-custom-dates">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
            <span>to</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </div>
        )}
      </div>

      {loading ? (
        <p className="admin-muted">Loading aggregate analytics...</p>
      ) : (
        <>
          <div className="admin-card-box">
            <h3>1. Traffic &amp; Feature Engagement</h3>
            <div className="admin-kpi-grid">
              <div className="admin-kpi-card">
                <span>Page Views</span>
                <strong>{counts.page_view || 0}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>Project Case Study Views</span>
                <strong>{counts.project_view || 0}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>CMD Palette Uses</span>
                <strong>{counts.cmd_usage || 0}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>AI Assistant Queries</span>
                <strong>{counts.chatbot_interaction || 0}</strong>
              </div>
            </div>
          </div>

          <div className="admin-card-box">
            <h3>2. Conversions &amp; Outbound Channels</h3>
            <div className="admin-kpi-grid">
              <div className="admin-kpi-card">
                <span>Verified Resume Downloads</span>
                <strong>{resumeSuccess}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>Resume Delivery Rate</span>
                <strong>{resumeRate}%</strong>
              </div>
              <div className="admin-kpi-card">
                <span>GitHub Clicks</span>
                <strong>{counts.github_click || 0}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>LinkedIn Clicks</span>
                <strong>{counts.linkedin_click || 0}</strong>
              </div>
              <div className="admin-kpi-card">
                <span>Contact Interactions</span>
                <strong>{counts.contact_click || 0}</strong>
              </div>
            </div>
          </div>

          <div className="admin-row-2">
            <div className="admin-card-box">
              <h3>3. Most Visited Projects</h3>
              {topProjects.length === 0 ? (
                <p className="admin-muted">No project views recorded in this period yet.</p>
              ) : (
                <div className="admin-bar-list">
                  {topProjects.map(([name, count]) => (
                    <div key={name} className="admin-bar-row">
                      <span>{name}</span>
                      <div className="admin-bar-track">
                        <div
                          className="admin-bar-fill"
                          style={{
                            width: `${Math.min(100, (count / (topProjects[0][1] || 1)) * 100)}%`,
                          }}
                        />
                      </div>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-card-box">
              <h3>4. Daily Activity Breakdown</h3>
              {dailyActivity.length === 0 ? (
                <p className="admin-muted">No daily activity recorded yet.</p>
              ) : (
                <div className="admin-bar-list">
                  {dailyActivity.map(([day, stats]) => (
                    <div key={day} className="admin-bar-row">
                      <span>{day}</span>
                      <span className="admin-muted">{stats.views} views</span>
                      <strong>{stats.interactions} events</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

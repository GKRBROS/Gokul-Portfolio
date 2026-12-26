import React, { useEffect, useState } from 'react';
import { ExternalLink, GitFork, Github, Star, Users } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  fetchGitHubProfileData,
  GitHubRepo,
  GitHubUser,
} from '../../services/github/githubApi';
import { trackEvent } from '../../services/analytics/tracker';
import { Reveal } from '../common/MotionPrimitives';
import './GitHubSection.css';

export const GitHubSection: React.FC = () => {
  const { profile } = usePortfolio();
  const target = profile.githubUrl || profile.githubUsername;
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) {
      setUser(null);
      setRepos([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchGitHubProfileData(target).then((res) => {
      if (cancelled) return;
      setUser(res.user);
      setRepos(res.repos);
      setError(res.error || null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [target]);

  return (
    <section id="github" className="section">
      <div className="container">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="section-eyebrow">
                <Github size={14} /> Open Source &amp; Repositories
              </span>
              <h2 className="section-title">GitHub Activity &amp; Code</h2>
            </div>
            <p className="section-subtitle" style={{ marginTop: 0 }}>
              Public repositories, language breakdown, and recent engineering updates via the GitHub
              public API.
            </p>
          </div>
        </Reveal>

        {!target ? (
          <div className="glass-card github-empty-card">
            <Github size={34} className="github-empty-icon" />
            <div>
              <h3>GitHub Profile Pending Configuration</h3>
              <p>
                The GitHub profile URL can be configured anytime in{' '}
                <strong>Admin Dashboard → GitHub Settings</strong>. Once set, public repositories,
                stars, forks, and language metadata will load automatically here.
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="glass-card github-empty-card">
            <p>Loading public GitHub repositories...</p>
          </div>
        ) : error ? (
          <div className="glass-card github-empty-card">
            <p>{error}</p>
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Visit GitHub Profile <ExternalLink size={15} />
              </a>
            )}
          </div>
        ) : (
          <div className="github-content">
            {user && (
              <div className="glass-card github-profile-bar">
                <div className="github-profile-info">
                  <img src={user.avatar_url} alt={user.login} className="github-avatar" />
                  <div>
                    <h3>{user.name || user.login}</h3>
                    <p>@{user.login}</p>
                    {user.bio && <p className="github-bio">{user.bio}</p>}
                  </div>
                </div>
                <div className="github-stats">
                  <span className="badge">{user.public_repos} Public Repos</span>
                  <span className="badge">
                    <Users size={12} /> {user.followers} Followers
                  </span>
                  <a
                    href={user.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    onClick={() => void trackEvent('github_click', 'github_profile_bar')}
                  >
                    View Profile <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            )}

            <div className="github-repos-grid">
              {repos.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-card github-repo-card"
                  onClick={() => void trackEvent('github_click', repo.name)}
                >
                  <div className="github-repo-card__head">
                    <h4>{repo.name}</h4>
                    <ExternalLink size={14} />
                  </div>
                  <p className="github-repo-card__desc">
                    {repo.description || 'No description provided.'}
                  </p>
                  <div className="github-repo-card__meta">
                    {repo.language && <span className="badge">{repo.language}</span>}
                    <span className="github-repo-stat">
                      <Star size={13} /> {repo.stargazers_count}
                    </span>
                    <span className="github-repo-stat">
                      <GitFork size={13} /> {repo.forks_count}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  location: string | null;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  topics?: string[];
  fork: boolean;
}

interface GitHubCache {
  username: string;
  fetchedAt: number;
  user: GitHubUser | null;
  repos: GitHubRepo[];
}

const CACHE_KEY = 'gk_github_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes

export function extractGitHubUsername(urlOrUsername: string): string {
  const trimmed = urlOrUsername.trim();
  if (!trimmed) return '';
  if (!trimmed.includes('/')) return trimmed.replace(/^@/, '');
  try {
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts[0] || '';
  } catch {
    return '';
  }
}

export async function fetchGitHubProfileData(
  urlOrUsername: string
): Promise<{ user: GitHubUser | null; repos: GitHubRepo[]; error?: string; rateLimited?: boolean }> {
  const username = extractGitHubUsername(urlOrUsername);
  if (!username) {
    return { user: null, repos: [] };
  }

  // Check cache first to respect GitHub public API rate limits
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached: GitHubCache = JSON.parse(raw);
      if (cached.username === username && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        return { user: cached.user, repos: cached.repos };
      }
    }
  } catch {
    // ignore cache error
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`
      ),
    ]);

    if (userRes.status === 403 || reposRes.status === 403) {
      return {
        user: null,
        repos: [],
        rateLimited: true,
        error: 'GitHub public API rate limit reached. Please try again later.',
      };
    }

    if (!userRes.ok) {
      return {
        user: null,
        repos: [],
        error: `Could not load GitHub profile "${username}" (HTTP ${userRes.status}).`,
      };
    }

    const user: GitHubUser = await userRes.json();
    const reposData: GitHubRepo[] = reposRes.ok ? await reposRes.json() : [];
    const repos = reposData.filter((r) => !r.fork).slice(0, 6);

    try {
      const cache: GitHubCache = { username, fetchedAt: Date.now(), user, repos };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // ignore
    }

    return { user, repos };
  } catch {
    return {
      user: null,
      repos: [],
      error: 'Unable to reach GitHub API right now.',
    };
  }
}

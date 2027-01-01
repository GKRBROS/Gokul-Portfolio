import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  FileText,
  FolderGit2,
  Gamepad2,
  Github,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Palette,
  Plus,
  Save,
  Send,
  Settings2,
  ShieldAlert,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePortfolio, PortfolioState } from '../../context/PortfolioContext';
import { useTheme } from '../../context/ThemeContext';
import { supabase, isSupabaseConfigured } from '../../services/supabase/client';
import {
  certToDb,
  eduToDb,
  expToDb,
  projectToDb,
  skillToDb,
} from '../../services/supabase/cmsSync';
import { askPortfolioAssistant } from '../../services/ai/portfolioAssistant';
import { extractGitHubUsername } from '../../services/github/githubApi';
import { withAssetVersion } from '../../utils/cacheBuster';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminArcadeTab } from './AdminArcadeTab';
import {
  ExperienceItem,
  ProjectItem,
  EducationItem,
  CertificationItem,
  SkillCategory,
  ThemeId,
  BackgroundMode,
  HomepageSectionId,
} from '../../types/portfolio';
import './AdminPage.css';

type AdminTab =
  | 'overview'
  | 'global'
  | 'profile'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'certifications'
  | 'github'
  | 'resume'
  | 'analytics'
  | 'seo'
  | 'appearance'
  | 'ai'
  | 'arcade'
  | 'contact';

const NAV_TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
  { id: 'global', label: 'Global & Layout', icon: <Settings2 size={16} /> },
  { id: 'profile', label: 'Profile & Hero', icon: <User size={16} /> },
  { id: 'about', label: 'About Me', icon: <FileText size={16} /> },
  { id: 'experience', label: 'Experience', icon: <Briefcase size={16} /> },
  { id: 'projects', label: 'Projects', icon: <FolderGit2 size={16} /> },
  { id: 'skills', label: 'Skills', icon: <Wrench size={16} /> },
  { id: 'education', label: 'Education', icon: <GraduationCap size={16} /> },
  { id: 'certifications', label: 'Certifications', icon: <Award size={16} /> },
  { id: 'github', label: 'GitHub Settings', icon: <Github size={16} /> },
  { id: 'resume', label: 'Resume Management', icon: <FileText size={16} /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={16} /> },
  { id: 'seo', label: 'SEO & GTM', icon: <Globe size={16} /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette size={16} /> },
  { id: 'ai', label: 'AI Assistant', icon: <Bot size={16} /> },
  { id: 'arcade', label: 'GK Arcade', icon: <Gamepad2 size={16} /> },
  { id: 'contact', label: 'Contact Settings', icon: <Mail size={16} /> },
];

function moveItem<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const [item] = copy.splice(idx, 1);
  copy.splice(target, 0, item);
  return copy;
}

export const AdminPage: React.FC = () => {
  const portfolio = usePortfolio();
  const { appearance, setTheme, setBackground, setEffectsEnabled, setAnimationsEnabled, setThreeDEnabled } =
    useTheme();
  const navigate = useNavigate();

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [draft, setDraftState] = useState<PortfolioState>(() => ({
    profile: portfolio.profile,
    experiences: portfolio.experiences,
    projects: portfolio.projects,
    skillCategories: portfolio.skillCategories,
    languages: portfolio.languages,
    education: portfolio.education,
    certifications: portfolio.certifications,
  }));
  const hasEditedRef = React.useRef(false);
  const setDraft: React.Dispatch<React.SetStateAction<PortfolioState>> = (updater) => {
    hasEditedRef.current = true;
    setDraftState(updater);
  };

  // Sync draft once Supabase finishes loading published data if user hasn't edited yet
  useEffect(() => {
    if (portfolio.loading || hasEditedRef.current) return;
    setDraftState({
      profile: portfolio.profile,
      experiences: portfolio.experiences,
      projects: portfolio.projects,
      skillCategories: portfolio.skillCategories,
      languages: portfolio.languages,
      education: portfolio.education,
      certifications: portfolio.certifications,
    });
  }, [
    portfolio.loading,
    portfolio.profile,
    portfolio.experiences,
    portfolio.projects,
    portfolio.skillCategories,
    portfolio.languages,
    portfolio.education,
    portfolio.certifications,
  ]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [aiTestQuery, setAiTestQuery] = useState('');
  const [aiTestReply, setAiTestReply] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user?.email ?? null);
      setAuthChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user?.email ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    if (error) {
      setAuthError(error.message);
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSessionEmail(null);
    navigate('/');
  };

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const confirmDelete = (label: string) =>
    window.confirm(`Are you sure you want to delete "${label}"? This will take effect on publish.`);

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('portfolio_profile').upsert({
          id: 'draft',
          data: draft.profile,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
      localStorage.setItem('gk_admin_draft_v2', JSON.stringify(draft));
      notify('Draft saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      const version = Date.now().toString(36);
      const versionedProfile = {
        ...draft.profile,
        contentVersion: version,
        avatarUrl: withAssetVersion(draft.profile.avatarUrl, version),
        resumeUrl: withAssetVersion(draft.profile.resumeUrl, version),
        resumeUrlDe: draft.profile.resumeUrlDe
          ? withAssetVersion(draft.profile.resumeUrlDe, version)
          : draft.profile.resumeUrlDe,
        heroModel: {
          ...draft.profile.heroModel,
          modelUrl: withAssetVersion(draft.profile.heroModel.modelUrl, version),
        },
      };
      const nextDraft = { ...draft, profile: versionedProfile };

      if (isSupabaseConfigured && supabase) {
        const { error: pErr } = await supabase.from('portfolio_profile').upsert({
          id: 'published',
          data: versionedProfile,
          updated_at: new Date().toISOString(),
        });
        if (pErr) throw pErr;

        if (draft.experiences.length) {
          const { error } = await supabase
            .from('experiences')
            .upsert(draft.experiences.map((e, i) => expToDb({ ...e, sortOrder: i + 1 })));
          if (error) throw error;
        }
        if (draft.projects.length) {
          const { error } = await supabase
            .from('projects')
            .upsert(draft.projects.map((p, i) => projectToDb({ ...p, sortOrder: i + 1 })));
          if (error) throw error;
        }
        if (draft.skillCategories.length) {
          const { error } = await supabase
            .from('skill_categories')
            .upsert(draft.skillCategories.map((s, i) => skillToDb({ ...s, sortOrder: i + 1 })));
          if (error) throw error;
        }
        if (draft.education.length) {
          const { error } = await supabase
            .from('education')
            .upsert(draft.education.map((ed, i) => eduToDb({ ...ed, sortOrder: i + 1 })));
          if (error) throw error;
        }
        if (draft.certifications.length) {
          const { error } = await supabase
            .from('certifications')
            .upsert(draft.certifications.map((c, i) => certToDb({ ...c, sortOrder: i + 1 })));
          if (error) throw error;
        }
      }
      hasEditedRef.current = false;
      setDraftState(nextDraft);
      portfolio.updateLocalPublished(nextDraft);
      await portfolio.refreshPortfolio();
      notify('All changes published & asset caches refreshed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (file: File, folder: string): Promise<string | null> => {
    if (!isSupabaseConfigured || !supabase) {
      notify('Supabase Storage is required for file uploads.');
      return null;
    }
    const path = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('portfolio-assets').upload(path, file, {
      upsert: true,
    });
    if (error) {
      notify(`Upload failed: ${error.message}`);
      return null;
    }
    const { data } = supabase.storage.from('portfolio-assets').getPublicUrl(path);
    return data.publicUrl;
  };

  if (authChecking) {
    return (
      <main className="admin-auth-page container">
        <div className="glass-card admin-auth-card">
          <p>Verifying admin session...</p>
        </div>
      </main>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-auth-page container">
        <div className="glass-card admin-auth-card">
          <ShieldAlert size={32} className="admin-warn-icon" />
          <h1>Admin Authentication Not Configured</h1>
          <p>
            To protect your portfolio, the Admin Dashboard requires <strong>Supabase Auth</strong>{' '}
            and PostgreSQL Row-Level Security (no hardcoded passwords or public registration).
          </p>
          <ol className="admin-setup-steps">
            <li>Create a free Supabase project and run <code>supabase/schema.sql</code>.</li>
            <li>Disable public signups in Supabase Auth and create your admin user.</li>
            <li>
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your
              environment.
            </li>
          </ol>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Return to Portfolio
          </button>
        </div>
      </main>
    );
  }

  if (!sessionEmail) {
    return (
      <main className="admin-auth-page container">
        <form className="glass-card admin-auth-card" onSubmit={handleLogin}>
          <h1>Admin Login</h1>
          <p className="admin-muted">Sign in with your authorized Supabase Admin account.</p>
          {authError && <div className="admin-error">{authError}</div>}
          <div className="admin-field">
            <label htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Sign In
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <strong>Portfolio CMS</strong>
          <span>{sessionEmail}</span>
        </div>
        <nav className="admin-nav">
          {NAV_TABS.map((t) => (
            <button
              key={t.id}
              className={`admin-nav-btn ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
          <button className="admin-nav-btn admin-nav-btn--logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div className="admin-topbar__actions">
            <button className="btn btn-secondary" onClick={handleSaveDraft} disabled={saving}>
              <Save size={15} /> Save Draft
            </button>
            <button className="btn btn-primary" onClick={handlePublish} disabled={saving}>
              <Send size={15} /> Publish Changes
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/')}>
              Preview Public Site
            </button>
          </div>
          {statusMessage && (
            <span className="admin-status-pill" role="status">
              <CheckCircle2 size={14} /> {statusMessage}
            </span>
          )}
        </div>

        <div className="admin-content glass-card">
          {activeTab === 'overview' && (
            <div className="admin-panel-stack">
              <h2>Dashboard Overview</h2>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-card">
                  <span>Published Projects</span>
                  <strong>{draft.projects.filter((p) => p.published).length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Experience Entries</span>
                  <strong>{draft.experiences.length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Skill Categories</span>
                  <strong>{draft.skillCategories.length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Education Entries</span>
                  <strong>{draft.education.length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Certifications</span>
                  <strong>{draft.certifications.length}</strong>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'global' && (
            <div className="admin-panel-stack">
              <h2>Global Settings, Navigation &amp; Section Order</h2>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Brand Name</label>
                  <input
                    value={draft.profile.brandName}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, brandName: e.target.value } })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Logo Monogram (2–3 chars)</label>
                  <input
                    value={draft.profile.logoText}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, logoText: e.target.value } })
                    }
                  />
                </div>
              </div>
              <div className="admin-field">
                <label>Global Announcement / Availability Banner (leave empty to hide)</label>
                <input
                  value={draft.profile.announcementBanner || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, announcementBanner: e.target.value },
                    })
                  }
                />
              </div>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Footer Subtitle</label>
                  <input
                    value={draft.profile.footerText}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, footerText: e.target.value } })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Copyright Text</label>
                  <input
                    value={draft.profile.copyrightText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, copyrightText: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="admin-card-box">
                <h3>Navigation Labels &amp; Visibility</h3>
                {draft.profile.navItems.map((nav, idx) => (
                  <div key={nav.id} className="admin-row-2" style={{ alignItems: 'center' }}>
                    <input
                      value={nav.label}
                      onChange={(e) => {
                        const list = [...draft.profile.navItems];
                        list[idx] = { ...nav, label: e.target.value };
                        setDraft({ ...draft, profile: { ...draft.profile, navItems: list } });
                      }}
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={nav.visible}
                        onChange={(e) => {
                          const list = [...draft.profile.navItems];
                          list[idx] = { ...nav, visible: e.target.checked };
                          setDraft({ ...draft, profile: { ...draft.profile, navItems: list } });
                        }}
                      />{' '}
                      Visible ({nav.href})
                    </label>
                  </div>
                ))}
              </div>

              <div className="admin-card-box">
                <h3>Homepage Section Order &amp; Visibility</h3>
                {draft.profile.sectionOrder.map((sec: HomepageSectionId, idx) => {
                  const isHidden = draft.profile.hiddenSections.includes(sec);
                  return (
                    <div key={sec} className="admin-inline-checks" style={{ justifyContent: 'space-between' }}>
                      <strong style={{ textTransform: 'capitalize' }}>{sec}</strong>
                      <div className="admin-inline-checks">
                        <label>
                          <input
                            type="checkbox"
                            checked={!isHidden}
                            onChange={(e) => {
                              const nextHidden = e.target.checked
                                ? draft.profile.hiddenSections.filter((s) => s !== sec)
                                : [...draft.profile.hiddenSections, sec];
                              setDraft({
                                ...draft,
                                profile: { ...draft.profile, hiddenSections: nextHidden },
                              });
                            }}
                          />{' '}
                          Visible
                        </label>
                        <button
                          className="btn btn-secondary"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              profile: {
                                ...draft.profile,
                                sectionOrder: moveItem(draft.profile.sectionOrder, idx, -1),
                              },
                            })
                          }
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              profile: {
                                ...draft.profile,
                                sectionOrder: moveItem(draft.profile.sectionOrder, idx, 1),
                              },
                            })
                          }
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="admin-card-box">
                <h3>Editorial Footer Settings</h3>
                <div className="admin-field">
                  <label>Closing Headline</label>
                  <input
                    value={draft.profile.footerConfig?.headline ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          footerConfig: {
                            headline: e.target.value,
                            description: draft.profile.footerConfig?.description ?? '',
                            ctaLabel: draft.profile.footerConfig?.ctaLabel ?? "LET'S TALK",
                            ctaUrl: draft.profile.footerConfig?.ctaUrl ?? '#contact',
                            availabilityText:
                              draft.profile.footerConfig?.availabilityText ?? '',
                            showAvailability:
                              draft.profile.footerConfig?.showAvailability ?? true,
                            showNavigation:
                              draft.profile.footerConfig?.showNavigation ?? true,
                            showCopyright:
                              draft.profile.footerConfig?.showCopyright ?? true,
                            surfaceStyle:
                              draft.profile.footerConfig?.surfaceStyle ?? 'default',
                            creditText: draft.profile.footerConfig?.creditText ?? '',
                          },
                        },
                      })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Closing Description</label>
                  <textarea
                    rows={2}
                    value={draft.profile.footerConfig?.description ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          footerConfig: {
                            ...(draft.profile.footerConfig ?? {
                              headline: '',
                              description: '',
                              ctaLabel: "LET'S TALK",
                              ctaUrl: '#contact',
                              availabilityText: '',
                              showAvailability: true,
                              showNavigation: true,
                              showCopyright: true,
                              surfaceStyle: 'default' as const,
                            }),
                            description: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label>CTA Label</label>
                    <input
                      value={draft.profile.footerConfig?.ctaLabel ?? "LET'S TALK"}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              ctaLabel: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>CTA Destination (#contact or mailto:...)</label>
                    <input
                      value={draft.profile.footerConfig?.ctaUrl ?? '#contact'}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              ctaUrl: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label>Availability Indicator Text</label>
                    <input
                      value={draft.profile.footerConfig?.availabilityText ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              availabilityText: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Footer Surface Style</label>
                    <select
                      value={draft.profile.footerConfig?.surfaceStyle ?? 'default'}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              surfaceStyle: e.target.value as 'default' | 'elevated' | 'contrast',
                            },
                          },
                        })
                      }
                    >
                      <option value="default">Default (Secondary)</option>
                      <option value="elevated">Elevated (Surface)</option>
                      <option value="contrast">Contrast (Primary)</option>
                    </select>
                  </div>
                </div>
                <div className="admin-inline-checks">
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.profile.footerConfig?.showAvailability ?? true}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              showAvailability: e.target.checked,
                            },
                          },
                        })
                      }
                    />{' '}
                    Show Availability Indicator
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.profile.footerConfig?.showNavigation ?? true}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              showNavigation: e.target.checked,
                            },
                          },
                        })
                      }
                    />{' '}
                    Show Footer Navigation
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.profile.footerConfig?.showCopyright ?? true}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            footerConfig: {
                              ...(draft.profile.footerConfig ?? {
                                headline: '',
                                description: '',
                                ctaLabel: "LET'S TALK",
                                ctaUrl: '#contact',
                                availabilityText: '',
                                showAvailability: true,
                                showNavigation: true,
                                showCopyright: true,
                                surfaceStyle: 'default' as const,
                              }),
                              showCopyright: e.target.checked,
                            },
                          },
                        })
                      }
                    />{' '}
                    Show Copyright Bar
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="admin-panel-stack">
              <h2>Personal Profile &amp; Hero</h2>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Full Name</label>
                  <input
                    value={draft.profile.fullName}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, fullName: e.target.value } })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Location Description (Privacy-Safe)</label>
                  <input
                    value={draft.profile.location}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, location: e.target.value } })
                    }
                  />
                </div>
              </div>
              <div className="admin-field">
                <label>Headline Lines (one per line for animated entrance)</label>
                <textarea
                  rows={3}
                  value={draft.profile.headlineLines.join('\n')}
                  onChange={(e) => {
                    const lines = e.target.value.split('\n');
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        headlineLines: lines,
                        headline: lines.join(' '),
                      },
                    });
                  }}
                />
              </div>
              <div className="admin-field">
                <label>Subheadline / Hero Introduction</label>
                <textarea
                  rows={3}
                  value={draft.profile.subheadline}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, subheadline: e.target.value },
                    })
                  }
                />
              </div>
              <div className="admin-field">
                <label>Animated Roles (comma-separated)</label>
                <input
                  value={draft.profile.roles.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        roles: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                />
              </div>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Primary CTA Button Label</label>
                  <input
                    value={draft.profile.primaryCtaLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, primaryCtaLabel: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Primary CTA URL</label>
                  <input
                    value={draft.profile.primaryCtaUrl}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, primaryCtaUrl: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="admin-card-box">
                <h3>Profile Portrait (Transparent Cutout)</h3>
                {draft.profile.avatarUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <img
                      src={draft.profile.avatarUrl}
                      alt="Current profile portrait"
                      style={{
                        height: 110,
                        width: 'auto',
                        objectFit: 'contain',
                        border: '1px solid var(--border-subtle)',
                        padding: 4,
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            avatarUrl: '/images/gokul-profile-cutout.png',
                            avatarScale: 1,
                            avatarOffsetX: 0,
                            avatarOffsetY: 0,
                          },
                        })
                      }
                    >
                      Restore Default Portrait
                    </button>
                  </div>
                )}
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label>Upload Replacement Portrait (PNG/WebP)</label>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await handleFileUpload(file, 'profile');
                        if (url) {
                          setDraft({ ...draft, profile: { ...draft.profile, avatarUrl: url } });
                          notify('Profile image uploaded.');
                        }
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Portrait Scale ({draft.profile.avatarScale ?? 1})</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.6"
                      max="1.6"
                      value={draft.profile.avatarScale ?? 1}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            avatarScale: Number(e.target.value) || 1,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Horizontal Offset X (px)</label>
                    <input
                      type="number"
                      step="4"
                      value={draft.profile.avatarOffsetX ?? 0}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            avatarOffsetX: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Vertical Offset Y (px)</label>
                    <input
                      type="number"
                      step="4"
                      value={draft.profile.avatarOffsetY ?? 0}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            avatarOffsetY: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="admin-panel-stack">
              <h2>About Me</h2>
              <div className="admin-field">
                <label>About Heading</label>
                <input
                  value={draft.profile.aboutHeading}
                  onChange={(e) =>
                    setDraft({ ...draft, profile: { ...draft.profile, aboutHeading: e.target.value } })
                  }
                />
              </div>
              <div className="admin-field">
                <label>Full Biography / Introduction</label>
                <textarea
                  rows={4}
                  value={draft.profile.aboutIntro}
                  onChange={(e) =>
                    setDraft({ ...draft, profile: { ...draft.profile, aboutIntro: e.target.value } })
                  }
                />
              </div>
              <div className="admin-field">
                <label>Interests (comma-separated)</label>
                <input
                  value={draft.profile.interests.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        interests: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                />
              </div>
              <div className="admin-card-box">
                <div className="admin-panel-head">
                  <h3>Statistics &amp; Highlights</h3>
                  <button
                    className="btn btn-secondary"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          aboutStats: [
                            ...draft.profile.aboutStats,
                            { id: `stat-${Date.now()}`, label: 'Metric', value: '100%' },
                          ],
                        },
                      })
                    }
                  >
                    <Plus size={14} /> Add Stat
                  </button>
                </div>
                {draft.profile.aboutStats.map((st, idx) => (
                  <div key={st.id} className="admin-row-2">
                    <input
                      value={st.value}
                      onChange={(e) => {
                        const list = [...draft.profile.aboutStats];
                        list[idx] = { ...st, value: e.target.value };
                        setDraft({ ...draft, profile: { ...draft.profile, aboutStats: list } });
                      }}
                    />
                    <input
                      value={st.label}
                      onChange={(e) => {
                        const list = [...draft.profile.aboutStats];
                        list[idx] = { ...st, label: e.target.value };
                        setDraft({ ...draft, profile: { ...draft.profile, aboutStats: list } });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="admin-panel-stack">
              <div className="admin-panel-head">
                <h2>Experience</h2>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const next: ExperienceItem = {
                      id: `exp-${Date.now()}`,
                      company: 'New Company',
                      role: 'AI/ML Role',
                      location: 'City',
                      duration: 'Month Year – Month Year',
                      responsibilities: ['Key responsibility'],
                      technologies: [],
                      sortOrder: 0,
                      published: true,
                    };
                    setDraft({ ...draft, experiences: [next, ...draft.experiences] });
                  }}
                >
                  <Plus size={15} /> Add Experience
                </button>
              </div>
              {draft.experiences.map((exp, idx) => (
                <div key={exp.id} className="admin-card-box">
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Company</label>
                      <input
                        value={exp.company}
                        onChange={(e) => {
                          const list = [...draft.experiences];
                          list[idx] = { ...exp, company: e.target.value };
                          setDraft({ ...draft, experiences: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Role</label>
                      <input
                        value={exp.role}
                        onChange={(e) => {
                          const list = [...draft.experiences];
                          list[idx] = { ...exp, role: e.target.value };
                          setDraft({ ...draft, experiences: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Duration</label>
                      <input
                        value={exp.duration}
                        onChange={(e) => {
                          const list = [...draft.experiences];
                          list[idx] = { ...exp, duration: e.target.value };
                          setDraft({ ...draft, experiences: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Location</label>
                      <input
                        value={exp.location}
                        onChange={(e) => {
                          const list = [...draft.experiences];
                          list[idx] = { ...exp, location: e.target.value };
                          setDraft({ ...draft, experiences: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Responsibilities (one per line)</label>
                    <textarea
                      rows={3}
                      value={exp.responsibilities.join('\n')}
                      onChange={(e) => {
                        const list = [...draft.experiences];
                        list[idx] = {
                          ...exp,
                          responsibilities: e.target.value.split('\n').filter(Boolean),
                        };
                        setDraft({ ...draft, experiences: list });
                      }}
                    />
                  </div>
                  <div className="admin-inline-checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={exp.published}
                        onChange={(e) => {
                          const list = [...draft.experiences];
                          list[idx] = { ...exp, published: e.target.checked };
                          setDraft({ ...draft, experiences: list });
                        }}
                      />{' '}
                      Visible
                    </label>
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({ ...draft, experiences: moveItem(draft.experiences, idx, -1) })
                      }
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({ ...draft, experiences: moveItem(draft.experiences, idx, 1) })
                      }
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (!confirmDelete(exp.company)) return;
                        setDraft({
                          ...draft,
                          experiences: draft.experiences.filter((x) => x.id !== exp.id),
                        });
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="admin-panel-stack">
              <div className="admin-panel-head">
                <h2>Projects &amp; Case Studies</h2>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const next: ProjectItem = {
                      id: `proj-${Date.now()}`,
                      slug: `project-${Date.now()}`,
                      title: 'New AI Project',
                      date: '2026',
                      category: 'Machine Learning',
                      shortDescription: 'Describe the project.',
                      technologies: ['Python'],
                      featured: false,
                      published: false,
                      sortOrder: 0,
                    };
                    setDraft({ ...draft, projects: [next, ...draft.projects] });
                  }}
                >
                  <Plus size={15} /> Create Project
                </button>
              </div>

              {draft.projects.map((proj, idx) => (
                <div key={proj.id} className="admin-card-box">
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Title</label>
                      <input
                        value={proj.title}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, title: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Slug</label>
                      <input
                        value={proj.slug}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, slug: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Category</label>
                      <input
                        value={proj.category}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, category: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Date</label>
                      <input
                        value={proj.date}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, date: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>GitHub Repository URL</label>
                      <input
                        value={proj.githubUrl || ''}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, githubUrl: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Live Demo URL</label>
                      <input
                        value={proj.liveDemoUrl || ''}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, liveDemoUrl: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Short Description</label>
                    <textarea
                      rows={2}
                      value={proj.shortDescription}
                      onChange={(e) => {
                        const list = [...draft.projects];
                        list[idx] = { ...proj, shortDescription: e.target.value };
                        setDraft({ ...draft, projects: list });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Technologies (comma-separated)</label>
                    <input
                      value={proj.technologies.join(', ')}
                      onChange={(e) => {
                        const list = [...draft.projects];
                        list[idx] = {
                          ...proj,
                          technologies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        };
                        setDraft({ ...draft, projects: list });
                      }}
                    />
                  </div>
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Problem Statement</label>
                      <textarea
                        rows={2}
                        value={proj.problemStatement || ''}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, problemStatement: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>System Architecture</label>
                      <textarea
                        rows={2}
                        value={proj.systemArchitecture || ''}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, systemArchitecture: e.target.value };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Results &amp; Metrics (one per line)</label>
                      <textarea
                        rows={2}
                        value={(proj.results || []).join('\n')}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, results: e.target.value.split('\n').filter(Boolean) };
                          setDraft({ ...draft, projects: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Upload Thumbnail</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await handleFileUpload(file, 'thumbnails');
                          if (url) {
                            const list = [...draft.projects];
                            list[idx] = { ...proj, thumbnailUrl: url };
                            setDraft({ ...draft, projects: list });
                            notify('Thumbnail uploaded.');
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-inline-checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={proj.published}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, published: e.target.checked };
                          setDraft({ ...draft, projects: list });
                        }}
                      />{' '}
                      Published
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={proj.featured}
                        onChange={(e) => {
                          const list = [...draft.projects];
                          list[idx] = { ...proj, featured: e.target.checked };
                          setDraft({ ...draft, projects: list });
                        }}
                      />{' '}
                      Featured
                    </label>
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({ ...draft, projects: moveItem(draft.projects, idx, -1) })
                      }
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({ ...draft, projects: moveItem(draft.projects, idx, 1) })
                      }
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (!confirmDelete(proj.title)) return;
                        setDraft({
                          ...draft,
                          projects: draft.projects.filter((p) => p.id !== proj.id),
                        });
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="admin-panel-stack">
              <div className="admin-panel-head">
                <h2>Skills Management</h2>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const next: SkillCategory = {
                      id: `cat-${Date.now()}`,
                      name: 'New Category',
                      icon: 'Cpu',
                      skills: ['Skill 1'],
                      sortOrder: draft.skillCategories.length + 1,
                    };
                    setDraft({ ...draft, skillCategories: [...draft.skillCategories, next] });
                  }}
                >
                  <Plus size={15} /> Add Category
                </button>
              </div>
              {draft.skillCategories.map((cat, idx) => (
                <div key={cat.id} className="admin-card-box">
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Category Name</label>
                      <input
                        value={cat.name}
                        onChange={(e) => {
                          const list = [...draft.skillCategories];
                          list[idx] = { ...cat, name: e.target.value };
                          setDraft({ ...draft, skillCategories: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Icon Name (Code2, BrainCircuit, BarChart3, Globe, Cloud, Database, Cpu)</label>
                      <input
                        value={cat.icon}
                        onChange={(e) => {
                          const list = [...draft.skillCategories];
                          list[idx] = { ...cat, icon: e.target.value };
                          setDraft({ ...draft, skillCategories: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Skills (comma-separated)</label>
                    <input
                      value={cat.skills.join(', ')}
                      onChange={(e) => {
                        const list = [...draft.skillCategories];
                        list[idx] = {
                          ...cat,
                          skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        };
                        setDraft({ ...draft, skillCategories: list });
                      }}
                    />
                  </div>
                  <div className="admin-inline-checks">
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          skillCategories: moveItem(draft.skillCategories, idx, -1),
                        })
                      }
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          skillCategories: moveItem(draft.skillCategories, idx, 1),
                        })
                      }
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (!confirmDelete(cat.name)) return;
                        setDraft({
                          ...draft,
                          skillCategories: draft.skillCategories.filter((c) => c.id !== cat.id),
                        });
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'education' && (
            <div className="admin-panel-stack">
              <div className="admin-panel-head">
                <h2>Education</h2>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const next: EducationItem = {
                      id: `edu-${Date.now()}`,
                      institution: 'Institution Name',
                      degree: 'Degree',
                      location: 'Location',
                      duration: 'Duration',
                      sortOrder: draft.education.length + 1,
                      published: true,
                    };
                    setDraft({ ...draft, education: [...draft.education, next] });
                  }}
                >
                  <Plus size={15} /> Add Education
                </button>
              </div>
              {draft.education.map((ed, idx) => (
                <div key={ed.id} className="admin-card-box">
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Institution</label>
                      <input
                        value={ed.institution}
                        onChange={(e) => {
                          const list = [...draft.education];
                          list[idx] = { ...ed, institution: e.target.value };
                          setDraft({ ...draft, education: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Degree</label>
                      <input
                        value={ed.degree}
                        onChange={(e) => {
                          const list = [...draft.education];
                          list[idx] = { ...ed, degree: e.target.value };
                          setDraft({ ...draft, education: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Duration</label>
                      <input
                        value={ed.duration}
                        onChange={(e) => {
                          const list = [...draft.education];
                          list[idx] = { ...ed, duration: e.target.value };
                          setDraft({ ...draft, education: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Grade</label>
                      <input
                        value={ed.grade || ''}
                        onChange={(e) => {
                          const list = [...draft.education];
                          list[idx] = { ...ed, grade: e.target.value };
                          setDraft({ ...draft, education: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Academic Focus / Description</label>
                    <textarea
                      rows={2}
                      value={ed.focus || ''}
                      onChange={(e) => {
                        const list = [...draft.education];
                        list[idx] = { ...ed, focus: e.target.value };
                        setDraft({ ...draft, education: list });
                      }}
                    />
                  </div>
                  <div className="admin-inline-checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={ed.published}
                        onChange={(e) => {
                          const list = [...draft.education];
                          list[idx] = { ...ed, published: e.target.checked };
                          setDraft({ ...draft, education: list });
                        }}
                      />{' '}
                      Visible
                    </label>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (!confirmDelete(ed.institution)) return;
                        setDraft({
                          ...draft,
                          education: draft.education.filter((x) => x.id !== ed.id),
                        });
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'certifications' && (
            <div className="admin-panel-stack">
              <div className="admin-panel-head">
                <h2>Certifications &amp; Achievements</h2>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const next: CertificationItem = {
                      id: `cert-${Date.now()}`,
                      title: 'New Certification',
                      issuer: 'Issuer',
                      date: '2026',
                      published: true,
                      sortOrder: draft.certifications.length + 1,
                    };
                    setDraft({ ...draft, certifications: [...draft.certifications, next] });
                  }}
                >
                  <Plus size={15} /> Add Certification
                </button>
              </div>
              {draft.certifications.length === 0 && (
                <p className="admin-muted">No certifications added yet. Click &ldquo;Add Certification&rdquo; to create one.</p>
              )}
              {draft.certifications.map((cert, idx) => (
                <div key={cert.id} className="admin-card-box">
                  <div className="admin-row-2">
                    <div className="admin-field">
                      <label>Title</label>
                      <input
                        value={cert.title}
                        onChange={(e) => {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, title: e.target.value };
                          setDraft({ ...draft, certifications: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Issuer</label>
                      <input
                        value={cert.issuer}
                        onChange={(e) => {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, issuer: e.target.value };
                          setDraft({ ...draft, certifications: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Date</label>
                      <input
                        value={cert.date}
                        onChange={(e) => {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, date: e.target.value };
                          setDraft({ ...draft, certifications: list });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Credential URL</label>
                      <input
                        value={cert.credentialUrl || ''}
                        onChange={(e) => {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, credentialUrl: e.target.value };
                          setDraft({ ...draft, certifications: list });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Upload Certificate Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await handleFileUpload(file, 'certifications');
                        if (url) {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, imageUrl: url };
                          setDraft({ ...draft, certifications: list });
                          notify('Certificate image uploaded.');
                        }
                      }}
                    />
                  </div>
                  <div className="admin-inline-checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={cert.published}
                        onChange={(e) => {
                          const list = [...draft.certifications];
                          list[idx] = { ...cert, published: e.target.checked };
                          setDraft({ ...draft, certifications: list });
                        }}
                      />{' '}
                      Published
                    </label>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (!confirmDelete(cert.title)) return;
                        setDraft({
                          ...draft,
                          certifications: draft.certifications.filter((c) => c.id !== cert.id),
                        });
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'github' && (
            <div className="admin-panel-stack">
              <h2>GitHub Integration Settings</h2>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Public GitHub Profile URL</label>
                  <input
                    placeholder="https://github.com/your-username"
                    value={draft.profile.githubUrl}
                    onChange={(e) => {
                      const url = e.target.value;
                      const extracted = extractGitHubUsername(url);
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          githubUrl: url,
                          githubUsername: extracted || draft.profile.githubUsername,
                        },
                      });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>GitHub Username</label>
                  <input
                    placeholder="your-username"
                    value={draft.profile.githubUsername}
                    onChange={(e) => {
                      const username = e.target.value.replace(/^@/, '').trim();
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          githubUsername: username,
                          githubUrl:
                            draft.profile.githubUrl ||
                            (username ? `https://github.com/${username}` : ''),
                        },
                      });
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="admin-panel-stack">
              <h2>Resume Management (English &amp; German)</h2>
              <div className="admin-field">
                <label>Resume Button Text</label>
                <input
                  value={draft.profile.resumeButtonText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, resumeButtonText: e.target.value },
                    })
                  }
                />
              </div>

              <div className="admin-card-box">
                <h3>English Resume (EN)</h3>
                <div className="admin-field">
                  <label>Active English Resume PDF URL</label>
                  <input
                    value={draft.profile.resumeUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, resumeUrl: e.target.value } })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Upload New English Resume PDF</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await handleFileUpload(file, 'resume');
                      if (url) {
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            resumeUrl: url,
                            resumeFileName: file.name,
                          },
                        });
                        notify('English Resume PDF uploaded. Click Publish Changes to activate.');
                      }
                    }}
                  />
                </div>
              </div>

              <div className="admin-card-box">
                <h3>German Resume / Lebenslauf (DE)</h3>
                <div className="admin-field">
                  <label>Active German Resume PDF URL</label>
                  <input
                    value={draft.profile.resumeUrlDe || ''}
                    placeholder="/resume/Gokul_Kiran_Radhakrishnan_Lebenslauf.pdf"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, resumeUrlDe: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Upload New German Resume PDF</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await handleFileUpload(file, 'resume-de');
                      if (url) {
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            resumeUrlDe: url,
                            resumeFileNameDe: file.name,
                          },
                        });
                        notify('German Resume PDF uploaded. Click Publish Changes to activate.');
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsTab ga4MeasurementId={draft.profile.seo.ga4MeasurementId} />
          )}

          {activeTab === 'seo' && (
            <div className="admin-panel-stack">
              <h2>SEO &amp; Google Tag Manager</h2>
              <div className="admin-notice">
                Google Tag Manager container <strong>GTM-5P2LL5J9</strong> is installed with EU/Germany
                Consent Mode v2.
              </div>
              <div className="admin-field">
                <label>Page Title</label>
                <input
                  value={draft.profile.seo.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, seo: { ...draft.profile.seo, title: e.target.value } },
                    })
                  }
                />
              </div>
              <div className="admin-field">
                <label>Meta Description</label>
                <textarea
                  rows={2}
                  value={draft.profile.seo.description}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        seo: { ...draft.profile.seo, description: e.target.value },
                      },
                    })
                  }
                />
              </div>
              <div className="admin-field">
                <label>SEO Keywords</label>
                <input
                  value={draft.profile.seo.keywords}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        seo: { ...draft.profile.seo, keywords: e.target.value },
                      },
                    })
                  }
                />
              </div>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Open Graph Title</label>
                  <input
                    value={draft.profile.seo.ogTitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          seo: { ...draft.profile.seo, ogTitle: e.target.value },
                        },
                      })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Canonical URL</label>
                  <input
                    value={draft.profile.seo.canonicalUrl}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          seo: { ...draft.profile.seo, canonicalUrl: e.target.value },
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="admin-panel-stack">
              <h2>Appearance &amp; Visual Controls</h2>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Theme</label>
                  <select
                    value={appearance.theme}
                    onChange={(e) => setTheme(e.target.value as ThemeId)}
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="midnight">Midnight</option>
                    <option value="cyber">Cyber</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
                <div className="admin-field">
                  <label>Background Mode</label>
                  <select
                    value={appearance.background}
                    onChange={(e) => setBackground(e.target.value as BackgroundMode)}
                  >
                    <option value="neural">Neural</option>
                    <option value="particles">Particles</option>
                    <option value="gradient">Gradient</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
              </div>
              <div className="admin-inline-checks">
                <label>
                  <input
                    type="checkbox"
                    checked={appearance.effectsEnabled}
                    onChange={(e) => setEffectsEnabled(e.target.checked)}
                  />{' '}
                  Glass &amp; Glow Effects
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={appearance.animationsEnabled}
                    onChange={(e) => setAnimationsEnabled(e.target.checked)}
                  />{' '}
                  Animations
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={appearance.threeDEnabled}
                    onChange={(e) => setThreeDEnabled(e.target.checked)}
                  />{' '}
                  3D Hero Viewer
                </label>
              </div>

              <div className="admin-card-box">
                <h3>3D Robot Model (Eva GLB)</h3>
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label>Model URL (.glb)</label>
                    <input
                      value={draft.profile.heroModel.modelUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: { ...draft.profile.heroModel, modelUrl: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Upload Replacement .glb (max 25 MB)</label>
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 25 * 1024 * 1024) {
                          notify('GLB file must be under 25 MB.');
                          return;
                        }
                        const url = await handleFileUpload(file, 'models');
                        if (url) {
                          setDraft({
                            ...draft,
                            profile: {
                              ...draft.profile,
                              heroModel: { ...draft.profile.heroModel, modelUrl: url },
                            },
                          });
                          notify('3D GLB model uploaded.');
                        }
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>Scale ({draft.profile.heroModel.scale})</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="10"
                      value={draft.profile.heroModel.scale}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              scale: Number(e.target.value) || 1,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Camera Distance ({draft.profile.heroModel.cameraDistance})</label>
                    <input
                      type="number"
                      step="0.2"
                      min="1"
                      max="15"
                      value={draft.profile.heroModel.cameraDistance}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              cameraDistance: Number(e.target.value) || 4.2,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Position Y ({draft.profile.heroModel.positionY})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={draft.profile.heroModel.positionY}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              positionY: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>Rotation Y (radians)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={draft.profile.heroModel.rotationY}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              rotationY: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="admin-inline-checks">
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.profile.heroModel.idleAnimation}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              idleAnimation: e.target.checked,
                            },
                          },
                        })
                      }
                    />{' '}
                    Idle Animation
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.profile.heroModel.pointerInteraction}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            heroModel: {
                              ...draft.profile.heroModel,
                              pointerInteraction: e.target.checked,
                            },
                          },
                        })
                      }
                    />{' '}
                    Pointer Interaction
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="admin-panel-stack">
              <h2>AI Assistant Knowledge &amp; Settings</h2>
              <label>
                <input
                  type="checkbox"
                  checked={draft.profile.aiAssistant.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        aiAssistant: { ...draft.profile.aiAssistant, enabled: e.target.checked },
                      },
                    })
                  }
                />{' '}
                Enable AI Portfolio Assistant
              </label>
              <div className="admin-field">
                <label>Welcome Message</label>
                <textarea
                  rows={2}
                  value={draft.profile.aiAssistant.welcomeMessage}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        aiAssistant: {
                          ...draft.profile.aiAssistant,
                          welcomeMessage: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div className="admin-card-box">
                <div className="admin-panel-head">
                  <h3>Approved FAQs</h3>
                  <button
                    className="btn btn-secondary"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          aiAssistant: {
                            ...draft.profile.aiAssistant,
                            faqs: [
                              ...draft.profile.aiAssistant.faqs,
                              {
                                id: `faq-${Date.now()}`,
                                question: 'New Question',
                                answer: 'Verified Answer',
                                keywords: ['keyword'],
                              },
                            ],
                          },
                        },
                      })
                    }
                  >
                    <Plus size={14} /> Add FAQ
                  </button>
                </div>
                {draft.profile.aiAssistant.faqs.map((faq, idx) => (
                  <div key={faq.id} className="admin-card-box">
                    <input
                      value={faq.question}
                      onChange={(e) => {
                        const list = [...draft.profile.aiAssistant.faqs];
                        list[idx] = { ...faq, question: e.target.value };
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            aiAssistant: { ...draft.profile.aiAssistant, faqs: list },
                          },
                        });
                      }}
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const list = [...draft.profile.aiAssistant.faqs];
                        list[idx] = { ...faq, answer: e.target.value };
                        setDraft({
                          ...draft,
                          profile: {
                            ...draft.profile,
                            aiAssistant: { ...draft.profile.aiAssistant, faqs: list },
                          },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="admin-card-box">
                <h3>Test Assistant Response</h3>
                <div className="admin-row-2">
                  <input
                    placeholder="Ask a test question..."
                    value={aiTestQuery}
                    onChange={(e) => setAiTestQuery(e.target.value)}
                  />
                  <button
                    className="btn btn-secondary"
                    onClick={async () => {
                      const res = await askPortfolioAssistant(aiTestQuery, draft);
                      setAiTestReply(`[${res.source}] ${res.reply}`);
                    }}
                  >
                    Test
                  </button>
                </div>
                {aiTestReply && <p className="admin-muted">{aiTestReply}</p>}
              </div>
            </div>
          )}

          {activeTab === 'arcade' && (
            <AdminArcadeTab
              arcade={
                draft.profile.arcade ?? {
                  enabled: true,
                  multiplayerEnabled: true,
                  games: { tictactoe: true, connect4: true },
                  defaultDifficulty: 'medium',
                  gokulDisplayName: draft.profile.shortName || 'Gokul Kiran',
                  gokulAvailability: 'offline',
                }
              }
              onChange={(nextArcade) =>
                setDraft({
                  ...draft,
                  profile: { ...draft.profile, arcade: nextArcade },
                })
              }
            />
          )}

          {activeTab === 'contact' && (
            <div className="admin-panel-stack">
              <h2>Contact &amp; Social Settings</h2>
              <div className="admin-row-2">
                <div className="admin-field">
                  <label>Public Email</label>
                  <input
                    value={draft.profile.email}
                    onChange={(e) =>
                      setDraft({ ...draft, profile: { ...draft.profile, email: e.target.value } })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>LinkedIn URL</label>
                  <input
                    value={draft.profile.linkedinUrl}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, linkedinUrl: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="admin-field">
                <label>Availability Message</label>
                <input
                  value={draft.profile.availabilityMessage}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, availabilityMessage: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

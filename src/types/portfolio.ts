import { ArcadeSettings } from './arcade';

export type ThemeId = 'dark' | 'light' | 'midnight' | 'cyber' | 'minimal';
export type BackgroundMode = 'particles' | 'neural' | 'gradient' | 'minimal';

export type HomepageSectionId =
  | 'hero'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'certifications'
  | 'github'
  | 'arcade'
  | 'contact';

export interface AppearanceSettings {
  theme: ThemeId;
  background: BackgroundMode;
  effectsEnabled: boolean;
  animationsEnabled: boolean;
  threeDEnabled: boolean;
  accentColor?: string;
}

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface FooterConfig {
  headline: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  availabilityText: string;
  showAvailability: boolean;
  showNavigation: boolean;
  showCopyright: boolean;
  surfaceStyle: 'default' | 'elevated' | 'contrast';
  creditText?: string;
}

export interface ProfileData {
  contentVersion?: string;
  // Global Brand & Navigation
  brandName: string;
  logoText: string;
  faviconUrl?: string;
  announcementBanner?: string;
  copyrightText: string;
  footerText: string;
  navItems: NavItemConfig[];
  sectionOrder: HomepageSectionId[];
  hiddenSections: HomepageSectionId[];

  // Hero & Identity
  fullName: string;
  shortName: string;
  headline: string;
  headlineLines: string[];
  subheadline: string;
  roles: string[];
  location: string; // Strictly "Currently based in Germany, originally from India."
  avatarUrl?: string;
  avatarScale?: number;
  avatarOffsetX?: number;
  avatarOffsetY?: number;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  resumeButtonText: string;

  // Contact & Socials
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  githubUsername: string;
  socialLinks: SocialLinkItem[];
  availabilityMessage: string;
  contactFormEnabled: boolean;

  // About
  aboutHeading: string;
  aboutIntro: string;
  aboutSummary: string;
  aboutStats: { id: string; label: string; value: string }[];
  aboutSections: {
    id: string;
    title: string;
    content: string;
  }[];
  interests: string[];

  // Resume (English & German)
  resumeUrl: string;
  resumeFileName: string;
  resumeUrlDe?: string;
  resumeFileNameDe?: string;

  // Visual Defaults (published by admin)
  appearanceDefaults: AppearanceSettings;

  // 3D Hero Model (Eva GLB)
  heroModel: {
    modelUrl: string;
    scale: number;
    positionX: number;
    positionY: number;
    positionZ: number;
    rotationY: number;
    cameraDistance: number;
    idleAnimation: boolean;
    pointerInteraction: boolean;
  };

  // SEO & Analytics
  seo: {
    title: string;
    description: string;
    keywords: string;
    ogTitle: string;
    ogDescription: string;
    ogImage?: string;
    canonicalUrl: string;
    gtmContainerId: string;
    ga4MeasurementId: string;
  };

  // AI Assistant
  aiAssistant: {
    enabled: boolean;
    welcomeMessage: string;
    faqs: {
      id: string;
      question: string;
      answer: string;
      keywords: string[];
    }[];
  };

  // GK Arcade
  arcade?: ArcadeSettings;

  // Editorial Footer
  footerConfig?: FooterConfig;
}

export interface ExperienceItem {
  id: string;
  company: string;
  companyLogoUrl?: string;
  role: string;
  location: string;
  duration: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
  responsibilities: string[];
  achievements?: string[];
  technologies?: string[];
  sortOrder: number;
  published: boolean;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  category: string;
  shortDescription: string;
  thumbnailUrl?: string;
  technologies: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  githubUrl?: string;
  liveDemoUrl?: string;
  videoUrl?: string;
  overview?: string;
  problemStatement?: string;
  motivation?: string;
  objectives?: string[];
  systemArchitecture?: string;
  workflow?: string[];
  dataCollection?: string;
  dataPreprocessing?: string;
  modelDevelopment?: string;
  modelImplementation?: string;
  trainingProcess?: string;
  validation?: string;
  evaluation?: string;
  results?: string[];
  challenges?: string[];
  solutions?: string[];
  futureImprovements?: string[];
  screenshots?: { url: string; caption: string }[];
  architectureDiagrams?: { url: string; caption: string }[];
}

export interface SkillCategory {
  id: string;
  name: string;
  icon: string;
  description?: string;
  skills: string[];
  sortOrder: number;
}

export interface LanguageSkill {
  id: string;
  language: string;
  proficiency: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  location: string;
  duration: string;
  grade?: string;
  focus?: string;
  projectTitle?: string;
  projectDescription?: string;
  achievements?: string[];
  sortOrder: number;
  published: boolean;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description?: string;
  credentialUrl?: string;
  imageUrl?: string;
  sortOrder: number;
  published: boolean;
}

export interface AnalyticsEvent {
  id: string;
  event_type:
    | 'page_view'
    | 'section_view'
    | 'project_view'
    | 'github_click'
    | 'linkedin_click'
    | 'contact_click'
    | 'resume_click'
    | 'resume_download_success'
    | 'resume_download_failed'
    | 'theme_change'
    | 'cmd_usage'
    | 'chatbot_interaction';
  target?: string;
  metadata?: Record<string, string | number | boolean>;
  created_at: string;
}

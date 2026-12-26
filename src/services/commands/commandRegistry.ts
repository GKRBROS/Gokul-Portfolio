import { BackgroundMode, ThemeId } from '../../types/portfolio';

export interface CommandExecutionContext {
  setTheme: (theme: ThemeId) => void;
  setBackground: (bg: BackgroundMode) => void;
  setEffectsEnabled: (enabled: boolean) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  setThreeDEnabled: (enabled: boolean) => void;
  resetAppearance: () => void;
  navigateToSection: (sectionId: string) => void;
  triggerResumeDownload: () => void;
  openExternalUrl: (url: string, label: string) => void;
  githubUrl: string;
  linkedinUrl: string;
}

export interface CommandResult {
  ok: boolean;
  message: string;
  closePalette?: boolean;
}

export interface CommandDefinition {
  command: string;
  description: string;
  category: 'Appearance' | 'Background' | 'Effects & Motion' | 'Navigation' | 'Utilities';
  execute: (ctx: CommandExecutionContext) => CommandResult;
}

const VALID_THEMES: ThemeId[] = ['dark', 'light', 'midnight', 'cyber', 'minimal'];
const VALID_BACKGROUNDS: BackgroundMode[] = ['particles', 'neural', 'gradient', 'minimal'];

export const COMMAND_REGISTRY: CommandDefinition[] = [
  // Appearance
  ...VALID_THEMES.map((t) => ({
    command: `/theme ${t}`,
    description: `Switch portfolio theme to ${t}`,
    category: 'Appearance' as const,
    execute: (ctx: CommandExecutionContext): CommandResult => {
      ctx.setTheme(t);
      return { ok: true, message: `Theme switched to "${t}".` };
    },
  })),

  // Background
  ...VALID_BACKGROUNDS.map((bg) => ({
    command: `/background ${bg}`,
    description: `Set ambient background mode to ${bg}`,
    category: 'Background' as const,
    execute: (ctx: CommandExecutionContext): CommandResult => {
      ctx.setBackground(bg);
      return { ok: true, message: `Background mode set to "${bg}".` };
    },
  })),

  // Effects & Motion
  {
    command: '/effects on',
    description: 'Enable glassmorphism and visual glow effects',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setEffectsEnabled(true);
      return { ok: true, message: 'Visual effects enabled.' };
    },
  },
  {
    command: '/effects off',
    description: 'Disable glassmorphism and visual glow effects',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setEffectsEnabled(false);
      return { ok: true, message: 'Visual effects disabled.' };
    },
  },
  {
    command: '/animations on',
    description: 'Enable UI transitions and scroll animations',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setAnimationsEnabled(true);
      return { ok: true, message: 'Animations enabled.' };
    },
  },
  {
    command: '/animations off',
    description: 'Disable nonessential animations',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setAnimationsEnabled(false);
      return { ok: true, message: 'Nonessential animations disabled.' };
    },
  },
  {
    command: '/3d on',
    description: 'Enable interactive 3D Neural Network hero canvas',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setThreeDEnabled(true);
      return { ok: true, message: '3D rendering enabled.' };
    },
  },
  {
    command: '/3d off',
    description: 'Disable 3D rendering and use lightweight fallback',
    category: 'Effects & Motion',
    execute: (ctx) => {
      ctx.setThreeDEnabled(false);
      return { ok: true, message: '3D rendering disabled (using lightweight fallback).' };
    },
  },

  // Navigation
  ...(['home', 'about', 'experience', 'projects', 'skills', 'education', 'github', 'arcade', 'contact'] as const).map(
    (sec) => ({
      command: `/${sec}`,
      description: `Scroll to ${sec.charAt(0).toUpperCase() + sec.slice(1)} section`,
      category: 'Navigation' as const,
      execute: (ctx: CommandExecutionContext): CommandResult => {
        ctx.navigateToSection(sec);
        return { ok: true, message: `Navigated to #${sec}.`, closePalette: true };
      },
    })
  ),

  // Utilities
  {
    command: '/help',
    description: 'List all available commands',
    category: 'Utilities',
    execute: () => ({
      ok: true,
      message:
        'Available commands: /theme [dark|light|midnight|cyber|minimal], /background [particles|neural|gradient|minimal], /effects [on|off], /animations [on|off], /3d [on|off], /home, /about, /experience, /projects, /skills, /education, /github, /contact, /resume, /linkedin, /reset.',
    }),
  },
  {
    command: '/reset',
    description: 'Reset theme, background, and visual settings to default',
    category: 'Utilities',
    execute: (ctx) => {
      ctx.resetAppearance();
      return { ok: true, message: 'Appearance settings reset to default.' };
    },
  },
  {
    command: '/resume',
    description: 'Download Gokul Kiran Radhakrishnan resume PDF',
    category: 'Utilities',
    execute: (ctx) => {
      ctx.triggerResumeDownload();
      return { ok: true, message: 'Initiating resume download...', closePalette: true };
    },
  },
  {
    command: '/linkedin',
    description: 'Open LinkedIn profile in a new tab',
    category: 'Utilities',
    execute: (ctx) => {
      ctx.openExternalUrl(ctx.linkedinUrl, 'LinkedIn');
      return { ok: true, message: 'Opening LinkedIn profile...', closePalette: true };
    },
  },
];

export function executeCommand(rawInput: string, ctx: CommandExecutionContext): CommandResult {
  const normalized = rawInput.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) {
    return { ok: false, message: 'Type a command (e.g. /help or /theme cyber).' };
  }

  const withSlash = normalized.startsWith('/') ? normalized : `/${normalized}`;
  const match = COMMAND_REGISTRY.find((c) => c.command === withSlash);
  if (match) {
    return match.execute(ctx);
  }

  return {
    ok: false,
    message: `Unknown command "${withSlash}". Type /help to see valid commands.`,
  };
}

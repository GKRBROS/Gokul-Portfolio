import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Terminal, X, CornerDownLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { usePortfolio } from '../../context/PortfolioContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  COMMAND_REGISTRY,
  executeCommand,
  CommandExecutionContext,
} from '../../services/commands/commandRegistry';
import { downloadResumeFile, resolveResumeForLanguage } from '../../services/resume/downloadResume';
import { scrollToSection } from '../../services/navigation/sectionNavigation';
import { trackEvent } from '../../services/analytics/tracker';
import './CommandPalette.css';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const {
    setTheme,
    setBackground,
    setEffectsEnabled,
    setAnimationsEnabled,
    setThreeDEnabled,
    resetAppearance,
  } = useTheme();
  const { profile } = usePortfolio();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [output, setOutput] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setOutput(null);
      setHistoryIdx(-1);
    }
  }, [open]);

  const suggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return COMMAND_REGISTRY;
    return COMMAND_REGISTRY.filter(
      (c) => c.command.includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [input]);

  const ctx: CommandExecutionContext = {
    setTheme,
    setBackground,
    setEffectsEnabled,
    setAnimationsEnabled,
    setThreeDEnabled,
    resetAppearance,
    navigateToSection: (sectionId) => {
      if (location.pathname !== '/') {
        navigate(`/#${sectionId}`);
        return;
      }
      scrollToSection(sectionId, { updateHistory: true });
    },
    triggerResumeDownload: () => {
      const resolved = resolveResumeForLanguage(profile, language);
      void downloadResumeFile(resolved.url, resolved.fileName, `cmd_palette_${resolved.lang}`);
    },
    openExternalUrl: (url, label) => {
      if (!url) {
        setOutput({ ok: false, text: `${label} URL is not configured yet.` });
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
  };

  const runCmd = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    void trackEvent('cmd_usage', trimmed);
    const res = executeCommand(trimmed, ctx);
    setHistory((prev) => [trimmed, ...prev.slice(0, 19)]);
    setHistoryIdx(-1);
    setOutput({ ok: res.ok, text: res.message });
    setInput('');
    if (res.closePalette) {
      setTimeout(onClose, 260);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (input.trim()) {
        runCmd(input);
      } else if (suggestions.length > 0) {
        runCmd(suggestions[0].command);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(historyIdx + 1, history.length - 1);
      if (history[next]) {
        setHistoryIdx(next);
        setInput(history[next]);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = historyIdx - 1;
      if (next < 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        setHistoryIdx(next);
        setInput(history[next]);
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-modal glass-card">
        <div className="cmd-header">
          <Terminal size={17} className="cmd-header__icon" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command (e.g. /theme cyber, /background neural, /help)..."
            aria-label="Command input"
          />
          <button className="cmd-close" onClick={onClose} aria-label="Close Command Palette">
            <X size={18} />
          </button>
        </div>

        {output && (
          <div className={`cmd-output ${output.ok ? 'is-ok' : 'is-err'}`} role="status">
            {output.text}
          </div>
        )}

        <div className="cmd-list" role="listbox">
          {suggestions.length === 0 ? (
            <div className="cmd-empty">No matching command. Try /help</div>
          ) : (
            suggestions.map((item) => (
              <button
                key={item.command}
                className="cmd-item"
                onClick={() => runCmd(item.command)}
                role="option"
              >
                <div>
                  <code className="cmd-item__code">{item.command}</code>
                  <span className="cmd-item__desc">{item.description}</span>
                </div>
                <span className="cmd-item__cat">{item.category}</span>
              </button>
            ))
          )}
        </div>

        <div className="cmd-footer">
          <span>
            <CornerDownLeft size={12} /> Enter to execute
          </span>
          <span>↑↓ History</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};

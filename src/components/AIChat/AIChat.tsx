import React, { useRef, useState, useEffect } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { askPortfolioAssistant, ChatMessage } from '../../services/ai/portfolioAssistant';
import { trackEvent } from '../../services/analytics/tracker';
import './AIChat.css';

interface AIChatProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  'Who is Gokul Kiran?',
  'Explain GeoVision',
  'What did he do at Dotgen?',
  'What is his educational background?',
];

export const AIChat: React.FC<AIChatProps> = ({ open, onOpen, onClose }) => {
  const portfolio = usePortfolio();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: portfolio.profile.aiAssistant.welcomeMessage,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (!portfolio.profile.aiAssistant.enabled) return null;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Track only aggregate usage count (never store message content)
    void trackEvent('chatbot_interaction', 'query');

    const res = await askPortfolioAssistant(trimmed, portfolio);
    const botMsg: ChatMessage = {
      id: `${Date.now()}-a`,
      role: 'assistant',
      content: res.reply,
      source: res.source,
    };
    setMessages((prev) => [...prev, botMsg]);
    setLoading(false);
  };

  if (!open) {
    return (
      <button
        className="ai-fab"
        onClick={onOpen}
        aria-label="Open Gokul's AI Portfolio Assistant"
        title="Ask AI Portfolio Assistant"
      >
        <Bot size={20} />
        <span>Ask AI</span>
      </button>
    );
  }

  return (
    <aside className="ai-drawer glass-card" aria-label="AI Portfolio Assistant">
      <div className="ai-drawer__head">
        <div className="ai-drawer__title">
          <Bot size={18} />
          <div>
            <h3>Portfolio AI Assistant</h3>
            <span>Verified Profile &amp; FAQ Mode</span>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close AI Assistant">
          <X size={18} />
        </button>
      </div>

      <div className="ai-drawer__messages">
        {messages.map((m) => (
          <div key={m.id} className={`ai-msg ai-msg--${m.role}`}>
            <p>{m.content}</p>
          </div>
        ))}
        {loading && (
          <div className="ai-msg ai-msg--assistant">
            <p>Thinking...</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="ai-drawer__starters">
        {STARTER_PROMPTS.map((q) => (
          <button key={q} className="ai-starter-chip" onClick={() => void sendMessage(q)}>
            {q}
          </button>
        ))}
      </div>

      <form
        className="ai-drawer__form"
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about projects, skills, or experience..."
          maxLength={350}
          aria-label="Ask a question about Gokul's portfolio"
        />
        <button type="submit" disabled={loading || !input.trim()} aria-label="Send message">
          <Send size={16} />
        </button>
      </form>
    </aside>
  );
};

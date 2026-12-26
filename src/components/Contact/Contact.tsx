import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy, Loader2, Send } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { trackEvent } from '../../services/analytics/tracker';
import { Reveal } from '../common/MotionPrimitives';
import './Contact.css';

const ENQUIRY_CATEGORIES = [
  'General enquiry',
  'Job opportunity',
  'Project collaboration',
  'Technical discussion',
  'Other',
];

export const Contact: React.FC = () => {
  const { profile } = usePortfolio();
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('General enquiry');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      void trackEvent('contact_click', 'copy_email');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setStatus(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedSubject || !trimmedMessage) {
      setStatus({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setStatus({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    if (trimmedMessage.length < 10) {
      setStatus({ type: 'error', text: 'Message must be at least 10 characters long.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          category,
          message: trimmedMessage,
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setStatus({
          type: 'error',
          text:
            data.error ||
            'Unable to send your enquiry right now. Please try again or email directly.',
        });
        return;
      }

      // Track only aggregate contact event — never log private message contents
      void trackEvent('contact_click', 'smtp_enquiry_sent');
      setStatus({
        type: 'success',
        text: 'Thank you! Your enquiry has been sent and Gokul will respond shortly.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setCategory('General enquiry');
      setMessage('');
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error while reaching the mail server. Your message has been preserved—please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <Reveal>
          <span className="section-eyebrow">08 / Contact</span>
          <h2 className="contact-display">
            Let&apos;s build something <span className="editorial-serif contact-serif">intelligent.</span>
          </h2>
        </Reveal>

        <div className="contact-editorial-grid">
          <Reveal className="contact-channels-col" delay={0.05}>
            <p className="contact-avail">
              {profile.availabilityMessage ||
                'Open to AI/ML engineering roles, Data Science collaborations, and intelligent product development.'}
            </p>

            <div className="contact-ledger">
              <div className="contact-ledger-row">
                <span className="contact-ledger-label">Email</span>
                <div className="contact-ledger-val">
                  <a
                    href={`mailto:${profile.email}`}
                    onClick={() => void trackEvent('contact_click', 'email_link')}
                  >
                    {profile.email}
                  </a>
                  <button
                    type="button"
                    className="contact-copy-btn"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="contact-ledger-row">
                <span className="contact-ledger-label">LinkedIn</span>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-ledger-link"
                  onClick={() => void trackEvent('linkedin_click', 'contact_section')}
                >
                  linkedin.com/in/gokulkiranr <ArrowUpRight size={15} />
                </a>
              </div>

              <div className="contact-ledger-row">
                <span className="contact-ledger-label">Location</span>
                <span className="contact-ledger-text">{profile.location}</span>
              </div>
            </div>
          </Reveal>

          {profile.contactFormEnabled && (
            <form className="contact-editorial-form" onSubmit={handleSubmit} noValidate>
              {/* Hidden honeypot against automated bots */}
              <div className="contact-honeypot" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="contact-form-row">
                <div className="contact-field">
                  <label htmlFor="contact-name">Full Name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-email">Email Address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <div className="contact-form-row">
                <div className="contact-field">
                  <label htmlFor="contact-subject">Subject *</label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Role, collaboration, or topic"
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-category">Enquiry Category</label>
                  <select
                    id="contact-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {ENQUIRY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-msg">Message *</label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about the role, project, or collaboration..."
                />
              </div>

              <p className="contact-gdpr-note">
                Privacy (GDPR): Submitted details are transmitted solely to respond to your enquiry
                and are never used for marketing or logged to analytics.
              </p>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ alignSelf: 'flex-start' }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="contact-spinner" /> Sending…
                  </>
                ) : (
                  <>
                    <Send size={15} /> Send Message
                  </>
                )}
              </button>

              {status && (
                <p
                  className={`contact-status-msg ${
                    status.type === 'error' ? 'is-error' : 'is-success'
                  }`}
                  role="status"
                >
                  {status.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

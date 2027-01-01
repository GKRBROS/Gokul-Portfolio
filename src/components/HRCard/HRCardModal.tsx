import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  QrCode,
  UserPlus,
  X,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadResumeFile, resolveResumeForLanguage } from '../../services/resume/downloadResume';
import { QrCodeSvg } from './QrCodeSvg';
import './HRCard.css';

interface HRCardContentProps {
  standalone?: boolean;
  onClose?: () => void;
}

export const HRCardContent: React.FC<HRCardContentProps> = ({ standalone = false, onClose }) => {
  const { profile } = usePortfolio();
  const { language, setLanguage, t } = useLanguage();
  const [qrMode, setQrMode] = useState<'card' | 'vcard'>('card');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://gokulkiran.dev';
  const cardUrl = `${origin}/card`;

  const vCardPayload = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:Radhakrishnan;Gokul Kiran;;;`,
    `FN:${profile.fullName}`,
    'TITLE:AI/ML Developer & Data Science (M.Sc.)',
    `EMAIL;TYPE=INTERNET:${profile.email}`,
    `URL:${cardUrl}`,
    profile.linkedinUrl ? `X-SOCIALPROFILE;type=linkedin:${profile.linkedinUrl}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\n');

  const qrValue = qrMode === 'card' ? cardUrl : vCardPayload;

  const handleCopyCardUrl = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadVcard = () => {
    const blob = new Blob([vCardPayload], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Gokul_Kiran_Radhakrishnan.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadResume = async (lang: 'en' | 'de') => {
    const resolved = resolveResumeForLanguage(profile, lang);
    const res = await downloadResumeFile(resolved.url, resolved.fileName, `hr_card_${lang}`);
    setStatusMsg(res.message);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  return (
    <div className={`hr-card glass-card ${standalone ? 'is-standalone' : ''}`}>
      <div className="hr-card__topbar">
        <div className="hr-card__brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M11 5.5C7.4 5.5 4.5 8.4 4.5 12C4.5 15.6 7.4 18.5 11 18.5H12.5V12.5H9.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="square"
            />
            <path
              d="M15.5 5.5V18.5M15.5 12L20 6M16.8 10.6L20.5 18.5"
              stroke="var(--accent-primary)"
              strokeWidth="1.6"
              strokeLinecap="square"
            />
          </svg>
          <div>
            <span className="hr-card__eyebrow">{t.hrCard.title}</span>
            <p className="hr-card__sub">{t.hrCard.subtitle}</p>
          </div>
        </div>

        <div className="hr-card__top-actions">
          <div className="hr-lang-switch" role="group" aria-label="Language switch">
            <button
              type="button"
              className={language === 'en' ? 'is-active' : ''}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={language === 'de' ? 'is-active' : ''}
              onClick={() => setLanguage('de')}
            >
              DE
            </button>
          </div>

          {!standalone && onClose && (
            <button
              type="button"
              className="hr-card__close"
              onClick={onClose}
              aria-label="Close HR Profile Card"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="hr-card__grid">
        {/* Left: Executive Business Card Identity */}
        <div className="hr-card__identity">
          <div className="hr-card__person">
            {profile.avatarUrl && (
              <div className="hr-card__avatar">
                <img src={profile.avatarUrl} alt={profile.fullName} />
              </div>
            )}
            <div>
              <h2 className="hr-card__name">{profile.fullName}</h2>
              <p className="hr-card__role">
                AI/ML Developer · AI Product Developer · M.Sc. Data Science
              </p>
              <p className="hr-card__loc">
                <MapPin size={13} aria-hidden="true" /> {profile.location}
              </p>
            </div>
          </div>

          {profile.aboutStats && profile.aboutStats.length > 0 && (
            <div className="hr-card__metrics">
              {profile.aboutStats.map((s) => (
                <div key={s.id} className="hr-card__metric">
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          )}

          <div className="hr-card__links">
            <a href={`mailto:${profile.email}`} className="hr-card__link-row">
              <Mail size={14} aria-hidden="true" />
              <span>{profile.email}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hr-card__link-row"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>linkedin.com/in/gokulkiranr</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="hr-card__cta-group">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleDownloadResume('en')}
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.hrCard.downloadResumeEn}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleDownloadResume('de')}
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.hrCard.downloadResumeDe}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownloadVcard}
            >
              <UserPlus size={14} aria-hidden="true" />
              <span>{t.hrCard.saveVcard}</span>
            </button>
          </div>

          {statusMsg && (
            <p className="hr-card__status" role="status">
              {statusMsg}
            </p>
          )}
        </div>

        {/* Right: Scannable QR Code Panel */}
        <div className="hr-card__qr-col">
          <div className="hr-card__qr-toggle" role="tablist" aria-label="QR Code target">
            <button
              type="button"
              role="tab"
              aria-selected={qrMode === 'card'}
              className={qrMode === 'card' ? 'is-active' : ''}
              onClick={() => setQrMode('card')}
            >
              <QrCode size={13} /> {t.hrCard.qrModeCard}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={qrMode === 'vcard'}
              className={qrMode === 'vcard' ? 'is-active' : ''}
              onClick={() => setQrMode('vcard')}
            >
              <UserPlus size={13} /> {t.hrCard.qrModeVcard}
            </button>
          </div>

          <div className="hr-card__qr-frame">
            <QrCodeSvg
              value={qrValue}
              size={180}
              label={qrMode === 'card' ? 'QR code to digital business card' : 'QR code to vCard'}
            />
          </div>

          <p className="hr-card__qr-caption">{t.hrCard.scanPrompt}</p>

          <div className="hr-card__qr-actions">
            <button type="button" className="btn btn-secondary" onClick={handleCopyCardUrl}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? t.hrCard.copied : t.hrCard.copyLink}</span>
            </button>
            {!standalone && (
              <a
                href="/card"
                className="btn btn-secondary"
                onClick={onClose}
              >
                <ExternalLink size={14} />
                <span>{t.hrCard.openFullPage}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface HRCardModalProps {
  open: boolean;
  onClose: () => void;
}

export const HRCardModal: React.FC<HRCardModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="hr-card-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="HR Business Card"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <HRCardContent onClose={onClose} />
    </div>
  );
};

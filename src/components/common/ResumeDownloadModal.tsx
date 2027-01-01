import React, { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { useLanguage, PortfolioLanguage } from '../../context/LanguageContext';
import { downloadResumeFile, resolveResumeForLanguage } from '../../services/resume/downloadResume';
import './ResumeDownloadModal.css';

interface ResumeDownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export const ResumeDownloadModal: React.FC<ResumeDownloadModalProps> = ({ open, onClose }) => {
  const { profile } = usePortfolio();
  const { language } = useLanguage();
  const [downloading, setDownloading] = useState<PortfolioLanguage | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) {
      setStatus(null);
      setDownloading(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const enResume = resolveResumeForLanguage(profile, 'en');
  const deResume = resolveResumeForLanguage(profile, 'de');

  const handleSelect = async (lang: PortfolioLanguage) => {
    setDownloading(lang);
    setStatus(null);
    const target = lang === 'de' ? deResume : enResume;
    const res = await downloadResumeFile(target.url, target.fileName, `modal_${lang}`);
    setDownloading(null);
    setStatus({ ok: res.success, text: res.message });
    if (res.success) {
      setTimeout(onClose, 900);
    }
  };

  return (
    <div
      className="resume-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Select Resume Language"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="resume-modal glass-card">
        <div className="resume-modal__head">
          <div className="resume-modal__title">
            <FileText size={18} aria-hidden="true" />
            <div>
              <h3>{language === 'de' ? 'Lebenslauf herunterladen' : 'Download Resume'}</h3>
              <p>
                {language === 'de'
                  ? 'Wählen Sie Ihre bevorzugte Sprache (PDF)'
                  : 'Select your preferred language (PDF)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="resume-modal__close"
            onClick={onClose}
            aria-label="Close resume selector"
          >
            <X size={18} />
          </button>
        </div>

        <div className="resume-modal__options">
          <button
            type="button"
            className={`resume-option ${language === 'en' ? 'is-recommended' : ''}`}
            onClick={() => void handleSelect('en')}
            disabled={downloading !== null}
          >
            <div className="resume-option__info">
              <div className="resume-option__top">
                <span className="badge">EN</span>
                <strong>English — Resume</strong>
              </div>
              <span className="resume-option__file">{enResume.fileName}</span>
            </div>
            <span className="resume-option__action">
              <Download size={16} aria-hidden="true" />
              <span>{downloading === 'en' ? 'Downloading…' : 'PDF'}</span>
            </span>
          </button>

          <button
            type="button"
            className={`resume-option ${language === 'de' ? 'is-recommended' : ''}`}
            onClick={() => void handleSelect('de')}
            disabled={downloading !== null}
          >
            <div className="resume-option__info">
              <div className="resume-option__top">
                <span className="badge">DE</span>
                <strong>Deutsch — Lebenslauf</strong>
              </div>
              <span className="resume-option__file">{deResume.fileName}</span>
            </div>
            <span className="resume-option__action">
              <Download size={16} aria-hidden="true" />
              <span>{downloading === 'de' ? 'Lädt…' : 'PDF'}</span>
            </span>
          </button>
        </div>

        {status && (
          <p
            className={`resume-modal__status ${status.ok ? 'is-ok' : 'is-err'}`}
            role="status"
          >
            {status.text}
          </p>
        )}
      </div>
    </div>
  );
};

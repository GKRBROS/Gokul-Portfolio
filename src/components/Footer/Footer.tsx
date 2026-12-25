import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import './Footer.css';

interface FooterProps {
  onOpenCmd: () => void;
  onOpenConsent: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenCmd, onOpenConsent }) => {
  const { profile } = usePortfolio();

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <p className="footer__name">{profile.fullName}</p>
          <p className="footer__loc">
            {profile.location} · {profile.footerText}
          </p>
          <p className="footer__loc" style={{ marginTop: '0.2rem', opacity: 0.75 }}>
            {profile.copyrightText}
          </p>
        </div>

        <div className="footer__links">
          <button className="footer__link" onClick={onOpenCmd}>
            CMD Palette (Ctrl+K)
          </button>
          <button className="footer__link" onClick={onOpenConsent}>
            Cookie Preferences
          </button>
          <a href={`mailto:${profile.email}`} className="footer__link">
            Email
          </a>
          <a
            href={profile.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="footer__link"
          >
            LinkedIn
          </a>
          {profile.socialLinks.map((s) => (
            <a
              key={s.id}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="footer__link"
            >
              {s.label}
            </a>
          ))}
          <Link to="/admin" className="footer__link">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
};

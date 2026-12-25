import React from 'react';
import { Award, Calendar, ExternalLink } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { Reveal } from '../common/MotionPrimitives';
import './Certifications.css';

export const Certifications: React.FC = () => {
  const { certifications } = usePortfolio();
  const visible = certifications
    .filter((c) => c.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (visible.length === 0) return null;

  return (
    <section id="certifications" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-eyebrow">
              <Award size={14} /> 06 / Certifications &amp; Achievements
            </span>
            <h2 className="section-title">Credentials &amp; Recognition</h2>
          </div>
        </div>

        <div className="cert-grid">
          {visible.map((cert, idx) => (
            <Reveal key={cert.id} delay={idx * 0.05}>
              <article className="glass-card cert-card">
                {cert.imageUrl && (
                  <img
                    src={cert.imageUrl}
                    alt={`${cert.title} certificate`}
                    className="cert-card__img"
                    loading="lazy"
                  />
                )}
                <div className="cert-card__body">
                  <div className="cert-card__meta">
                    <span className="badge">{cert.issuer}</span>
                    <span className="cert-card__date">
                      <Calendar size={12} /> {cert.date}
                    </span>
                  </div>
                  <h3>{cert.title}</h3>
                  {cert.description && <p>{cert.description}</p>}
                  {cert.credentialUrl && (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cert-card__link"
                    >
                      Verify Credential <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

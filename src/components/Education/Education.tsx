import React from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { Reveal } from '../common/MotionPrimitives';
import './Education.css';

export const Education: React.FC = () => {
  const { education } = usePortfolio();
  const visible = education.filter((e) => e.published).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section id="education" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-eyebrow">05 / Education</span>
            <h2 className="section-title">Academic Dossier</h2>
          </div>
          <p className="section-subtitle" style={{ marginTop: 0 }}>
            Graduate data science studies in Germany following an undergraduate specialization in
            Artificial Intelligence.
          </p>
        </div>

        <div className="edu-dossier">
          {visible.map((ed, idx) => (
            <Reveal key={ed.id} delay={idx * 0.06}>
              <article className="edu-entry">
                <div className="edu-entry__meta">
                  <span className="edu-entry__duration">{ed.duration}</span>
                  <span className="edu-entry__loc">{ed.location}</span>
                  {ed.grade && <span className="edu-entry__grade">Grade: {ed.grade}</span>}
                </div>

                <div className="edu-entry__main">
                  <h3>{ed.degree}</h3>
                  <p className="edu-entry__inst">{ed.institution}</p>

                  {ed.focus && <p className="edu-entry__focus">{ed.focus}</p>}

                  {ed.projectTitle && (
                    <div className="edu-entry__thesis">
                      <span>Undergraduate Project — {ed.projectTitle}</span>
                      <p>{ed.projectDescription}</p>
                    </div>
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

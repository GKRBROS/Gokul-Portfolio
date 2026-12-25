import React from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { Reveal } from '../common/MotionPrimitives';
import './Skills.css';

export const Skills: React.FC = () => {
  const { skillCategories, languages } = usePortfolio();

  const sorted = skillCategories.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section id="skills" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-eyebrow">04 / Technical Stack</span>
            <h2 className="section-title">Capabilities &amp; Tooling</h2>
          </div>
          <p className="section-subtitle" style={{ marginTop: 0 }}>
            Languages, machine learning frameworks, data tooling, web engineering, and cloud
            platforms.
          </p>
        </div>

        <div className="skills-matrix">
          {sorted.map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 0.03}>
              <div className="skills-row">
                <div className="skills-row__label">
                  <span className="skills-row__num">0{idx + 1}</span>
                  <h3>{cat.name}</h3>
                </div>
                <p className="skills-row__items">{cat.skills.join('  ·  ')}</p>
              </div>
            </Reveal>
          ))}

          <Reveal delay={0.18}>
            <div className="skills-row">
              <div className="skills-row__label">
                <span className="skills-row__num">0{sorted.length + 1}</span>
                <h3>Languages</h3>
              </div>
              <div className="skills-langs">
                {languages.map((lang) => (
                  <span key={lang.id} className="skills-lang-item">
                    <strong>{lang.language}</strong> <em>({lang.proficiency})</em>
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

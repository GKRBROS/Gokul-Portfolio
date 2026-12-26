import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePortfolio } from '../../context/PortfolioContext';
import { Reveal, StaggerContainer, StaggerItem } from '../common/MotionPrimitives';
import './Experience.css';

export const Experience: React.FC = () => {
  const { experiences } = usePortfolio();
  const [expandedId, setExpandedId] = useState<string>(experiences[0]?.id || '');

  const visibleExperiences = experiences.filter((e) => e.published);

  return (
    <section id="experience" className="section">
      <div className="container">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="section-eyebrow">02 / Experience</span>
              <h2 className="section-title">Selected Roles &amp; Industry Work</h2>
            </div>
            <p className="section-subtitle" style={{ marginTop: 0 }}>
              AI product engineering, startup co-founding, and machine learning prototyping.
            </p>
          </div>
        </Reveal>

        <StaggerContainer className="exp-ledger" stagger={0.06}>
          {visibleExperiences.map((exp, idx) => {
            const isOpen = expandedId === exp.id;
            return (
              <StaggerItem key={exp.id}>
                <article className={`exp-row ${isOpen ? 'is-open' : ''}`}>
                  <button
                    className="exp-row__trigger"
                    onClick={() => setExpandedId(isOpen ? '' : exp.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="exp-row__index">0{idx + 1}</span>
                    <span className="exp-row__duration">{exp.duration}</span>
                    <div className="exp-row__identity">
                      <h3>{exp.role}</h3>
                      <span className="exp-row__company">{exp.company}</span>
                    </div>
                    <span className="exp-row__location">{exp.location}</span>
                    <span className="exp-row__toggle" aria-hidden="true">
                      {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="exp-row__body">
                          <ul className="exp-row__list">
                            {exp.responsibilities.map((resp, i) => (
                              <li key={i}>{resp}</li>
                            ))}
                          </ul>
                          {exp.technologies && exp.technologies.length > 0 && (
                            <p className="exp-row__stack">
                              <span>Focus:</span> {exp.technologies.join(' · ')}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
};

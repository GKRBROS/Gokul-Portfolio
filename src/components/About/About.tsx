import React from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { Reveal } from '../common/MotionPrimitives';
import './About.css';

export const About: React.FC = () => {
  const { profile } = usePortfolio();

  return (
    <section id="about" className="section">
      <div className="container">
        <div className="about-editorial">
          <Reveal className="about-editorial__left" y={12}>
            <span className="section-eyebrow">01 / Profile</span>
            <h2 className="about-editorial__heading">
              {profile.aboutHeading || 'Combining AI Research with Product Engineering'}
            </h2>

            {profile.avatarUrl && (
              <div className="about-portrait-frame">
                <img
                  src={profile.avatarUrl}
                  alt="Gokul Kiran Radhakrishnan - AI and Data Science Developer"
                  loading="lazy"
                />
              </div>
            )}

            {profile.aboutStats && profile.aboutStats.length > 0 && (
              <dl className="about-metrics-ledger">
                {profile.aboutStats.map((st) => (
                  <div key={st.id} className="about-metric-row">
                    <dt>{st.label}</dt>
                    <dd>{st.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Reveal>

          <div className="about-editorial__right">
            <Reveal>
              <p className="about-editorial__lead">{profile.aboutIntro}</p>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="about-prose-cols">
                {profile.aboutSections.map((sec) => (
                  <div key={sec.id} className="about-prose-block">
                    <h3>{sec.title}</h3>
                    <p>{sec.content}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.14}>
              <div className="about-interests-block">
                <span className="about-interests-label">Research &amp; Engineering Focus</span>
                <p className="about-interests-line">
                  {profile.interests.join('  /  ')}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
};

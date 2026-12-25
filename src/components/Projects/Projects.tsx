import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { trackEvent } from '../../services/analytics/tracker';
import { Reveal } from '../common/MotionPrimitives';
import './Projects.css';

export const Projects: React.FC = () => {
  const { projects } = usePortfolio();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.published).sort((a, b) => a.sortOrder - b.sortOrder),
    [projects]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(publishedProjects.map((p) => p.category)))],
    [publishedProjects]
  );

  const filtered = useMemo(
    () =>
      selectedCategory === 'All'
        ? publishedProjects
        : publishedProjects.filter((p) => p.category === selectedCategory),
    [publishedProjects, selectedCategory]
  );

  const handleOpenCaseStudy = (slug: string, title: string) => {
    void trackEvent('project_view', title);
    navigate(`/projects/${slug}`);
  };

  const leadProject = filtered[0];
  const restProjects = filtered.slice(1);

  return (
    <section id="projects" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-eyebrow">03 / Selected Work</span>
            <h2 className="section-title">Engineering Case Studies</h2>
          </div>

          <div className="projects-filters" role="tablist" aria-label="Filter projects by category">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  className={`projects-filter-btn ${active ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                  style={{ position: 'relative' }}
                >
                  {cat}
                  {active && (
                    <motion.span
                      layoutId="projFilterLine"
                      className="projects-filter-line"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lead Feature Project (Asymmetric Split) */}
        {leadProject && (
          <Reveal>
            <article className="project-lead">
              <div
                className="project-lead__media"
                onClick={() => handleOpenCaseStudy(leadProject.slug, leadProject.title)}
              >
                {leadProject.thumbnailUrl ? (
                  <img
                    src={leadProject.thumbnailUrl}
                    alt={`${leadProject.title} preview`}
                    loading="lazy"
                  />
                ) : (
                  <div className="project-media-placeholder">
                    <span className="project-media-placeholder__num">P—01</span>
                    <span className="project-media-placeholder__cat">{leadProject.category}</span>
                  </div>
                )}
              </div>

              <div className="project-lead__content">
                <div className="project-meta-line">
                  <span>P—01</span>
                  <span>{leadProject.date}</span>
                  <span>{leadProject.category}</span>
                </div>

                <h3 className="project-lead__title">{leadProject.title}</h3>
                <p className="project-lead__desc">{leadProject.shortDescription}</p>
                <p className="project-tech-line">{leadProject.technologies.join(' · ')}</p>

                <div className="project-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => handleOpenCaseStudy(leadProject.slug, leadProject.title)}
                  >
                    Read Case Study <ArrowRight size={15} />
                  </button>
                  {leadProject.githubUrl && (
                    <a
                      href={leadProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-ext-link"
                      onClick={() => void trackEvent('github_click', leadProject.title)}
                    >
                      Source <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        )}

        {/* Secondary Editorial Grid */}
        {restProjects.length > 0 && (
          <div className="projects-editorial-grid">
            {restProjects.map((project, idx) => {
              const num = `P—0${idx + 2}`;
              return (
                <Reveal key={project.id} delay={idx * 0.06}>
                  <article className="project-editorial-item">
                    <div
                      className="project-editorial-item__media"
                      onClick={() => handleOpenCaseStudy(project.slug, project.title)}
                    >
                      {project.thumbnailUrl ? (
                        <img
                          src={project.thumbnailUrl}
                          alt={`${project.title} preview`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="project-media-placeholder">
                          <span className="project-media-placeholder__num">{num}</span>
                          <span className="project-media-placeholder__cat">{project.category}</span>
                        </div>
                      )}
                    </div>

                    <div className="project-meta-line">
                      <span>{num}</span>
                      <span>{project.date}</span>
                    </div>

                    <h3 className="project-editorial-item__title">{project.title}</h3>
                    <p className="project-editorial-item__desc">{project.shortDescription}</p>
                    <p className="project-tech-line">{project.technologies.join(' · ')}</p>

                    <div className="project-actions">
                      <button
                        className="project-read-link"
                        onClick={() => handleOpenCaseStudy(project.slug, project.title)}
                      >
                        Read Case Study <ArrowRight size={14} />
                      </button>
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-ext-link"
                          onClick={() => void trackEvent('github_click', project.title)}
                        >
                          GitHub <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

import React, { useEffect } from 'react';
import { ArrowLeft, Calendar, ExternalLink, Github } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { SeoManager } from '../../components/common/SeoManager';
import { trackEvent } from '../../services/analytics/tracker';
import './ProjectDetailsPage.css';

export const ProjectDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { projects } = usePortfolio();
  const project = projects.find((p) => p.slug === slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (project) {
      void trackEvent('page_view', `/projects/${project.slug}`);
    }
  }, [project]);

  if (!project) {
    return (
      <main className="container case-study-notfound">
        <div className="glass-card case-study-notfound__card">
          <h1>Project Not Found</h1>
          <p>The requested project case study does not exist or has not been published.</p>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={16} /> Back to Portfolio
          </Link>
        </div>
      </main>
    );
  }

  const textSections: { title: string; content?: string }[] = [
    { title: 'Project Overview', content: project.overview },
    { title: 'Problem Statement', content: project.problemStatement },
    { title: 'Motivation', content: project.motivation },
    { title: 'System Architecture', content: project.systemArchitecture },
    { title: 'Data Collection', content: project.dataCollection },
    { title: 'Data Preprocessing', content: project.dataPreprocessing },
    { title: 'Model Development', content: project.modelDevelopment },
    { title: 'Model Implementation', content: project.modelImplementation },
    { title: 'Training Process', content: project.trainingProcess },
    { title: 'Validation', content: project.validation },
    { title: 'Evaluation', content: project.evaluation },
  ].filter((s) => Boolean(s.content));

  const listSections: { title: string; items?: string[] }[] = [
    { title: 'Objectives', items: project.objectives },
    { title: 'Complete Workflow', items: project.workflow },
    { title: 'Results', items: project.results },
    { title: 'Challenges', items: project.challenges },
    { title: 'Solutions', items: project.solutions },
    { title: 'Future Improvements', items: project.futureImprovements },
  ].filter((s) => s.items && s.items.length > 0);

  return (
    <main className="case-study-page">
      <SeoManager
        title={`${project.title} | Gokul Kiran Radhakrishnan`}
        description={project.shortDescription}
        project={project}
      />

      <div className="container case-study-container">
        <Link to="/#projects" className="case-study-back">
          <ArrowLeft size={16} /> Back to Projects
        </Link>

        <header className="glass-card case-study-hero">
          <div className="case-study-hero__meta">
            <span className="badge">{project.category}</span>
            <span className="case-study-date">
              <Calendar size={14} /> {project.date}
            </span>
          </div>
          <h1>{project.title}</h1>
          <p className="case-study-lead">{project.shortDescription}</p>

          <div className="case-study-tech">
            {project.technologies.map((t) => (
              <span key={t} className="badge">
                {t}
              </span>
            ))}
          </div>

          <div className="case-study-links">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                onClick={() => void trackEvent('github_click', project.title)}
              >
                <Github size={16} /> GitHub Repository
              </a>
            )}
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <ExternalLink size={16} /> Live Demonstration
              </a>
            )}
          </div>
        </header>

        <div className="case-study-sections">
          {textSections.map((sec) => (
            <section key={sec.title} className="glass-card case-study-card">
              <h2>{sec.title}</h2>
              <p>{sec.content}</p>
            </section>
          ))}

          {listSections.map((sec) => (
            <section key={sec.title} className="glass-card case-study-card">
              <h2>{sec.title}</h2>
              <ul>
                {sec.items!.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </section>
          ))}

          {project.screenshots && project.screenshots.length > 0 && (
            <section className="glass-card case-study-card">
              <h2>Screenshots</h2>
              <div className="case-study-gallery">
                {project.screenshots.map((img, i) => (
                  <figure key={i} className="case-study-figure">
                    <img src={img.url} alt={img.caption || `${project.title} screenshot ${i + 1}`} />
                    {img.caption && <figcaption>{img.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {project.architectureDiagrams && project.architectureDiagrams.length > 0 && (
            <section className="glass-card case-study-card">
              <h2>Architecture Diagrams</h2>
              <div className="case-study-gallery">
                {project.architectureDiagrams.map((img, i) => (
                  <figure key={i} className="case-study-figure">
                    <img src={img.url} alt={img.caption || `${project.title} architecture ${i + 1}`} />
                    {img.caption && <figcaption>{img.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
};

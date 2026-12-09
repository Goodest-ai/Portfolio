import { useRef } from 'react';
import { projects, type Project } from './content';
import { useDialog } from './useDialog';

export default function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className="house-overlay" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={ref} className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="project-dialog-title">
        <button className="house-close" onClick={onClose} aria-label="Close project details">×</button>
        <div className="project-dialog-top"><span>Project notes</span><span>{project.number} / {String(projects.length).padStart(2, '0')}</span></div>
        <span className="project-dialog-suit" aria-hidden="true">{project.suit}</span>
        <p className="project-dialog-category">{project.category}</p>
        <h2 id="project-dialog-title">{project.title}</h2>
        <p className="project-dialog-summary">{project.summary}</p>
        <div className="project-dialog-facts">{project.facts.map((fact) => <div key={fact.label}><strong>{fact.value}</strong><span>{fact.label}</span></div>)}</div>
        <p className="project-dialog-description">{project.description}</p>
        <ul className="project-dialog-skills" aria-label="Skills used">{project.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
        <div className="project-dialog-actions">
          {project.link ? <a className="house-action" href={project.link} target="_blank" rel="noreferrer">Explore the repository <span aria-hidden="true">↗</span></a> : <a className="house-action" href={`mailto:24b0711@iitb.ac.in?subject=${encodeURIComponent(`Let's talk about ${project.title}`)}`}>Discuss the research <span aria-hidden="true">↗</span></a>}
          <button className="house-text-action" onClick={onClose}>Back to projects</button>
        </div>
      </div>
    </div>
  );
}

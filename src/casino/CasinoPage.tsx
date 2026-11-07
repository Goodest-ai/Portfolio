import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { featuredProjects, projects } from './content';
import CurrentWork from './CurrentWork';
import ComedyInterlude from './ComedyInterlude';
import SlotMachine from './SlotMachine';
import ProjectMechanism from './ProjectMechanism';
import usePortfolioMotion from './usePortfolioMotion';
import './casino.css';

type CasinoPageProps = {
  onOpenMap: () => void;
  onOpenProject: (id: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
};

const PLAYGROUND_ENABLED = false;
const AfterHoursStudy = lazy(() => import('./AfterHoursStudy'));
const storyNotes = [
  { method: 'Dealer GEX, Vanna, and Charm inform order slicing. Five executors are compared against VWAP, with bootstrap confidence intervals and walk-forward evaluation.', context: 'RESEARCH EXPERIENCE / IITB × CITADEL SECURITIES QUANT RESEARCH LAB', note: 'The confidence interval is doing the emotional labour.' },
  { method: 'Pairs, low-volatility equities, and gold share a risk budget through inverse-volatility allocation, volatility targeting, and daily rebalancing.', context: 'RESEARCH EXPERIENCE / PORTFOLIO CONSTRUCTION', note: 'Getting different things to disagree productively.' },
  { method: 'Bollinger bands, RSI, and VWAP with EMA filters meet order execution and position management. ATR exits make the risk rules explicit; walk-forward evaluation checks the signals.', context: 'INDEPENDENT PROJECT / PYTHON + ZERODHA KITE', note: 'The stop-loss is allowed to hurt my feelings.' },
];

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'} stroke="currentColor" strokeWidth="1.5" /></svg>;
}

function FieldNotes() {
  return <aside className="cp-dossier cp-dossier-compact" aria-label="A few field notes about Piyush">
    <div className="cp-dossier-top"><span>FIELD NOTES</span><span>PK / 01</span></div>
    <dl><div><dt>BASED AT</dt><dd>IIT Bombay, Mumbai</dd></div><div><dt>USUALLY THINKING ABOUT</dt><dd>Research, code, the next move.</dd></div><div><dt>OFF THE CLOCK</dt><dd>Chess. Poker. Good company.</dd></div></dl>
    <p className="cp-dossier-note">This is the professional website. It was briefly left unsupervised.</p>
  </aside>;
}

function StudyFallback() {
  return <div className="cp-study-fallback"><div className="cp-study-fallback-glow" aria-hidden="true" /><div className="cp-study-fallback-copy"><span>AFTER HOURS / PIYUSH KARIWAL</span><h1>Piyush Kariwal.</h1><p>Research, code, and a few moves ahead.</p><a href="#research">Explore the work <Arrow /></a></div><span className="cp-study-fallback-mark" aria-hidden="true">♞</span></div>;
}

class StudyBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StudyFallback /> : this.props.children; }
}

export default function CasinoPage({ onOpenMap, onOpenProject, soundEnabled, onToggleSound }: CasinoPageProps) {
  const root = useRef<HTMLDivElement>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  usePortfolioMotion(root);
  const [overStudy, setOverStudy] = useState(true);
  const [onPaper, setOnPaper] = useState(false);
  useEffect(() => {
    const study = document.getElementById('home');
    if (!study || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setOverStudy(entry.isIntersecting), { rootMargin: '-64px 0px 0px' });
    observer.observe(study);
    return () => observer.disconnect();
  }, []);

  return <div className="casino-page" ref={root}>
    <div className="cp-scroll-progress" data-scroll-progress aria-hidden="true" />
    <header className={`cp-header${overStudy && !onPaper ? ' is-over-study' : ''}`}>
      <a href="#home" className="cp-brand" aria-label="Piyush Kariwal, home"><strong>Piyush Kariwal<span>.</span></strong><small>RESEARCH, CODE &amp; OTHER PURSUITS</small></a>
      <nav className="cp-navigation" aria-label="Main navigation"><a href="#research">The work <span>01</span></a><a href="#person">The person <span>02</span></a><a href="https://github.com/Goodest-ai" target="_blank" rel="noreferrer">GitHub <Arrow diagonal /></a></nav>
      <a href="#contact" className="cp-nav-contact">Say hello <Arrow diagonal /></a>
    </header>

    <main>
      <section className="cp-study-shell" id="home" aria-label="Piyush Kariwal's after-hours study"><StudyBoundary><Suspense fallback={<StudyFallback />}><AfterHoursStudy onOpenMap={onOpenMap} onPaper={setOnPaper} /></Suspense></StudyBoundary></section>

      <section className="cp-research cp-section" id="research" aria-labelledby="cp-research-title">
        <div className="cp-section-heading" data-reveal><div><p className="cp-eyebrow">01 / THE WORK</p><h2 id="cp-research-title">The work.<br />{' '}<em>Evidence attached.</em></h2></div><p>Selected research and engineering.<br />{' '}The methods, the results, and what actually got built.</p></div>
        <div className="cp-work-stories">{featuredProjects.map((project, index) => <article className={`cp-work-story cp-work-story-${index + 1}`} data-work-story id={`work-${project.id}`} key={project.id}>
          <div className="cp-story-meta"><span>{project.number} / {project.category}</span><span>{storyNotes[index].context}</span></div>
          <div className="cp-story-grid">
            <div className="cp-story-heading"><h3>{project.title}</h3><p>{project.summary}</p><button className="cp-text-link" onClick={() => onOpenProject(project.id)}>Read the project <Arrow diagonal /></button></div>
            <div className="cp-story-body"><h4>THE METHOD</h4><p>{storyNotes[index].method}</p><div className="cp-story-facts">{project.facts.slice(0, 2).map(fact => <div key={fact.label}><strong>{fact.value}</strong><span>{fact.label}</span></div>)}</div><p className="cp-study-note">{index === 1 ? 'Reported study results · out of sample, 2024–26.' : index === 0 ? 'Evaluation across approximately 1,800 parent orders.' : 'Figures refer to the project’s reported study.'}</p>{project.link && <a className="cp-story-repo" href={project.link} target="_blank" rel="noreferrer">View source on GitHub <Arrow diagonal /></a>}</div>
          </div>
          <ProjectMechanism type={index === 0 ? 'execution' : index === 1 ? 'portfolio' : 'trading'} />
          <div className="cp-story-foot"><span>{project.skills.slice(0, 3).join(' / ')}</span><aside>{storyNotes[index].note}</aside></div>
        </article>)}</div>
        <div className="cp-more-work" data-reveal><p>Also: cricket probabilities, poker vision,<br />{' '}a chess engine, and other reasonable rabbit holes.</p><button className="cp-text-link" onClick={() => setArchiveOpen(!archiveOpen)} aria-expanded={archiveOpen} aria-controls="cp-complete-deck">{archiveOpen ? 'Close project index' : `All ${projects.length} projects`}<span aria-hidden="true">{archiveOpen ? '−' : '+'}</span></button></div>
        {archiveOpen && <div className="cp-archive" id="cp-complete-deck">{projects.map(project => <button className="cp-archive-row" onClick={() => onOpenProject(project.id)} key={project.id}><span>{project.number}</span><span><strong>{project.title}</strong><small>{project.summary}</small></span><span className="cp-archive-category">{project.category}</span><Arrow diagonal /></button>)}</div>}
      </section>

      <section className="cp-strategy-feature" aria-labelledby="cp-strategy-title">
        <div className="cp-strategy-index" aria-hidden="true"><span>FIELD NOTE / 01</span><span>PUBLIC RECORD</span></div>
        <div className="cp-strategy-copy"><p className="cp-eyebrow">A STRATEGY MONITOR</p><h2 id="cp-strategy-title">The strategy.<br /><em>The receipts.</em></h2><p>A public record of forward paper performance, shown against the NIFTY 50. Historical replay is presented separately.</p></div>
        <a className="cp-strategy-link" href="https://piyush-portfolio-monitor.vercel.app/" target="_blank" rel="noreferrer">Explore the results <Arrow diagonal /></a>
        <span className="cp-strategy-mark" aria-hidden="true">↗</span>
      </section>

      <div className="cp-github-live" id="github"><CurrentWork /></div>
      <section className="cp-intro cp-section" id="person" aria-label="Introduction"><div className="cp-intro-main" data-reveal><p className="cp-eyebrow">THE PERSON BEHIND THE DESK</p><h2>I take my work seriously.<br /><em>Myself? Depends on the day.</em></h2><p className="cp-intro-lede">I’m <strong>Piyush Kariwal.</strong> An IIT Bombay student working across quantitative research and software. I like a good question, a working system, and people who’ll stay for the post-game argument.</p><div className="cp-hero-actions"><a href="#contact" className="cp-button">Pull up a chair <Arrow /></a><a href="#about" className="cp-text-link">Personal footnotes <Arrow diagonal /></a></div></div><FieldNotes /></section>
      <ComedyInterlude />

      <section className="cp-about cp-section" id="about" aria-labelledby="cp-about-title">
        <div className="cp-section-heading" data-reveal><div><p className="cp-eyebrow">02 / PERSONAL FOOTNOTES</p><h2 id="cp-about-title">There is a person<br />{' '}<em>attached to the projects.</em></h2></div><span className="cp-about-note">Peer reviewed by friends.<br />{' '}Results were mixed.</span></div>
        <div className="cp-personality-grid"><div className="cp-about-intro" data-reveal><p>I study Civil Engineering at IIT Bombay and Data Science &amp; Applications at IIT Madras. I’ve explored execution research and portfolio construction at the IITB × Citadel Securities Quant Research Lab.</p><p>I’m drawn to the overlap between mathematics and making things. I care about doing good work, asking better questions, and finding out what an idea can survive.</p><p>I also like a party, a long evening with friends, and a sitcom reference deployed with unnecessary confidence. Range is important.</p><span className="cp-personal-signature">Piyush Kariwal.</span></div><div className="cp-personality-notes" data-reveal><article><span>i. CHESS</span><h3>I can explain the position.<br />{' '}<em>The chess clock has other plans.</em></h3><p>Patience, calculation, and the occasional elegant plan that the other person rudely refuses to cooperate with.</p></article><article><span>ii. POKER</span><h3>Comfortable with uncertainty.<br />{' '}<em>Less so with bad table etiquette.</em></h3><p>A good mix of probabilities, people, and decisions where you don’t get to know everything first.</p></article><article><span>iii. GOOD COMPANY</span><h3>Excellent at committing to the bit.<br />{' '}<em>Even when the room votes against it.</em></h3><p>My kind of sitcom energy: Brooklyn Nine-Nine, How I Met Your Mother, and Modern Family. A room-wide sigh at my dad joke still counts as audience participation.</p></article></div></div>
      </section>

      {PLAYGROUND_ENABLED && <section className="cp-playground cp-section" id="skills" aria-labelledby="cp-playground-title"><details className="cp-play-disclosure"><summary><span><span className="cp-eyebrow">OPTIONAL SIDE QUEST</span><strong id="cp-playground-title">A small break from the serious stuff.</strong></span><span className="cp-play-open">Enter the playground <span aria-hidden="true">+</span></span></summary><div className="cp-play-content"><div className="cp-play-intro"><p>A skill machine, a secret study, and a little magic.<br />{' '}Because a portfolio can have a sense of humor.</p><button className="cp-sound" onClick={onToggleSound} aria-pressed={soundEnabled}>Sound {soundEnabled ? 'on' : 'off'}<span aria-hidden="true">{soundEnabled ? '◉' : '○'}</span></button></div><SlotMachine onOpenProject={onOpenProject} soundEnabled={soundEnabled} /><div className="cp-secret-entry"><div><span className="cp-eyebrow">JUST AROUND THE CORNER</span><h3>There’s a room<br />{' '}that’s a little hard to find.</h3><p>The map is unusually helpful. The portrait has opinions.</p></div><button className="cp-text-link" id="cp-secret-entry" onClick={onOpenMap}>Find your way in <Arrow diagonal /></button></div></div></details></section>}

      <section className="cp-contact cp-section" id="contact" aria-labelledby="cp-contact-title"><div className="cp-contact-lamp" aria-hidden="true"><span className="cp-lamp-shade" /><span className="cp-lamp-neck" /><span className="cp-lamp-base" /></div><div className="cp-contact-top" data-reveal><p className="cp-eyebrow">03 / AFTER HOURS</p><span>OPEN TO A GOOD CONVERSATION <Arrow diagonal /></span></div><h2 id="cp-contact-title" data-reveal>Interesting problem?<br />{' '}<em>Pull up a chair.</em></h2><div className="cp-contact-bottom" data-reveal><p>Research, engineering, an interesting problem.<br />{' '}I will try to resist opening with a statistical joke.</p><div className="cp-contact-links"><a href="mailto:24b0711@iitb.ac.in" className="cp-email">24b0711@iitb.ac.in <Arrow diagonal /></a><a href="https://www.linkedin.com/in/piyush-kariwal-7a395717b" target="_blank" rel="noreferrer">LinkedIn <Arrow diagonal /></a></div></div></section>
    </main>
    <footer className="cp-footer"><span>PIYUSH KARIWAL © {new Date().getFullYear()}</span><span>END OF PAGE. THE TANGENTS CONTINUE IN PERSON.</span><button className="cp-floorplan-clue" type="button" onClick={onOpenMap} aria-label="Open the portfolio floor plan">P.S. This page has a floor plan.</button><a href="#home">Back to the beginning ↑</a></footer>
  </div>;
}

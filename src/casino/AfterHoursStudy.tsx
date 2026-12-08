import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import StudyStage from './after-hours/StudyStage';
import { featuredProjects } from './content';
import './after-hours-study.css';

type DeskObject = 'lamp' | 'card' | 'knight';
const discoveryKey = 'pk-after-hours-discoveries-v1';
const firstFlip = 'It’s a nine. It has been staring at that drawer all evening.';
const jokes = [
  'I asked the deck for a sign. It suggested a larger sample size.',
  'A perfectly fair shuffle. A deeply personal losing streak.',
  'My risk model did not account for someone saying “one more round.”',
  'The ace has been face down for six hours. Excellent poker face.',
];

function canRender() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

class StudyBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function StillLife() {
  return <div className="ah-still" aria-hidden="true">
    <svg viewBox="0 0 1400 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ah-wall" x2="0" y2="1"><stop stopColor="#171b24" /><stop offset="1" stopColor="#1c1f27" /></linearGradient>
        <linearGradient id="ah-wood" x2=".2" y2="1"><stop stopColor="#634331" /><stop offset=".6" stopColor="#3e2924" /><stop offset="1" stopColor="#1d1714" /></linearGradient>
        <radialGradient id="ah-light"><stop stopColor="#e6b87d" stopOpacity=".38" /><stop offset="1" stopColor="#b78142" stopOpacity="0" /></radialGradient>
        <linearGradient id="ah-ivory"><stop stopColor="#f3e4c4" /><stop offset="1" stopColor="#a28e76" /></linearGradient>
        <filter id="ah-soft"><feGaussianBlur stdDeviation="18" /></filter>
      </defs>
      <path fill="url(#ah-wall)" d="M0 0h1400v900H0z" />
      <path fill="#263044" opacity=".65" d="M1110 90h230v350h-230z" /><path stroke="#12141a" strokeWidth="14" d="M1225 90v350m-115-170h230" />
      <path stroke="#74533b" strokeWidth="2" opacity=".3" d="M0 430h1400M140 430v400m300-400v400m300-400v400m300-400v400" />
      <path fill="url(#ah-wood)" stroke="#805c3c" strokeWidth="2" d="m235 470 720-100 530 330-932 186L235 550Z" />
      <path fill="#241b17" d="m235 550 318 336 932-186v34L553 920 235 586Z" />
      <path fill="#1f3a2e" stroke="#8e6b4e" d="m480 500 464-68 339 205-589 116Z" />
      <ellipse cx="860" cy="560" rx="470" ry="270" fill="url(#ah-light)" />
      <ellipse cx="949" cy="654" rx="115" ry="30" fill="#0a0c10" opacity=".7" filter="url(#ah-soft)" />
      <g transform="translate(790 477) rotate(-9)"><path fill="#431c19" stroke="#b09a70" d="M0 0h180l87 195H53Z" /><path fill="#e1d2b0" d="m8 8 165-1 80 175-192 9Z" /><path stroke="#947c60" opacity=".5" d="m45 60 138-5m-126 32 138-5m-127 32 138-5m-126 32 138-5" /></g>
      <g transform="translate(1072 650) rotate(13)"><rect width="64" height="92" rx="4" fill="#eee2c7" /><text x="9" y="25" fill="#a8433a" fontFamily="Georgia" fontSize="21">9</text><text x="30" y="65" textAnchor="middle" fill="#a8433a" fontSize="36">♦</text></g>
      <g transform="translate(1185 400) scale(.6)"><ellipse cx="0" cy="235" rx="62" ry="20" fill="#b0a28c" /><path fill="url(#ah-ivory)" d="M-49 220h98c-17-42-4-69-6-112-2-43-23-77-54-88l-21-19-6 31-37 43-5 22 22 10 33-24c15 41-12 70-24 97Z" /><circle cx="-25" cy="54" r="4" fill="#2b2a2a" /><ellipse cx="0" cy="220" rx="50" ry="11" fill="#c7b797" /></g>
      <g transform="translate(610 190)"><ellipse cx="0" cy="300" rx="69" ry="20" fill="#b5a080" /><path stroke="#a08b66" strokeWidth="10" fill="none" d="M0 292V110c0-70 90-90 200-82" /><path fill="#26332c" stroke="#a38b5c" strokeWidth="3" d="m196 0 60-3 66 74-188 16Z" /><ellipse cx="228" cy="80" rx="92" ry="13" fill="#ffd9a0" opacity=".85" /><path fill="#ffcf94" opacity=".07" d="M136 86h184l130 260H40Z" /></g>
      <path fill="#0b0d12" opacity=".15" d="M0 0h1400v900H0z" />
    </svg>
  </div>;
}

function savedDiscoveries(): DeskObject[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(discoveryKey) || '[]');
    return Array.isArray(stored) ? [...new Set(stored.filter((item): item is DeskObject => ['lamp', 'card', 'knight'].includes(item)))] : [];
  } catch { return []; }
}

export default function AfterHoursStudy({ onOpenMap, onPaper }: { onOpenMap: () => void; onPaper?: (onPaper: boolean) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const captions = useRef<Array<HTMLDivElement | null>>([]);
  const chrome = useRef<Array<HTMLElement | null>>([]);
  const paper = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const invalidate = useRef<(() => void) | null>(null);
  const [webgl, setWebgl] = useState(canRender);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 700px)').matches);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [lamp, setLamp] = useState(true);
  const [flip, setFlip] = useState(0);
  const [knight, setKnight] = useState(() => savedDiscoveries().includes('knight'));
  const [discoveries, setDiscoveries] = useState<DeskObject[]>(savedDiscoveries);
  const [status, setStatus] = useState('Three small distractions. Entirely intentional.');
  const [toast, setToast] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const fail = useCallback(() => setWebgl(false), []);
  const sceneReady = useCallback((request: (() => void) | null) => { invalidate.current = request; if (request) { setReady(true); request(); } }, []);
  const inspect = useCallback((object: DeskObject, fromPanel = false) => {
    setDiscoveries(previous => {
      if (previous.includes(object)) return previous;
      const next = [...previous, object];
      try { localStorage.setItem(discoveryKey, JSON.stringify(next)); } catch { /* Private browsing can keep discoveries for this visit. */ }
      return next;
    });
    if (object === 'lamp') {
      setLamp(value => !value);
      setStatus(lamp ? 'Lights out. The notebook has started confessing.' : 'Lights on. Nobody saw anything.');
    }
    if (object === 'card') {
      setFlip(value => value + 1);
      setStatus(flip === 0 ? firstFlip : jokes[(flip - 1) % jokes.length]);
    }
    if (object === 'knight') {
      setKnight(true);
      setStatus('Two back, one across. A legal move, and a rather useful drawer.');
      setToolsOpen(true);
    }
    if (!fromPanel) setToast(true);
    invalidate.current?.();
  }, [flip, lamp]);
  const openProject = useCallback((index: number) => {
    document.getElementById(`work-${featuredProjects[index]?.id}`)?.scrollIntoView();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(false), 7000);
    return () => window.clearTimeout(timer);
  }, [toast, status]);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 700px)');
    const preferences = () => { setReducedMotion(motion.matches); setCompact(small.matches); };
    motion.addEventListener('change', preferences); small.addEventListener('change', preferences);
    return () => { motion.removeEventListener('change', preferences); small.removeEventListener('change', preferences); };
  }, []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    if (reducedMotion) {
      progress.current = 0;
      element.style.setProperty('--ah-progress', '0');
      const opening = captions.current[0];
      if (opening) { opening.style.opacity = '1'; opening.style.visibility = 'visible'; opening.style.transform = 'none'; }
      return;
    }
    let frame = 0, target = 0, running = false, inView = false, last = 0, wasOnPage = false;
    const paint = () => {
      const p = progress.current;
      const step = THREE.MathUtils.smoothstep;
      // Each caption is fully gone before the next one starts, so headlines never double up.
      const weights = [1 - step(p, .1, .17), step(p, .24, .3) * (1 - step(p, .5, .55)), step(p, .6, .66) * (1 - step(p, .79, .835))];
      captions.current.forEach((caption, index) => {
        if (!caption) return;
        caption.style.opacity = String(weights[index]);
        caption.style.transform = `translateY(${(1 - weights[index]) * 18}px)`;
        caption.style.visibility = weights[index] < .01 ? 'hidden' : 'visible';
      });
      element.style.setProperty('--ah-progress', String(p));
      // The camera lands on the page at .94 (see DIVE in StudyStage) and the lamp dims until .985;
      // the night page takes over once the scene is already dark.
      if (paper.current) paper.current.style.opacity = String(step(p, .962, .992));
      element.style.setProperty('--ah-dim', String(step(p, .2, .28) * (1 - step(p, .79, .85))));
      element.style.setProperty('--ah-land', String(step(p, .8, .93)));
      const onPage = p > .96;
      if (onPage !== wasOnPage) { wasOnPage = onPage; onPaper?.(onPage); }
      const uiHidden = p > .9;
      chrome.current.forEach(item => { if (item) { item.style.opacity = String(1 - step(p, .84, .9)); item.style.visibility = uiHidden ? 'hidden' : 'visible'; } });
      const openingLine = chrome.current[0];
      if (openingLine) { openingLine.style.opacity = String(1 - step(p, .04, .12)); openingLine.style.visibility = p > .12 ? 'hidden' : 'visible'; }
    };
    const measure = () => {
      const rect = element.getBoundingClientRect();
      target = THREE.MathUtils.clamp(-rect.top / Math.max(1, rect.height - window.innerHeight), 0, 1);
    };
    const animate = (time: number) => {
      frame = 0; if (!running) return;
      const delta = last ? Math.min(time - last, 50) : 16; last = time;
      progress.current += (target - progress.current) * (1 - Math.exp(-delta / 90));
      if (Math.abs(target - progress.current) < .0004) progress.current = target;
      paint(); invalidate.current?.();
      if (progress.current !== target) frame = requestAnimationFrame(animate); else last = 0;
    };
    const update = () => {
      measure();
      if (!running) { progress.current = target; paint(); return; }
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const visibility = () => {
      running = inView && !document.hidden; setActive(running);
      if (!running && frame) { cancelAnimationFrame(frame); frame = 0; last = 0; }
      update();
    };
    const scroll = () => { if (running) update(); };
    const observer = new IntersectionObserver(entries => { inView = entries.some(entry => entry.isIntersecting); visibility(); }, { threshold: 0 });
    observer.observe(element);
    const resize = new ResizeObserver(update); resize.observe(element);
    window.addEventListener('scroll', scroll, { passive: true }); window.addEventListener('resize', update, { passive: true }); document.addEventListener('visibilitychange', visibility);
    update();
    return () => { if (frame) cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', update); document.removeEventListener('visibilitychange', visibility); onPaper?.(false); };
  }, [reducedMotion, onPaper]);

  const showScene = webgl && !reducedMotion;
  return <div ref={host} className={`ah-study${ready && showScene ? ' ah-ready' : ''}${reducedMotion ? ' ah-static' : ''}${lamp ? '' : ' ah-late'}`} data-motion-isolated>
    <div className="ah-stage" onPointerMove={event => {
      if (event.pointerType !== 'mouse' || reducedMotion || !active) return;
      const rect = event.currentTarget.getBoundingClientRect();
      pointer.current = { x: (event.clientX - rect.left) / rect.width - .5, y: (event.clientY - rect.top) / rect.height - .5 };
      invalidate.current?.();
    }} onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; invalidate.current?.(); }}>
      <StillLife />
      {showScene && <div className="ah-canvas" aria-hidden="true">
        <StudyBoundary onFailure={fail}><Suspense fallback={null}>
          <Canvas shadows dpr={[1, compact ? 1.25 : 1.5]} frameloop={active ? 'demand' : 'never'} camera={{ position: [0, 2.3, 10], fov: 31, near: .1, far: 60 }} gl={{ antialias: true, alpha: false, powerPreference: 'default', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1 }}>
            <StudyStage progress={progress} pointer={pointer} lamp={lamp} flip={flip} knight={knight} compact={compact} onObject={inspect} onProject={openProject} onReady={sceneReady} onFailure={fail} />
          </Canvas>
        </Suspense></StudyBoundary>
      </div>}
      <div className="ah-atmosphere" aria-hidden="true" />
      <div className="ah-copy ah-opening" ref={node => { captions.current[0] = node; }}>
        <p className="ah-eyebrow"><span className="ah-live-dot" /> Piyush Kariwal <span className="ah-eyebrow-divider">/</span> After hours</p>
        <h1>A few calculated<br />decisions.<br /><em>Several<br className="ah-desktop-break" /> questionable ones.</em></h1>
        <p className="ah-description">IIT Bombay. Quantitative research, software, and strong opinions about game night.</p>
      </div>
      {!reducedMotion && <>
        <div className="ah-copy ah-chapter" ref={node => { captions.current[1] = node; }} style={{ opacity: 0, visibility: 'hidden' }}>
          <p className="ah-eyebrow">01 / The open question</p><h2>It usually starts<br />with <em>“what if?”</em></h2><p className="ah-description">A notebook, a small experiment,<br />and no promise of an early night.</p>
        </div>
        <div className="ah-copy ah-chapter ah-chapter-deal" ref={node => { captions.current[2] = node; }} style={{ opacity: 0, visibility: 'hidden' }}>
          <p className="ah-eyebrow">02 / The next move</p><h2>Curiosity is useful.<br /><em>So is finishing.</em></h2>
          <ul className="ah-deal">{featuredProjects.map(project => <li key={project.id}><a href={`#work-${project.id}`}><span aria-hidden="true">{project.suit}</span>{project.title}<span aria-hidden="true">↓</span></a></li>)}</ul>
        </div>
      </>}
      <div className="ah-paper" ref={paper} aria-hidden="true" />
      <p className="ah-bottomline" ref={node => { chrome.current[0] = node; }}>A look inside my head.<br /><span>Mind the loose pieces.</span></p>
      <a className="ah-skip" href="#research" ref={node => { chrome.current[1] = node; }}>Skip to the work <span aria-hidden="true">↓</span></a>
      <div className="ah-objects" ref={node => { chrome.current[2] = node; }} onKeyDown={event => { if (event.key === 'Escape' && toolsOpen) { event.stopPropagation(); setToolsOpen(false); } }}>
        {toolsOpen && <div className="ah-object-panel" id="ah-object-controls">
          <p className="ah-panel-label">A few things are worth a closer look.</p>
          <div className="ah-object-buttons">
            <button type="button" aria-pressed={!lamp} onClick={() => inspect('lamp', true)}><span aria-hidden="true">◒</span> The lamp <i aria-hidden="true">{discoveries.includes('lamp') ? '✓' : '↗'}</i></button>
            <button type="button" onClick={() => inspect('card', true)}><span aria-hidden="true">♦</span> That card <i aria-hidden="true">{discoveries.includes('card') ? '✓' : '↗'}</i></button>
            <button type="button" aria-pressed={knight} onClick={() => inspect('knight', true)}><span aria-hidden="true">♞</span> Your move <i aria-hidden="true">{discoveries.includes('knight') ? '✓' : '↗'}</i></button>
          </div>
          {knight && <div className="ah-drawer-note"><p>“Finally. Someone with a plan.”</p><button id="cp-study-map-trigger" type="button" onClick={onOpenMap}>Inspect the floor plan <span aria-hidden="true">↗</span></button></div>}
          {discoveries.length === 3 && <p className="ah-personal-note">You noticed the small things. So do I. I like ambitious questions, useful detours, and making something work a little better than it did yesterday.</p>}
        </div>}
        <p className={`ah-status${toolsOpen || toast ? ' is-shown' : ''}`} role="status" aria-live="polite">{status}</p>
        <button type="button" className="ah-objects-toggle" aria-expanded={toolsOpen} aria-controls="ah-object-controls" onClick={() => setToolsOpen(value => !value)}><span aria-hidden="true">✳</span> <b className="ah-toggle-long">Objects on the desk</b><b className="ah-toggle-short">On the desk</b> <span className="ah-count">{discoveries.length}/3</span><span aria-hidden="true">{toolsOpen ? '−' : '+'}</span></button>
      </div>
      <div className="ah-progress" aria-hidden="true" ref={node => { chrome.current[3] = node; }}><span /></div>
    </div>
  </div>;
}

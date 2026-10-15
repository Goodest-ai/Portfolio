import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import StudyScene, { type StudyObject } from './room/StudyScene';
import './room-nine.css';

type RoomNineProps = { onClose: () => void; soundEnabled: boolean; onDiscover: (id: string) => void };

const jokes = [
  'I asked a quant for a definite answer. They gave me a confidence interval.',
  'My portfolio and my houseplants have one thing in common: both require less interference than I think.',
  'Why did the statistician bring a ladder? To reach a higher level of confidence.',
  'I tried to diversify my jokes. Unfortunately, they were all highly correlated.',
  'The market has a sense of humour. Its timing could use some work.',
];
const objectNames: Record<StudyObject, string> = { portrait: 'The mischievous portrait', mirror: 'The enchanted mirror', notebook: 'The next move' };

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function canUseWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

function PortraitDrawing() {
  return <svg viewBox="0 0 180 240" aria-hidden="true">
    <defs><radialGradient id="r9-portrait-light"><stop stopColor="#87653e" /><stop offset="1" stopColor="#1c211b" /></radialGradient><linearGradient id="r9-portrait-skin"><stop stopColor="#826041" /><stop offset=".6" stopColor="#d2ad79" /><stop offset="1" stopColor="#a17b4f" /></linearGradient></defs>
    <path fill="url(#r9-portrait-light)" d="M0 0h180v240H0z" /><path fill="#282b25" d="M20 240q0-80 56-80h30q54 0 56 80" />
    <path fill="#c7b691" d="m74 158 17 31 17-31-6 57H82z" /><path fill="#6c342b" d="m87 185 8 0 4 44-8 11-7-13z" />
    <ellipse cx="91" cy="105" rx="34" ry="49" fill="url(#r9-portrait-skin)" /><path fill="#342d22" d="M58 106q-11-60 35-56 44-6 34 57l-9-29q-21 9-42-9-15 9-18 37" />
    <path d="m69 101 15-2m16 0 14-2m-24 12-4 16 9 2m-15 11q12 4 24-3" stroke="#765336" fill="none" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="76" cy="108" rx="9" ry="4" fill="#dbcda7" /><ellipse cx="107" cy="107" rx="9" ry="4" fill="#dbcda7" />
    <circle cx="78" cy="108" r="3" fill="#29261b" /><circle cx="109" cy="107" r="3" fill="#29261b" />
    <g fill="none" stroke="#ad9664"><ellipse cx="76" cy="108" rx="13" ry="9" /><ellipse cx="107" cy="107" rx="13" ry="9" /><path d="m89 107h5" /></g>
  </svg>;
}

function FlatStudy({ selected, onSelect }: { selected: StudyObject | null; onSelect: (object: StudyObject) => void }) {
  return <div className="r9-flat-study">
    <div className="r9-flat-wall" />
    <div className="r9-flat-light r9-flat-light-left" /><div className="r9-flat-light r9-flat-light-right" />
    <span className="r9-flat-plaque" aria-hidden="true">IX</span>
    <button className={`r9-flat-portrait ${selected === 'portrait' ? 'is-selected' : ''}`} onClick={() => onSelect('portrait')} aria-label="Explore the mischievous portrait">
      <PortraitDrawing /><span>The portrait</span>
    </button>
    <button className={`r9-flat-mirror ${selected === 'mirror' ? 'is-selected' : ''}`} onClick={() => onSelect('mirror')} aria-label="Explore the enchanted mirror">
      <span className="r9-flat-reflection" /><span>The mirror</span>
    </button>
    <div className="r9-flat-table"><span className="r9-flat-cards" aria-hidden="true">9 ♦</span>
      <button className="r9-flat-notebook" onClick={() => onSelect('notebook')} aria-label="Open The Next Move notebook">THE<br />NEXT MOVE<small>IX</small></button>
    </div>
    <p className="r9-flat-note">A quieter view of the study. Every secret is still here.</p>
  </div>;
}

function Reflection() {
  return <div className="r9-reflection-detail">
    <div className="r9-reflection-label"><span>THE FLATTERING CURVE</span><span>FICTIONAL</span></div>
    <svg viewBox="0 0 320 140" role="img" aria-label="A playful fictional curve rises with confidence, then curls back on itself. No investment data.">
      <path d="M24 15v102h277" stroke="currentColor" opacity=".23" fill="none" />
      <path d="M25 103C54 106 62 87 88 90S130 45 159 50 186 27 224 32 286 0 291 30 259 55 260 35" fill="none" stroke="#d9bd79" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m254 36 8-4-1 9" fill="none" stroke="#d9bd79" strokeWidth="2" />
      <text x="25" y="135" fill="currentColor" fontSize="9" letterSpacing="1.5">DISTANCE FROM REALITY →</text>
    </svg>
    <p>Remarkable. The closer you look, the less sensible it gets.</p>
    <small>A fictional reflection. No investment data.</small>
  </div>;
}

export default function RoomNine({ onClose, soundEnabled, onDiscover }: RoomNineProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const objectCard = useRef<HTMLElement>(null);
  const objectHeading = useRef<HTMLHeadingElement>(null);
  const roomButton = useRef<HTMLButtonElement>(null);
  const focusObjectAfterChange = useRef(false);
  const discovered = useRef(new Set<string>());
  const [selected, setSelected] = useState<StudyObject | null>(null);
  const [joke, setJoke] = useState(0);
  const [closer, setCloser] = useState(false);
  const [viewRevision, setViewRevision] = useState(0);
  const [webgl, setWebgl] = useState(canUseWebGL);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const reducedMotion = useReducedMotion();
  const failScene = useCallback(() => setWebgl(false), []);
  const sceneReady = useCallback(() => setReady(true), []);

  const selectObject = useCallback((object: StudyObject) => {
    if (object !== selected && objectCard.current?.contains(document.activeElement)) {
      focusObjectAfterChange.current = true;
    }
    if (object === 'portrait') setJoke(previous => selected === 'portrait' ? (previous + 1) % jokes.length : previous);
    setSelected(object); setViewRevision(previous => previous + 1);
    if (object !== 'notebook' && !discovered.current.has(object)) {
      discovered.current.add(object); onDiscover(object);
    }
  }, [selected, onDiscover]);

  useLayoutEffect(() => {
    if (focusObjectAfterChange.current) {
      focusObjectAfterChange.current = false;
      objectHeading.current?.focus({ preventScroll: true });
    }
  }, [selected]);

  useEffect(() => {
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton.current?.focus({ preventScroll: true });
    return () => { if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]') || [])
        .filter(element => element.getClientRects().length > 0);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !dialog.current?.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    const visibility = () => setVisible(!document.hidden);
    document.addEventListener('keydown', keydown, true); document.addEventListener('visibilitychange', visibility);
    return () => { document.removeEventListener('keydown', keydown, true); document.removeEventListener('visibilitychange', visibility); };
  }, [onClose]);

  const resetView = () => {
    if (objectCard.current?.contains(document.activeElement)) roomButton.current?.focus({ preventScroll: true });
    setSelected(null); setViewRevision(previous => previous + 1);
  };

  return <div className="room-nine" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="r9-title" aria-describedby="r9-description" data-sound={soundEnabled ? 'enabled' : 'disabled'}>
    <div className={`r9-scene ${hovered ? 'r9-scene-interactive' : ''}`} aria-hidden="true">
      {webgl ? <SceneBoundary onFailure={failScene}>
        <Suspense fallback={null}>
          <Canvas shadows dpr={[1, 1.5]} frameloop={visible ? 'demand' : 'never'} camera={{ position: [0, 3.25, 7.5], fov: 48, near: .1, far: 35 }} gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
            <StudyScene selected={selected} viewRevision={viewRevision} reducedMotion={reducedMotion} onSelect={selectObject} onReady={sceneReady} onFailure={failScene} onHover={setHovered} />
          </Canvas>
        </Suspense>
      </SceneBoundary> : null}
    </div>
    {!webgl && <FlatStudy selected={selected} onSelect={selectObject} />}
    <div className="r9-vignette" aria-hidden="true" />
    <header className="r9-header">
      <div><p className="r9-eyebrow">THE PRIVATE STUDY · IX</p><h1 id="r9-title">Room <em>9</em></h1><p id="r9-description">Some doors reward a little curiosity.</p></div>
      <button ref={closeButton} onClick={onClose} className="r9-close" aria-label="Leave Room 9"><span>BACK TO THE FLOOR</span><span aria-hidden="true">×</span></button>
    </header>
    {webgl && !ready && <div className="r9-loading" role="status"><span />Lighting the study…</div>}
    {!selected && <div className="r9-invitation"><span aria-hidden="true">✧</span><p>The portrait has opinions.<br />The mirror has an agenda.</p><small>Choose an object to begin.</small></div>}
    {selected && <section ref={objectCard} className="r9-object-card" aria-labelledby="r9-object-title">
      <div className="r9-card-heading"><p className="r9-eyebrow">{selected === 'portrait' ? 'A VERY DRY SENSE OF HUMOUR' : selected === 'mirror' ? 'OBJECTS MAY BE OVERCONFIDENT' : 'A PAGE LEFT OPEN'}</p><button onClick={resetView} aria-label="Close object detail and return to the whole room">×</button></div>
      <h2 ref={objectHeading} id="r9-object-title" tabIndex={-1}>{objectNames[selected]}</h2>
      {selected === 'portrait' && <>
        <blockquote aria-live="polite">“{jokes[joke]}”</blockquote>
        <button className="r9-text-button" onClick={() => setJoke(previous => (previous + 1) % jokes.length)}>One more, please <span aria-hidden="true">↻</span></button>
        <div className="r9-object-note"><span aria-hidden="true">↗</span><p>His eyes keep drifting toward the mirror. Apparently, it makes everyone look like a genius.</p></div>
        <button className="r9-secondary-button" onClick={() => selectObject('mirror')}>Inspect the mirror <span aria-hidden="true">→</span></button>
        <small className="r9-art-credit">An original fictional sitter. An entirely real appetite for bad jokes.</small>
      </>}
      {selected === 'mirror' && <>
        <blockquote>“Past performance may appear more attractive in this mirror.”</blockquote>
        <p className="r9-card-copy">A fine antique. Suspiciously generous with the flattering angles.</p>
        <button className="r9-secondary-button" onClick={() => setCloser(previous => !previous)} aria-expanded={closer} aria-controls="r9-mirror-detail">{closer ? 'Step back a little' : 'Look a little closer'} <span aria-hidden="true">{closer ? '−' : '+'}</span></button>
        {closer && <div id="r9-mirror-detail"><Reflection /></div>}
      </>}
      {selected === 'notebook' && <>
        <p className="r9-notebook-date">THE NEXT MOVE / A WORK IN PROGRESS</p>
        <p className="r9-notebook-copy">Build useful systems. Test the idea before getting attached to it. Keep asking better questions.</p>
        <p className="r9-card-copy">The next chapter is about turning curiosity into things people can actually use—and getting a little better at the craft along the way.</p>
        <div className="r9-notebook-signature">More to write. More to build.</div>
      </>}
    </section>}
    <footer className="r9-footer">
      <div className="r9-controls-copy"><span className="r9-control-mark" aria-hidden="true">↔</span><p>{webgl ? 'Drag to look around · scroll or pinch to zoom' : 'Explore the study with the objects below'}<small>Choose an object · Esc to leave</small></p></div>
      <nav className="r9-object-nav" aria-label="Explore the study">
        <button ref={roomButton} onClick={resetView} aria-pressed={!selected} className={!selected ? 'is-active' : ''}><span aria-hidden="true">⌂</span>Room</button>
        <button onClick={() => selectObject('portrait')} aria-pressed={selected === 'portrait'} className={selected === 'portrait' ? 'is-active' : ''}><span aria-hidden="true">▣</span>Portrait</button>
        <button onClick={() => selectObject('mirror')} aria-pressed={selected === 'mirror'} className={selected === 'mirror' ? 'is-active' : ''}><span aria-hidden="true">◊</span>Mirror</button>
        <button onClick={() => selectObject('notebook')} aria-pressed={selected === 'notebook'} className={selected === 'notebook' ? 'is-active' : ''}><span aria-hidden="true">▤</span>Next move</button>
      </nav>
      <span className="r9-room-number" aria-hidden="true">NO. 09</span>
    </footer>
    <span className="r9-sr-only" role="status" aria-live="polite">{selected ? `Exploring ${objectNames[selected]}.` : 'The whole study.'}</span>
  </div>;
}

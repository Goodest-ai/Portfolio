import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import SculptureScene from './sculpture/SculptureScene';
import './scroll-sculpture.css';

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

class SculptureBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function PaperSculpture() {
  return <div className="scroll-sculpture-paper">
    <svg viewBox="0 0 350 390" fill="none">
      <defs><linearGradient id="sculpture-paper-piece" x1="110" y1="90" x2="260" y2="300" gradientUnits="userSpaceOnUse"><stop stopColor="#f6f2e4" /><stop offset=".6" stopColor="#dedecb" /><stop offset="1" stopColor="#acb39a" /></linearGradient></defs>
      <ellipse cx="180" cy="342" rx="110" ry="14" fill="#37402d" opacity=".08" />
      <ellipse cx="180" cy="216" rx="130" ry="71" transform="rotate(-24 180 216)" stroke="#889970" strokeWidth=".8" />
      <g transform="translate(66 153) rotate(-14)"><rect width="68" height="98" rx="4" fill="#f5f0df" stroke="#a4ab94" /><text x="10" y="24" fill="#3a4430" fontFamily="Georgia,serif" fontSize="18">A</text><text x="34" y="65" fill="#3a4430" fontFamily="Georgia,serif" fontSize="38" textAnchor="middle">♠</text></g>
      <g transform="translate(254 156) rotate(17)"><rect width="68" height="98" rx="4" fill="#f5f0df" stroke="#a4ab94" /><text x="10" y="24" fill="#744456" fontFamily="Georgia,serif" fontSize="18">9</text><text x="34" y="65" fill="#744456" fontFamily="Georgia,serif" fontSize="38" textAnchor="middle">♦</text></g>
      <ellipse cx="185" cy="329" rx="72" ry="13" fill="#303a2b" /><path d="M113 318h144v11H113z" fill="#3d4735" /><ellipse cx="185" cy="317" rx="72" ry="13" fill="#c3c9b5" />
      <path d="M140 306h95c-12-28-9-47-6-73 6-47-13-83-45-98l-22 1-17-24-5 30-35 41-9 19 9 11 22 6 31-24c12 24 6 49-9 68-12 15-17 29-9 43Z" fill="url(#sculpture-paper-piece)" stroke="#9ca58c" strokeWidth="1.5" />
      <path d="M184 135c34 21 48 54 43 93l-10-10 7-16-12-9 6-15-13-10 1-15-15-5-7-13Z" fill="#3d4933" /><circle cx="145" cy="168" r="4" fill="#303a2b" /><path d="m103 202 19 3" stroke="#68745a" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="185" cy="306" rx="55" ry="10" fill="#d6dbc5" /><ellipse cx="185" cy="310" rx="61" ry="9" stroke="#778569" strokeWidth="3" />
    </svg>
  </div>;
}

export default function ScrollSculpture() {
  const host = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const invalidate = useRef<(() => void) | null>(null);
  const [webgl, setWebgl] = useState(supportsWebGL);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const sceneFailed = useCallback(() => setWebgl(false), []);
  const sceneReady = useCallback((requestFrame: (() => void) | null) => {
    invalidate.current = requestFrame;
    if (requestFrame) { setReady(true); requestFrame(); }
  }, []);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const element = host.current;
    if (!element || !webgl || reducedMotion) return;
    const section = element.closest('section') || element;
    const compact = matchMedia('(max-width: 900px)');
    let frame = 0;
    let previousTime = 0;
    let target = 0;
    let inView = false;
    let running = false;

    const measure = () => {
      const viewport = window.innerHeight;
      if (compact.matches) {
        // The mobile artwork sits below the heading: follow its own passage.
        const bounds = element.getBoundingClientRect();
        const top = bounds.top + window.scrollY;
        const start = Math.max(0, top - viewport * .85);
        const end = Math.max(start + 1, top + bounds.height - viewport * .15);
        target = THREE.MathUtils.clamp((window.scrollY - start) / (end - start), 0, 1);
      } else {
        const bounds = section.getBoundingClientRect();
        const start = Math.max(0, bounds.top + window.scrollY - viewport * .08);
        const distance = Math.max(bounds.height * .8, viewport * .75);
        target = THREE.MathUtils.clamp((window.scrollY - start) / distance, 0, 1);
      }
    };

    const animate = (time: number) => {
      frame = 0;
      if (!running) return;
      const delta = previousTime ? Math.min(time - previousTime, 50) : 16;
      previousTime = time;
      const difference = target - progress.current;
      progress.current += difference * (1 - Math.exp(-delta / 95));
      if (Math.abs(difference) < .0007) progress.current = target;
      invalidate.current?.();
      if (Math.abs(target - progress.current) >= .0007) frame = requestAnimationFrame(animate);
      else previousTime = 0;
    };

    const update = () => {
      measure();
      if (!running) { progress.current = target; return; }
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const updateVisibility = () => {
      running = inView && !document.hidden;
      setActive(running);
      if (!running && frame) { cancelAnimationFrame(frame); frame = 0; previousTime = 0; }
      update();
    };

    const scroll = () => {
      // Re-entry measures the latest position; offscreen scroll needs no reads.
      if (running) update();
    };

    const observer = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      updateVisibility();
    }, { threshold: 0 }) : null;
    if (observer) observer.observe(element);
    else { inView = true; updateVisibility(); }

    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    resize?.observe(element);
    if (section !== element) resize?.observe(section);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    compact.addEventListener('change', update);
    document.addEventListener('visibilitychange', updateVisibility);
    update();

    return () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      resize?.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', update);
      compact.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, [webgl, reducedMotion]);

  const showScene = webgl && !reducedMotion;
  return <div ref={host} className={`scroll-sculpture${ready && showScene ? ' is-ready' : ''}`} data-motion-isolated aria-hidden="true">
    {(!showScene || !ready) && <PaperSculpture />}
    {showScene && <div className="scroll-sculpture-canvas">
      <SculptureBoundary onFailure={sceneFailed}>
        <Suspense fallback={null}>
          <Canvas shadows dpr={[1, 1.5]} frameloop={active ? 'demand' : 'never'} camera={{ position: [4.5, 3.25, 7.6], fov: 34, near: .1, far: 35 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}>
            <SculptureScene progress={progress} onReady={sceneReady} onFailure={sceneFailed} />
          </Canvas>
        </Suspense>
      </SculptureBoundary>
    </div>}
    <div className="scroll-sculpture-caption"><span>FIG. 01 / THE NEXT MOVE</span><span>{showScene ? 'SCROLL TO RECONSIDER' : 'A STUDY IN POSSIBILITIES'}</span></div>
  </div>;
}

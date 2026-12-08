import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import './liquid-draft.css';

/*
 * The typeset introduction has a first draft underneath it, in red pencil on notebook paper.
 * The cursor opens a liquid hole through to it. Every line reuses the site's own copy,
 * plus Piyush's line about mathematics and making things.
 */
const draft = [
  { text: 'first draft, before anyone edited it', small: true },
  { text: 'Piyush. IIT Bombay.' },
  { text: 'Drawn to the overlap between' },
  { text: 'mathematics and making things.', underline: true },
  { text: 'Likes: a good question, a system' },
  { text: 'that works, and people who stay' },
  { text: 'for the post-game argument.' },
];
const spoken = draft.slice(1).map(line => line.text).join(' ');
/* The blob is a head and a tail of shrinking drops. A blur-and-threshold filter fuses them into one liquid shape. */
const TRAIL = [1, .8, .64, .5, .38];
const RADIUS = 92;

type Layout = { width: number; height: number; size: number };
type Drop = { x: number; y: number; r: number };

function fitLayout(width: number, height: number): Layout {
  const context = document.createElement('canvas').getContext('2d');
  let size = Math.min(60, width / 12.5);
  if (context) {
    context.font = `${size}px "Reenie Beanie"`;
    const widest = Math.max(...draft.filter(line => !line.small).map(line => context.measureText(line.text).width));
    if (widest > width * .94) size *= width * .94 / widest;
  }
  const tall = size * .8 + (draft.length - 1) * size * 1.16;
  if (tall > height * .96) size *= height * .96 / tall;
  return { width, height, size };
}

export default function LiquidDraft({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const drops = useRef<Array<SVGCircleElement | null>>([]);
  const state = useRef({ x: 0, y: 0, over: false, open: false, reduced: false, frame: 0, reach: 0, trail: TRAIL.map((): Drop => ({ x: 0, y: 0, r: 0 })) });
  const [layout, setLayout] = useState<Layout>({ width: 0, height: 0, size: 48 });
  const [open, setOpen] = useState(false);
  const id = useId().replace(/:/g, '');

  const tick = useCallback((time: number) => {
    const s = state.current;
    s.frame = 0;
    let moving = false;
    s.trail.forEach((drop, i) => {
      const lead = i === 0 ? s : s.trail[i - 1];
      const follow = s.open ? .16 : i === 0 ? .3 : .24;
      drop.x += (lead.x - drop.x) * follow;
      drop.y += (lead.y - drop.y) * follow;
      const wobble = s.open ? 1 : 1 + Math.sin(time / 300 + i * 1.9) * .07;
      const goal = s.open ? s.reach : s.over ? RADIUS * TRAIL[i] * wobble : 0;
      drop.r += (goal - drop.r) * (s.open ? .07 : .16);
      if (Math.abs(lead.x - drop.x) + Math.abs(lead.y - drop.y) + Math.abs(goal - drop.r) > .4) moving = true;
      const circle = drops.current[i];
      if (circle) { circle.setAttribute('cx', drop.x.toFixed(1)); circle.setAttribute('cy', drop.y.toFixed(1)); circle.setAttribute('r', Math.max(0, drop.r).toFixed(1)); }
    });
    if (moving || (s.over && !s.open)) s.frame = requestAnimationFrame(tick);
  }, []);
  const wake = useCallback(() => { const s = state.current; if (!s.frame) s.frame = requestAnimationFrame(tick); }, [tick]);

  /* Jump every drop to a point without animating, for reduced motion. */
  const settle = useCallback(() => {
    const s = state.current;
    s.trail.forEach((drop, i) => {
      Object.assign(drop, { x: s.x, y: s.y, r: s.open ? s.reach : 0 });
      const circle = drops.current[i];
      if (circle) { circle.setAttribute('cx', String(s.x)); circle.setAttribute('cy', String(s.y)); circle.setAttribute('r', String(drop.r)); }
    });
  }, []);

  useEffect(() => {
    const element = host.current, s = state.current;
    if (!element) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      s.reach = Math.hypot(width, height);
      setLayout(fitLayout(width, height));
    };
    const preference = () => { s.reduced = motion.matches; };
    preference(); measure();
    const resize = new ResizeObserver(measure); resize.observe(element);
    motion.addEventListener('change', preference);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => { resize.disconnect(); motion.removeEventListener('change', preference); if (s.frame) cancelAnimationFrame(s.frame); s.frame = 0; };
  }, []);

  const toggle = (x?: number, y?: number) => {
    const s = state.current, next = !s.open;
    s.open = next; setOpen(next);
    if (next) { s.x = x ?? layout.width * .3; s.y = y ?? layout.height * .55; }
    if (s.reduced) settle(); else wake();
  };
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const { width, height, size } = layout;
  const gap = size * 1.16, first = size * .62;
  return <>
    <div className="ld" ref={host}
      onPointerMove={event => {
        const s = state.current;
        if (event.pointerType === 'touch' || s.reduced || s.open) return;
        const { x, y } = point(event);
        if (!s.over) s.trail.forEach(drop => Object.assign(drop, { x, y }));
        Object.assign(s, { x, y, over: true });
        wake();
      }}
      onPointerLeave={() => { state.current.over = false; wake(); }}
      onPointerUp={event => { if (event.pointerType === 'touch') { const { x, y } = point(event); toggle(x, y); } }}>
      {children}
      {width > 0 && <svg className="ld-draft" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
        <defs>
          <filter id={`${id}-goo`} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height} colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="11" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
          </filter>
          <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
            <g filter={`url(#${id}-goo)`}>{TRAIL.map((_, i) => <circle key={i} ref={node => { drops.current[i] = node; }} r="0" fill="#fff" />)}</g>
          </mask>
        </defs>
        <g className="ld-sheet" mask={`url(#${id}-hole)`}>
          <rect width={width} height={height} className="ld-paper" />
          {draft.map((_, i) => <line key={i} className="ld-rule" x1="0" x2={width} y1={first + i * gap + size * .14} y2={first + i * gap + size * .14} />)}
          {draft.map((line, i) => <text key={line.text} x={size * .1} y={first + i * gap} className={line.small ? 'ld-small' : 'ld-line'} fontSize={line.small ? size * .62 : size}>{line.text}</text>)}
          {draft.map((line, i) => line.underline && <path key={i} className="ld-underline" d={`M${size * .1} ${first + i * gap + size * .2}c${width * .25} -6 ${width * .55} 4 ${width * .8} -3`} />)}
        </g>
      </svg>}
    </div>
    <button type="button" className="ld-toggle" aria-pressed={open} aria-controls={`${id}-text`} onClick={() => toggle()}>
      {open ? 'Back to the edited version' : '↖ There is a first draft underneath'}
    </button>
    <p id={`${id}-text`} className="ld-spoken" hidden={!open}>The first draft: {spoken}</p>
  </>;
}

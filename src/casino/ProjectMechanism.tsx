import { useEffect, useRef, useState } from 'react';
import './project-mechanism.css';
import Term from './work/Term';

type Mechanism = 'execution';

const notes: Record<Mechanism, { label: string; title: string; stages: string[]; disclaimer: string }> = {
  execution: {
    label: '01 / ORDER ROUTE',
    title: 'One parent order. Several possible paths.',
    stages: ['PARENT ORDER', 'GEX / VANNA / CHARM', 'FIVE EXECUTORS', 'VWAP COMPARISON'],
    disclaimer: 'Schedules are drawn for illustration. They are not study data.',
  },
};

/*
 * Illustrative slice weights, one row per lane. Each row is normalized below,
 * so every lane's slices add up to exactly the parent order. These shapes are
 * drawing choices, not schedules taken from the study.
 */
const laneWeights = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [4, 3, 2, 2, 1, 1, 1],
  [1, 1, 1, 2, 2, 3, 4],
  [1, 2, 3, 4, 3, 2, 1],
  [3, 1, 4, 1, 3],
];
const inputs = ['GEX', 'VANNA', 'CHARM'];
const AMBER = '224,176,105';
const IVORY = '241,231,214';
const CHROME = '203,191,180';
const INK = '36,26,36';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Slice = { lane: number; index: number; count: number; width: number; from: number; to: number };

/** Normalized slice widths and positions along a track of length 1. */
function buildSlices(blockShare: number): Slice[] {
  return laneWeights.flatMap((weights, lane) => {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const widths = weights.map(weight => weight / total * blockShare);
    // Heavier neighbours sit closer together; all spare track goes into gaps.
    const gapWeights = weights.slice(0, -1).map((weight, i) => 1 / (weight + weights[i + 1]));
    const gapTotal = gapWeights.reduce((sum, gap) => sum + gap, 0);
    let packed = 0, spread = 0;
    return widths.map((width, index) => {
      const slice = { lane, index, count: widths.length, width, from: packed, to: spread };
      packed += width;
      spread += width + (gapWeights[index] ?? 0) / gapTotal * (1 - blockShare);
      return slice;
    });
  });
}

function drawExecution(ctx: CanvasRenderingContext2D, W: number, H: number, wide: boolean, p: number, focus: number | null) {
  const dim = (lane: number) => focus === null || lane === focus ? 1 : .22;
  const blockShare = wide ? .36 : .42;
  const slices = buildSlices(blockShare);
  const gutter = wide ? 96 : 0;
  const lineX = W - 2;
  const trackLength = lineX - gutter;
  const blockWidth = trackLength * blockShare;
  const strip = wide ? 20 : 14;
  const pitch = wide ? 46 : 44;
  const lanesTop = wide ? 54 : 52;
  const laneY = (lane: number) => lanesTop + pitch * (lane + .5);
  const center = laneY(2);
  const blockTop = center - strip * 2.5;
  const fontSize = wide ? 12 : 11;
  const font = (weight = 500) => `${weight} ${fontSize}px "DM Sans", Arial, sans-serif`;

  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Lanes and the shared benchmark.
  const fan = ease(.2, .36, p);
  const labelAlpha = ease(.24, .38, p);
  ctx.lineWidth = 1;
  laneWeights.forEach((_, lane) => {
    const y = laneY(lane);
    ctx.strokeStyle = `rgba(${CHROME},${.2 * fan})`;
    ctx.beginPath(); ctx.moveTo(gutter, y + .5); ctx.lineTo(lineX, y + .5); ctx.stroke();
    ctx.fillStyle = lane === focus ? `rgba(${AMBER},${labelAlpha})` : `rgba(${CHROME},${labelAlpha * (focus === null ? 1 : .45)})`;
    ctx.font = font();
    ctx.textAlign = 'left';
    if (wide) ctx.fillText(`EXECUTOR ${lane + 1}`, 0, y + 4);
    else ctx.fillText(`EXECUTOR ${lane + 1}`, 0, y - strip / 2 - 4);
  });

  const benchmark = lerp(.35, 1, ease(.7, .95, p));
  ctx.strokeStyle = `rgba(${IVORY},${benchmark})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(lineX, 26); ctx.lineTo(lineX, laneY(4) + strip); ctx.stroke();
  ctx.fillStyle = `rgba(${IVORY},${lerp(.6, 1, benchmark)})`;
  ctx.font = font(600);
  ctx.textAlign = 'right';
  ctx.fillText(wide ? 'VWAP BENCHMARK' : 'VWAP', lineX, 17);

  // Dealer-flow inputs feeding the slicing decision.
  ctx.font = font(600);
  ctx.textAlign = 'center';
  const chipAlpha = lerp(.4, 1, ease(.02, .14, p));
  const feed = ease(.06, .2, p);
  const feedAlpha = 1 - ease(.26, .36, p);
  let chipX = gutter;
  const chipGap = wide ? 10 : 6;
  inputs.forEach((name, i) => {
    const chipWidth = ctx.measureText(name).width + (wide ? 22 : 14);
    const midX = chipX + chipWidth / 2;
    const landX = gutter + blockWidth * (i + 1) / 4;
    if (feedAlpha > 0 && feed > 0) {
      ctx.strokeStyle = `rgba(${AMBER},${.75 * feedAlpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(midX, 24);
      ctx.lineTo(lerp(midX, landX, feed), lerp(24, blockTop, feed));
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${AMBER},${chipAlpha * .8})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(chipX + .5, .5, chipWidth - 1, 23);
    ctx.fillStyle = `rgba(${IVORY},${chipAlpha})`;
    ctx.fillText(name, midX, 16);
    chipX += chipWidth + chipGap;
  });
  if (wide) {
    ctx.textAlign = 'left';
    ctx.font = font();
    ctx.fillStyle = `rgba(${CHROME},${ease(.3, .42, p)})`;
    ctx.fillText('inform the slicing', chipX + 4, 16);
  }

  // The parent order, then its slices.
  if (p <= .2) {
    ctx.fillStyle = `rgb(${AMBER})`;
    ctx.fillRect(gutter, blockTop, blockWidth, strip * 5);
    const textAlpha = 1 - ease(.12, .19, p);
    if (textAlpha > 0) {
      ctx.fillStyle = `rgba(${INK},${textAlpha})`;
      ctx.font = font(650);
      ctx.textAlign = 'center';
      ctx.fillText('PARENT ORDER', gutter + blockWidth / 2, center + 4);
    }
  } else {
    const cut = ease(.2, .3, p) * 1.5;
    slices.forEach(slice => {
      ctx.fillStyle = `rgba(${AMBER},${dim(slice.lane)})`;
      // The furthest slices leave first so the block unpacks without overlaps.
      const start = .3 + (1 - slice.index / slice.count) * .2 + slice.lane * .012;
      const travel = ease(start, start + .36, p);
      const x = gutter + lerp(slice.from, slice.to, travel) * trackLength;
      const packedY = center + (slice.lane - 2) * strip;
      const y = lerp(packedY, laneY(slice.lane), fan) - strip / 2;
      ctx.fillRect(x, y, Math.max(1, slice.width * trackLength - cut), strip - (fan > 0 ? fan : 0));
    });
  }

  // End state.
  const footerAlpha = ease(.86, .98, p);
  if (footerAlpha > 0) {
    ctx.fillStyle = `rgba(${CHROME},${footerAlpha})`;
    ctx.font = font();
    ctx.textAlign = 'right';
    ctx.fillText('BOOTSTRAP CIs / WALK-FORWARD', lineX, H - 4);
  }
}

/** Example slicing shapes, one per lane. They describe the drawing, not the study's executors. */
const laneShapes = [
  { name: 'Even', text: 'Equal slices spread across the whole window.' },
  { name: 'Front-loaded', text: 'Large slices early, tapering off later.' },
  { name: 'Back-loaded', text: 'Starts small and leaves the bigger slices for later.' },
  { name: 'Hump', text: 'Builds up to the middle of the window, then eases off.' },
  { name: 'Irregular', text: 'Uneven sizes, the way a schedule looks when it reacts to conditions.' },
];
const laneAt = (y: number, wide: boolean) => {
  const top = wide ? 54 : 52, pitch = wide ? 46 : 44;
  const lane = Math.floor((y - top) / pitch);
  return lane >= 0 && lane < laneWeights.length ? lane : null;
};

/** What each stage of the drawing means, and the drawing progress that shows it best. */
const stageText = [
  { at: .1, text: <>One large <Term k="parent order" /> arrives. Sent all at once, it would push the price against itself.</> },
  { at: .25, text: <>Before slicing, the engine reads dealer positioning: <Term k="GEX" />, <Term k="Vanna" /> and <Term k="Charm" />.</> },
  { at: .62, text: <>Five executors each cut the same order into smaller child trades, in their own pattern.</> },
  { at: 1, text: <>Every executor is scored against the same <Term k="VWAP" /> benchmark, with <Term k="bootstrap CI">confidence intervals</Term> and <Term k="walk-forward" /> testing.</> },
];
const stageOf = (p: number) => p < .15 ? 0 : p < .32 ? 1 : p < .72 ? 2 : 3;

type CanvasProps = { pinned: number | null; focus: number | null; onStage: (stage: number) => void; onUnpin: () => void; onPick: (lane: number | null) => void };

function ExecutionCanvas({ pinned, focus, onStage, onUnpin, onPick }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pin = useRef({ value: pinned, focus, at: 0, wide: true, onStage, onUnpin, redraw: () => {} });
  pin.current.onStage = onStage;
  pin.current.onUnpin = onUnpin;
  useEffect(() => {
    pin.current.value = pinned;
    pin.current.at = window.scrollY;
    pin.current.redraw();
  }, [pinned]);
  useEffect(() => {
    pin.current.focus = focus;
    pin.current.redraw();
  }, [focus]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, W = 0, H = 0, wide = true, inView = false, disposed = false;

    const progress = () => {
      if (pin.current.value !== null) return pin.current.value;
      if (motion.matches) return 1;
      const vh = window.innerHeight;
      const start = vh * .92, end = vh * .18;
      return clamp01((start - canvas.getBoundingClientRect().top) / (start - end));
    };
    const draw = () => {
      frame = 0;
      if (disposed || !W) return;
      const p = progress();
      drawExecution(ctx, W, H, wide, p, pin.current.focus);
      pin.current.onStage(stageOf(p));
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const scroll = () => {
      // Scrolling on hands the drawing back to the page.
      if (pin.current.value !== null && Math.abs(window.scrollY - pin.current.at) > 80) pin.current.onUnpin();
      if (inView) request();
    };
    pin.current.redraw = request;
    const resize = () => {
      const next = canvas.clientWidth;
      if (!next) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = next;
      wide = W >= 640;
      pin.current.wide = wide;
      H = wide ? 54 + 46 * 5 + 40 : 52 + 44 * 5 + 34;
      canvas.style.height = `${H}px`;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      request();
    };
    const listen = () => {
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      window.addEventListener('scroll', scroll, { passive: true });
      window.addEventListener('resize', scroll, { passive: true });
    };
    const motionChange = () => { listen(); request(); };

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) request();
    });
    visibility.observe(canvas);
    let lastWidth = 0;
    const sizing = new ResizeObserver(() => {
      if (canvas.clientWidth === lastWidth) return;
      lastWidth = canvas.clientWidth;
      resize();
    });
    sizing.observe(canvas);
    motion.addEventListener('change', motionChange);
    listen();
    resize();
    document.fonts?.ready.then(request);

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      visibility.disconnect();
      sizing.disconnect();
      motion.removeEventListener('change', motionChange);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
    };
  }, []);

  // Pointer users can tap a lane directly; keyboard users have the buttons below.
  const pick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const lane = laneAt(event.clientY - event.currentTarget.getBoundingClientRect().top, pin.current.wide);
    if (lane !== null) onPick(lane);
  };
  return <canvas ref={ref} className="pm-canvas" aria-hidden="true" onClick={pick} />;
}

export default function ProjectMechanism() {
  const type: Mechanism = 'execution';
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { threshold: .25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [stage, setStage] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const pick = (lane: number | null) => {
    const next = lane === focus ? null : lane;
    setFocus(next);
    // Show the lanes spread out, so the chosen shape is visible.
    if (next !== null && stage < 2) setPinned(1);
  };
  const note = notes[type];
  const label = `${note.title} A single parent order, informed by GEX, Vanna and Charm, splits into child slices across five executors that are all compared with the same VWAP benchmark, using bootstrap confidence intervals and walk-forward evaluation. ${note.disclaimer}`;
  return <figure ref={ref} className={`project-mechanism pm-${type}${visible ? ' is-visible' : ''}`} aria-label={label}>
    <div className="pm-heading"><span>{note.label}</span><strong>{note.title}</strong></div>
    <ExecutionCanvas pinned={pinned} focus={focus} onStage={setStage} onUnpin={() => setPinned(null)} onPick={pick} />
    <ol className="pm-stages" aria-label="Stages. Select one to show it.">{note.stages.map((name, i) => <li key={name}>
      <button type="button" aria-pressed={i === stage} className={i < stage ? 'is-done' : ''} onClick={() => setPinned(stageText[i].at)}><small>{i + 1}</small>{name}</button>
    </li>)}</ol>
    <p className="pm-stage-text" aria-live="polite">{stageText[stage].text}</p>
    <div className="pm-lanes">
      <span id="pm-lanes-label">Tap a lane, or pick an executor:</span>
      <div role="group" aria-labelledby="pm-lanes-label">{laneShapes.map((shape, i) => <button type="button" key={shape.name} aria-pressed={focus === i} onClick={() => pick(i)}>
        <small>{i + 1}</small>{shape.name}
      </button>)}</div>
      <p aria-live="polite">{focus === null ? 'Each lane slices the same order differently. Pick one to isolate it.' : <><b>Executor {focus + 1}, {laneShapes[focus].name.toLowerCase()}.</b> {laneShapes[focus].text}</>}</p>
    </div>
    <figcaption><small className="pm-disclaimer">{note.disclaimer}</small></figcaption>
  </figure>;
}

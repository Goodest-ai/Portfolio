import { useEffect, useRef, useState } from 'react';
import './project-mechanism.css';

type Mechanism = 'execution' | 'portfolio' | 'trading';

const notes: Record<Mechanism, { label: string; title: string; stages: string[]; detail: string; disclaimer?: string }> = {
  execution: {
    label: '01 / ORDER ROUTE',
    title: 'One parent order. Several possible paths.',
    stages: ['PARENT ORDER', 'GEX / VANNA / CHARM', 'FIVE EXECUTORS', 'VWAP COMPARISON'],
    detail: 'Dealer positioning informs how an order is sliced; five executors are compared with the same benchmark.',
    disclaimer: 'Schedules are drawn for illustration. They are not study data.',
  },
  portfolio: {
    label: '02 / RISK BUDGET',
    title: 'Three different sleeves become one portfolio.',
    stages: ['PAIRS', 'LOW VOL EQUITIES', 'GOLD', 'ONE RISK BUDGET'],
    detail: 'Inverse-volatility weights and volatility targeting bring different sources of return onto a shared scale.',
  },
  trading: {
    label: '03 / SYSTEM TRACE',
    title: 'A signal is only the beginning.',
    stages: ['SIGNALS', 'FILTERS', 'ORDER', 'ATR EXIT'],
    detail: 'The system connects layered signals to execution and position management, then evaluates the complete path.',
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

function drawExecution(ctx: CanvasRenderingContext2D, W: number, H: number, wide: boolean, p: number) {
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
    ctx.fillStyle = `rgba(${CHROME},${labelAlpha})`;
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
    ctx.fillStyle = `rgb(${AMBER})`;
    slices.forEach(slice => {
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

function ExecutionCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, W = 0, H = 0, wide = true, inView = false, disposed = false;

    const progress = () => {
      if (motion.matches) return 1;
      const vh = window.innerHeight;
      const start = vh * .92, end = vh * .18;
      return clamp01((start - canvas.getBoundingClientRect().top) / (start - end));
    };
    const draw = () => {
      frame = 0;
      if (disposed || !W) return;
      drawExecution(ctx, W, H, wide, progress());
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const scroll = () => { if (inView) request(); };
    const resize = () => {
      const next = canvas.clientWidth;
      if (!next) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = next;
      wide = W >= 640;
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
      if (motion.matches) return;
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

  return <canvas ref={ref} className="pm-canvas" aria-hidden="true" />;
}

function Route({ type }: { type: Exclude<Mechanism, 'execution'> }) {
  if (type === 'portfolio') return <>
    <path className="pm-base" d="M55 28 C245 28 360 100 600 100 M55 100 H600 M55 172 C245 172 360 100 600 100 M600 100 H940" />
    <path className="pm-trace" d="M55 28 C245 28 360 100 600 100 H940" />
    <path className="pm-trace pm-trace-late" d="M55 100 H600 M55 172 C245 172 360 100 600 100" />
    <circle cx="55" cy="28" r="8" /><circle cx="55" cy="100" r="8" /><circle cx="55" cy="172" r="8" /><circle cx="600" cy="100" r="10" /><circle cx="940" cy="100" r="8" />
  </>;
  return <>
    <path className="pm-base" d="M55 100 H315 C355 100 365 45 410 45 H560 C620 45 625 100 685 100 H940 M315 100 C355 100 365 155 410 155 H560 C620 155 625 100 685 100" />
    <path className="pm-trace" d="M55 100 H315 C355 100 365 45 410 45 H560 C620 45 625 100 685 100 H940" />
    <circle cx="55" cy="100" r="8" /><circle cx="315" cy="100" r="8" /><circle cx="560" cy="45" r="7" /><circle cx="560" cy="155" r="7" /><circle cx="685" cy="100" r="8" /><circle cx="940" cy="100" r="8" />
  </>;
}

export default function ProjectMechanism({ type }: { type: Mechanism }) {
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
  const note = notes[type];
  const label = type === 'execution'
    ? `${note.title} A single parent order, informed by GEX, Vanna and Charm, splits into child slices across five executors that are all compared with the same VWAP benchmark, using bootstrap confidence intervals and walk-forward evaluation. ${note.disclaimer}`
    : `${note.title} ${note.detail}`;
  return <figure ref={ref} className={`project-mechanism pm-${type}${visible ? ' is-visible' : ''}`} aria-label={label}>
    <div className="pm-heading"><span>{note.label}</span><strong>{note.title}</strong></div>
    {type === 'execution'
      ? <ExecutionCanvas />
      : <svg viewBox="0 0 1000 200" aria-hidden="true"><Route type={type} /></svg>}
    <ol>{note.stages.map(stage => <li key={stage}>{stage}</li>)}</ol>
    <figcaption>{note.detail}{note.disclaimer && <small className="pm-disclaimer">{note.disclaimer}</small>}</figcaption>
  </figure>;
}

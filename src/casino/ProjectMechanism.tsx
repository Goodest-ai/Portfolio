import { useEffect, useRef, useState } from 'react';
import './project-mechanism.css';
import Term from './work/Term';

type Mechanism = 'execution';

const notes: Record<Mechanism, { label: string; title: string; stages: string[]; disclaimer: string }> = {
  execution: {
    label: '03 / ORDER ROUTE',
    title: 'One parent order. Several possible paths.',
    stages: ['ONE BIG ORDER', 'READ THE DEALERS', 'FIVE WAYS TO SLICE', 'SCORE AGAINST VWAP'],
    disclaimer: 'The five slicing shapes and their schedules are drawn for illustration. They are not the study’s executors or data.',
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
const AMBER = '226,162,74';
const IVORY = '237,228,209';
const CHROME = '190,188,180';
const INK = '22,26,34';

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

/** Example slicing shapes, one per lane. They describe the drawing, not the study's executors. */
const laneShapes = [
  { name: 'Even', short: 'same size, evenly spaced' },
  { name: 'Front-loaded', short: 'big early, smaller later' },
  { name: 'Back-loaded', short: 'small early, bigger later' },
  { name: 'Hump', short: 'peaks mid-window' },
  { name: 'Irregular', short: 'reacts to conditions' },
];

/*
 * One layout for drawing, sizing and hit-testing. Read left to right: the slicing shape's name,
 * its trades along the trading window, then an arrow into the VWAP column where it is scored.
 */
function layout(W: number, wide: boolean) {
  const gutter = wide ? 132 : 0;
  const column = wide ? 84 : 50;
  const strip = wide ? 20 : 14;
  const pitch = wide ? 52 : 50;
  const lanesTop = wide ? 58 : 64;
  const axisY = lanesTop + pitch * laneWeights.length + 4;
  return {
    gutter, column, strip, pitch, lanesTop, axisY,
    trackEnd: W - column - (wide ? 22 : 10),
    H: axisY + (wide ? 34 : 30),
    laneY: (lane: number) => lanesTop + pitch * (lane + .5),
  };
}

function drawExecution(ctx: CanvasRenderingContext2D, W: number, H: number, wide: boolean, p: number, focus: number | null) {
  const dim = (lane: number) => focus === null || lane === focus ? 1 : .22;
  const blockShare = wide ? .36 : .42;
  const slices = buildSlices(blockShare);
  const { gutter, column, strip, axisY, trackEnd, laneY } = layout(W, wide);
  const trackLength = trackEnd - gutter;
  const blockWidth = trackLength * blockShare;
  const center = laneY(2);
  const blockTop = center - strip * 2.5;
  const font = (weight = 500, px = wide ? 12 : 11) => `${weight} ${px}px "DM Sans", Arial, sans-serif`;
  const colX = W - column;

  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Lanes: a faint track, and the slicing shape named beside it in plain words.
  const fan = ease(.2, .36, p);
  const labelAlpha = ease(.24, .38, p);
  ctx.lineWidth = 1;
  laneWeights.forEach((_, lane) => {
    const y = laneY(lane);
    const alpha = labelAlpha * (focus === null || lane === focus ? 1 : .4);
    ctx.strokeStyle = `rgba(${CHROME},${.18 * fan})`;
    ctx.beginPath(); ctx.moveTo(gutter, y + .5); ctx.lineTo(trackEnd, y + .5); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = lane === focus ? `rgba(${AMBER},${alpha})` : `rgba(${IVORY},${alpha})`;
    ctx.font = font(600, wide ? 15 : 12);
    ctx.fillText(laneShapes[lane].name, 0, wide ? y + 5 : y - strip / 2 - 6);
  });

  // Time runs left to right: one arrow, one word.
  if (fan > 0) {
    ctx.strokeStyle = `rgba(${CHROME},${.5 * fan})`;
    ctx.beginPath(); ctx.moveTo(gutter, axisY + .5); ctx.lineTo(trackEnd, axisY + .5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(trackEnd - 6, axisY - 4); ctx.lineTo(trackEnd, axisY + .5); ctx.lineTo(trackEnd - 6, axisY + 5); ctx.stroke();
    ctx.font = font(500, 11);
    ctx.fillStyle = `rgba(${CHROME},${fan})`;
    ctx.textAlign = 'right'; ctx.fillText('TIME', trackEnd, axisY + 19);
  }

  // Every lane is scored against the same yardstick: an arrow from each lane into the VWAP column.
  const judged = ease(.66, .9, p);
  ctx.textAlign = 'left';
  ctx.fillStyle = `rgba(${IVORY},${lerp(.5, 1, judged)})`;
  ctx.font = font(600, wide ? 14 : 12);
  ctx.fillText('VWAP', colX + (wide ? 14 : 8), 16);
  ctx.strokeStyle = `rgba(${IVORY},${lerp(.25, .9, judged)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(colX + .5, wide ? 4 : 2); ctx.lineTo(colX + .5, laneY(4) + strip); ctx.stroke();
  if (judged > 0) {
    ctx.lineWidth = 1;
    laneWeights.forEach((_, lane) => {
      const y = laneY(lane) + .5;
      ctx.strokeStyle = `rgba(${IVORY},${judged * dim(lane) * .85})`;
      const from = trackEnd + 4, to = lerp(from, colX - 3, judged);
      ctx.beginPath(); ctx.moveTo(from, y); ctx.lineTo(to, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(to - 5, y - 4); ctx.lineTo(to, y); ctx.lineTo(to - 5, y + 4); ctx.stroke();
    });
  }

  // Dealer positioning, read before slicing: it decides how the order is cut.
  ctx.font = font(600);
  ctx.textAlign = 'center';
  const chipAlpha = lerp(.55, 1, ease(.02, .14, p));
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
  ctx.textAlign = 'left';
  ctx.font = font(500, wide ? 12 : 11);
  ctx.fillStyle = `rgba(${AMBER},${.95})`;
  const lead = '→ how to slice';
  if (chipX + 4 + ctx.measureText(lead).width < colX - 8) ctx.fillText(lead, chipX + 4, 16);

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
}

const laneAt = (y: number, W: number, wide: boolean) => {
  const { lanesTop, pitch } = layout(W, wide);
  const lane = Math.floor((y - lanesTop) / pitch);
  return lane >= 0 && lane < laneWeights.length ? lane : null;
};

/** What each stage of the drawing means, and the drawing progress that shows it best. */
const stageText = [
  { at: .1, text: <>One big <Term k="parent order" />. Sent at once, it moves the price against itself.</> },
  { at: .25, text: <>First, read the dealers: <Term k="GEX" />, <Term k="Vanna" />, <Term k="Charm" />.</> },
  { at: .62, text: <>Then slice it into smaller trades, five different ways.</> },
  { at: 1, text: <>Score each way against <Term k="VWAP" />, with <Term k="bootstrap CI">confidence intervals</Term> and <Term k="walk-forward" /> tests.</> },
];
const stageOf = (p: number) => p < .15 ? 0 : p < .32 ? 1 : p < .72 ? 2 : 3;

type CanvasProps = { pinned: number | null; focus: number | null; onStage: (stage: number) => void; onUnpin: () => void; onHover: (lane: number | null) => void };

function ExecutionCanvas({ pinned, focus, onStage, onUnpin, onHover }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pin = useRef({ value: pinned, focus, at: 0, wide: true, W: 0, onStage, onUnpin, redraw: () => {} });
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
      wide = W >= 720;
      pin.current.wide = wide;
      pin.current.W = W;
      H = layout(W, wide).H;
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

  // Pointing at a lane isolates it. Every lane is already named on the drawing, so nothing depends on this.
  const hover = (event: React.MouseEvent<HTMLCanvasElement>) => {
    onHover(laneAt(event.clientY - event.currentTarget.getBoundingClientRect().top, pin.current.W, pin.current.wide));
  };
  return <canvas ref={ref} className="pm-canvas" aria-hidden="true" onMouseMove={hover} onMouseLeave={() => onHover(null)} />;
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
  const note = notes[type];
  const shapes = laneShapes.map(shape => `${shape.name} (${shape.short})`).join(', ');
  const label = `${note.title} One parent order. Dealer positioning (GEX, Vanna and Charm) decides how to slice it. Five example slicing shapes cut it into smaller trades across the trading window: ${shapes}. Each is scored against VWAP, the average traded price, using bootstrap confidence intervals and walk-forward testing. ${note.disclaimer}`;
  return <figure ref={ref} className={`project-mechanism pm-${type}${visible ? ' is-visible' : ''}`} aria-label={label}>
    <div className="pm-heading"><span>{note.label}</span><strong>{note.title}</strong></div>
    <ExecutionCanvas pinned={pinned} focus={focus} onStage={setStage} onUnpin={() => setPinned(null)} onHover={setFocus} />
    <ol className="pm-stages" aria-label="Stages. Select one to show it.">{note.stages.map((name, i) => <li key={name}>
      <button type="button" aria-pressed={i === stage} className={i < stage ? 'is-done' : ''} onClick={() => setPinned(stageText[i].at)}><small>{i + 1}</small>{name}</button>
    </li>)}</ol>
    <p className="pm-stage-text" aria-live="polite">{stageText[stage].text}</p>
    <figcaption><small className="pm-disclaimer">{note.disclaimer}</small></figcaption>
  </figure>;
}

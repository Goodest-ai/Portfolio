import { useEffect, useRef, type CSSProperties } from 'react';
import './exploded-view.css';

/*
 * An exploded view of each featured project: the system pulled apart into its layers.
 * Every layer is named after a method the project actually uses (see content.ts, StoryBeats
 * and the labs). The drawings on the plates are symbols, not data.
 */
type Glyph = 'block' | 'greeks' | 'slices' | 'bars' | 'benchmark' | 'sleeves' | 'weights' | 'dial' | 'days' | 'prices' | 'bands' | 'window' | 'exits' | 'order';
type Layer = { name: string; detail: string; glyph: Glyph; key?: string };

const views: Record<string, Layer[]> = {
  'execution-engine': [
    { name: 'Parent order', detail: 'One large order, too big to send all at once.', glyph: 'block' },
    { name: 'Dealer positioning', detail: 'GEX, Vanna and Charm: what dealers must do to stay hedged.', glyph: 'greeks', key: 'the interesting bit' },
    { name: 'The slicer', detail: 'Smaller child orders, timed by that hedging flow.', glyph: 'slices' },
    { name: 'Five executors', detail: 'Five slicing rules run on the same orders.', glyph: 'bars' },
    { name: 'Scored against VWAP', detail: 'About 1,800 parent orders, bootstrap intervals, walk-forward.', glyph: 'benchmark' },
  ],
  'portfolio-blend': [
    { name: 'Three sleeves', detail: 'Pairs, low-volatility equities and gold.', glyph: 'sleeves' },
    { name: 'Inverse-volatility weights', detail: 'The same share of risk each, not the same money.', glyph: 'weights', key: 'the whole trick' },
    { name: 'Volatility target', detail: 'The whole blend scaled to one level of risk.', glyph: 'dial' },
    { name: 'Daily rebalance', detail: 'Weights reset every trading day.', glyph: 'days' },
  ],
  'trading-bot': [
    { name: 'Intraday prices', detail: 'NSE, read bar by bar.', glyph: 'prices' },
    { name: 'Three signals, in order', detail: 'Bollinger band, RSI, then VWAP with EMA filters.', glyph: 'bands', key: 'first one to fire wins' },
    { name: 'Entry window', detail: '10:15 to 14:00, one position at a time.', glyph: 'window' },
    { name: 'ATR exits', detail: 'Stop, target, trailing stop and a time stop.', glyph: 'exits' },
    { name: 'Order execution', detail: 'Placed through the Zerodha Kite API.', glyph: 'order' },
  ],
};

/* Sleeve and exit colours match the labs, so the same thing is the same colour everywhere. */
const SLEEVES = ['#8fbba5', '#e58f7c', '#e2a24a'];

/** The symbol on a plate, drawn on an 80 × 80 square that the plate shears into isometric. */
function PlateMark({ glyph }: { glyph: Glyph }) {
  switch (glyph) {
    case 'block': return <rect x="17" y="17" width="46" height="46" rx="2" className="ev-fill" />;
    case 'greeks': return <>{[[24, 26, 9], [54, 34, 6], [32, 56, 7.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="ev-ring" />)}<path d="M24 26 54 34 32 56Z" className="ev-thin" /></>;
    case 'slices': return <>{[0, 1, 2, 3, 4, 5].map(k => <rect key={k} x={12 + k * 10} y={30} width="7" height={20} rx="1" className="ev-fill" />)}</>;
    case 'bars': return <>{[44, 30, 52, 36, 22].map((w, k) => <rect key={k} x="14" y={13 + k * 11} width={w} height="6" rx="1" className="ev-fill" />)}</>;
    case 'benchmark': return <><path d="M10 52 22 44 32 48 44 34 56 38 70 26" className="ev-line" /><path d="M10 48 70 32" className="ev-dash" /></>;
    case 'sleeves': return <>{SLEEVES.map((colour, k) => <rect key={colour} x={13 + k * 19} y="31" width="15" height="15" rx="1.5" fill={colour} />)}</>;
    case 'weights': return <>{[54, 24, 19].map((w, k) => <rect key={k} x="13" y={20 + k * 15} width={w} height="9" rx="1" fill={SLEEVES[k]} />)}</>;
    case 'dial': return <><circle cx="40" cy="40" r="23" className="ev-ring" /><path d="M40 40 55 27" className="ev-line" /><circle cx="40" cy="40" r="2.5" className="ev-fill" /></>;
    case 'days': return <>{[0, 1, 2, 3, 4, 5, 6].map(k => <path key={k} d={`M${14 + k * 8.6} 30v20`} className="ev-line" />)}</>;
    case 'prices': return <path d="M10 46 17 38 24 42 31 30 38 36 45 28 52 40 59 34 70 38" className="ev-line" />;
    case 'bands': return <><path d="M10 26c15-8 25 6 40-2s15-2 20-4" className="ev-thin" /><path d="M10 40c15-8 25 6 40-2s15-2 20-4" className="ev-line" /><path d="M10 54c15-8 25 6 40-2s15-2 20-4" className="ev-thin" /></>;
    case 'window': return <><path d="M10 40h60" className="ev-thin" /><path d="M25 40h29" className="ev-bold" />{[25, 54].map(x => <path key={x} d={`M${x} 32v16`} className="ev-line" />)}</>;
    case 'exits': return <><path d="M12 26h56" stroke="#e2a24a" className="ev-stroke" /><path d="M12 40h56" stroke="#8fbba5" strokeDasharray="2 3" className="ev-stroke" /><path d="M12 54h56" stroke="#e58f7c" strokeDasharray="5 4" className="ev-stroke" /></>;
    case 'order': return <><path d="M14 40h46" className="ev-line" /><path d="M52 32l9 8-9 8" className="ev-line" /></>;
  }
}

/** One plate: an isometric slab with its symbol on top. */
function Plate({ glyph }: { glyph: Glyph }) {
  return <svg className="ev-plate" viewBox="-1 -1 141 93" aria-hidden="true" focusable="false">
    <path className="ev-side ev-left" d="M0 40 69.3 80v10L0 50Z" />
    <path className="ev-side ev-right" d="M69.3 80 138.6 40v10L69.3 90Z" />
    <path className="ev-top" d="M69.3 0 138.6 40 69.3 80 0 40Z" />
    <g transform="matrix(.866 .5 -.866 .5 69.3 0)"><PlateMark glyph={glyph} /></g>
  </svg>;
}

export default function ExplodedView({ id, title }: { id: string; title: string }) {
  const figure = useRef<HTMLElement>(null);
  const layers = views[id];

  useEffect(() => {
    const element = figure.current;
    if (!element) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { element.style.setProperty('--explode', '1'); return; }
    let frame = 0;
    /* Closed as the stack enters at the bottom of the screen, fully apart once it reaches the middle. */
    const measure = () => {
      frame = 0;
      const rect = element.getBoundingClientRect(), height = window.innerHeight;
      const value = Math.min(1, Math.max(0, (height * .9 - rect.top) / (height * .9 - height * .5 + rect.height * .35)));
      element.style.setProperty('--explode', value.toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    let watching = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !watching) { watching = true; window.addEventListener('scroll', schedule, { passive: true }); }
      if (!entry.isIntersecting && watching) { watching = false; window.removeEventListener('scroll', schedule); }
      schedule();
    }, { rootMargin: '20% 0px' });
    observer.observe(element);
    window.addEventListener('resize', schedule, { passive: true });
    measure();
    return () => { if (frame) cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, []);

  if (!layers) return null;
  return <figure className="ev" ref={figure} aria-label={`${title}, pulled apart into its layers`} style={{ '--n': layers.length } as CSSProperties}>
    <p className="ev-eyebrow" aria-hidden="true"><span>EXPLODED VIEW</span><span>{layers.length} LAYERS</span></p>
    <ol className="ev-stack">
      {layers.map((layer, i) => <li key={layer.name} className={`ev-layer${layer.key ? ' is-key' : ''}`} style={{ '--i': i } as CSSProperties}>
        <Plate glyph={layer.glyph} />
        <div className="ev-label">
          <strong>{layer.name}</strong>
          <span>{layer.detail}</span>
          {layer.key && <em aria-hidden="true">← {layer.key}</em>}
        </div>
      </li>)}
    </ol>
    <figcaption>A diagram of how the parts fit together, not data.</figcaption>
  </figure>;
}

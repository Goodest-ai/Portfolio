import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/** Plain-language definitions for the jargon the work section uses. */
const glossary = {
  'parent order': 'One large order that is too big to send at once, so it is cut into smaller child orders.',
  GEX: 'Gamma exposure: roughly how much options dealers must buy or sell to stay hedged as the price moves.',
  Vanna: 'How dealers’ hedges shift when implied volatility changes.',
  Charm: 'How dealers’ hedges drift as their options get closer to expiry.',
  VWAP: 'Volume-weighted average price: the day’s typical traded price, the usual yardstick for whether an order was filled well.',
  'bootstrap CI': 'Resample the results many times to see how much of a difference could just be luck.',
  'walk-forward': 'Fit on the past, test on the next unseen stretch, then roll forward and repeat.',
  'inverse volatility': 'Give calmer sleeves more capital and jumpier ones less, so none dominates the risk.',
  'volatility target': 'Scale the whole portfolio up or down so its expected swings stay near a chosen level.',
  Sharpe: 'Return per unit of volatility. Higher means more reward for the bumps taken.',
  'max drawdown': 'The largest fall from a peak before a new high.',
  'Bollinger band': 'A channel two standard deviations around a 20-bar average; a close outside it is unusual.',
  RSI: 'Relative strength index, 0 to 100. Below 30 or above 70 reads as stretched.',
  ATR: 'Average true range: how far the price typically moves in one bar. Stops and targets are set in multiples of it.',
} as const;

export type GlossaryKey = keyof typeof glossary;

/** A word with its definition one hover, focus or tap away. */
export default function Term({ k, children }: { k: GlossaryKey; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  // Keep the bubble inside the viewport on narrow screens.
  useLayoutEffect(() => {
    const node = tip.current;
    if (!open || !node) return;
    node.style.setProperty('--wl-shift', '0px');
    const box = node.getBoundingClientRect(), edge = 12;
    const shift = box.left < edge ? edge - box.left : box.right > innerWidth - edge ? innerWidth - edge - box.right : 0;
    node.style.setProperty('--wl-shift', `${shift}px`);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', away);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('resize', close); };
  }, [open]);
  return <span className={`wl-term${open ? ' is-open' : ''}`} ref={root}
    onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" aria-describedby={id} aria-expanded={open} onClick={() => setOpen(true)}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      {children ?? k}
    </button>
    <span role="tooltip" id={id} className="wl-term-tip" ref={tip}>{glossary[k]}</span>
  </span>;
}

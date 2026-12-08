import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { backtest, config, indicators, signalOrder, syntheticBars, warmup, type SignalId, type Trade } from './signals';
import { decisionLog } from './decisionLog';
import { redeal, type Candle } from './redeal';

const signalInfo: Record<SignalId, { name: string; rule: string; colour: string }> = {
  bb: { name: 'Bollinger bounce', rule: 'Price pierces the 20-bar, 2σ band and closes back inside, with RSI and a calm EMA 50 agreeing.', colour: '#e2a24a' },
  rsi: { name: 'RSI reversal', rule: 'RSI 14 was beyond 30 or 70 in the last three bars and is turning back, on a confirming candle.', colour: '#e58f7c' },
  vwap: { name: 'VWAP + EMA', rule: 'Price is stretched past both the day’s VWAP and EMA 20, RSI is extreme, and the candle turns.', colour: '#8fbba5' },
};
const DAYS = 30;
const minuteLabel = (minute: number) => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
const price = (value: number) => value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function simulate(seed: number, view: number, enabled: Set<SignalId>) {
  const bars = syntheticBars(seed, DAYS);
  const ind = indicators(bars);
  const first = bars.length - view, start = warmup(ind);
  const all = backtest(bars, ind, enabled, start);
  return { bars, ind, first, start, all, trades: all.filter(trade => trade.entry >= first) };
}

/** Quiet stretches are skipped so there is something to look at. */
function nextSeed(from: number, view: number) {
  for (let seed = from + 1; seed < from + 40; seed++) if (simulate(seed, view, new Set(signalOrder)).trades.length >= 2) return seed;
  return from + 1;
}

export default function SignalLab() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const view = width >= 640 ? 140 : 70;
  const [seed, setSeed] = useState(() => nextSeed(0, 70));
  const [enabled, setEnabled] = useState<Set<SignalId>>(() => new Set(signalOrder));
  const [picked, setPicked] = useState<number | null>(null);
  // While playing, only candles up to the cursor are drawn.
  const [cursor, setCursor] = useState<number | null>(null);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { bars, ind, first, start, all, trades } = useMemo(() => simulate(seed, view, enabled), [seed, view, enabled]);
  const end = cursor ?? bars.length - 1;
  const live = trades.filter(trade => trade.entry <= end);
  const selected = live.find(trade => trade.entry === picked) ?? live[live.length - 1] ?? null;
  const log = useMemo(() => decisionLog(bars, ind, all, enabled, first, start, end), [bars, ind, all, enabled, first, start, end]);
  const logBox = useRef<HTMLOListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [redealing, setRedealing] = useState(false);
  // The candles on screen now, and the ones to break apart when a new market is dealt.
  const latest = useRef<Candle[]>([]);
  const outgoing = useRef<Candle[] | null>(null);

  // Follow the newest line while playing; otherwise keep the selected entry's reasoning in view.
  useEffect(() => {
    const list = logBox.current;
    if (!list) return;
    if (cursor !== null) { list.scrollTop = list.scrollHeight; return; }
    const row = selected && list.querySelector<HTMLElement>(`[data-entry="${selected.entry}"]`);
    if (row) list.scrollTop = row.offsetTop - list.clientHeight / 3;
  }, [log, cursor, selected]);

  useEffect(() => {
    if (cursor === null) return;
    if (cursor >= bars.length - 1) { const done = setTimeout(() => setCursor(null), 600); return () => clearTimeout(done); }
    const fired = trades.some(trade => trade.entry === cursor);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Pause on each entry so its reason can be read; reduced motion jumps entry to entry.
    const nextEntry = trades.find(trade => trade.entry > cursor)?.entry ?? bars.length - 1;
    const timer = setTimeout(() => setCursor(still ? nextEntry : cursor + 1), fired ? 1800 : still ? 900 : 45);
    if (fired) setPicked(cursor);
    return () => clearTimeout(timer);
  }, [cursor, trades, bars.length]);
  const play = () => { if (cursor !== null) { setCursor(null); return; } setPicked(null); setCursor(first); };

  const H = width >= 640 ? 300 : 230, top = 16, bottom = H - 26;
  const shown = bars.slice(first);
  const drawn = shown.slice(0, end - first + 1);
  const lows = shown.map((b, i) => Math.min(b.low, ind.bbLower[first + i]));
  const highs = shown.map((b, i) => Math.max(b.high, ind.bbUpper[first + i]));
  // Every stop and target in view stays on the chart, so the exit geometry is visible.
  const lo = Math.min(...lows, ...trades.map(t => Math.min(t.stop, t.target)));
  const hi = Math.max(...highs, ...trades.map(t => Math.max(t.stop, t.target)));
  const pad = (hi - lo) * .06;
  const dayOf = (index: number) => bars[index].day - bars[first].day + 1;
  const y = (value: number) => top + (hi + pad - value) / (hi - lo + 2 * pad) * (bottom - top);
  const step = width / view, x = (index: number) => (index - first + .5) * step;
  const body = Math.max(1.5, step * .58);
  const line = (series: number[]) => series.slice(first).map((v, i) => `${i ? 'L' : 'M'}${x(first + i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const lowerBack = shown.map((_, i) => bars.length - 1 - i).map(k => `L${x(k).toFixed(1)} ${y(ind.bbLower[k]).toFixed(1)}`).join(' ');
  const band = `${line(ind.bbUpper)} ${lowerBack}Z`;
  const candles: Candle[] = shown.map((b, i) => ({ x: x(first + i), hi: y(b.high), lo: y(b.low), top: y(Math.max(b.open, b.close)), bottom: y(Math.min(b.open, b.close)), up: b.close >= b.open }));

  // Runs after every render, before the re-deal effect below, so it always holds the candles on screen.
  useLayoutEffect(() => { latest.current = candles; });
  // A new market: the old candles break into dots and settle into the new ones. Reduced motion swaps them.
  useLayoutEffect(() => {
    const from = outgoing.current, node = canvas.current;
    outgoing.current = null;
    if (!from || !node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setRedealing(true);
    return redeal(node, from, latest.current, width, H, () => setRedealing(false));
  }, [seed, width, H]);

  const toggle = (id: SignalId) => {
    setPicked(null);
    setCursor(null);
    setEnabled(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const reroll = () => { outgoing.current = latest.current; setPicked(null); setCursor(null); setSeed(current => nextSeed(current, view)); };
  const reasons = trades.reduce<Record<string, number>>((all, t) => ({ ...all, [t.reason]: (all[t.reason] ?? 0) + 1 }), {});
  const describe = (t: Trade) => `${t.side === 'long' ? 'Long' : 'Short'}, ${signalInfo[t.signal].name}, ${minuteLabel(bars[t.entry].minute)} on day ${dayOf(t.entry)}. Exit: ${t.reason.toLowerCase()}.`;

  return <figure className="project-mechanism wl-lab wl-signals" aria-labelledby="wl-signals-title">
    <div className="pm-heading"><span>03 / SIGNAL LAB</span><strong id="wl-signals-title">Three signals take turns. ATR decides the exit.</strong></div>
    <div className="wl-controls">
      <div className="wl-toggles" role="group" aria-label="Entry signals, in the order the bot checks them">
        {signalOrder.map((id, index) => <button type="button" key={id} aria-pressed={enabled.has(id)} onClick={() => toggle(id)} style={{ '--wl-signal': signalInfo[id].colour } as React.CSSProperties} title={signalInfo[id].rule}>
          <i aria-hidden="true" /><small>{index + 1}</small>{signalInfo[id].name}
        </button>)}
      </div>
      <div className="wl-actions">
        <button type="button" className="wl-reroll wl-play" onClick={play} aria-pressed={cursor !== null}>{cursor === null ? <>Play it bar by bar <span aria-hidden="true">▶</span></> : <>Stop <span aria-hidden="true">■</span></>}</button>
        <button type="button" className="wl-reroll" onClick={reroll}>New market <span aria-hidden="true">↻</span></button>
      </div>
    </div>
    <div className={`wl-chart${redealing ? ' is-redealing' : ''}`} ref={box}>
      <canvas ref={canvas} className="wl-redeal" style={{ width, height: H }} aria-hidden="true" />
      <svg width={width} height={H} role="group" aria-label={`Synthetic hourly candles with ${trades.length} entries. Select an entry to see its stop, target and exit.`}>
        <path className="wl-band" d={band} />
        <path className="wl-ema" d={line(ind.ema20)} />
        {shown.map((b, i) => i && b.day !== shown[i - 1].day ? <line key={`d${i}`} className="wl-day" x1={x(first + i) - step / 2} x2={x(first + i) - step / 2} y1={top} y2={bottom} /> : null)}
        {drawn.map((b, i) => <g key={i} className={b.close >= b.open ? 'wl-up' : 'wl-down'}>
          <line x1={x(first + i)} x2={x(first + i)} y1={y(b.high)} y2={y(b.low)} />
          <rect x={x(first + i) - body / 2} width={body} y={y(Math.max(b.open, b.close))} height={Math.max(1, Math.abs(y(b.open) - y(b.close)))} />
        </g>)}
        {selected && (() => {
          // Levels run at least ten candles so a short trade still shows its whole exit plan.
          const x0 = x(selected.entry), x1 = Math.min(width - 2, Math.max(x(selected.exit), x(selected.entry + 10)));
          const label = (value: number, text: string, cls: string) => {
            const end = x1 > width - 70;
            return <text className={`wl-level-label ${cls}`} x={end ? x0 - 6 : x1 + 6} y={y(value) + 4} textAnchor={end ? 'end' : 'start'}>{text}</text>;
          };
          return <g className="wl-exit-plan">
            <rect className="wl-span" x={x0} width={Math.max(step, x(selected.exit) - x0)} y={top} height={bottom - top} />
            <line className="wl-stop" x1={x0} x2={x1} y1={y(selected.stop)} y2={y(selected.stop)} />
            <line className="wl-target" x1={x0} x2={x1} y1={y(selected.target)} y2={y(selected.target)} />
            {selected.trail !== null && <line className="wl-trail" x1={x0} x2={x1} y1={y(selected.trail)} y2={y(selected.trail)} />}
            {label(selected.stop, `stop · ${config.exits.stopAtr} ATR`, 'wl-s')}
            {label(selected.target, `target · ${config.exits.targetAtr} ATR`, 'wl-t')}
            {selected.exit <= end && <circle className="wl-exit" cx={x(selected.exit)} cy={y(selected.exitPrice)} r={4.5} />}
          </g>;
        })()}
        {live.map(trade => {
          const long = trade.side === 'long', bar = bars[trade.entry];
          const cx = x(trade.entry), cy = long ? y(bar.low) + 13 : y(bar.high) - 13;
          return <g key={trade.entry} className={`wl-marker${selected?.entry === trade.entry ? ' is-selected' : ''}`} role="button" tabIndex={0}
            aria-label={describe(trade)} aria-pressed={selected?.entry === trade.entry}
            onClick={() => setPicked(trade.entry)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setPicked(trade.entry); } }}>
            <circle cx={cx} cy={cy} r={14} className="wl-hit" />
            <path d={long ? `M${cx} ${cy - 6}l6 10h-12z` : `M${cx} ${cy + 6}l6 -10h-12z`} fill={signalInfo[trade.signal].colour} />
          </g>;
        })}
        <text className="wl-axis" x={4} y={H - 8}>{width >= 640 ? '20 trading days · hourly candles' : '10 trading days · hourly'}</text>
      </svg>
    </div>
    <div className="wl-readout" aria-live="polite">
      {selected ? <>
        <p className="wl-trade"><b style={{ color: signalInfo[selected.signal].colour }}>{selected.side === 'long' ? '▲ Long' : '▼ Short'} · {signalInfo[selected.signal].name}</b>
          <span>Entered {minuteLabel(bars[selected.entry].minute)}, day {dayOf(selected.entry)}, at {price(selected.entryPrice)}</span>
          <span className="wl-why">Why: {signalInfo[selected.signal].rule}</span></p>
        <dl className="wl-levels">
          <div><dt>Target · {config.exits.targetAtr} ATR</dt><dd className="wl-t">{price(selected.target)}</dd></div>
          <div><dt>Stop · {config.exits.stopAtr} ATR</dt><dd className="wl-s">{price(selected.stop)}</dd></div>
          <div><dt>Exit{selected.exit <= end ? ` · ${selected.exit - selected.entry}h later` : ''}</dt><dd>{selected.exit <= end ? selected.reason : 'Open…'}</dd></div>
        </dl>
      </> : <p className="wl-trade"><b>No entries in this stretch.</b><span>Switch a signal back on, or try a new market.</span></p>}
      <p className="wl-tally">{cursor !== null ? `Playing: ${live.length} of ${trades.length} entries so far.` : <>{trades.length} {trades.length === 1 ? 'entry' : 'entries'} in view{trades.length ? ': ' + Object.entries(reasons).map(([reason, count]) => `${count} ${reason.toLowerCase()}`).join(', ') : ''}.</>}</p>
    </div>
    <div className="wl-log">
      <p className="wl-log-head"><span>Decision log</span><span>{cursor !== null ? 'Live, bar by bar.' : 'What the rules saw on every bar in view. Select an entry to jump to it.'}</span></p>
      <ol ref={logBox} tabIndex={0} aria-label="The bot’s decision on each bar, in order">
        {log.map(row => <li key={`${row.kind}${row.bar}`} data-entry={row.kind === 'entry' ? row.bar : undefined}
          className={`wl-log-row is-${row.kind}${row.trade !== undefined && row.trade === selected?.entry ? ' is-current' : ''}`}
          style={row.signal ? { '--wl-signal': signalInfo[row.signal].colour } as React.CSSProperties : undefined}>
          <time>{row.kind === 'day' ? `Day ${row.day}` : row.time}</time><p>{row.text}</p>
        </li>)}
      </ol>
    </div>
    <figcaption>
      The bot checks the signals in this order and takes the first that fires, one position at a time, between 10:15 and 14:00.
      Its target sits {config.exits.targetAtr} ATR away and its stop {config.exits.stopAtr} ATR away, so it is built to win often and lose rarely but larger; read a win rate next to the size of the losses.
      <small className="pm-disclaimer">Candles are synthetic, generated in your browser, and quiet stretches are skipped. These are not market data or the study’s 377 trades. Position sizing and the daily loss limit are left out.</small>
    </figcaption>
  </figure>;
}

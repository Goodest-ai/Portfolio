import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { loadRecord, longDate, monthName, monthYear, MONITOR_URL, niceTicks, signedPct, type PublicRecord, type Run } from './recordData';

type Tab = 'replay' | 'forward';
/* Validated against the band's #161a22 surface (lightness band, chroma floor, colour-blind separation). */
const COLOUR = { portfolio: '#c4862b', benchmark: '#5c8fd6' };

function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" stroke="currentColor" strokeWidth="1.5" /></svg>;
}

/** Year ticks over a long run, month ticks over a short one, at the first trading day of each. */
function timeTicks(run: Run) {
  const long = run.points.length > 300;
  const start = run.points[0].date;
  const ticks: { index: number; label: string }[] = [{ index: 0, label: long ? start.slice(0, 4) : monthName(start) }];
  run.points.forEach((point, index) => {
    const previous = run.points[index - 1];
    if (!previous) return;
    // Skip a tick that would crowd the start label.
    if (index < run.points.length * .06) return;
    if (long ? point.date.slice(0, 4) !== previous.date.slice(0, 4) : point.date.slice(5, 7) !== previous.date.slice(5, 7)) ticks.push({ index, label: long ? point.date.slice(0, 4) : monthName(point.date) });
  });
  return ticks;
}

function Plot({ run, benchmark }: { run: Run; benchmark: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => setHover(null), [run]);

  const wide = width >= 640;
  const left = 46, right = wide ? 128 : 10;
  const mainTop = 10, mainH = wide ? 230 : 180, gap = 40, ddH = wide ? 78 : 64;
  const ddTop = mainTop + mainH + gap, axisY = ddTop + ddH + 18, H = axisY + 6;
  const { points } = run;
  const n = points.length, plotW = width - left - right;
  const x = (i: number) => left + i / (n - 1) * plotW;

  const values = points.flatMap(p => [p.portfolio, p.benchmark]);
  const lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo) * .08;
  const yTicks = niceTicks(lo - pad, hi + pad, wide ? 5 : 4);
  const y0 = Math.min(yTicks[0], lo - pad), y1 = Math.max(yTicks[yTicks.length - 1], hi + pad);
  const y = (v: number) => mainTop + (y1 - v) / (y1 - y0) * mainH;
  const worst = Math.min(run.portfolio.maxDd, run.benchmark.maxDd);
  const ddTicks = niceTicks(worst * 1.1, 0, 2);
  const ddLo = Math.min(ddTicks[0], worst * 1.1);
  const yd = (v: number) => ddTop + v / ddLo * ddH;
  const path = (f: (i: number) => number) => points.map((_, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${f(i).toFixed(1)}`).join('');
  const ddArea = `${path(i => yd(points[i].ddPortfolio))}L${x(n - 1)} ${yd(0)}L${x(0)} ${yd(0)}Z`;
  const ticks = timeTicks(run);

  // End labels sit beside the last value; if the two would touch, the legend alone names the lines.
  const endP = y(points[n - 1].portfolio), endB = y(points[n - 1].benchmark);
  const endLabels = wide && Math.abs(endP - endB) >= 30;

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const i = Math.round((event.clientX - bounds.left - left) / plotW * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const keys = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = event.shiftKey ? 20 : 1;
    const moves: Record<string, (i: number) => number> = { ArrowLeft: i => i - step, ArrowRight: i => i + step, Home: () => 0, End: () => n - 1 };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setHover(current => Math.max(0, Math.min(n - 1, move(current ?? n - 1))));
  };
  const at = hover === null ? null : points[hover];

  return <div className="rc-plot" ref={box}>
    <svg width={width} height={H} tabIndex={0} role="img" onPointerMove={pick} onPointerLeave={() => setHover(null)} onKeyDown={keys} onBlur={() => setHover(null)}
      aria-label={`Growth of 100 from ${longDate(points[0].date)} to ${longDate(points[n - 1].date)}. Portfolio ${signedPct(run.portfolio.ret)}, worst drawdown ${signedPct(run.portfolio.maxDd)}. ${benchmark} ${signedPct(run.benchmark.ret)}, worst drawdown ${signedPct(run.benchmark.maxDd)}. Use the arrow keys to read single days.`}>
      {yTicks.map(t => <g key={`y${t}`} className="rc-grid"><line x1={left} x2={left + plotW} y1={y(t)} y2={y(t)} /><text x={left - 8} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
      <line className="rc-base" x1={left} x2={left + plotW} y1={y(100)} y2={y(100)} />
      <path d={path(i => y(points[i].benchmark))} className="rc-line" stroke={COLOUR.benchmark} />
      <path d={path(i => y(points[i].portfolio))} className="rc-line" stroke={COLOUR.portfolio} />
      {endLabels && <>
        <text className="rc-end" x={left + plotW + 10} y={endP + 4}><tspan>Portfolio</tspan><tspan className="rc-end-value" x={left + plotW + 10} dy="15">{points[n - 1].portfolio.toFixed(1)}</tspan></text>
        <text className="rc-end" x={left + plotW + 10} y={endB + 4}><tspan>{benchmark}</tspan><tspan className="rc-end-value" x={left + plotW + 10} dy="15">{points[n - 1].benchmark.toFixed(1)}</tspan></text>
      </>}

      <text className="rc-panel" x={left} y={ddTop - 14}>Drawdown: the fall from the last high</text>
      {ddTicks.map(t => <g key={`d${t}`} className="rc-grid"><line x1={left} x2={left + plotW} y1={yd(t)} y2={yd(t)} /><text x={left - 8} y={yd(t) + 4} textAnchor="end">{t === 0 ? '0%' : signedPct(t, 0)}</text></g>)}
      <path d={ddArea} fill={COLOUR.portfolio} opacity=".14" />
      <path d={path(i => yd(points[i].ddBenchmark))} className="rc-line" stroke={COLOUR.benchmark} />
      <path d={path(i => yd(points[i].ddPortfolio))} className="rc-line" stroke={COLOUR.portfolio} />

      {ticks.map(t => <text key={t.index} className="rc-time" x={x(t.index)} y={axisY} textAnchor={t.index === 0 ? 'start' : 'middle'}>{t.label}</text>)}
      {at && hover !== null && <g className="rc-cursor">
        <line x1={x(hover)} x2={x(hover)} y1={mainTop} y2={ddTop + ddH} />
        {([['portfolio', y(at.portfolio)], ['benchmark', y(at.benchmark)], ['portfolio', yd(at.ddPortfolio)], ['benchmark', yd(at.ddBenchmark)]] as const).map(([key, cy], k) =>
          <circle key={k} cx={x(hover)} cy={cy} r={4.5} fill={COLOUR[key]} />)}
      </g>}
    </svg>
    {at && hover !== null && <div className={`rc-tip${x(hover) > width * .62 ? ' is-left' : ''}`} style={{ left: x(hover) }} aria-hidden="true">
      <strong>{longDate(at.date)}</strong>
      <span><i style={{ background: COLOUR.portfolio }} />Portfolio <b>{signedPct(at.portfolio / 100 - 1)}</b> <em>{at.ddPortfolio < -.0005 ? `${signedPct(at.ddPortfolio)} off high` : 'at a high'}</em></span>
      <span><i style={{ background: COLOUR.benchmark }} />{benchmark} <b>{signedPct(at.benchmark / 100 - 1)}</b> <em>{at.ddBenchmark < -.0005 ? `${signedPct(at.ddBenchmark)} off high` : 'at a high'}</em></span>
    </div>}
  </div>;
}

/*
 * The combined portfolio against the NIFTY 50: the historical replay and the forward paper record,
 * always on separate tabs, never joined into one line.
 */
export default function RecordChart() {
  const [record, setRecord] = useState<PublicRecord | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('replay');
  useEffect(() => {
    const controller = new AbortController();
    loadRecord(controller.signal).then(setRecord).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  const run = record?.[tab];
  const first = run?.points[0].date ?? '', last = run?.points[run.points.length - 1].date ?? '';
  const tabs: { id: Tab; name: string; when: string }[] = record ? [
    { id: 'replay', name: 'Historical replay', when: `${monthYear(record.replay.points[0].date)} – ${monthYear(record.replay.points[record.replay.points.length - 1].date)}, out of sample` },
    { id: 'forward', name: 'Forward paper', when: `since ${longDate(record.forward.points[0].date)}` },
  ] : [];

  return <figure className="project-mechanism rc-record" aria-labelledby="rc-title">
    <div className="pm-heading"><span>01 / THE RECORD</span><strong id="rc-title">The blend against the NIFTY 50, every trading day.</strong></div>
    {!record ? <div className="rc-loading" role="status">{failed ? <>The record could not be loaded. <a href={MONITOR_URL} target="_blank" rel="noreferrer">See it on the strategy monitor <Arrow /></a></> : 'Loading the public record…'}</div> : run && <>
      <div className="rc-top">
        <div className="rc-tabs" role="group" aria-label="Which record">
          {tabs.map(t => <button type="button" key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}><b>{t.name}</b><small>{t.when}</small></button>)}
        </div>
        <table className="rc-stats">
          <caption className="wl-sr">{tabs.find(t => t.id === tab)?.name}, {longDate(first)} to {longDate(last)}</caption>
          <thead><tr><th scope="col"><span className="wl-sr">Series</span></th><th scope="col">Return</th><th scope="col">Worst drawdown</th></tr></thead>
          <tbody>
            <tr><th scope="row"><i style={{ background: COLOUR.portfolio }} />Combined portfolio</th><td className="is-lead">{signedPct(run.portfolio.ret)}</td><td className="is-lead">{signedPct(run.portfolio.maxDd)}</td></tr>
            <tr><th scope="row"><i style={{ background: COLOUR.benchmark }} />{record.benchmark}</th><td>{signedPct(run.benchmark.ret)}</td><td>{signedPct(run.benchmark.maxDd)}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="rc-note">{tab === 'replay'
        ? 'The blend’s rules replayed over a window the study kept out of fitting.'
        : 'The same rules, run forward on paper after the replay window, so the results arrive as the days do.'}</p>
      <Plot run={run} benchmark={record.benchmark} />
      <figcaption>
        <small className="pm-disclaimer">Simulated: neither record is real money. Both lines start at 100; trading costs of {record.costBps} bps a side are assumed. {record.benchmark} is the price index, without dividends. From the public feed of my strategy monitor, {record.snapshot ? `saved copy to ${longDate(record.latest)} (the live feed was unreachable)` : `updated to ${longDate(record.latest)}`}.</small>
        <a className="rc-link" href={MONITOR_URL} target="_blank" rel="noreferrer">Open the strategy monitor <Arrow /></a>
      </figcaption>
    </>}
  </figure>;
}

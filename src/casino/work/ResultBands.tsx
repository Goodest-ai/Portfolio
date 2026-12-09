import { useState } from 'react';
import SignalLab from './SignalLab';
import ProjectMechanism from '../ProjectMechanism';

/* Validated against the band's #161a22 surface; the text inside each block is near-black. */
const WIN = '#3a9fd0', LOSS = '#cf6a33';

/** The interactive explainer stays one click away; it opens as its own band under the result. */
function More({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
  return <button type="button" className="rb-more" aria-expanded={open} onClick={onToggle}>
    {open ? 'Hide it' : label} <span aria-hidden="true">{open ? '−' : '+'}</span>
  </button>;
}

/* The bot's reported study: 377 trades at a 63.4% win rate, so 239 wins and 138 losses. */
const TRADES = 377, WINS = 239, LOSSES = TRADES - WINS;

export function BotRecord() {
  const share = (n: number) => `${(n / TRADES * 100).toFixed(1)}%`;
  const [open, setOpen] = useState(false);
  return <>
    <figure className="project-mechanism rb-band" aria-labelledby="rb-bot-title">
      <div className="pm-heading"><span>02 / THE RECORD</span><strong id="rb-bot-title">377 trades in the study. 239 of them won.</strong></div>
      <div className="rb-split" role="img" aria-label={`${WINS} winning trades (${share(WINS)}) and ${LOSSES} losing trades (${share(LOSSES)}), out of ${TRADES}.`}>
        <span style={{ flexGrow: WINS, background: WIN }}><b>{WINS} wins</b> {share(WINS)}</span>
        <span style={{ flexGrow: LOSSES, background: LOSS }}><b>{LOSSES} losses</b> {share(LOSSES)}</span>
      </div>
      <dl className="rb-tiles">
        <div><dt>Average worst drawdown per test window</dt><dd>0.48%</dd></div>
        <div><dt>Screened NSE stocks</dt><dd>12</dd></div>
        <div><dt>Entry signals, with ATR-based exits</dt><dd>3</dd></div>
      </dl>
      <figcaption>
        The stop sits farther away than the target, so a loss is larger than a win. That is why the win rate is shown next to the drawdown.
        <small className="pm-disclaimer">Figures as reported by the study. The win and loss counts apply the reported 63.4% win rate to the 377 trades.</small>
      </figcaption>
      <More label="Watch the rules trade a synthetic market" open={open} onToggle={() => setOpen(value => !value)} />
    </figure>
    {open && <SignalLab />}
  </>;
}

/* Reported results: about 0.8 bps better than sending the order at once, and 0.19 bps over VWAP. */
const GAINS = [
  { against: 'Sending the whole order at once', bps: .8, shown: '~0.8 bps', how: 'Best of five slicing rules, on about 1,800 orders, with bootstrap confidence intervals' },
  { against: 'VWAP, the day’s average price', bps: .19, shown: '+0.19 bps', how: 'After a self-checking walk-forward loop caught a rule gaming the metric' },
];
const SCALE = 1;
/* What a basis point is worth on a large order: plain arithmetic, 1 bp = 0.01%. */
const ORDER = 10_00_00_000;
const rupees = (bps: number) => `₹${Math.round(ORDER * bps / 10_000).toLocaleString('en-IN')}`;

export function ExecutionRecord() {
  const [open, setOpen] = useState(false);
  return <>
    <figure className="project-mechanism rb-band" aria-labelledby="rb-exec-title">
      <div className="pm-heading"><span>03 / THE RESULT</span><strong id="rb-exec-title">Cheaper fills than the two usual baselines.</strong></div>
      <p className="rb-axis-title">Saving per order, in basis points (1 bp = 0.01%)</p>
      <ul className="rb-bars">
        {GAINS.map(gain => <li key={gain.against}>
          <p><span>vs</span> {gain.against}</p>
          <div className="rb-track"><i style={{ width: `${gain.bps / SCALE * 100}%` }} /><b>{gain.shown}</b></div>
          <small>{gain.how}. On a ₹10 crore order, about {rupees(gain.bps)}.</small>
        </li>)}
      </ul>
      <div className="rb-ticks" aria-hidden="true">{[0, .25, .5, .75, 1].map(t => <span key={t} style={{ left: `${t / SCALE * 100}%` }}>{t}</span>)}</div>
      <figcaption>
        <small className="pm-disclaimer">Figures as reported by the team’s study. The rupee amounts are arithmetic on an example order size, not results.</small>
      </figcaption>
      <More label="See how an order gets sliced" open={open} onToggle={() => setOpen(value => !value)} />
    </figure>
    {open && <ProjectMechanism />}
  </>;
}

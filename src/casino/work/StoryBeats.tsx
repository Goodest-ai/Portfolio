import { useState } from 'react';
import Term from './Term';

const beats = [
  [
    <>A big <Term k="parent order" /> moves the price against you if it is sent all at once.</>,
    <>Slice it into smaller trades, timed by what options dealers must do to stay hedged: <Term k="GEX" />, <Term k="Vanna" /> and <Term k="Charm" />.</>,
    <>Five slicing rules, each scored against <Term k="VWAP" /> on about 1,800 orders, with <Term k="bootstrap CI">confidence intervals</Term> and <Term k="walk-forward" /> testing.</>,
  ],
  [
    <>Pairs trades, low-volatility stocks and gold each make money in different conditions.</>,
    <>Give each the same share of risk, not the same money (<Term k="inverse volatility" />), then scale the blend to a <Term k="volatility target" />. Rebalanced daily.</>,
    <>Out of sample, 2024–26, the study reports a <Term k="Sharpe" /> ratio of 2.02 and a <Term k="max drawdown" /> of −2.2%.</>,
  ],
  [
    <>Intraday, prices that stretch too far often snap back. This system trades that snap-back.</>,
    <>Three signals spot the stretch (<Term k="Bollinger band" />, <Term k="RSI" />, VWAP with EMA). <Term k="ATR" /> sets every stop and target. Orders go through Zerodha Kite.</>,
    <>Signals are checked <Term k="walk-forward" />. The study reports 377 trades and a 63.4% win rate.</>,
  ],
];
const labels = ['THE PROBLEM', 'THE IDEA', 'HOW IT’S JUDGED'];

/** Three short beats in plain language, with the technical paragraph one click away. */
export default function StoryBeats({ index, method }: { index: number; method: string }) {
  const [technical, setTechnical] = useState(false);
  return <div className="wl-beats">
    <h4>IN PLAIN WORDS <span>Dotted words explain themselves.</span></h4>
    <ol>{beats[index].map((beat, i) => <li key={labels[i]}><span>{labels[i]}</span><p>{beat}</p></li>)}</ol>
    <button type="button" className="wl-technical" aria-expanded={technical} onClick={() => setTechnical(value => !value)}>
      {technical ? 'Hide' : 'Show'} the technical version <span aria-hidden="true">{technical ? '−' : '+'}</span>
    </button>
    {technical && <p className="wl-technical-text">{method}</p>}
  </div>;
}

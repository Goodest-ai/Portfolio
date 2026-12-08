import { useId, useState } from 'react';

const sleeves = [
  { name: 'Pairs', colour: '#8fbba5' },
  { name: 'Low-vol equities', colour: '#e58f7c' },
  { name: 'Gold', colour: '#e2a24a' },
];
/** Quick scenarios. Each is a set of example inputs, not an estimate from the study. */
const presets = [
  { name: 'Starting point', vols: [.05, .12, .15], rho: .2, note: 'A calm pairs sleeve, livelier stocks and gold, loosely related.' },
  { name: 'Gold gets jumpy', vols: [.05, .12, .28], rho: .2, note: 'Gold’s capital shrinks so its share of risk stays the same.' },
  { name: 'Everything moves together', vols: [.05, .12, .15], rho: .75, note: 'Diversification fades, so the blend is jumpier and needs less scaling up to reach the target.' },
  { name: 'Quiet markets', vols: [.03, .07, .09], rho: .2, note: 'Lower volatility everywhere, so volatility targeting scales the blend up.' },
];
type Weighting = 'inverse' | 'equal';
const pct = (value: number, digits = 0) => `${(value * 100).toFixed(digits)}%`;

/** Inverse-volatility weights, Euler risk contributions and a volatility-target scale. */
function blend(vols: number[], rho: number, weighting: Weighting, target: number) {
  const raw = vols.map(v => weighting === 'inverse' ? 1 / v : 1);
  const total = raw.reduce((a, b) => a + b, 0);
  const weights = raw.map(r => r / total);
  const covariance = (i: number, j: number) => (i === j ? 1 : rho) * vols[i] * vols[j];
  const marginal = weights.map((_, i) => weights.reduce((sum, w, j) => sum + w * covariance(i, j), 0));
  const variance = weights.reduce((sum, w, i) => sum + w * marginal[i], 0);
  const risk = weights.map((w, i) => w * marginal[i] / variance);
  const vol = Math.sqrt(variance);
  return { weights, risk, vol, scale: target / vol };
}

function Slider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format: (v: number) => string }) {
  const id = useId();
  return <div className="wl-slider">
    <label htmlFor={id}>{label}<output htmlFor={id}>{format(value)}</output></label>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
  </div>;
}

function Bar({ label, shares, note }: { label: string; shares: number[]; note: string }) {
  return <div className="wl-stack">
    <div className="wl-stack-label"><span>{label}</span><small>{note}</small></div>
    <div className="wl-stack-bar" role="img" aria-label={`${label}: ${shares.map((s, i) => `${sleeves[i].name} ${pct(s)}`).join(', ')}`}>
      {shares.map((share, i) => <span key={sleeves[i].name} style={{ flexBasis: `${share * 100}%`, background: sleeves[i].colour }}>{share > .11 ? pct(share) : ''}</span>)}
    </div>
  </div>;
}

export default function SleeveLab() {
  const [vols, setVols] = useState([.05, .12, .15]);
  const [rho, setRho] = useState(.2);
  const [target, setTarget] = useState(.08);
  const [weighting, setWeighting] = useState<Weighting>('inverse');
  const [preset, setPreset] = useState<number | null>(0);
  const choose = (index: number) => { setPreset(index); setVols(presets[index].vols); setRho(presets[index].rho); };
  const result = blend(vols, rho, weighting, target);
  const setVol = (index: number) => (value: number) => { setPreset(null); setVols(current => current.map((v, i) => i === index ? value : v)); };
  const changeRho = (value: number) => { setPreset(null); setRho(value); };

  return <figure className="project-mechanism wl-lab wl-sleeves" aria-labelledby="wl-sleeves-title">
    <div className="pm-heading"><span>02 / RISK BUDGET</span><strong id="wl-sleeves-title">Unequal capital. Shared risk.</strong></div>
    <div className="wl-sleeve-grid">
      <div className="wl-inputs">
        <p className="wl-hint">Try a scenario, or set the sliders yourself.</p>
        <div className="wl-presets" role="group" aria-label="Scenarios">{presets.map((item, i) => <button type="button" key={item.name} aria-pressed={preset === i} onClick={() => choose(i)}>{item.name}</button>)}</div>
        <p className="wl-preset-note" aria-live="polite">{preset === null ? 'Your own settings.' : presets[preset].note}</p>
        {sleeves.map((sleeve, i) => <Slider key={sleeve.name} label={`${sleeve.name} volatility`} value={vols[i]} min={.02} max={.3} step={.01} onChange={setVol(i)} format={v => pct(v)} />)}
        <Slider label="Correlation between sleeves" value={rho} min={-.2} max={.8} step={.05} onChange={changeRho} format={v => v.toFixed(2)} />
        <Slider label="Volatility target" value={target} min={.03} max={.15} step={.01} onChange={setTarget} format={v => pct(v)} />
      </div>
      <div className="wl-outputs">
        <div className="wl-weighting" role="group" aria-label="Weighting rule">
          <button type="button" aria-pressed={weighting === 'equal'} onClick={() => setWeighting('equal')}>Equal capital</button>
          <button type="button" aria-pressed={weighting === 'inverse'} onClick={() => setWeighting('inverse')}>Inverse volatility</button>
        </div>
        <Bar label="Capital" shares={result.weights} note={weighting === 'inverse' ? 'weight ∝ 1 / volatility' : 'one third each'} />
        <Bar label="Risk" shares={result.risk} note="share of portfolio variance" />
        <div className="wl-legend">{sleeves.map(s => <span key={s.name}><i style={{ background: s.colour }} />{s.name}</span>)}</div>
        <dl className="wl-levels wl-scale" aria-live="polite">
          <div><dt>Blend volatility</dt><dd>{pct(result.vol, 1)}</dd></div>
          <div><dt>Scale to hit {pct(target)}</dt><dd className="wl-t">×{result.scale.toFixed(2)}</dd></div>
          <div><dt>Largest risk share</dt><dd>{pct(Math.max(...result.risk))}</dd></div>
        </dl>
      </div>
    </div>
    <figcaption>
      {weighting === 'inverse'
        ? 'With inverse-volatility weights and one shared correlation, each sleeve carries the same share of risk however you set the inputs. Volatility targeting then scales the whole blend; the study rebalances this daily.'
        : 'Equal capital lets the most volatile sleeve dominate the risk. Switch to inverse volatility to see the budget even out.'}
      <small className="pm-disclaimer">The inputs are yours to set, not the study’s estimates. The study’s reported results are shown above.</small>
    </figcaption>
  </figure>;
}

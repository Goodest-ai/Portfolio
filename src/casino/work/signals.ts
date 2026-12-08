/*
 * A browser port of the entry and exit rules in Intraday-Trading-Bot
 * (strategy_v2.py with strategy_config.json). Prices are synthetic: they are
 * generated here and are not market data. Indicators follow the pandas_ta
 * definitions the bot uses; warm-up values can differ slightly.
 */

export const config = {
  emaShort: 20, emaLong: 50, rsiLength: 14, bbLength: 20, bbStd: 2, atrLength: 14, volumeSma: 20,
  rsiReversal: { oversold: 30, overbought: 70, lookback: 3, volume: .7 },
  bbBounce: { rsiLong: 50, rsiShort: 50, slopeBars: 5, slopeThreshold: .025, volume: .6 },
  vwapEma: { volume: .7, rsiLongMax: 35, rsiShortMin: 65 },
  exits: { stopAtr: 3, targetAtr: .4, trailStartAtr: .35, trailAtr: .25, minStopPct: .005, timeStop: 15 * 60 },
  window: { start: 10 * 60 + 15, end: 14 * 60 },
  maxTradesPerDay: 6,
} as const;

export type SignalId = 'bb' | 'rsi' | 'vwap';
export const signalOrder: SignalId[] = ['bb', 'rsi', 'vwap'];
export type Bar = { day: number; minute: number; open: number; high: number; low: number; close: number; volume: number };
export type Exit = 'Take profit' | 'Stop loss' | 'Trailing stop' | 'Time stop' | 'End of data';
export type Trade = {
  signal: SignalId; side: 'long' | 'short'; entry: number; entryPrice: number; atr: number;
  stop: number; target: number; exit: number; exitPrice: number; reason: Exit; trail: number | null;
};

const BARS_PER_DAY = 7; // 09:15 to 15:15 hourly candles.

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A mean-reverting random walk with a drifting anchor. Synthetic by design. */
export function syntheticBars(seed: number, days: number): Bar[] {
  const rand = random(seed);
  const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const bars: Bar[] = [];
  let close = 1000, anchor = 1000;
  for (let day = 0; day < days; day++) {
    anchor *= Math.exp(normal() * .012);
    for (let slot = 0; slot < BARS_PER_DAY; slot++) {
      const open = close * Math.exp(slot === 0 ? normal() * .003 : 0);
      const pull = Math.log(anchor / open) * .16;
      const shock = normal() * .0055 * (rand() < .15 ? 2.6 : 1);
      close = open * Math.exp(pull + shock);
      const wick = () => Math.abs(normal()) * .0022;
      const high = Math.max(open, close) * (1 + wick());
      const low = Math.min(open, close) * (1 - wick());
      const shape = slot === 0 || slot === BARS_PER_DAY - 1 ? 1.5 : 1;
      bars.push({ day, minute: 9 * 60 + 15 + slot * 60, open, high, low, close, volume: shape * Math.exp(normal() * .35) });
    }
  }
  return bars;
}

const empty = (n: number) => new Array<number>(n).fill(NaN);
const sma = (values: number[], n: number) => values.map((_, i) => i < n - 1 ? NaN : values.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n);
function ema(values: number[], n: number) {
  const out = empty(values.length), k = 2 / (n + 1);
  for (let i = n - 1; i < values.length; i++) out[i] = i === n - 1 ? sma(values.slice(0, n), n)[n - 1] : values[i] * k + out[i - 1] * (1 - k);
  return out;
}
/** Wilder's moving average, as pandas_ta uses for RSI and ATR. */
function rma(values: number[], n: number, from = 0) {
  const out = empty(values.length);
  for (let i = from + n - 1; i < values.length; i++) {
    out[i] = i === from + n - 1 ? values.slice(from, from + n).reduce((a, b) => a + b, 0) / n : (out[i - 1] * (n - 1) + values[i]) / n;
  }
  return out;
}

export type Indicators = { ema20: number[]; ema50: number[]; rsi: number[]; bbLower: number[]; bbUpper: number[]; bbMid: number[]; atr: number[]; vwap: number[]; volumeAvg: number[] };

export function indicators(bars: Bar[]): Indicators {
  const close = bars.map(b => b.close);
  const change = close.map((c, i) => i ? c - close[i - 1] : 0);
  const gain = rma(change.map(c => Math.max(c, 0)), config.rsiLength, 1);
  const loss = rma(change.map(c => Math.max(-c, 0)), config.rsiLength, 1);
  const rsi = gain.map((g, i) => Number.isNaN(g) ? NaN : loss[i] === 0 ? 100 : 100 - 100 / (1 + g / loss[i]));
  const mid = sma(close, config.bbLength);
  const spread = close.map((_, i) => {
    if (i < config.bbLength - 1) return NaN;
    const slice = close.slice(i - config.bbLength + 1, i + 1);
    return Math.sqrt(slice.reduce((sum, v) => sum + (v - mid[i]) ** 2, 0) / config.bbLength);
  });
  const range = bars.map((b, i) => i ? Math.max(b.high - b.low, Math.abs(b.high - close[i - 1]), Math.abs(b.low - close[i - 1])) : b.high - b.low);
  let tpv = 0, vol = 0;
  const vwap = bars.map((b, i) => {
    if (!i || b.day !== bars[i - 1].day) { tpv = 0; vol = 0; }
    tpv += (b.high + b.low + b.close) / 3 * b.volume; vol += b.volume;
    return tpv / vol;
  });
  return {
    ema20: ema(close, config.emaShort), ema50: ema(close, config.emaLong), rsi,
    bbMid: mid, bbLower: mid.map((m, i) => m - config.bbStd * spread[i]), bbUpper: mid.map((m, i) => m + config.bbStd * spread[i]),
    atr: rma(range, config.atrLength), vwap, volumeAvg: sma(bars.map(b => b.volume), config.volumeSma),
  };
}

type Signal = { id: SignalId; side: 'long' | 'short' } | null;
/** One signal's verdict on one bar, with the reason in plain words. */
export type Verdict = { id: SignalId; side: 'long' | 'short' | null; note: string };

const whole = (value: number) => Math.round(value);
/** The first condition that failed, in the order the rule lists them, or null if every one passed. */
const firstFailure = (checks: Array<[boolean, string]>) => checks.find(([ok]) => !ok)?.[1] ?? null;

/**
 * Each entry rule, with its reason. The trades come from this same function (through check below),
 * so the decision log can never disagree with what the bot actually did.
 */
export function explain(id: SignalId, bars: Bar[], ind: Indicators, i: number, start: number): Verdict {
  const b = bars[i], rsi = ind.rsi[i], up = b.close > b.open, down = b.close < b.open;
  if (id === 'bb') {
    const c = config.bbBounce, past = i - c.slopeBars >= start ? ind.ema50[i - c.slopeBars] : ind.ema50[i];
    const volume = b.volume > c.volume * ind.volumeAvg[i];
    let missed = '';
    if (b.low <= ind.bbLower[i]) {
      const fail = firstFailure([[b.close > ind.bbLower[i], 'it closed below the band'], [rsi < c.rsiLong, `RSI ${whole(rsi)} is not under ${c.rsiLong}`], [ind.ema50[i] >= past * (1 - c.slopeThreshold), 'EMA 50 is falling too fast'], [volume, 'volume is too thin'], [up, 'the candle is not green']]);
      if (!fail) return { id, side: 'long', note: `touched the lower band and closed back inside, RSI ${whole(rsi)}` };
      missed = `touched the lower band, but ${fail}`;
    }
    if (b.high >= ind.bbUpper[i]) {
      const fail = firstFailure([[b.close < ind.bbUpper[i], 'it closed above the band'], [rsi > c.rsiShort, `RSI ${whole(rsi)} is not over ${c.rsiShort}`], [ind.ema50[i] <= past * (1 + c.slopeThreshold), 'EMA 50 is rising too fast'], [volume, 'volume is too thin'], [down, 'the candle is not red']]);
      if (!fail) return { id, side: 'short', note: `touched the upper band and closed back inside, RSI ${whole(rsi)}` };
      missed = `touched the upper band, but ${fail}`;
    }
    return { id, side: null, note: missed || 'price stayed inside the band' };
  }
  if (id === 'rsi') {
    const c = config.rsiReversal;
    if (i - c.lookback < start) return { id, side: null, note: 'not enough history yet' };
    const recent = ind.rsi.slice(i - c.lookback, i);
    const volume = b.volume > c.volume * ind.volumeAvg[i];
    let missed = '';
    if (Math.min(...recent) < c.oversold) {
      const fail = firstFailure([[rsi > c.oversold, `it has not turned back up yet (${whole(rsi)})`], [up, 'the candle is not green'], [volume, 'volume is too thin']]);
      if (!fail) return { id, side: 'long', note: `RSI dipped under ${c.oversold} and turned back up to ${whole(rsi)}` };
      missed = `RSI dipped under ${c.oversold}, but ${fail}`;
    }
    if (Math.max(...recent) > c.overbought) {
      const fail = firstFailure([[rsi < c.overbought, `it has not turned back down yet (${whole(rsi)})`], [down, 'the candle is not red'], [volume, 'volume is too thin']]);
      if (!fail) return { id, side: 'short', note: `RSI went over ${c.overbought} and turned back down to ${whole(rsi)}` };
      missed = `RSI went over ${c.overbought}, but ${fail}`;
    }
    return { id, side: null, note: missed || `RSI stayed between ${c.oversold} and ${c.overbought} (${whole(rsi)})` };
  }
  const c = config.vwapEma, volume = b.volume > c.volume * ind.volumeAvg[i];
  if (b.close < ind.vwap[i] && b.close < ind.ema20[i]) {
    const fail = firstFailure([[rsi < c.rsiLongMax, `RSI ${whole(rsi)} is not under ${c.rsiLongMax}`], [up, 'the candle is not green'], [volume, 'volume is too thin']]);
    return fail ? { id, side: null, note: `stretched below VWAP and EMA 20, but ${fail}` } : { id, side: 'long', note: `stretched below VWAP and EMA 20 with RSI ${whole(rsi)}, and turning up` };
  }
  if (b.close > ind.vwap[i] && b.close > ind.ema20[i]) {
    const fail = firstFailure([[rsi > c.rsiShortMin, `RSI ${whole(rsi)} is not over ${c.rsiShortMin}`], [down, 'the candle is not red'], [volume, 'volume is too thin']]);
    return fail ? { id, side: null, note: `stretched above VWAP and EMA 20, but ${fail}` } : { id, side: 'short', note: `stretched above VWAP and EMA 20 with RSI ${whole(rsi)}, and turning down` };
  }
  return { id, side: null, note: 'price sits between VWAP and EMA 20' };
}

function check(id: SignalId, bars: Bar[], ind: Indicators, i: number, start: number): Signal {
  const verdict = explain(id, bars, ind, i, start);
  return verdict.side ? { id, side: verdict.side } : null;
}

/** The bot's loop: one position at a time, signals in priority order, ATR exits. */
export function backtest(bars: Bar[], ind: Indicators, enabled: Set<SignalId>, start: number): Trade[] {
  const trades: Trade[] = [], perDay = new Map<number, number>();
  const x = config.exits;
  let open: (Omit<Trade, 'exit' | 'exitPrice' | 'reason'> & { best: number }) | null = null;
  for (let i = start + 1; i < bars.length; i++) {
    const b = bars[i];
    if (open) {
      const long = open.side === 'long', unit = open.atr;
      if (long ? b.close > open.best : b.close < open.best) open.best = b.close;
      const gain = (long ? b.close - open.entryPrice : open.entryPrice - b.close) / unit;
      if (gain >= x.trailStartAtr && open.trail === null) open.trail = open.entryPrice + (long ? 1 : -1) * unit * x.trailAtr;
      if (open.trail !== null) {
        const next = open.best - (long ? 1 : -1) * unit * x.trailAtr;
        open.trail = long ? Math.max(open.trail, next) : Math.min(open.trail, next);
      }
      let reason: Exit | null = null, price = b.close;
      if (long ? b.low <= open.stop : b.high >= open.stop) { reason = 'Stop loss'; price = open.stop; }
      else if (long ? b.high >= open.target : b.low <= open.target) { reason = 'Take profit'; price = open.target; }
      else if (open.trail !== null && (long ? b.low <= open.trail : b.high >= open.trail)) { reason = 'Trailing stop'; price = open.trail; }
      else if (b.minute >= x.timeStop) reason = 'Time stop';
      else if (i === bars.length - 1) reason = 'End of data';
      if (reason) {
        const { best: _best, ...trade } = open;
        void _best;
        trades.push({ ...trade, exit: i, exitPrice: price, reason });
        open = null;
      }
      continue;
    }
    if (b.minute < config.window.start || b.minute > config.window.end) continue;
    if ((perDay.get(b.day) ?? 0) >= config.maxTradesPerDay) continue;
    const atr = ind.atr[i];
    if (!(atr > 0)) continue;
    let hit: Signal = null;
    for (const id of signalOrder) if (enabled.has(id) && (hit = check(id, bars, ind, i, start))) break;
    if (!hit) continue;
    const long = hit.side === 'long';
    const stopDistance = Math.max(atr * x.stopAtr, b.close * x.minStopPct);
    const targetDistance = Math.max(atr * x.targetAtr, b.close * x.minStopPct);
    open = {
      signal: hit.id, side: hit.side, entry: i, entryPrice: b.close, atr, trail: null, best: b.close,
      stop: b.close + (long ? -stopDistance : stopDistance), target: b.close + (long ? targetDistance : -targetDistance),
    };
    perDay.set(b.day, (perDay.get(b.day) ?? 0) + 1);
  }
  return trades;
}

/** Index of the first bar where every indicator the rules read is defined. */
export function warmup(ind: Indicators) {
  const columns = Object.values(ind) as number[][];
  return columns[0].findIndex((_, i) => columns.every(column => Number.isFinite(column[i])));
}

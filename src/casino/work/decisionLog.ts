import { config, explain, signalOrder, type Bar, type Indicators, type SignalId, type Trade } from './signals';

/*
 * The bot's reasoning, one bar at a time, built from the same rules and trades the chart shows.
 * Outside the entry window the bot only manages an open position, so those bars appear only
 * when something happens to one.
 */
export type LogRow = {
  bar: number; day: number; time: string;
  kind: 'day' | 'wait' | 'entry' | 'hold' | 'exit';
  text: string; signal?: SignalId; side?: 'long' | 'short'; trade?: number;
};

const names: Record<SignalId, string> = { bb: 'Bollinger', rsi: 'RSI', vwap: 'VWAP + EMA' };
export const clock = (minute: number) => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
const atr = (value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(2)} ATR`;

export function decisionLog(bars: Bar[], ind: Indicators, trades: Trade[], enabled: Set<SignalId>, first: number, start: number, end: number): LogRow[] {
  const rows: LogRow[] = [];
  for (let i = first; i <= end; i++) {
    const b = bars[i], day = b.day - bars[first].day + 1, time = clock(b.minute);
    if (i === first || b.day !== bars[i - 1].day) rows.push({ bar: i, day, time, kind: 'day', text: `Day ${day}. Entries only between ${clock(config.window.start)} and ${clock(config.window.end)}.` });
    const exiting = trades.find(t => t.exit === i);
    if (exiting) {
      const move = (exiting.side === 'long' ? exiting.exitPrice - exiting.entryPrice : exiting.entryPrice - exiting.exitPrice) / exiting.atr;
      rows.push({ bar: i, day, time, kind: 'exit', trade: exiting.entry, signal: exiting.signal, side: exiting.side, text: `${exiting.reason}, ${atr(move)}, ${i - exiting.entry}h after entry. Flat again.` });
      continue;
    }
    const holding = trades.find(t => t.entry < i && i < t.exit);
    if (holding) {
      const move = (holding.side === 'long' ? b.close - holding.entryPrice : holding.entryPrice - b.close) / holding.atr;
      const armed = move >= config.exits.trailStartAtr ? `, trailing stop armed past +${config.exits.trailStartAtr} ATR` : '';
      rows.push({ bar: i, day, time, kind: 'hold', trade: holding.entry, side: holding.side, text: `Holding ${holding.side}, ${atr(move)}${armed}. Stop and target unchanged.` });
      continue;
    }
    if (i <= start || b.minute < config.window.start || b.minute > config.window.end) continue;
    const entering = trades.find(t => t.entry === i);
    const verdicts = signalOrder.map(id => enabled.has(id) ? explain(id, bars, ind, i, start) : null);
    const checked: string[] = [];
    let row: LogRow | null = null;
    for (const [index, id] of signalOrder.entries()) {
      const verdict = verdicts[index];
      if (!verdict) { checked.push(`${names[id]} is off`); continue; }
      if (verdict.side) {
        const plan = `Stop ${config.exits.stopAtr} ATR away, target ${config.exits.targetAtr} ATR.`;
        row = entering
          ? { bar: i, day, time, kind: 'entry', trade: i, signal: id, side: verdict.side, text: `${checked.length ? checked.join('. ') + '. ' : ''}${names[id]} fires: ${verdict.note}. Go ${verdict.side}. ${plan}` }
          : { bar: i, day, time, kind: 'wait', text: `${names[id]} would fire, but the day already has ${config.maxTradesPerDay} trades. Wait.` };
        break;
      }
      checked.push(`${names[id]}: ${verdict.note}`);
    }
    rows.push(row ?? { bar: i, day, time, kind: 'wait', text: `${checked.join('. ')}. Wait.` });
  }
  return rows;
}

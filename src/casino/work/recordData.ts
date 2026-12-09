/*
 * The combined portfolio's public record, from the strategy monitor's aggregate feed.
 * Only the published daily index values are used: no positions, signals or private records.
 */
export const FEED_URL = 'https://piyush-portfolio-monitor.vercel.app/data/performance.json';
export const MONITOR_URL = 'https://piyush-portfolio-monitor.vercel.app/';

type FeedRow = { date: string; portfolio: number | null; benchmark: number | null };
type SnapshotRow = [string, number | null, number | null];
type Feed<R> = { sourceLatestDate: string; forwardStart: string; transactionCostBpsPerSide: number; benchmark: { name: string }; backtest: R[]; forward: R[] };

export type Point = { date: string; portfolio: number; benchmark: number; ddPortfolio: number; ddBenchmark: number };
export type Stats = { ret: number; maxDd: number };
export type Run = { points: Point[]; portfolio: Stats; benchmark: Stats };
export type PublicRecord = { latest: string; costBps: number; benchmark: string; replay: Run; forward: Run; snapshot: boolean };

/** Both lines start at 100; a missing day (an index holiday) repeats the day before. Drawdown is the fall from the running peak. */
function run(rows: FeedRow[]): Run {
  const clean: { date: string; p: number; b: number }[] = [];
  for (const row of rows) {
    const last = clean[clean.length - 1];
    const p = row.portfolio ?? last?.p, b = row.benchmark ?? last?.b;
    if (p != null && b != null) clean.push({ date: row.date, p, b });
  }
  const p0 = clean[0].p, b0 = clean[0].b;
  let peakP = 0, peakB = 0;
  const points = clean.map(({ date, p, b }) => {
    const portfolio = p / p0 * 100, benchmark = b / b0 * 100;
    peakP = Math.max(peakP, portfolio); peakB = Math.max(peakB, benchmark);
    return { date, portfolio, benchmark, ddPortfolio: portfolio / peakP - 1, ddBenchmark: benchmark / peakB - 1 };
  });
  const end = points[points.length - 1];
  return {
    points,
    portfolio: { ret: end.portfolio / 100 - 1, maxDd: Math.min(...points.map(x => x.ddPortfolio)) },
    benchmark: { ret: end.benchmark / 100 - 1, maxDd: Math.min(...points.map(x => x.ddBenchmark)) },
  };
}

const fromTuples = (rows: SnapshotRow[]): FeedRow[] => rows.map(([date, portfolio, benchmark]) => ({ date, portfolio, benchmark }));

function toRecord(feed: Feed<FeedRow>, snapshot: boolean): PublicRecord {
  return { latest: feed.sourceLatestDate, costBps: feed.transactionCostBpsPerSide, benchmark: feed.benchmark.name, replay: run(feed.backtest), forward: run(feed.forward), snapshot };
}

/** The live feed first; the copy saved in the repository if it can't be reached. */
export async function loadRecord(signal: AbortSignal): Promise<PublicRecord> {
  try {
    const response = await fetch(FEED_URL, { signal });
    if (!response.ok) throw new Error(String(response.status));
    const feed = await response.json() as Feed<FeedRow>;
    if (!feed.backtest?.length || !feed.forward?.length) throw new Error('empty feed');
    return toRecord(feed, false);
  } catch (error) {
    if (signal.aborted) throw error;
    const saved = (await import('./record-snapshot.json')).default as unknown as Feed<SnapshotRow>;
    return toRecord({ ...saved, backtest: fromTuples(saved.backtest), forward: fromTuples(saved.forward) }, true);
  }
}

export const signedPct = (value: number, digits = 1) => `${value >= 0 ? '+' : '−'}${Math.abs(value * 100).toFixed(digits)}%`;
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (date: string) => months[Number(date.slice(5, 7)) - 1];
export const longDate = (date: string) => `${Number(date.slice(8, 10))} ${monthName(date)} ${date.slice(0, 4)}`;
export const monthYear = (date: string) => `${monthName(date)} ${date.slice(0, 4)}`;

/** Round tick values covering [lo, hi], about `count` of them. */
export function niceTicks(lo: number, hi: number, count: number) {
  const raw = (hi - lo) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * power).find(s => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) ticks.push(+t.toFixed(10));
  return ticks;
}

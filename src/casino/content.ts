export interface Project {
  id: string;
  number: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  skills: string[];
  facts: { value: string; label: string }[];
  link?: string;
  suit: string;
  /* Featured stories only: what Piyush personally did, and the lines around the story. */
  role?: string;
  context?: string;
  method?: string;
  studyNote?: string;
  aside?: string;
}

/* Internship dates and figures follow the résumé (May–July 2026). Own work leads; team work is labelled as such. */
export const internship = 'Quant research intern, IITB–Citadel Securities Quant Research Lab, May–July 2026';

export const projects: Project[] = [
  {
    id: 'portfolio-blend', number: '01', suit: '♦',
    title: 'Three sleeves. One portfolio.', category: 'Portfolio construction',
    summary: 'Pairs, low-volatility equities and gold, blended so each carries the same share of risk.',
    description: 'A daily-rebalanced, inverse-volatility blend of three sleeves: pairs trading, low-volatility equities and volatility-targeted gold. Out of sample (2024–26) the study reports a Sharpe ratio of 2.02 at a −2.2% maximum drawdown, and the blend was positive in all six market regimes tested (2018–24) and across rolling windows. Built during my quant research internship at the IITB–Citadel Securities Quant Research Lab (May–July 2026).',
    skills: ['Portfolio construction', 'Pairs trading', 'Risk management', 'Volatility targeting', 'Python'],
    facts: [{ value: '2.02', label: 'Reported OOS Sharpe' }, { value: '−2.2%', label: 'Reported OOS max drawdown' }, { value: '6 / 6', label: 'Market regimes positive, 2018–24' }],
    role: 'The pairs-trading sleeve is mine alone, and blending the three sleeves into one tested portfolio was my idea. Adding gold was my research partner’s call.',
    context: 'QUANT RESEARCH INTERNSHIP, MAY–JUL 2026 / IITB–CITADEL SECURITIES QUANT RESEARCH LAB',
    method: 'Pairs, low-volatility equities and volatility-targeted gold share one risk budget through inverse-volatility weights, rebalanced daily. Evaluated out of sample (2024–26), across six market regimes (2018–24) and on rolling windows.',
    studyNote: 'Reported study results · out of sample, 2024–26.',
    aside: 'Getting different things to disagree productively.',
  },
  {
    id: 'trading-bot', number: '02', suit: '♣',
    title: 'Signals meet execution', category: 'Systematic trading',
    summary: 'An intraday mean-reversion bot trading live on the NSE, with explicit position sizing and stop-losses.',
    description: 'A Python intraday bot trading live on the NSE through Zerodha Kite. Three mean-reversion signals (Bollinger bands, RSI, and VWAP with an EMA filter) run across 12 screened NSE stocks, with ATR-based exits. Position-sizing and stop-loss rules held the average per-window maximum drawdown to 0.48%. The study reports 377 trades and a 63.4% win rate; the repository contains the implementation.',
    skills: ['Python', 'Signals', 'Backtesting', 'Zerodha Kite', 'Risk controls'],
    facts: [{ value: '377', label: 'Trades in the study' }, { value: '0.48%', label: 'Avg per-window max drawdown' }, { value: '63.4%', label: 'Reported win rate' }],
    link: 'https://github.com/Goodest-ai/Intraday-Trading-Bot',
    role: 'A solo project: the signals, the position-sizing and stop-loss rules, the backtests and the live NSE connection are all mine.',
    context: 'SOLO PROJECT / PYTHON + ZERODHA KITE, LIVE ON NSE',
    method: 'Bollinger bands, RSI, and VWAP with EMA filters meet order execution and position management across 12 screened NSE stocks. ATR exits make the risk rules explicit; walk-forward evaluation checks the signals.',
    studyNote: 'Figures refer to the project’s reported study.',
    aside: 'The stop-loss is allowed to hurt my feelings.',
  },
  {
    id: 'execution-engine', number: '03', suit: '♠',
    title: 'Dealer-flow-aware execution', category: 'Execution research',
    summary: 'Reading dealer positioning to decide when and how to slice a large order.',
    description: 'An execution engine for NIFTY that slices parent orders using dealer GEX, Vanna and Charm flow. A five-executor scoreboard on about 1,800 parent orders, with bootstrap confidence intervals, reports beating immediate execution by about 0.8 bps, and a self-grading walk-forward loop caught metric-gaming and gained 0.19 bps over VWAP. A team project from my internship at the IITB–Citadel Securities Quant Research Lab (May–July 2026), advised by Prof. Sudeep Bapat.',
    skills: ['Python', 'Execution systems', 'Statistics', 'Walk-forward validation', 'Bootstrap CIs'],
    facts: [{ value: '~0.8 bps', label: 'Reported gain vs sending at once' }, { value: '+0.19 bps', label: 'Reported gain over VWAP' }, { value: '~1,800', label: 'Parent orders' }],
    role: 'A team project, built mainly by my research partner. My part was reviewing the work.',
    context: 'QUANT RESEARCH INTERNSHIP, MAY–JUL 2026 / TEAM PROJECT',
    method: 'Dealer GEX, Vanna, and Charm inform order slicing. Five executors are compared against VWAP, with bootstrap confidence intervals and a self-grading walk-forward loop that checks for metric-gaming.',
    studyNote: 'Evaluation across approximately 1,800 parent orders.',
    aside: 'The confidence interval is doing the emotional labour.',
  },
  {
    id: 'ipl-predictor', number: '04', suit: '♥',
    title: 'The odds, ball by ball', category: 'Machine learning & probability',
    summary: 'Calibrated live win probabilities for cricket, with careful attention to leakage.',
    description: 'A ball-by-ball IPL win-probability model trained on more than 1,100 matches. It uses LightGBM with 27 engineered features, log-odds adjustments for toss and weather, and isotonic calibration. A Cricsheet feature store and two levels of leakage prevention support the modelling pipeline.',
    skills: ['Python', 'LightGBM', 'Calibration', 'Feature engineering', 'Statistics'],
    facts: [{ value: '1,100+', label: 'Matches' }, { value: '27', label: 'Engineered features' }, { value: 'Isotonic', label: 'Calibration method' }],
    link: 'https://github.com/Goodest-ai/IPL-Win-Probability-Predictor',
  },
  {
    id: 'poker-extractor', number: '05', suit: '♠',
    title: 'Reading the table', category: 'Computer vision',
    summary: 'Turning poker recordings into structured hand histories, one street at a time.',
    description: 'A local computer-vision pipeline using OpenCV and EasyOCR to extract hand histories from poker recordings. Four-colour-deck detection and per-street action timelines turn visual events into structured data. Modular processing stages, conservation checks, and annotated debug overlays make the output inspectable.',
    skills: ['Python', 'OpenCV', 'OCR', 'Data pipelines', 'Quality assurance'],
    facts: [{ value: '4-colour', label: 'Deck detection' }, { value: 'Per street', label: 'Action timelines' }, { value: 'Local', label: 'Processing pipeline' }],
    link: 'https://github.com/Goodest-ai/PokerHandJson',
  },
  {
    id: 'chess-engine', number: '06', suit: '♞',
    title: 'Always a next move', category: 'Search & algorithms',
    summary: 'A rule-based chess engine, from legal moves to a search for the best one.',
    description: 'Built through Learner’s Space at IIT Bombay. The engine implements move generation and legality, check, checkmate, stalemate, castling, en passant, and promotion. A pluggable search layer supports minimax and alpha-beta pruning.',
    skills: ['Algorithms', 'Search', 'Minimax', 'Alpha-beta pruning', 'Game logic'],
    facts: [{ value: 'Minimax', label: 'Search strategy' }, { value: 'Alpha-beta', label: 'Pruning' }, { value: 'Full rules', label: 'Move validation' }],
    link: 'https://github.com/Goodest-ai/chess-bot',
  },
  {
    id: 'dsa-tracker', number: '07', suit: '♦',
    title: 'A little more consistent', category: 'Engineering & automation',
    summary: 'A serverless bot that helps a group turn practice into a habit.',
    description: 'A Telegram bot built with Cloudflare Workers, D1, and grammY. It polls LeetCode, Codeforces, and AtCoder, with weighted scoring, a 122-problem roadmap, streak tracking, and leaderboards. Available as @DSA_Machaya_bot.',
    skills: ['TypeScript', 'Cloudflare Workers', 'SQL', 'Automation', 'APIs'],
    facts: [{ value: '122', label: 'Problems on the roadmap' }, { value: '3', label: 'Practice platforms' }, { value: 'Serverless', label: 'Architecture' }],
    link: 'https://github.com/Goodest-ai/dsa-tracker',
  },
  {
    id: 'ai-diagnose', number: '08', suit: '♥',
    title: 'Diagnose', category: 'Applied AI',
    summary: 'An explainable career-diagnosis app built solo in a 24-hour sprint.',
    description: 'A Next.js application with a server-side Claude API integration. It presents ranked, explainable career-diagnosis cards with confidence labels and explicit constraints. Placed in the Top 10 at the AIC × Anthropic Hackathon as a solo entry built in 24 hours.',
    skills: ['Next.js', 'Claude API', 'TypeScript', 'Product engineering'],
    facts: [{ value: 'Top 10', label: 'Hackathon placement' }, { value: '24 hours', label: 'Solo build' }, { value: 'Explainable', label: 'Output design' }],
    link: 'https://github.com/Goodest-ai/AICxClaude',
  },
  {
    id: 'futures-cli', number: '09', suit: '♣',
    title: 'Orders, without the guesswork', category: 'Trading infrastructure',
    summary: 'A focused command-line interface for orders on the Binance Futures Testnet.',
    description: 'A modular Python CLI supporting market, limit, and stop-limit orders on the Binance Futures Testnet. Symbols and order sizes are validated before requests are sent, and rotating logs retain request and response details for debugging.',
    skills: ['Python', 'APIs', 'Validation', 'Logging', 'CLI design'],
    facts: [{ value: '3', label: 'Order types' }, { value: 'Testnet', label: 'Execution environment' }, { value: 'Validated', label: 'Order inputs' }],
    link: 'https://github.com/Goodest-ai/primetrade',
  },
  {
    id: 'strategy-research', number: '10', suit: '♥',
    title: 'Simpler rules, real fills', category: 'Strategy research',
    summary: 'A MACD, RSI and EMA-50 strategy, simplified through backtesting and then tested with small live trades.',
    description: 'Built for Seasons of Code (Web and Coding Club, IIT Bombay, May–July 2025). A MACD / RSI / EMA-50 strategy with trend-pullback and reversal entries, a 0.75% stop and a 1.25% target, implemented in a vectorized backtest with a 0.03% per-trade brokerage cost. An over-complex rule set was simplified through repeated historical backtesting, then validated with small-size manual live trading that documented slippage, execution costs and trading-discipline lessons.',
    skills: ['Python', 'Backtesting', 'Technical indicators', 'Execution costs'],
    facts: [{ value: '0.75%', label: 'Stop' }, { value: '1.25%', label: 'Target' }, { value: '0.03%', label: 'Brokerage per trade, modelled' }],
  },
];

export const featuredProjects = projects.slice(0, 3);

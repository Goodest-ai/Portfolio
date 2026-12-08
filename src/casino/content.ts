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
}

export const projects: Project[] = [
  {
    id: 'execution-engine', number: '01', suit: '♠',
    title: 'Dealer-flow-aware execution', category: 'Execution research',
    summary: 'Reading dealer positioning to make better decisions about when and how to trade.',
    description: 'An execution engine for NIFTY that slices parent orders using dealer GEX, Vanna, and Charm. Built at the IITB × Citadel Securities Quant Research Lab, with a five-executor scoreboard across approximately 1,800 parent orders, bootstrap confidence intervals, and a self-grading walk-forward loop. The work compares execution against VWAP rather than judging a signal in isolation.',
    skills: ['Python', 'Execution systems', 'Statistics', 'Walk-forward validation', 'Bootstrap CIs'],
    facts: [{ value: '~1,800', label: 'Parent orders' }, { value: '5', label: 'Executors compared' }, { value: 'VWAP', label: 'Execution benchmark' }],
  },
  {
    id: 'portfolio-blend', number: '02', suit: '♦',
    title: 'Three sleeves. One portfolio.', category: 'Portfolio construction',
    summary: 'Pairs, low-volatility equities, and gold. Different sources of return, one risk budget.',
    description: 'A daily-rebalanced portfolio combining pairs, low-volatility equity, and gold through inverse-volatility allocation and volatility targeting. The portfolio study reports a Sharpe ratio of 2.02 and maximum drawdown of −2.2% out of sample in 2024–26, with positive results across the six market regimes evaluated in 2018–24. Part of my work at the IITB × Citadel Securities Quant Research Lab.',
    skills: ['Portfolio construction', 'Risk management', 'Python', 'Volatility targeting', 'Research'],
    facts: [{ value: '2.02', label: 'Reported OOS Sharpe' }, { value: '−2.2%', label: 'Reported OOS max drawdown' }, { value: '3', label: 'Strategy sleeves' }],
  },
  {
    id: 'trading-bot', number: '03', suit: '♣',
    title: 'Signals meet execution', category: 'Systematic trading',
    summary: 'An intraday mean-reversion system with layered signals and explicit risk controls.',
    description: 'A Python trading system for NSE using the Zerodha Kite API. It combines Bollinger bands, RSI, and VWAP with EMA filters, and manages exits with ATR. The project evaluates signals through a walk-forward process and includes order execution and position management. The existing study reports 377 trades and a 63.4% win rate; the repository contains the implementation.',
    skills: ['Python', 'Signals', 'Backtesting', 'Zerodha Kite', 'Risk controls'],
    facts: [{ value: '377', label: 'Trades in the study' }, { value: '3', label: 'Entry signals, checked in order' }, { value: 'ATR', label: 'Exit framework' }],
    link: 'https://github.com/Goodest-ai/Intraday-Trading-Bot',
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
];

export const featuredProjects = projects.slice(0, 3);

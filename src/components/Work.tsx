import { useState, useCallback } from "react";
import "./styles/Work.css";
import WorkImage from "./WorkImage";
import { MdArrowBack, MdArrowForward } from "react-icons/md";

type Project = {
  title: string;
  category: string;
  tools: string;
  image: string;
  link?: string;
};

const projects: Project[] = [
  {
    title: "Dealer-Flow-Aware Execution Engine",
    category: "IITB × Citadel Securities Quant Research Lab · NIFTY",
    tools:
      "GEX / Vanna / Charm order slicing, 5-executor scoreboard over ~1,800 parent orders, bootstrap CIs, self-grading walk-forward loop (+0.19 bps vs VWAP)",
    image:
      "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Three-Sleeve Portfolio Blend",
    category: "Inverse-vol allocation across pairs, low-vol equity, gold",
    tools:
      "Daily rebalancing, vol targeting, Sharpe 2.02 at −2.2% max drawdown out-of-sample (2024–26), positive across all six market regimes (2018–24)",
    image:
      "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Intraday Algorithmic Trading Bot",
    category: "Live NSE mean reversion via Zerodha Kite",
    tools:
      "Python, kiteconnect, 3 stacked signals (Bollinger, RSI, VWAP+EMA), ATR exits · 377 trades, 63.4% win rate, 70.8% walk-forward, 0.48% avg max drawdown",
    image:
      "https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/Intraday-Trading-Bot",
  },
  {
    title: "IPL Win-Probability Predictor",
    category: "Ball-by-ball live win probability over 1,100+ matches",
    tools:
      "LightGBM, 27 engineered features, log-odds toss/weather adjustment, isotonic calibration, two-level leakage prevention, Cricsheet feature store",
    image:
      "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/IPL-Win-Probability-Predictor",
  },
  {
    title: "\"Diagnose\" — AI Career Diagnosis",
    category: "Top 10 · AIC × Anthropic Hackathon (solo, 24 hours)",
    tools:
      "Next.js, Claude API server-side, ranked explainable diagnosis cards in ~5s, confidence labels, ethics-first constraints and mental-health handoffs",
    image:
      "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/AICxClaude",
  },
  {
    title: "Poker Hand-History Extractor",
    category: "Local CV pipeline turning recordings into structured data",
    tools:
      "OpenCV + EasyOCR, 4-color-deck card detection, per-street action timelines with conservation QA, modular stages and annotated debug overlays",
    image:
      "https://images.unsplash.com/photo-1511193311914-0346f16efe90?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/PokerHandJson",
  },
  {
    title: "DSA Tracker Telegram Bot",
    category: "Serverless bot live as @DSA_Machaya_bot",
    tools:
      "Cloudflare Workers, D1, grammY · polls LeetCode / Codeforces / AtCoder, weighted scoring, 122-problem roadmap, streaks and leaderboards",
    image:
      "https://images.unsplash.com/photo-1611262588024-d12430b98920?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/dsa-tracker",
  },
  {
    title: "Rule-Based Chess Engine",
    category: "Learner's Space, IIT Bombay",
    tools:
      "Full move generation and legality checks, check / checkmate / stalemate, castling, en passant, promotion, pluggable minimax + alpha-beta search",
    image:
      "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/chess-bot",
  },
  {
    title: "Binance Futures Trading Bot",
    category: "Order-placement CLI on the Futures Testnet",
    tools:
      "Python, MARKET / LIMIT / STOP-LIMIT orders, pre-call validation of symbols and sizes, single-purpose modules, rotating-file request/response logging",
    image:
      "https://images.unsplash.com/photo-1621761191319-c6fb62004040?auto=format&fit=crop&w=1200&q=80",
    link: "https://github.com/Goodest-ai/primetrade",
  },
];

const Work = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const goToSlide = useCallback(
    (index: number) => {
      if (isAnimating) return;
      setIsAnimating(true);
      setCurrentIndex(index);
      setTimeout(() => setIsAnimating(false), 500);
    },
    [isAnimating]
  );

  const goToPrev = useCallback(() => {
    const newIndex =
      currentIndex === 0 ? projects.length - 1 : currentIndex - 1;
    goToSlide(newIndex);
  }, [currentIndex, goToSlide]);

  const goToNext = useCallback(() => {
    const newIndex =
      currentIndex === projects.length - 1 ? 0 : currentIndex + 1;
    goToSlide(newIndex);
  }, [currentIndex, goToSlide]);

  return (
    <div className="work-section" id="work">
      <div className="work-container section-container">
        <h2>
          Selected <span>Projects</span>
        </h2>

        <div className="carousel-wrapper">
          {/* Navigation Arrows */}
          <button
            className="carousel-arrow carousel-arrow-left"
            onClick={goToPrev}
            aria-label="Previous project"
            data-cursor="disable"
          >
            <MdArrowBack />
          </button>
          <button
            className="carousel-arrow carousel-arrow-right"
            onClick={goToNext}
            aria-label="Next project"
            data-cursor="disable"
          >
            <MdArrowForward />
          </button>

          {/* Slides */}
          <div className="carousel-track-container">
            <div
              className="carousel-track"
              style={{
                transform: `translateX(-${currentIndex * 100}%)`,
              }}
            >
              {projects.map((project, index) => (
                <div className="carousel-slide" key={index}>
                  <div className="carousel-content">
                    <div className="carousel-info">
                      <div className="carousel-number">
                        <h3>0{index + 1}</h3>
                      </div>
                      <div className="carousel-details">
                        <h4>{project.title}</h4>
                        <p className="carousel-category">
                          {project.category}
                        </p>
                        <div className="carousel-tools">
                          <span className="tools-label">Tools & Features</span>
                          <p>{project.tools}</p>
                        </div>
                      </div>
                    </div>
                    <div className="carousel-image-wrapper">
                      <WorkImage
                        image={project.image}
                        alt={project.title}
                        link={project.link}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dot Indicators */}
          <div className="carousel-dots">
            {projects.map((_, index) => (
              <button
                key={index}
                className={`carousel-dot ${index === currentIndex ? "carousel-dot-active" : ""
                  }`}
                onClick={() => goToSlide(index)}
                aria-label={`Go to project ${index + 1}`}
                data-cursor="disable"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Work;

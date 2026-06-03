import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          Education <span>&</span>
          <br /> direction
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Quant Track</h4>
                <h5>Off-campus quant prep</h5>
              </div>
              <h3>2026</h3>
            </div>
            <p>
              Preparing for quantitative research and trading roles through
              alpha research, market-microstructure intuition, and disciplined
              backtesting that turns classroom finance into testable strategies.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>IIT Bombay</h4>
                <h5>B.Tech Civil Engineering</h5>
              </div>
              <h3>2024+</h3>
            </div>
            <p>
              Second-year undergraduate (Roll No. 24B0711) with a CPI around
              8.23. Coursework spans core civil engineering and geotechnical
              analysis, alongside applied quantitative finance through IIT
              Bombay programs.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>IIT Madras</h4>
                <h5>B.Sc. Data Science &amp; Applications</h5>
              </div>
              <h3>DS</h3>
            </div>
            <p>
              Concurrent degree focused on programming, data science, Java OOP,
              and practical automation. Built an agentic assignment workflow with
              Gemini 1.5 Flash and Playwright.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Competitions</h4>
                <h5>WorldQuant BRAIN · Citadel Sec</h5>
              </div>
              <h3>LIVE</h3>
            </div>
            <p>
              Competing in the WorldQuant BRAIN IQC 2026 and applied to the
              Citadel Securities Quantitative Research Lab with a
              volatility-regime-adaptive mean-reversion strategy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;

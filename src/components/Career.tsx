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
                <h4>Quantitative Research Intern</h4>
                <h5>IITB × Citadel Securities Quant Research Lab</h5>
              </div>
              <h3>2026</h3>
            </div>
            <p>
              Advised by Prof. Sudeep Bapat at IIT Bombay. Building a
              dealer-flow-aware execution engine for NIFTY that slices orders on
              GEX / Vanna / Charm, benchmarked across ~1,800 parent orders with
              bootstrap confidence intervals, plus a daily-rebalanced three-sleeve
              blend reaching Sharpe 2.02 at a −2.2% max drawdown out-of-sample.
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
              Third-year undergraduate (Roll No. 24B0711). Coursework spans
              linear algebra, calculus, differential equations, numerical
              methods, probability and statistics, alongside applied
              quantitative finance through IIT Bombay programs.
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
              Concurrent online degree covering statistics for data science,
              machine learning foundations, DBMS, and Java — the base for the
              LightGBM, calibration, and feature-store work in my prediction
              projects.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Hackathons</h4>
                <h5>AIC × Anthropic · Agentic AI (WnCC)</h5>
              </div>
              <h3>TOP 10</h3>
            </div>
            <p>
              Top 10 solo in a 24-hour AIC × Anthropic sprint with "Diagnose", a
              Claude-powered career-diagnosis app, and Top 10 of 35 teams in a
              36-hour Agentic AI hackathon with a persona-driven voice trainer
              that simulates live support calls and scores agents against SOPs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;

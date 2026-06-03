import { PropsWithChildren } from "react";
import "./styles/Landing.css";

const Landing = ({ children }: PropsWithChildren) => {
  return (
    <>
      <div className="landing-section" id="landingDiv">
        <div className="landing-container">
          <div className="landing-intro">
            <h2>Hello! I'm</h2>
            <h1>
              PIYUSH
              <br />
              <span>KARIWAL</span>
            </h1>
          </div>
          <div className="landing-info">
            <h3>Quant research +</h3>
            <h2 className="landing-info-h2">
              <div className="landing-h2-1">Trading</div>
              <div className="landing-h2-2">Agentic</div>
            </h2>
            <h2>
              <div className="landing-h2-info">Systems</div>
              <div className="landing-h2-info-1">Workflows</div>
            </h2>
          </div>
          <p className="landing-next-hint">
            Scroll to explore · IIT Bombay × IIT Madras · trading systems &
            agentic automation
          </p>
        </div>
        {children}
      </div>
    </>
  );
};

export default Landing;

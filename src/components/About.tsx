import "./styles/About.css";

const About = () => {
  return (
    <div className="about-section" id="about">
      <div className="about-me">
        <h3 className="title">About Me</h3>
        <p className="para">
          I'm Piyush Kariwal — a third-year Civil Engineering undergraduate at
          IIT Bombay, pursuing a concurrent B.Sc. in Data Science &amp;
          Applications at IIT Madras, and a Quantitative Research Intern at the
          IITB × Citadel Securities Quant Research Lab. I build execution and
          trading systems, statistical models, and agentic tooling — the kind of
          work where a claim only counts once it survives a walk-forward test.
        </p>
        <div className="about-highlights" aria-label="profile highlights">
          <span>IIT Bombay · 24B0711</span>
          <span>Citadel Sec Quant Lab</span>
          <span>JEE Advanced 97.8%ile</span>
          <span>Mumbai, India</span>
        </div>
      </div>
    </div>
  );
};

export default About;

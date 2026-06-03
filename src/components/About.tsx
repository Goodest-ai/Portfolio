import "./styles/About.css";

const About = () => {
  return (
    <div className="about-section" id="about">
      <div className="about-me">
        <h3 className="title">About Me</h3>
        <p className="para">
          I'm Piyush Kariwal — a second-year Civil Engineering undergraduate at
          IIT Bombay, pursuing a concurrent B.Sc. in Data Science &amp;
          Applications at IIT Madras. I build trading systems, agentic
          automation, and statistical tooling, with my sights set on
          quantitative research and trading.
        </p>
        <div className="about-highlights" aria-label="profile highlights">
          <span>IIT Bombay · 24B0711</span>
          <span>CPI ~8.23</span>
          <span>JEE Advanced 97.8%ile</span>
          <span>Mumbai, India</span>
        </div>
      </div>
    </div>
  );
};

export default About;

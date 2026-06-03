import { MdArrowOutward, MdCopyright } from "react-icons/md";
import "./styles/Contact.css";

const Contact = () => {
  return (
    <div className="contact-section section-container" id="contact">
      <div className="contact-container">
        <h3>Contact</h3>
        <div className="contact-flex">
          <div className="contact-box">
            <h4>Connect</h4>
            <p>
              <a
                href="mailto:piyushkariwal@iitb.ac.in"
                target="_blank"
                rel="noreferrer"
                data-cursor="disable"
              >
                piyushkariwal@iitb.ac.in
              </a>
            </p>
            <h4>Education</h4>
            <p>
              B.Tech Civil Engineering, IIT Bombay — 2nd year, Roll No. 24B0711
            </p>
            <p>
              B.Sc. Data Science &amp; Applications, IIT Madras — concurrent
              degree
            </p>
          </div>
          <div className="contact-box">
            <h4>Social</h4>
            <a
              href="https://github.com/Goodest-ai"
              target="_blank"
              rel="noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              GitHub <MdArrowOutward />
            </a>
            <a
              href="mailto:piyushkariwal@iitb.ac.in"
              target="_blank"
              rel="noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              Email <MdArrowOutward />
            </a>
            <p className="contact-note">
              Mumbai, Maharashtra · Open to quant research, trading, and
              software engineering.
            </p>
          </div>
          <div className="contact-box">
            <h2>
              Built by <br /> <span>Piyush Kariwal</span>
            </h2>
            <h5>
              <MdCopyright /> 2026
            </h5>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;

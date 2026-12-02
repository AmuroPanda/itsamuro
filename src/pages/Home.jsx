
import { Link } from "react-router-dom";
import "../styles/home.css";

function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="hero-topline">
          <span>INDEPENDENT DESIGN PORTFOLIO</span>
          <span>BASED IN INDONESIA</span>
        </div>

        <div className="hero-main">
          <div className="hero-index" aria-hidden="true">
            <span className="index-number">01</span>
            <span className="index-line"></span>
            <span className="index-caption">INTRODUCTION</span>
          </div>

          <div className="hero-content">
            <p className="hero-kicker">
              GRAPHIC DESIGNER <span>—</span> VISUAL COMMUNICATION
            </p>

            <h1 className="hero-title">
              <span className="title-line">Ideas into</span>
              <span className="title-line">
                <span className="title-outline">visual</span>{" "}
                <span className="title-highlight">form.</span>
              </span>
            </h1>

            <div className="hero-bottom">
              <p className="hero-description">
                Exploring visual communication through graphic design,
                digital content, and creative experiments.
              </p>

              <div className="hero-actions">
                <Link to="/portfolio" className="button-primary">
                  EXPLORE WORKS <span aria-hidden="true">↗</span>
                </Link>

                <Link to="/contact" className="button-text">
                  GET IN TOUCH <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-bottomline">
          <span>SELECTED WORKS</span>
          <span className="scroll-indicator">
            SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
          </span>
          <span>ITSAMURO®</span>
        </div>
      </section>

      <div className="home-flower" aria-hidden="true">
        <div className="home-flower-inner">
          <svg
            className="flower-svg"
            viewBox="0 0 120 120"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="flower-petal-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#ff00cc" />
                <stop offset="65%" stopColor="#ff66df" />
                <stop offset="100%" stopColor="#ffb5ed" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            <g fill="url(#flower-petal-gradient)">
              <ellipse cx="60" cy="31" rx="10" ry="29" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(45 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(90 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(135 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(180 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(225 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(270 60 60)" />
              <ellipse cx="60" cy="31" rx="10" ry="29" transform="rotate(315 60 60)" />
            </g>
          </svg>
        </div>
      </div>

      <section className="home-intro">
        <div className="intro-label">
          <span className="green-dot"></span>
          <span>A CREATIVE PRACTICE</span>
        </div>

        <div className="intro-content">
          <h2>
            Minimal mindset.
            <br />
            <span>Clarity first.</span>
          </h2>

          <div className="intro-description">
            <p>
              I approach design with a balance of structure and spontaneity.
              Focusing on clear communication, thoughtful composition, and
              visual consistency.
            </p>

            <Link to="/about" className="text-link">
              MORE ABOUT ME <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="home-focus">
        <div className="focus-heading">
          <span>02 / AREAS OF FOCUS</span>
          <span>DESIGN PRACTICE</span>
        </div>

        <div className="focus-grid">
          <article className="focus-item">
            <span className="focus-number">01</span>
            <h3>Visual Identity</h3>
            <p>Key visuals, campaign graphics, and visual systems.</p>
          </article>

          <article className="focus-item">
            <span className="focus-number">02</span>
            <h3>Digital Content</h3>
            <p>Social media graphics, thumbnails, and digital assets.</p>
          </article>

          <article className="focus-item">
            <span className="focus-number">03</span>
            <h3>Art Direction</h3>
            <p>Visual exploration, composition, and creative direction.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Home;

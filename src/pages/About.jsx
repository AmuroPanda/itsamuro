import PageHero from "../components/PageHero";

import "../styles/about.css";

const experiences = [
  {
    company: "Axioo Indonesia",
    role: "Graphic Designer Intern",
    period: "Aug 2025 – Aug 2026",
    description:
      "Worked on key visuals, social media content, marketplace assets, and marketing materials.",
  },
  {
    company: "KSB Indonesia",
    role: "Graphic Designer Intern",
    period: "Jan 2025 – Mar 2025",
    description:
      "Supported marketing communication through visual materials, promotional assets, and image retouching.",
  },
  {
    company: "Harian Kompas",
    role: "Graphic Designer Intern",
    period: "Sep 2023 – Dec 2023",
    description:
      "Supported the visual and event execution of several projects, including PLN Electric Run 2023, Kompas 100 CEO Forum 2023, Run Hub 2023, and Indonesia Mining Summit.",
  },
  {
    company: "Stop’N’Go",
    role: "Freelance Graphic Designer",
    period: "Freelance",
    description:
      "Create social media and marketplace content, along with video editing projects.",
  },
];

const capabilities = [
  "Key Visual & Campaign Design",
  "Social Media Design",
  "Marketing & Promotional Materials",
  "Marketplace Content",
  "Image Editing & Retouching",
  "Video Editing",
];

const tools = [
  "Adobe Photoshop",
  "Adobe Illustrator",
  "Adobe InDesign",
  "Canva",
  "DaVinci Resolve",
  "CapCut",
];

function About() {
  return (
    <main className="abt-page">
      <PageHero
        lines={["About"]}
        subtitle="A graphic designer interested in visual communication, graphic exploration, and creative problem solving."
        variant="pink"
        flowerX={80}
        flowerY={38}
      />

      <div className="abt-body">
        <section className="abt-section">
          <h2 className="abt-label">01 / Profile</h2>

          <div className="abt-content">
            <p className="abt-lead">
              Designing with clarity, curiosity, and purpose.
            </p>

            <p className="abt-text">
              My work focuses on creating visual materials for marketing,
              campaigns, and digital platforms. I enjoy exploring different
              visual approaches while maintaining clarity, consistency, and
              attention to detail.
            </p>

            <p className="abt-text">
              Through professional and personal projects, I continue to
              develop my design skills, explore new ideas, and learn how
              visual communication can solve problems.
            </p>
          </div>
        </section>

        <section className="abt-section">
          <h2 className="abt-label">02 / Experience</h2>

          <div className="abt-rows">
            {experiences.map((item, index) => (
              <article className="abt-row" key={item.company}>
                <span className="abt-row-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="abt-row-main">
                  <h3>{item.company}</h3>
                  <span className="abt-row-role">{item.role}</span>
                </div>

                <p className="abt-row-description">{item.description}</p>

                <span className="abt-row-period">{item.period}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="abt-section">
          <h2 className="abt-label">03 / Capabilities</h2>

          <ul className="abt-capabilities">
            {capabilities.map((item, index) => (
              <li key={item}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="abt-section">
          <h2 className="abt-label">04 / Tools</h2>

          <div className="abt-tools">
            {tools.map((tool) => (
              <span key={tool}>{tool}</span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export default About;
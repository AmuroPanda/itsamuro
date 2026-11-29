
import "../styles/about.css";

const experiences = [
  {
    role: "Graphic Designer Intern",
    company: "Axioo Indonesia",
    description:
      "Worked on key visuals, social media content, product showcases, marketplace assets, and marketing materials.",
  },
  {
    role: "Marketing & Communication Intern",
    company: "KSB Indonesia",
    description:
      "Supported marketing communication through visual materials, promotional assets, and image retouching.",
  },
  {
    role: "Event Intern",
    company: "Harian Kompas",
    description:
      "Supported the visual and event execution of several projects, including PLN Electric Run and Indonesia Mining Summit.",
  },
  {
    role: "Freelance Graphic Designer",
    company: "Stop'N'Go",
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
    <main className="page about-page">
      <section className="about-intro">
        <span className="section-label">A LITTLE ABOUT ME</span>

        <h1>
          About<span>.</span>
        </h1>

        <p className="about-description">
          I'm a graphic designer interested in visual communication,
          graphic exploration, and creative problem solving.
        </p>
      </section>

      <section className="about-section about-profile">
        <div className="about-section-label">
          <span>01 / PROFILE</span>
        </div>

        <div className="about-profile-content">
          <h2>Designing with clarity, curiosity, and purpose.</h2>

          <p>
            My work focuses on creating visual materials for marketing,
            campaigns, and digital platforms. I enjoy exploring different
            visual approaches while maintaining clarity, consistency,
            and attention to detail.
          </p>

          <p>
            Through professional and personal projects, I continue to
            develop my design skills, explore new ideas, and learn how
            visual communication can solve problems.
          </p>
        </div>
      </section>

      <section className="about-section about-experience">
        <div className="about-section-label">
          <span>02 / EXPERIENCE</span>
        </div>

        <div className="about-experience-list">
          {experiences.map((item, index) => (
            <article className="about-experience-item" key={item.company}>
              <span className="about-experience-number">
                0{index + 1}
              </span>

              <div className="about-experience-main">
                <h3>{item.company}</h3>
                <span className="about-role">{item.role}</span>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section about-capabilities">
        <div className="about-section-label">
          <span>03 / CAPABILITIES</span>
        </div>

        <div className="about-capabilities-content">
          <h2>What I do.</h2>

          <ul>
            {capabilities.map((item, index) => (
              <li key={item}>
                <span>0{index + 1}</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="about-section about-tools">
        <div className="about-section-label">
          <span>04 / TOOLS</span>
        </div>

        <div className="about-tools-content">
          <h2>Tools I work with.</h2>

          <div className="about-tools-list">
            {tools.map((tool) => (
              <span key={tool}>{tool}</span>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default About;

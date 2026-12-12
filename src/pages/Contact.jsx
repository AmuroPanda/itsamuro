import PageHero from "../components/PageHero";

import contact from "../data/contact";

import "../styles/contact.css";

const LOCATION = "Jakarta, Indonesia";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

function Contact() {
  return (
    <main className="ct-page">
      <PageHero
        lines={["Let’s", "Connect"]}
        subtitle="Have a project in mind, an opportunity, or just want to say hello? Feel free to get in touch."
        variant="green"
        flowerX={85}
        flowerY={30}
      />

      <section className="ct-body">
        <div className="ct-main">
          <span className="ct-label">Email</span>

          <a className="ct-email" href={`mailto:${contact.email}`}>
            <span className="ct-email-text">{contact.email}</span>

            <span className="ct-email-arrow">
              <ArrowIcon />
            </span>
          </a>
        </div>

        <div className="ct-grid">
          <div className="ct-block">
            <span className="ct-label">Elsewhere</span>

            <ul className="ct-links">
              {contact.socialMedia.map((social) => (
                <li key={social.id}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="ct-link-name">{social.label}</span>

                    {social.username && (
                      <span className="ct-link-handle">
                        {social.username}
                      </span>
                    )}

                    <span className="ct-link-arrow">
                      <ArrowIcon />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="ct-block">
            <span className="ct-label">Based in</span>

            <p className="ct-text">{LOCATION}</p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Contact;
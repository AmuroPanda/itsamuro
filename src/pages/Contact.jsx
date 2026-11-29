
import contact from "../data/contact";
import "../styles/contact.css";

function Contact() {
  return (
    <main className="page contact-page">
      <section className="contact-content">
        <div className="contact-heading">
          <span className="section-label">GET IN TOUCH</span>

          <span className="contact-index">05 / CONTACT</span>
        </div>

        <h1>
          Let's
          <br />
          connect<span>.</span>
        </h1>

        <div className="contact-bottom">
          <p className="contact-description">
            Have a project in mind, an opportunity, or just want to say hello?
            Feel free to get in touch.
          </p>

          <a
            className="contact-email"
            href={`mailto:${contact.email}`}
          >
            <span>{contact.email}</span>
            <span className="contact-email-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
        </div>

        <div className="contact-socials">
          <span className="contact-social-label">ELSEWHERE</span>

          <div className="contact-social-links">
            {contact.socialMedia.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label}
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </div>

        <div className="contact-decoration" aria-hidden="true">
          <span>ITSAMURO</span>
          <span className="contact-decoration-symbol">✳</span>
        </div>
      </section>
    </main>
  );
}

export default Contact;

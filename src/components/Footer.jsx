
import contact from "../data/contact";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <h2>Let's work together.</h2>

        <a href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Itsamuro</span>

        <div className="footer-socials">
          {contact.socialMedia.map((social) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noreferrer"
            >
              {social.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

export default Footer;

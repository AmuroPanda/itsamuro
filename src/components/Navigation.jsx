
import { NavLink } from "react-router-dom";
import siteConfig from "../data/siteConfig";

function Navigation() {
  return (
    <header className="site-header">
      <NavLink to="/" className="site-logo">
        {siteConfig.name}
      </NavLink>

      <nav className="main-navigation" aria-label="Main navigation">
        {siteConfig.navigation.map((item) => (
          <NavLink
            key={item.id}
            to={item.href}
            end={item.href === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <span className="header-index">PORTFOLIO / 2026</span>
    </header>
  );
}

export default Navigation;

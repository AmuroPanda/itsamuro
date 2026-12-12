import { NavLink, useLocation } from "react-router-dom";

import siteConfig from "../data/siteConfig";

import "../styles/navigation.css";

// Halaman dengan bagian atas gelap. Halaman lain (galeri) memakai header terang.
const DARK_ROUTES = new Set(["/", "/portfolio", "/about", "/contact"]);

function Navigation() {
  const { pathname } = useLocation();

  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const isDark = DARK_ROUTES.has(cleanPath);

  return (
    <header className={`top-bar ${isDark ? "is-dark" : ""}`}>
      <NavLink to="/" className="top-logo">
        {siteConfig.name}
      </NavLink>

      <nav className="top-nav" aria-label="Main navigation">
        {siteConfig.navigation.map((item) => (
          <NavLink
            key={item.id}
            to={item.href}
            end={item.href === "/"}
            className={({ isActive }) =>
              isActive ? "top-link is-active" : "top-link"
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export default Navigation;
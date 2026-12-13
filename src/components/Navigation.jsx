import { useCallback, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import siteConfig from "../data/siteConfig";

import "../styles/navigation.css";

// Halaman dengan bagian atas gelap. Halaman lain (galeri) memakai header terang.
const DARK_ROUTES = new Set(["/", "/portfolio", "/about", "/contact"]);

function Navigation() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const isDark = DARK_ROUTES.has(cleanPath);

  const close = useCallback(() => setOpen(false), []);

  // Menu terbuka: kunci scroll, Escape menutup, melebar ke desktop menutup.
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const wide = window.matchMedia("(min-width: 601px)");

    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }

    function onWide(event) {
      if (event.matches) setOpen(false);
    }

    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <header
      className={`top-bar ${isDark ? "is-dark" : ""} ${open ? "is-open" : ""}`}
    >
      <NavLink to="/" className="top-logo" onClick={close}>
        {siteConfig.name}
      </NavLink>

      <button
        type="button"
        className="top-toggle"
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
      </button>

      <nav className="top-nav" id="site-menu" aria-label="Main navigation">
        {siteConfig.navigation.map((item, index) => (
          <NavLink
            key={item.id}
            to={item.href}
            end={item.href === "/"}
            onClick={close}
            style={{ "--n": index }}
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
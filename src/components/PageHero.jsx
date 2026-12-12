import { useEffect, useRef } from "react";

import "../styles/page-hero.css";

const PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/*
  lines    : array teks judul, satu item = satu baris
  subtitle : kalimat pendek di bawah judul (opsional)
  variant  : "pink" atau "green" (warna bunga)
  flowerX  : posisi horizontal bunga dalam persen
  flowerY  : posisi vertikal bunga dalam persen
*/
function PageHero({
  lines,
  subtitle,
  variant = "pink",
  flowerX = 84,
  flowerY = 36,
}) {
  const heroRef = useRef(null);
  const flowerRef = useRef(null);

  useEffect(() => {
    const hero = heroRef.current;
    const flower = flowerRef.current;

    if (!hero || !flower) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return undefined;

    let frame = 0;

    function handleMove(event) {
      if (event.pointerType !== "mouse" || frame) return;

      const { clientX, clientY } = event;

      frame = window.requestAnimationFrame(() => {
        frame = 0;

        const rect = hero.getBoundingClientRect();

        const anchorX = rect.left + (rect.width * flowerX) / 100;
        const anchorY = rect.top + (rect.height * flowerY) / 100;

        const limit = 90;

        const x = Math.max(
          -limit,
          Math.min(limit, (clientX - anchorX) * 0.12)
        );

        const y = Math.max(
          -limit,
          Math.min(limit, (clientY - anchorY) * 0.12)
        );

        flower.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
    }

    function handleLeave() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      flower.style.transform = "";
    }

    hero.addEventListener("pointermove", handleMove, { passive: true });
    hero.addEventListener("pointerleave", handleLeave);

    return () => {
      window.cancelAnimationFrame(frame);

      hero.removeEventListener("pointermove", handleMove);
      hero.removeEventListener("pointerleave", handleLeave);

      flower.style.transform = "";
    };
  }, [flowerX, flowerY]);

  const gradientId = `page-hero-petal-${variant}`;

  let letterCounter = 0;

  return (
    <section className="page-hero" ref={heroRef}>
      <div
        className="page-hero-flower"
        ref={flowerRef}
        style={{ "--fx": flowerX, "--fy": flowerY }}
        aria-hidden="true"
      >
        <div className="page-hero-flower-float">
          <svg
            className="page-hero-flower-svg"
            viewBox="0 0 120 120"
            focusable="false"
          >
            <defs>
              <linearGradient
                id={gradientId}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                {variant === "green" ? (
                  <>
                    <stop offset="0%" stopColor="#00ff00" />
                    <stop offset="65%" stopColor="#7dff7d" />
                    <stop offset="100%" stopColor="#eaffea" stopOpacity="0.2" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#ff00cc" />
                    <stop offset="65%" stopColor="#ff66df" />
                    <stop offset="100%" stopColor="#ffb5ed" stopOpacity="0.2" />
                  </>
                )}
              </linearGradient>
            </defs>

            <g fill={`url(#${gradientId})`}>
              {PETAL_ANGLES.map((angle) => (
                <ellipse
                  key={angle}
                  cx="60"
                  cy="31"
                  rx="10"
                  ry="29"
                  transform={`rotate(${angle} 60 60)`}
                />
              ))}
            </g>
          </svg>
        </div>
      </div>

      <h1 className="page-hero-title" aria-label={lines.join(" ")}>
        {lines.map((line) => (
          <span className="page-hero-line" aria-hidden="true" key={line}>
            {[...line].map((letter) => {
              const index = letterCounter++;

              return (
                <span
                  className="page-hero-letter"
                  key={index}
                  style={{ "--i": index }}
                >
                  {letter}
                </span>
              );
            })}
          </span>
        ))}
      </h1>

      {subtitle && <p className="page-hero-subtitle">{subtitle}</p>}
    </section>
  );
}

export default PageHero;
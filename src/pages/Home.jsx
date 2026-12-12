import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import "../styles/home.css";

/* =========================================
   KONTEN HOMEPAGE
   Ubah nama atau tombol cukup di bagian ini.
   ========================================= */

const TITLE_LINES = ["Alung", "Mubarok"];

const ACTIONS = [
  { label: "Portfolio", to: "/portfolio" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

/*
  x, y   : posisi awal bunga (0 sampai 1 dari lebar/tinggi stage)
  size   : ukuran dalam vw
  pull   : seberapa kuat bunga tertarik ke kursor (0 sampai 1)
  speed  : kecepatan melayang saat kursor tidak aktif
  spin   : durasi satu putaran penuh (detik)
  layer  : "back" di belakang judul, "front" di depan judul
*/
const FLOWERS = [
  { variant: "green", x: 0.7, y: 0.3, size: 15, pull: 0.22, speed: 0.55, phase: 0.0, spin: 26, dir: "normal", layer: "front", delay: 350 },
  { variant: "pink", x: 0.89, y: 0.64, size: 9, pull: 0.34, speed: 0.7, phase: 1.7, spin: 20, dir: "reverse", layer: "front", delay: 500 },
  { variant: "white", x: 0.47, y: 0.14, size: 6, pull: 0.45, speed: 0.85, phase: 3.1, spin: 16, dir: "normal", layer: "front", delay: 650 },
  { variant: "green", x: 0.1, y: 0.18, size: 5, pull: 0.5, speed: 0.95, phase: 4.2, spin: 14, dir: "reverse", layer: "front", delay: 800 },
  { variant: "pink", x: 0.3, y: 0.88, size: 11, pull: 0.15, speed: 0.45, phase: 2.4, spin: 30, dir: "normal", layer: "back", delay: 450 },
  { variant: "green", x: 0.94, y: 0.1, size: 3.5, pull: 0.6, speed: 1.05, phase: 5.3, spin: 12, dir: "normal", layer: "front", delay: 950 },
];

const PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function FlowerSvg({ variant }) {
  const fill = `url(#stage-petal-${variant})`;

  return (
    <svg
      className="stage-flower-svg"
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <g fill={fill}>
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
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

function Home() {
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const flowerRefs = useRef([]);

  useEffect(() => {
    const stage = stageRef.current;

    if (!stage) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return undefined;

    const items = FLOWERS.map((config, index) => ({
      config,
      el: flowerRefs.current[index],
      x: 0,
      y: 0,
      scale: 1,
    })).filter((item) => item.el);

    const title = titleRef.current;

    let width = 1;
    let height = 1;
    let frame = 0;

    const pointer = { x: 0, y: 0, active: false };
    const titleState = { x: 0, y: 0 };
    const glow = { x: 0, y: 0 };

    function measure() {
      const rect = stage.getBoundingClientRect();

      width = rect.width || 1;
      height = rect.height || 1;
    }

    function handleMove(event) {
      const rect = stage.getBoundingClientRect();

      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    }

    function handleLeave() {
      pointer.active = false;
    }

    function handleUp(event) {
      if (event.pointerType !== "mouse") {
        pointer.active = false;
      }
    }

    function tick(time) {
      frame = window.requestAnimationFrame(tick);

      const seconds = time / 1000;

      items.forEach((item) => {
        const { config } = item;

        const anchorX = config.x * width;
        const anchorY = config.y * height;

        let targetX;
        let targetY;

        if (pointer.active) {
          targetX = (pointer.x - anchorX) * config.pull;
          targetY = (pointer.y - anchorY) * config.pull;
        } else {
          const amplitude = 14 + config.pull * 40;

          targetX =
            Math.sin(seconds * config.speed + config.phase) * amplitude;
          targetY =
            Math.cos(seconds * config.speed * 0.8 + config.phase) *
            amplitude;
        }

        const ease = pointer.active ? 0.05 + config.pull * 0.1 : 0.04;

        item.x += (targetX - item.x) * ease;
        item.y += (targetY - item.y) * ease;

        let targetScale = 1;

        if (pointer.active) {
          const distance = Math.hypot(
            pointer.x - (anchorX + item.x),
            pointer.y - (anchorY + item.y)
          );

          targetScale =
            1 + Math.max(0, 1 - distance / (width * 0.3)) * 0.3;
        }

        item.scale += (targetScale - item.scale) * 0.08;

        const rotation = item.x * 0.12;

        item.el.style.transform =
          `translate3d(${item.x.toFixed(2)}px, ${item.y.toFixed(2)}px, 0) ` +
          `rotate(${rotation.toFixed(2)}deg) ` +
          `scale(${item.scale.toFixed(3)})`;
      });

      // Judul bergeser sedikit berlawanan arah kursor.
      if (title) {
        const normalX = pointer.active ? pointer.x / width - 0.5 : 0;
        const normalY = pointer.active ? pointer.y / height - 0.5 : 0;

        titleState.x += (-normalX * 18 - titleState.x) * 0.06;
        titleState.y += (-normalY * 12 - titleState.y) * 0.06;

        title.style.transform =
          `translate3d(${titleState.x.toFixed(2)}px, ` +
          `${titleState.y.toFixed(2)}px, 0)`;
      }

      // Cahaya latar mengikuti kursor.
      const glowTargetX = pointer.active ? pointer.x : width * 0.72;
      const glowTargetY = pointer.active ? pointer.y : height * 0.3;

      const glowDeltaX = glowTargetX - glow.x;
      const glowDeltaY = glowTargetY - glow.y;

      if (Math.abs(glowDeltaX) > 0.2 || Math.abs(glowDeltaY) > 0.2) {
        glow.x += glowDeltaX * 0.08;
        glow.y += glowDeltaY * 0.08;

        stage.style.setProperty("--mx", `${glow.x.toFixed(1)}px`);
        stage.style.setProperty("--my", `${glow.y.toFixed(1)}px`);
      }
    }

    function start() {
      if (!frame) {
        frame = window.requestAnimationFrame(tick);
      }
    }

    function stop() {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }

    measure();

    glow.x = width * 0.72;
    glow.y = height * 0.3;

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(stage);

    // Animasi berhenti saat stage tidak terlihat.
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        start();
      } else {
        stop();
      }
    });

    visibilityObserver.observe(stage);

    stage.addEventListener("pointermove", handleMove, { passive: true });
    stage.addEventListener("pointerleave", handleLeave);
    stage.addEventListener("pointercancel", handleLeave);
    stage.addEventListener("pointerup", handleUp);

    return () => {
      stop();

      resizeObserver.disconnect();
      visibilityObserver.disconnect();

      stage.removeEventListener("pointermove", handleMove);
      stage.removeEventListener("pointerleave", handleLeave);
      stage.removeEventListener("pointercancel", handleLeave);
      stage.removeEventListener("pointerup", handleUp);

      items.forEach((item) => {
        item.el.style.transform = "";
      });

      if (title) {
        title.style.transform = "";
      }
    };
  }, []);

  return (
    <main className="home-stage" ref={stageRef}>
      {/* Definisi gradasi bunga, dipakai bersama oleh semua bunga */}
      <svg
        className="stage-defs"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="stage-petal-green" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00ff00" />
            <stop offset="65%" stopColor="#7dff7d" />
            <stop offset="100%" stopColor="#eaffea" stopOpacity="0.2" />
          </linearGradient>

          <linearGradient id="stage-petal-pink" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff00cc" />
            <stop offset="65%" stopColor="#ff66df" />
            <stop offset="100%" stopColor="#ffb5ed" stopOpacity="0.2" />
          </linearGradient>

          <linearGradient id="stage-petal-white" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#ffd9f6" />
            <stop offset="100%" stopColor="#ffb5ed" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>

      {FLOWERS.map((flower, index) => (
        <div
          key={`${flower.variant}-${index}`}
          className={`stage-flower ${
            flower.layer === "front" ? "is-front" : ""
          }`}
          ref={(element) => {
            flowerRefs.current[index] = element;
          }}
          style={{
            "--x": flower.x * 100,
            "--y": flower.y * 100,
            "--s": flower.size,
            "--d": flower.delay,
            "--spin": `${flower.spin}s`,
            "--dir": flower.dir,
          }}
          aria-hidden="true"
        >
          <div className="stage-flower-inner">
            <FlowerSvg variant={flower.variant} />
          </div>
        </div>
      ))}

      <div className="stage-content">
        <h1
          className="stage-title"
          ref={titleRef}
          aria-label={TITLE_LINES.join(" ")}
        >
          {TITLE_LINES.map((line, lineIndex) => (
            <span className="stage-line" aria-hidden="true" key={line}>
              {line.split("").map((letter, letterIndex) => (
                <span
                  className="stage-letter"
                  key={`${line}-${letterIndex}`}
                  style={{ "--i": lineIndex * 7 + letterIndex }}
                >
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <nav className="stage-actions" aria-label="Main sections">
          {ACTIONS.map((action, index) => (
            <Link
              key={action.to}
              to={action.to}
              className="stage-button"
              style={{ "--i": index }}
            >
              <span>{action.label}</span>
              <ArrowIcon />
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}

export default Home;
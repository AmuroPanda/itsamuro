// Memeriksa overflow horizontal dan error halaman di banyak lebar layar.
// Jalankan setelah `npm run dev` aktif:  npm run check:layout
//
// Opsional:  set BASE_URL=http://localhost:5173/itsamuro/

import { chromium } from "playwright";

const BASE_URL = (
  process.env.BASE_URL || "http://localhost:5173/itsamuro/"
).replace(/\/?$/, "/");

const ROUTES = [
  { name: "home", path: "/" },
  { name: "portfolio", path: "/portfolio" },
  { name: "about", path: "/about" },
  { name: "contact", path: "/contact" },
  { name: "gallery", path: "/portfolio/axioo/key-visual/hype-2" },
];

// Lebar di sekitar batas 600 dan 1024, ditambah ukuran perangkat umum.
const WIDTHS = [320, 360, 390, 430, 600, 601, 768, 820, 1024, 1025, 1280, 1440, 1920];

const HEIGHT = 900;

async function settle(page) {
  await page.waitForLoadState("domcontentloaded");

  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });

  await page.waitForTimeout(1500);
}

// Dijalankan di dalam halaman.
function inspectPage() {
  const viewport = window.innerWidth;
  const doc = document.documentElement;

  function isClipped(element) {
    let parent = element.parentElement;

    while (parent && parent !== document.body && parent !== doc) {
      const overflowX = getComputedStyle(parent).overflowX;

      if (["auto", "scroll", "hidden", "clip"].includes(overflowX)) {
        return true;
      }

      parent = parent.parentElement;
    }

    return false;
  }

  function describe(element) {
    const tag = element.tagName.toLowerCase();
    const classes = [...element.classList].slice(0, 2).join(".");

    return classes ? `${tag}.${classes}` : tag;
  }

  const offenders = [];

  document.querySelectorAll("body *").forEach((element) => {
    const style = getComputedStyle(element);

    if (style.display === "none" || style.visibility === "hidden") return;

    const rect = element.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) return;
    if (rect.right <= viewport + 1 && rect.left >= -1) return;
    if (isClipped(element)) return;

    offenders.push({
      element: describe(element),
      right: Math.round(rect.right),
    });
  });

  return {
    viewport,
    scrollWidth: doc.scrollWidth,
    offenders: offenders.slice(0, 6),
  };
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  let problems = 0;

  console.log(`\nMemeriksa ${BASE_URL}\n`);

  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: HEIGHT },
      deviceScaleFactor: 1,
    });

    const page = await context.newPage();

    const errors = [];

    page.on("pageerror", (error) => errors.push(error.message));

    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    for (const route of ROUTES) {
      errors.length = 0;

      try {
        await page.goto(`${BASE_URL}#${route.path}`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });

        await settle(page);

        const result = await page.evaluate(inspectPage);

        const overflow = result.scrollWidth > result.viewport + 1;
        const hasOffenders = result.offenders.length > 0;
        const hasErrors = errors.length > 0;

        if (overflow || hasOffenders || hasErrors) {
          problems += 1;

          console.log(`✗ ${String(width).padStart(4)}px  ${route.name}`);

          if (overflow) {
            console.log(
              `    scrollWidth ${result.scrollWidth} > viewport ${result.viewport}`
            );
          }

          result.offenders.forEach((item) => {
            console.log(`    keluar layar: ${item.element} (kanan ${item.right}px)`);
          });

          errors.slice(0, 3).forEach((message) => {
            console.log(`    error: ${message.slice(0, 140)}`);
          });
        } else {
          console.log(`✓ ${String(width).padStart(4)}px  ${route.name}`);
        }
      } catch (error) {
        problems += 1;

        console.log(`✗ ${String(width).padStart(4)}px  ${route.name}`);
        console.log(`    gagal dimuat: ${error.message.slice(0, 140)}`);
      }
    }

    await context.close();
  }

  await browser.close();

  console.log(
    problems === 0
      ? "\nSemua pemeriksaan lolos.\n"
      : `\n${problems} pemeriksaan bermasalah.\n`
  );

  process.exit(problems === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("Terjadi kesalahan:", error);
  process.exit(1);
});
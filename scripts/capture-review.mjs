// Mengambil screenshot untuk tinjauan visual: 3 perangkat x 7 halaman,
// ditambah tampilan menu mobile. Jalankan setelah `npm run dev` aktif:
//
//   node scripts\capture-review.mjs
//
// Hasil disimpan di C:\Itsamuro-review-shots (di luar folder proyek).
// Opsional: set BASE_URL dan OUT_DIR.

import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = (
  process.env.BASE_URL || "http://localhost:5173/itsamuro/"
).replace(/\/?$/, "/");

const OUT_DIR = path.resolve(
  process.env.OUT_DIR || path.join(process.cwd(), "..", "Itsamuro-review-shots")
);

const ROUTES = [
  { name: "home", path: "/" },
  { name: "portfolio", path: "/portfolio" },
  { name: "about", path: "/about" },
  { name: "contact", path: "/contact" },
  { name: "gallery-keyvisual", path: "/portfolio/axioo/key-visual/hype-2" },
  { name: "gallery-carousel", path: "/portfolio/axioo/social-media/carousel" },
  { name: "gallery-video", path: "/portfolio/axioo/video-content/video-editing" },
];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, mobile: false },
  { name: "tablet", width: 820, height: 1180, mobile: true },
  { name: "mobile", width: 390, height: 844, mobile: true },
];

async function settle(page) {
  await page.waitForLoadState("domcontentloaded");

  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });

  await page.waitForTimeout(1800);

  // Gulir sampai bawah agar gambar lazy-load ikut termuat.
  await page.evaluate(async () => {
    const step = Math.max(300, window.innerHeight * 0.8);

    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }

    window.scrollTo(0, 0);
  });

  await page.waitForTimeout(800);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
    });

    const page = await context.newPage();

    page.on("pageerror", (error) => {
      console.log(`  [PAGE ERROR] ${error.message}`);
    });

    console.log(`\n--- ${viewport.name} (${viewport.width}px) ---`);

    for (const route of ROUTES) {
      try {
        await page.goto(`${BASE_URL}#${route.path}`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });

        await settle(page);

        const file = path.join(OUT_DIR, `${viewport.name}-${route.name}.png`);

        await page.screenshot({ path: file, fullPage: true });

        console.log(`  [OK] ${route.name}`);
      } catch (error) {
        console.log(`  [GAGAL] ${route.name}: ${error.message.slice(0, 120)}`);
      }
    }

    // Menu layar penuh (hanya mobile).
    if (viewport.width <= 600) {
      try {
        await page.goto(`${BASE_URL}#/`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(1500);

        await page.click(".top-toggle");
        await page.waitForTimeout(900);

        await page.screenshot({
          path: path.join(OUT_DIR, "mobile-menu-open.png"),
        });

        console.log("  [OK] menu terbuka");
      } catch (error) {
        console.log(`  [GAGAL] menu: ${error.message.slice(0, 120)}`);
      }
    }

    await context.close();
  }

  await browser.close();

  console.log(`\nSelesai. Hasil: ${OUT_DIR}\n`);
}

main().catch((error) => {
  console.error("Terjadi kesalahan:", error);
  process.exit(1);
});
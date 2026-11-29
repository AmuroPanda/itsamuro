
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = "http://localhost:5173";
const OUTPUT_DIR = path.resolve("screenshots");

const pages = [
  { name: "home", route: "/" },
  { name: "portfolio", route: "/portfolio" },
  { name: "about", route: "/about" },
  { name: "contact", route: "/contact" },
];

const viewports = [
  { name: "desktop-large", width: 1440, height: 900 },
  { name: "desktop-small", width: 1280, height: 800 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "mobile-large", width: 430, height: 932 },
  { name: "mobile-standard", width: 390, height: 844 },
  { name: "mobile-small", width: 375, height: 667 },
  { name: "mobile-extra-small", width: 320, height: 568 },
];

async function waitForPage(page) {
  await page.waitForLoadState("domcontentloaded");

  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });

  await page.waitForTimeout(1200);

  // Tunggu gambar selesai dimuat.
  await page.evaluate(async () => {
    const images = Array.from(document.images);

    await Promise.all(
      images.map((image) => {
        if (image.complete) return Promise.resolve();

        return new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        });
      })
    );
  });

  await page.waitForTimeout(500);
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
  });

  let successCount = 0;
  let failedCount = 0;

  console.log("\n==================================");
  console.log("ITSAMURO RESPONSIVE SCREENSHOT");
  console.log("==================================\n");

  for (const viewport of viewports) {
    const isMobile = viewport.width <= 768;

    const context = await browser.newContext({
      viewport: {
        width: viewport.width,
        height: viewport.height,
      },
      deviceScaleFactor: 1,
      isMobile,
      hasTouch: isMobile,
    });

    const page = await context.newPage();

    page.on("pageerror", (error) => {
      console.log(`  [PAGE ERROR] ${error.message}`);
    });

    console.log(
      `\n--- ${viewport.name}: ${viewport.width}x${viewport.height} ---`
    );

    for (const item of pages) {
      const url = `${BASE_URL}/#${item.route}`;

      try {
        await page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });

        await waitForPage(page);

        const folder = path.join(
          OUTPUT_DIR,
          viewport.name
        );

        fs.mkdirSync(folder, { recursive: true });

        const filename = `${item.name}-${viewport.width}x${viewport.height}.png`;

        const screenshotPath = path.join(folder, filename);

        await page.screenshot({
          path: screenshotPath,
          fullPage: true,
          animations: "disabled",
        });

        console.log(`  [OK] ${item.name}`);
        successCount++;
      } catch (error) {
        console.log(`  [FAILED] ${item.name}`);
        console.log(`  ${error.message}`);
        failedCount++;
      }
    }

    await context.close();
  }

  await browser.close();

  console.log("\n==================================");
  console.log("SCREENSHOT SELESAI");
  console.log("==================================");
  console.log(`Berhasil : ${successCount}`);
  console.log(`Gagal    : ${failedCount}`);
  console.log(`Lokasi   : ${OUTPUT_DIR}`);
  console.log("==================================\n");
}

main().catch((error) => {
  console.error("Terjadi kesalahan:", error);
  process.exit(1);
});

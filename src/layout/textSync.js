// Menerapkan teks hasil edit ke halaman, tanpa mengubah markup React.
// Dipakai oleh website (runtime) dan oleh preview Edit Layout.

import { DEVICE_IDS, MEDIA_QUERIES } from "../config/breakpoints.js";
import { parseKey } from "./layoutSchema.js";

// Teks asli setiap elemen, disimpan saat pertama kali diubah.
const originals = new WeakMap();

// Elemen yang sedang memakai teks hasil edit, per dokumen.
const applied = new WeakMap();

export function getActiveDevice(win) {
  return (
    DEVICE_IDS.find((id) => win.matchMedia(MEDIA_QUERIES[id]).matches) ||
    "desktop"
  );
}

// Elemen dapat diedit bila hanya punya satu potongan teks langsung
// (anak elemen lain seperti ikon panah tidak ikut berubah).
export function getTextNode(element) {
  if (!element || element.nodeType !== 1) return null;

  const nodes = [...element.childNodes].filter(
    (node) => node.nodeType === 3 && node.textContent.trim() !== ""
  );

  return nodes.length === 1 ? nodes[0] : null;
}

export function getCurrentText(element) {
  const node = getTextNode(element);

  return node ? node.textContent : "";
}

export function collectTextEntries(layout, device, page) {
  const entries = [];

  Object.entries(layout?.[device] || {}).forEach(([key, entry]) => {
    if (typeof entry.text !== "string") return;

    const parsed = parseKey(key);

    if (!parsed) return;
    if (parsed.page !== "all" && parsed.page !== page) return;

    entries.push({ selector: parsed.selector, text: entry.text });
  });

  return entries;
}

export function applyTextEntries(doc, entries) {
  const previous = applied.get(doc) || new Set();
  const next = new Set();

  entries.forEach(({ selector, text }) => {
    let element = null;

    try {
      element = doc.querySelector(selector);
    } catch {
      return;
    }

    const node = getTextNode(element);

    if (!element || !node) return;

    if (!originals.has(element)) {
      originals.set(element, node.textContent);
    }

    if (node.textContent !== text) {
      node.textContent = text;
    }

    next.add(element);
  });

  // Elemen yang tidak lagi punya teks hasil edit dikembalikan ke teks asli.
  previous.forEach((element) => {
    if (next.has(element) || !element.isConnected) return;

    const node = getTextNode(element);
    const original = originals.get(element);

    if (node && original !== undefined && node.textContent !== original) {
      node.textContent = original;
    }
  });

  applied.set(doc, next);
}

// Menerapkan teks sekarang, lalu menerapkannya lagi setiap halaman berganti
// atau lebar jendela berubah. Mengembalikan fungsi untuk berhenti.
export function startTextSync(doc, getEntries) {
  const win = doc.defaultView;

  if (!win || !doc.body) return () => {};

  let frame = 0;

  function run() {
    frame = 0;
    applyTextEntries(doc, getEntries(win));
  }

  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(run);
  }

  const observer = new win.MutationObserver(schedule);

  observer.observe(doc.body, { childList: true, subtree: true });
  win.addEventListener("resize", schedule);

  run();

  return () => {
    observer.disconnect();
    win.removeEventListener("resize", schedule);
    win.cancelAnimationFrame(frame);
  };
}
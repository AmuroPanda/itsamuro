// Skema layout v2. File ini murni (tanpa DOM), dipakai oleh browser dan server Vite.
//
// {
//   schemaVersion: 2,
//   desktop: { "<page>::<selector>": { fontSize: "24px", text: "...", ... } },
//   tablet:  { ... },
//   mobile:  { ... }
// }

import { DEVICE_IDS } from "../config/breakpoints.js";

export const SCHEMA_VERSION = 2;

export const PAGES = [
  "all",
  "home",
  "portfolio",
  "about",
  "contact",
  "gallery",
];

export const SHADOWS = [
  { label: "None", value: "none" },
  { label: "Soft", value: "0 10px 30px rgba(0, 0, 0, 0.12)" },
  { label: "Medium", value: "0 18px 45px rgba(0, 0, 0, 0.25)" },
  { label: "Strong", value: "0 28px 70px rgba(0, 0, 0, 0.45)" },
  { label: "Neon green", value: "0 0 28px rgba(0, 255, 0, 0.55)" },
  { label: "Neon pink", value: "0 0 28px rgba(255, 0, 204, 0.55)" },
];

/* =========================================
   HALAMAN
   ========================================= */

export function getPageKey(pathname = "/") {
  const clean = String(pathname).split("?")[0].replace(/\/+$/, "") || "/";

  if (clean === "/") return "home";
  if (clean === "/portfolio") return "portfolio";
  if (clean === "/about") return "about";
  if (clean === "/contact") return "contact";
  if (clean.startsWith("/portfolio/")) return "gallery";

  return "home";
}

/* =========================================
   VALIDASI PROPERTI
   ========================================= */

const LENGTH = /^-?\d+(\.\d+)?(px|rem|em|%|vw|vh|svh|dvh)?$/;
const SIZE_KEYWORD = /^(auto|none|fit-content|max-content|min-content)$/;
const COLOR =
  /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.\s,%/]+\)|transparent)$/i;

const isLength = (value) => LENGTH.test(value);
const isSize = (value) => LENGTH.test(value) || SIZE_KEYWORD.test(value);
const isSpace = (value) => LENGTH.test(value) || value === "auto";
const isColor = (value) => COLOR.test(value);
const oneOf = (...list) => (value) => list.includes(value);

const RULES = {
  // Teks diterapkan lewat textContent (bukan HTML), jadi aman.
  text: (value) => value.trim().length > 0 && value.length <= 2000,

  fontFamily: (value) => /^[\w\s"',.-]{1,140}$/.test(value),
  fontSize: isLength,
  fontWeight: oneOf("100", "200", "300", "400", "500", "600", "700", "800", "900"),
  lineHeight: (value) => /^\d+(\.\d+)?(px|em|rem|%)?$/.test(value),
  letterSpacing: isLength,
  textAlign: oneOf("left", "center", "right", "justify"),
  color: isColor,

  width: isSize,
  height: isSize,
  minWidth: isSize,
  maxWidth: isSize,
  minHeight: isSize,
  maxHeight: isSize,

  marginTop: isSpace,
  marginRight: isSpace,
  marginBottom: isSpace,
  marginLeft: isSpace,
  padding: isLength,
  gap: isLength,

  translateX: isLength,
  translateY: isLength,
  rotate: (value) => /^-?\d+(\.\d+)?deg$/.test(value),
  zIndex: (value) => /^-?\d{1,5}$/.test(value),
  position: oneOf("static", "relative", "absolute", "fixed", "sticky"),

  justifyContent: oneOf(
    "flex-start",
    "center",
    "flex-end",
    "space-between",
    "space-around",
    "space-evenly"
  ),
  alignItems: oneOf("flex-start", "center", "flex-end", "stretch", "baseline"),
  objectFit: oneOf("cover", "contain", "fill"),

  backgroundColor: isColor,
  borderWidth: isLength,
  borderColor: isColor,
  borderRadius: isLength,
  opacity: (value) => /^(0|1|0?\.\d{1,3})$/.test(value),
  boxShadow: (value) => SHADOWS.some((shadow) => shadow.value === value),
};

export const PROPERTY_NAMES = Object.keys(RULES);

export function isValidValue(property, value) {
  if (property === "hidden") return value === true;

  const rule = RULES[property];

  return Boolean(rule) && typeof value === "string" && rule(value);
}

/* =========================================
   KEY: "<page>::<selector>"
   ========================================= */

export function makeKey(page, selector) {
  return `${page}::${selector}`;
}

function isSafeSelector(selector) {
  return (
    typeof selector === "string" &&
    selector.length > 0 &&
    selector.length <= 900 &&
    !/[{};@<]|\/\*/.test(selector) &&
    /^[\w\s.#:()[\]="'>+~*,\\-]+$/.test(selector)
  );
}

export function parseKey(key) {
  if (typeof key !== "string") return null;

  const index = key.indexOf("::");

  if (index <= 0) return null;

  const page = key.slice(0, index);
  const selector = key.slice(index + 2);

  if (!PAGES.includes(page) || !isSafeSelector(selector)) return null;

  return { page, selector };
}

/* =========================================
   SANITIZE
   ========================================= */

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sanitizeEntry(entry) {
  const clean = {};

  if (!isPlainObject(entry)) return clean;

  [...PROPERTY_NAMES, "hidden"].forEach((property) => {
    if (
      entry[property] !== undefined &&
      isValidValue(property, entry[property])
    ) {
      clean[property] = entry[property];
    }
  });

  return clean;
}

function sanitizeDevice(device) {
  const clean = {};

  if (!isPlainObject(device)) return clean;

  Object.entries(device).forEach(([key, entry]) => {
    if (!parseKey(key)) return;

    const cleanEntry = sanitizeEntry(entry);

    if (Object.keys(cleanEntry).length > 0) {
      clean[key] = cleanEntry;
    }
  });

  return clean;
}

export function sanitizeLayout(raw) {
  const layout = { schemaVersion: SCHEMA_VERSION };

  DEVICE_IDS.forEach((id) => {
    layout[id] = sanitizeDevice(raw?.[id]);
  });

  return layout;
}

export function emptyLayout() {
  return sanitizeLayout({});
}

/* =========================================
   PERBANDINGAN
   ========================================= */

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  if (isPlainObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

export function isSameLayout(a, b) {
  return stableStringify(a) === stableStringify(b);
}

/* =========================================
   MIGRASI DARI FORMAT LAMA
   ========================================= */

const LEGACY_DEVICE_KEY = /^__layout_device_(tablet|mobile)__::([\s\S]+)$/;

function inferLegacyPage(selector) {
  if (selector.includes("main.home-page")) return "home";
  if (selector.includes("main.gallery-page")) return "gallery";
  if (selector.includes("main.portfolio-page")) return "portfolio";
  if (selector.includes("main.page.about-page")) return "about";
  if (selector.includes("main.page.contact-page")) return "contact";
  if (selector.includes("header.site-header") || selector.includes("footer")) {
    return "all";
  }

  return null;
}

// Hanya pengaturan yang elemennya masih ada di desain baru yang dipertahankan.
function shouldKeepLegacy(page, selector) {
  if (page === "gallery") return true;
  if (page === "portfolio" && selector.includes("portfolio-browser")) {
    return true;
  }

  return false;
}

function convertLegacyEntry(entry) {
  const converted = {};

  if (!isPlainObject(entry)) return converted;

  Object.entries(entry).forEach(([property, value]) => {
    if (property === "textContent" || property === "textParts") return;

    if (
      (property === "translateX" || property === "translateY") &&
      /^-?\d+(\.\d+)?$/.test(String(value))
    ) {
      converted[property] = `${value}px`;
      return;
    }

    converted[property] = value;
  });

  return converted;
}

function addLegacyEntries(target, source) {
  Object.entries(source).forEach(([selector, entry]) => {
    const page = inferLegacyPage(selector);

    if (!page || !shouldKeepLegacy(page, selector)) return;

    const key = makeKey(page, selector);

    target[key] = {
      ...(target[key] || {}),
      ...convertLegacyEntry(entry),
    };
  });
}

export function migrateLegacyLayout(raw) {
  const base = {};
  const overrides = { tablet: {}, mobile: {} };

  if (isPlainObject(raw)) {
    Object.entries(raw).forEach(([key, value]) => {
      if (!isPlainObject(value)) return;

      const match = key.match(LEGACY_DEVICE_KEY);

      if (match) {
        overrides[match[1]][match[2]] = value;
      } else if (!key.startsWith("__layout_device_")) {
        base[key] = value;
      }
    });
  }

  // Dulu Tablet dan Mobile mewarisi Desktop. Nilainya "dibekukan"
  // ke setiap perangkat agar tampilan sekarang tidak berubah.
  const desktop = {};
  const tablet = {};
  const mobile = {};

  addLegacyEntries(desktop, base);
  addLegacyEntries(tablet, base);
  addLegacyEntries(tablet, overrides.tablet);
  addLegacyEntries(mobile, base);
  addLegacyEntries(mobile, overrides.mobile);

  return sanitizeLayout({ desktop, tablet, mobile });
}

export function normalizeLayout(raw) {
  if (!isPlainObject(raw)) return emptyLayout();

  if (raw.schemaVersion === SCHEMA_VERSION) return sanitizeLayout(raw);

  return migrateLegacyLayout(raw);
}
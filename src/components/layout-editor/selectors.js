// Utilitas elemen untuk Edit Layout (berjalan di window induk, membaca DOM iframe).

const IGNORED_CLASS = /^(active|is-.+|has-.+|le-.+|layout-editor.*)$/;

export function createSelector(element) {
  const editId = element.getAttribute("data-edit-id");

  if (editId && /^[\w.-]+$/.test(editId)) {
    return `[data-edit-id="${editId}"]`;
  }

  if (element.id) {
    return `#${CSS.escape(element.id)}`;
  }

  const parts = [];
  let current = element;

  while (current && current.tagName) {
    const tag = current.tagName.toLowerCase();

    if (tag === "body" || tag === "html") break;

    let part = tag;

    const classes = [...current.classList].filter(
      (name) => !IGNORED_CLASS.test(name)
    );

    if (classes.length) {
      part += `.${classes.map((name) => CSS.escape(name)).join(".")}`;
    }

    const parent = current.parentElement;

    if (parent) {
      const siblings = [...parent.children].filter(
        (child) => child.tagName === current.tagName
      );

      if (siblings.length > 1) {
        part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }

    parts.unshift(part);
    current = parent;
  }

  return `body > ${parts.join(" > ")}`;
}

const TEXT_TAGS = new Set([
  "h1", "h2", "h3", "h4", "h5", "h6",
  "p", "span", "a", "button", "li", "label",
  "small", "strong", "em", "b", "i",
]);

const MEDIA_TAGS = new Set(["img", "video", "picture", "canvas", "svg"]);

function hasDirectText(element) {
  return [...element.childNodes].some(
    (node) => node.nodeType === 3 && node.textContent.trim() !== ""
  );
}

export function getElementKind(element) {
  const tag = element.tagName.toLowerCase();

  if (MEDIA_TAGS.has(tag)) return "media";
  if (TEXT_TAGS.has(tag) || hasDirectText(element)) return "text";

  return "box";
}

export function describeElement(element) {
  const tag = element.tagName.toLowerCase();
  const firstClass = [...element.classList].find(
    (name) => !IGNORED_CLASS.test(name)
  );

  return `${tag}${element.id ? `#${element.id}` : ""}${
    firstClass ? `.${firstClass}` : ""
  }`;
}

function round(number) {
  return String(Math.round(number * 100) / 100);
}

function pixels(value, fallback = "") {
  const number = parseFloat(value);

  return Number.isFinite(number) ? round(number) : fallback;
}

export function readTranslate(element) {
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  const parts = (style.translate || "none").split(/\s+/);

  return {
    x: parseFloat(parts[0]) || 0,
    y: parseFloat(parts[1]) || 0,
  };
}

export function readComputed(element) {
  const style = element.ownerDocument.defaultView.getComputedStyle(element);

  const fontSize = parseFloat(style.fontSize);
  const lineHeight = parseFloat(style.lineHeight);
  const translate = readTranslate(element);

  return {
    fontSize: pixels(style.fontSize),
    fontWeight: style.fontWeight,
    lineHeight:
      Number.isFinite(lineHeight) && fontSize
        ? round(lineHeight / fontSize)
        : "",
    letterSpacing: pixels(style.letterSpacing, "0"),
    textAlign: style.textAlign,
    color: style.color,

    width: pixels(style.width),
    height: pixels(style.height),
    maxWidth: style.maxWidth === "none" ? "" : pixels(style.maxWidth),

    marginTop: pixels(style.marginTop),
    marginRight: pixels(style.marginRight),
    marginBottom: pixels(style.marginBottom),
    marginLeft: pixels(style.marginLeft),
    padding: pixels(style.paddingTop),
    gap: pixels(style.columnGap, "0"),

    translateX: round(translate.x),
    translateY: round(translate.y),
    rotate: style.rotate === "none" ? "0" : pixels(style.rotate, "0"),
    zIndex: style.zIndex === "auto" ? "0" : style.zIndex,

    backgroundColor: style.backgroundColor,
    borderWidth: pixels(style.borderTopWidth, "0"),
    borderColor: style.borderTopColor,
    borderRadius: pixels(style.borderTopLeftRadius, "0"),
    opacity: style.opacity,

    display: style.display,
    position: style.position,
  };
}
// Mengubah layout v2 menjadi CSS. Setiap perangkat berada di media query
// yang rentangnya tidak saling tumpang tindih.

import { DEVICE_IDS, MEDIA_QUERIES } from "../config/breakpoints.js";
import { parseKey } from "./layoutSchema.js";

const SIMPLE_PROPERTIES = {
  fontFamily: "font-family",
  fontSize: "font-size",
  fontWeight: "font-weight",
  lineHeight: "line-height",
  letterSpacing: "letter-spacing",
  textAlign: "text-align",
  color: "color",

  width: "width",
  height: "height",
  minWidth: "min-width",
  maxWidth: "max-width",
  minHeight: "min-height",
  maxHeight: "max-height",

  marginTop: "margin-top",
  marginRight: "margin-right",
  marginBottom: "margin-bottom",
  marginLeft: "margin-left",
  padding: "padding",
  gap: "gap",

  position: "position",
  zIndex: "z-index",
  justifyContent: "justify-content",
  alignItems: "align-items",
  objectFit: "object-fit",

  backgroundColor: "background-color",
  borderColor: "border-color",
  borderRadius: "border-radius",
  opacity: "opacity",
  boxShadow: "box-shadow",
};

function toDeclarations(entry) {
  const declarations = [];

  Object.entries(SIMPLE_PROPERTIES).forEach(([property, cssName]) => {
    if (entry[property] !== undefined) {
      declarations.push(`${cssName}: ${entry[property]} !important;`);
    }
  });

  if (entry.translateX !== undefined || entry.translateY !== undefined) {
    declarations.push(
      `translate: ${entry.translateX ?? "0px"} ${entry.translateY ?? "0px"} !important;`
    );
  }

  if (entry.rotate !== undefined) {
    declarations.push(`rotate: ${entry.rotate} !important;`);
  }

  if (entry.borderWidth !== undefined) {
    declarations.push(`border-width: ${entry.borderWidth} !important;`);
    declarations.push("border-style: solid !important;");
  }

  if (entry.hidden === true) {
    declarations.push("display: none !important;");
  }

  return declarations;
}

export function buildLayoutCss(layout) {
  const blocks = [];

  DEVICE_IDS.forEach((deviceId) => {
    const rules = [];

    Object.entries(layout?.[deviceId] || {}).forEach(([key, entry]) => {
      const parsed = parseKey(key);

      if (!parsed) return;

      const declarations = toDeclarations(entry);

      if (!declarations.length) return;

      const prefix =
        parsed.page === "all" ? "" : `html[data-page="${parsed.page}"] `;

      rules.push(`${prefix}${parsed.selector} { ${declarations.join(" ")} }`);
    });

    if (rules.length) {
      blocks.push(`@media ${MEDIA_QUERIES[deviceId]} {\n${rules.join("\n")}\n}`);
    }
  });

  return blocks.join("\n");
}
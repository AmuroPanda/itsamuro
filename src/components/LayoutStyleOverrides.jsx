
import { useEffect } from "react";
import initialSettings from "../data/layoutSettings.json";

function getTextNodes(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;

  while ((node = walker.nextNode())) nodes.push(node);
  return nodes;
}

function applyTextParts(element, parts) {
  const nodes = getTextNodes(element);

  if (!Array.isArray(parts) || nodes.length !== parts.length) return;

  nodes.forEach((node, index) => {
    const value = parts[index];

    if (typeof value === "string" && node.textContent !== value) {
      node.textContent = value;
    }
  });
}

function applySettings(settings) {
  Object.entries(settings).forEach(([selector, styles]) => {
    let element;

    try {
      element = document.querySelector(selector);
    } catch {
      return;
    }

    if (!element) return;

    const properties = [
      "fontSize",
      "fontFamily",
      "fontWeight",
      "lineHeight",
      "letterSpacing",
      "marginTop",
      "marginBottom",
      "marginLeft",
      "marginRight",
      "padding",
      "width",
      "height",
      "minWidth",
      "maxWidth",
      "minHeight",
      "maxHeight",
      "textAlign",
      "color",
      "backgroundColor",
    ];

    properties.forEach((property) => {
      if (styles[property] !== undefined) {
        element.style[property] = styles[property];
      }
    });

    // Kompatibilitas dengan posisi translate dari pengaturan lama.
    const x = Number(styles.translateX) || 0;
    const y = Number(styles.translateY) || 0;

    if (x || y) {
      element.style.translate = `${x}px ${y}px`;
    } else if (
      styles.translateX !== undefined ||
      styles.translateY !== undefined
    ) {
      element.style.translate = "";
    }

    // Hide/Show tanpa menghapus elemen dari React.
    if (styles.hidden === true) {
      element.style.setProperty("display", "none", "important");
    } else if (styles.hidden === false || styles.hidden === undefined) {
      if (element.style.getPropertyValue("display") === "none") {
        element.style.removeProperty("display");
      }
    }

    if (Array.isArray(styles.textParts)) {
      applyTextParts(element, styles.textParts);
    } else if (
      typeof styles.textContent === "string" &&
      element.children.length === 0 &&
      element.textContent !== styles.textContent
    ) {
      element.textContent = styles.textContent;
    }
  });
}

function LayoutStyleOverrides() {
  useEffect(() => {
    let currentSettings = initialSettings;

    function handleEditorSettings(event) {
      currentSettings = event.detail || {};
      applySettings(currentSettings);
    }

    applySettings(currentSettings);

    const root = document.getElementById("root");

    const observer = new MutationObserver(() => {
      applySettings(currentSettings);
    });

    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    window.addEventListener("layout-editor-settings", handleEditorSettings);

    return () => {
      observer.disconnect();
      window.removeEventListener("layout-editor-settings", handleEditorSettings);
    };
  }, []);

  return null;
}

export default LayoutStyleOverrides;

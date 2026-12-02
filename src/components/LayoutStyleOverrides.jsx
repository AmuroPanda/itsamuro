
import { useEffect } from "react";
import initialSettings from "../data/layoutSettings.json";

const DEVICE_PREFIX = "__layout_device_";

const styleProperties = [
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

function getDeviceType() {
  const width = window.innerWidth;

  if (width <= 600) return "mobile";
  if (width <= 900) return "tablet";

  return "desktop";
}

function getDeviceSettings(allSettings, device) {
  const result = {};

  Object.entries(allSettings || {}).forEach(([key, value]) => {
    if (!key.startsWith(DEVICE_PREFIX)) {
      result[key] = { ...(value || {}) };
    }
  });

  if (device === "desktop") {
    return result;
  }

  const prefix = `${DEVICE_PREFIX}${device}__::`;

  Object.entries(allSettings || {}).forEach(([key, value]) => {
    if (!key.startsWith(prefix)) return;

    const selector = key.slice(prefix.length);

    result[selector] = {
      ...(result[selector] || {}),
      ...(value || {}),
    };
  });

  return result;
}

// Seluruh UI Layout Editor dikecualikan.
function isEditorElement(element) {
  return Boolean(
    element &&
    (
      element.closest(".layout-editor-root") ||
      element.matches(".layout-editor-root")
    )
  );
}

function getTextNodes(element) {
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT
  );

  const nodes = [];
  let node;

  while ((node = walker.nextNode())) {
    nodes.push(node);
  }

  return nodes;
}

function applyTextParts(element, parts) {
  const nodes = getTextNodes(element);

  if (!Array.isArray(parts) || nodes.length !== parts.length) {
    return;
  }

  nodes.forEach((node, index) => {
    const value = parts[index];

    if (typeof value === "string" && node.textContent !== value) {
      node.textContent = value;
    }
  });
}

function applySettings(settings) {
  Object.entries(settings || {}).forEach(([selector, styles]) => {
    let element;

    try {
      element = document.querySelector(selector);
    } catch {
      return;
    }

    if (
      !element ||
      isEditorElement(element) ||
      !styles ||
      typeof styles !== "object"
    ) {
      return;
    }

    styleProperties.forEach((property) => {
      if (styles[property] !== undefined) {
        element.style[property] = styles[property];
      }
    });

    const hasTranslateX = styles.translateX !== undefined;
    const hasTranslateY = styles.translateY !== undefined;

    if (hasTranslateX || hasTranslateY) {
      const x = hasTranslateX
        ? Number(styles.translateX) || 0
        : 0;

      const y = hasTranslateY
        ? Number(styles.translateY) || 0
        : 0;

      element.style.translate = `${x}px ${y}px`;
    }

    if (styles.hidden === true) {
      element.style.setProperty("display", "none", "important");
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

function applyDeviceSettings(allSettings, device) {
  const deviceSettings = getDeviceSettings(
    allSettings,
    device
  );

  applySettings(deviceSettings);
}

function LayoutStyleOverrides() {
  useEffect(() => {
    let currentSettings = initialSettings;
    let previewDevice = null;
    let applying = false;
    let observer;

    const originalStyles = new WeakMap();
    const originalText = new WeakMap();

    const trackedElements = new Set();
    const trackedTextElements = new Set();

    function rememberOriginalStyles(element) {
      if (
        originalStyles.has(element) ||
        isEditorElement(element)
      ) {
        return;
      }

      const original = {
        properties: {},
        translate: element.style.translate,
        display: element.style.getPropertyValue("display"),
        displayPriority: element.style.getPropertyPriority("display"),
      };

      styleProperties.forEach((property) => {
        original.properties[property] = element.style[property];
      });

      originalStyles.set(element, original);
      trackedElements.add(element);
    }

    function rememberOriginalText(element) {
      if (
        originalText.has(element) ||
        isEditorElement(element)
      ) {
        return;
      }

      const nodes = getTextNodes(element);
      const original = nodes.map((node) => node.textContent);

      originalText.set(element, original);
      trackedTextElements.add(element);
    }

    function restoreOriginalStyles() {
      trackedElements.forEach((element) => {
        if (!element.isConnected || isEditorElement(element)) return;

        const original = originalStyles.get(element);

        if (!original) return;

        styleProperties.forEach((property) => {
          element.style[property] = original.properties[property];
        });

        element.style.translate = original.translate || "";

        if (original.display) {
          element.style.setProperty(
            "display",
            original.display,
            original.displayPriority
          );
        } else {
          element.style.removeProperty("display");
        }
      });

      trackedTextElements.forEach((element) => {
        if (!element.isConnected || isEditorElement(element)) return;

        const original = originalText.get(element);
        const nodes = getTextNodes(element);

        if (!original || nodes.length !== original.length) return;

        nodes.forEach((node, index) => {
          node.textContent = original[index];
        });
      });
    }

    function trackSettingsElements(settings) {
      Object.entries(settings || {}).forEach(([selector, styles]) => {
        let element;

        try {
          element = document.querySelector(selector);
        } catch {
          return;
        }

        if (
          !element ||
          isEditorElement(element) ||
          !styles ||
          typeof styles !== "object"
        ) {
          return;
        }

        rememberOriginalStyles(element);

        if (
          Array.isArray(styles.textParts) ||
          typeof styles.textContent === "string"
        ) {
          rememberOriginalText(element);
        }
      });
    }

    function applyCurrentSettings() {
      if (applying) return;

      applying = true;

      if (observer) {
        observer.disconnect();
      }

      try {
        const device = previewDevice || getDeviceType();

        restoreOriginalStyles();

        const deviceSettings = getDeviceSettings(
          currentSettings,
          device
        );

        trackSettingsElements(deviceSettings);

        applyDeviceSettings(currentSettings, device);
      } finally {
        applying = false;

        if (observer) {
          const root = document.getElementById("root");

          if (root) {
            observer.observe(root, {
              childList: true,
              subtree: true,
            });
          }
        }
      }
    }

    function handleEditorSettings(event) {
      const detail = event.detail;

      if (detail && detail.settings) {
        currentSettings = detail.settings;
        previewDevice = detail.previewDevice || null;
      } else {
        currentSettings = detail || {};
        previewDevice = null;
      }

      applyCurrentSettings();
    }

    observer = new MutationObserver(() => {
      if (!applying) {
        applyCurrentSettings();
      }
    });

    applyCurrentSettings();

    const root = document.getElementById("root");

    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
      });
    }

    window.addEventListener(
      "layout-editor-settings",
      handleEditorSettings
    );

    window.addEventListener("resize", applyCurrentSettings);

    window.addEventListener(
      "orientationchange",
      applyCurrentSettings
    );

    return () => {
      observer.disconnect();

      window.removeEventListener(
        "layout-editor-settings",
        handleEditorSettings
      );

      window.removeEventListener(
        "resize",
        applyCurrentSettings
      );

      window.removeEventListener(
        "orientationchange",
        applyCurrentSettings
      );

      restoreOriginalStyles();
    };
  }, []);

  return null;
}

export default LayoutStyleOverrides;

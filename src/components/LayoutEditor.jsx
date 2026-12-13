import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import portfolio from "../data/portfolio";
import { DEVICES, getDevice } from "../config/breakpoints";
import { buildLayoutCss } from "../layout/layoutCss";
import {
  getPageKey,
  isSameLayout,
  isValidValue,
  makeKey,
  normalizeLayout,
  parseKey,
} from "../layout/layoutSchema";
import {
  collectTextEntries,
  getActiveDevice,
  startTextSync,
} from "../layout/textSync";

import PropertyPanel from "./layout-editor/PropertyPanel";
import {
  createSelector,
  describeElement,
  getElementKind,
  readComputed,
  readTranslate,
} from "./layout-editor/selectors";

import "../styles/layout-editor.css";

const MAIN_ROUTES = [
  { label: "Home", path: "/" },
  { label: "Portfolio", path: "/portfolio" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const GALLERY_ROUTES = portfolio.flatMap((company) =>
  company.categories.flatMap((category) =>
    category.subcategories.map((subcategory) => ({
      label: `${company.name} · ${subcategory.label}`,
      path: `/portfolio/${company.slug}/${category.id}/${subcategory.id}`,
    }))
  )
);

const FRAME_STYLE = `
  [data-le-hover] { outline: 1px dashed #00cc00 !important; outline-offset: 2px !important; }
  [data-le-selected] { outline: 2px solid #00cc00 !important; outline-offset: 3px !important; }
  [data-le-moving] { cursor: grabbing !important; user-select: none !important; }
`;

const MAX_HISTORY = 50;

function readFramePath(frameWindow) {
  const hash = frameWindow.location.hash.replace(/^#/, "");

  return hash.split("?")[0] || "/";
}

function isTypingTarget(target) {
  return Boolean(
    target &&
      target.tagName &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) &&
      target.type !== "color" &&
      target.type !== "range"
  );
}

function LayoutEditor() {
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [layout, setLayout] = useState(null);
  const [saved, setSaved] = useState(null);

  const [historySize, setHistorySize] = useState({ past: 0, future: 0 });

  const [device, setDevice] = useState("desktop");
  const [widths, setWidths] = useState(() =>
    Object.fromEntries(DEVICES.map((item) => [item.id, item.initial]))
  );
  const [widthText, setWidthText] = useState("");

  const [frameSrc, setFrameSrc] = useState("");
  const [frameDoc, setFrameDoc] = useState(null);
  const [route, setRoute] = useState("/");
  const [browseMode, setBrowseMode] = useState(false);

  const [selected, setSelected] = useState(null);
  const [computed, setComputed] = useState({});
  const [moveMode, setMoveMode] = useState(false);

  const [stage, setStage] = useState({ width: 900, height: 600 });
  const [status, setStatus] = useState("");

  const iframeRef = useRef(null);
  const stageRef = useRef(null);
  const fileInputRef = useRef(null);
  const resizeRef = useRef(null);

  const layoutRef = useRef(null);
  const pastRef = useRef([]);
  const futureRef = useRef([]);
  const deviceRef = useRef("desktop");
  const selectedRef = useRef(null);
  const browseRef = useRef(false);
  const lastEditRef = useRef({ key: null, time: 0 });
  const suppressClickRef = useRef(false);
  const selectElementRef = useRef(() => {});
  const actionsRef = useRef({});

  const deviceInfo = getDevice(device);
  const width = widths[device];

  const dirty = Boolean(saved && layout && !isSameLayout(saved, layout));

  const scale = Math.min(1, stage.width / width);
  const frameHeight = Math.max(320, Math.floor(stage.height / scale));

  /* =========================================
     HISTORY (disimpan di ref, tanpa efek samping di updater)
     ========================================= */

  const syncHistory = useCallback(() => {
    setHistorySize({
      past: pastRef.current.length,
      future: futureRef.current.length,
    });
  }, []);

  const commit = useCallback(
    (next, coalesceKey) => {
      const now = Date.now();
      const last = lastEditRef.current;

      const coalesce =
        coalesceKey && last.key === coalesceKey && now - last.time < 900;

      if (!coalesce) {
        pastRef.current = [
          ...pastRef.current.slice(-(MAX_HISTORY - 1)),
          layoutRef.current,
        ];
      }

      lastEditRef.current = { key: coalesceKey || null, time: now };

      futureRef.current = [];
      layoutRef.current = next;

      setLayout(next);
      syncHistory();
    },
    [syncHistory]
  );

  const applyProps = useCallback(
    (key, changes) => {
      const current = layoutRef.current;

      if (!current) return;

      const deviceId = deviceRef.current;
      const nextDevice = { ...current[deviceId] };
      const entry = { ...(nextDevice[key] || {}) };

      let touched = false;

      Object.entries(changes).forEach(([property, value]) => {
        if (value === "" || value === undefined || value === null) {
          if (property in entry) {
            delete entry[property];
            touched = true;
          }

          return;
        }

        if (!isValidValue(property, value)) return;

        entry[property] = value;
        touched = true;
      });

      if (!touched) return;

      // z-index hanya bekerja pada elemen yang berposisi.
      const sel = selectedRef.current;

      if (
        changes.zIndex &&
        entry.position === undefined &&
        sel &&
        sel.key === key
      ) {
        const position = sel.element.ownerDocument.defaultView
          .getComputedStyle(sel.element)
          .position;

        if (position === "static") entry.position = "relative";
      }

      if (Object.keys(entry).length) {
        nextDevice[key] = entry;
      } else {
        delete nextDevice[key];
      }

      commit(
        { ...current, [deviceId]: nextDevice },
        `${deviceId}|${key}|${Object.keys(changes).join(",")}`
      );
    },
    [commit]
  );

  const undo = useCallback(() => {
    if (!pastRef.current.length) return;

    const previous = pastRef.current[pastRef.current.length - 1];

    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current, layoutRef.current];

    layoutRef.current = previous;
    lastEditRef.current = { key: null, time: 0 };

    setLayout(previous);
    syncHistory();
  }, [syncHistory]);

  const redo = useCallback(() => {
    if (!futureRef.current.length) return;

    const next = futureRef.current[futureRef.current.length - 1];

    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current, layoutRef.current];

    layoutRef.current = next;
    lastEditRef.current = { key: null, time: 0 };

    setLayout(next);
    syncHistory();
  }, [syncHistory]);

  function resetHistory() {
    pastRef.current = [];
    futureRef.current = [];
    lastEditRef.current = { key: null, time: 0 };
    syncHistory();
  }

  /* =========================================
     OPEN / CLOSE / SAVE
     ========================================= */

  async function openEditor() {
    const path = location.pathname || "/";

    setIsOpen(true);
    setLoading(true);
    setStatus("");
    setRoute(path);
    setFrameSrc(
      `${window.location.origin}${window.location.pathname}?layout-frame=1#${path}`
    );

    try {
      const response = await fetch("/__layout-editor/load");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat layout.");
      }

      const normalized = normalizeLayout(result.data);

      layoutRef.current = normalized;
      setSaved(normalized);
      setLayout(normalized);
      resetHistory();
    } catch (error) {
      setStatus(error.message || "Gagal memuat layout.");
    }

    setLoading(false);
  }

  function closeEditor() {
    if (
      dirty &&
      !window.confirm("Ada perubahan yang belum disimpan. Tutup dan buang?")
    ) {
      return;
    }

    setIsOpen(false);
    setFrameDoc(null);
    setSelected(null);
    selectedRef.current = null;
    setMoveMode(false);
    setLayout(null);
    setSaved(null);
    layoutRef.current = null;
    resetHistory();
  }

  const save = useCallback(async () => {
    if (!layoutRef.current) return;

    try {
      setStatus("Menyimpan...");

      const response = await fetch("/__layout-editor/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(layoutRef.current),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan.");
      }

      layoutRef.current = result.layout;
      setLayout(result.layout);
      setSaved(result.layout);

      setStatus(
        result.backup
          ? `Tersimpan. Backup sebelumnya: ${result.backup}`
          : "Tersimpan."
      );
    } catch (error) {
      setStatus(error.message || "Terjadi kesalahan saat menyimpan.");
    }
  }, []);

  function discardChanges() {
    if (!dirty) return;

    if (!window.confirm("Buang semua perubahan yang belum disimpan?")) return;

    commit(saved);
    setStatus("Perubahan dibuang.");
  }

  function resetElement() {
    const sel = selectedRef.current;

    if (!sel) return;

    const current = layoutRef.current;
    const nextDevice = { ...current[device] };

    delete nextDevice[sel.key];

    commit({ ...current, [device]: nextDevice });
    setStatus("Elemen dikembalikan ke default untuk perangkat ini.");
  }

  function resetDevice() {
    if (
      !window.confirm(
        `Kembalikan SEMUA pengaturan ${deviceInfo.label} ke default? Perangkat lain tidak berubah.`
      )
    ) {
      return;
    }

    commit({ ...layoutRef.current, [device]: {} });
    setStatus(`${deviceInfo.label} direset. Perangkat lain tidak berubah.`);
  }

  function copyFromDesktop() {
    if (device === "desktop") return;

    if (
      !window.confirm(
        `Timpa pengaturan ${deviceInfo.label} dengan salinan Desktop?`
      )
    ) {
      return;
    }

    const copy = JSON.parse(JSON.stringify(layoutRef.current.desktop));

    commit({ ...layoutRef.current, [device]: copy });
    setStatus(`Pengaturan Desktop disalin ke ${deviceInfo.label}.`);
  }

  function exportLayout() {
    const blob = new Blob([JSON.stringify(layoutRef.current, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "itsamuro-layout.json";
    link.click();

    URL.revokeObjectURL(url);
  }

  function importLayout(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const next = normalizeLayout(JSON.parse(String(reader.result)));

        commit(next);
        setStatus("File diimpor sebagai perubahan yang belum disimpan.");
      } catch {
        setStatus("File JSON tidak valid.");
      }
    };

    reader.readAsText(file);
  }

  /* =========================================
     DEVICE & PREVIEW
     ========================================= */

  function changeDevice(id) {
    deviceRef.current = id;
    setDevice(id);
    setMoveMode(false);
  }

  const setDeviceWidth = useCallback((value) => {
    const info = getDevice(deviceRef.current);
    const clamped = Math.max(info.min, Math.min(info.max, Math.round(value)));

    setWidths((previous) => ({ ...previous, [info.id]: clamped }));
  }, []);

  useEffect(() => {
    setWidthText(String(width));
  }, [width, device]);

  function applyWidthText() {
    const number = parseInt(widthText, 10);

    if (Number.isFinite(number)) {
      setDeviceWidth(number);
    } else {
      setWidthText(String(width));
    }
  }

  function changeRoute(path) {
    const frameWindow = iframeRef.current?.contentWindow;

    setRoute(path);

    if (frameWindow) {
      frameWindow.location.hash = `#${path}`;
    }
  }

  function startResize(event) {
    event.currentTarget.setPointerCapture(event.pointerId);

    resizeRef.current = { startX: event.clientX, startWidth: width };
  }

  function moveResize(event) {
    const info = resizeRef.current;

    if (!info) return;

    setDeviceWidth(info.startWidth + (event.clientX - info.startX) / scale);
  }

  function endResize() {
    resizeRef.current = null;
  }

  function handleFrameLoad() {
    setFrameDoc(iframeRef.current?.contentDocument || null);
    setSelected(null);
    selectedRef.current = null;
  }

  /* =========================================
     PILIH ELEMEN
     ========================================= */

  const selectElement = useCallback((element) => {
    if (!element || element.nodeType !== 1) return;

    const doc = element.ownerDocument;
    const tag = element.tagName.toLowerCase();

    if (tag === "html" || tag === "body" || element.id === "root") return;

    doc
      .querySelectorAll("[data-le-selected]")
      .forEach((node) => node.removeAttribute("data-le-selected"));

    element.setAttribute("data-le-selected", "true");

    const selector = createSelector(element);

    const page = element.closest("header, footer")
      ? "all"
      : doc.documentElement.dataset.page || "home";

    const next = {
      element,
      selector,
      page,
      key: makeKey(page, selector),
      kind: getElementKind(element),
      label: describeElement(element),
    };

    selectedRef.current = next;
    setSelected(next);
    setMoveMode(false);
  }, []);

  function selectParent() {
    const parent = selectedRef.current?.element.parentElement;

    if (parent) selectElementRef.current(parent);
  }

  /* =========================================
     EFFECTS
     ========================================= */

  // Ref diperbarui setelah render agar handler selalu memakai versi terbaru.
  useEffect(() => {
    actionsRef.current = { applyProps, save, undo, redo };
    selectElementRef.current = selectElement;
  });

  useEffect(() => {
    browseRef.current = browseMode;
  }, [browseMode]);

  useEffect(() => {
    deviceRef.current = device;
  }, [device]);

  // Ukuran area preview.
  useEffect(() => {
    if (!isOpen || !stageRef.current) return undefined;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;

      if (rect) {
        setStage({ width: rect.width, height: Math.max(300, rect.height - 34) });
      }
    });

    observer.observe(stageRef.current);

    return () => observer.disconnect();
  }, [isOpen]);

  // CSS draft di dalam frame.
  useEffect(() => {
    if (!frameDoc || !layout) return;

    let tag = frameDoc.getElementById("layout-draft");

    if (!tag) {
      tag = frameDoc.createElement("style");
      tag.id = "layout-draft";
      frameDoc.head.appendChild(tag);
    }

    tag.textContent = buildLayoutCss(layout);
  }, [frameDoc, layout]);

  // Teks yang diubah: diterapkan langsung ke preview.
  useEffect(() => {
    if (!frameDoc || !layout) return undefined;

    return startTextSync(frameDoc, (frameWindow) =>
      collectTextEntries(
        layout,
        getActiveDevice(frameWindow),
        frameDoc.documentElement.dataset.page || "home"
      )
    );
  }, [frameDoc, layout]);

  // Gaya bantu (outline) di dalam frame.
  useEffect(() => {
    if (!frameDoc) return;

    if (!frameDoc.getElementById("layout-editor-frame")) {
      const tag = frameDoc.createElement("style");

      tag.id = "layout-editor-frame";
      tag.textContent = FRAME_STYLE;
      frameDoc.head.appendChild(tag);
    }
  }, [frameDoc]);

  // Pemilihan elemen, hover, dan perubahan rute di dalam frame.
  useEffect(() => {
    if (!frameDoc) return undefined;

    const frameWindow = frameDoc.defaultView;
    const frameHistory = frameWindow.history;

    const originalPush = frameHistory.pushState;
    const originalReplace = frameHistory.replaceState;

    let hovered = null;

    function targetOf(event) {
      let target = event.target;

      if (!target) return null;
      if (target.nodeType !== 1) target = target.parentElement;
      if (target && target.ownerSVGElement) target = target.ownerSVGElement;

      return target;
    }

    function onClick(event) {
      if (browseRef.current) return;

      event.preventDefault();
      event.stopPropagation();

      if (suppressClickRef.current) return;

      const target = targetOf(event);

      if (target) selectElementRef.current(target);
    }

    function onOver(event) {
      if (browseRef.current) return;

      const target = targetOf(event);

      if (hovered && hovered !== target) {
        hovered.removeAttribute("data-le-hover");
      }

      hovered = target;

      if (target && !target.hasAttribute("data-le-selected")) {
        target.setAttribute("data-le-hover", "true");
      }
    }

    function onLeave() {
      if (hovered) {
        hovered.removeAttribute("data-le-hover");
        hovered = null;
      }
    }

    function onRouteChange() {
      setSelected(null);
      selectedRef.current = null;
      setMoveMode(false);
      setRoute(readFramePath(frameWindow));
    }

    // HashRouter berpindah halaman lewat pushState, yang tidak memicu
    // hashchange. Bungkus agar perubahan rute selalu terdeteksi.
    frameHistory.pushState = function pushState(...args) {
      const result = originalPush.apply(this, args);

      onRouteChange();

      return result;
    };

    frameHistory.replaceState = function replaceState(...args) {
      const result = originalReplace.apply(this, args);

      onRouteChange();

      return result;
    };

    frameDoc.addEventListener("click", onClick, true);
    frameDoc.addEventListener("mouseover", onOver, true);
    frameDoc.documentElement.addEventListener("mouseleave", onLeave);
    frameWindow.addEventListener("hashchange", onRouteChange);
    frameWindow.addEventListener("popstate", onRouteChange);

    return () => {
      frameHistory.pushState = originalPush;
      frameHistory.replaceState = originalReplace;

      frameDoc.removeEventListener("click", onClick, true);
      frameDoc.removeEventListener("mouseover", onOver, true);
      frameDoc.documentElement.removeEventListener("mouseleave", onLeave);
      frameWindow.removeEventListener("hashchange", onRouteChange);
      frameWindow.removeEventListener("popstate", onRouteChange);
    };
  }, [frameDoc]);

  // Elemen terpilih yang diganti React: cari ulang lewat selector.
  useEffect(() => {
    if (!frameDoc || !selected) return undefined;

    let frame = 0;

    const observer = new MutationObserver(() => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;

        const current = selectedRef.current;

        if (!current || current.element.isConnected) return;

        const replacement = frameDoc.querySelector(current.selector);

        if (replacement) {
          selectElementRef.current(replacement);
        } else {
          selectedRef.current = null;
          setSelected(null);
        }
      });
    });

    observer.observe(frameDoc.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [frameDoc, selected]);

  // Nilai bawaan elemen terpilih (untuk placeholder dan nilai awal kontrol).
  useEffect(() => {
    if (!selected) {
      setComputed({});
      return undefined;
    }

    const frame = window.requestAnimationFrame(() => {
      if (selected.element.isConnected) {
        setComputed(readComputed(selected.element));
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [selected, layout, device, width]);

  // Drag move.
  useEffect(() => {
    if (!frameDoc || !moveMode || !selected) return undefined;

    const element = selected.element;
    let drag = null;

    function onDown(event) {
      if (event.button !== 0) return;
      if (!element.contains(event.target)) return;

      const base = readTranslate(element);

      drag = {
        startX: event.clientX,
        startY: event.clientY,
        baseX: base.x,
        baseY: base.y,
        x: base.x,
        y: base.y,
        moved: false,
      };

      element.setAttribute("data-le-moving", "true");
      event.preventDefault();
    }

    function onMove(event) {
      if (!drag) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;

      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;

      drag.x = Math.round(drag.baseX + dx);
      drag.y = Math.round(drag.baseY + dy);

      element.style.setProperty(
        "translate",
        `${drag.x}px ${drag.y}px`,
        "important"
      );
    }

    function onUp() {
      if (!drag) return;

      const finished = drag;

      drag = null;

      element.removeAttribute("data-le-moving");
      element.style.removeProperty("translate");

      if (finished.moved) {
        suppressClickRef.current = true;

        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);

        actionsRef.current.applyProps(selectedRef.current.key, {
          translateX: `${finished.x}px`,
          translateY: `${finished.y}px`,
        });
      }
    }

    frameDoc.addEventListener("pointerdown", onDown, true);
    frameDoc.addEventListener("pointermove", onMove);
    frameDoc.addEventListener("pointerup", onUp);
    frameDoc.addEventListener("pointercancel", onUp);

    return () => {
      frameDoc.removeEventListener("pointerdown", onDown, true);
      frameDoc.removeEventListener("pointermove", onMove);
      frameDoc.removeEventListener("pointerup", onUp);
      frameDoc.removeEventListener("pointercancel", onUp);

      element.removeAttribute("data-le-moving");
      element.style.removeProperty("translate");
    };
  }, [frameDoc, moveMode, selected]);

  // Pintasan keyboard: Ctrl+S, Ctrl+Z, Ctrl+Y.
  useEffect(() => {
    if (!isOpen) return undefined;

    function onKey(event) {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (isTypingTarget(event.target)) return;

      const key = event.key.toLowerCase();

      if (key === "s") {
        event.preventDefault();
        actionsRef.current.save();
      } else if (key === "z") {
        event.preventDefault();

        if (event.shiftKey) {
          actionsRef.current.redo();
        } else {
          actionsRef.current.undo();
        }
      } else if (key === "y") {
        event.preventDefault();
        actionsRef.current.redo();
      }
    }

    window.addEventListener("keydown", onKey);
    frameDoc?.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      frameDoc?.removeEventListener("keydown", onKey);
    };
  }, [isOpen, frameDoc]);

  /* =========================================
     RENDER
     ========================================= */

  if (!isOpen) {
    return (
      <button type="button" className="le-launch" onClick={openEditor}>
        <span className="le-launch-dot" />
        EDIT LAYOUT
      </button>
    );
  }

  const entry = selected && layout ? layout[device][selected.key] || {} : {};
  const savedEntry =
    selected && saved ? saved[device][selected.key] || {} : {};

  const pageKey = getPageKey(route);

  const hiddenItems = layout
    ? Object.entries(layout[device])
        .filter(([, value]) => value.hidden === true)
        .map(([key]) => ({ key, parsed: parseKey(key) }))
        .filter(
          ({ parsed }) =>
            parsed && (parsed.page === "all" || parsed.page === pageKey)
        )
        .map(({ key, parsed }) => ({
          key,
          label: parsed.selector.split(" > ").pop(),
        }))
    : [];

  return (
    <div className="le-shell" role="dialog" aria-label="Layout editor">
      <header className="le-toolbar">
        <div className="le-brand">
          <strong>LAYOUT EDITOR</strong>

          <span className={`le-badge ${dirty ? "is-dirty" : "is-saved"}`}>
            {dirty ? "● UNSAVED CHANGES" : "✓ SAVED"}
          </span>
        </div>

        <div className="le-devices" role="tablist" aria-label="Device">
          {DEVICES.map((item) => {
            const changed =
              saved && layout && !isSameLayout(saved[item.id], layout[item.id]);

            return (
              <button
                type="button"
                role="tab"
                aria-selected={device === item.id}
                key={item.id}
                className={device === item.id ? "is-active" : ""}
                onClick={() => changeDevice(item.id)}
              >
                {item.label.toUpperCase()}
                {changed && <i className="le-device-dot" />}
              </button>
            );
          })}
        </div>

        <div className="le-size">
          <input
            type="number"
            value={widthText}
            min={deviceInfo.min}
            max={deviceInfo.max}
            aria-label="Preview width"
            onChange={(event) => setWidthText(event.target.value)}
            onBlur={applyWidthText}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyWidthText();
            }}
          />

          <small>px</small>

          {deviceInfo.presets.map((preset) => (
            <button
              type="button"
              key={preset}
              className={width === preset ? "is-active" : ""}
              onClick={() => setDeviceWidth(preset)}
            >
              {preset}
            </button>
          ))}
        </div>

        <select
          className="le-route"
          value={route}
          aria-label="Page"
          onChange={(event) => changeRoute(event.target.value)}
        >
          {!MAIN_ROUTES.concat(GALLERY_ROUTES).some(
            (item) => item.path === route
          ) && <option value={route}>{route}</option>}

          <optgroup label="Pages">
            {MAIN_ROUTES.map((item) => (
              <option key={item.path} value={item.path}>
                {item.label}
              </option>
            ))}
          </optgroup>

          <optgroup label="Gallery">
            {GALLERY_ROUTES.map((item) => (
              <option key={item.path} value={item.path}>
                {item.label}
              </option>
            ))}
          </optgroup>
        </select>

        <button
          type="button"
          className={`le-tool ${browseMode ? "is-active" : ""}`}
          onClick={() => setBrowseMode((value) => !value)}
          title="Mode Browse: klik berfungsi normal (pindah tab, buka link)"
        >
          {browseMode ? "BROWSE: ON" : "BROWSE: OFF"}
        </button>

        <div className="le-actions">
          <button
            type="button"
            className="le-tool"
            onClick={undo}
            disabled={!historySize.past}
          >
            ↶ UNDO
          </button>

          <button
            type="button"
            className="le-tool"
            onClick={redo}
            disabled={!historySize.future}
          >
            ↷ REDO
          </button>

          <button
            type="button"
            className="le-tool"
            onClick={discardChanges}
            disabled={!dirty}
          >
            DISCARD
          </button>

          <button
            type="button"
            className="le-save"
            onClick={save}
            disabled={!dirty}
          >
            SAVE
          </button>

          <button type="button" className="le-tool" onClick={closeEditor}>
            CLOSE
          </button>
        </div>
      </header>

      <div className="le-stage" ref={stageRef}>
        {loading && <p className="le-message">Memuat layout...</p>}

        {!loading && !layout && (
          <p className="le-message">{status || "Layout belum dimuat."}</p>
        )}

        {layout && frameSrc && (
          <>
            <div
              className="le-frame-outer"
              style={{ width: width * scale, height: frameHeight * scale }}
            >
              <iframe
                ref={iframeRef}
                className="le-frame"
                title="Website preview"
                src={frameSrc}
                onLoad={handleFrameLoad}
                style={{
                  width,
                  height: frameHeight,
                  transform: `scale(${scale})`,
                }}
              />

              <div
                className="le-resize"
                title="Tarik untuk mengubah lebar"
                onPointerDown={startResize}
                onPointerMove={moveResize}
                onPointerUp={endResize}
                onPointerCancel={endResize}
              />
            </div>

            <p className="le-frame-caption">
              {deviceInfo.label.toUpperCase()} · {width}px ·{" "}
              {Math.round(scale * 100)}%
            </p>
          </>
        )}
      </div>

      <aside className="le-panel">
        {selected && layout ? (
          <PropertyPanel
            selection={selected}
            entry={entry}
            savedEntry={savedEntry}
            computed={computed}
            moveMode={moveMode}
            onToggleMove={() => setMoveMode((value) => !value)}
            onChange={(property, value) =>
              applyProps(selected.key, { [property]: value })
            }
            onResetElement={resetElement}
            onSelectParent={selectParent}
          />
        ) : (
          <div className="le-empty">
            <strong>Pilih elemen</strong>

            <p>
              Klik elemen di preview untuk mengeditnya. Perubahan hanya berlaku
              untuk <b>{deviceInfo.label.toUpperCase()}</b>. Perangkat lain tidak
              berubah.
            </p>

            <p>
              Ingin pindah tab atau membuka link? Aktifkan <b>BROWSE</b> di
              toolbar.
            </p>
          </div>
        )}

        <section className="le-section">
          <h3>Hidden ({hiddenItems.length})</h3>

          {hiddenItems.length === 0 ? (
            <p className="le-help">
              Tidak ada elemen tersembunyi di halaman ini.
            </p>
          ) : (
            hiddenItems.map((item) => (
              <div className="le-hidden-item" key={item.key}>
                <span title={item.key}>{item.label}</span>

                <button
                  type="button"
                  onClick={() => applyProps(item.key, { hidden: "" })}
                >
                  SHOW
                </button>
              </div>
            ))
          )}
        </section>

        <section className="le-section">
          <h3>{deviceInfo.label} settings</h3>

          <div className="le-actions-row">
            {device !== "desktop" && (
              <button
                type="button"
                className="le-small-button"
                onClick={copyFromDesktop}
              >
                COPY FROM DESKTOP
              </button>
            )}

            <button
              type="button"
              className="le-small-button"
              onClick={resetDevice}
            >
              RESET {deviceInfo.label.toUpperCase()}
            </button>

            <button
              type="button"
              className="le-small-button"
              onClick={exportLayout}
            >
              EXPORT JSON
            </button>

            <button
              type="button"
              className="le-small-button"
              onClick={() => fileInputRef.current?.click()}
            >
              IMPORT JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={importLayout}
            />
          </div>
        </section>

        {status && <p className="le-status">{status}</p>}

        <p className="le-note">
          Ctrl+S simpan · Ctrl+Z undo · Ctrl+Y redo. Setiap Save membuat backup
          di src/data/layout-backups.
        </p>
      </aside>
    </div>
  );
}

export default LayoutEditor;
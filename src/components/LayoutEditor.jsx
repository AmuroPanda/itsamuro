
import { useEffect, useRef, useState } from "react";
import initialSettings from "../data/layoutSettings.json";
import "../styles/layout-editor.css";

const fontOptions = [
  { label: "Space Grotesk", value: '"Space Grotesk", Arial, sans-serif' },
  { label: "DM Mono", value: '"DM Mono", monospace' },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Times New Roman", value: '"Times New Roman", serif' },
  { label: "Courier New", value: '"Courier New", monospace' },
  { label: "System UI", value: "system-ui, sans-serif" },
];

const styleProperties = [
  "fontSize", "fontFamily", "fontWeight", "lineHeight",
  "letterSpacing", "marginTop", "marginBottom", "marginLeft",
  "marginRight", "padding", "width", "height", "minWidth",
  "maxWidth", "minHeight", "maxHeight", "textAlign",
  "color", "backgroundColor",
];

function createSelector(element) {
  if (element.id) return `#${CSS.escape(element.id)}`;

  const parts = [];
  let current = element;

  while (
    current &&
    current !== document.body &&
    current !== document.documentElement
  ) {
    let part = current.tagName.toLowerCase();

    const classes = [...current.classList].filter(
      (name) => !name.startsWith("layout-editor")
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

function getTextNodes(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;

  while ((node = walker.nextNode())) nodes.push(node);
  return nodes;
}

function splitTextByWeights(text, nodes) {
  if (!nodes.length) return [];

  const contentIndexes = nodes
    .map((node, index) => ({
      index,
      weight: (node.textContent.match(/\S+/g) || []).length,
    }))
    .filter((item) => item.weight > 0);

  if (!contentIndexes.length) {
    return nodes.map((_, index) => (index === 0 ? text : ""));
  }

  const words = text.match(/\S+\s*/g) || [];
  const totalWeight = contentIndexes.reduce(
    (total, item) => total + item.weight,
    0
  );

  const result = nodes.map((node) =>
    /^\s*$/.test(node.textContent) ? node.textContent : ""
  );

  let wordIndex = 0;
  let accumulatedWeight = 0;

  contentIndexes.forEach((item, index) => {
    accumulatedWeight += item.weight;

    const targetIndex =
      index === contentIndexes.length - 1
        ? words.length
        : Math.round((accumulatedWeight / totalWeight) * words.length);

    result[item.index] = words.slice(wordIndex, targetIndex).join("");
    wordIndex = targetIndex;
  });

  return result;
}

function getComputedValues(element) {
  const style = window.getComputedStyle(element);

  return {
    fontSize: style.fontSize,
    fontFamily: style.fontFamily,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    marginTop: style.marginTop,
    marginBottom: style.marginBottom,
    marginLeft: style.marginLeft,
    marginRight: style.marginRight,
    padding: style.padding,
    width: style.width,
    height: style.height,
    minWidth: style.minWidth,
    maxWidth: style.maxWidth,
    minHeight: style.minHeight,
    maxHeight: style.maxHeight,
    textAlign: style.textAlign,
    color: style.color,
    backgroundColor: style.backgroundColor,
  };
}

function numericValue(value) {
  if (value === undefined || value === null) return "";
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : "";
}

function getElementLabel(selector) {
  try {
    const element = document.querySelector(selector);
    if (!element) return selector;

    const className =
      typeof element.className === "string"
        ? element.className.trim().split(/\s+/)[0]
        : "";

    return [
      element.tagName.toLowerCase(),
      element.id ? `#${element.id}` : "",
      className ? `.${className}` : "",
    ].join("");
  } catch {
    return selector;
  }
}

function LayoutEditor() {
  const [isOpen, setIsOpen] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState(null);
  const [selector, setSelector] = useState("");
  const [settings, setSettings] = useState(initialSettings);
  const [draft, setDraft] = useState({});
  const [computed, setComputed] = useState({});
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [status, setStatus] = useState("");
  const [widgetPosition, setWidgetPosition] = useState(null);
  const [toggleScale, setToggleScale] = useState(1);
  const [showHiddenList, setShowHiddenList] = useState(true);

  const panelRef = useRef(null);
  const dragRef = useRef(null);
  const widgetRef = useRef(null);

  const hiddenElements = Object.entries(settings).filter(
    ([, value]) => value?.hidden === true
  );

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("layout-editor-settings", { detail: settings })
    );
  }, [settings]);

  function updateSettings(nextSettings, message = "Perubahan belum disimpan.") {
    setUndoStack((previous) => [...previous, settings]);
    setRedoStack([]);
    setSettings(nextSettings);
    setDraft(selector ? nextSettings[selector] || {} : {});
    setStatus(message);
  }

  function updateStyle(property, value) {
    if (!selector) return;

    const nextDraft = { ...draft };

    if (value === "" || value === undefined) {
      delete nextDraft[property];
    } else {
      nextDraft[property] = value;
    }

    updateSettings({
      ...settings,
      [selector]: nextDraft,
    });
  }

  function updateText(value) {
    if (!selector || !selectedElement) return;

    const nodes = getTextNodes(selectedElement);
    const nextDraft = { ...draft, textContent: value };

    if (nodes.length) {
      nextDraft.textParts = splitTextByWeights(value, nodes);
    } else {
      delete nextDraft.textParts;
    }

    updateSettings({
      ...settings,
      [selector]: nextDraft,
    });
  }

  function selectElement(element) {
    if (!element || element.closest(".layout-editor-root")) return;

    const nextSelector = createSelector(element);

    selectedElement?.removeAttribute("data-layout-editor-selected");
    element.setAttribute("data-layout-editor-selected", "true");

    setSelectedElement(element);
    setSelector(nextSelector);
    setDraft(settings[nextSelector] || {});
    setComputed(getComputedValues(element));
    setStatus("Elemen berhasil dipilih.");
  }

  function restoreHiddenElement(hiddenSelector) {
    const nextSettings = { ...settings };
    const nextDraft = { ...nextSettings[hiddenSelector] };

    delete nextDraft.hidden;

    if (Object.keys(nextDraft).length) {
      nextSettings[hiddenSelector] = nextDraft;
    } else {
      delete nextSettings[hiddenSelector];
    }

    updateSettings(nextSettings, "Elemen berhasil ditampilkan kembali.");

    if (selector === hiddenSelector) {
      setDraft(nextDraft);
    }
  }

  function hideSelectedElement() {
    if (!selector) return;

    const nextDraft = { ...draft, hidden: true };

    updateSettings(
      { ...settings, [selector]: nextDraft },
      "Elemen disembunyikan. Perubahan belum disimpan."
    );

    setDraft(nextDraft);
    setStatus("Elemen disembunyikan. Gunakan daftar Hidden Elements untuk menampilkannya kembali.");
  }

  function showSelectedElement() {
    if (!selector) return;
    restoreHiddenElement(selector);
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleClick(event) {
      const target =
        event.target instanceof Element
          ? event.target
          : event.target?.parentElement;

      // Abaikan seluruh area Layout Editor, termasuk tombol CLOSE EDITOR.
      if (!target || target.closest(".layout-editor-root")) return;

      let element = target;

      if (element instanceof SVGElement) {
        element = element.parentElement;
      }

      if (
        !element ||
        element === document.body ||
        element === document.documentElement
      ) return;

      event.preventDefault();
      event.stopPropagation();
      selectElement(element);
    }

    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [isOpen, selectedElement, settings]);

  // Flow Move: perpindahan disimpan sebagai margin agar mengikuti alur dokumen.
  useEffect(() => {
    if (!moveMode || !selectedElement || !isOpen) return;

    function handlePointerDown(event) {
      if (panelRef.current?.contains(event.target)) return;
      if (event.button !== 0) return;

      const target =
        event.target instanceof Element
          ? event.target
          : event.target?.parentElement;

      if (!target || !selectedElement.contains(target)) return;

      const translateValues =
        (selectedElement.style.translate || "0px 0px").match(
          /-?\d+(?:\.\d+)?/g
        ) || [];

      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        baseX: Number(translateValues[0]) || 0,
        baseY: Number(translateValues[1]) || 0,
        currentX: Number(translateValues[0]) || 0,
        currentY: Number(translateValues[1]) || 0,
        moved: false,
        originalTranslate: selectedElement.style.translate,
      };

      selectedElement.setAttribute("data-layout-editor-moving", "true");
      event.preventDefault();
    }

    function handlePointerMove(event) {
      if (!dragRef.current) return;

      const drag = dragRef.current;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;

      if (Math.abs(deltaX) + Math.abs(deltaY) > 3) {
        drag.moved = true;
      }

      drag.currentX = drag.baseX + deltaX;
      drag.currentY = drag.baseY + deltaY;

      selectedElement.style.translate =
        `${drag.currentX}px ${drag.currentY}px`;
    }

    function handlePointerUp() {
      if (!dragRef.current) return;

      const drag = dragRef.current;
      dragRef.current = null;

      selectedElement.removeAttribute("data-layout-editor-moving");

      if (!drag.moved) {
        selectedElement.style.translate = drag.originalTranslate || "";
        return;
      }

      const currentStyle = window.getComputedStyle(selectedElement);
      const marginTop = parseFloat(currentStyle.marginTop) || 0;
      const marginLeft = parseFloat(currentStyle.marginLeft) || 0;

      const nextMarginTop = marginTop + drag.currentY;
      const nextMarginLeft = marginLeft + drag.currentX;

      selectedElement.style.translate = "";

      const nextDraft = {
        ...draft,
        marginTop: `${nextMarginTop}px`,
        marginLeft: `${nextMarginLeft}px`,
      };

      delete nextDraft.translateX;
      delete nextDraft.translateY;

      setUndoStack((previous) => [...previous, settings]);
      setRedoStack([]);
      setDraft(nextDraft);
      setSettings((previous) => ({
        ...previous,
        [selector]: nextDraft,
      }));
      setComputed(getComputedValues(selectedElement));
      setStatus("Posisi elemen diperbarui. Simpan perubahan.");
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);

      if (dragRef.current) {
        selectedElement.style.translate =
          dragRef.current.originalTranslate || "";
      }

      selectedElement.removeAttribute("data-layout-editor-moving");
      dragRef.current = null;
    };
  }, [moveMode, selectedElement, selector, draft, settings, isOpen]);

  // Memindahkan seluruh widget dengan menarik header atau pegangan tombol.
  useEffect(() => {
    function handlePointerMove(event) {
      if (!widgetRef.current || !dragRef.current?.widget) return;

      const drag = dragRef.current;
      const x = Math.max(
        0,
        Math.min(window.innerWidth - 80, drag.left + event.clientX - drag.startX)
      );
      const y = Math.max(
        0,
        Math.min(window.innerHeight - 50, drag.top + event.clientY - drag.startY)
      );

      setWidgetPosition({ x, y });
    }

    function handlePointerUp() {
      if (dragRef.current?.widget) dragRef.current = null;
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  function startWidgetDrag(event) {
    if (event.button !== 0) return;
    if (event.target.closest("button:not(.layout-editor-drag-handle)")) return;

    const rect = widgetRef.current.getBoundingClientRect();

    dragRef.current = {
      widget: true,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
    };

    event.preventDefault();
  }

  function undo() {
    if (!undoStack.length) return;

    const previous = undoStack[undoStack.length - 1];

    setRedoStack((stack) => [...stack, settings]);
    setUndoStack((stack) => stack.slice(0, -1));
    setSettings(previous);
    setDraft(selector ? previous[selector] || {} : {});
    setStatus("Undo berhasil.");
  }

  function redo() {
    if (!redoStack.length) return;

    const next = redoStack[redoStack.length - 1];

    setUndoStack((stack) => [...stack, settings]);
    setRedoStack((stack) => stack.slice(0, -1));
    setSettings(next);
    setDraft(selector ? next[selector] || {} : {});
    setStatus("Redo berhasil.");
  }

  function resetSelected() {
    if (!selector) return;

    const next = { ...settings };
    delete next[selector];

    updateSettings(next, "Pengaturan elemen direset.");
    selectedElement?.removeAttribute("data-layout-editor-selected");
    setSelectedElement(null);
    setSelector("");
    setDraft({});
    setMoveMode(false);
  }

  function resetAll() {
    updateSettings({}, "Semua pengaturan direset.");
    selectedElement?.removeAttribute("data-layout-editor-selected");
    setSelectedElement(null);
    setSelector("");
    setDraft({});
    setMoveMode(false);
  }

  async function saveSettings() {
    try {
      setStatus("Menyimpan pengaturan...");

      const response = await fetch("/__layout-editor/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan.");
      }

      setStatus("Berhasil disimpan ke layoutSettings.json.");
    } catch (error) {
      setStatus(error.message || "Terjadi kesalahan saat menyimpan.");
    }
  }

  function closeEditor() {
    selectedElement?.removeAttribute("data-layout-editor-selected");
    setSelectedElement(null);
    setSelector("");
    setMoveMode(false);
    setIsOpen(false);
    setStatus("");
  }

  function numberField(label, property, unit = "px", step = "1") {
    const value = draft[property] ?? computed[property];

    return (
      <label className="layout-editor-field" key={property}>
        <span>{label}</span>
        <div className="layout-editor-input-wrap">
          <input
            type="number"
            step={step}
            value={numericValue(value)}
            onChange={(event) => {
              const inputValue = event.target.value;
              updateStyle(
                property,
                inputValue === "" ? "" : `${inputValue}${unit}`
              );
            }}
          />
          <small>{unit || "—"}</small>
        </div>
      </label>
    );
  }

  function textField(label, property, placeholder = "") {
    return (
      <label className="layout-editor-field" key={property}>
        <span>{label}</span>
        <input
          type="text"
          value={draft[property] ?? ""}
          placeholder={placeholder}
          onChange={(event) => updateStyle(property, event.target.value)}
        />
      </label>
    );
  }

  const currentText = selectedElement
    ? draft.textContent ??
      selectedElement.textContent.replace(/\s+/g, " ").trim()
    : "";

  const canEditText =
    selectedElement &&
    (getTextNodes(selectedElement).length > 0 ||
      selectedElement.children.length === 0);

  const widgetStyle = widgetPosition
    ? { left: `${widgetPosition.x}px`, top: `${widgetPosition.y}px`, right: "auto", bottom: "auto" }
    : {};

  const toggleStyle = {
    fontSize: `${11 * toggleScale}px`,
    minHeight: `${46 * toggleScale}px`,
    padding: `0 ${18 * toggleScale}px`,
  };

  return (
    <div
      className="layout-editor-root"
      ref={widgetRef}
      style={widgetStyle}
    >
      {!isOpen ? (
        <button
          type="button"
          className="layout-editor-toggle"
          style={toggleStyle}
          onPointerDown={startWidgetDrag}
          onClick={() => setIsOpen(true)}
        >
          <span className="layout-editor-indicator" />
          EDIT LAYOUT
          <span className="layout-editor-drag-handle" title="Tarik untuk memindahkan">↕</span>
        </button>
      ) : (
        <>
          <div className="layout-editor-panel" ref={panelRef}>
            <header
              className="layout-editor-header"
              onPointerDown={startWidgetDrag}
              title="Tarik header untuk memindahkan panel"
            >
              <div>
                <span className="layout-editor-eyebrow">ITSAMURO / DEVELOPMENT</span>
                <h2>Layout Editor</h2>
                <small className="layout-editor-drag-hint">DRAG HEADER TO MOVE</small>
              </div>
              <button
                type="button"
                className="layout-editor-close"
                onClick={closeEditor}
                aria-label="Close editor"
              >
                ×
              </button>
            </header>

            <p className="layout-editor-instruction">
              Klik elemen website untuk memilihnya.
            </p>

            <section className="layout-editor-selection">
              <span>SELECTED ELEMENT</span>
              <strong>
                {selectedElement ? selectedElement.tagName.toLowerCase() : "Belum ada elemen"}
              </strong>
              {selector && <code>{selector}</code>}
            </section>

            {selectedElement && (
              <>
                <section className="layout-editor-section">
                  <h3>Element Visibility</h3>
                  <button
                    type="button"
                    className={`layout-editor-visibility-button ${
                      draft.hidden ? "is-hidden" : ""
                    }`}
                    onClick={draft.hidden ? showSelectedElement : hideSelectedElement}
                  >
                    {draft.hidden ? "SHOW ELEMENT" : "HIDE ELEMENT"}
                  </button>
                  <p className="layout-editor-help">
                    Elemen disembunyikan tanpa menghapus kode. Elemen lain akan menyesuaikan ruangnya.
                  </p>
                </section>

                {canEditText && (
                  <section className="layout-editor-section">
                    <h3>Text Content</h3>
                    <label className="layout-editor-field layout-editor-field-column">
                      <span>Isi teks lengkap</span>
                      <textarea
                        rows="4"
                        value={currentText}
                        onChange={(event) => updateText(event.target.value)}
                      />
                    </label>
                    <p className="layout-editor-help">
                      Teks dalam elemen yang memiliki format bertingkat akan diedit sebagai satu kesatuan.
                    </p>
                  </section>
                )}

                <section className="layout-editor-section">
                  <h3>Typography</h3>

                  <label className="layout-editor-field">
                    <span>Font family</span>
                    <select
                      value={draft.fontFamily || ""}
                      onChange={(event) => updateStyle("fontFamily", event.target.value)}
                    >
                      <option value="">Default</option>
                      {fontOptions.map((font) => (
                        <option key={font.label} value={font.value}>{font.label}</option>
                      ))}
                    </select>
                  </label>

                  <label className="layout-editor-field">
                    <span>Font weight</span>
                    <select
                      value={draft.fontWeight || ""}
                      onChange={(event) => updateStyle("fontWeight", event.target.value)}
                    >
                      <option value="">Default</option>
                      <option value="300">Light</option>
                      <option value="400">Regular</option>
                      <option value="500">Medium</option>
                      <option value="600">Semi Bold</option>
                      <option value="700">Bold</option>
                      <option value="800">Extra Bold</option>
                    </select>
                  </label>

                  {numberField("Font size", "fontSize")}
                  {numberField("Line height", "lineHeight", "", "0.05")}
                  {numberField("Letter spacing", "letterSpacing", "px", "0.1")}

                  <label className="layout-editor-field">
                    <span>Text alignment</span>
                    <select
                      value={draft.textAlign || ""}
                      onChange={(event) => updateStyle("textAlign", event.target.value)}
                    >
                      <option value="">Default</option>
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                      <option value="justify">Justify</option>
                    </select>
                  </label>
                </section>

                <section className="layout-editor-section">
                  <h3>Position & Size</h3>
                  <button
                    type="button"
                    className={`layout-editor-move-button ${moveMode ? "active" : ""}`}
                    onClick={() => setMoveMode((value) => !value)}
                  >
                    {moveMode ? "FLOW MOVE: ON" : "FLOW MOVE: OFF"}
                  </button>
                  <p className="layout-editor-help">
                    Aktifkan Flow Move, lalu tarik elemen yang dipilih. Perubahan posisi disimpan melalui margin.
                  </p>
                  {numberField("Width", "width")}
                  {numberField("Height", "height")}
                  {numberField("Min width", "minWidth")}
                  {numberField("Max width", "maxWidth")}
                  {numberField("Min height", "minHeight")}
                  {numberField("Max height", "maxHeight")}
                </section>

                <section className="layout-editor-section">
                  <h3>Spacing</h3>
                  {numberField("Margin top", "marginTop")}
                  {numberField("Margin bottom", "marginBottom")}
                  {numberField("Margin left", "marginLeft")}
                  {numberField("Margin right", "marginRight")}
                  {numberField("Padding", "padding")}
                </section>

                <section className="layout-editor-section">
                  <h3>Appearance</h3>
                  {textField("Text color", "color", "#111111")}
                  {textField("Background", "backgroundColor", "#00ff00")}
                </section>

                <div className="layout-editor-actions">
                  <button type="button" onClick={resetSelected}>Reset element</button>
                  <button type="button" onClick={resetAll}>Reset all</button>
                </div>
              </>
            )}

            <section className="layout-editor-section">
              <button
                type="button"
                className="layout-editor-list-toggle"
                onClick={() => setShowHiddenList((value) => !value)}
              >
                HIDDEN ELEMENTS ({hiddenElements.length})
                <span>{showHiddenList ? "−" : "+"}</span>
              </button>

              {showHiddenList && (
                <div className="layout-editor-hidden-list">
                  {hiddenElements.length === 0 ? (
                    <p className="layout-editor-help">Belum ada elemen yang disembunyikan.</p>
                  ) : (
                    hiddenElements.map(([hiddenSelector]) => (
                      <div className="layout-editor-hidden-item" key={hiddenSelector}>
                        <span title={hiddenSelector}>{getElementLabel(hiddenSelector)}</span>
                        <button
                          type="button"
                          onClick={() => restoreHiddenElement(hiddenSelector)}
                        >
                          SHOW
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            <section className="layout-editor-section">
              <h3>Editor Size</h3>
              <div className="layout-editor-size-controls">
                <button
                  type="button"
                  onClick={() => setToggleScale((value) => Math.max(0.7, +(value - 0.1).toFixed(1)))}
                >
                  A− Smaller
                </button>
                <span>{Math.round(toggleScale * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setToggleScale((value) => Math.min(1.8, +(value + 0.1).toFixed(1)))}
                >
                  A+ Larger
                </button>
                <button type="button" onClick={() => setToggleScale(1)}>Reset</button>
              </div>
              <p className="layout-editor-help">
                Ukuran tombol EDIT LAYOUT dapat diubah. Panel juga bisa diperbesar dari sudut kanan bawah.
              </p>
            </section>

            <div className="layout-editor-history">
              <button type="button" onClick={undo} disabled={!undoStack.length}>↶ Undo</button>
              <button type="button" onClick={redo} disabled={!redoStack.length}>↷ Redo</button>
            </div>

            <button type="button" className="layout-editor-save" onClick={saveSettings}>
              SAVE CHANGES
            </button>

            {status && <p className="layout-editor-status">{status}</p>}

            <p className="layout-editor-note">
              Perubahan desain dan visibilitas disimpan ke layoutSettings.json.
            </p>
          </div>

          <button
            type="button"
            className="layout-editor-toggle is-active"
            style={toggleStyle}
            onPointerDown={startWidgetDrag}
            onClick={closeEditor}
          >
            CLOSE EDITOR
            <span className="layout-editor-drag-handle" title="Tarik untuk memindahkan">↕</span>
          </button>
        </>
      )}
    </div>
  );
}

export default LayoutEditor;

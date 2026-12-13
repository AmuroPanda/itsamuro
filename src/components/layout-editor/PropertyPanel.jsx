import { useState } from "react";

import { SHADOWS } from "../../layout/layoutSchema";
import { getCurrentText, getTextNode } from "../../layout/textSync";
import { ColorField, NumberField, SelectField } from "./controls";

const FONT_OPTIONS = [
  { value: '"Space Grotesk", Arial, sans-serif', label: "Space Grotesk" },
  { value: '"DM Mono", monospace', label: "DM Mono" },
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: '"Times New Roman", serif', label: "Times New Roman" },
  { value: '"Courier New", monospace', label: "Courier New" },
  { value: "system-ui, sans-serif", label: "System UI" },
];

const WEIGHT_OPTIONS = [
  { value: "300", label: "Light" },
  { value: "400", label: "Regular" },
  { value: "500", label: "Medium" },
  { value: "600", label: "Semi Bold" },
  { value: "700", label: "Bold" },
  { value: "800", label: "Extra Bold" },
];

const TEXT_ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
  { value: "justify", label: "Justify" },
];

const JUSTIFY_OPTIONS = [
  { value: "flex-start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "flex-end", label: "End" },
  { value: "space-between", label: "Space between" },
  { value: "space-around", label: "Space around" },
  { value: "space-evenly", label: "Space evenly" },
];

const ALIGN_ITEMS_OPTIONS = [
  { value: "flex-start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "flex-end", label: "End" },
  { value: "stretch", label: "Stretch" },
  { value: "baseline", label: "Baseline" },
];

const OBJECT_FIT_OPTIONS = [
  { value: "cover", label: "Cover" },
  { value: "contain", label: "Contain" },
  { value: "fill", label: "Fill" },
];

const SHADOW_OPTIONS = SHADOWS.map((shadow) => ({
  value: shadow.value,
  label: shadow.label,
}));

const TEXTAREA_STYLE = {
  width: "100%",
  minHeight: 88,
  padding: 8,
  border: "1px solid #bbb",
  borderRadius: 0,
  background: "#fff",
  color: "#111",
  font: "inherit",
  lineHeight: 1.5,
  resize: "vertical",
};

function Section({ title, children }) {
  return (
    <section className="le-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

// Teks yang berdiri sendiri bisa diganti. Teks kosong tidak diterapkan
// sampai kolom ditinggalkan; saat itu teks kembali ke aslinya.
function TextSection({ selection, entry, onChange }) {
  const [draft, setDraft] = useState(null);

  const element = selection.element;
  const editable = Boolean(getTextNode(element));

  if (!editable) {
    if (selection.kind !== "text" || !element.textContent.trim()) return null;

    return (
      <Section title="Text content">
        <p className="le-help">
          Teks elemen ini tersusun dari beberapa bagian (misalnya judul yang
          dipecah per huruf), jadi diubah lewat kode. Pilih elemen teks
          tunggal untuk mengubah isinya di sini.
        </p>
      </Section>
    );
  }

  const shown = draft ?? entry.text ?? getCurrentText(element);

  function handleChange(event) {
    const value = event.target.value;

    setDraft(value);

    if (value.trim() !== "") onChange("text", value);
  }

  function handleBlur() {
    if (draft !== null && draft.trim() === "") onChange("text", "");

    setDraft(null);
  }

  return (
    <Section title="Text content">
      <textarea
        style={TEXTAREA_STYLE}
        value={shown}
        aria-label="Isi teks"
        onChange={handleChange}
        onBlur={handleBlur}
      />

      <div className="le-actions-row">
        <button
          type="button"
          className="le-small-button"
          disabled={entry.text === undefined}
          onClick={() => {
            setDraft(null);
            onChange("text", "");
          }}
        >
          RESTORE ORIGINAL TEXT
        </button>
      </div>

      <p className="le-help">
        Berlaku untuk perangkat yang sedang dipilih. Untuk menghilangkan teks,
        gunakan HIDE ELEMENT.
      </p>
    </Section>
  );
}

function PropertyPanel({
  selection,
  entry,
  savedEntry,
  computed,
  moveMode,
  onToggleMove,
  onChange,
  onResetElement,
  onSelectParent,
}) {
  const ctx = { entry, savedEntry, computed, onChange };

  const isText = selection.kind === "text";
  const isMedia = selection.kind === "media";
  const isFlexible = /flex|grid/.test(computed.display || "");
  const hasObjectFit = /^(img|video)/.test(selection.label);

  return (
    <>
      <div className="le-selection">
        <span className="le-eyebrow">SELECTED / {selection.kind.toUpperCase()}</span>

        <strong>{selection.label}</strong>

        <code title={selection.selector}>{selection.selector}</code>

        <button type="button" className="le-small-button" onClick={onSelectParent}>
          ↑ SELECT PARENT
        </button>
      </div>

      <Section title="Visibility">
        <button
          type="button"
          className={`le-wide-button ${entry.hidden ? "is-green" : "is-red"}`}
          onClick={() => onChange("hidden", entry.hidden ? "" : true)}
        >
          {entry.hidden ? "SHOW ELEMENT" : "HIDE ELEMENT"}
        </button>
      </Section>

      {isText && (
        <TextSection
          key={selection.key}
          selection={selection}
          entry={entry}
          onChange={onChange}
        />
      )}

      {isText && (
        <Section title="Typography">
          <SelectField prop="fontFamily" label="Font family" ctx={ctx} options={FONT_OPTIONS} />
          <NumberField prop="fontSize" label="Font size" ctx={ctx} min={1} />
          <SelectField prop="fontWeight" label="Font weight" ctx={ctx} options={WEIGHT_OPTIONS} />
          <NumberField prop="lineHeight" label="Line height" ctx={ctx} unit="" step={0.05} min={0} />
          <NumberField prop="letterSpacing" label="Letter spacing" ctx={ctx} step={0.1} />
          <SelectField prop="textAlign" label="Text align" ctx={ctx} options={TEXT_ALIGN_OPTIONS} />
          <ColorField prop="color" label="Text color" ctx={ctx} />
        </Section>
      )}

      <Section title="Position & Size">
        <button
          type="button"
          className={`le-wide-button ${moveMode ? "is-active" : ""}`}
          onClick={onToggleMove}
        >
          {moveMode ? "DRAG MOVE: ON" : "DRAG MOVE: OFF"}
        </button>

        <NumberField prop="translateX" label="Position X" ctx={ctx} />
        <NumberField prop="translateY" label="Position Y" ctx={ctx} />
        <NumberField prop="width" label="Width" ctx={ctx} min={0} />
        <NumberField prop="height" label="Height" ctx={ctx} min={0} />
        <NumberField prop="maxWidth" label="Max width" ctx={ctx} min={0} />
        <NumberField prop="rotate" label="Rotation" ctx={ctx} unit="deg" />
        <NumberField prop="zIndex" label="Layer (z-index)" ctx={ctx} unit="" />
      </Section>

      <Section title="Spacing">
        <NumberField prop="marginTop" label="Margin top" ctx={ctx} />
        <NumberField prop="marginRight" label="Margin right" ctx={ctx} />
        <NumberField prop="marginBottom" label="Margin bottom" ctx={ctx} />
        <NumberField prop="marginLeft" label="Margin left" ctx={ctx} />
        <NumberField prop="padding" label="Padding" ctx={ctx} min={0} />
      </Section>

      {isFlexible && (
        <Section title="Alignment & Gap">
          <SelectField prop="justifyContent" label="Justify" ctx={ctx} options={JUSTIFY_OPTIONS} />
          <SelectField prop="alignItems" label="Align items" ctx={ctx} options={ALIGN_ITEMS_OPTIONS} />
          <NumberField prop="gap" label="Gap" ctx={ctx} min={0} />
        </Section>
      )}

      <Section title="Appearance">
        {!isMedia && (
          <ColorField prop="backgroundColor" label="Background" ctx={ctx} />
        )}

        {hasObjectFit && (
          <SelectField prop="objectFit" label="Object fit" ctx={ctx} options={OBJECT_FIT_OPTIONS} />
        )}

        <NumberField prop="borderWidth" label="Border width" ctx={ctx} min={0} />
        <ColorField prop="borderColor" label="Border color" ctx={ctx} />
        <NumberField prop="borderRadius" label="Border radius" ctx={ctx} min={0} />
        <NumberField prop="opacity" label="Opacity" ctx={ctx} unit="" step={0.05} min={0} max={1} />
        <SelectField prop="boxShadow" label="Shadow" ctx={ctx} options={SHADOW_OPTIONS} />
      </Section>

      <div className="le-actions-row">
        <button type="button" className="le-small-button" onClick={onResetElement}>
          RESET ELEMENT (THIS DEVICE)
        </button>
      </div>
    </>
  );
}

export default PropertyPanel;
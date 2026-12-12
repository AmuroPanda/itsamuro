import { useState } from "react";

const round = (number) => Math.round(number * 100) / 100;

export function toHex(value) {
  if (!value) return "";

  if (value.startsWith("#")) {
    if (value.length === 4) {
      return `#${[1, 2, 3].map((index) => value[index] + value[index]).join("")}`;
    }

    return value.slice(0, 7);
  }

  const match = value.match(/rgba?\(([^)]+)\)/);

  if (!match) return "";

  const parts = match[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number);

  if (parts.length >= 4 && parts[3] === 0) return "";

  return `#${parts
    .slice(0, 3)
    .map((channel) =>
      Math.max(0, Math.min(255, Math.round(channel)))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

function Row({ label, isSet, isDirty, onReset, children }) {
  return (
    <div
      className={`le-field${isSet ? " is-set" : ""}${isDirty ? " is-dirty" : ""}`}
    >
      <span className="le-field-label">{label}</span>

      <div className="le-field-control">
        {children}

        {isSet ? (
          <button
            type="button"
            className="le-field-reset"
            onClick={onReset}
            title="Kembali ke default"
            aria-label={`Reset ${label}`}
          >
            ×
          </button>
        ) : (
          <span className="le-field-reset-space" />
        )}
      </div>
    </div>
  );
}

export function NumberField({
  prop,
  label,
  ctx,
  unit = "px",
  step = 1,
  min,
  max,
}) {
  const { entry, savedEntry, computed, onChange } = ctx;
  const [text, setText] = useState(null);

  const override = entry[prop];

  const source =
    override !== undefined ? parseFloat(override) : parseFloat(computed[prop]);

  const shown = Number.isFinite(source) ? String(round(source)) : "";

  function handleChange(event) {
    const raw = event.target.value;

    setText(raw);

    const number = parseFloat(raw);

    if (!Number.isFinite(number)) return;

    let next = number;

    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);

    onChange(prop, `${next}${unit}`);
  }

  return (
    <Row
      label={label}
      isSet={override !== undefined}
      isDirty={override !== savedEntry[prop]}
      onReset={() => onChange(prop, "")}
    >
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={text ?? shown}
        aria-label={label}
        onChange={handleChange}
        onBlur={() => setText(null)}
      />

      <small>{unit}</small>
    </Row>
  );
}

export function SelectField({ prop, label, ctx, options }) {
  const { entry, savedEntry, onChange } = ctx;

  const override = entry[prop];

  return (
    <Row
      label={label}
      isSet={override !== undefined}
      isDirty={override !== savedEntry[prop]}
      onReset={() => onChange(prop, "")}
    >
      <select
        value={override ?? ""}
        aria-label={label}
        onChange={(event) => onChange(prop, event.target.value)}
      >
        <option value="">Default</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Row>
  );
}

export function ColorField({ prop, label, ctx }) {
  const { entry, savedEntry, computed, onChange } = ctx;
  const [text, setText] = useState(null);

  const override = entry[prop];
  const hex = toHex(override ?? computed[prop]) || "#000000";

  function handleText(event) {
    const raw = event.target.value.trim();

    setText(event.target.value);

    // Hanya nilai yang valid yang diterapkan (ditolak diam-diam bila belum lengkap).
    if (raw !== "") onChange(prop, raw);
  }

  return (
    <Row
      label={label}
      isSet={override !== undefined}
      isDirty={override !== savedEntry[prop]}
      onReset={() => onChange(prop, "")}
    >
      <input
        type="color"
        className="le-color-swatch"
        value={hex}
        aria-label={`${label} picker`}
        onChange={(event) => onChange(prop, event.target.value)}
      />

      <input
        type="text"
        className="le-color-text"
        value={text ?? override ?? ""}
        placeholder={toHex(computed[prop]) || "default"}
        aria-label={label}
        onChange={handleText}
        onBlur={() => setText(null)}
      />
    </Row>
  );
}
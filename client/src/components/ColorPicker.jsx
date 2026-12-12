// Round colour swatches. The customer taps one and the car is painted in that colour.
export default function ColorPicker({ colors, value, onChange, label = "Body colour", size = "md", showName = true }) {
  const current = colors.find((c) => c.name === value) || colors[0];

  return (
    <div className={"swatches " + size} role="radiogroup" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={c.name === current.name}
          aria-label={c.name}
          title={c.name}
          className={"swatch" + (c.name === current.name ? " on" : "")}
          style={{ "--sw": c.hex }}
          onClick={() => onChange(c)}
        />
      ))}
      {showName ? <span className="swatch-name" aria-live="polite">{current.name}</span> : null}
    </div>
  );
}

// Technical specs under a car. Shows nothing for a car that has no specs saved.
const ROWS = [
  ["engine", "Engine"],
  ["power", "Power"],
  ["accel", "0–100 km/h"],
  ["gearbox", "Gearbox"],
  ["drive", "Drive"],
  ["fuel", "Fuel"],
  ["seats", "Seats"]
];

export default function Specs({ car, compact = false }) {
  const s = car && car.specs;
  if (!s) return null;
  return (
    <dl className={"specs" + (compact ? " compact" : "")} aria-label={"Specifications of " + car.name}>
      {ROWS.filter(([k]) => s[k] !== undefined && s[k] !== "").map(([k, label]) => (
        <div key={k}><dt>{label}</dt><dd>{s[k]}</dd></div>
      ))}
    </dl>
  );
}

export const SPECS_NOTE = "Specs are approximate and vary by version and year.";

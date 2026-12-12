// Colour helpers + which drawing (body shape) belongs to which car type.

export const DEFAULT_COLORS = [
  { name: "Pearl White", hex: "#eeeeea" },
  { name: "Onyx Black", hex: "#16171a" },
  { name: "Silver", hex: "#b9bec6" },
  { name: "Ruby Red", hex: "#c8102e" },
  { name: "Ocean Blue", hex: "#1f4fb0" }
];

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));

function rgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const toHex = (c) => "#" + c.map((v) => clamp(v).toString(16).padStart(2, "0")).join("");

// amount > 0 mixes with white, amount < 0 mixes with black
export function shade(hex, amount) {
  const t = amount < 0 ? 0 : 255;
  const a = Math.abs(amount);
  return toHex(rgb(hex).map((v) => v + (t - v) * a));
}

export function luminance(hex) {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export const colorsOf = (car) => (car && car.colors && car.colors.length ? car.colors : DEFAULT_COLORS);

// Car type (category name) -> body drawing
const KINDS = {
  suv: "suv",
  sedan: "sedan",
  hatchback: "hatch",
  coupe: "coupe",
  "classic coupe": "classic",
  electric: "ev",
  pickup: "pickup"
};

export const kindOf = (type) => KINDS[String(type || "").trim().toLowerCase()] || "sedan";

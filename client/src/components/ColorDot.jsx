// A small coloured dot with the colour name: shows the body colour the customer chose.
export default function ColorDot({ name, hex }) {
  if (!name) return null;
  return (
    <span className="colordot" title={"Colour: " + name}>
      <i style={{ background: hex || "#8a8f98" }} aria-hidden="true" />
      {name}
    </span>
  );
}

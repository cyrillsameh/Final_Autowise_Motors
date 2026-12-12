import { useState } from "react";
import { money } from "../api.js";
import { colorsOf } from "../colors.js";
import CarPhoto from "./CarPhoto.jsx";
import Specs from "./Specs.jsx";
import ColorPicker from "./ColorPicker.jsx";

export default function CarCard({ car, isAdmin, onAction, onDelete, color, onColor }) {
  const colors = colorsOf(car);
  const [own, setOwn] = useState(colors[0].name);
  const name = color || own;
  const current = colors.find((c) => c.name === name) || colors[0];
  const pick = (c) => { setOwn(c.name); if (onColor) onColor(car, c); };
  const go = (mode) => onAction(mode, { ...car, color: current.name });

  return (
    <article className="car">
      <div className="pic">
        {car.sold ? <span className="soldtag">Sold</span> : car.reserved ? <span className="soldtag reserved">Reserved</span> : null}
        <CarPhoto car={car} title={car.name} />
      </div>
      <div className="body">
        <span className="meta kind">{car.type}</span>
        <h3>{car.name}</h3>
        <ColorPicker colors={colors} value={current.name} onChange={pick} size="sm" label={"Colour of " + car.name} />
        <Specs car={car} compact />
        <span className="price">{money(car.price)}</span>
        <span className="meta">or {money(car.rent)} per day</span>
        <div className="row">
          <button type="button" className="btn small" disabled={car.sold || car.reserved} onClick={() => go("buy")} aria-label={"Buy " + car.name}>Buy</button>
          <button type="button" className="btn ghost small" disabled={car.sold || car.reserved} onClick={() => go("rent")} aria-label={"Rent " + car.name}>Rent</button>
          <button type="button" className="btn ghost small" disabled={car.sold || car.reserved} onClick={() => go("drive")} aria-label={"Test drive " + car.name}>Test drive</button>
        </div>
        {isAdmin ? <button type="button" className="linkbtn" onClick={() => onDelete(car)}>Delete car</button> : null}
      </div>
    </article>
  );
}

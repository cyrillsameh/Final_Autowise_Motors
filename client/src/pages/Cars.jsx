import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, money } from "../api.js";
import { colorsOf } from "../colors.js";
import { useAuth } from "../AuthContext.jsx";
import { useDebounced } from "../hooks.js";
import BookingModal from "../components/BookingModal.jsx";
import CarCard from "../components/CarCard.jsx";
import CarPhoto from "../components/CarPhoto.jsx";
import CarRender from "../components/CarRender.jsx";
import Specs, { SPECS_NOTE } from "../components/Specs.jsx";
import ColorPicker from "../components/ColorPicker.jsx";
import Field from "../components/Field.jsx";
import Icon from "../components/Icons.jsx";
import Pagination from "../components/Pagination.jsx";
import { Empty, ErrorBox, Loading } from "../components/State.jsx";
import { useToast } from "../components/Toast.jsx";

const LIMIT = 9;

export default function Cars() {
  const { user } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [types, setTypes] = useState([]);
  const [f, setF] = useState({ q: "", type: "", minPrice: "", maxPrice: "", sort: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [reload, setReload] = useState(0);
  const [all, setAll] = useState([]);          // every car, for the model strip and the showcase
  const [showId, setShowId] = useState(null);  // the car shown big in the showcase
  const [years, setYears] = useState(5);       // financing calculator
  const [choice, setChoice] = useState({});    // car id -> chosen colour name

  const q = useDebounced(f.q);
  const minPrice = useDebounced(f.minPrice, 500);
  const maxPrice = useDebounced(f.maxPrice, 500);

  // the assistant's "View <car>" buttons open this page as /?q=<car name>
  useEffect(() => {
    const q = params.get("q");
    if (q !== null) { setF((s) => ({ ...s, q })); setPage(1); }
  }, [params]);

  useEffect(() => { api("/categories").then(setTypes).catch(() => {}); }, [reload]);

  useEffect(() => {
    api("/cars?limit=100").then((d) => setAll(d.items)).catch(() => {});
  }, [reload]);

  const show = all.find((c) => c.id === showId) || all.find((c) => !c.sold && !c.reserved) || all[0];
  const showColors = show ? colorsOf(show) : [];
  const showColor = show ? showColors.find((c) => c.name === choice[show.id]) || showColors[0] : null;
  const colorOfCar = (car) => { const l = colorsOf(car); return l.find((c) => c.name === choice[car.id]) || l[0]; };
  const setColor = (car, c) => setChoice((m) => ({ ...m, [car.id]: c.name }));
  const open = (mode, car) => setModal({ mode, car: { ...car, color: colorOfCar(car).name } });

  useEffect(() => {
    const ctl = new AbortController();
    const p = new URLSearchParams({ page, limit: LIMIT });
    if (q.trim()) p.set("q", q.trim());
    if (f.type) p.set("type", f.type);
    if (minPrice) p.set("minPrice", minPrice);
    if (maxPrice) p.set("maxPrice", maxPrice);
    if (f.sort) p.set("sort", f.sort);

    setLoading(true);
    setError("");
    api("/cars?" + p, { signal: ctl.signal })
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setLoading(false); } });

    return () => ctl.abort();
  }, [page, q, f.type, minPrice, maxPrice, f.sort, reload]);

  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };

  const remove = useCallback(async (car) => {
    if (!window.confirm("Delete " + car.name + "?")) return;
    try {
      await api("/cars/" + car.id, { method: "DELETE" });
      toast("Car deleted");
      setReload((n) => n + 1);
    } catch (e) {
      toast(e.message, "error");
    }
  }, [toast]);

  return (
    <>
      <div className="hero">
        <div className="hero-text">
          {all.length ? <p className="hero-live"><i aria-hidden="true" /> {all.filter((c) => !c.sold).length} cars available now</p> : null}
          <h1>Freedom in<br />every kilometre</h1>
          <p className="lead">Buy, rent by the day or book a test drive. Find your car in seconds.</p>

          {/* shares the same filters as the list below, so typing here filters the list */}
          <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); const el = document.getElementById("cars"); if (el) el.scrollIntoView({ behavior: "smooth" }); }}>
            <label>Search
              <input type="search" placeholder="e.g. BMW, Tucson" value={f.q} onChange={set("q")} />
            </label>
            <label>Body type
              <select value={f.type} onChange={set("type")}>
                <option value="">All types</option>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Max price (EGP)
              <input type="number" min="0" placeholder="e.g. 1,500,000" value={f.maxPrice} onChange={set("maxPrice")} />
            </label>
            <button className="btn cta" type="submit">Search <Icon name="arrow" /></button>
          </form>

          <ul className="hero-facts">
            <li><b>30 min</b> test drive</li>
            <li>Financing <b>5 or 7</b> years</li>
            <li>Rent <b>7+ days</b>, 10% off</li>
          </ul>
        </div>
        <div className="hero-logo">
          <img src="/images/logo.png" alt="Autowise Motors: cars, service, trading, test drive" width="805" height="615" />
        </div>
      </div>

      {all.length ? (
        <>
          <section className="models" aria-labelledby="modelrange">
            <div className="models-head">
              <h2 id="modelrange">Model range</h2>
              <p>Pick a model, then choose its colour</p>
            </div>
            <div className="model-row" role="tablist" aria-label="Models">
              {all.map((c) => (
                <button key={c.id} type="button" role="tab" aria-selected={show && show.id === c.id} className={"model-tab" + (show && show.id === c.id ? " on" : "")} onClick={() => setShowId(c.id)}>
                  <CarPhoto car={c} title="" />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </section>

          {show ? (
            <section className="showcase" aria-labelledby="showname">
              <div className="show-info">
                <p className="eyebrow"><i aria-hidden="true" /> {show.type}</p>
                <h2 id="showname">{show.name}</h2>
                <p className="show-price">{money(show.price)} <span>or {money(show.rent)} per day</span></p>
                <div className="show-colors">
                  <span className="label">Body colour:</span>
                  <ColorPicker colors={showColors} value={showColor.name} onChange={(c) => setColor(show, c)} label={"Colour of " + show.name} />
                </div>
                <Specs car={show} />
                {show.specs ? <p className="specs-note">{SPECS_NOTE}</p> : null}
                <div className="row show-actions">
                  <button type="button" className="btn" disabled={show.sold || show.reserved} onClick={() => open("buy", show)}>Buy now</button>
                  <button type="button" className="btn ghost" disabled={show.sold || show.reserved} onClick={() => open("rent", show)}>Rent</button>
                  <button type="button" className="btn ghost" disabled={show.sold || show.reserved} onClick={() => open("drive", show)}>Test drive</button>
                </div>
                {show.sold ? <p className="notice small">This car has been sold.</p> : show.reserved ? <p className="notice small">This car is reserved while a purchase waits for approval.</p> : null}
              </div>
              <div className="show-stage">
                <span className="deal">Rent from {money(show.rent)} / day</span>
                <CarPhoto key={show.id} className="pop" car={show} title={show.name} />
              </div>
              <ul className="perks">
                <li><Icon name="seat" /><span><strong>Test drive</strong>30 minutes, five time slots a day</span></li>
                <li><Icon name="tag" /><span><strong>Rent 7+ days</strong>10% off the whole rental</span></li>
                <li><Icon name="bank" /><span><strong>Bank financing</strong>5 or 7 years, you choose</span></li>
                <li><Icon name="shield" /><span><strong>Safe booking</strong>No double booking, ever</span></li>
              </ul>
            </section>
          ) : null}

          {show ? (
            <div className="promos">
              <section className="promo-card drive" aria-labelledby="drivehead">
                <svg className="scene" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <defs>
                    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b2540" /><stop offset=".55" stopColor="#c9783f" /><stop offset="1" stopColor="#f0b25f" /></linearGradient>
                    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a2f" /><stop offset="1" stopColor="#0c0c0e" /></linearGradient>
                    <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff3cf" /><stop offset="1" stopColor="#ffd37a" stopOpacity="0" /></radialGradient>
                  </defs>
                  <rect width="900" height="520" fill="url(#sky)" />
                  <circle cx="250" cy="250" r="150" fill="url(#sun)" />
                  <path d="M0 330 L120 250 L210 300 L330 210 L460 310 L560 260 L700 330 L900 240 L900 520 L0 520 Z" fill="#3a2f45" opacity=".85" />
                  <path d="M0 390 L140 320 L260 380 L400 300 L540 380 L700 320 L900 390 L900 520 L0 520 Z" fill="#1d1a26" />
                  <path d="M0 520 L0 430 C200 400 400 430 520 460 C640 490 760 500 900 470 L900 520 Z" fill="url(#road)" />
                </svg>
                <div className="promo-photo"><CarPhoto car={show} title={show.name} /></div>
                <div className="promo-body">
                  <p className="eyebrow"><i aria-hidden="true" /> Test drive</p>
                  <h2 id="drivehead">How does the {show.name.split(" ")[0]} drive?</h2>
                  <span className="redline" aria-hidden="true" />
                  <p>Photos show the design. A drive helps you decide. Sit behind the wheel, feel the comfort and the control before you buy.</p>
                  <button type="button" className="btn cta" disabled={show.sold || show.reserved} onClick={() => open("drive", show)}>Book a test drive <Icon name="arrow" /></button>
                  <ul className="steps3">
                    <li><Icon name="wheel" /><span><strong>Get behind the wheel</strong>Check the seat, the view and the controls</span></li>
                    <li><Icon name="gauge" /><span><strong>Feel the car</strong>Test the acceleration, braking and handling</span></li>
                    <li><Icon name="cog" /><span><strong>Ask anything</strong>Our specialist explains every feature</span></li>
                  </ul>
                </div>
              </section>

              <section className="promo-card credit" aria-labelledby="credithead">
                <div className="promo-photo">
                  <div className="calc">
                    <div className="calc-top">
                      <span>Estimated monthly payment</span>
                      <div className="seg" role="group" aria-label="Payment period">
                        {[5, 7].map((y) => <button key={y} type="button" className={years === y ? "on" : ""} aria-pressed={years === y} onClick={() => setYears(y)}>{y} years</button>)}
                      </div>
                    </div>
                    <strong className="calc-big">{money(Math.round((show.price * 0.8) / (years * 12)))}<small> / month</small></strong>
                    <dl className="calc-rows">
                      <div><dt>{show.name}</dt><dd>{money(show.price)}</dd></div>
                      <div><dt>Down payment (20%)</dt><dd>{money(Math.round(show.price * 0.2))}</dd></div>
                      <div><dt>Financed over {years * 12} months</dt><dd>{money(Math.round(show.price * 0.8))}</dd></div>
                    </dl>
                    <p className="calc-note">Estimate only, before bank interest and fees.</p>
                  </div>
                </div>
                <div className="promo-body">
                  <p className="eyebrow"><i aria-hidden="true" /> Bank financing</p>
                  <h2 id="credithead">Drive it now, pay over 5 or 7 years</h2>
                  <span className="redline" aria-hidden="true" />
                  <ol className="numbered">
                    <li><b>01</b><span><strong>Pick the car and its colour</strong>Choose the exact paint you want.</span></li>
                    <li><b>02</b><span><strong>Send a purchase request</strong>Add your ID photo and the day you sign the paperwork.</span></li>
                    <li><b>03</b><span><strong>Follow the answer</strong>The admin approves it and you see it in My bookings.</span></li>
                  </ol>
                  <button type="button" className="btn" disabled={show.sold || show.reserved} onClick={() => open("buy", show)}>Start a purchase <Icon name="arrow" /></button>
                </div>
              </section>
            </div>
          ) : null}
        </>
      ) : null}

      <section className="page" id="cars">
        <h2>Cars for sale and rent</h2>
        <p className="sub">Search and filter, then buy, rent or test drive any car.</p>

        <form className="filterbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <Field label="Search" type="search" placeholder="e.g. BMW" value={f.q} onChange={set("q")} />
          <Field label="Body type" as="select" value={f.type} onChange={set("type")}>
            <option value="">All types</option>
            {types.map((t) => <option key={t}>{t}</option>)}
          </Field>
          <Field label="Min price (EGP)" type="number" min="0" value={f.minPrice} onChange={set("minPrice")} />
          <Field label="Max price (EGP)" type="number" min="0" value={f.maxPrice} onChange={set("maxPrice")} />
          <Field label="Sort by" as="select" value={f.sort} onChange={set("sort")}>
            <option value="">Default</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name">Name</option>
            <option value="newest">Newest</option>
          </Field>
        </form>

        {error ? <ErrorBox message={error} onRetry={() => setReload((n) => n + 1)} /> : null}
        {loading && !data ? <Loading label="Loading cars..." /> : null}
        {data && !error ? (
          <div aria-busy={loading}>
            {data.items.length ? (
              <div className="grid">
                {data.items.map((c) => <CarCard key={c.id} car={c} isAdmin={user.role === "admin"} onAction={(mode, car) => setModal({ mode, car })} onDelete={remove} color={choice[c.id]} onColor={setColor} />)}
              </div>
            ) : <Empty>No cars match your filters.</Empty>}
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </div>
        ) : null}
      </section>

      {modal ? <BookingModal mode={modal.mode} car={modal.car} onClose={() => setModal(null)} /> : null}
    </>
  );
}
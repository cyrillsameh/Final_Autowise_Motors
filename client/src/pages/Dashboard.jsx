import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { api, money } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import { ErrorBox, Loading } from "../components/State.jsx";

const SLICES = ["#ef2e45", "#a8a8b5", "#5b5b68", "#d9d9e0", "#8a1020"];
const num = (n) => Number(n).toLocaleString("en-US");
const short = (n) => Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const PILL = { pending: "p-w", confirmed: "p-ok", completed: "p-ok", rejected: "p-no", cancelled: "p-no" };

function change(cur, prev) {
  if (prev === undefined || !prev) return null;
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { pct, up: pct >= 0 };
}

function Bars({ rows, label }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar" key={r[label]}>
          <span title={r[label]}>{r[label]}</span>
          <div className="t"><i style={{ width: `${(r.count / max) * 100}%` }} /></div>
          <em>{r.count}</em>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState("");
  const [n, setN] = useState(0);

  useEffect(() => {
    setError("");
    api("/stats").then(setS).catch((e) => setError(e.message));
  }, [n]);

  if (error) return <section className="page"><ErrorBox message={error} onRetry={() => setN(n + 1)} /></section>;
  if (!s) return <section className="page"><Loading label="Loading dashboard..." /></section>;

  const t = s.totals;
  const m = s.monthly;
  const last = m[m.length - 1], before = m[m.length - 2];
  const rev = last && before ? change(last.revenue, before.revenue) : null;
  const bk = last && before ? change(last.count, before.count) : null;
  const total = s.byKind.reduce((a, k) => a + k.count, 0);

  return (
    <section className="page">
      <h2>Dashboard</h2>
      <p className="sub">Live numbers from every booking.</p>

      <div className="kpis">
        <div className="kpi">
          <div className="top">Revenue<span className="ic" aria-hidden="true">$</span></div>
          <strong title={money(t.revenue)}>{short(t.revenue)}</strong>
          <small>{rev ? <><b className={rev.up ? "" : "dn"}>{rev.up ? "▲" : "▼"} {Math.abs(rev.pct)}%</b> vs last month · </> : null}EGP</small>
        </div>
        <div className="kpi">
          <div className="top">Bookings<span className="ic" aria-hidden="true">✎</span></div>
          <strong>{num(t.bookings)}</strong>
          <small>{bk ? <><b className={bk.up ? "" : "dn"}>{bk.up ? "▲" : "▼"} {Math.abs(bk.pct)}%</b> vs last month</> : "All bookings and services"}</small>
        </div>
        <div className="kpi">
          <div className="top">Clients<span className="ic" aria-hidden="true">☺</span></div>
          <strong>{num(t.clients)}</strong>
          <small>{num(t.users)} accounts</small>
        </div>
        <div className="kpi">
          <div className="top">Cars in the catalogue<span className="ic" aria-hidden="true">◆</span></div>
          <strong>{num(t.cars)}</strong>
          <small>{s.carsByCategory.length} body types</small>
        </div>
      </div>

      {t.pendingPurchases ? (
        <div className="alert">
          <span><b>{num(t.pendingPurchases)}</b> purchase request{t.pendingPurchases === 1 ? " is" : "s are"} waiting for review</span>
          {user.role === "admin" ? <Link className="btn" to="/approvals">Review now</Link> : null}
        </div>
      ) : null}

      <div className="grid2">
        <div className="card">
          <h3>Revenue per month</h3>
          <p className="s">EGP, all bookings and services</p>
          {m.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={m} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef2e45" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#ef2e45" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#2a2a32" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="month" stroke="#9b9ba8" tickLine={false} axisLine={false} />
                <YAxis stroke="#9b9ba8" tickFormatter={short} width={48} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => money(v)} contentStyle={{ background: "#141418", border: "1px solid #2a2a32", borderRadius: 8 }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#ef2e45" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p className="muted">No data yet.</p>}
        </div>

        <div className="card">
          <h3>Bookings by type</h3>
          <p className="s">Share of all bookings</p>
          {s.byKind.length ? (
            <div className="donut">
              <div className="donut-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={s.byKind} dataKey="count" nameKey="kind" innerRadius="62%" outerRadius="100%" stroke="none">
                      {s.byKind.map((_, i) => <Cell key={i} fill={SLICES[i % SLICES.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#141418", border: "1px solid #2a2a32", borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-mid"><strong>{num(total)}</strong><span>bookings</span></div>
              </div>
              <ul className="legend">
                {s.byKind.map((k, i) => <li key={k.kind}><b><i style={{ background: SLICES[i % SLICES.length] }} />{k.kind}</b><span>{k.count}</span></li>)}
              </ul>
            </div>
          ) : <p className="muted">No data yet.</p>}
        </div>
      </div>

      <div className="grid2e">
        <div className="card">
          <h3>Most booked cars</h3>
          <p className="s">Top 5 by number of bookings</p>
          {s.topCars.length ? <Bars rows={s.topCars} label="car" /> : <p className="muted">No data yet.</p>}
        </div>
        <div className="card">
          <h3>Cars by body type</h3>
          <p className="s">Current catalogue</p>
          {s.carsByCategory.length ? <Bars rows={[...s.carsByCategory].sort((a, b) => b.count - a.count).slice(0, 6)} label="category" /> : <p className="muted">No data yet.</p>}
        </div>
      </div>

      <div className="card">
        <h3>Latest bookings</h3>
        <p className="s">Most recent activity</p>
        {s.latest && s.latest.length ? (
          <div className="scroll">
            <table className="lt">
              <thead><tr><th scope="col">Client</th><th scope="col">Car</th><th scope="col">Type</th><th scope="col">Date</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {s.latest.map((r, i) => (
                  <tr key={i}>
                    <td>{r.username || "-"}</td>
                    <td>{r.car}{r.color ? <span className="muted"> · <i className="dot" style={{ background: r.colorHex }} />{r.color}</span> : null}</td>
                    <td>{r.kind}</td>
                    <td>{r.date}</td>
                    <td><span className={`pill ${PILL[r.state] || "p-w"}`}>{r.state}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">No bookings yet.</p>}
      </div>

      <details className="panel datatable">
        <summary>Show the monthly numbers as a table</summary>
        <table>
          <caption className="sr-only">Revenue per month</caption>
          <thead><tr><th scope="col">Month</th><th scope="col" className="num">Bookings</th><th scope="col" className="num">Revenue</th></tr></thead>
          <tbody>{m.map((x) => <tr key={x.month}><td>{x.month}</td><td className="num">{x.count}</td><td className="num">{money(x.revenue)}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}
import { useEffect, useState } from "react";
import { imageUrl } from "../api.js";
import { WIKI } from "../carMeta.js";
import CarRender from "./CarRender.jsx";

// A real photo of the car. Order: the car's own photo file, then the model's photo from Wikipedia
// (looked up once, then remembered in this browser), and only if both fail the drawing.
const mem = new Map();

function remembered(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function remember(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* storage full or blocked: fine */ }
}

// Photo lookups are grouped: all titles asked for within a few milliseconds go to Wikipedia in ONE request
// (up to 50 titles), instead of one request per car. Photos are 640px wide, which is plenty for cards.
let queue = [];
let timer = null;

function flush() {
  const batch = queue.slice(0, 50);
  queue = queue.slice(50);
  timer = queue.length ? setTimeout(flush, 30) : null;

  const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=640&titles="
    + encodeURIComponent(batch.map((x) => x.title).join("|"));

  fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("lookup failed"))))
    .then((d) => {
      const q = d.query || {};
      const alias = {};   // the title we asked for -> the page title Wikipedia answered with
      (q.normalized || []).forEach((n) => { alias[n.from] = n.to; });
      (q.redirects || []).forEach((r) => { alias[r.from] = r.to; });
      const bySrc = {};
      Object.values(q.pages || {}).forEach((pg) => { if (pg.thumbnail && pg.thumbnail.source) bySrc[pg.title] = pg.thumbnail.source; });

      batch.forEach((x) => {
        let t = x.title;
        for (let i = 0; i < 3 && alias[t]; i++) t = alias[t];
        const src = bySrc[t];
        if (src) { remember(x.key, src); x.resolve(src); } else x.reject(new Error("no photo"));
      });
    })
    .catch((e) => batch.forEach((x) => x.reject(e)));
}

function wikiPhoto(title) {
  const key = "carphoto:v2:" + title;
  if (mem.has(key)) return mem.get(key);
  const saved = remembered(key);
  if (saved) { mem.set(key, Promise.resolve(saved)); return mem.get(key); }

  const pending = new Promise((resolve, reject) => {
    queue.push({ title, key, resolve, reject });
    if (!timer) timer = setTimeout(flush, 30);
  });
  mem.set(key, pending);
  pending.catch(() => mem.delete(key));
  return pending;
}

export default function CarPhoto({ car, className = "", title, fit = "cover" }) {
  const own = car && car.image ? imageUrl(car.image) : "";
  const [src, setSrc] = useState(own);
  const [failed, setFailed] = useState(false);
  const name = car ? car.name : "";

  useEffect(() => {
    let live = true;
    setFailed(false);
    if (own) { setSrc(own); return undefined; }
    setSrc("");
    wikiPhoto((car && WIKI[name]) || name)
      .then((s) => { if (live) setSrc(s); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [own, name]);

  if (failed) return <CarRender type={car && car.type} color="#8a8f98" title={title || name} className={className} />;
  if (!src) return <span className={"carphoto loading " + className} role="img" aria-label={title || name} />;
  return (
    <img
      className={"carphoto " + className}
      style={{ objectFit: fit }}
      src={src}
      alt={title || name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => { if (src === own) setSrc(""); else setFailed(true); }}
    />
  );
}

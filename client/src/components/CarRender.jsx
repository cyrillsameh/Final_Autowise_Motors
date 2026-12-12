import { useId } from "react";
import { kindOf, luminance, shade } from "../colors.js";

// A studio-style side view of a car, painted in any colour. One drawing per body type.
// All shapes face right and sit on a ground line at y = 304 (viewBox 800 x 340).

const GROUND = 304;

const SHAPES = {
  sedan: {
    R: 44, wheels: [205, 595], bottom: 276,
    body: "M84 276 L84 238 C84 222 92 214 108 210 L176 202 C205 199 232 196 262 188 C296 150 340 124 400 120 L468 120 C522 122 560 154 592 186 C640 192 700 198 730 210 C752 218 758 236 756 262 L756 276 Z",
    glass: "M276 184 C306 152 344 134 398 132 L462 132 C508 134 540 160 566 184 Z",
    pillars: [[410, 133, 404, 186]],
    doors: [[410, 186, 404, 272], [290, 190, 284, 268], [548, 190, 546, 258]],
    handles: [[436, 199], [326, 201]],
    mirror: [566, 187],
    head: "M716 212 C734 214 750 222 756 234 L722 232 Z",
    tail: "M86 224 L86 242 L114 238 L110 220 Z",
    intake: "M706 254 L754 250 L756 264 L712 268 Z"
  },
  suv: {
    R: 52, wheels: [220, 612], bottom: 274, clad: true,
    body: "M100 274 L98 196 C98 170 106 148 124 132 C134 122 146 106 170 104 L498 104 C540 106 570 134 600 176 C646 184 700 192 732 206 C752 216 758 238 756 264 L756 274 Z",
    glass: "M138 178 C142 156 152 138 170 120 L492 118 C524 120 550 150 574 178 Z",
    pillars: [[330, 119, 326, 178]],
    doors: [[330, 178, 326, 270], [452, 178, 456, 268], [574, 182, 574, 250]],
    handles: [[356, 194], [480, 194]],
    mirror: [580, 178],
    head: "M708 208 C730 210 748 218 756 232 L714 230 Z",
    tail: "M100 200 L100 236 L122 236 L122 204 Z",
    intake: "M702 256 L754 252 L756 266 L708 270 Z"
  },
  hatch: {
    R: 44, wheels: [190, 574], bottom: 277,
    body: "M104 277 L102 222 C102 208 108 200 122 196 L156 190 C184 148 214 122 258 120 L412 120 C478 122 530 152 570 186 C622 192 676 198 706 210 C728 218 734 238 732 262 L732 277 Z",
    glass: "M176 186 C198 156 222 134 260 132 L408 132 C462 134 508 162 536 186 Z",
    pillars: [[300, 133, 298, 186]],
    doors: [[300, 186, 296, 274], [536, 188, 534, 262]],
    handles: [[326, 200]],
    mirror: [546, 187],
    head: "M696 212 C716 214 730 222 732 236 L702 232 Z",
    tail: "M102 214 L104 244 L122 244 L122 216 Z",
    intake: "M686 258 L732 254 L732 268 L692 272 Z"
  },
  coupe: {
    R: 46, wheels: [205, 610], bottom: 274,
    body: "M84 274 L84 242 C84 226 96 218 114 214 L210 204 C250 198 280 184 310 164 C350 140 400 128 450 128 C500 130 540 150 576 182 C640 190 700 198 736 214 C756 224 760 244 758 264 L758 274 Z",
    glass: "M322 182 C356 152 398 141 442 141 C488 143 520 162 548 183 Z",
    pillars: [[430, 142, 424, 184]],
    doors: [[430, 184, 424, 270], [550, 188, 548, 256]],
    handles: [[466, 198]],
    mirror: [556, 184],
    head: "M718 214 C738 216 754 226 758 240 L722 234 Z",
    tail: "M86 228 L86 244 L120 238 L116 222 Z",
    intake: "M706 256 L756 252 L758 266 L712 270 Z"
  },
  classic: {
    R: 42, wheels: [200, 590], bottom: 278,
    body: "M92 278 L90 230 C90 218 96 212 108 210 L215 200 L262 192 L300 134 L330 128 L450 128 L520 132 C548 140 566 166 580 190 L700 198 C726 202 740 214 744 232 L744 262 L746 278 Z",
    glass: "M306 186 L330 140 L450 140 L512 142 C538 150 552 170 562 186 Z",
    pillars: [[400, 141, 396, 186]],
    doors: [[400, 186, 396, 274], [300, 190, 296, 268], [548, 190, 546, 262]],
    handles: [[426, 200], [328, 202]],
    mirror: [556, 188],
    head: "M704 206 L736 214 C742 220 744 228 744 236 L708 232 Z",
    tail: "M92 222 L92 240 L116 238 L112 216 Z",
    intake: "M696 256 L744 252 L744 268 L700 272 Z"
  },
  ev: {
    R: 45, wheels: [210, 596], bottom: 275,
    body: "M90 275 L88 236 C88 220 96 212 110 208 L190 196 C232 190 262 172 296 150 C336 126 392 116 446 118 C504 122 548 152 584 186 C636 192 692 196 728 206 C752 214 758 236 756 262 L756 275 Z",
    glass: "M296 182 C336 142 390 130 444 130 C490 132 524 160 552 184 Z",
    pillars: [[420, 131, 416, 184]],
    doors: [[420, 184, 416, 272], [300, 188, 296, 266], [552, 190, 550, 258]],
    handles: [[446, 198], [330, 198]],
    mirror: [560, 186],
    head: "M700 206 C726 206 746 216 756 232 L712 224 Z",
    tail: "M88 222 L88 240 L132 232 L128 214 Z",
    intake: "M712 258 L756 254 L756 268 L716 272 Z"
  },
  pickup: {
    R: 52, wheels: [205, 628], bottom: 274, clad: true,
    body: "M70 274 L70 176 L328 176 L338 122 C344 112 358 108 374 108 L482 108 C530 112 560 148 588 182 C640 188 700 196 738 208 C760 216 766 238 764 264 L764 274 Z",
    glass: "M352 178 L358 124 C362 118 370 116 382 116 L474 116 C512 120 536 150 560 178 Z",
    pillars: [[452, 117, 456, 178]],
    doors: [[456, 178, 460, 270], [356, 182, 356, 264], [568, 186, 568, 252]],
    handles: [[482, 194], [382, 194]],
    mirror: [566, 180],
    head: "M718 210 C740 212 758 220 764 234 L726 230 Z",
    tail: "M70 180 L70 206 L88 206 L88 182 Z",
    intake: "M712 256 L762 252 L764 266 L718 270 Z",
    bed: "M78 176 L326 176 L328 194 L80 194 Z"
  }
};

function Wheel({ cx, cy, R, uid, spin = 0 }) {
  const spokes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={R} fill="#0b0b0d" />
      <circle r={R - 4} fill="none" stroke="#202228" strokeWidth="3" />
      <circle r={R * 0.7} fill="#15161a" />
      <path d={`M ${R * 0.52} ${-R * 0.34} A ${R * 0.62} ${R * 0.62} 0 0 1 ${R * 0.58} ${R * 0.22}`} fill="none" stroke="#d3122a" strokeWidth={R * 0.12} strokeLinecap="round" />
      <g transform={`rotate(${spin})`}>
        {spokes.map((i) => (
          <path key={i} d={`M ${R * 0.12} ${-R * 0.045} L ${R * 0.66} ${-R * 0.085} L ${R * 0.66} ${R * 0.085} L ${R * 0.12} ${R * 0.045} Z`} transform={`rotate(${i * 36})`} fill={`url(#${uid}-rim)`} />
        ))}
      </g>
      <circle r={R * 0.7} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="3" />
      <circle r={R * 0.15} fill="#d5d8de" />
      <circle r={R * 0.06} fill="#3a3d44" />
    </g>
  );
}

export default function CarRender({ type, kind, color = "#c8102e", title, className = "", showShadow = true }) {
  const uid = "cr" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = SHAPES[kind || kindOf(type)] || SHAPES.sedan;
  const cy = GROUND - s.R;
  const light = luminance(color);
  const dark = light < 0.16;

  const top = shade(color, dark ? 0.26 : 0.3);
  const mid = color;
  const low = shade(color, dark ? -0.2 : -0.5);

  return (
    <svg className={"carrender " + className} viewBox="0 0 800 340" role="img" aria-label={title || "Car"} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={uid + "-paint"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset=".42" stopColor={mid} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient id={uid + "-sheen"} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".46" stopColor="#fff" stopOpacity={dark ? 0.2 : 0.3} />
          <stop offset=".62" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={uid + "-rimlight"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.7 : 0.55} />
          <stop offset=".35" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={uid + "-glass"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#32404f" />
          <stop offset="1" stopColor="#0a0d12" />
        </linearGradient>
        <linearGradient id={uid + "-skirt"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".6" />
        </linearGradient>
        <linearGradient id={uid + "-rim"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1f3f6" />
          <stop offset="1" stopColor="#7d828b" />
        </linearGradient>
        <radialGradient id={uid + "-lamp"} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".5" stopColor="#cfe6ff" stopOpacity=".9" />
          <stop offset="1" stopColor="#9cc8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={uid + "-floor"} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#000" stopOpacity=".75" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <clipPath id={uid + "-body"}><path d={s.body} /></clipPath>
        <clipPath id={uid + "-glassclip"}><path d={s.glass} /></clipPath>
        <filter id={uid + "-blur"} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={uid + "-glow"} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>

      {showShadow ? (
        <>
          <ellipse cx="410" cy={GROUND + 4} rx="372" ry="20" fill={`url(#${uid}-floor)`} />
          <ellipse cx="410" cy={GROUND + 1} rx="330" ry="6" fill="#000" opacity=".55" filter={`url(#${uid}-blur)`} />
        </>
      ) : null}

      {/* body paint */}
      <path d={s.body} fill={`url(#${uid}-paint)`} />
      <g clipPath={`url(#${uid}-body)`}>
        <rect x="60" y="100" width="720" height="200" fill={`url(#${uid}-sheen)`} />
        <rect x="60" y={s.bottom - 26} width="720" height="30" fill={`url(#${uid}-skirt)`} />
        {s.bed ? <path d={s.bed} fill="#0c0e11" opacity=".75" /> : null}
        {s.clad ? <path d={`M60 ${s.bottom - 30} L780 ${s.bottom - 34} L780 300 L60 300 Z`} fill="#121316" opacity=".9" /> : null}
        {s.doors.map((d, i) => (
          <path key={i} d={`M${d[0]} ${d[1]} L${d[2]} ${d[3]}`} stroke="#000" strokeOpacity=".38" strokeWidth="2" fill="none" />
        ))}
        {s.handles.map((h, i) => (
          <rect key={i} x={h[0]} y={h[1]} width="26" height="5" rx="2.5" fill={shade(color, -0.55)} stroke="#fff" strokeOpacity=".25" strokeWidth=".8" />
        ))}
        <path d={s.intake} fill="#05060a" opacity=".7" />
        {/* wheel arches */}
        {s.wheels.map((x) => <circle key={x} cx={x} cy={cy} r={s.R + 9} fill="#060709" />)}
      </g>
      <path d={s.body} fill="none" stroke={`url(#${uid}-rimlight)`} strokeWidth="1.8" />

      {/* glass */}
      <path d={s.glass} fill={`url(#${uid}-glass)`} />
      <g clipPath={`url(#${uid}-glassclip)`}>
        <path d="M200 100 L330 100 L250 200 L120 200 Z" fill="#fff" opacity=".1" />
        <path d="M380 100 L440 100 L360 200 L300 200 Z" fill="#fff" opacity=".07" />
        <path d="M470 100 L560 100 L520 200 L430 200 Z" fill="#fff" opacity=".06" />
      </g>
      {s.pillars.map((p, i) => (
        <path key={i} d={`M${p[0]} ${p[1]} L${p[2]} ${p[3]}`} stroke="#0b0d11" strokeWidth="9" />
      ))}
      <path d={s.glass} fill="none" stroke="#0a0c10" strokeWidth="3" strokeLinejoin="round" />

      {/* mirror */}
      <ellipse cx={s.mirror[0]} cy={s.mirror[1]} rx="15" ry="8" fill={shade(color, -0.35)} stroke="#000" strokeOpacity=".4" />

      {/* lamps */}
      <ellipse cx={s.head.match(/M(\d+)/)[1] * 1 + 26} cy="226" rx="34" ry="16" fill={`url(#${uid}-lamp)`} opacity=".55" filter={`url(#${uid}-glow)`} />
      <path d={s.head} fill="#f6faff" stroke="#9fb4c8" strokeWidth="1" />
      <path d={s.tail} fill="#c4122b" stroke="#6e0a18" strokeWidth="1" />

      {/* wheels */}
      {s.wheels.map((x, i) => <Wheel key={x} cx={x} cy={cy} R={s.R} uid={uid} spin={i * 17} />)}
    </svg>
  );
}

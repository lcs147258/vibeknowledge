const NS = "http://www.w3.org/2000/svg";
const PAPER = "#f3ead7";
const RED = "#ff4d3a";
const GOLD = "#e4c27a";
const INK = "#161210";
const DUR = 179.328;
const ENDS = [2.167, 2.833, 6, 9.417, 12.667, 19.667, 20.833, 24.833, 27.417, 30.833, 32.5, 37.667, 41.917, 47, 50, 53.833, 57.333, 60.667, 64.167, 65.833, 67.5, 69.25, 78.667, 80.417, 83.333, 85.5, 87.167, 91.5, 94.917, 98.75, 100, 103.5, 106, 107.667, 112, 115.417, 118.833, 121.417, 124.833, 127.417, 130.833, 132.25, 135.083, 137.667, 141.083, 144.5, 151.333, 153, 158.167, 161.583, 176.6, 179.328];
const HARD = new Set([27, 28, 51]);

const svg = document.getElementById("stage");
const scenes = [];

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function lerp(a, b, u) {
  return a + (b - a) * u;
}
function ease(u) {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
}
function drift(t, a) {
  const amp = a == null ? 14 : a;
  return `translate(${(Math.sin(t * 0.31) * amp).toFixed(1)} ${(Math.cos(t * 0.23) * amp * 0.55).toFixed(1)})`;
}

const defs = el("defs", {}, svg);
defs.innerHTML = `
  <radialGradient id="vignette" cx="50%" cy="46%" r="72%">
    <stop offset="68%" stop-color="#000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0.55"/>
  </radialGradient>
  <linearGradient id="capFade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#07060a" stop-opacity="0"/>
    <stop offset="100%" stop-color="#07060a" stop-opacity="0.78"/>
  </linearGradient>
  <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#100e14"/>
    <stop offset="40%" stop-color="#c56a38"/>
    <stop offset="72%" stop-color="#3a2418"/>
    <stop offset="100%" stop-color="#140e0c"/>
  </linearGradient>
  <linearGradient id="warm" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ffd29a"/>
    <stop offset="100%" stop-color="#e07a32"/>
  </linearGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#07141a"/>
    <stop offset="46%" stop-color="#1b555c"/>
    <stop offset="100%" stop-color="#0c2422"/>
  </linearGradient>
  <filter id="glow" x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation="8" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="blurFx" x="-15%" y="-15%" width="130%" height="130%">
    <feGaussianBlur id="blurNode" stdDeviation="0"/>
  </filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="16"/>
  </filter>
  <filter id="textGlow" x="-40%" y="-40%" width="180%" height="180%">
    <feGaussianBlur stdDeviation="5" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#1a0e0a" stop-opacity="0.15"/>
    <stop offset="55%" stop-color="#f0c27a" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="#1a0c08" stop-opacity="0.35"/>
  </linearGradient>
`;
const blurNode = document.getElementById("blurNode");
const world = el("g", {}, svg);
const sky = el("g", {}, world);
el("rect", { width: 1920, height: 1080, fill: "url(#vignette)" }, svg);
const typeLayer = el("g", {}, svg);
const hero = el("g", {}, typeLayer);
const capBg = el("rect", { x: 0, y: 880, width: 1920, height: 200, fill: "url(#capFade)", opacity: 0 }, typeLayer);
const cap = el("g", {}, typeLayer);
const caveat = el("g", {}, typeLayer);
const label = el("g", {}, typeLayer);
const flash = el("rect", { width: 1920, height: 1080, fill: "#fff8ea", opacity: 0 }, svg);
const cut = el("rect", { width: 1920, height: 1080, fill: "#07060a", opacity: 0 }, svg);

function paintSky(mode, t) {
  if (mode === "void") {
    sky.innerHTML = `<rect width="1920" height="1080" fill="#07060a"/>`;
    return;
  }
  const pal = {
    dawn: ["#4a2a1c", "#e39a4a", "#ffe08a", "#6a4030", "#24140e"],
    night: ["#101828", "#24384c", "#d5e2ee", "#1c2c3c", "#101820"],
    blood: ["#3a1010", "#a02820", "#e07840", "#5a2018", "#1a0808"],
    lake: ["#12343a", "#1d5c62", "#f0d7a8", "#16383c", "#0c2422"],
  }[mode];
  const [top, mid, sun, far, ground] = pal;
  const sx = mode === "dawn" ? 1500 : mode === "blood" ? 1680 : 980;
  const sy = mode === "night" ? 220 : 390;
  let rays = "";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * 0.04;
    rays += `<line x1="${sx}" y1="${sy}" x2="${(sx + Math.cos(a) * 1700).toFixed(0)}" y2="${(sy + Math.sin(a) * 1700).toFixed(0)}" stroke="${sun}" stroke-width="${i % 2 ? 36 : 16}" opacity="0.22"/>`;
  }
  sky.innerHTML = `
    <rect width="1920" height="1080" fill="${top}"/>
    <rect width="1920" height="640" fill="${mid}" opacity="0.55"/>
    ${rays}
    <circle cx="${sx}" cy="${sy}" r="78" fill="${sun}"/>
    <circle cx="${sx}" cy="${sy}" r="150" fill="${sun}" opacity="0.22"/>
    <path d="M0,600 C280,500 480,690 760,560 C1040,430 1280,640 1560,520 C1760,450 1880,540 1920,500 L1920,760 L0,760 Z" fill="${far}"/>
    <path d="M0,690 C320,620 560,760 900,670 C1220,590 1500,750 1920,640 L1920,820 L0,820 Z" fill="#140e0c"/>
    <rect y="760" width="1920" height="320" fill="${ground}"/>
  `;
}

function skyMode(i) {
  if ([0, 36, 37, 38, 39, 40, 41, 44, 45, 51].includes(i)) return "void";
  if ([11, 12, 32].includes(i)) return "night";
  if (i === 27 || i === 28) return "blood";
  if (i === 43) return "lake";
  if (i === 17 || i === 25 || i === 29) return "void";
  return "dawn";
}

function scene(build) {
  const root = el("g", { opacity: "0" }, world);
  const view = el("g", {}, root);
  const update = build(view) || (() => {});
  scenes.push({ root, update });
}

function txt(parent, str, x, y, size, fill, anchor, track) {
  const node = el("text", {
    x, y,
    "text-anchor": anchor || "middle",
    "font-size": size,
    fill: fill || PAPER,
    "letter-spacing": track == null ? 1 : track,
  }, parent);
  node.textContent = str;
  return node;
}

function setLines(node, lines, x, y, size, gap, anchor) {
  node.replaceChildren();
  if (!lines) return;
  lines.forEach((line, i) => {
    const fontSize = line.size || size;
    const text = el("text", {
      x,
      y: y + i * gap,
      "text-anchor": anchor || "middle",
      "font-size": fontSize,
      fill: line.fill || "#fff6e8",
      opacity: line.opacity == null ? 1 : line.opacity,
      "letter-spacing": line.track == null ? (fontSize >= 60 ? 5 : 1) : line.track,
      stroke: "#1a100c",
      "stroke-width": Math.max(4, Math.round(fontSize * 0.055)),
      "stroke-linejoin": "round",
      "paint-order": "stroke fill",
      filter: "url(#textGlow)",
    }, node);
    if (line.spans) {
      line.spans.forEach((span) => {
        const ts = el("tspan", { fill: span.fill || line.fill || PAPER }, text);
        if (span.opacity != null) ts.setAttribute("opacity", span.opacity);
        ts.textContent = span.t;
      });
    } else {
      text.textContent = line.t || "";
    }
  });
}

function man(parent, o) {
  const sc = o.s || 1;
  const flip = o.flip ? -1 : 1;
  const g = el("g", { class: "fig", transform: `translate(${o.x || 0} ${o.y || 0}) scale(${flip * sc} ${sc})`, fill: o.fill || INK }, parent);
  const cape = o.cape ? `<path d="M-8,-130 C-96,-80 -108,6 -46,16 L-14,-64 C-42,-58 -36,-110 -8,-130 Z" fill="${o.cape}"/>` : "";
  const spear = o.spear ? `<line x1="40" y1="-78" x2="40" y2="-214" stroke="#f3ddb0" stroke-width="2.4"/>` : "";
  const up = o.armUp ? `<path d="M16,-100 L-6,-196 L14,-200 L32,-96 Z"/>` : "";
  g.innerHTML = `
    ${cape}
    <path d="M36,0 L-8,0 L-16,-36 L-20,-96 L-52,-110 L-38,-150 L-6,-136 L2,-170 C12,-204 64,-202 68,-158 L50,-138 L22,-132 L18,-92 L46,-36 L58,0 Z"/>
    <path d="M16,-162 C4,-194 -14,-220 4,-244 C20,-214 28,-190 34,-164 Z" fill="${o.plume || "#c4232c"}"/>
    ${up}${spear}
  `;
  return g;
}

function horse(parent, o) {
  const sc = o.s || 1;
  const flip = o.flip ? -1 : 1;
  const g = el("g", { class: "fig", transform: `translate(${o.x || 0} ${o.y || 0}) scale(${flip * sc} ${sc})`, fill: o.fill || INK }, parent);
  const legs = el("g", {}, g);
  legs.innerHTML = `
    <rect x="-36" y="-8" width="9" height="46" rx="2"/>
    <rect x="-14" y="-8" width="9" height="46" rx="2"/>
    <rect x="16" y="-8" width="9" height="46" rx="2"/>
    <rect x="36" y="-8" width="9" height="46" rx="2"/>
  `;
  const body = el("g", {}, g);
  const armor = o.armor
    ? `<rect x="-28" y="-68" width="34" height="22" rx="3" fill="#3a2c24" stroke="${GOLD}" stroke-width="1.5"/>
       <rect x="10" y="-66" width="28" height="18" rx="3" fill="#3a2c24" stroke="${GOLD}" stroke-width="1.5"/>`
    : "";
  body.innerHTML = `
    <path d="M-50,-36 C-78,-78 -36,-84 2,-66 L-40,-18 Z"/>
    <ellipse cx="2" cy="-46" rx="54" ry="25"/>
    <path d="M32,-58 C58,-98 92,-110 112,-94 C90,-88 70,-74 54,-56 Z"/>
    <ellipse cx="116" cy="-100" rx="18" ry="11"/>
    <path d="M106,-108 L112,-130 L128,-104 Z"/>
    ${armor}
  `;
  return { g, legs, body };
}

function flag(parent, o) {
  const g = el("g", { transform: `translate(${o.x} ${o.y}) scale(${o.s || 1})` }, parent);
  g.innerHTML = `
    <rect x="-4" y="-250" width="8" height="270" fill="#2a2118"/>
    <path d="M4,-244 L186,-214 L158,-164 L190,-112 L4,-92 Z" fill="#9d1c28"/>
    <text x="96" y="-156" text-anchor="middle" font-size="52" fill="${PAPER}">岳</text>
  `;
  return g;
}

function candle(parent, x, y, s) {
  const g = el("g", { transform: `translate(${x} ${y}) scale(${s})` }, parent);
  g.innerHTML = `
    <rect x="-16" y="8" width="32" height="10" rx="2" fill="#b7a48a"/>
    <rect x="-11" y="-78" width="22" height="90" rx="2" fill="${PAPER}"/>
    <path class="flame" d="M0,-82 C-12,-104 -8,-128 0,-146 C8,-128 12,-104 0,-82 Z" fill="#ffb15a"/>
    <circle class="smoke" cx="2" cy="-150" r="10" fill="#c8c0b4" opacity="0"/>
  `;
  const flame = g.querySelector(".flame");
  const smoke = g.querySelector(".smoke");
  return {
    g,
    set(lit, t) {
      const on = clamp01(lit);
      const flick = on > 0.15 ? 1 + Math.sin(t * 16) * 0.07 : 1;
      flame.setAttribute("opacity", on.toFixed(3));
      flame.setAttribute("transform", `translate(0 -82) scale(${flick.toFixed(3)} ${(0.25 + on * 0.75).toFixed(3)}) translate(0 82)`);
      smoke.setAttribute("opacity", ((1 - on) * 0.55).toFixed(3));
      smoke.setAttribute("cy", (-150 - (1 - on) * 50).toFixed(1));
    },
  };
}

function ox(parent, x, y, s) {
  const g = el("g", { transform: `translate(${x} ${y}) scale(${s})`, fill: "#1a120e" }, parent);
  g.innerHTML = `
    <ellipse cx="-6" cy="-32" rx="42" ry="18"/>
    <ellipse cx="36" cy="-46" rx="16" ry="12"/>
    <path d="M26,-54 L16,-74 M44,-54 L58,-72" fill="none" stroke="#1a120e" stroke-width="4"/>
    <rect x="-30" y="-18" width="8" height="22"/>
    <rect x="-10" y="-18" width="8" height="22"/>
    <rect x="10" y="-18" width="8" height="22"/>
    <rect x="24" y="-18" width="8" height="22"/>
    <path d="M-44,-30 C-68,-8 -60,0 -42,-8 Z"/>
  `;
  return g;
}

function house(parent, x, y, s) {
  const g = el("g", { transform: `translate(${x} ${y}) scale(${s})`, fill: "#1a120e" }, parent);
  g.innerHTML = `
    <polygon points="-80,0 0,-64 80,0"/>
    <rect x="-58" y="0" width="116" height="78"/>
    <rect x="-14" y="30" width="24" height="48" fill="#3a2418"/>
  `;
  return g;
}

function paintField(parent) {
  el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "url(#dusk)" }, parent);
  el("circle", { cx: 1480, cy: 610, r: 54, fill: "#e7a15a" }, parent);
  for (let i = 0; i < 8; i++) {
    const y = 760 + i * 28;
    el("line", { x1: 140 + i * 18, x2: 1780 - i * 12, y1: y, y2: y, stroke: "#5a3018", "stroke-width": 3, opacity: 0.55 }, parent);
  }
  house(parent, 640, 700, 1.15);
  ox(parent, 1180, 820, 1.35);
  man(parent, { x: 980, y: 860, s: 0.72, fill: "#1a120e" });
}

function snowLayer(parent, count) {
  const dots = [];
  for (let i = 0; i < count; i++) {
    dots.push(el("circle", { r: 1.4 + (i % 3) * 0.6, fill: "#fff", opacity: 0.75 }, parent));
  }
  return (t) => {
    dots.forEach((dot, i) => {
      const y = (i * 47 + t * (28 + (i % 5) * 14)) % 1080;
      dot.setAttribute("cx", (i * 53) % 1920 + Math.sin(t * 0.6 + i) * 16);
      dot.setAttribute("cy", y);
    });
  };
}

function kneel(parent, o) {
  const sc = o.s || 1;
  const g = el("g", {
    transform: `translate(${o.x} ${o.y}) scale(${(o.flip ? -1 : 1) * sc} ${sc})`,
    fill: o.fill || "#c8bfb0",
  }, parent);
  g.innerHTML = `
    <circle cx="0" cy="-92" r="14"/>
    <path d="M-18,-76 L20,-76 L24,-34 L-16,-34 Z"/>
    <path d="M-16,-34 L-54,-6 L-36,2 L-6,-28 Z"/>
    <path d="M8,-34 L28,-6 L52,0 L18,-30 Z"/>
    <path d="M14,-66 L40,-44 L32,-36 L12,-56 Z"/>
  `;
  return g;
}

function soldiers(parent, o) {
  const g = el("g", {}, parent);
  for (let r = 0; r < o.rows; r++) {
    for (let c = 0; c < o.cols; c++) {
      man(g, {
        x: o.x + c * o.gapX,
        y: o.y + r * o.gapY,
        s: o.s || 0.5,
        spear: o.spear,
        fill: o.fill,
        armUp: o.armUp,
        flip: o.flip,
        cape: o.cape,
      });
    }
  }
  return g;
}

function ground(parent, y, color) {
  return el("line", { x1: 140, x2: 1780, y1: y, y2: y, stroke: color || "#8a7764", "stroke-width": 2 }, parent);
}

// B01 hook
scene((view) => {
  const token = el("g", {}, view);
  token.innerHTML = `
    <rect x="-14" y="-40" width="28" height="82" rx="6" fill="#f0c14a" stroke="#fff4cc" stroke-width="2"/>
    <path d="M0,-22 L5,-6 L0,10 L-5,-6 Z" fill="#fff8e4"/>
    <circle cx="0" cy="-14" r="2.4" fill="#fff"/>
    <circle cx="0" cy="4" r="2.4" fill="#fff"/>
  `;
  return (t) => {
    const pulse = 0.7 + Math.sin(t * 3) * 0.3;
    token.setAttribute("transform", `translate(1540 280) scale(${(1 + pulse * 0.06).toFixed(3)})`);
    token.setAttribute("opacity", (0.8 + pulse * 0.2).toFixed(3));
    token.setAttribute("filter", "url(#glow)");
  };
});

// B02 twelve plaques
scene((view) => {
  const tokens = [];
  for (let i = 0; i < 12; i++) {
    const g = el("g", {}, view);
    g.innerHTML = `
      <rect class="plate" x="-22" y="-48" width="44" height="96" rx="8" fill="#e8b23a" stroke="#fff1c2" stroke-width="2"/>
      <path d="M0,-24 L7,-4 L0,16 L-7,-4 Z" fill="#fff6dc"/>
      <circle cx="0" cy="-14" r="2.6" fill="#fff"/>
      <circle cx="0" cy="8" r="2.6" fill="#fff"/>
    `;
    tokens.push(g);
  }
  return (t, u) => {
    tokens.forEach((g, i) => {
      const x = 250 + i * 122;
      const on = clamp01(u * 2.4 - i * 0.06);
      const y = lerp(-120, 540 - Math.sin((i / 11) * Math.PI) * 36, ease(on));
      g.setAttribute("transform", `translate(${x} ${y.toFixed(1)}) scale(${(0.92 + on * 0.12).toFixed(3)})`);
      g.setAttribute("opacity", clamp01(on * 1.4).toFixed(3));
      g.setAttribute("filter", on > 0.7 ? "url(#glow)" : "");
    });
  };
});

// B03 bow to the east
scene((view) => {
  const fig = man(view, { x: 460, y: 980, s: 2.5, cape: "#c4232c" });
  const row = el("g", {}, view);
  for (let i = 0; i < 12; i++) {
    const g = el("g", {}, row);
    const sc = 1.05 - i * 0.055;
    g.innerHTML = `
      <rect x="-20" y="-46" width="40" height="92" rx="7" fill="#e8b23a" stroke="#fff1c2" stroke-width="2"/>
      <path d="M0,-20 L6,-2 L0,16 L-6,-2 Z" fill="#fff6dc"/>
    `;
    g.setAttribute("transform", `translate(${860 + i * 86} ${900 - i * 8}) scale(${sc.toFixed(3)})`);
    g.setAttribute("filter", "url(#glow)");
  }
  return (t, u) => {
    const bow = Math.sin(clamp01(u / 0.55) * Math.PI) * 32;
    fig.setAttribute("transform", `translate(460 980) scale(2.5) rotate(${bow.toFixed(1)})`);
    view.setAttribute("transform", drift(t, 10));
  };
});

// B04 the army turns
scene((view) => {
  const side = el("g", {}, view);
  el("path", { d: "M1280,760 L1280,620 L1360,560 L1500,560 L1580,620 L1580,760 Z M1320,560 L1320,500 L1460,500 L1460,560", fill: "#100c0a" }, side);
  flag(side, { x: 280, y: 980, s: 1.2 });
  const rank = soldiers(side, { x: 420, y: 860, cols: 7, rows: 2, gapX: 110, gapY: -70, s: 0.55, spear: true });
  const mount = horse(side, { x: 1180, y: 980, s: 1.35 });
  const rider = man(side, { x: 1120, y: 940, s: 0.72, cape: "#c4232c" });
  const top = el("g", { opacity: 0 }, view);
  const dots = [];
  for (let i = 0; i < 40; i++) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const spread = 26 + row * 16;
    dots.push(el("circle", {
      cx: (col - 3.5) * spread,
      cy: -row * 34,
      r: 7,
      fill: i === 4 ? "#9d1c28" : PAPER,
    }, top));
  }
  return (t, u) => {
    const spin = ease(clamp01((u - 0.12) / 0.4));
    const face = lerp(1, -1, spin);
    rank.setAttribute("transform", `translate(760 900) scale(${face} 1) translate(-760 -900)`);
    mount.g.setAttribute("transform", `translate(1180 980) scale(${face * 1.35} 1.35)`);
    rider.setAttribute("transform", `translate(1120 940) scale(${face * 0.72} 0.72)`);
    view.setAttribute("transform", drift(t, 8));
  };
});

// B05 grief, a candle goes out
scene((view) => {
  const crowd = el("g", {}, view);
  for (let i = 0; i < 13; i++) {
    const x = 70 + i * 145;
    const h = 260 + (i % 4) * 40;
    const g = el("g", { transform: `translate(${x} 1120)` }, crowd);
    const f = -h;
    g.innerHTML = `
      <path d="M-46,0 L-22,${f + 20} L24,${f + 20} L50,0 Z" fill="#100c0a"/>
      <path d="M-24,${f + 24} L-46,${f - 10} L-30,${f + 8} L-18,${f - 36} L-4,${f + 6} L6,${f - 48} L16,${f + 4} L30,${f - 28} L36,${f + 8} L54,${f - 6} L28,${f + 24} Z" fill="#100c0a"/>
    `;
  }
  const rider = el("g", {}, view);
  horse(rider, { x: 1180, y: 760, s: 1.45 });
  man(rider, { x: 1100, y: 690, s: 0.85, cape: "#c4232c" });
  const cell = el("g", { opacity: 0 }, view);
  el("rect", { width: 1920, height: 1080, fill: "#07060a" }, cell);
  const lamp = candle(cell, 960, 860, 2.4);
  return (t, u) => {
    const night = u >= 0.48;
    crowd.setAttribute("opacity", night ? "0" : "1");
    rider.setAttribute("opacity", night ? "0" : "1");
    cell.setAttribute("opacity", night ? "1" : "0");
    lamp.set(night ? 1 - ease(clamp01((u - 0.62) / 0.3)) : 0, t);
    view.setAttribute("transform", drift(t, 8));
  };
});

// B06 name card over the field
scene((view) => {
  const field = el("g", {}, view);
  paintField(field);
  return (t, u) => {
    const s = lerp(1, 1.04, ease(u));
    field.setAttribute("transform", `translate(960 560) scale(${s}) translate(-960 -560)`);
  };
});

// B07 Tangyin, closer
scene((view) => {
  const field = el("g", {}, view);
  paintField(field);
  return (t, u) => {
    const s = lerp(1.25, 1.48, ease(u));
    field.setAttribute("transform", `translate(960 620) scale(${s}) translate(-820 -760)`);
  };
});

// B08 the bow
scene((view) => {
  ground(view, 930);
  man(view, { x: 430, y: 930, s: 1.35 });
  const bow = el("path", { d: "M500,690 C610,760 610,900 500,980", fill: "none", stroke: INK, "stroke-width": 8 }, view);
  const string = el("line", { stroke: GOLD, "stroke-width": 2 }, view);
  const arrow = el("g", {}, view);
  arrow.innerHTML = `<line x1="0" y1="0" x2="86" y2="0" stroke="${PAPER}" stroke-width="4"/><polygon points="86,-8 108,0 86,8" fill="${PAPER}"/>`;
  return (t, u) => {
    const fly = ease(clamp01((u - 0.18) / 0.7));
    const cam = -lerp(0, 820, fly);
    const ax = lerp(500, 1560, fly);
    arrow.setAttribute("transform", `translate(${ax} 830)`);
    string.setAttribute("x1", 500);
    string.setAttribute("y1", 700);
    string.setAttribute("x2", fly < 0.08 ? ax : 545);
    string.setAttribute("y2", fly < 0.08 ? 830 : 835);
    view.setAttribute("transform", `translate(${cam} 0)`);
    bow.setAttribute("opacity", "1");
  };
});

// B09 the capital falls
scene((view) => buildCity(view, true));
// B10 years held over the blur
scene((view) => buildCity(view, false));

function buildCity(view, falling) {
  const g = el("g", { filter: "url(#blurFx)" }, view);
  g.innerHTML = `
    <rect x="360" y="640" width="1200" height="70" fill="#cbb89a"/>
    <rect x="250" y="560" width="70" height="150" fill="#cbb89a"/>
    <rect x="1600" y="560" width="70" height="150" fill="#cbb89a"/>
    <rect x="860" y="430" width="200" height="280" fill="#e7d7b0"/>
    <polygon points="820,430 960,300 1100,430" fill="#e7d7b0"/>
    <rect x="930" y="560" width="60" height="150" fill="#6a3a28"/>
  `;
  ground(view, 860);
  return (t, u) => {
    const fall = falling ? ease(u) : 1;
    g.setAttribute("transform", `translate(0 ${fall * 24})`);
    if (blurNode) blurNode.setAttribute("stdDeviation", (falling ? fall * 7 : 8).toFixed(2));
    view.setAttribute("transform", drift(t, 6));
  };
}

// B11 the flag rises
scene((view) => {
  const pole = flag(view, { x: 960, y: 980, s: 1.5 });
  ground(view, 900);
  return (t, u) => {
    const y = lerp(1180, 860, ease(clamp01(u / 0.7)));
    pole.setAttribute("transform", `translate(960 ${y}) scale(1.55)`);
    view.setAttribute("transform", drift(t, 8));
  };
});

// B12 the rule, in snow
scene((view) => {
  el("rect", { width: 1920, height: 1080, fill: "#101820" }, view);
  const rank = soldiers(view, { x: 250, y: 900, cols: 9, rows: 1, gapX: 160, gapY: 0, s: 0.72, spear: true, fill: INK });
  ground(view, 940, "#9aabba");
  const snow = snowLayer(view, 40);
  return (t) => {
    snow(t);
    rank.setAttribute("opacity", "1");
  };
});

// B13 the open door
scene((view) => {
  el("rect", { width: 1920, height: 1080, fill: "#101820" }, view);
  el("rect", { x: 140, y: 250, width: 760, height: 680, fill: "url(#warm)" }, view);
  el("rect", { x: 140, y: 250, width: 28, height: 680, fill: "#2a160e" }, view);
  el("rect", { x: 872, y: 250, width: 28, height: 680, fill: "#2a160e" }, view);
  txt(view, "屋里", 500, 420, 36, "#7a3a18", "middle", 6);
  const snow = snowLayer(view, 24);
  soldiers(view, { x: 1080, y: 900, cols: 4, rows: 1, gapX: 170, gapY: 0, s: 0.7, spear: true, fill: INK });
  txt(view, "门外", 1400, 420, 36, PAPER, "middle", 6);
  ground(view, 940, "#9aabba");
  return (t) => snow(t);
});

// B14 one strand of hemp
scene((view) => {
  const rope = el("path", { d: "M700,760 C760,680 860,680 820,780 C780,880 680,880 730,800", fill: "none", stroke: "#cbb892", "stroke-width": 10, "stroke-linecap": "round" }, view);
  const blade = el("polygon", { points: "0,-180 7,-180 12,160 -5,160", fill: "#e7e0d4" }, view);
  soldiers(view, { x: 180, y: 960, cols: 4, rows: 1, gapX: 120, gapY: 0, s: 0.55 });
  soldiers(view, { x: 1280, y: 960, cols: 4, rows: 1, gapX: 120, gapY: 0, s: 0.55 });
  const mark = el("line", { x1: 860, y1: 900, x2: 1040, y2: 900, stroke: RED, "stroke-width": 6, opacity: 0 }, view);
  ground(view, 960);
  return (t, u) => {
    const drop = ease(clamp01((u - 0.25) / 0.45));
    blade.setAttribute("transform", `translate(1080 ${lerp(280, 700, drop)}) rotate(${lerp(-24, 10, drop)})`);
    mark.setAttribute("opacity", clamp01((u - 0.72) / 0.12).toFixed(3));
    rope.setAttribute("opacity", "1");
    view.setAttribute("transform", drift(t, 4));
  };
});

// B15 Yue Yun falls
scene((view) => {
  const mount = horse(view, { x: 980, y: 900, s: 1.15 });
  const rider = man(view, { x: 930, y: 760, s: 0.7, helm: true });
  const whip = el("path", { fill: "none", stroke: "#d9d0c4", "stroke-width": 4 }, view);
  ground(view, 940);
  return (t, u) => {
    const tilt = ease(clamp01(u / 0.75)) * 76;
    rider.setAttribute("transform", `translate(940 790) rotate(${tilt.toFixed(1)} -10 -80) scale(0.7)`);
    const wx = 1180 + Math.sin(u * 8) * 30;
    whip.setAttribute("d", `M1080,700 Q ${wx},640 ${wx + 40},760`);
    mount.g.setAttribute("opacity", "1");
  };
});

// B16 an army that does not move
scene((view) => {
  const hill = el("polygon", { points: "160,760 760,280 1280,760", fill: "#1c242c" }, view);
  const rank = soldiers(view, { x: 280, y: 900, cols: 10, rows: 2, gapX: 140, gapY: -120, s: 0.5, spear: true });
  ground(view, 960);
  return (t, u) => {
    hill.setAttribute("transform", `translate(0 ${ease(u) * 36})`);
    rank.setAttribute("transform", "translate(0 0)");
    view.setAttribute("transform", `translate(960 540) scale(${lerp(1, 1.06, ease(u))}) translate(-960 -540)`);
  };
});

// B17 the treaty is torn
scene((view) => {
  const leftArm = el("g", {}, view);
  const rightArm = el("g", {}, view);
  leftArm.innerHTML = `<rect x="-200" y="-18" width="200" height="36" rx="12" fill="#2c261e" stroke="${GOLD}" stroke-width="2"/><circle cx="-200" cy="0" r="20" fill="#3a3228" stroke="${GOLD}" stroke-width="2"/>`;
  rightArm.innerHTML = `<rect x="0" y="-18" width="200" height="36" rx="12" fill="#2c261e" stroke="${GOLD}" stroke-width="2"/><circle cx="200" cy="0" r="20" fill="#3a3228" stroke="${GOLD}" stroke-width="2"/>`;
  const paperL = el("g", {}, view);
  const paperR = el("g", {}, view);
  paperL.innerHTML = `<rect x="-140" y="-90" width="140" height="180" fill="${PAPER}"/><circle cx="-28" cy="0" r="22" fill="#9d1c28"/>`;
  paperR.innerHTML = `<rect x="0" y="-90" width="140" height="180" fill="#e7e0d2"/>`;
  return (t, u) => {
    const split = ease(clamp01((u - 0.38) / 0.28)) * 220;
    leftArm.setAttribute("transform", `translate(${760 - split} 520)`);
    rightArm.setAttribute("transform", `translate(${1160 + split} 520)`);
    paperL.setAttribute("transform", `translate(${960 - split} 560) rotate(${-split / 18})`);
    paperR.setAttribute("transform", `translate(${960 + split} 560) rotate(${split / 18})`);
    const burst = u > 0.36 && u < 0.5 ? 1 - (u - 0.36) / 0.14 : 0;
    flash.setAttribute("opacity", (burst * 0.85).toFixed(3));
  };
});

function buildMap(view, phase) {
  const cam = el("g", {}, view);
  const land = el("path", {
    d: "M500,200 C690,130 1140,150 1360,240 C1560,330 1580,560 1460,730 C1320,920 980,980 700,910 C470,840 360,680 390,470 C420,280 400,250 500,200 Z",
    fill: "#1a241c",
    stroke: "#3e5344",
    "stroke-width": 3,
  }, cam);
  el("path", { d: "M470,340 C700,300 960,390 1280,320", fill: "none", stroke: "#3d6e78", "stroke-width": 8, "stroke-linecap": "round" }, cam);
  el("path", { d: "M460,720 C720,780 1000,730 1460,790", fill: "none", stroke: "#3d6e78", "stroke-width": 10, "stroke-linecap": "round" }, cam);
  const arrow = el("path", {
    d: "M980,760 C930,640 900,560 900,480 C900,430 990,410 1040,390 C1080,370 960,310 860,250",
    fill: "none",
    stroke: "#e10600",
    "stroke-width": 8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  }, cam);
  const head = el("circle", { r: 10, fill: GOLD }, cam);
  const cities = [
    { name: "鄂州", x: 980, y: 760, at: 0.08 },
    { name: "郾城", x: 900, y: 480, at: 0.4 },
    { name: "颍昌", x: 1040, y: 390, at: 0.68 },
    { name: "汴京", x: 860, y: 250, at: 0.96 },
  ].map((city) => {
    const g = el("g", {}, cam);
    el("circle", { cx: city.x, cy: city.y, r: 7, fill: GOLD }, g);
    txt(g, city.name, city.x + 18, city.y - 16, 28, PAPER, "start", 2);
    return { g, at: city.at };
  });
  txt(view, "北", 150, 150, 28, GOLD, "start", 4);
  txt(view, "示意", 150, 190, 22, "#8a8072", "start", 3);
  const length = arrow.getTotalLength();
  const cams = [
    { s: 1.02, x: 0, y: 10 },
    { s: 1.55, x: -130, y: 150 },
    { s: 2.05, x: 200, y: 500 },
  ];
  const froms = [
    { s: 0.94, x: 10, y: 30 },
    cams[0],
    cams[1],
  ];
  land.setAttribute("opacity", "1");
  return (t, u) => {
    const k = ease(u);
    const from = froms[phase];
    const to = cams[phase];
    const s = lerp(from.s, to.s, k);
    const x = lerp(from.x, to.x, k);
    const y = lerp(from.y, to.y, k);
    cam.setAttribute("transform", `translate(${960 + x} ${520 + y}) scale(${s}) translate(-960 -520)`);
    const progress = [lerp(0, 0.4, k), lerp(0.4, 0.7, k), lerp(0.7, 1, k)][phase];
    arrow.setAttribute("stroke-dasharray", String(length));
    arrow.setAttribute("stroke-dashoffset", (length * (1 - progress)).toFixed(2));
    const pt = arrow.getPointAtLength(length * progress);
    head.setAttribute("cx", pt.x);
    head.setAttribute("cy", pt.y);
    cities.forEach((city) => {
      city.g.setAttribute("opacity", clamp01((progress - city.at + 0.12) / 0.08).toFixed(3));
    });
  };
}

scene((view) => buildMap(view, 0));

scene((view) => {
  const g = el("g", {}, view);
  for (let i = 0; i < 3; i++) horse(g, { x: 460 + i * 380, y: 800, s: 1.2, armor: true });
  const rope = el("path", { d: "M520,690 C860,640 1100,640 1420,690", fill: "none", stroke: "#cbb892", "stroke-width": 6 }, g);
  return (t, u) => {
    const s = lerp(0.9, 1.16, ease(u));
    g.setAttribute("transform", `translate(960 640) scale(${s}) translate(-960 -640)`);
    rope.setAttribute("opacity", "1");
  };
});

scene((view) => {
  const g = el("g", { opacity: 0.38 }, view);
  for (let i = 0; i < 3; i++) horse(g, { x: 500 + i * 340, y: 860, s: 1.05, armor: true });
  el("path", { d: "M560,760 C900,720 1120,720 1400,760", fill: "none", stroke: "#cbb892", "stroke-width": 5 }, g);
  return () => {};
});

scene((view) => {
  const left = soldiers(view, { x: 120, y: 900, cols: 5, rows: 1, gapX: 120, gapY: 0, s: 0.62, spear: true });
  const right = el("g", {}, view);
  for (let i = 0; i < 3; i++) horse(right, { x: 1280 + i * 200, y: 900, s: 0.85, armor: true, flip: true });
  return (t, u) => {
    const d = ease(u) * 150;
    left.setAttribute("transform", `translate(${d} 0)`);
    right.setAttribute("transform", `translate(${-d} 0)`);
    flash.setAttribute("opacity", u > 0.78 ? ((1 - u) / 0.22 * 0.7).toFixed(3) : "0");
  };
});

scene((view) => {
  const mounts = [];
  for (let i = 0; i < 3; i++) mounts.push(horse(view, { x: 480 + i * 420, y: 860, s: 1.05, armor: true }));
  const men = [360, 780, 1200].map((x) => man(view, { x, y: 900, s: 0.6, spear: true }));
  return (t, u) => {
    const k = ease(u);
    men.forEach((m, i) => {
      const y = lerp(780, 930, k);
      const sc = lerp(0.62, 0.42, k);
      m.setAttribute("transform", `translate(${360 + i * 420} ${y}) scale(${sc} ${sc * lerp(1, 0.7, k)})`);
    });
    mounts.forEach((item) => item.g.setAttribute("opacity", "1"));
  };
});

scene((view) => {
  const cuts = [0.18, 0.32, 0.46, 0.58, 0.7, 0.82];
  const ropes = [0, 1].map(() => el("path", { fill: "none", stroke: "#cbb892", "stroke-width": 5 }, view));
  const horses = [];
  for (let i = 0; i < 6; i++) {
    const x = 180 + i * 270;
    horses.push({
      h: horse(view, { x, y: 800, s: 0.78, armor: true }),
      x,
      dust: el("ellipse", { cx: x, cy: 860, rx: 46, ry: 8, fill: "#5a4030", opacity: 0 }, view),
      man: man(view, { x: x - 36, y: 900, s: 0.34 }),
    });
  }
  const blade = el("line", { stroke: PAPER, "stroke-width": 7, "stroke-linecap": "round", opacity: 0 }, view);
  ground(view, 870);
  return (t, u) => {
    const drops = cuts.map((c) => ease(clamp01((u - c) / 0.08)));
    const pts = [[], []];
    let flashing = false;
    horses.forEach((item, i) => {
      const group = Math.floor(i / 3);
      let lurch = 0;
      for (let k = group * 3; k < i; k++) lurch += drops[k] * 12 * (1 - drops[i]);
      const y = 800 + lurch + drops[i] * 48;
      item.h.g.setAttribute("transform", `translate(${item.x} ${y}) scale(0.78)`);
      item.h.legs.setAttribute("transform", `rotate(${(drops[i] * 76).toFixed(1)} 0 -8)`);
      item.dust.setAttribute("cy", y + 36);
      item.dust.setAttribute("opacity", Math.sin(Math.min(1, drops[i]) * Math.PI).toFixed(3));
      pts[group].push({ x: item.x + 16, y: y - 64 });
      if (u > cuts[i] && u < cuts[i] + 0.055) {
        flashing = true;
        blade.setAttribute("x1", item.x - 10);
        blade.setAttribute("y1", y - 30);
        blade.setAttribute("x2", item.x + 36);
        blade.setAttribute("y2", y + 16);
        blade.setAttribute("opacity", "1");
      }
    });
    if (!flashing) blade.setAttribute("opacity", "0");
    ropes.forEach((rope, g) => {
      const p = pts[g];
      let d = `M ${p[0].x} ${p[0].y}`;
      for (let i = 1; i < p.length; i++) {
        const mx = (p[i - 1].x + p[i].x) / 2;
        const my = (p[i - 1].y + p[i].y) / 2 + 28 + drops[g * 3] * 20;
        d += ` Q ${mx} ${my} ${p[i].x} ${p[i].y}`;
      }
      rope.setAttribute("d", d);
    });
  };
});

scene((view) => {
  const bits = [];
  for (let i = 0; i < 6; i++) bits.push(horse(view, { x: 160 + i * 280, y: 860, s: 0.72, flip: true }));
  return (t, u) => {
    bits.forEach((h, i) => {
      const x = 160 + i * 280 + ease(u) * (260 + i * 20);
      h.g.setAttribute("transform", `translate(${x} ${840 + (i % 2) * 24}) scale(-0.72 0.72) rotate(${(8 + u * 10).toFixed(1)})`);
      h.g.setAttribute("opacity", (1 - u * 0.35).toFixed(3));
    });
  };
});

scene((view) => {
  const fig = man(view, { x: 960, y: 980, s: 2.15, rim: true, cape: "#9d1c28", helm: true });
  ground(view, 990);
  return (t, u) => {
    fig.setAttribute("transform", `translate(960 990) scale(2.15) rotate(${lerp(0, -10, ease(u)).toFixed(1)})`);
  };
});

scene((view) => buildMap(view, 1));

scene((view) => {
  const ghosts = [0.16, 0.3, 0.5, 1].map((op) => {
    const g = el("g", { opacity: op }, view);
    horse(g, { x: 0, y: 0, s: 1.05, armor: true });
    man(g, { x: -8, y: -78, s: 0.5, helm: true, cape: "#9d1c28" });
    return g;
  });
  return (t, u) => {
    const x = lerp(220, 1280, ease(clamp01(u / 0.85)));
    ghosts.forEach((g, i) => g.setAttribute("transform", `translate(${x - (3 - i) * 78} 880)`));
  };
});

scene((view) => {
  const wash = el("rect", { width: 1920, height: 1080, fill: "#ff1c14" }, view);
  return (t) => wash.setAttribute("opacity", (0.94 + Math.sin(t * 3.2) * 0.06).toFixed(3));
});

scene((view) => {
  const bits = [];
  for (let i = 0; i < 8; i++) {
    const x = 140 + i * 210;
    const y = i % 2 === 0 ? 880 : 910;
    const s = i % 2 === 0 ? 0.62 : 0.5;
    const g = i % 2 === 0 ? horse(view, { x, y, s, flip: true }).g : man(view, { x, y, s, flip: true });
    bits.push({ g, x, y, s });
  }
  return (t, u) => {
    bits.forEach((item) => {
      const x = item.x + ease(u) * 220;
      item.g.setAttribute("transform", `translate(${x} ${item.y}) scale(${-item.s} ${item.s})`);
    });
  };
});

scene((view) => buildMap(view, 2));

scene((view) => {
  el("path", { d: "M0,760 C400,700 800,800 1200,720 C1500,680 1700,740 1920,700 L1920,1080 L0,1080 Z", fill: "#10160f" }, view);
  const fires = [];
  for (let i = 0; i < 9; i++) {
    const g = el("g", { transform: `translate(${240 + i * 170} 730)` }, view);
    g.innerHTML = `
      <ellipse class="glow" cx="0" cy="8" rx="36" ry="12" fill="#ffb15a" opacity="0" filter="url(#soft)"/>
      <path class="flame" d="M0,6 C-12,-16 -6,-40 0,-58 C6,-40 12,-16 0,6 Z" fill="#ff5a28" opacity="0"/>
    `;
    fires.push(g);
  }
  return (t, u) => {
    fires.forEach((g, i) => {
      const on = clamp01(u * 9 - i);
      const flick = 0.85 + Math.sin(t * 7 + i) * 0.15;
      g.querySelector(".flame").setAttribute("opacity", on.toFixed(3));
      g.querySelector(".flame").setAttribute("transform", `scale(${flick.toFixed(2)})`);
      g.querySelector(".glow").setAttribute("opacity", (on * 0.85).toFixed(3));
    });
  };
});

scene((view) => {
  const rank = soldiers(view, { x: 280, y: 960, cols: 5, rows: 1, gapX: 280, gapY: 0, s: 0.85, armUp: true });
  ground(view, 980);
  return (t, u) => {
    const s = lerp(0.92, 1, ease(u));
    rank.setAttribute("transform", `translate(960 960) scale(${s}) translate(-960 -960)`);
  };
});

scene((view) => {
  el("circle", { cx: 1540, cy: 220, r: 36, fill: "#e7e0c8" }, view);
  const walkers = [0, 1, 2].map((i) => {
    const g = el("g", {}, view);
    man(g, { x: 0, y: 0, s: 0.8, flip: true });
    el("rect", { x: -8, y: -150, width: 28, height: 22, rx: 2, fill: "#6a5438" }, g);
    return g;
  });
  ground(view, 900);
  return (t, u) => {
    walkers.forEach((g, i) => g.setAttribute("transform", `translate(${1180 - u * 160 - i * 220} 900)`));
  };
});

scene((view) => {
  const mount = horse(view, { x: 1180, y: 900, s: 1.15 });
  const scholar = man(view, { x: 820, y: 920, s: 1.05 });
  ground(view, 940);
  return (t, u) => {
    const shake = u > 0.35 ? Math.sin(t * 42) * 8 * (u - 0.35) : 0;
    view.setAttribute("transform", `translate(${shake.toFixed(1)} ${(-shake * 0.4).toFixed(1)})`);
    mount.g.setAttribute("opacity", "1");
    scholar.setAttribute("opacity", "1");
  };
});

scene((view) => {
  man(view, { x: 360, y: 960, s: 0.85 });
  man(view, { x: 1500, y: 980, s: 1.7, rim: true, helm: true, cape: "#9d1c28" });
  ground(view, 990);
  return (t) => view.setAttribute("transform", drift(t, 8));
});

scene((view) => {
  const pair = el("g", {}, view);
  kneel(pair, { x: 700, y: 820, s: 1.7, flip: true });
  kneel(pair, { x: 1220, y: 820, s: 1.7 });
  el("rect", { x: 860, y: 760, width: 200, height: 18, rx: 2, fill: "#6a5438" }, pair);
  txt(pair, "宋高宗", 700, 900, 32, GOLD, "middle", 2);
  txt(pair, "秦桧", 1220, 900, 32, GOLD, "middle", 2);
  return (t, u) => {
    const s = lerp(1, 1.16, ease(u));
    pair.setAttribute("transform", `translate(960 700) scale(${s}) translate(-960 -700)`);
  };
});

scene((view) => {
  el("rect", { width: 1920, height: 1080, fill: "#141c24" }, view);
  kneel(view, { x: 960, y: 820, s: 1.5, fill: "#07090c" });
  for (let i = 0; i < 13; i++) el("rect", { x: 280 + i * 110, y: 80, width: 16, height: 1000, fill: "#31404e" }, view);
  return (t, u) => view.setAttribute("transform", `translate(${lerp(40, 0, ease(u))} 0)`);
});

scene((view) => {
  const body = el("g", { transform: "translate(960 860) scale(1.45)", fill: "#f3ead7" }, view);
  body.innerHTML = `
    <circle cx="0" cy="-300" r="42"/>
    <path d="M-110,-250 C-140,-150 -100,-10 -36,24 L36,24 C100,-10 140,-150 110,-250 C64,-214 28,-226 0,-226 C-28,-226 -64,-214 -110,-250 Z"/>
  `;
  const chars = ["尽", "忠", "报", "国"].map((ch, i) => txt(view, ch, 840 + i * 80, 620, 64, "#c43838", "middle", 0));
  return (t, u) => {
    chars.forEach((node, i) => node.setAttribute("opacity", clamp01(u * 4.2 - i).toFixed(3)));
    view.setAttribute("transform", drift(t, 6));
  };
});

scene((view) => {
  man(view, { x: 460, y: 900, s: 1.35 });
  el("rect", { x: 1120, y: 460, width: 420, height: 300, fill: "none", stroke: "#8a7764", "stroke-width": 3 }, view);
  el("rect", { x: 1240, y: 730, width: 180, height: 16, fill: "#8a7764" }, view);
  ground(view, 940);
  return (t) => view.setAttribute("transform", drift(t, 6));
});

scene((view) => {
  const cracks = ["M960,560 L780,680 L620,980", "M960,560 L1160,700 L1360,1000", "M960,560 L960,180", "M960,560 L700,480 L380,300", "M960,560 L1240,460 L1600,280", "M960,560 L820,760 L560,820"].map((d) => el("path", { d, fill: "none", stroke: "#c43838", "stroke-width": 3 }, view));
  const lengths = cracks.map((p) => p.getTotalLength());
  return (t, u) => {
    cracks.forEach((p, i) => {
      p.setAttribute("stroke-dasharray", String(lengths[i]));
      p.setAttribute("stroke-dashoffset", (lengths[i] * (1 - clamp01(u * 1.3 - i * 0.08))).toFixed(1));
    });
  };
});

scene((view) => {
  el("rect", { width: 1920, height: 1080, fill: "#10161c" }, view);
  el("polygon", { points: "900,0 1060,0 1280,1080 680,1080", fill: "#f3ead7", opacity: 0.16 }, view);
  kneel(view, { x: 980, y: 900, s: 1.2, fill: "#d9d0c4" });
  const word = txt(view, "狱不成", 960, 620, 80, PAPER, "middle", 8);
  return (t, u) => {
    const wobble = u * u * 28;
    word.setAttribute("transform", `translate(960 620) skewX(${wobble.toFixed(1)}) scale(${(1 + u * 0.18).toFixed(3)} ${Math.max(0.25, 1 - u * 0.6).toFixed(3)}) translate(-960 -620)`);
    word.setAttribute("opacity", (1 - clamp01((u - 0.72) / 0.28)).toFixed(3));
  };
});

scene((view) => {
  const lamp = candle(view, 960, 820, 2.4);
  return (t, u) => lamp.set(1 - ease(clamp01((u - 0.2) / 0.7)), t);
});

scene((view) => {
  flag(view, { x: 480, y: 900, s: 1.2 });
  soldiers(view, { x: 860, y: 920, cols: 3, rows: 1, gapX: 220, gapY: 0, s: 0.85, armUp: true, flip: true });
  ground(view, 940);
  return (t, u) => view.setAttribute("transform", drift(t, 8));
});

scene((view) => {
  el("rect", { width: 1920, height: 1080, fill: "url(#lake)" }, view);
  const pagoda = el("g", { transform: "translate(1180 760)", fill: "#071416" }, view);
  let roofs = "";
  for (let i = 0; i < 5; i++) {
    const w = 78 - i * 12;
    const y = -i * 42;
    roofs += `<polygon points="${-w - 18},${y} ${w + 18},${y} ${w},${y - 18} ${-w},${y - 18}"/>`;
    roofs += `<rect x="${-w + 10}" y="${y - 40}" width="${(w - 10) * 2}" height="20"/>`;
  }
  pagoda.innerHTML = `${roofs}<rect x="-6" y="-230" width="12" height="24"/>`;
  const willows = [
    el("g", { transform: "translate(420 860)", fill: "none", stroke: "#071416", "stroke-width": 4 }, view),
    el("g", { transform: "translate(680 900)", fill: "none", stroke: "#071416", "stroke-width": 4 }, view),
  ];
  willows.forEach((g) => {
    g.innerHTML = `
      <path d="M0,-210 L0,-30" stroke-width="7"/>
      <path d="M0,-190 C-36,-150 -48,-70 -22,10"/>
      <path d="M0,-180 C34,-140 52,-60 20,16"/>
      <path d="M0,-160 C-12,-110 -18,-40 6,24"/>
      <path d="M0,-200 C18,-160 22,-90 8,4"/>
    `;
  });
  const water = [];
  for (let i = 0; i < 7; i++) water.push(el("line", { stroke: "#d5ece8", "stroke-width": 2, opacity: 0.45 }, view));
  return (t) => {
    water.forEach((ln, i) => {
      const y = 640 + i * 48;
      const a = Math.sin(t * 0.7 + i) * 14;
      ln.setAttribute("x1", 80 + a);
      ln.setAttribute("x2", 1840 - a);
      ln.setAttribute("y1", y);
      ln.setAttribute("y2", y + Math.sin(t + i) * 3);
    });
  };
});

scene((view) => {
  const mu = txt(view, "武穆", 680, 520, 120, PAPER, "middle", 12);
  const muYear = txt(view, "淳熙六年", 680, 590, 28, GOLD, "middle", 3);
  const wang = txt(view, "鄂王", 1240, 520, 120, PAPER, "middle", 12);
  const wangYear = txt(view, "嘉定四年", 1240, 590, 28, GOLD, "middle", 3);
  return (t, u) => {
    const a = clamp01(u / 0.28);
    const b = clamp01((u - 0.42) / 0.28);
    mu.setAttribute("opacity", a.toFixed(3));
    muYear.setAttribute("opacity", a.toFixed(3));
    wang.setAttribute("opacity", b.toFixed(3));
    wangYear.setAttribute("opacity", b.toFixed(3));
    if (b > 0.4) wang.setAttribute("filter", "url(#glow)");
  };
});

scene((view) => {
  const names = ["秦桧", "王氏", "万俟卨", "张俊"];
  const figs = names.map((name, i) => {
    const x = 360 + i * 400;
    const g = el("g", {}, view);
    kneel(g, { x: 0, y: 0, s: 1.35, fill: "#8a8176" });
    const label = txt(g, name, 0, 70, 32, GOLD, "middle", 2);
    g.setAttribute("transform", `translate(${x} 780)`);
    return { g, label };
  });
  ground(view, 860);
  return (t, u) => {
    figs.forEach((fig, i) => {
      const on = clamp01(u * 4 - i);
      fig.g.setAttribute("opacity", (0.2 + on * 0.8).toFixed(3));
      fig.label.setAttribute("opacity", on.toFixed(3));
    });
  };
});

scene((view) => {
  const frieze = el("g", {}, view);
  txt(frieze, "冻死不拆屋，饿死不卤掠", 520, 240, 48, PAPER, "middle", 3);
  soldiers(frieze, { x: 160, y: 860, cols: 5, rows: 1, gapX: 150, gapY: 0, s: 0.7, spear: true, fill: "#d5dde6" });
  txt(frieze, "撼山易，撼岳家军难", 1680, 240, 48, PAPER, "middle", 3);
  soldiers(frieze, { x: 1320, y: 860, cols: 5, rows: 1, gapX: 140, gapY: 0, s: 0.62, spear: true });
  return (t, u) => frieze.setAttribute("transform", `translate(${lerp(40, -700, ease(u))} 0)`);
});

scene((view) => {
  el("rect", { x: 220, y: 280, width: 1480, height: 620, rx: 8, fill: "#e7c98a" }, view);
  el("rect", { x: 250, y: 310, width: 1420, height: 560, fill: "#f3dfb0" }, view);
  for (let i = 0; i < 12; i++) {
    el("rect", { x: 280 + i * 114, y: 620, width: 42, height: 150, rx: 3, fill: "#c42828", stroke: GOLD, "stroke-width": 2 }, view);
  }
  horse(view, { x: 860, y: 760, s: 0.85, fill: "#1a120e" });
  man(view, { x: 820, y: 640, s: 0.48, fill: "#1a120e", helm: true });
  return (t, u) => view.setAttribute("transform", `translate(${lerp(-30, 20, u)} 0)`);
});

scene((view) => {
  const rays = el("g", { stroke: GOLD, "stroke-width": 2, opacity: 0.4 }, view);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    el("line", { x1: 960, y1: 540, x2: 960 + Math.cos(a) * 1200, y2: 540 + Math.sin(a) * 1200 }, rays);
  }
  const chars = ["尽", "忠", "报", "国"].map((ch) => txt(view, ch, 0, 0, 88, RED, "middle", 0));
  const from = [[380, 280], [1540, 260], [360, 860], [1560, 840]];
  const to = [[700, 590], [900, 590], [1100, 590], [1300, 590]];
  return (t, u) => {
    const k = ease(clamp01(u / 0.7));
    chars.forEach((node, i) => {
      const x = lerp(from[i][0], to[i][0], k);
      const y = lerp(from[i][1], to[i][1], k);
      node.setAttribute("x", x);
      node.setAttribute("y", y);
      node.setAttribute("opacity", (0.35 + k * 0.65).toFixed(3));
    });
    rays.setAttribute("opacity", (k * 0.55).toFixed(3));
    rays.setAttribute("transform", `rotate(${(t * 8).toFixed(2)} 960 540)`);
  };
});

scene((view) => {
  const panels = [
    { id: "clipA", x: 90, label: "汤阴" },
    { id: "clipB", x: 690, label: "郾城" },
    { id: "clipC", x: 1290, label: "班师" },
  ];
  panels.forEach((p) => {
    const clip = el("clipPath", { id: p.id }, defs);
    el("rect", { x: p.x, y: 180, width: 520, height: 720 }, clip);
  });
  const a = el("g", { "clip-path": "url(#clipA)" }, view);
  el("rect", { x: 90, y: 180, width: 520, height: 720, fill: "url(#dusk)" }, a);
  house(a, 300, 620, 0.8);
  ox(a, 460, 760, 0.9);
  const b = el("g", { "clip-path": "url(#clipB)" }, view);
  el("rect", { x: 690, y: 180, width: 520, height: 720, fill: "#1a120e" }, b);
  horse(b, { x: 980, y: 700, s: 0.8, armor: true });
  el("polygon", { points: "900,640 980,760 940,760", fill: RED }, b);
  const c = el("g", { "clip-path": "url(#clipC)" }, view);
  el("rect", { x: 1290, y: 180, width: 520, height: 720, fill: "#140e0e" }, c);
  flag(c, { x: 1460, y: 760, s: 0.7 });
  man(c, { x: 1620, y: 780, s: 0.55, flip: true, spear: true });
  panels.forEach((p) => txt(view, p.label, p.x + 260, 250, 32, GOLD, "middle", 4));
  el("line", { x1: 670, y1: 200, x2: 670, y2: 880, stroke: GOLD, "stroke-width": 2 }, view);
  el("line", { x1: 1250, y1: 200, x2: 1250, y2: 880, stroke: GOLD, "stroke-width": 2 }, view);
  return () => {};
});

scene((view) => {
  const fig = man(view, { x: 1380, y: 1020, s: 2.6, cape: "#2a1812", spear: true });
  return (t, u) => {
    const inn = ease(clamp01((u - 0.42) / 0.16));
    fig.setAttribute("opacity", inn.toFixed(3));
    fig.setAttribute("transform", `translate(1380 1020) scale(2.6)`);
  };
});

scene(() => () => {});

function caption(text) {
  capBg.setAttribute("opacity", text ? "1" : "0");
  setLines(cap, text ? [{ t: text, size: 36, track: 1 }] : null, 960, 1000, 36, 44);
}
function corner(text) {
  setLines(label, text ? [{ t: text, size: 28, fill: GOLD, track: 2 }] : null, 1780, 92, 28, 36, "end");
}
function heroLines(lines, x, y, size, gap) {
  setLines(hero, lines, x, y, size, gap, "middle");
}

function typography(i, u) {
  hero.setAttribute("transform", "");
  hero.setAttribute("opacity", "1");
  setLines(hero, null);
  caption("");
  corner("");
  setLines(caveat, null);
  if (i === 0) {
    heroLines([
      { t: "眼看仗就要打赢了，", opacity: clamp01(u / 0.16), size: 64 },
      { t: "十二道金牌，叫你撤兵——", opacity: clamp01((u - 0.24) / 0.16), size: 60 },
      { t: "你撤吗？", fill: GOLD, size: 96, opacity: clamp01((u - 0.52) / 0.14), track: 6 },
    ], 960, 430, 64, 120);
  } else if (i === 1) {
    heroLines([{ t: "一天之内，连发十二道金牌", size: 48 }], 960, 220, 48, 60);
    corner("十二道");
  } else if (i === 2) {
    heroLines([
      { t: "十年之力", size: 72 },
      { t: "废于一旦", size: 72, fill: RED },
    ], 1420, 420, 72, 110);
    caption("他面朝东方，拜了两拜");
  } else if (i === 3) caption("他撤了。");
  else if (i === 4) {
    if (u < 0.48) caption("百姓拦马，放声大哭");
    else heroLines([{ t: "一年多后，他死于狱中", size: 64 }], 960, 220, 64, 80);
  }
  else if (i === 5) {
    const chars = ["尽", "忠", "报", "国"];
    heroLines([
      { spans: chars.map((ch, idx) => ({ t: ch, opacity: clamp01(u * 4 - idx) })), size: 100, track: 16 },
      { t: "岳飞", size: 60, fill: GOLD, opacity: clamp01((u - 0.4) / 0.15), track: 14 },
    ], 960, 250, 100, 120);
    setLines(label, [{ t: "知识大赏", size: 22, fill: "#a89880", track: 6, opacity: clamp01(u / 0.2) }], 80, 72, 22, 28, "start");
  } else if (i === 6) {
    caption("汤阴。农家的孩子。");
    corner("汤阴");
  } else if (i === 7) {
    caption("还没成年，就能挽开三百斤的弓。");
    corner("《宋史》");
  } else if (i === 8) {
    heroLines([{ t: "北宋，亡了。", size: 84, fill: RED }], 960, 220, 84, 90);
    corner("1127 · 汴京");
  } else if (i === 9) {
    heroLines([
      { t: "一一二二年，投军", size: 60 },
      { t: "一一三〇年，收复建康", size: 60 },
    ], 960, 250, 60, 100);
    corner("1122 / 1130");
  } else if (i === 10) {
    caption("从小兵起步，三十二岁建节。");
    corner("绍兴四年");
  } else if (i === 11) heroLines([{ t: "冻死不拆屋，饿死不掳掠", size: 64 }], 960, 200, 64, 80);
  else if (i === 12) caption("百姓开门。没有一个人进去。");
  else if (i === 13) caption("一个兵拿了百姓一缕麻，当场斩首。");
  else if (i === 14) {
    caption("岳云练冲坡坠马，鞭子照样落下。");
    corner("岳云");
  } else if (i === 15) {
    heroLines([
      { t: "撼山易", size: 88 },
      { t: "撼岳家军难", size: 100, fill: "#ff6a2a" },
    ], 960, 300, 88, 130);
    caption("连金兵都说");
  }
  else if (i === 16) {
    caption("一一四〇年，金国撕毁和议。");
    corner("1140");
  } else if (i === 17) {
    caption("金军南下。他从鄂州向北。");
    corner("鄂州");
  } else if (i === 18) {
    caption("一万五千精骑，杀向郾城。");
    corner("一万五千 · 郾城");
  } else if (i === 19) heroLines([{ t: "拐子马", size: 120 }], 960, 280, 120, 120);
  else if (i === 20) caption("两军在郾城，迎头相撞。");
  else if (i === 21) caption("岳飞下令：步兵拿长刀，冲进马阵");
  else if (i === 22) {
    heroLines([{ t: "只砍马腿！", size: 108, fill: RED }], 960, 210, 108, 110);
    if (u > 0.72) {
      setLines(caveat, [{ t: "《宋史》说它们连在一起。另一说：只是两侧的骑兵。", size: 24, fill: "#c4b59a", opacity: clamp01((u - 0.72) / 0.1) }], 960, 1040, 24, 30);
    }
  } else if (i === 23) caption("郾城一战，金军大败。");
  else if (i === 24) {
    heroLines([{ t: "今已矣！", size: 96, fill: GOLD }], 960, 240, 96, 100);
    caption("金兀术的话。");
  } else if (i === 25) {
    caption("金军转扑颍昌。");
    corner("颍昌");
  } else if (i === 26) {
    caption("岳云率骑兵冲进去。");
    corner("岳云");
  } else if (i === 27) heroLines([{ t: "浴血", size: 180, fill: "#5a0010", track: 20 }], 960, 620, 180, 180);
  else if (i === 28) caption("金兀术的女婿被斩，金军溃逃。");
  else if (i === 29) {
    caption("兵锋直指汴京。");
    corner("郾城 · 颍昌");
  } else if (i === 30) caption("北方的义军，点起营火。");
  else if (i === 31) {
    heroLines([
      { t: "直抵黄龙府", size: 68 },
      { t: "与诸君痛饮尔", size: 68 },
    ], 960, 240, 68, 100);
    corner("《宋史》");
  } else if (i === 32) caption("金兀术准备放弃汴京，连夜北走。");
  else if (i === 33) caption("四太子别走，岳飞就要退兵。");
  else if (i === 34) {
    heroLines([
      { t: "自古未有权臣在内", size: 56 },
      { t: "而大将能立功于外", size: 56 },
    ], 960, 280, 56, 90);
    caption("拦马的书生，对金兀术这样说。");
    corner("金兀术 · 四太子");
  } else if (i === 35) caption("宋高宗与秦桧，一心求和。");
  else if (i === 36) {
    caption("先收回兵权。一一四一年，以谋反下狱。");
    corner("1141 · 谋反");
  } else if (i === 37) caption("他撕开衣服，背上是这四个字。");
  else if (i === 38) {
    caption("韩世忠问：证据在哪？");
    corner("韩世忠");
  } else if (i === 39) {
    const pop = 1 + Math.sin(Math.min(1, u * 3) * Math.PI) * 0.12;
    hero.setAttribute("transform", `translate(960 560) scale(${pop.toFixed(3)}) translate(-960 -560)`);
    heroLines([{ t: "莫须有", size: 140, fill: RED, track: 16 }], 960, 560, 140, 140);
    caption("秦桧的回答。");
  } else if (i === 40) {
    caption("腊月二十九，赐死狱中。");
    corner("1142 · 一月二十七");
  } else if (i === 41) {
    caption("岳云同日遇害，二十三岁。");
    corner("二十三岁");
  } else if (i === 42) {
    caption("二十年后，宋孝宗为他平反。");
    corner("一一六二年");
  } else if (i === 43) {
    caption("以礼改葬，在西湖边上。");
    corner("西湖");
  } else if (i === 44) caption("追谥武穆。追封鄂王，是后来的事。");
  else if (i === 45) caption("墓前跪着这四个人。");
  else if (i === 46) caption("传下来的，是这两句。");
  else if (i === 47) heroLines([
    { t: "十二道金牌，召得回他的兵", size: 52 },
    { t: "召不回天下人的心", size: 56, fill: GOLD, opacity: clamp01((u - 0.28) / 0.18) },
  ], 960, 200, 52, 84);
  else if (i === 49) caption("从汤阴的田埂，到北伐，再到班师。");
  else if (i === 50) {
    heroLines([
      { t: "岳飞", size: 140, opacity: clamp01(u / 0.12) },
      { t: "1103 — 1142", size: 42, fill: "#fff6e8", opacity: clamp01((u - 0.18) / 0.1), track: 4 },
    ], 780, 500, 140, 120);
  }
}

function weights(t) {
  let i = 0;
  while (i < ENDS.length - 1 && t >= ENDS[i]) i += 1;
  const start = i === 0 ? 0 : ENDS[i - 1];
  let prev = -1;
  let w = 1;
  if (!HARD.has(i) && !(i > 0 && HARD.has(i - 1)) && i > 0 && t - start < 0.18) {
    prev = i - 1;
    w = (t - start) / 0.18;
  }
  const end = ENDS[i];
  return { i, prev, w, u: clamp01((t - start) / (end - start)) };
}

function draw(t) {
  if (t >= 176.6) {
    cut.setAttribute("opacity", "1");
    return;
  }
  cut.setAttribute("opacity", "0");
  flash.setAttribute("opacity", "0");
  const frame = weights(t);
  paintSky(skyMode(frame.i), t);
  scenes.forEach((s, idx) => {
    let op = 0;
    if (idx === frame.i) op = frame.prev >= 0 ? frame.w : 1;
    else if (idx === frame.prev) op = 1 - frame.w;
    s.root.setAttribute("opacity", op.toFixed(3));
    s.root.style.display = op < 0.004 ? "none" : "";
  });
  if (frame.prev >= 0) scenes[frame.prev].update(t, 1);
  scenes[frame.i].update(t, frame.u);
  typography(frame.i, frame.u);
}

let booted = false;
function boot() {
  if (booted) return;
  booted = true;
  if (scenes.length !== 52) {
    console.error("scene count", scenes.length);
    return;
  }
  window.DUR = DUR;
  window.render = draw;
  window.READY = true;
  draw(0);
  if (location.hash === "#play") {
    const t0 = performance.now();
    const loop = (now) => {
      draw(((now - t0) / 1000) % DUR);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
document.fonts.ready.then(boot);
setTimeout(boot, 1500);

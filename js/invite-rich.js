// The "premium" invitations: satin, velvet, embroidery and painted scenes, all made in the browser on a canvas.
// Nothing here is a photo or a downloaded picture, so there is no artwork to license.
import { THEMES, safeColor, groom, bride } from "./invite-art.js";
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
const TAU = Math.PI * 2, rgb = (h) => (h.length === 4 ? [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };
const board = (w, h, k = 2) => { const c = document.createElement("canvas"); c.width = w * k; c.height = h * k; const g = c.getContext("2d"); g.scale(k, k); return [c, g]; };

/* ---------- cloth ---------- */
// Folds are a sum of waves; each pixel is lit by the slope of the cloth.
export function cloth(w, h, dark, base, light, { folds = 1, sheen = 1, grain = 0, seedN = 3 } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h), D = rgb(dark), B = rgb(base), L = rgb(light);
  const p = Array.from({ length: 6 }, (_, i) => { const s = Math.sin((i + 1) * 12.9898 * seedN) * 43758.5453, q = s - Math.floor(s); return { a: (q - .5) * .9 + (i % 2 ? .25 : -.2), f: (.006 + q * .012 + i * .0035) * folds, o: q * 9, m: 1 / (1 + i * .55) }; });
  const ht = (x, y) => { let z = 0; const wx = x + Math.sin(y * .011 + seedN) * 26, wy = y + Math.sin(x * .013) * 22; for (const k of p) z += Math.sin((wx * Math.cos(k.a) + wy * Math.sin(k.a)) * k.f * TAU + k.o) * k.m; return z; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const z = ht(x, y), dx = ht(x + 2, y) - z, dy = ht(x, y + 2) - z; let l = .5 - dx * 1.9 - dy * 1.5;
    if (grain) l += (Math.random() - .5) * grain;
    l = Math.max(0, Math.min(1, l)); const hi = Math.max(0, (l - .62) / .38) ** 1.6 * sheen, lo = Math.max(0, (.52 - l) / .52);
    for (let k = 0; k < 3; k++) im.data[i + k] = B[k] + (L[k] - B[k]) * hi + (D[k] - B[k]) * lo * .8;
    im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

/* ---------- embroidery: every petal is laid in threads ---------- */
function petal(g, len, wid, col, tip) {
  g.save(); g.shadowColor = "rgba(40,10,40,.45)"; g.shadowBlur = 3; g.shadowOffsetY = 1.5; g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wid, -len * .3, wid, -len * .9, 0, -len); g.bezierCurveTo(-wid, -len * .9, -wid, -len * .3, 0, 0); g.fill(); g.restore();
  const n = Math.max(8, wid * 1.6 | 0); g.lineWidth = Math.max(.7, wid / 13); g.lineCap = "round";
  for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, e = Math.sqrt(1 - t * t * .92); g.strokeStyle = mix(col, i % 2 ? tip : "#ffffff", .22 + rnd() * .5); g.beginPath(); g.moveTo(t * wid * .16, -len * .08); g.quadraticCurveTo(t * wid * .95, -len * .5, t * wid * .5, -len * (.42 + .54 * e)); g.stroke(); }
}
const bead = (g, x, y, r, hi = "#fff8dc", c = "#d9a441", lo = "#7a4b10") => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, hi); q.addColorStop(.45, c); q.addColorStop(1, lo); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const pearl = (g, x, y, r) => bead(g, x, y, r, "#ffffff", "#f1e6ea", "#a08c98");
export function bloom(g, x, y, r, col, tip) {
  g.save(); g.translate(x, y); g.rotate(R(0, 1));
  for (let ring = 0; ring < 3; ring++) { const n = 8 - ring * 2, k = 1 - ring * .3; for (let i = 0; i < n; i++) { g.save(); g.rotate((i + ring * .5) / n * TAU); petal(g, r * k, r * .4 * k, ring % 2 ? mixHex(col, tip, .35) : col, tip); g.restore(); } }
  for (let i = 0; i < 7; i++) bead(g, Math.cos(i / 7 * TAU) * r * .14, Math.sin(i / 7 * TAU) * r * .14, r * .075); bead(g, 0, 0, r * .09); g.restore();
}
const mixHex = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const leaf = (g, x, y, a, l, col) => { g.save(); g.translate(x, y); g.rotate(a); petal(g, l, l * .24, col, "#f3e2a0"); g.strokeStyle = "rgba(255,240,190,.8)"; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .9); g.stroke(); g.restore(); };
function vine(g, pts, pal, size = 1) { // a gold stem with leaves, buds and pearls along it
  g.strokeStyle = "#9c6a1c"; g.lineWidth = 2.6; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.strokeStyle = "#ffe6a3"; g.lineWidth = 1; g.stroke();
  pts.forEach(([x, y], i) => { if (i % 3 === 1) { const s = i % 2 ? 1 : -1; leaf(g, x, y, s * 1.1 + R(-.3, .3), R(17, 25) * size, pal.leaf[i % pal.leaf.length]); } if (i % 7 === 3) pearl(g, x + R(-7, 7), y + R(-5, 5), 2.6); });
}
// Embroidered border for a 390 x 800 card: corners, side vines and a garden along the foot.
export function border(g, W, H, pal, { foot = 1 } = {}) {
  for (const s of [0, 1]) {
    g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); }
    vine(g, Array.from({ length: 34 }, (_, i) => [17 + Math.sin(i * .55) * 9, 60 + i * (H - 190) / 34]), pal);
    vine(g, Array.from({ length: 15 }, (_, i) => [40 + i * 9, 20 + Math.sin(i * .7) * 7]), pal, .8);
    bloom(g, 36, 40, 31, pal.a, pal.b); bloom(g, 86, 26, 19, pal.c, pal.b); bloom(g, 24, 98, 18, pal.c, pal.a); bloom(g, 20, H * .4, 15, pal.a, pal.b); bloom(g, 19, H * .58, 13, pal.c, pal.b);
    if (foot) { for (let i = 0; i < 15; i++) leaf(g, 8 + i * 13, H - 22 - rnd() * 20, R(-.8, .8), R(26, 44), pal.leaf[i % pal.leaf.length]); bloom(g, 34, H - 92, 27, pal.c, pal.b); bloom(g, 44, H - 38, 38, pal.a, pal.b); bloom(g, 102, H - 34, 29, pal.c, pal.a); bloom(g, 152, H - 25, 24, pal.a, pal.b); }
    g.restore();
  }
  for (let x = 6; x < W; x += 9) { bead(g, x, 5, 2.6); bead(g, x, H - 5, 2.6); } for (let y = 6; y < H; y += 9) { bead(g, 5, y, 2.6); bead(g, W - 5, y, 2.6); }
}

/* ---------- paint ---------- */
const wash = (g, W, y0, y1, stops) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, c]) => q.addColorStop(t, c)); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0); };
const glow = (g, x, y, r, c, a = 1) => { const [p, q, s] = rgb(c), f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${p},${q},${s},${a})`); f.addColorStop(1, `rgba(${p},${q},${s},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
const clouds = (g, W, y0, y1, c, n = 16) => { for (let i = 0; i < n; i++) { const x = R(-30, W + 30), y = R(y0, y1), l = R(50, 130); for (let k = 0; k < 14; k++) glow(g, x + R(-l, l), y + R(-7, 7) + Math.abs(k - 7) * .6, R(14, 34), c, .1); } };
const dabs = (g, x, y, rx, ry, cols, n, s = 5) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), d = Math.sqrt(rnd()), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d, lit = (1 - (py - y) / ry) / 2 + (px - x) / rx * .15; g.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor(lit * cols.length + R(-.7, .7))))]; g.globalAlpha = R(.55, .95); g.beginPath(); g.ellipse(px, py, R(s * .5, s), R(s * .25, s * .55), R(0, 3), 0, TAU); g.fill(); } g.globalAlpha = 1; };
const hill = (g, W, H, y, amp, c1, c2, o) => { const q = g.createLinearGradient(0, y - amp, 0, y + amp * 2.4); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, y - Math.sin(x * .012 + o) * amp - Math.sin(x * .031 + o * 2) * amp * .35 - Math.sin(x * .09 + o) * amp * .06); g.lineTo(W, H); g.fill(); };
function dome(g, x, y, r, a, b) { const q = g.createLinearGradient(x - r, 0, x + r, 0); q.addColorStop(0, b); q.addColorStop(.35, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.25, y - r * .75, x - r * .5, y - r * 1.1, x, y - r * 1.5); g.bezierCurveTo(x + r * .5, y - r * 1.1, x + r * 1.25, y - r * .75, x + r, y); g.fill(); g.strokeStyle = "#e6b750"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y - r * 1.45); g.lineTo(x, y - r * 1.95); g.stroke(); bead(g, x, y - r * 1.62, r * .1 + .6); }
const arch = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * .55); g.quadraticCurveTo(x - w / 2, y - h * .85, x, y - h); g.quadraticCurveTo(x + w / 2, y - h * .85, x + w / 2, y - h * .55); g.lineTo(x + w / 2, y); g.closePath(); };
function palace(g, cx, y, k, a, b, lit) { // a lake palace: three storeys of arches, corner pavilions, domes
  const box = (x, w, h, y0 = y) => { const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, a); q.addColorStop(.6, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x - w / 2, y0 - h, w, h); g.fillStyle = b; g.fillRect(x - w / 2 - 2 * k, y0 - h - 3 * k, w + 4 * k, 3 * k); };
  const row = (x, w, n, y0, aw, ah) => { for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + .5) * w / n; arch(g, px, y0, aw, ah); g.fillStyle = b; g.fill(); arch(g, px, y0, aw * .7, ah * .86); g.fillStyle = lit; g.globalAlpha = R(.7, 1); g.fill(); g.globalAlpha = 1; } };
  const chhatri = (x, y0, s) => { g.fillStyle = a; for (const d of [-1, 0, 1]) g.fillRect(x + d * s * .7 - s * .09, y0 - s * 1.2, s * .18, s * 1.2); g.fillStyle = b; g.fillRect(x - s, y0 - s * 1.35, s * 2, s * .18); dome(g, x, y0 - s * 1.3, s * .82, a, b); };
  for (const s of [-1, 1]) { box(cx + s * 108 * k, 82 * k, 44 * k); row(cx + s * 108 * k, 78 * k, 6, y - 6 * k, 8 * k, 24 * k); box(cx + s * 142 * k, 26 * k, 62 * k); row(cx + s * 142 * k, 22 * k, 1, y - 30 * k, 10 * k, 20 * k); chhatri(cx + s * 142 * k, y - 65 * k, 10 * k); chhatri(cx + s * 100 * k, y - 47 * k, 8 * k); }
  box(cx, 140 * k, 66 * k); row(cx, 134 * k, 9, y - 6 * k, 9 * k, 25 * k); row(cx, 130 * k, 11, y - 40 * k, 6 * k, 15 * k); box(cx, 84 * k, 34 * k, y - 66 * k); row(cx, 78 * k, 5, y - 72 * k, 10 * k, 20 * k);
  for (const s of [-1, 1]) chhatri(cx + s * 60 * k, y - 69 * k, 9 * k); for (const s of [-1, 1]) chhatri(cx + s * 34 * k, y - 103 * k, 7 * k); dome(g, cx, y - 103 * k, 19 * k, a, b);
}
const mirror = (c, g, W, y, h, tint, k = 2) => { // water: flip what is above, shake it, tint it
  for (let i = 0; i < h; i += 2) { const o = Math.sin(i * .5) * (1 + i * .03) + R(-1, 1); g.globalAlpha = .75 - i / h * .35; g.drawImage(c, 0, (y - i * .9 - 2) * k, W * k, 2 * k, o, y + i, W, 2.2); } g.globalAlpha = .34; g.fillStyle = tint; g.fillRect(0, y, W, h); g.globalAlpha = 1;
  for (let i = 0; i < 90; i++) { const t = rnd(), yy = y + t * h; g.strokeStyle = `rgba(255,240,225,${R(.12, .5)})`; g.lineWidth = .6 + t; g.beginPath(); const x = R(0, W); g.moveTo(x, yy); g.lineTo(x + R(6, 30) * (.4 + t), yy); g.stroke(); }
};
const paper = (g, W, H, a = .05) => { for (let i = 0; i < W * H / 26; i++) { g.fillStyle = rnd() > .5 ? `rgba(255,255,255,${a})` : `rgba(60,30,20,${a})`; g.fillRect(rnd() * W, rnd() * H, R(.6, 2), R(.6, 2)); } };

/* ---------- the couple from behind ---------- */
export function pairBack(a = {}, b = {}) {
  const c1 = safeColor(b.outfit, "#c2476b"), c2 = safeColor(b.accent, "#f0b6c6"), s = safeColor(a.outfit, "#f3e6cf"), t = safeColor(a.accent, "#c2476b"), G = "#e2b04a", dk = (h, n) => mixHex(h, "#1a0a14", n), lt = (h, n) => mixHex(h, "#ffffff", n), u = "p" + (Math.random() * 1e6 | 0);
  const pleat = Array.from({ length: 13 }, (_, i) => { const x = i / 12; return `<path d="M${112 - 24 + x * 48} 150Q${70 + x * 84} 260 ${6 + x * 196} ${392 + Math.sin(x * 3.14) * 14}" stroke="${i % 2 ? dk(c1, .28) : lt(c1, .22)}" stroke-width="${i % 2 ? 5 : 3}" fill="none" opacity=".55"/>`; }).join("");
  const booti = Array.from({ length: 58 }, (_, i) => { const r = Math.floor(i / 9), q = (i % 9) / 8, y = 215 + r * 27, sp = 24 + (y - 150) * .34; return `<path d="M${108 - sp + q * sp * 2} ${y}q3.500-6 0-11-3.500 5 0 11z" fill="${G}"/><circle cx="${108 - sp + q * sp * 2}" cy="${y + 3}" r="1.500" fill="#fff3cf"/>`; }).join("");
  return `<svg class="back-pair" viewBox="0 0 320 420" aria-hidden="true"><defs>
    <linearGradient id="${u}a"><stop stop-color="${dk(c1, .35)}"/><stop offset=".45" stop-color="${lt(c1, .12)}"/><stop offset="1" stop-color="${dk(c1, .4)}"/></linearGradient>
    <linearGradient id="${u}b"><stop stop-color="${lt(c2, .35)}" stop-opacity=".95"/><stop offset=".5" stop-color="${c2}" stop-opacity=".8"/><stop offset="1" stop-color="${dk(c2, .25)}" stop-opacity=".95"/></linearGradient>
    <linearGradient id="${u}c"><stop stop-color="${dk(s, .22)}"/><stop offset=".4" stop-color="${lt(s, .4)}"/><stop offset="1" stop-color="${dk(s, .32)}"/></linearGradient>
    <linearGradient id="${u}d"><stop stop-color="${dk(t, .3)}"/><stop offset=".45" stop-color="${lt(t, .15)}"/><stop offset="1" stop-color="${dk(t, .4)}"/></linearGradient></defs>
    <ellipse cx="150" cy="404" rx="150" ry="11" fill="#1a0a14" opacity=".3"/>
    <g><path d="M206 300l-3 96h20l5-90zM240 300l3 96h21l-2-96z" fill="${dk(s, .18)}"/><path d="M200 396h25v8q-14 5-27 0zM242 396h25l2 8q-13 5-27 0z" fill="#7a3f1c"/>
      <path d="M204 112q31-15 62 0 11 10 12 34l5 176q-48 17-97 0l5-176q2-24 13-34z" fill="url(#${u}c)"/><path d="M235 128v196" stroke="${dk(s, .35)}" stroke-width="1.600"/><path d="M187 312q48 16 96 0l1 11q-49 17-98 0z" fill="${G}"/>
      <path d="M206 106q29 15 58 0l2 10q-31 15-62 0z" fill="${G}"/>${Array.from({ length: 28 }, (_, i) => `<path d="M${200 + (i % 7) * 11.500} ${160 + Math.floor(i / 7) * 38 + (i % 2) * 12}q4-7 0-13-4 6 0 13z" fill="${G}" opacity=".6"/>`).join("")}
      <path d="M268 122q18 34 12 92" stroke="url(#${u}c)" stroke-width="23" fill="none" stroke-linecap="round"/><circle cx="279" cy="224" r="9" fill="#b67c55"/><path d="M203 124q-20 30-29 74" stroke="url(#${u}c)" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M222 92h26v18q-13 7-26 0z" fill="#a86f49"/><path d="M212 88q-2-38 23-40 25 2 23 40-10 12-23 12t-23-12z" fill="#1d110d"/><path d="M203 74q-5-52 34-54 37 3 31 54-32 13-65 0z" fill="url(#${u}d)"/>${[0, 1, 2, 3].map((i) => `<path d="M${205 + i * 4} ${70 - i * 13}q30 ${11 - i} ${61 - i * 8} 0" stroke="${dk(t, .35)}" stroke-width="2" fill="none"/>`).join("")}
      <path d="M255 66q19 24 15 112-10 5-19 0 6-66-7-106z" fill="url(#${u}d)"/><path d="M251 172q10 5 19 0v9q-10 5-19 0z" fill="${G}"/></g>
    <g><path d="M86 142q22-10 46 0 58 130 78 252-104 26-206 0 24-126 82-252z" fill="url(#${u}a)"/>${pleat}${booti}
      <path d="M4 384q104 27 206 0l2 14q-106 27-210 0z" fill="${G}"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${9 + i * 8.600}" cy="${393 + Math.sin(i / 23 * 3.140) * 13}" r="2.600" fill="${c1}"/>`).join("")}
      <path d="M134 118q28 22 41 74" stroke="${dk(c1, .1)}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M160 160q9 16 14 34" stroke="#c98f68" stroke-width="10" fill="none" stroke-linecap="round"/>${[0, 1, 2, 3].map((i) => `<path d="M${161 + i * 2.600} ${174 + i * 5}l11-5" stroke="${i % 2 ? G : c1}" stroke-width="3"/>`).join("")}<circle cx="176" cy="199" r="8" fill="#c98f68"/>
      <path d="M84 104q26-14 52 0l3 42q-29 11-58 0z" fill="${dk(c1, .12)}"/>
      <path d="M109 26q38 1 37 50 18 66 26 150 8 90 12 160-34 14-74 14t-78-14q8-96 24-168 12-56 17-142 0-49 36-50z" fill="url(#${u}b)"/>
      ${[-2, -1, 0, 1, 2].map((i) => `<path d="M${109 + i * 9} 70Q${109 + i * 19} 210 ${109 + i * 30} 392" stroke="${i % 2 ? "#fff" : dk(c2, .35)}" stroke-width="2.400" opacity=".35" fill="none"/>`).join("")}
      <path d="M73 76q0-49 36-50 38 1 37 50" stroke="${G}" stroke-width="4" fill="none"/><path d="M146 76q18 66 26 150 8 90 12 160M73 76q-5 86-17 142-16 72-24 168" stroke="${G}" stroke-width="4.500" fill="none"/><path d="M32 386q38 14 78 14t74-14l1 9q-34 15-75 15t-79-15z" fill="${G}"/>
      ${Array.from({ length: 40 }, (_, i) => { const y = 100 + Math.floor(i / 5) * 36, q = (i % 5) / 4 - .5, sp = 22 + (y - 80) * .24; return `<circle cx="${109 + q * sp * 2}" cy="${y + (i % 2) * 10}" r="1.900" fill="${G}"/>`; }).join("")}</g></svg>`;
}

/* ---------- the scenes ---------- */
const S = { W: 390, H: 844 };
const scenes = {}, openers = {}, dressers = {};
Object.assign(scenes, {
  resham() { const { W, H } = S, [c, g] = board(W, H); seed = 21; wash(g, W, 0, 470, [[0, "#7f7bd0"], [.35, "#b79ada"], [.7, "#f2b6c0"], [1, "#ffdcae"]]); glow(g, 285, 400, 150, "#fff0c0", .9); glow(g, 285, 400, 34, "#ffffff", 1); clouds(g, W, 120, 340, "#ffe3ea", 18); clouds(g, W, 60, 200, "#c9b3ee", 12);
    hill(g, W, 480, 418, 24, "#a08fc8", "#d7a9c6", 1); hill(g, W, 480, 444, 15, "#8478b2", "#b48cb4", 3); palace(g, 205, 470, 1, "#fff0dc", "#cf9f9a", "#ffd27a"); dabs(g, 30, 462, 60, 20, ["#4d5a72", "#6b7a80", "#94a08c"], 260); dabs(g, 372, 462, 50, 18, ["#4d5a72", "#6b7a80", "#94a08c"], 220); mirror(c, g, W, 471, 190, "#8c7cc4");
    wash(g, W, 655, H, [[0, "#f6e6e2"], [1, "#caa4b4"]]); g.strokeStyle = "rgba(150,100,130,.35)"; g.lineWidth = 1; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(195 + (i - 4) * 46, 655); g.lineTo(195 + (i - 4) * 120, H); g.stroke(); } for (const y of [672, 698, 738, 796]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = "#fff6f0"; g.fillRect(0, 604, W, 10); g.fillRect(0, 650, W, 8); for (let x = 12; x < W; x += 21) { const q = g.createLinearGradient(x - 5, 0, x + 5, 0); q.addColorStop(0, "#d9bcc2"); q.addColorStop(.4, "#ffffff"); q.addColorStop(1, "#c4a0ac"); g.fillStyle = q; g.beginPath(); g.ellipse(x, 632, 6, 14, 0, 0, TAU); g.fill(); g.fillRect(x - 3, 612, 6, 40); }
    for (const [x, y, rx, ry] of [[4, 600, 74, 96], [388, 610, 66, 86], [0, 70, 90, 74], [392, 60, 84, 70]]) { dabs(g, x, y, rx, ry, ["#3d6652", "#5c8a63", "#86ab72"], 420, 8); dabs(g, x, y, rx * .95, ry * .95, ["#a63a72", "#d8649a", "#f39cc0", "#ffd0e0"], 560, 7); } paper(g, W, H); return c; },
  makhmal() { const { W, H } = S, [c, g] = board(W, H); seed = 33; wash(g, W, 0, 520, [[0, "#7a3b52"], [.4, "#d9785a"], [.75, "#ffc274"], [1, "#ffeab8"]]); glow(g, 195, 480, 210, "#fff1b8", .95); glow(g, 195, 486, 36, "#ffffff", 1); clouds(g, W, 150, 420, "#ffd9a8", 20); hill(g, W, 520, 500, 12, "#b86a5a", "#e8a070", 2); mirror(c, g, W, 512, 170, "#d98a58");
    wash(g, W, 676, H, [[0, "#f7e6cc"], [1, "#c99b74"]]); g.fillStyle = "#fff8ea"; g.beginPath(); g.moveTo(150, 676); g.lineTo(240, 676); g.lineTo(330, H); g.lineTo(60, H); g.fill(); for (let i = 0; i < 150; i++) { g.fillStyle = ["#a3122e", "#d3405a", "#f3a0a8"][i % 3]; g.beginPath(); g.ellipse(R(70, 320), R(690, H), R(2, 5), R(1.5, 3), R(0, 3), 0, TAU); g.fill(); }
    g.lineWidth = 15; g.strokeStyle = "#fff3df"; g.beginPath(); g.moveTo(52, 690); g.lineTo(52, 300); g.bezierCurveTo(52, 170, 120, 128, 195, 118); g.bezierCurveTo(270, 128, 338, 170, 338, 300); g.lineTo(338, 690); g.stroke();
    for (let i = 0; i < 46; i++) { const t = i / 45 * Math.PI, x = 195 - Math.cos(t) * 146, y = 300 - Math.sin(t) * 182; dabs(g, x, y, 26, 22, ["#4f6b45", "#7d9462"], 26, 7); } for (let i = 0; i < 40; i++) { const t = i / 39 * Math.PI, x = 195 - Math.cos(t) * 146 + R(-9, 9), y = 300 - Math.sin(t) * 182 + R(-9, 9); bloom(g, x, y, R(10, 17), i % 3 ? "#fff1e2" : "#c2274a", i % 3 ? "#f0b98f" : "#ff8fa0"); } for (const [x, y] of [[52, 660], [338, 660]]) { dabs(g, x, y, 46, 50, ["#3f5a3a", "#6b8455"], 200, 8); for (let i = 0; i < 12; i++) bloom(g, x + R(-34, 34), y + R(-36, 30), R(10, 17), i % 3 ? "#fff1e2" : "#c2274a", "#ff9fa8"); }
    const v = cloth(90, 420, "#2f0410", "#7a0f28", "#e0566f", { folds: 1.5, seedN: 7 }); for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } g.beginPath(); g.moveTo(0, 0); g.lineTo(178, 0); g.bezierCurveTo(150, 150, 70, 270, 34, 380); g.bezierCurveTo(44, 540, 40, 700, 46, H); g.lineTo(0, H); g.clip(); g.drawImage(v, 0, 0, 190, H); g.restore(); g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } for (let i = 0; i < 8; i++) bead(g, 4 + i * 5.5, 384 + Math.sin(i * .5) * 4, 4); g.restore(); } paper(g, W, H, .03); return c; },
  baori() { const { W, H } = S, [c, g] = board(W, H); seed = 44; wash(g, W, 0, 300, [[0, "#0d1238"], [1, "#3a2f6e"]]); for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,245,220,${R(.3, 1)})`; g.beginPath(); g.arc(R(0, W), R(0, 230), R(.4, 1.5), 0, TAU); g.fill(); } glow(g, 306, 92, 90, "#fff0c8", .5); g.fillStyle = "#fff4d6"; g.beginPath(); g.arc(306, 92, 23, 0, TAU); g.fill(); palace(g, 195, 262, .92, "#c98f62", "#6e3f3a", "#ffcf6e");
    const rows = 9; c.lamps = []; for (let r = 0; r < rows; r++) { const y0 = 262 + (r / rows) ** 1.12 * 388, y1 = 262 + ((r + 1) / rows) ** 1.12 * 388, h = y1 - y0, n = 9 - Math.floor(r * .5), inset = r * 9; g.fillStyle = mix("#b87a52", "#6b3a34", r / rows); g.fillRect(inset, y0, W - inset * 2, h); g.fillStyle = "#4a2529"; g.fillRect(0, y0, inset, h); g.fillRect(W - inset, y0, inset, h); const w = (W - inset * 2) / n;
      for (let i = 0; i < n; i++) { const x = inset + i * w; g.fillStyle = mix("#8f5340", "#3d1f28", r / rows); g.beginPath(); g.moveTo(x, y1); g.lineTo(x + w / 2, y0 + 4); g.lineTo(x + w, y1); g.fill(); for (let k = 0; k < 4; k++) { const t = k / 4, yy = y1 - h * .9 * t; g.fillStyle = mix("#dca274", "#8a4f42", r / rows); g.fillRect(x + w / 2 * t, yy - 3, w / 2 * .27, 3); g.fillRect(x + w - w / 2 * t - w / 2 * .27, yy - 3, w / 2 * .27, 3); } c.lamps.push([x + w / 2, y0 + 5, r]); } g.fillStyle = "#e0ab7c"; g.fillRect(inset, y0, W - inset * 2, 3); }
    wash(g, W, 650, H, [[0, "#12385a"], [1, "#0a1c38"]]); mirror(c, g, W, 650, 90, "#123a60"); wash(g, W, 728, H, [[0, "#a86a48"], [1, "#5a2f2c"]]); g.strokeStyle = "rgba(50,20,20,.4)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(195 + (i - 4) * 52, 728); g.lineTo(195 + (i - 4) * 96, H); g.stroke(); } paper(g, W, H, .04); return c; },
  safar() { const { W, H } = S, [c, g] = board(W, H); seed = 55; wash(g, W, 0, 470, [[0, "#6fb6d6"], [.6, "#c9e4e2"], [1, "#ffe9c4"]]); clouds(g, W, 60, 280, "#ffffff", 20); hill(g, W, 520, 420, 30, "#9db79a", "#cdd3a4", 2); hill(g, W, 520, 456, 18, "#d79a74", "#e8b98c", 4);
    const pink = "#e58f78", dk = "#b85f52"; for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } g.fillStyle = pink; g.fillRect(0, 300, 112, 330); g.fillStyle = dk; g.fillRect(0, 294, 118, 9); g.fillRect(0, 452, 118, 7); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { arch(g, 22 + i * 35, 440 + r * 148, 25, 86); g.fillStyle = "#fff0dc"; g.fill(); arch(g, 22 + i * 35, 440 + r * 148, 18, 74); g.fillStyle = ["#2f7f86", "#8d3b56", "#e0a13a"][(i + r + s) % 3]; g.fill(); } for (let i = 0; i < 3; i++) dome(g, 22 + i * 36, 294, 13, "#fff0dc", "#e0a58c"); for (let i = 0; i < 40; i++) { g.fillStyle = "#fff0dc"; g.beginPath(); g.arc(4 + i * 2.8, 310 + Math.sin(i) * 2, 1, 0, TAU); g.fill(); } g.restore(); }
    g.fillStyle = pink; g.fillRect(112, 372, 166, 258); g.fillStyle = dk; g.fillRect(108, 366, 174, 9); arch(g, 195, 630, 112, 226); g.fillStyle = "#fff0dc"; g.fill(); arch(g, 195, 630, 96, 210); g.save(); g.clip(); wash(g, W, 400, 640, [[0, "#cfe6e2"], [1, "#ffe6b8"]]); hill(g, W, 640, 560, 16, "#b9a06a", "#d9b67c", 1); g.restore(); for (let i = 0; i < 5; i++) dome(g, 127 + i * 34, 366, i === 2 ? 20 : 12, "#fff0dc", "#e0a58c");
    wash(g, W, 628, H, [[0, "#e6bf8e"], [1, "#c98f64"]]); g.fillStyle = "#b98468"; g.beginPath(); g.moveTo(150, 628); g.lineTo(240, 628); g.lineTo(330, H); g.lineTo(60, H); g.fill(); g.setLineDash([16, 14]); g.strokeStyle = "#fff0d0"; g.lineWidth = 4; g.beginPath(); g.moveTo(195, 640); g.lineTo(195, H); g.stroke(); g.setLineDash([]); for (const [x, y] of [[14, 640], [376, 640]]) { dabs(g, x, y, 60, 48, ["#3f6b3e", "#63944c", "#98b860"], 420, 8); dabs(g, x, y, 52, 40, ["#d3366a", "#ff7fa0", "#ffd0da"], 220, 6); } for (let i = 0; i < 13; i++) { const x = 8 + i * 31; g.strokeStyle = "#8a4a2a"; for (let k = 0; k < 4; k++) bead(g, x, 6 + k * 11 + Math.sin(i / 12 * Math.PI) * 30, 6, "#ffe9a0", k % 2 ? "#f08a12" : "#ffb81f", "#b04a08"); } paper(g, W, H, .05); return c; },
});
export const auto = (cls = "auto", a = {}, b = {}) => `<svg class="${cls}" viewBox="0 0 220 190" aria-hidden="true"><ellipse cx="112" cy="178" rx="98" ry="8" fill="#2a1410" opacity=".3"/><path d="M20 128V74q0-46 52-50h72q40 6 56 56l8 48z" fill="#1f7a55"/><path d="M20 74q0-46 52-50h72q40 6 56 56H20z" fill="#ffc93b"/><path d="M34 82h62v40H34zM104 82h78l10 34h-88z" fill="#24313f"/><path d="M104 82h78l4 13h-82z" fill="#fff" opacity=".16"/>
  <circle cx="66" cy="100" r="13" fill="#d9a077"/><path d="M50 104q-2-24 16-25 19 1 17 27-3-14-15-18-12 3-18 16z" fill="${safeColor(b.outfit, "#d1365f")}"/><path d="M50 124q4-16 16-14 14-1 18 14z" fill="${safeColor(b.outfit, "#d1365f")}"/><circle cx="128" cy="99" r="13" fill="#c98d62"/><path d="M114 96q0-19 15-19t14 19q-14-7-29 0z" fill="${safeColor(a.accent, "#d1365f")}"/><path d="M110 124q4-16 18-14 14-1 18 14z" fill="${safeColor(a.outfit, "#f6e7d6")}"/><path d="M61 102q5 5 10 0M123 101q5 5 10 0" stroke="#5a2418" stroke-width="2" fill="none"/>
  <path d="M14 126h194q6 20-4 30H22q-12-12-8-30z" fill="#1f7a55"/><path d="M14 126h194l1 7H13z" fill="#ffc93b"/>${Array.from({ length: 13 }, (_, i) => `<circle cx="${22 + i * 14.500}" cy="${128 + Math.abs(Math.sin(i * 1.050)) * 13}" r="6.500" fill="${i % 2 ? "#ff8a1f" : "#ffd23f"}" stroke="#b04a08"/>`).join("")}<g class="wheel"><circle cx="52" cy="160" r="19" fill="#1b1b22"/><circle cx="52" cy="160" r="8" fill="#d9dde2"/><path d="M52 145v30M37 160h30" stroke="#8d95a0" stroke-width="3"/></g><g class="wheel"><circle cx="176" cy="160" r="19" fill="#1b1b22"/><circle cx="176" cy="160" r="8" fill="#d9dde2"/><path d="M176 145v30M161 160h30" stroke="#8d95a0" stroke-width="3"/></g><circle cx="204" cy="112" r="7" fill="#fff3b0"/><path d="M22 58q-16 6-18 20 10-2 18-10z" fill="#d1365f"/></svg>`;

/* ---------- how each one opens ---------- */
const PAL = { resham: { a: "#d987ad", b: "#ffe0ea", c: "#a783d6", leaf: ["#7fa58a", "#9bbf98", "#c9a85a"] } };
const bow = (c) => `<svg class="bow" viewBox="0 0 160 200" aria-hidden="true"><g fill="${c}" stroke="${mixHex(c, "#200818", .45)}" stroke-width="1.500"><path d="M80 52Q34 6 10 28q-10 30 14 46 26 8 56-22zM80 52q46-46 70-24 10 30-14 46-26 8-56-22z"/><path d="M74 58Q50 120 28 168l22-6 10 18q18-60 24-118zM86 58q24 62 46 110l-22-6-10 18q-18-60-24-118z"/></g><path d="M80 52Q44 30 22 40M80 52q36-22 58-12M74 66q-16 50-34 84M86 66q16 50 34 84" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/><ellipse cx="80" cy="54" rx="13" ry="15" fill="${mixHex(c, "#ffffff", .15)}"/><g fill="#e2b04a"><path d="M76 70h8v14h-8z"/><path d="M66 84h28l-6 26H72z"/></g><g fill="#fff6e8" stroke="#c98a2a">${[0, 1, 2, 3].map((i) => `<path d="M${69 + i * 7} 110v${14 + (i % 2) * 9}" /><circle cx="${69 + i * 7}" cy="${128 + (i % 2) * 9}" r="3.400"/>`).join("")}</g></svg>`;
export function openerHTML(k) {
  const eyes = Array.from({ length: 5 }, (_, i) => 330 + i * 38);
  if (k === "resham") return `<div class="cloth l"></div><div class="cloth r"></div><svg class="lace" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${eyes.slice(1).map((y, i) => `<path pathLength="1" style="--i:${3 - i}" d="M166 ${eyes[i]}L224 ${y}"/><path pathLength="1" style="--i:${3 - i}" d="M224 ${eyes[i]}L166 ${y}"/>`).join("")}${eyes.map((y) => `<g fill="#e2b04a" stroke="#7a4b10"><circle cx="166" cy="${y}" r="7"/><circle cx="224" cy="${y}" r="7"/></g><circle cx="166" cy="${y}" r="3" fill="#4a2a5a"/><circle cx="224" cy="${y}" r="3" fill="#4a2a5a"/>`).join("")}</svg>${bow("#8c4fae")}`;
  if (k === "makhmal") return `<div class="env"><i class="f left"></i><i class="f right"></i><i class="f bottom"></i><b class="shine"></b><i class="f top"></i></div>`;
  if (k === "baori") return `<canvas class="lamps"></canvas><div class="dusk"></div>`;
  return openers[k]?.() || "";
}
export function dress(scene, k) {
  if (dressers[k]) return dressers[k](scene); // paint the cloth once the scene is on the page
  const { W, H } = S, put = (el, c) => { const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; t.getContext("2d").drawImage(c, 0, 0); el.append(t); };
  if (k === "resham") { const [c, g] = board(W, H); seed = 9; g.drawImage(cloth(W, H, "#9a80cd", "#c9b4ec", "#f6eeff", { folds: .36, sheen: .8, seedN: 8 }), 0, 0, W, H); border(g, W, H, PAL.resham); scene.querySelectorAll(".cloth").forEach((e) => put(e, c)); }
  if (k === "makhmal") {
    const [c, g] = board(W, H); seed = 17; g.drawImage(cloth(W, H, "#3a0512", "#86122c", "#c23a55", { folds: .3, sheen: .4, grain: .22, seedN: 5 }), 0, 0, W, H);
    const emboss = (x, y, r, a) => { for (const [d, col] of [[1.6, "rgba(30,0,8,.6)"], [0, "rgba(255,140,150,.35)"]]) { g.save(); g.translate(x + d * .6, y + d); g.rotate(a); g.strokeStyle = col; g.lineWidth = 1.7; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(0, -r * .2); g.quadraticCurveTo(r * .42, -r * .6, 0, -r); g.quadraticCurveTo(-r * .42, -r * .6, 0, -r * .2); g.stroke(); g.beginPath(); g.arc(0, -r * 1.12, r * .07, 0, TAU); g.stroke(); } g.restore(); } };
    for (let y = 40; y < H; y += 78) for (let x = 38 + ((y / 78 | 0) % 2) * 40; x < W; x += 80) emboss(x, y, 26, 0);
    scene.querySelectorAll(".f").forEach((e) => put(e, c));
  }
}
export function lightLamps(scene, src, now = false) { // the stepwell fills with light, row by row, from the lamp you touched
  const c = scene.querySelector(".lamps"), g = c.getContext("2d"), k = 1.5; c.width = S.W * k; c.height = S.H * k; g.scale(k, k); g.globalCompositeOperation = "lighter"; const L = [...src.lamps].sort((a, b) => b[1] - a[1] || Math.abs(a[0] - 195) - Math.abs(b[0] - 195)); let i = 0;
  const one = ([x, y, r]) => { const s = 1 + r * .13; glow(g, x, y, 27 * s, "#ff9a2e", .5); glow(g, x, y - 4 * s, 9 * s, "#fff0b0", .95); g.fillStyle = "#fff8d8"; g.beginPath(); g.ellipse(x, y - 4 * s, 1.7 * s, 3.8 * s, 0, 0, TAU); g.fill(); if (r > 5) glow(g, x, 650 + (650 - y) * .3, 22, "#ff9a2e", .28); };
  if (now) return L.forEach(one); const go = () => { for (let n = 0; n < 1 && i < L.length; n++) one(L[i++]); if (i < L.length) setTimeout(go, 38); }; go();
}
export const paint = (k) => scenes[k]();
export const PUPPETS = { groom, bride };

/* ---------- the road for "Safar" ---------- */
export function road(host, items) { // items: elements already placed in the page; the lane weaves past them
  const W = host.clientWidth, H = host.scrollHeight, k = Math.min(1.5, 9000 / H), [c, g] = board(W, H, k); seed = 71; c.className = "lane"; g.fillStyle = "#eac79b"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < H / 5; i++) { g.fillStyle = ["rgba(255,240,210,.35)", "rgba(190,120,80,.22)"][i % 2]; g.beginPath(); g.ellipse(R(0, W), R(0, H), R(8, 46), R(2, 7), R(-.3, .3), 0, TAU); g.fill(); }
  const pts = [[W / 2, 0]]; items.forEach((e, i) => pts.push([i % 2 ? W * .19 : W * .81, e.offsetTop + e.offsetHeight / 2])); pts.push([W / 2, H - 150], [W / 2, H]);
  let d = `M${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; d += `C${x0} ${m} ${x1} ${m} ${x1} ${y1}`; } const p = new Path2D(d);
  g.lineJoin = "round"; for (const [w, col] of [[112, "#8f5a45"], [104, "#fff0d8"], [94, "#b9806a"]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(p); } g.setLineDash([15, 13]); g.lineWidth = 3.5; g.strokeStyle = "#fff0d0"; g.stroke(p); g.setLineDash([]);
  items.forEach((e, i) => { const y = e.offsetTop, L = i % 2; for (const [dx, dy] of [[L ? .03 : .97, -20], [L ? .02 : .98, e.offsetHeight + 24], [L ? .97 : .03, -34]]) { const x = W * dx, yy = y + dy, t = (i + Math.round(dx * 3)) % 3; if (t === 0) { g.strokeStyle = "#7a4a2c"; g.lineWidth = 8; g.beginPath(); g.moveTo(x, yy + 60); g.quadraticCurveTo(x + 7, yy + 20, x, yy - 24); g.stroke(); for (let q = 0; q < 9; q++) { const a = q / 9 * TAU; g.strokeStyle = q % 2 ? "#4f7f45" : "#74a552"; g.lineWidth = 7; g.beginPath(); g.moveTo(x, yy - 26); g.quadraticCurveTo(x + Math.cos(a) * 30, yy - 44 + Math.sin(a) * 14, x + Math.cos(a) * 48, yy - 20 + Math.sin(a) * 22); g.stroke(); } } else { dabs(g, x, yy, 44, 36, ["#3f6b3e", "#63944c", "#98b860"], 200, 8); dabs(g, x, yy, 38, 28, t === 1 ? ["#d3366a", "#ff7fa0", "#ffd0da"] : ["#6a55b0", "#9a86dc", "#d9d0ff"], 150, 6); } } });
  paper(g, W, Math.min(H, 9000), .04); host.prepend(c); const s = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("d", d); return s;
}

export const brush = { board, wash, glow, clouds, dabs, hill, dome, arch, palace, mirror, paper, bead, pearl, petal, leaf, vine, mix, mixHex, R, TAU, S, setSeed: (n) => { seed = n; } };
export { scenes, openers, dressers, PAL };

/* ---------- theme entries ---------- */
const look = (o) => ({ kind: "Premium weddings", enter: "rich", sample: {}, back: () => "", half: () => "", ...o });
Object.assign(THEMES, {
  resham: look({ name: "Resham", about: "Untie the ribbon and the satin parts onto a lake at dusk", font: "Great Vibes", rich: "resham", couple: [{ outfit: "#f6ecdc", accent: "#b5679a" }, { outfit: "#b04a86", accent: "#f0b9d2" }], fall: ["#f3a9c8", "#ffffff"], c: { bg: "#7f6bb8", paper: "#fbf5ff", ink: "#4a2f6e", accent: "#8c4fae", deep: "#3b2560", on: "#fbf1ff", glow: "#e8c06a" } }),
  makhmal: look({ name: "Makhmal", about: "A red velvet envelope with light under the seal", font: "Great Vibes", rich: "makhmal", couple: [{ outfit: "#f7ead2", accent: "#a3122e" }, { outfit: "#a3122e", accent: "#e8a090" }], fall: ["#c2274a", "#ffd9b0"], c: { bg: "#5c0a1d", paper: "#fff8ef", ink: "#4d0f1d", accent: "#9c1f38", deep: "#33040f", on: "#ffeedd", glow: "#eec06a" }, sample: { scratch: true } }),
  baori: look({ name: "Baori", about: "Touch one lamp and a whole stepwell lights up", font: "Rozha One", rich: "baori", couple: [{ outfit: "#f3dfc0", accent: "#d98a1f" }, { outfit: "#b3372f", accent: "#f2b04a" }], fall: ["#ffcf6e", "#ff9a2e"], c: { bg: "#251a4a", paper: "#fff5e4", ink: "#3d1f28", accent: "#a5521f", deep: "#120e30", on: "#ffeccb", glow: "#ffbf4a" } }),
  safar: look({ name: "Shaadi Ki Sawari", about: "Ride a flower-covered auto down the road to the wedding", font: "Yatra One", rich: "safar", enter: "ride", couple: [{ outfit: "#f6e7d6", accent: "#d1365f" }, { outfit: "#d1365f", accent: "#ffc93b" }], fall: ["#ff8a1f", "#ff7fa0"], c: { bg: "#b85f52", paper: "#fffaf0", ink: "#4a2420", accent: "#b03a4e", deep: "#6e2f2c", on: "#fff0dc", glow: "#ffc93b" }, sample: { emblem: "none", bless: "Chalo shaadi mein!" } }),
  kitaab: look({ name: "Kahani", about: "A storybook that opens and stands up in 3D", font: "Rozha One", rich: "kitaab", enter: "book", couple: [{ outfit: "#f6e7c4", accent: "#1f7a6d" }, { outfit: "#c9364f", accent: "#f0b84d" }], fall: ["#ffd98a", "#f3a9b8"], c: { bg: "#1d4f52", paper: "#fff9ec", ink: "#1f3f42", accent: "#b0472f", deep: "#0f3134", on: "#f3f4e2", glow: "#f0c35a" }, sample: { bless: "Ek nayi kahani shuru hoti hai", emblem: "lotus" } }),
});
for (const t of Object.values(THEMES)) t.sample ??= {};

/* ---------- the pop-up book for "Kahani" ---------- */
// A pop-up card is five paper layers. Each theme supplies the drawings; the paper engineering is shared.
export function popup(pop, middle) {
  const a = pop(), V = (c) => `<div class="pop ${c}"><svg viewBox="0 0 390 420" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${a[c]}</svg></div>`, [s1, s2, s3] = a.sky;
  return `<div class="stage3"><div class="sky3"><svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="390" height="844" fill="${s1}"/>${a.back || `<circle cx="195" cy="330" r="170" fill="${s2}"/><circle cx="195" cy="330" r="112" fill="${s3}"/>${Array.from({ length: 20 }, (_, i) => `<path d="M195 330L${(195 + Math.cos(i * .314) * 620).toFixed(0)} ${(330 + Math.sin(i * .314) * 620).toFixed(0)}" stroke="#fff" stroke-width="10" opacity=".12"/>`).join("")}`}${a.cloud ? `<g fill="${a.cloud}"><path d="M30 190q8-24 34-18 16-22 38-4 26-4 26 22zM258 250q8-24 34-18 16-22 38-4 26-4 26 22z"/></g>` : ""}</svg></div>
    <div class="floor3"${a.floor ? ` style="--fl:${a.floor[0]};--fd:${a.floor[1]}"` : ""}></div>${V("p1")}${V("p2")}${V("p3")}<div class="pop p4"><div class="puppets">${middle}</div></div>${V("p5")}</div>`;
}
const kahani = () => {
  const tree = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-7 0q5-50-4-90h22q-8 40-2 90z" fill="#8a5a3a"/>${[[0, -120, 46], [-34, -96, 32], [34, -98, 34], [-14, -148, 30], [20, -146, 28]].map(([p, q, r], i) => `<circle cx="${p}" cy="${q}" r="${r}" fill="${mixHex(c, "#ffffff", i * .06)}"/>`).join("")}${Array.from({ length: 12 }, (_, i) => `<circle cx="${-46 + (i * 37) % 92}" cy="${-150 + (i * 53) % 78}" r="4" fill="#ffd9a0"/>`).join("")}</g>`;
  const tower = (x, w, h, d) => `<path d="M${x - w / 2} 420V${420 - h}h${w}V420z" fill="#f6dcb8"/><path d="M${x - w / 2 - 5} ${420 - h}h${w + 10}v9h${-w - 10}z" fill="#c9764f"/><path d="M${x - d} ${420 - h}q${-d * .4}-${d * 1.1} ${d}-${d * 1.7} ${d * 1.4} ${d * .6} ${d} ${d * 1.7}z" fill="#c9364f"/><path d="M${x} ${420 - h - d * 1.6}v-14" stroke="#f0b84d" stroke-width="4"/>${Array.from({ length: Math.floor(h / 62) }, (_, i) => `<path d="M${x - 8} ${470 - h + i * 58}v-20q8-15 16 0v20z" fill="#1f7a6d"/>`).join("")}`;
  return { sky: ["#8fd0c8", "#b9e2d2", "#fbe7b4"], cloud: "#ffffff", p1: `<path d="M0 420V260q70-70 150-30 90-80 240 20v170z" fill="#3f8f7a"/><path d="M0 420V320q110-60 200-16 100-50 190 0v116z" fill="#5fa88a"/>`, p2: tower(195, 96, 236, 40) + tower(108, 50, 170, 22) + tower(282, 50, 170, 22) + tower(48, 40, 120, 17) + tower(342, 40, 120, 17) + `<path d="M172 420v-62q23-42 46 0v62z" fill="#7a2f3e"/>`, p3: tree(40, 420, 1.15, "#d9687a") + tree(352, 420, 1.2, "#e0983f"), p5: `<path d="M0 420v-44q50-28 100-8 60-24 110 2 60-26 180 4v46z" fill="#2c6a58"/>${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${12 + i * 25} ${384 + (i * 7) % 18})"><circle r="8" fill="${["#ffd98a", "#f3a9b8", "#ffffff"][i % 3]}"/><circle r="3" fill="#c9364f"/></g>`).join("")}` };
};
THEMES.kitaab.pop = kahani;
export const cover = ([main, spine, gold] = ["#7a1f33", "#5c1425", "#f0c35a"]) => `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="390" height="844" fill="${main}"/><rect x="0" width="26" height="844" fill="${spine}"/><rect x="42" y="20" width="328" height="804" rx="8" fill="none" stroke="${gold}" stroke-width="4"/><rect x="54" y="32" width="304" height="780" rx="4" fill="none" stroke="${gold}" stroke-width="1.500"/>${[[62, 40, 0], [350, 40, 90], [350, 804, 180], [62, 804, 270]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="${gold}" stroke-width="2.500"><path d="M0 0q70 0 78 60-46 8-58-20-26-6-20-40zM10 88q0-30 26-36M88 10q-30 0-36 26"/><circle cx="30" cy="30" r="5" fill="${gold}"/></g>`).join("")}<g transform="translate(206 600)" fill="none" stroke="${gold}" stroke-width="2.500">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.500})" d="M0-26q17-34 0-72-17 38 0 72z"/>`).join("")}<circle r="20"/><circle r="104"/></g></svg>`;
export const diya = `<svg class="diya" viewBox="0 0 160 130" aria-hidden="true"><ellipse cx="80" cy="118" rx="60" ry="8" fill="#000" opacity=".35"/><path d="M10 62q70 26 140 0-6 54-70 56T10 62z" fill="#b5522a"/><path d="M10 62q70 26 140 0 4-8-6-10-64 20-128 0-10 2-6 10z" fill="#e08a4a"/><path d="M28 66q52 16 104 0-52-14-104 0z" fill="#5a2412"/>${Array.from({ length: 7 }, (_, i) => `<circle cx="${32 + i * 16}" cy="${84 + Math.sin(i / 6 * 3.140) * 14}" r="4" fill="#ffd27a"/>`).join("")}<path d="M80 66V48" stroke="#f6e6c8" stroke-width="5"/><g class="fl"><path d="M80 4q24 32 0 50-24-18 0-50z" fill="#ff9a2e"/><path d="M80 20q12 18 0 32-12-14 0-32z" fill="#fff3b0"/></g></svg>`;

/* ---------- cloth and embroidery for the pages below the scene ---------- */
export async function trims(k, t) {
  const url = (c) => new Promise((r) => c.toBlob((b) => r(b ? `url(${URL.createObjectURL(b)})` : "none")));
  const [n, g] = board(150, 150); seed = 31; const pal = t.trim || { resham: PAL.resham, makhmal: { a: "#c2274a", b: "#ffb3b8", c: "#fff1e2", leaf: ["#5a6b45", "#7d8f5a", "#c9a85a"] }, baori: { a: "#e08a2e", b: "#ffe0a0", c: "#c2472f", leaf: ["#6b7a45", "#93a05a", "#c9a85a"] }, kitaab: { a: "#c9364f", b: "#ffd0c0", c: "#f0b84d", leaf: ["#3f7a62", "#6a9a78", "#c9a85a"] } }[k] || PAL.resham;
  vine(g, Array.from({ length: 13 }, (_, i) => [12 + Math.sin(i * .7) * 4, 34 + i * 8]), pal, .7); vine(g, Array.from({ length: 13 }, (_, i) => [34 + i * 8, 12 + Math.sin(i * .7) * 4]), pal, .7); bloom(g, 27, 27, 23, pal.a, pal.b); bloom(g, 64, 19, 14, pal.c, pal.b); bloom(g, 18, 64, 14, pal.c, pal.b); bloom(g, 98, 13, 9, pal.a, pal.b); bloom(g, 12, 98, 9, pal.a, pal.b);
  return { corner: await url(n), tex: await url(cloth(390, 520, mixHex(t.c.paper, t.c.accent, .28), t.c.paper, "#ffffff", { folds: .4, sheen: 1, seedN: 4 })) };
}

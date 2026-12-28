// Original artwork for the invitation websites, drawn as SVG in code.
// Every value that comes from a client goes through safeColor() or is never put into markup.
export const safeColor = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : d);
const mix = (hex, amt) => { // amt < 0 darkens, > 0 lightens
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, k = Math.abs(amt);
  return "#" + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - k) + t * k).toString(16).padStart(2, "0")).join("");
};
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- the couple ---------- */
const face = (skin, bride) => {
  const sh = mix(skin, -.18);
  return `<ellipse cx="60" cy="64" rx="${bride ? 31 : 32}" ry="33" fill="${skin}"/>
  <ellipse cx="42" cy="75" rx="6.5" ry="4" fill="#e8705f" opacity=".32"/><ellipse cx="78" cy="75" rx="6.5" ry="4" fill="#e8705f" opacity=".32"/>
  <g class="eyes"><ellipse cx="48" cy="65" rx="4.2" ry="5.4" fill="#2a1610"/><ellipse cx="72" cy="65" rx="4.2" ry="5.4" fill="#2a1610"/><circle cx="49.6" cy="62.8" r="1.6" fill="#fff"/><circle cx="73.6" cy="62.8" r="1.6" fill="#fff"/>
  ${bride ? '<path d="M42.5 62q4-5.500 9.500-3M77.500 62q-4-5.500-9.500-3" stroke="#2a1610" stroke-width="2" fill="none" stroke-linecap="round"/>' : ""}</g>
  <path d="M42 54q6-4 11-1M67 53q6-3 11 1" stroke="#2a1610" stroke-width="${bride ? 1.8 : 2.8}" fill="none" stroke-linecap="round"/>
  <path d="M60 67q-2.500 6 1 6.500" stroke="${sh}" stroke-width="1.800" fill="none" stroke-linecap="round"/>
  <path d="M51 79q9 9 18 0z" fill="#fff" stroke="${bride ? "#b3263a" : "#8d3b30"}" stroke-width="1.800" stroke-linejoin="round"/>`;
};
export function groom(p = {}) {
  const skin = safeColor(p.skin, "#c98d62"), hair = safeColor(p.hair, "#21130e"), c = safeColor(p.outfit, "#f3e4c4"), t = safeColor(p.accent, "#b3263a"), d = mix(c, -.16), g = "#d9a441";
  const head = p.turban === false
    ? `<path d="M27 62q-5-36 24-39 10-7 24 1 22 6 18 38-5-12-11-19-22 6-42-1-9 6-13 20z" fill="${hair}"/>`
    : `<path d="M28 60v-9h64v9q-3-6-6-7H34q-4 1-6 7z" fill="${hair}"/><path d="M24 51Q22 20 58 15q38-1 38 36-36-13-72 0z" fill="${t}"/>
       <path d="M25 47Q52 20 82 21M24 50Q60 30 95 41M34 28Q62 16 92 34" stroke="${mix(t, -.25)}" stroke-width="2" fill="none"/>
       <path d="M60 41q-7-15 0-29 7 14 0 29z" fill="${mix(t, .45)}"/><circle cx="60" cy="37" r="5" fill="${g}"/><circle cx="60" cy="37" r="2.200" fill="#fff"/>
       <path d="M92 44q13 14 8 40-6-2-9-1 3-20-3-36z" fill="${mix(t, -.12)}"/>`;
  return `<svg class="who groom" viewBox="0 0 120 240" aria-hidden="true">
  <ellipse cx="60" cy="234" rx="38" ry="5" fill="#000" opacity=".25"/>
  <g class="legs"><path d="M42 185h16l-1 41H43z" fill="${mix(c, .25)}"/><path d="M62 185h16l-1 41H63z" fill="${mix(c, .25)}"/><path d="M38 232q0-9 9-9h11v9zM82 232q0-9-9-9H62v9z" fill="#8a4a1f"/><path d="M38 232q-5-4-3-8 3 3 7 3M82 232q5-4 3-8-3 3-7 3" fill="#8a4a1f"/></g>
  <g class="arm back"><path d="M36 112q-15 14-14 44" stroke="${d}" stroke-width="14" fill="none" stroke-linecap="round"/><circle cx="22" cy="161" r="6.500" fill="${skin}"/></g>
  <path d="M35 108q25-11 50 0l6 88q-31 9-62 0z" fill="${c}"/><path d="M60 104v96" stroke="${d}" stroke-width="1.500"/>
  <path d="M35 108q25-11 50 0" stroke="${g}" stroke-width="3" fill="none"/><path d="M29 192q31 9 62 0l.500 5q-31 9-63 0z" fill="${g}"/>
  ${many(6, (i) => `<circle cx="60" cy="${116 + i * 11}" r="1.900" fill="${g}"/>`)}
  ${many(8, (i) => `<path d="M${42 + (i % 2) * 28} ${124 + (i >> 1) * 17}q4-6 8 0-4 6-8 0z" fill="${g}" opacity=".5"/>`)}
  <path d="M40 106q-3 48 2 90l9 2q-6-45-2-95z" fill="${t}"/><path d="M42 196l9 2-1 7-7-1z" fill="${g}"/>
  <path d="M49 96h22v11q-11 6-22 0z" fill="${mix(skin, -.12)}"/><path d="M46 104q14 9 28 0l1 7q-15 7-30 0z" fill="${c}" stroke="${g}" stroke-width="1.500"/>
  <ellipse cx="28" cy="68" rx="5" ry="7" fill="${skin}"/><ellipse cx="92" cy="68" rx="5" ry="7" fill="${skin}"/>
  ${face(skin, false)}${p.beard ? `<path d="M29 68q3 32 31 32t31-32q-5 13-12 12-19-9-38 0-7 1-12-12z" fill="${hair}" opacity=".88"/><path d="M51 81q9 8 18 0z" fill="#fff"/>` : ""}${head}
  <g class="arm front"><path d="M84 112q16 14 14 42" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M91.500 149h13" stroke="${g}" stroke-width="4"/><circle cx="98" cy="160" r="6.500" fill="${skin}"/></g></svg>`;
}
export function bride(p = {}) {
  const skin = safeColor(p.skin, "#d9a077"), hair = safeColor(p.hair, "#21130e"), c = safeColor(p.outfit, "#b3263a"), t = safeColor(p.accent, "#e9a23b"), d = mix(c, -.22), g = "#e2b04a";
  return `<svg class="who bride" viewBox="0 0 120 240" aria-hidden="true">
  <ellipse cx="60" cy="234" rx="50" ry="5" fill="#000" opacity=".25"/>
  <path d="M28 60q-10 60 2 92h60q12-32 2-92z" fill="${hair}"/>
  <path d="M22 62q-20 70-14 158 14 6 24 2-5-90 10-160z" fill="${t}" opacity=".92"/><path d="M8 212q12 6 24 2v9q-12 4-24-1z" fill="${g}"/>
  <path d="M41 144h38q24 40 31 84-50 12-100 0 7-44 31-84z" fill="${c}"/>
  ${many(6, (i) => `<path d="M${45 + i * 6} 146Q${36 + i * 9.600} 186 ${20 + i * 16} 231" stroke="${d}" stroke-width="1.800" fill="none"/>`)}
  <path d="M12 217q48 12 96 0l2 11q-50 12-100 0z" fill="${g}"/><path d="M15 208q45 11 90 0" stroke="${g}" stroke-width="2" fill="none"/>
  ${many(9, (i) => `<circle cx="${19 + i * 10.200}" cy="${223 + Math.sin(i / 8 * 3.140) * 6}" r="2.200" fill="${c}"/>`)}
  ${many(10, (i) => `<path d="M${30 + (i % 5) * 14 + (i > 4 ? 3 : 0)} ${i > 4 ? 196 : 176}q3.500-6 7 0-3.500 6-7 0z" fill="${g}" opacity=".85"/>`)}
  <path d="M40 128h40v17H40z" fill="${skin}"/><path d="M37 109q23-9 46 0l-2 23q-21 6-42 0z" fill="${d}"/><path d="M39 128q21 6 42 0v4q-21 6-42 0z" fill="${g}"/><path d="M39 142h42v6H39z" fill="${g}"/>
  <path d="M50 96h20v12q-10 6-20 0z" fill="${mix(skin, -.12)}"/>
  <path d="M47 104q13 21 26 0" stroke="${g}" stroke-width="4.500" fill="none"/><circle cx="60" cy="117" r="4" fill="#2e8b57" stroke="${g}" stroke-width="1.500"/>
  ${face(skin, true)}
  <path d="M27 66q-3-42 33-43 36 1 33 43-6-20-31-30-28 9-35 30z" fill="${hair}"/>
  <path d="M60 25v13" stroke="${g}" stroke-width="2"/><circle cx="60" cy="42" r="4.500" fill="${g}"/><circle cx="60" cy="42" r="2" fill="${c}"/><circle cx="60" cy="53" r="2.400" fill="#b3172d"/>
  <path d="M22 72Q14 14 60 13q46 1 38 59-4-6-5-14-2-34-33-36-31 2-33 36-1 8-5 14z" fill="${t}"/><path d="M27 58q2-34 33-36 31 2 33 36" stroke="${g}" stroke-width="3" fill="none"/>
  <circle cx="29" cy="79" r="4" fill="${g}"/><path d="M25 83h8l-4 8z" fill="${g}"/><circle cx="91" cy="79" r="4" fill="${g}"/><path d="M87 83h8l-4 8z" fill="${g}"/>
  <path d="M53 73q-6 1-5 6" stroke="${g}" stroke-width="1.300" fill="none"/>
  <g class="arm front"><path d="M39 113q-13 13-8 36" stroke="${skin}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M39 113q-6 5-8 12" stroke="${d}" stroke-width="13" fill="none" stroke-linecap="round"/>
  ${many(4, (i) => `<path d="M${25 + i * .300} ${139 + i * 3}h11" stroke="${i % 2 ? c : g}" stroke-width="2.200"/>`)}<circle cx="32" cy="154" r="5.500" fill="${skin}"/></g>
  <g class="arm back"><path d="M81 113q13 13 8 36" stroke="${skin}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M81 113q6 5 8 12" stroke="${d}" stroke-width="13" fill="none" stroke-linecap="round"/>
  ${many(4, (i) => `<path d="M${84 + i * .300} ${139 + i * 3}h11" stroke="${i % 2 ? c : g}" stroke-width="2.200"/>`)}<circle cx="88" cy="154" r="5.500" fill="${skin}"/></g></svg>`;
}

/* ---------- emblems ---------- */
export const EMBLEMS = {
  ganesh: `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M44 32q16-9 32 0M47 27q13-7 26 0M52 21q8-5 16 0M60 16V9"/><circle cx="60" cy="6" r="2.200" fill="currentColor"/>
    <path d="M43 35q17-8 34 0 5 12 1 22M43 35q-5 12-1 22"/>
    <path d="M42 37Q24 28 17 42q-4 14 8 22 9 4 17-5M78 37q18-9 25 5 4 14-8 22-9 4-17-5"/><path d="M36 44q-10-4-12 5 0 7 7 9M84 44q10-4 12 5 0 7-7 9"/>
    <path d="M54 40h12M55.500 44h9M60 36v3"/><path d="M48 51q3-3 6 0M66 51q3-3 6 0"/>
    <path d="M53 54q-1 12 0 20 2 14 14 13 9-2 7-10-3-5-8-2M67 54q1 8 0 15"/><path d="M46 60q-1 6-7 8M74 60q1 5 5 7"/>
    <path d="M42 59Q22 76 27 97q33 13 66 0 5-21-15-38"/><path d="M27 97q-9 5-2 9 35 10 70 0 7-4-2-9"/><path d="M45 92q15 8 30 0"/></svg>`,
  lotus: `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" aria-hidden="true"><path d="M60 26q18 24 0 56-18-32 0-56zM60 82Q30 72 34 38q18 8 24 28M60 82q30-10 26-44-18 8-24 28M60 82q-38 4-46-28 16-2 27 8M60 82q38 4 46-28-16-2-27 8M24 88q36 14 72 0"/></svg>`,
  rings: `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><circle cx="46" cy="68" r="25"/><circle cx="74" cy="68" r="25"/><path d="M66 40l-6-8h28l-6 8-8 6z" stroke-width="2.600"/></svg>`,
};

/* ---------- scenes: back (behind the couple) and the two halves that part ---------- */
const stars = (n, h, c = "#fff") => many(n, () => `<circle cx="${(rnd() * 400).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${(.5 + rnd() * 1.500).toFixed(1)}" fill="${c}" class="tw" style="animation-delay:${(-rnd() * 4).toFixed(1)}s"/>`);
const flower = (x, y, r, a, b) => `<g transform="translate(${x} ${y})">${many(8, (i) => `<circle cx="${(Math.cos(i * .785) * r * .620).toFixed(1)}" cy="${(Math.sin(i * .785) * r * .620).toFixed(1)}" r="${(r * .460).toFixed(1)}" fill="${i % 2 ? a : mix(a, -.12)}"/>`)}<circle r="${(r * .480).toFixed(1)}" fill="${b}"/></g>`;
const string = (x, n, a, b, gap = 21) => `<g class="sway" style="animation-delay:${-(x % 7) * .4}s;transform-origin:${x}px 0">${many(n, (i) => flower(x, i * gap, 11, i % 2 ? a : b, mix(i % 2 ? a : b, -.25)))}<path d="M${x} ${n * gap - 8}q-9 14 0 27 9-13 0-27z" fill="#3f7a35"/></g>`;
const lotus = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-34q17 22 0 44-17-22 0-44z" fill="${mix(c, .25)}"/><path d="M0 10Q-28 2-23-26-6-18 0 10zM0 10q28-8 23-36Q6-18 0 10z" fill="${c}"/><path d="M0 10q-38 2-45-18 22-6 45 18zM0 10q38 2 45-18-22-6-45 18z" fill="${mix(c, -.12)}"/></g>`;
const cusp = (x, w, y, h) => { // a cusped palace arch, as a path
  const n = 7, r = w / 2; let d = `M${x} ${y + h}V${y + r}`;
  for (let i = 1; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n, b = a + Math.PI / n / 2, k = i === 4 ? 1.300 : 1.140; d += `Q${(x + r + Math.cos(b) * r * k).toFixed(1)} ${(y + r - Math.sin(b) * r * k).toFixed(1)} ${(x + r + Math.cos(a) * r).toFixed(1)} ${(y + r - Math.sin(a) * r).toFixed(1)}`; }
  return d + `V${y + h}Z`;
};
const door = (side, a, b, g) => `<svg viewBox="0 0 200 800" preserveAspectRatio="none"><rect width="200" height="800" fill="${a}"/><rect x="${side ? 6 : 0}" width="194" height="800" fill="${b}"/>
  ${many(4, (r) => `<rect x="26" y="${30 + r * 192}" width="148" height="164" rx="4" fill="${a}" stroke="${g}" stroke-width="2.500"/><path d="M100 ${46 + r * 192}q58 66 0 132-58-66 0-132z" fill="none" stroke="${g}" stroke-width="2.500"/><path d="M42 ${112 + r * 192}q58-46 116 0-58 46-116 0z" fill="none" stroke="${g}" stroke-width="2"/><circle cx="100" cy="${112 + r * 192}" r="11" fill="${g}"/>`)}
  ${many(10, (i) => `<circle cx="${side ? 14 : 186}" cy="${40 + i * 80}" r="5" fill="${g}"/>`)}<circle cx="${side ? 22 : 178}" cy="400" r="17" fill="none" stroke="${g}" stroke-width="6"/></svg>`;
const svg = (inner) => `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;

export const THEMES = {
  mahal: { name: "Rang Mahal", about: "Palace doors, coloured glass and a courtyard", font: "Rozha One", enter: "walk", fall: ["#e8b84a", "#c43a52"],
    c: { bg: "#3b0a1c", paper: "#fff6e6", ink: "#4a1020", accent: "#a8641a", deep: "#2a0613", on: "#ffe9bf", glow: "#e8b84a" },
    couple: [{ outfit: "#f3e4c4", accent: "#b3263a" }, { outfit: "#b3263a", accent: "#e9a23b" }],
    back: () => svg(`<rect width="400" height="800" fill="#5a1229"/><rect y="640" width="400" height="160" fill="#8a4326"/>${many(7, (i) => `<path d="M${-160 + i * 120} 800L${128 + i * 24} 640" stroke="#6d3019" stroke-width="2"/>`)}<path d="M0 676h400M0 722h400" stroke="#6d3019" stroke-width="2"/>
      <path d="${cusp(70, 260, 170, 470)}" fill="#f0b563"/><path d="${cusp(86, 228, 192, 448)}" fill="#f7cf8c"/><circle cx="200" cy="350" r="60" fill="#fff1cf"/>
      <path d="M86 640V560h26v-34q14-26 28 0v34h20v-60q0-44 40-66 40 22 40 66v60h20v-34q14-26 28 0v34h26v80z" fill="#c9744b"/><path d="M184 640v-56q16-24 32 0v56z" fill="#8a3a2c"/>
      ${many(2, (s) => `<g transform="translate(${s * 330} 0)"><rect x="8" y="210" width="54" height="430" fill="#7a1c38"/><rect x="2" y="196" width="66" height="18" fill="#e8b84a"/><rect x="2" y="626" width="66" height="16" fill="#e8b84a"/>${many(5, (i) => `<path d="M35 ${236 + i * 78}q18 26 0 52-18-26 0-52z" fill="${["#2f8f8a", "#e8b84a", "#d9596b", "#3b6fb0", "#e98a2d"][i]}" stroke="#e8b84a" stroke-width="2"/>`)}</g>`)}
      ${many(9, (i) => `<g class="sway" style="transform-origin:${i * 50}px 0;animation-delay:${-i * .5}s"><path d="M${i * 50} 0v${64 + (i % 3) * 34}" stroke="#e8b84a"/><circle cx="${i * 50}" cy="${72 + (i % 3) * 34}" r="9" fill="${["#2f8f8a", "#e8b84a", "#d9596b"][i % 3]}" stroke="#e8b84a" stroke-width="2"/></g>`)}`),
    half: (s) => door(s, "#5b1026", "#741a35", "#e8b84a") },
  genda: { name: "Genda Phool", about: "A curtain of marigolds and a haldi-yellow mandap", font: "Yatra One", enter: "walk", fall: ["#f6a81c", "#e8650a"],
    c: { bg: "#b8470a", paper: "#fff8e3", ink: "#5c2503", accent: "#c2570a", deep: "#7a2c04", on: "#fff3cf", glow: "#ffc933" },
    couple: [{ outfit: "#fff3cf", accent: "#e8650a" }, { outfit: "#f2a516", accent: "#d3355b" }],
    back: () => svg(`<rect width="400" height="800" fill="#ffd36b"/><circle cx="200" cy="380" r="230" fill="#ffe19a"/><circle cx="200" cy="380" r="150" fill="#fff0c4"/>
      ${many(24, (i) => `<path d="M200 380L${(200 + Math.cos(i * .262) * 520).toFixed(0)} ${(380 + Math.sin(i * .262) * 520).toFixed(0)}" stroke="#ffe9b0" stroke-width="9" opacity=".6"/>`)}
      <rect y="650" width="400" height="150" fill="#d97a1e"/><path d="M0 650h400v10H0z" fill="#b35710"/>
      ${many(2, (s) => `<g transform="translate(${s * 296 + 38} 0)"><rect y="230" width="28" height="420" fill="#c2410c"/>${many(20, (i) => flower(14 + (i % 2 ? 7 : -7), 240 + i * 21, 12, i % 2 ? "#ffb81f" : "#ef7411", "#c2570a"))}</g>`)}
      <path d="M22 236Q200 96 378 236l-14 18Q200 130 36 254z" fill="#c2410c"/>${many(15, (i) => flower(30 + i * 24.300, 236 - Math.sin(i / 14 * 3.140) * 72, 14, i % 2 ? "#ffb81f" : "#ef7411", "#c2570a"))}
      ${many(8, (i) => string(92 + i * 31, 5 + Math.round(Math.abs(3.500 - i)), "#ffb81f", "#ef7411"))}
      <g fill="#8c3a12"><path d="M60 700h40l-8 26H68zM300 700h40l-8 26h-24z"/></g><g class="flame"><path d="M80 672q13 16 0 28-13-12 0-28zM320 672q13 16 0 28-13-12 0-28z" fill="#fff2a8"/></g>`),
    half: (s) => `<svg viewBox="0 0 200 800" preserveAspectRatio="xMidYMin slice"><rect width="200" height="800" fill="#d9640d"/>${many(9, (x) => many(37, (y) => flower(12 + x * 22, y * 22, 13, (x + y) % 3 ? ((x + s) % 2 ? "#ffb81f" : "#f58a12") : "#fff0b8", "#c2570a")))}</svg>` },
  jheel: { name: "Jheel Mahal", about: "A lake palace at dusk, with the couple arriving by boat", font: "Marcellus", enter: "boat", fall: ["#f7b7a3", "#ffe3b8"],
    c: { bg: "#1d3a52", paper: "#fdf3ea", ink: "#1f3b4d", accent: "#b4553f", deep: "#12283a", on: "#ffe6d2", glow: "#ffb98a" },
    couple: [{ outfit: "#f6e7d6", accent: "#2f7f86" }, { outfit: "#d9627a", accent: "#f3b48f" }],
    back: () => svg(`<defs><linearGradient id="jg" x2="0" y2="1"><stop stop-color="#2b4a72"/><stop offset=".5" stop-color="#d97b76"/><stop offset="1" stop-color="#ffcf9a"/></linearGradient></defs><rect width="400" height="560" fill="url(#jg)"/>${stars(26, 200)}<circle cx="276" cy="410" r="46" fill="#fff0c9"/>
      <path d="M0 500q60-70 130-36 60-60 130-10 70-44 140 20v90H0z" fill="#8d5a74"/>
      <g fill="#fbe6d3"><path d="M96 552v-84h208v84z"/><path d="M110 468v-24q16-26 32 0v24zM258 468v-24q16-26 32 0v24zM166 468v-36q0-34 34-52 34 18 34 52v36z"/><path d="M125 424v-12M274 424v-12M200 380v-20" stroke="#fbe6d3" stroke-width="3"/></g>
      ${many(8, (i) => `<path d="M${106 + i * 24.500} 552v-38q8-14 16 0v38z" fill="#e39a5c"/>`)}<path d="M92 466h216v6H92z" fill="#d9a07f"/>
      <rect y="552" width="400" height="248" fill="#2f6d86"/><path d="M110 552h180l-22 110H132z" fill="#f7c9a0" opacity=".35"/>
      ${many(16, (i) => `<path class="wave" style="animation-delay:${-i * .37}s" d="M${(i * 83) % 380} ${572 + i * 14}q18-6 36 0" stroke="#ffd9b0" stroke-width="2.500" fill="none" opacity=".6"/>`)}${lotus(48, 740, .8, "#ef8ba0")}${lotus(350, 768, 1, "#ef8ba0")}${lotus(316, 700, .5, "#f6b0bd")}`),
    half: (s) => `<svg viewBox="0 0 200 800" preserveAspectRatio="none"><rect width="200" height="800" fill="#183449"/><path d="${cusp(-6, 212, 150, 700)}" fill="#21485f" stroke="#ffb98a" stroke-width="4"/>${many(7, (r) => many(4, (k) => `<path d="M${25 + k * 50} ${285 + r * 74}l22 35-22 35-22-35z" fill="#122a3c" stroke="#ffb98a" stroke-width="2"/>`))}<path d="M0 40h200M0 60h200" stroke="#ffb98a" stroke-width="3"/>${many(6, (i) => lotus(18 + i * 33, 105, .420, "#e9907f"))}<rect x="${s ? 0 : 192}" width="8" height="800" fill="#ffb98a"/></svg>` },
  marusthal: { name: "Taaron Ki Raat", about: "Desert dunes, a tent and sky lanterns", font: "Cormorant Upright", enter: "walk", fall: ["#ffffff", "#ffd48a"],
    c: { bg: "#0e1440", paper: "#f7f1e4", ink: "#1c2357", accent: "#a5601c", deep: "#080c2b", on: "#f3e7c9", glow: "#ffcf7a" },
    couple: [{ outfit: "#26337d", accent: "#e7a53b" }, { outfit: "#7a2a8c", accent: "#f0b84d" }],
    back: () => svg(`<defs><linearGradient id="mg" x2="0" y2="1"><stop stop-color="#0a0f36"/><stop offset="1" stop-color="#4b3b86"/></linearGradient></defs><rect width="400" height="800" fill="url(#mg)"/>${stars(120, 470)}<circle cx="86" cy="150" r="34" fill="#fff1c7"/><circle cx="101" cy="141" r="31" fill="#10164a"/>
      ${many(6, (i) => { const x = [60, 130, 210, 292, 350, 180][i], y = [300, 220, 290, 200, 320, 130][i], k = [1, .7, .9, 1.100, .8, .5][i]; return `<g class="rise" style="animation-delay:${-i * 1.700}s"><g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 0q-6-34 14-36 20 2 14 36z" fill="#ffb14a"/><path d="M-9 0q-3-24 9-25 12 1 9 25z" fill="#ffe3a0"/><path d="M-14 0h28v4h-28z" fill="#a85a18"/></g></g>`; })}
      <path d="M0 560q110-70 220-14 90-50 180-8v262H0z" fill="#7d5a78"/><path d="M0 640q140-86 400 0v160H0z" fill="#c08a5a"/><path d="M0 700q180-70 400-16v116H0z" fill="#d9a56c"/>
      <g><path d="M262 640l62-116 62 116z" fill="#c43a52"/><path d="M324 524l-14 116h28zM324 524l-44 116h16zM324 524l44 116h-16z" fill="#f3d08a"/><path d="M324 524v-24l18 8-18 8" fill="#ffcf7a" stroke="#f3d08a" stroke-width="2"/></g>
      <g fill="#33254f" transform="translate(56 588) scale(.8)"><path d="M0 44V20q2-10 14-10 6-18 16 0 14-2 20 6 6-8 6-22 2-8 12-6l8 5-2 4h-9q0 22-13 32v15h-5V32H14v12h-5V32l-4-4v16z"/></g>`),
    half: (s) => `<svg viewBox="0 0 200 800" preserveAspectRatio="none">${many(8, (i) => `<rect x="${i * 25}" width="25" height="800" fill="${i % 2 ? "#1a2366" : "#27328a"}"/>`)}<path d="M0 0h200v96${many(8, (i) => `q-12.500 34-25 0`)}z" fill="#c43a52"/><path d="M200 96${many(8, () => "q-12.500 34-25 0")}" fill="none" stroke="#ffcf7a" stroke-width="4"/>${many(8, (i) => many(8, (y) => `<path d="M${12.500 + i * 25} ${190 + y * 76}q8 10 0 20-8-10 0-20z" fill="#ffcf7a" opacity=".8"/>`))}<rect x="${s ? 0 : 190}" width="10" height="800" fill="#ffcf7a"/></svg>` },
  bagh: { name: "Bargad Bagh", about: "A swing on a banyan tree, fairy lights and fireflies", font: "Marcellus", enter: "swing", fall: ["#f3f0a0", "#bfe08a"],
    c: { bg: "#12382b", paper: "#f6f8ea", ink: "#17402f", accent: "#8a6414", deep: "#0a241b", on: "#eef6d2", glow: "#ffe58a" },
    couple: [{ outfit: "#e9f0d6", accent: "#c8643b" }, { outfit: "#1f7a5c", accent: "#f0a9b4" }],
    back: () => svg(`<rect width="400" height="800" fill="#1f5a45"/><circle cx="200" cy="420" r="210" fill="#3f8660"/><circle cx="200" cy="430" r="130" fill="#79b27a"/><path d="M0 660q200-54 400 0v140H0z" fill="#2c6e43"/><path d="M0 724q200-34 400 0v76H0z" fill="#245a38"/>
      <path d="M-20 700q50-60 40-240Q10 300-20 190h130q-30 90-28 240 0 190 36 270zM420 700q-50-60-40-240 10-160 40-270H290q30 90 28 240 0 190-36 270z" fill="#5a3b26"/>
      <path d="M-10 190q100-30 210-22 110-8 210 22v-40H-10z" fill="#6d4930"/>
      ${many(30, (i) => `<circle cx="${(i * 53) % 420 - 8}" cy="${20 + (i * 37) % 130}" r="${46 + (i * 7) % 26}" fill="${["#174a33", "#1f6040", "#2a7549"][i % 3]}"/>`)}
      ${many(13, (i) => `<path d="M${24 + i * 30} 150v${70 + (i * 47) % 150}" stroke="#7d5a3c" stroke-width="2.500"/>`)}
      ${many(3, (r) => `<path d="M0 ${190 + r * 34}Q200 ${270 + r * 40} 400 ${186 + r * 34}" stroke="#0f3526" fill="none"/>${many(12, (i) => { const t = (i + .5) / 12; return `<circle class="tw" style="animation-delay:${-(i * r + i) * .3}s" cx="${(t * 400).toFixed(0)}" cy="${(190 + r * 34 + 4 * t * (1 - t) * (40 + r * 3)).toFixed(0)}" r="4.500" fill="#ffe58a"/>`; })}`)}
      ${many(14, (i) => flower((i * 61) % 400, 716 + (i * 29) % 74, 7, ["#f0a9b4", "#fff3c9", "#f4c23c"][i % 3], "#d9822b"))}`),
    half: (s) => `<svg viewBox="0 0 200 800" preserveAspectRatio="xMidYMid slice"><rect width="200" height="800" fill="#0f3024"/>${many(110, (i) => { const x = (i * 71) % 220 - 10, y = (i * 113) % 830 - 10; return `<path transform="translate(${x} ${y}) rotate(${(i * 47 + s * 90) % 360})" d="M0 0q26-28 58 0-32 28-58 0zM4 0h48" fill="${["#1c5a3f", "#28744d", "#174a35", "#3a8a58"][i % 4]}" stroke="#0f3024"/>`; })}${many(8, (i) => flower((i * 83) % 190 + 6, (i * 197) % 780 + 10, 13, i % 2 ? "#f0a9b4" : "#fff3c9", "#d9822b"))}</svg>` },
  kamal: { name: "Kamal Sarovar", about: "Lotus petals that open onto a still morning pond", font: "Rozha One", enter: "walk", fall: ["#f4a9bd", "#ffffff"],
    c: { bg: "#a63a5e", paper: "#fffaf6", ink: "#5a1c35", accent: "#b03a63", deep: "#6d1f3d", on: "#fff0f2", glow: "#ffd1dc" },
    couple: [{ outfit: "#ffffff", accent: "#d9668a" }, { outfit: "#f08fa9", accent: "#ffe3b3" }],
    back: () => svg(`<rect width="400" height="800" fill="#fbe3dc"/><circle cx="200" cy="330" r="120" fill="#fff6e4"/><circle cx="200" cy="330" r="84" fill="#ffe2b8"/>
      <path d="M0 500q70-50 150-22 90-50 250 16v60H0z" fill="#b9d3c4"/><path d="M0 540q130-34 400-4v60H0z" fill="#8fbca9"/><rect y="566" width="400" height="234" fill="#8ccac6"/><path d="M130 566h140l24 90H106z" fill="#fff0d2" opacity=".7"/>
      ${many(11, (i) => `<ellipse cx="${(i * 97) % 400}" cy="${600 + (i * 41) % 190}" rx="${30 + (i % 3) * 9}" ry="${9 + (i % 3) * 3}" fill="${i % 2 ? "#4f9b76" : "#3c8765"}"/>`)}
      ${lotus(52, 640, 1, "#ee7f9f")}${lotus(346, 622, .8, "#f49ab2")}${lotus(300, 772, 1.200, "#ee7f9f")}${lotus(96, 768, .9, "#f49ab2")}${lotus(200, 606, .5, "#f7b4c5")}
      ${many(2, (s) => `<g transform="translate(${s * 400} 0) scale(${s ? -1 : 1} 1)"><path d="M0 0h120q-8 60-60 80Q30 100 0 190z" fill="#d9668a"/><path d="M0 0h96q-10 44-50 64Q22 80 0 150z" fill="#f08fa9"/>${many(6, (i) => `<circle cx="${112 - i * 20}" cy="${22 + i * 27}" r="4" fill="#ffe3b3"/>`)}</g>`)}`),
    half: (s) => `<svg viewBox="0 0 200 800" preserveAspectRatio="none"><g transform="${s ? "" : "translate(200 0) scale(-1 1)"}"><rect width="200" height="800" fill="#c14c74"/>${many(5, (i) => `<path d="M${-10} ${800 - i * 10}Q${230 - i * 38} ${620 - i * 20} ${160 - i * 40} ${90 + i * 60}Q${40 - i * 20} ${330} -10 ${800 - i * 10}z" fill="${["#cf5f85", "#dd7898", "#ea93ad", "#f4b0c3", "#fbd0da"][i]}"/>`)}<path d="M200 0v300Q150 120 40 0z" fill="#a63a5e"/></g></svg>` },
};
export const boat = `<svg class="boat" viewBox="0 0 300 90" aria-hidden="true"><path d="M8 22q142 40 284 0-22 58-70 60H78Q30 80 8 22z" fill="#8a3f2a"/><path d="M8 22q142 40 284 0l-5 12q-137 38-274 0z" fill="#ffb98a"/><path d="M8 22Q-2 10 6 0q8 10 14 25zM292 22q10-12 2-22-8 10-14 25z" fill="#ffb98a"/><g fill="#f7d6b8"><circle cx="90" cy="60" r="6"/><circle cx="120" cy="64" r="6"/><circle cx="150" cy="65" r="6"/><circle cx="180" cy="64" r="6"/><circle cx="210" cy="60" r="6"/></g></svg>`;
export const swing = `<svg class="ropes" viewBox="0 0 300 700" preserveAspectRatio="none" aria-hidden="true"><path d="M24 0v690M276 0v690" stroke="#c99b5a" stroke-width="7"/>${many(22, (i) => `<circle cx="${i % 2 ? 24 : 276}" cy="${20 + i * 31}" r="9" fill="${i % 4 < 2 ? "#f0a9b4" : "#fff3c9"}"/>`)}<rect x="6" y="672" width="288" height="26" rx="6" fill="#8a5a32"/></svg>`;

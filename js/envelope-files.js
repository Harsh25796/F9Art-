// Turns an unlocked 3D envelope into files: an MP4 video, a GIF and a PDF card with buttons guests can tap.
import { envelope, drawCard, STYLES } from "./envelope3d.js";
import { GIFEncoder, quantize, applyPalette } from "./vendor/gifenc.js";
import { cardOf } from "./invite-more.js";
const tick = () => new Promise((ok) => setTimeout(ok));
export function save(file) { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
// The maker page doesn't carry the invitation fonts, so borrow them from the invitation's own stylesheet.
let fonts; const faces = () => fonts ||= (async () => { const css = await (await fetch("/css/invite-page.css")).text(), s = document.createElement("style"); s.textContent = (css.match(/@font-face\s*{[^}]*}/g) || []).join("").replace(/url\((["']?)\.\.\//g, "url($1/"); document.head.append(s); })();
// A hidden envelope to film. Removed again when the file is ready.
async function studio(d, work) {
  const c = document.createElement("canvas"); c.style.cssText = "position:fixed;left:-600px;top:0;width:270px;height:480px"; document.body.append(c); let on = true;
  try { await faces().catch(() => {}); const look = cardOf(d); await document.fonts.load("750 90px Anybody"); await document.fonts.load("400 40px Hind"); await document.fonts.load("600 40px Hind"); if (look.card.font) await document.fonts.load(`40px "${look.card.font}"`); const env = envelope(c, () => look, { alive: () => on }); if (!env) throw Error("This browser can't draw the envelope. Try Chrome or Safari."); await new Promise((ok) => setTimeout(ok, 400)); env.paint(); return await work(env, look); }
  finally { on = false; setTimeout(() => c.remove(), 200); }
}
const named = (d, ext) => `${[d.a.name, d.b.name].filter(Boolean).join("-").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-") || "invitation"}-envelope.${ext}`;
export const mp4 = (d, say) => studio(d, async (env) => { const f = await env.record("", say); return new File([f], named(d, f.name.split(".").pop()), { type: f.type }); });
export const gif = (d, say) => studio(d, async (env) => {
  const W = 360, H = 640, fps = 10, secs = 6.5, out = GIFEncoder(), c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }), n = fps * secs;
  const read = (from) => { g.drawImage(from, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; }, picks = [];
  await env.film(W, H, 5, 5, (from, i) => { if ([0, 9, 14, 24].includes(i)) picks.push(read(from)); }); // one set of colours for the whole film
  const all = new Uint8ClampedArray(picks.length * W * H * 4); picks.forEach((x, i) => all.set(x, i * x.length)); const palette = quantize(all, 200); await tick();
  await env.film(W, H, fps, secs, async (from, i) => { out.writeFrame(applyPalette(read(from), palette), W, H, i ? { delay: i === n - 1 ? 2500 : 100 } : { palette, delay: 700 }); say(Math.min(99, Math.round(i / n * 100))); if (i % 3 === 0) await tick(); });
  out.finish(); return new File([out.bytes()], named(d, "gif"), { type: "image/gif" });
});
// Two pages: the closed envelope (tap it to open the card) and the card with its buttons.
export const pdf = (d, link, say) => studio(d, async (env, look) => {
  const t = STYLES[look.style], W = 1080, H = 1710, pw = 360, ph = 570, sheet = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = t.bg; g.fillRect(0, 0, W, H); return [c, g]; };
  const pill = (g, x, y, w, h, words) => { g.fillStyle = t.accent; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.fillStyle = t.bg; g.font = "600 42px Hind, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(words, x + w / 2, y + h / 2 + 3, w - 40); };
  const [one, g1] = sheet(); await env.film(W, H, 10, .2, (from) => g1.drawImage(from, 0, 0, W, H), 9); pill(g1, 290, 1400, 500, 110, "Tap to open"); say(40);
  const [two, g2] = sheet(), ch = 1080 / 1024 * 1434; g2.drawImage(drawCard(look.card, t), 0, 0, W, ch); // the card fills the page, buttons sit below it
  const map = d.map || (d.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.venue} ${d.address}`)}` : ""), y = ch + 38, h = 116, boxes = map ? [[50, 560, "Open in 3D and reply", link], [650, 380, "Directions", map]] : [[240, 600, "Open in 3D and reply", link]];
  boxes.forEach(([x, w, words]) => pill(g2, x, y, w, h, words)); say(80);
  const jpg = async (c) => new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/jpeg", .93))).arrayBuffer()), a = await jpg(one), b = await jpg(two), k = pw / W, enc = new TextEncoder();
  const rect = (x, y0, w, h0) => `[${(x * k).toFixed(1)} ${(ph - (y0 + h0) * k).toFixed(1)} ${((x + w) * k).toFixed(1)} ${(ph - y0 * k).toFixed(1)}]`, uri = (u) => new URL(u).href.replace(/[()\\]/g, (x) => `\\${x}`), img = (x) => [`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${x.length}>>\nstream\n`, x, "\nendstream"], draw = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
  const page = (i, c, notes) => [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${i} 0 R>>>>/Contents ${c} 0 R/Annots[${notes}]>>`], objs = [
    ["<</Type/Catalog/Pages 2 0 R>>"], ["<</Type/Pages/Count 2/Kids[3 0 R 4 0 R]>>"], page(5, 7, `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[0 0 ${pw} ${ph}]/Dest[4 0 R/Fit]>>`),
    page(6, 7, boxes.map(([x, w, , u]) => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect${rect(x, y, w, h)}/A<</S/URI/URI(${uri(u)})>>>>`).join("")), img(a), img(b), [`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`]];
  const parts = [], at = []; let n = 0; const put = (x) => { const u = typeof x === "string" ? enc.encode(x) : x; parts.push(u); n += u.length; };
  put("%PDF-1.4\n"); objs.forEach((o, i) => { at.push(n); put(`${i + 1} 0 obj\n`); o.forEach(put); put("\nendobj\n"); }); const x0 = n;
  put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x0}\n%%EOF`);
  return new File(parts, named(d, "pdf"), { type: "application/pdf" });
});

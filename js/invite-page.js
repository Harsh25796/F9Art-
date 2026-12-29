// The invitation website a guest opens. Data comes from /i/<code> (server) or from the link itself.
import { THEMES, EMBLEMS, groom, bride, boat, swing } from "./invite-art.js";
import * as X from "./invite-rich.js";
import "./invite-more.js";
import { tune } from "./tune.js";
import { starter, clean, unpack } from "./invite-data.js";
const app = document.getElementById("app"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const E = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
const slug = (location.pathname.match(/^\/i\/([\w-]+)$/) || [])[1];
const guest = (h.get("to") || q.get("to") || "").slice(0, 60);
let sound = null, preview = !!h.get("d"), paidOwner = false, gen = 0; // gen stops old timers when the maker redraws the preview

async function load() {
  if (slug) { const r = await fetch(`/api/invites/public/${slug}`); if (!r.ok) throw 0; const j = await r.json(); preview = !!j.preview; paidOwner = !!j.owner; return clean(j.data); }
  if (h.get("d")) return unpack(h.get("d"));
  const k = q.get("theme") in THEMES ? q.get("theme") : "mahal"; return clean(starter(k, THEMES[k]));
}
function render(d) {
  const mine = ++gen, live = () => mine === gen;
  const t = THEMES[d.theme] || THEMES.mahal, r = document.documentElement.style;
  for (const [k, v] of Object.entries(t.c)) r.setProperty(`--${k}`, v);
  r.setProperty("--font", `"${t.font}"`);
  const pic = (p, i, cls) => p.photo ? `<img class="who pic ${cls}" alt="" src="${E(p.photo)}">` : (i ? bride : groom)({ ...t.couple[i], ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "")) }).replace('class="who', `class="who ${cls}`);
  const duo = d.duo ? `<img class="who pic solo" alt="" src="${E(d.duo)}">` : "", solo = !!t.solo || !!duo, A = duo ? duo : solo ? (d.a.photo ? `<img class="who pic solo" alt="" src="${E(d.a.photo)}">` : t.centre) : pic(d.a, 0, "a-side"), B = solo ? "" : pic(d.b, 1, "b-side"), one = (s) => [...(s.trim() || "?")][0].toUpperCase();
  const when = d.date ? new Date(d.date) : null, ok = when && !isNaN(when);
  const day = ok ? when.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "", time = ok ? when.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";
  const map = d.map || (d.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.venue} ${d.address}`)}` : "");
  const plainNames = [d.a.name, d.b.name].filter(Boolean).join(" & "), names = E(plainNames), mode = duo ? "solo-in" : { boat: "boat-in", swing: "swing-in", solo: "solo-in" }[t.enter] || "walk";
  document.title = `${plainNames}: you're invited`;
  app.className = t.rich ? `rich doc-${t.rich}` : ""; app.classList.toggle("secret", !!(d.scratch && ok));
  app.innerHTML = `<div class="scene ${["mahal", "jheel", "girja", "kovil", "griha"].includes(d.theme) ? "" : "slide"}"><div class="back">${t.back()}</div>
    <div class="pair ${mode}">${mode === "swing-in" ? swing : ""}${A}${B}${mode === "boat-in" ? boat : ""}</div>
    <div class="title"><div><p class="names">${names}</p>${day ? `<p class="dt">${E(day)}</p>` : ""}</div></div><p class="cue"><a href="#card">Scroll to read</a></p>
    <div class="half l">${t.half(0)}</div><div class="half r">${t.half(1)}</div>
    <div class="welcome"><div class="plaque">${EMBLEMS[d.emblem] || ""}<p class="bless">${E(d.bless)}</p><h1>${guest ? `Welcome, ${E(guest)}` : "You are invited"}</h1><p>to the ${E(d.event)} of ${names}</p><p>&nbsp;</p></div>
    <button class="seal" aria-label="Open the invitation"><b>${E(one(d.a.name))}${d.b.name ? E(one(d.b.name)) : ""}</b></button><p class="hint">Tap the seal to open</p></div></div>
  <section class="card" id="card"><div class="in">${guest ? `<h2>Dear ${E(guest)},</h2><br>` : ""}<p><em>${E(d.intro)}</em></p></div>
    <div class="in"><p class="names">${E(d.a.name)}</p><p>${E(d.a.parents)}</p>${d.b.name ? `<p class="amp">&amp;</p><p class="names" style="margin-top:.4rem">${E(d.b.name)}</p><p>${E(d.b.parents)}</p>` : ""}</div>
    ${ok ? `<div class="in when dt"><p>${E(day)}</p><p>${E(time)}</p></div>` : ""}</section>
  ${ok ? calendar(when, d.scratch) : ""}
  ${ok && when > Date.now() ? '<section class="count dt"><h2>Counting down</h2><ul id="count"></ul></section>' : ""}
  ${d.story.length ? `<section class="story"><h2>${t.solo || !/^(Wedding|Premium weddings|3D envelopes)$/.test(t.kind) ? "Good to know" : "Our story"}</h2>${d.story.map((s) => `<article class="in">${s.photo ? `<div class="photo"><img src="${E(s.photo)}" alt="" loading="lazy"></div>` : `${t.rich ? "" : `<div class="duo" aria-hidden="true">${A}${B}</div>`}`}<h3>${E(s.t)}</h3><p>${E(s.x)}</p></article>`).join("")}</section>` : ""}
  ${d.schedule.length ? `<section class="day"><h2>The celebrations</h2><ol>${d.schedule.map((s) => `<li class="in"><time>${E(s.time)}</time><h3>${E(s.t)}</h3><p>${E(s.x)}</p></li>`).join("")}</ol></section>` : ""}
  ${d.venue ? `<section class="venue in"><h2>${E(d.venue)}</h2><p>${E(d.address)}</p>${map ? `<a class="btn" target="_blank" rel="noopener" href="${E(map)}">Open in Maps</a>` : ""}${ok ? ` <button class="btn" id="cal">Add to calendar</button>` : ""}</section>` : ""}
  ${slug || d.rsvp ? `<section class="reply"><h2>Will you join us?</h2><form id="rsvp"><label>Your name<input name="name" required maxlength="60" value="${E(guest)}"></label><label>Coming?<select name="coming"><option value="yes">Yes, we'll be there</option><option value="no">Sorry, can't make it</option></select></label><label>How many people?<input name="count" type="number" min="1" max="50" value="2"></label><label>Message<input name="msg" maxlength="300"></label><button class="btn">Send reply</button><p role="status"></p></form></section>` : ""}
  <section class="end"><p>${E(d.note)}</p><p class="names" style="margin-top:1rem">${names}</p><small>Invitation by <a href="https://f9art-portfolio.onrender.com/">F9Art</a></small></section>
  <div class="path" aria-hidden="true">${t.rich ? "" : A + B}</div><canvas id="fall" aria-hidden="true"></canvas><button class="sound" aria-pressed="false">Music on</button>`;
  if (t.rich) stage(d, t, names, day, live);
  document.body.classList.remove("open"); document.body.classList.add("shut");
  app.querySelector(".seal").onclick = () => { document.body.classList.replace("shut", "open"); play(true); };
  app.querySelector(".sound").onclick = () => play(!sound?.on);
  document.querySelectorAll(".path .who").forEach((w) => w.setAttribute("class", w.classList.contains("solo") ? "who solo" : "who"));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("on")), { threshold: .15 });
  app.querySelectorAll(".in").forEach((x) => io.observe(x));
  const path = app.querySelector(".path"), [pa, pb] = path.children, walk = () => {
    if (!pa) return; if (!live()) return removeEventListener("scroll", walk); // the couple walk towards each other as you scroll
    const p = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)), w = path.clientWidth, s = 27, x = p * (w / 2 - s);
    pa.style.left = `${x}px`; if (pb) pb.style.right = `${x}px`; else pa.style.left = `${p * (w - s * 2)}px`; const tilt = still || p > .995 ? "0deg" : `${Math.sin(scrollY / 16) * 5}deg`; pa.style.rotate = tilt; if (pb) pb.style.rotate = tilt;
    path.classList.toggle("on", scrollY > innerHeight * .5);
  };
  addEventListener("scroll", walk, { passive: true }); walk();
  const count = document.getElementById("count");
  if (count) { const tick = () => { if (!live()) return clearInterval(timer); let s = Math.max(0, (when - Date.now()) / 1000 | 0); count.innerHTML = [["days", 86400], ["hours", 3600], ["mins", 60], ["secs", 1]].map(([n, k]) => { const v = s / k | 0; s -= v * k; return `<li><b>${v}</b>${n}</li>`; }).join(""); }; const timer = setInterval(tick, 1000); tick(); }
  const cal = document.getElementById("cal");
  if (cal) cal.onclick = () => { // a calendar file works with Google, Apple and Outlook calendars
    const z = (x) => x.toISOString().replace(/[-:]|\.\d{3}/g, ""), esc = (x) => String(x).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//F9Art//Invitation//EN", "BEGIN:VEVENT", `UID:${z(when)}-${Math.random().toString(36).slice(2)}@f9art`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(when)}`, `DTEND:${z(new Date(+when + 4 * 36e5))}`, `SUMMARY:${esc(`${plainNames}: ${d.event}`)}`, `LOCATION:${esc(`${d.venue}, ${d.address}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), download: "invitation.ics" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const form = document.getElementById("rsvp");
  if (form) form.onsubmit = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(form)), say = form.querySelector("[role=status]");
    if (slug) {
      const r = await fetch(`/api/invites/public/${slug}/rsvp`, { method: "POST", headers: { "Content-Type": "application/json", "X-F9": "1" }, body: JSON.stringify({ ...f, count: +f.count, coming: f.coming === "yes" }) }).catch(() => null);
      say.textContent = r?.ok ? "Thank you. The family has your reply." : "That didn't send. Please try again.";
    } else open(`https://wa.me/${d.rsvp}?text=${encodeURIComponent(`${f.name}: ${f.coming === "yes" ? `Yes, ${f.count} coming` : "Sorry, can't make it"}. ${f.msg}`)}`, "_blank", "noopener");
  };
  if (d.scratch && ok) document.fonts.load(`40px "${t.font}"`).finally(() => live() && scratch());
  mark();
  if (!still) petals(t.fall, live);
}
// The month as a page, with the day circled by hand.
function calendar(w, hidden) {
  const y = w.getFullYear(), m = w.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
  return `<section class="cal"><h2>Save the date</h2><div class="month${hidden ? " covered" : ""}"><h3>${w.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3><ol>${["S", "M", "T", "W", "T", "F", "S"].map((x) => `<li class="wd">${x}</li>`).join("")}${"<li></li>".repeat(first)}${Array.from({ length: n }, (_, i) => i + 1 === w.getDate() ? `<li class="on"><svg viewBox="0 0 60 56" aria-hidden="true"><path pathLength="1" d="M31 50C8 34 3 22 7 13 12 3 25 4 30 15 35 3 50 3 54 14c3 11-6 23-25 37"/></svg><b>${i + 1}</b></li>` : `<li>${i + 1}</li>`).join("")}</ol><p>${E(w.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }))}</p>${hidden ? '<canvas id="scratch" aria-hidden="true"></canvas>' : ""}</div>${hidden ? '<p class="tip">Scratch the card with your finger to find the date</p><button class="btn" id="show">Show the date</button>' : ""}</section>`;
}
function scratch() {
  const c = document.getElementById("scratch"), box = c.parentElement, W = c.width = box.clientWidth, H = c.height = box.clientHeight, g = c.getContext("2d"), css = getComputedStyle(document.documentElement);
  const f = g.createLinearGradient(0, 0, W, H); ["#b8862f", "#f7df9a", "#c9973c", "#fff0bd", "#b27d28"].forEach((x, i) => f.addColorStop(i / 4, x)); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.globalAlpha = .35; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "#fff" : "#7a4b10"; g.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6); } g.globalAlpha = 1;
  g.fillStyle = "#5a3408"; g.textAlign = "center"; g.font = `40px ${css.getPropertyValue("--font")}, serif`; g.fillText("Scratch here", W / 2, H / 2, W - 40); g.globalCompositeOperation = "destination-out"; g.lineWidth = 46; g.lineCap = "round"; g.lineJoin = "round";
  const done = () => { app.classList.remove("secret"); c.classList.add("gone"); setTimeout(() => c.remove(), 700); document.getElementById("show")?.remove(); app.querySelector(".tip").textContent = "See you there!"; };
  let last = null; const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  c.onpointerdown = (e) => { last = at(e); c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => { if (!last) return; const p = at(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
  c.onpointerup = c.onpointercancel = () => { if (!last) return; last = null; const px = g.getImageData(0, 0, W, H).data; let n = 0; for (let i = 3; i < px.length; i += 160) n += px[i] < 90; if (n / (px.length / 160) > .42) done(); };
  document.getElementById("show").onclick = done;
}
// Premium themes: painted scene, their own way of opening, and cloth for the pages below.
function stage(d, t, names, day, live) {
  const k = t.rich, sc = app.querySelector(".scene"), pal = [0, 1].map((i) => ({ ...t.couple[i], ...Object.fromEntries(Object.entries(i ? d.b : d.a).filter(([, v]) => v !== "")) })), one = (s) => E([...(s.trim() || "?")][0].toUpperCase());
  const say = t.say || { resham: "Tap the ribbon to untie it", makhmal: "Tap the seal to open", baori: "Tap the lamp to light it", safar: "Tap the auto to start the ride", kitaab: "Tap the book to open it" }[k];
  const hello = `<div class="hello">${EMBLEMS[d.emblem] || ""}<p class="bless">${E(d.bless)}</p><h1>${names}</h1><p>${guest ? `Dear ${E(guest)}, you are invited` : t.solo ? `invites you to the ${E(d.event)}` : `invite you to their ${E(d.event)}`}</p></div>`;
  const key = t.key ? t.key() : { makhmal: `<span class="wax"><b>${one(d.a.name)}${d.b.name ? one(d.b.name) : ""}</b></span>`, baori: X.diya, safar: X.auto("auto", ...pal) }[k] || "";
  const pic = (u) => `<img class="who pic" alt="" src="${E(u)}">`, own = !t.fixed && (d.duo ? pic(d.duo) : ""), each = (i, draw) => { const u = i ? d.b.photo : d.a.photo; return u && !t.fixed ? pic(u) : draw; };
  const inside = t.pop ? X.popup(t.pop, own || (t.solo ? each(0, t.centre) : pal.map((p, i) => each(i, (i ? X.PUPPETS.bride : X.PUPPETS.groom)(p))).join("")))
    : t.env ? '<canvas class="env3" aria-label="3D envelope. Tap to open it, drag to turn it."></canvas>' : k === "safar" ? "" : `<div class="pb">${own || (d.a.photo || d.b.photo ? [d.a.photo, d.b.photo].filter(Boolean).map(pic).join("") : X.pairBack(...pal))}</div>`;
  sc.className = `scene rich-${k}`; sc.style.background = t.env ? t.c.bg : ""; if (["daawat", "deepawali", "saalgirah", "mehendi", "dukaan"].includes(d.theme)) { sc.style.setProperty("--ti", "#fff"); sc.style.setProperty("--ts", "0 2px 10px rgba(0,0,0,.6)"); }
  sc.innerHTML = `<div class="back"></div>${inside}<div class="title"><p class="names">${names}</p>${day ? `<p class="dt">${E(day)}</p>` : ""}</div><p class="cue"><a href="#card">Scroll to read</a></p>${t.pop || t.env ? "" : X.openerHTML(k)}${t.pop ? `<div class="cover">${X.cover(t.cover)}</div>` : ""}<div class="welcome">${hello}<button class="seal key" aria-label="${say}">${key}</button><p class="hint">${say}</p></div>`;
  if (t.cover) sc.querySelector(".hello").style.color = t.cover[2];
  if (!t.pop && !t.env) { const c = X.paint(k); sc.querySelector(".back").append(c); if (k === "baori" && still) X.lightLamps(sc, c, true); else if (k === "baori") sc.querySelector(".key").addEventListener("click", () => setTimeout(() => X.lightLamps(sc, c), 350)); X.dress(sc, k); }
  if (t.env) import("./envelope3d.js").then(({ envelope }) => { if (!live()) return; const env = envelope(sc.querySelector(".env3"), () => ({ style: t.env, card: { top: d.intro, one: d.a.name, two: t.solo ? "" : d.b.name, mid: d.a.parents && t.solo ? d.a.parents : `invite you to their ${d.event}`, date: d.scratch ? "Save the date" : day, venue: d.venue, font: t.font } }), { alive: live }); sc.querySelector(".key").addEventListener("click", () => env?.toggle(true)); if (document.body.classList.contains("open")) env?.toggle(true); if (env && paidOwner && !preview) videoButton(env); });
  if (k === "safar") ride(d, pal, live);
  else X.trims(k, t).then((x) => { if (live()) { app.style.setProperty("--tex", x.tex); app.style.setProperty("--corner", x.corner); } });
  if (t.pop && !still) sc.onpointermove = (e) => { const r = sc.getBoundingClientRect(); sc.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3)); };
}
function videoButton(env) { // only the owner of an unlocked invitation sees this
  const b = Object.assign(document.createElement("button"), { className: "btn vid", textContent: "Save as video" }); document.body.append(b);
  b.onclick = async () => { b.disabled = true; try { const f = await env.record("", (n) => { b.textContent = `Making the video, ${n}%`; }); const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); b.textContent = f.name.endsWith("webm") ? "Saved as WebM. Use Chrome or Safari for MP4" : "Save as video"; } catch (e) { b.textContent = e.message; } b.disabled = false; };
}
// A preview is for looking, not sending: the words sit across every screen.
function mark() { document.getElementById("mark")?.remove(); if (!preview) return; document.body.insertAdjacentHTML("beforeend", `<div id="mark" aria-hidden="true">${"<span>Preview by F9Art</span>".repeat(24)}</div>`); }
// Shaadi Ki Sawari: every section becomes a signboard and the auto drives past them as you scroll.
function ride(d, pal, live) {
  const host = document.createElement("div"); host.className = "road"; const all = [...app.querySelectorAll(":scope > section")]; all[0].before(host); host.append(...all);
  const signs = [...host.querySelectorAll(".card > .in, .cal .month, .count, .story article, .day li, .venue, .reply")]; signs.forEach((s, i) => { s.classList.add("sign", i % 2 ? "right" : "left"); });
  host.insertAdjacentHTML("beforeend", X.auto("driver", ...pal)); const car = host.querySelector(".driver"); let path = null, len = 0, w = 0;
  const lay = () => { if (!live()) return; if (host.clientWidth === w) return; w = host.clientWidth; host.querySelector(".lane")?.remove(); car.style.top = 0; const top = host.getBoundingClientRect().top, spots = signs.map((s) => { const r = s.getBoundingClientRect(); return { offsetTop: r.top - top, offsetHeight: r.height }; }); path = X.road(host, spots); len = path.getTotalLength(); move(); };
  const at = (y) => { let a = 0, b = len; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; path.getPointAtLength(m).y < y ? a = m : b = m; } return a; };
  const move = () => { if (!live()) { removeEventListener("scroll", move); return; } if (!path) return; const y = Math.max(40, Math.min(host.scrollHeight - 60, innerHeight * .62 - host.getBoundingClientRect().top)), l = at(y), p = path.getPointAtLength(l), q = path.getPointAtLength(Math.min(len, l + 12)), dx = q.x - p.x; car.style.transform = `translate(${p.x - 50}px, ${p.y - 62}px) scaleX(${dx < -1 ? -1 : 1}) rotate(${Math.min(14, Math.abs(q.y - p.y))}deg)`; };
  addEventListener("scroll", move, { passive: true }); document.fonts.ready.then(() => setTimeout(lay, 150)); const ro = new ResizeObserver(() => { if (!live()) return ro.disconnect(); lay(); }); ro.observe(host);
}
function petals(cols, live) {
  const c = document.getElementById("fall"), g = c.getContext("2d"); let W, H;
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; size(); addEventListener("resize", size);
  const p = Array.from({ length: 26 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 3 + Math.random() * 5, v: .02 + Math.random() * .04, r: Math.random() * 6, c: cols[i % cols.length] }));
  let last = 0; const draw = (n) => {
    if (!live()) return removeEventListener("resize", size);
    const dt = Math.min(.05, (n - last) / 1000); last = n; g.clearRect(0, 0, W, H);
    for (const a of p) { a.y += a.v * dt; if (a.y > 1.05) { a.y = -.05; a.x = Math.random(); } g.save(); g.translate((a.x + Math.sin(n / 2600 + a.r) * .02) * W, a.y * H); g.rotate(n / 1700 + a.r); g.globalAlpha = .75; g.fillStyle = a.c; g.beginPath(); g.ellipse(0, 0, a.s, a.s * .55, 0, 0, 7); g.fill(); g.restore(); }
    requestAnimationFrame(draw);
  }; requestAnimationFrame(draw);
}
function play(on) {
  const btn = app.querySelector(".sound");
  try { sound ||= tune(new AudioContext()); sound.on = on; on ? sound.ac.resume() : sound.ac.suspend(); btn.textContent = on ? "Music off" : "Music on"; btn.setAttribute("aria-pressed", on); } catch { btn.hidden = true; }
}
document.addEventListener("visibilitychange", () => sound?.on && (document.hidden ? sound.ac.suspend() : sound.ac.resume()));
addEventListener("message", (e) => { if (e.origin === location.origin && e.data?.f9invite) { const o = document.body.classList.contains("open"); if ("mark" in e.data) preview = e.data.mark; render(clean(e.data.f9invite)); if (o && e.data.keep) document.body.classList.replace("shut", "open"); } });
load().then(render).catch(() => { app.innerHTML = '<p class="wait">This invitation isn\'t open yet. If it\'s yours, sign in to see it. If you\'re a guest, please ask the family for the link again.</p>'; });

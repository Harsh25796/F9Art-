// The invitation website a guest opens. Data comes from /i/<code> (server) or from the link itself.
import { THEMES, EMBLEMS, groom, bride, boat, swing } from "./invite-art.js";
import { starter, clean, unpack } from "./invite-data.js";
const app = document.getElementById("app"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const E = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
const slug = (location.pathname.match(/^\/i\/([\w-]+)$/) || [])[1];
const guest = (h.get("to") || q.get("to") || "").slice(0, 60);
let sound = null, gen = 0; // gen stops old timers when the maker redraws the preview

async function load() {
  if (slug) { const r = await fetch(`/api/invites/public/${slug}`); if (!r.ok) throw 0; return clean((await r.json()).data); }
  if (h.get("d")) return unpack(h.get("d"));
  const k = q.get("theme") in THEMES ? q.get("theme") : "mahal"; return clean(starter(k, THEMES[k]));
}
function render(d) {
  const mine = ++gen, live = () => mine === gen;
  const t = THEMES[d.theme] || THEMES.mahal, r = document.documentElement.style;
  for (const [k, v] of Object.entries(t.c)) r.setProperty(`--${k}`, v);
  r.setProperty("--font", `"${t.font}"`);
  const pic = (p, i, cls) => p.photo ? `<img class="who pic ${cls}" alt="" src="${E(p.photo)}">` : (i ? bride : groom)({ ...t.couple[i], ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "")) }).replace('class="who', `class="who ${cls}`);
  const solo = !!t.solo, A = solo ? (d.a.photo ? `<img class="who pic solo" alt="" src="${E(d.a.photo)}">` : t.centre) : pic(d.a, 0, "a-side"), B = solo ? "" : pic(d.b, 1, "b-side"), one = (s) => [...(s.trim() || "?")][0].toUpperCase();
  const when = d.date ? new Date(d.date) : null, ok = when && !isNaN(when);
  const day = ok ? when.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "", time = ok ? when.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";
  const map = d.map || (d.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.venue} ${d.address}`)}` : "");
  const plainNames = [d.a.name, d.b.name].filter(Boolean).join(" & "), names = E(plainNames), mode = { boat: "boat-in", swing: "swing-in", solo: "solo-in" }[t.enter] || "walk";
  document.title = `${plainNames}: you're invited`;
  app.innerHTML = `<div class="scene ${["mahal", "jheel", "girja", "kovil", "griha"].includes(d.theme) ? "" : "slide"}"><div class="back">${t.back()}</div>
    <div class="pair ${mode}">${mode === "swing-in" ? swing : ""}${A}${B}${mode === "boat-in" ? boat : ""}</div>
    <div class="title"><div><p class="names">${names}</p>${day ? `<p>${E(day)}</p>` : ""}</div></div><p class="cue"><a href="#card">Scroll to read</a></p>
    <div class="half l">${t.half(0)}</div><div class="half r">${t.half(1)}</div>
    <div class="welcome"><div class="plaque">${EMBLEMS[d.emblem] || ""}<p class="bless">${E(d.bless)}</p><h1>${guest ? `Welcome, ${E(guest)}` : "You are invited"}</h1><p>to the ${E(d.event)} of ${names}</p><p>&nbsp;</p></div>
    <button class="seal" aria-label="Open the invitation"><b>${E(one(d.a.name))}${d.b.name ? E(one(d.b.name)) : ""}</b></button><p class="hint">Tap the seal to open</p></div></div>
  <section class="card" id="card"><div class="in">${guest ? `<h2>Dear ${E(guest)},</h2><br>` : ""}<p><em>${E(d.intro)}</em></p></div>
    <div class="in"><p class="names">${E(d.a.name)}</p><p>${E(d.a.parents)}</p>${d.b.name ? `<p class="amp">&amp;</p><p class="names" style="margin-top:.4rem">${E(d.b.name)}</p><p>${E(d.b.parents)}</p>` : ""}</div>
    ${ok ? `<div class="in when"><p>${E(day)}</p><p>${E(time)}</p></div>` : ""}</section>
  ${ok && when > Date.now() ? '<section class="count"><h2>Counting down</h2><ul id="count"></ul></section>' : ""}
  ${d.story.length ? `<section class="story"><h2>${solo || t.kind !== "Wedding" ? "Good to know" : "Our story"}</h2>${d.story.map((s) => `<article class="in">${s.photo ? `<div class="photo"><img src="${E(s.photo)}" alt="" loading="lazy"></div>` : `<div class="duo" aria-hidden="true">${A}${B}</div>`}<h3>${E(s.t)}</h3><p>${E(s.x)}</p></article>`).join("")}</section>` : ""}
  ${d.schedule.length ? `<section class="day"><h2>The celebrations</h2><ol>${d.schedule.map((s) => `<li class="in"><time>${E(s.time)}</time><h3>${E(s.t)}</h3><p>${E(s.x)}</p></li>`).join("")}</ol></section>` : ""}
  ${d.venue ? `<section class="venue in"><h2>${E(d.venue)}</h2><p>${E(d.address)}</p>${map ? `<a class="btn" target="_blank" rel="noopener" href="${E(map)}">Open in Maps</a>` : ""}${ok ? ` <button class="btn" id="cal">Add to calendar</button>` : ""}</section>` : ""}
  ${slug || d.rsvp ? `<section class="reply"><h2>Will you join us?</h2><form id="rsvp"><label>Your name<input name="name" required maxlength="60" value="${E(guest)}"></label><label>Coming?<select name="coming"><option value="yes">Yes, we'll be there</option><option value="no">Sorry, can't make it</option></select></label><label>How many people?<input name="count" type="number" min="1" max="50" value="2"></label><label>Message<input name="msg" maxlength="300"></label><button class="btn">Send reply</button><p role="status"></p></form></section>` : ""}
  <section class="end"><p>${E(d.note)}</p><p class="names" style="margin-top:1rem">${names}</p><small>Invitation by <a href="https://f9art-portfolio.onrender.com/">F9Art</a></small></section>
  <div class="path" aria-hidden="true">${A}${B}</div><canvas id="fall" aria-hidden="true"></canvas><button class="sound" aria-pressed="false">Music on</button>`;
  document.body.classList.add("shut");
  app.querySelector(".seal").onclick = () => { document.body.classList.replace("shut", "open"); play(true); };
  app.querySelector(".sound").onclick = () => play(!sound?.on);
  document.querySelectorAll(".path .who").forEach((w) => w.removeAttribute("class") || w.setAttribute("class", "who"));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("on")), { threshold: .15 });
  app.querySelectorAll(".in").forEach((x) => io.observe(x));
  const path = app.querySelector(".path"), [pa, pb] = path.children, walk = () => { if (!live()) return removeEventListener("scroll", walk); // the couple walk towards each other as you scroll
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
  if (!still) petals(t.fall, live);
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
// A quiet plucked melody made in the browser, so there is no copyrighted track to license.
function play(on) {
  const btn = app.querySelector(".sound");
  try {
    if (!sound) {
      const ac = new AudioContext(), out = ac.createGain(); out.gain.value = .16; out.connect(ac.destination);
      const pluck = (f, at, v) => { const n = Math.round(ac.sampleRate / f), len = ac.sampleRate * 2 | 0, b = ac.createBuffer(1, len, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = i < n ? Math.random() * 2 - 1 : (x[i - n] + x[Math.max(0, i - n - 1)]) * .4975; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = b; a.gain.value = v; s.connect(a).connect(out); s.start(at); };
      const S = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16], tune = [2, 3, 4, -1, 6, 4, 3, 2, 1, -1, 2, 0, -1, 4, 5, 6, 7, -1, 6, 5, 4, 3, 2, -1]; let i = 0, at = ac.currentTime + .1;
      sound = { ac, on: false }; setInterval(() => { if (!sound.on) return; at = Math.max(at, ac.currentTime); while (at < ac.currentTime + .8) { if (i % 8 === 0) { pluck(130.800, at, .7); pluck(196, at + .22, .45); } const k = tune[i % tune.length]; if (k >= 0) pluck(261.600 * 2 ** (S[k] / 12), at, .8); i++; at += .44; } }, 200);
    }
    sound.on = on; on ? sound.ac.resume() : sound.ac.suspend(); btn.textContent = on ? "Music off" : "Music on"; btn.setAttribute("aria-pressed", on);
  } catch { btn.hidden = true; }
}
document.addEventListener("visibilitychange", () => sound?.on && (document.hidden ? sound.ac.suspend() : sound.ac.resume()));
addEventListener("message", (e) => { if (e.origin === location.origin && e.data?.f9invite) { const o = document.body.classList.contains("open"); render(clean(e.data.f9invite)); if (o && e.data.keep) document.body.classList.replace("shut", "open"); } });
load().then(render).catch(() => { app.innerHTML = '<p class="wait">This invitation link isn\'t working. Please ask the family to send it again.</p>'; });

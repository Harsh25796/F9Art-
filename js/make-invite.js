// Fill in an invitation and watch it change. Anyone can try it; the preview carries "Preview by F9Art".
// Saving happens in the client's account (?id=5). The link for guests unlocks after payment.
import { THEMES } from "./invite-art.js";
import { ENV_STYLES } from "./invite-more.js"; // also adds the premium and 3D themes
import { starter, clean, pack, unpack } from "./invite-data.js";
const $ = (s) => document.querySelector(s), form = $("#f"), view = $("#view"), Q = new URLSearchParams(location.search), id = Q.get("id"), APP = document.querySelector("meta[name=f9-app]").content;
const first = THEMES[Q.get("theme")] ? Q.get("theme") : "resham";
let d = starter(first, THEMES[first]), slug = "", online = false, inv = null, cfg = null;
const api = async (url, method = "GET", body) => {
  const r = await fetch(url, { method, headers: { "X-F9": "1", ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}) }, body: body instanceof FormData ? body : body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(typeof j.detail === "string" ? j.detail : "That didn't work. Please try again."), { status: r.status }); return j;
};
const say = (t) => { $("#say").textContent = t; };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const field = (label, obj, key, props = {}) => { const { tag = "input", ...p } = props, i = el(tag, { value: obj[key] ?? "", ...p }); i.oninput = () => { obj[key] = i.type === "checkbox" ? i.checked : i.value; changed(); }; return el("label", { className: p.type === "checkbox" ? "chk" : "" }, ...(p.type === "checkbox" ? [i, label] : [label, i])); };
const photo = (label, obj, key = "photo", cut = false) => { // pictures are kept in the client's account
  if (!online) return cut ? el("p", { className: "tip", textContent: `${label}: save your draft first, then add it.` }) : "";
  const i = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" }), box = el("div", {}, el("label", {}, label, i));
  if (obj[key]) box.append(el("button", { type: "button", className: "mini", textContent: "Remove photo", onclick: () => { obj[key] = ""; draw(); changed(); } }));
  i.onchange = async () => { try { let f = i.files[0]; if (!f) return; if (cut) { const { askCutout } = await import("./cutout.js"); f = await askCutout(f); i.value = ""; if (!f) return; } say("Uploading…"); const b = new FormData(); b.append("file", f); obj[key] = (await api("/api/upload/image", "POST", b)).url; say(""); draw(); changed(); } catch (e) { say(e.message); } };
  return box;
};
// Moving to another theme swaps in its sample wording, but keeps everything the person has already changed.
function switchTo(k) {
  const was = clean(starter(d.theme, THEMES[d.theme])), next = clean(starter(k, THEMES[k])), now = clean(d), same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const f of ["event", "emblem", "bless", "intro", "date", "venue", "address", "map", "story", "schedule", "note", "scratch"]) if (same(now[f], was[f])) d[f] = next[f];
  for (const w of ["a", "b"]) { for (const f of ["name", "parents", "turban", "beard"]) if (same(now[w][f], was[w][f])) d[w][f] = next[w][f]; d[w].outfit = d[w].accent = ""; }
  d.theme = k;
}
function draw() {
const kinds = [...new Set(Object.values(THEMES).map((t) => t.kind))];
  $("#themes").replaceChildren(...kinds.flatMap((kind) => [el("p", { className: "kind", textContent: kind }), ...Object.entries(THEMES).filter(([, t]) => t.kind === kind).map(([k, t]) => { const i = el("input", { type: "radio", name: "theme", value: k, checked: d.theme === k }); i.onchange = () => { switchTo(k); draw(); changed(); }; return el("label", {}, i, el("span", { textContent: t.name })); })]));
  const t = THEMES[d.theme] || THEMES.mahal;
  $("#b").hidden = !!t.solo; $("#envStyle").replaceChildren(...(t.env ? [el("label", {}, "Envelope style", (() => { const s = el("select", {}, ...Object.entries(ENV_STYLES).map(([k, n]) => el("option", { value: k, textContent: n }))); s.value = d.env || t.env; s.onchange = () => { d.env = s.value; changed(); }; return s; })())] : []));
  for (const [k, n, who] of [["a", 0, "Groom"], ["b", 1, "Bride"]]) {
    if (t.solo) { if (!n) $("#a").replaceChildren(field("Who is it for?", d.a, "name", { maxLength: 40 }), field("Line under the name", d.a, "parents", { tag: "textarea", rows: 2, maxLength: 160 }), t.fixed ? "" : photo("Your own cartoon or picture", d.a, "photo", true)); continue; }
    const p = d[k], c = (l, key, def) => { const x = field(l, p, key, { type: "color" }); x.lastChild.value = p[key] || def; return x; };
    $(`#${k}`).replaceChildren(field(`${who}'s name`, p, "name", { maxLength: 40 }), field("Parents", p, "parents", { tag: "textarea", rows: 2, maxLength: 160 }),
      t.env ? "" : el("div", { className: "sw" }, ...(["rich", "env"].includes(t.enter) ? [] : [c("Skin", "skin", n ? "#d9a077" : "#c98d62"), c("Hair", "hair", "#21130e")]), c("Outfit", "outfit", t.couple[n].outfit), c(n ? "Dupatta" : "Turban", "accent", t.couple[n].accent)),
      ...(n || ["rich", "env"].includes(t.enter) ? [] : [field("Turban", p, "turban", { type: "checkbox", checked: p.turban !== false }), field("Beard", p, "beard", { type: "checkbox", checked: !!p.beard })]),
      t.fixed ? "" : photo(`Cartoon of the ${who.toLowerCase()}`, p, "photo", true));
  }
  $("#duo").replaceChildren(t.solo || t.fixed ? "" : photo("One cartoon of both of you together", d, "duo", true));
  for (const [k, fields] of [["story", [["Title", "t", { maxLength: 80 }], ["What happened", "x", { tag: "textarea", rows: 3, maxLength: 500 }]]], ["schedule", [["Time", "time", { maxLength: 40 }], ["Event", "t", { maxLength: 80 }], ["Note", "x", { maxLength: 240 }]]]])
    $(`#${k}`).replaceChildren(...d[k].map((s, i) => el("div", { className: "item" }, ...fields.map(([l, key, p]) => field(l, s, key, p)), k === "story" ? photo("Photo", s) : "", el("button", { type: "button", textContent: "Remove", onclick: () => { d[k].splice(i, 1); draw(); changed(); } }))));
  form.elements.scratch.checked = !!d.scratch; form.elements.scratch.onchange = (e) => { d.scratch = e.target.checked; changed(); };
  for (const n of ["event", "emblem", "bless", "intro", "date", "venue", "address", "map", "rsvp", "note"]) { const i = form.elements[n]; i.value = d[n] ?? ""; i.oninput = () => { d[n] = i.value; changed(); }; }
}
let timer; const show = () => view.contentWindow?.postMessage({ f9invite: clean(d), keep: true, mark: !inv?.paid }, location.origin);
function changed() {
  if (id) $("#save").textContent = "Save changes"; clearTimeout(timer); timer = setTimeout(show, 350);
  if (!id) try { localStorage.setItem("f9-invite", JSON.stringify(d)); } catch { /* a draft is only a convenience */ }
}
view.onload = () => setTimeout(show, 500);
document.querySelectorAll("[data-add]").forEach((b) => { b.onclick = () => { d[b.dataset.add].push(b.dataset.add === "story" ? { t: "", x: "", photo: "" } : { time: "", t: "", x: "" }); draw(); changed(); }; });
form.onsubmit = (e) => e.preventDefault();
let base = "";
const forGuest = (g) => `${base}?to=${encodeURIComponent(g)}`;
function guests() {
  $("#list").replaceChildren(...$("#guests").value.split("\n").map((g) => g.trim()).filter(Boolean).slice(0, 500).map((g) => {
    const u = forGuest(g), copy = el("button", { type: "button", className: "mini", textContent: "Copy" }); copy.onclick = async () => { await navigator.clipboard.writeText(u); copy.textContent = "Copied"; };
    return el("li", {}, el("b", { textContent: g }), copy, el("a", { textContent: "WhatsApp", target: "_blank", rel: "noopener", href: `https://wa.me/?text=${encodeURIComponent(`Dear ${g}, you are invited to the ${d.event} of ${[d.a.name, d.b.name].filter(Boolean).join(" & ")}. Open your invitation: ${u}`)}` }));
  }));
}
$("#guests").oninput = guests;
// What the client sees under "Share it": locked with a price, or open with the links.
function share() {
  $("#links").hidden = !inv?.paid; $("#lock").hidden = !inv || inv.paid; if (!inv) return;
  slug = inv.slug; base = `${location.origin}/i/${slug}`; $("#link").value = base; $("#see").href = base; guests();
  $("#video").hidden = !THEMES[d.theme].env; $("#videoAsk").hidden = !!THEMES[d.theme].env;
  const rupees = `₹${(inv.price / 100).toLocaleString("en-IN")}`, names = [d.a.name, d.b.name].filter(Boolean).join(" & "), claimed = inv.pay?.status === "claimed";
  $("#lockText").textContent = claimed ? "We're checking your payment. The link opens as soon as it's confirmed." : `Your draft is saved and only you can see it. Pay ${inv.price ? rupees : "once"} to ${THEMES[d.theme].env ? "remove the preview text and unlock the MP4 video, GIF, PDF and interactive link" : "remove the preview text and get the link for your guests"}.`;
  $("#pay").hidden = claimed || !inv.price; $("#pay").textContent = `Pay ${rupees} and unlock`; $("#ask").hidden = !!inv.price && !claimed;
  $("#ask").href = `https://wa.me/919610600538?text=${encodeURIComponent(`Hi Mohit, my invitation for ${names} is ready (number ${id}, theme ${THEMES[d.theme].name}). Please tell me the price.`)}`;
  $("#free").hidden = !inv.admin;
}
const reload = async () => { inv = await api(`/api/invites/${encodeURIComponent(id)}`); share(); show(); };
async function save() {
  if (id) { await api(`/api/invites/${id}`, "PUT", { data: clean(d) }); await reload(); $("#save").textContent = "Save changes"; return say(inv.paid ? "Saved. Guests with the link see the new version." : "Saved."); }
  if (!cfg) { say("Opening your account. This can take a minute the first time."); location.href = `${APP}/make-invite.html?save=1#d=${await pack(d)}`; return; }
  try { localStorage.setItem("f9-invite", JSON.stringify(d)); } catch { /* fine */ }
  try { const r = await api("/api/invites", "POST", { data: clean(d) }); try { localStorage.removeItem("f9-invite"); } catch { /* fine */ } location.href = `/make-invite.html?id=${r.id}`; }
  catch (e) { if (e.status !== 401) throw e; location.href = `/client?make=1#d=${await pack(d)}`; }
}
const busy = (b, f) => async () => { b.disabled = true; try { await f(); } catch (e) { say(e.message); } b.disabled = false; };
$("#save").onclick = busy($("#save"), save);
$("#pay").onclick = busy($("#pay"), async () => { await save(); await api(`/api/invites/${id}/order`, "POST"); location.href = "/client?tab=invites"; });
$("#free").onclick = busy($("#free"), async () => { await api(`/api/invites/${id}`, "PUT", { data: clean(d), paid: true }); await reload(); say("Unlocked."); });
$("#link").onclick = (e) => e.target.select();
// The files are made on this device, only for an invitation the server says is paid for.
document.querySelectorAll("[data-file]").forEach((b) => { const word = b.textContent; b.onclick = async () => {
  const all = document.querySelectorAll("[data-file]"), told = $("#fileSay"); all.forEach((x) => { x.disabled = true; }); told.textContent = "Keep this page open while we make your file.";
  try {
    const now = await api(`/api/invites/${encodeURIComponent(id)}`); if (!now.paid) throw Error("This opens after payment.");
    const F = await import("./envelope-files.js"), up = (n) => { b.textContent = `${word}, ${n}%`; }, x = clean(now.data), file = b.dataset.file === "pdf" ? await F.pdf(x, `${location.origin}/i/${now.slug}`, up) : await F[b.dataset.file](x, up);
    F.save(file); told.textContent = file.name.endsWith("webm") ? "Saved, but this browser makes WebM instead of MP4. Open this page in Chrome or Safari for an MP4." : "Saved to your downloads. Thank you for choosing us, and we hope your guests love it.";
  } catch (e) { told.textContent = e.message; }
  b.textContent = word; all.forEach((x) => { x.disabled = false; });
}; });
(async () => {
  cfg = await fetch("/api/config").then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : null)).catch(() => null); // null on the public site, which has no server
  if (id) {
    try { inv = await api(`/api/invites/${encodeURIComponent(id)}`); d = clean(inv.data); if (!THEMES[d.theme]) d.theme = "resham"; online = true; $("#rsvpBox").hidden = true; $("#save").textContent = "Save changes"; share(); }
    catch (e) { if (e.status === 401) { location.replace(`/client?next=${encodeURIComponent(id)}`); return; } say(e.message); $("#save").disabled = true; }
  } else try {
    const h = new URLSearchParams(location.hash.slice(1)).get("d"), s = localStorage.getItem("f9-invite");
    if (h) d = await unpack(h); else if (s && !Q.get("theme")) d = clean(JSON.parse(s)); if (!THEMES[d.theme]) d.theme = first;
  } catch { /* start fresh */ }
  draw(); show(); if (Q.get("save") && !id) $("#save").click();
})();

// Fill in an invitation, watch it change, and get a link. Works alone (the link holds the whole invitation)
// or on the server (?id=5), where it saves a short link, photos and replies.
import { THEMES } from "./invite-art.js";
import "./invite-rich.js"; // adds the premium themes
import { DEFAULTS, starter, clean, pack } from "./invite-data.js";
const $ = (s) => document.querySelector(s), form = $("#f"), view = $("#view"), id = new URLSearchParams(location.search).get("id");
let d = starter("mahal", THEMES.mahal), slug = "", online = false;
const api = async (url, method = "GET", body) => {
  const r = await fetch(url, { method, headers: { "X-F9": "1", ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}) }, body: body instanceof FormData ? body : body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(typeof j.detail === "string" ? j.detail : "That didn't work. Please try again."); return j;
};
const say = (t) => { $("#say").textContent = t; };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const field = (label, obj, key, props = {}) => { const { tag = "input", ...p } = props, i = el(tag, { value: obj[key] ?? "", ...p }); i.oninput = () => { obj[key] = i.type === "checkbox" ? i.checked : i.value; changed(); }; return el("label", { className: p.type === "checkbox" ? "chk" : "" }, ...(p.type === "checkbox" ? [i, label] : [label, i])); };
const photo = (label, obj) => { // photos need the server to store them
  if (!online) return "";
  const i = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" }), box = el("div", {}, el("label", {}, label, i));
  if (obj.photo) box.append(el("button", { type: "button", className: "mini", textContent: "Remove photo", onclick: () => { obj.photo = ""; draw(); changed(); } }));
  i.onchange = async () => { try { say("Uploading…"); const b = new FormData(); b.append("file", i.files[0]); obj.photo = (await api("/api/upload/image", "POST", b)).url; say(""); draw(); changed(); } catch (e) { say(e.message); } };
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
  $("#b").hidden = !!t.solo;
  for (const [k, n, who] of [["a", 0, "Groom"], ["b", 1, "Bride"]]) {
    if (t.solo) { if (!n) $("#a").replaceChildren(field("Who is it for?", d.a, "name", { maxLength: 40 }), field("Line under the name", d.a, "parents", { tag: "textarea", rows: 2, maxLength: 160 }), photo("Use your own cut-out picture instead (PNG)", d.a)); continue; }
    const p = d[k], c = (l, key, def) => { const x = field(l, p, key, { type: "color" }); x.lastChild.value = p[key] || def; return x; };
    $(`#${k}`).replaceChildren(field(`${who}'s name`, p, "name", { maxLength: 40 }), field("Parents", p, "parents", { tag: "textarea", rows: 2, maxLength: 160 }),
      el("div", { className: "sw" }, ...(t.enter === "rich" ? [] : [c("Skin", "skin", n ? "#d9a077" : "#c98d62"), c("Hair", "hair", "#21130e")]), c("Outfit", "outfit", t.couple[n].outfit), c(n ? "Dupatta" : "Turban", "accent", t.couple[n].accent)),
      ...(n || t.enter === "rich" ? [] : [field("Turban", p, "turban", { type: "checkbox", checked: p.turban !== false }), field("Beard", p, "beard", { type: "checkbox", checked: !!p.beard })]),
      photo("Use your own full-length cut-out picture (PNG)", p));
  }
  for (const [k, fields] of [["story", [["Title", "t", { maxLength: 80 }], ["What happened", "x", { tag: "textarea", rows: 3, maxLength: 500 }]]], ["schedule", [["Time", "time", { maxLength: 40 }], ["Event", "t", { maxLength: 80 }], ["Note", "x", { maxLength: 240 }]]]])
    $(`#${k}`).replaceChildren(...d[k].map((s, i) => el("div", { className: "item" }, ...fields.map(([l, key, p]) => field(l, s, key, p)), k === "story" ? photo("Photo", s) : "", el("button", { type: "button", textContent: "Remove", onclick: () => { d[k].splice(i, 1); draw(); changed(); } }))));
  form.elements.scratch.checked = !!d.scratch; form.elements.scratch.onchange = (e) => { d.scratch = e.target.checked; changed(); };
  for (const n of ["event", "emblem", "bless", "intro", "date", "venue", "address", "map", "rsvp", "note"]) { const i = form.elements[n]; i.value = d[n] ?? ""; i.oninput = () => { d[n] = i.value; changed(); }; }
}
let timer; const show = () => view.contentWindow?.postMessage({ f9invite: clean(d), keep: true }, location.origin);
function changed() {
  $("#links").hidden = true; clearTimeout(timer); timer = setTimeout(show, 350);
  if (!id) try { localStorage.setItem("f9-invite", JSON.stringify(d)); } catch { /* a draft is only a convenience */ }
}
view.onload = () => setTimeout(show, 500);
document.querySelectorAll("[data-add]").forEach((b) => { b.onclick = () => { d[b.dataset.add].push(b.dataset.add === "story" ? { t: "", x: "", photo: "" } : { time: "", t: "", x: "" }); draw(); changed(); }; });
form.onsubmit = (e) => e.preventDefault();
let base = "";
const forGuest = (g) => slug ? `${base}?to=${encodeURIComponent(g)}` : `${base}&to=${encodeURIComponent(g)}`;
function guests() {
  $("#list").replaceChildren(...$("#guests").value.split("\n").map((g) => g.trim()).filter(Boolean).slice(0, 500).map((g) => {
    const u = forGuest(g), copy = el("button", { type: "button", className: "mini", textContent: "Copy" }); copy.onclick = async () => { await navigator.clipboard.writeText(u); copy.textContent = "Copied"; };
    return el("li", {}, el("b", { textContent: g }), copy, el("a", { textContent: "WhatsApp", target: "_blank", rel: "noopener", href: `https://wa.me/?text=${encodeURIComponent(`Dear ${g}, you are invited to the ${d.event} of ${[d.a.name, d.b.name].filter(Boolean).join(" & ")}. Open your invitation: ${u}`)}` }));
  }));
}
$("#guests").oninput = guests;
$("#save").onclick = async () => {
  try {
    if (id) { slug = (await api(`/api/invites/${id}`, "PUT", { data: clean(d) })).slug; base = `${location.origin}/i/${slug}`; say("Saved. Guests with the link see the new version."); }
    else { base = `${location.origin}/invite.html#d=${await pack(d)}`; say("This link holds the whole invitation. If you change something, send the new link."); }
    $("#link").value = base; $("#links").hidden = false; guests();
  } catch (e) { say(e.message); }
};
$("#link").onclick = (e) => e.target.select();
(async () => {
  if (id) {
    try { const r = await api(`/api/invites/${encodeURIComponent(id)}`); d = clean(r.data); online = true; slug = r.slug; $("#save").textContent = "Save and get the link"; $("#rsvpBox").hidden = true; }
    catch (e) { say(`${e.message} Open this page from your account.`); $("#save").disabled = true; }
  } else try { const s = localStorage.getItem("f9-invite"); if (s) d = clean(JSON.parse(s)); } catch { /* start fresh */ }
  draw(); show();
})();

// The 3D envelope on the invitations page: choose an occasion and a style, change the words, then order it.
// Nothing downloads from here. The video, GIF, PDF and link open in the client's account after payment.
import { envelope, STYLES } from "./envelope3d.js";
import { THEMES } from "./invite-art.js";
import "./invite-more.js";
import { starter, clean, pack } from "./invite-data.js";
const form = document.getElementById("inviteForm"), openBtn = document.getElementById("openBtn"), say = document.getElementById("videoSay"), F = form.elements, APP = document.querySelector('meta[name="f9-app"]')?.content || "";
// wording, sample names, style, and the invitation it becomes when ordered
const KINDS = {
  wedding: ["Together with their families", "wedding", "Meera", "Aarav", "royal", "lifafa"],
  engagement: ["Two families, one ring. Please join us as we celebrate", "engagement", "Meera", "Aarav", "blush", "lifafa"],
  anniversary: ["Still each other's favourite", "anniversary", "Anita", "Suresh", "midnight", "sitara"],
  birthday: ["You are invited to the birthday of", "birthday", "Vihaan", "", "balloon", "gubbara", "Come for cake and games"],
  baby: ["Our little star has arrived", "naming ceremony", "Baby Mehta", "", "cloud", "gubbara", "Join us for the naming ceremony"],
  home: ["New address, same open door", "Griha Pravesh", "The Sharmas", "", "home", "nyota", "Please bless our new home"],
  opening: ["Our doors are ready to open", "grand opening", "Your Shop", "", "opening", "nyota", "Join us for the ribbon cutting"],
  festival: ["Diyas, mithai and good company", "Diwali", "The Mehtas", "", "diwali", "nyota", "Celebrate Diwali with us"],
};
const kind = () => KINDS[F.kind.value], when = () => { const w = new Date(F.date.value); return isNaN(w) ? "" : w.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }); };
const get = () => { const k = kind(); return { style: F.theme.value, card: { top: k[0], mid: k[6] || `invite you to their ${k[1]}`, one: F.one.value || k[2], two: F.two.value, date: when(), venue: F.venue.value } }; };
const env = envelope(document.getElementById("invite"), get, { changed: (open) => { openBtn.textContent = open ? "Close the envelope" : "Open the envelope"; } });
const order = () => { const { style, card } = get(); document.getElementById("order").href = "https://wa.me/919610600538?text=" + encodeURIComponent(`Hi Mohit, I want to ask about the "${STYLES[style].name}" 3D envelope for a ${kind()[1]}.\nNames: ${[card.one, card.two].filter(Boolean).join(" and ")}\nDate: ${card.date}\nVenue: ${card.venue}`); };
F.kind.onchange = () => { const k = kind(); F.one.value = k[2]; F.two.value = k[3]; F.theme.value = k[4]; };
form.addEventListener("input", () => { order(); env?.paint(); }); form.addEventListener("change", () => { order(); env?.paint(); }); order();
if (env) openBtn.onclick = () => env.toggle(); else { openBtn.hidden = true; document.getElementById("invite").hidden = true; document.querySelector(".wm").hidden = true; }
document.getElementById("orderEnv").onclick = async (e) => {
  e.target.disabled = true; say.textContent = "Opening your envelope. The first time can take a minute.";
  const k = kind(), theme = k[5] === "lifafa" || k[5] === "sitara" ? (F.two.value ? k[5] : "gubbara") : F.two.value ? "lifafa" : k[5], d = starter(theme, THEMES[theme]);
  Object.assign(d, { env: F.theme.value, event: k[1], intro: k[0], date: F.date.value || d.date, venue: F.venue.value, address: "", story: [], schedule: [] });
  d.a = { ...d.a, name: F.one.value || k[2], parents: F.two.value ? "" : k[6] || "" }; d.b = { ...d.b, name: F.two.value, parents: "" };
  location.href = `${APP}/make-invite.html?save=1#d=${await pack(clean(d))}`;
};
addEventListener("pageshow", () => { document.getElementById("orderEnv").disabled = false; say.textContent = ""; });

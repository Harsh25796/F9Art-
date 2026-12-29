// The 3D envelope on the invitations page: choose an occasion and a style, change the words, save a sample video.
import { envelope, STYLES } from "./envelope3d.js";
const form = document.getElementById("inviteForm"), openBtn = document.getElementById("openBtn"), save = document.getElementById("saveVideo"), say = document.getElementById("videoSay"), F = form.elements;
const KINDS = {
  wedding: ["Together with their families", "invite you to celebrate their wedding", "Meera", "Aarav", "royal"],
  engagement: ["Two families, one ring", "are getting engaged. Please join us", "Meera", "Aarav", "blush"],
  anniversary: ["Still each other's favourite", "invite you to their anniversary", "Anita", "Suresh", "midnight"],
  birthday: ["You are invited to the birthday of", "Come for cake and games", "Vihaan", "", "balloon"],
  baby: ["Our little star has arrived", "Join us for the naming ceremony", "Baby Mehta", "", "cloud"],
  home: ["New address, same open door", "Please bless our new home", "The Sharmas", "", "home"],
  opening: ["Our doors are ready to open", "Join us for the ribbon cutting", "Your Shop", "", "opening"],
  festival: ["Diyas, mithai and good company", "Celebrate Diwali with us", "The Mehtas", "", "diwali"],
};
const get = () => { const k = KINDS[F.kind.value]; return { style: F.theme.value, card: { top: k[0], mid: k[1], one: F.one.value || k[2], two: F.two.value, date: F.date.value, venue: F.venue.value } }; };
const env = envelope(document.getElementById("invite"), get, { changed: (open) => { openBtn.textContent = open ? "Close the envelope" : "Open the envelope"; } });
const order = () => { const { style, card } = get(); document.getElementById("order").href = "https://wa.me/919610600538?text=" + encodeURIComponent(`Hi Mohit, I want the "${STYLES[style].name}" 3D envelope for a ${F.kind.value}.\nNames: ${[card.one, card.two].filter(Boolean).join(" and ")}\nDate: ${card.date}\nVenue: ${card.venue}`); };
F.kind.onchange = () => { const k = KINDS[F.kind.value]; F.one.value = k[2]; F.two.value = k[3]; F.theme.value = k[4]; };
form.addEventListener("input", () => { order(); env?.paint(); }); form.addEventListener("change", () => { order(); env?.paint(); }); order();
if (env) openBtn.onclick = () => env.toggle(); else { openBtn.hidden = save.hidden = true; document.getElementById("invite").hidden = true; }
save.onclick = async () => {
  save.disabled = true;
  try { const f = await env.record("Preview by F9Art", (n) => { say.textContent = `Making the video, ${n}%. Keep this page open.`; }); const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say.textContent = "Saved to your downloads. The finished video has no preview text."; } catch (e) { say.textContent = e.message; }
  save.disabled = false;
};

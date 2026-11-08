/* F9Art portfolio scripts */

/* ---- Contact details: change these three lines and the buttons update ---- */
const CONTACT = {
  email: "hello@example.com",          // your email address
  whatsapp: "910000000000",            // number with country code, digits only
  instagram: "https://instagram.com/", // full profile link
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- Mobile menu ---- */
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

/* ---- Hero raw / edited slider ---- */
const lens = document.getElementById("lens");
const range = document.getElementById("lensRange");
const tagRaw = lens?.querySelector(".lens__tag--raw");
const tagEdited = lens?.querySelector(".lens__tag--edited");

function setLens(value) {
  const v = Math.round(value);
  lens.style.setProperty("--pos", v + "%");
  range.setAttribute("aria-valuetext", `${v}% raw, ${100 - v}% edited`);
  tagRaw.classList.toggle("is-hidden", v < 24);
  tagEdited.classList.toggle("is-hidden", v > 76);
}

if (lens && range) {
  range.addEventListener("input", () => setLens(range.value));
  setLens(range.value);

  // One intro moment: sweep from raw to edited, then settle near the left.
  if (!reduceMotion) {
    let start = null;
    let cancelled = false;
    const stop = () => { cancelled = true; };
    range.addEventListener("pointerdown", stop, { once: true });
    range.addEventListener("keydown", stop, { once: true });

    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const frame = (now) => {
      if (cancelled) return;
      start ??= now;
      const t = Math.min((now - start) / 2200, 1);
      // 0 -> 100 for the first 65% of the time, then back to 30
      const v = t < 0.65 ? ease(t / 0.65) * 100 : 100 - ease((t - 0.65) / 0.35) * 70;
      range.value = v;
      setLens(v);
      if (t < 1) requestAnimationFrame(frame);
    };
    range.value = 0;
    setLens(0);
    setTimeout(() => requestAnimationFrame(frame), 500);
  }
}

/* ---- Look lab ---- */
const labImg = document.getElementById("labImg");
const labTint = document.getElementById("labTint");
const labCaption = document.getElementById("labCaption");
const looks = document.querySelectorAll('input[name="look"]');
const rows = document.querySelectorAll("[data-adj-row]");

function applyLook(input) {
  const { filter, tint, blend, adj, note } = input.dataset;
  labImg.style.filter = filter;
  labTint.style.background = tint;
  labTint.style.mixBlendMode = blend;
  labCaption.textContent = note;

  adj.split(",").map(Number).forEach((val, i) => {
    const row = rows[i];
    if (!row) return;
    const track = row.querySelector("i");
    const half = Math.abs(val) / 2; // -100..100 maps to 0..50% of the track
    track.style.setProperty("--l", (val < 0 ? 50 - half : 50) + "%");
    track.style.setProperty("--w", half + "%");
    row.querySelector("output").textContent = val > 0 ? "+" + val : String(val);
  });
}

looks.forEach((input) => input.addEventListener("change", () => applyLook(input)));
const checked = document.querySelector('input[name="look"]:checked');
if (checked) applyLook(checked);

/* ---- Contact links and footer year ---- */
const set = (id, href) => { const el = document.getElementById(id); if (el) el.href = href; };
set("linkEmail", "mailto:" + CONTACT.email);
set("linkWhatsapp", "https://wa.me/" + CONTACT.whatsapp);
set("linkInstagram", CONTACT.instagram);
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

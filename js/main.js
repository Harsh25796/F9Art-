/* F9Art portfolio scripts */

/* ---- Contact details: change these three lines and the buttons update ---- */
const CONTACT = {
  email: "mohitss1112@gmail.com",      // your email address
  whatsapp: "919610600538",            // number with country code, digits only
  instagram: "",                       // full Instagram profile link. Leave "" to hide the button
  youtube: "",                         // full YouTube channel link. Leave "" to hide the button
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- Mobile menu ---- */
const toggle = $(".nav-toggle");
const nav = $("#site-nav");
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

/* ---- Before / after slider ---- */
const lens = $("#lens");
const lensRange = $("#lensRange");

function setLens(value) {
  const v = Math.round(value);
  lens.style.setProperty("--pos", v + "%");
  lensRange.setAttribute("aria-valuetext", `${v}% raw, ${100 - v}% edited`);
  $(".lens__tag--raw", lens).classList.toggle("is-hidden", v < 24);
  $(".lens__tag--edited", lens).classList.toggle("is-hidden", v > 76);
}

if (lens && lensRange) {
  lensRange.addEventListener("input", () => setLens(lensRange.value));
  setLens(lensRange.value);

  // One intro moment: sweep from raw to edited, then settle near the left.
  if (!reduceMotion) {
    let start = null;
    let cancelled = false;
    const stop = () => { cancelled = true; };
    lensRange.addEventListener("pointerdown", stop, { once: true });
    lensRange.addEventListener("keydown", stop, { once: true });

    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const frame = (now) => {
      if (cancelled) return;
      start ??= now;
      const t = Math.min((now - start) / 2200, 1);
      const v = t < 0.65 ? ease(t / 0.65) * 100 : 100 - ease((t - 0.65) / 0.35) * 70;
      lensRange.value = v;
      setLens(v);
      if (t < 1) requestAnimationFrame(frame);
    };
    lensRange.value = 0;
    setLens(0);
    const introIO = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { introIO.disconnect(); setTimeout(() => requestAnimationFrame(frame), 300); }
    }, { threshold: 0.5 });
    introIO.observe(lens);
  }
}

/* =====================================================================
   Live look engine. Used by the photo lab and the video grade.
   Each look is a set of slider values plus an optional colour tint.
   ===================================================================== */
const KEYS = ["exposure", "contrast", "saturation", "warmth", "fade", "vignette", "grain"];
const BASE = { exposure: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, vignette: 0, grain: 0 };

const LOOKS = {
  original: { name: "Original", note: "straight from the camera", s: {} },
  cinematic: {
    name: "Cinematic", note: "teal shadows, warm highlights, dark edges", hue: -6,
    s: { exposure: -6, contrast: 28, saturation: -10, warmth: -8, fade: 6, vignette: 38, grain: 18 },
    tint: { bg: "linear-gradient(180deg, rgba(0,110,150,.7), rgba(255,120,30,.6))", blend: "overlay" },
  },
  golden: {
    name: "Golden hour", note: "warm, glowing skin tones", hue: -8,
    s: { exposure: 8, contrast: 8, saturation: 35, warmth: 55, vignette: 15, grain: 6 },
    tint: { bg: "linear-gradient(180deg, rgba(255,175,0,.55), rgba(255,100,0,.35))", blend: "overlay" },
  },
  mono: {
    name: "Mono", note: "deep blacks and strong contrast", gray: 1,
    s: { exposure: -3, contrast: 34, vignette: 30, grain: 28 },
  },
  matte: {
    name: "Matte", note: "lifted blacks, soft and editorial",
    s: { exposure: 8, contrast: -18, saturation: -15, warmth: 6, fade: 55, grain: 10 },
  },
  night: {
    name: "Night blue", note: "cool, moody and high contrast", hue: 12,
    s: { exposure: -18, contrast: 18, saturation: 8, warmth: -45, vignette: 45, grain: 26 },
    tint: { bg: "linear-gradient(180deg, rgba(20,40,200,.7), rgba(2,6,69,.5))", blend: "overlay" },
  },
  vintage: {
    name: "Vintage film", note: "faded colour, warm cast and heavy grain", sepia: 0.28,
    s: { exposure: 4, contrast: -8, saturation: -25, warmth: 35, fade: 40, vignette: 40, grain: 45 },
  },
  vivid: {
    name: "Vivid pop", note: "punchy colour for social posts",
    s: { exposure: 4, contrast: 22, saturation: 60, warmth: 6 },
  },
  bleach: {
    name: "Bleach bypass", note: "gritty, desaturated and sharp-looking",
    s: { exposure: 0, contrast: 45, saturation: -55, vignette: 25, grain: 20 },
  },
  pastel: {
    name: "Soft pastel", note: "light, airy and gentle", hue: 0,
    s: { exposure: 14, contrast: -20, saturation: -10, warmth: 12, fade: 35 },
    tint: { bg: "linear-gradient(180deg, rgba(255,170,200,.45), rgba(150,200,255,.4))", blend: "soft-light" },
  },
};

function lookState(key) {
  const l = LOOKS[key];
  return { ...BASE, ...l.s, hue: l.hue || 0, gray: l.gray || 0, sepia: l.sepia || 0, tint: l.tint || null };
}

function filterString(s) {
  const b = (1 + (s.exposure / 100) * 0.55).toFixed(3);
  const c = (1 + (s.contrast / 100) * 0.7).toFixed(3);
  const sat = Math.max(0, 1 + s.saturation / 100).toFixed(3);
  let f = `brightness(${b}) contrast(${c}) saturate(${sat})`;
  if (s.gray) f += ` grayscale(${s.gray})`;
  if (s.sepia) f += ` sepia(${s.sepia})`;
  if (s.hue) f += ` hue-rotate(${s.hue}deg)`;
  return f;
}

function addLayers(stage) {
  const layers = {};
  ["tint", "warm", "fade", "vig", "grain"].forEach((n) => {
    const el = document.createElement("span");
    el.className = "lk lk--" + n;
    el.setAttribute("aria-hidden", "true");
    stage.appendChild(el);
    layers[n] = el;
  });
  return layers;
}

function paint(target, layers, s) {
  target.style.filter = filterString(s);
  const t = s.tint;
  layers.tint.style.background = t ? t.bg : "transparent";
  layers.tint.style.mixBlendMode = t ? t.blend : "normal";
  layers.tint.style.opacity = t ? 1 : 0;
  layers.warm.style.background = s.warmth >= 0 ? "#ff9628" : "#2a6eff";
  layers.warm.style.opacity = ((Math.abs(s.warmth) / 100) * 0.6).toFixed(3);
  layers.fade.style.opacity = ((s.fade / 100) * 0.7).toFixed(3);
  layers.vig.style.opacity = ((s.vignette / 100) * 0.85).toFixed(3);
  layers.grain.style.opacity = ((s.grain / 100) * 0.7).toFixed(3);
}

/* ---- Photo lab: presets + sliders ---- */
const labImg = $("#labImg");
const labStage = $("#labStage");
if (labImg && labStage) {
  const layers = addLayers(labStage);
  const caption = $("#labCaption");
  const sliders = $$("[data-adj]");
  let key = "original";
  let state = lookState(key);

  const syncSlider = (el) => {
    const min = +el.min, max = +el.max;
    el.style.setProperty("--p", ((el.value - min) / (max - min)) * 100 + "%");
    const out = el.nextElementSibling;
    out.textContent = (+el.value > 0 && min < 0 ? "+" : "") + el.value;
  };
  const render = () => paint(labImg, layers, state);
  const loadSliders = () => sliders.forEach((el) => { el.value = state[el.dataset.adj]; syncSlider(el); });

  function choose(next) {
    key = next;
    state = lookState(key);
    loadSliders();
    render();
    const l = LOOKS[key];
    caption.textContent = key === "original" ? "Original, straight from the camera" : `${l.name}: ${l.note}`;
  }

  $$('input[name="look"]').forEach((r) => r.addEventListener("change", () => choose(r.value)));
  sliders.forEach((el) => el.addEventListener("input", () => {
    state[el.dataset.adj] = +el.value;
    syncSlider(el);
    render();
    caption.textContent = `Custom edit, started from ${LOOKS[key].name}`;
  }));

  $("#labReset").addEventListener("click", () => {
    $('input[name="look"][value="original"]').checked = true;
    choose("original");
  });

  // Hold to compare: show the untouched photo while pressed.
  const cmp = $("#labCompare");
  const showOriginal = () => paint(labImg, layers, lookState("original"));
  ["pointerdown"].forEach((ev) => cmp.addEventListener(ev, showOriginal));
  ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => cmp.addEventListener(ev, render));
  cmp.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") showOriginal(); });
  cmp.addEventListener("keyup", render);
  cmp.addEventListener("contextmenu", (e) => e.preventDefault());

  loadSliders();
  render();
}

/* ---- Video: sample edit with grade chips and a scrubbable timeline ---- */
const player = $("#player");
if (player) {
  const screen = $(".player__screen", player);
  const shotsWrap = $("#shots");
  const shots = $$(".shot", player);
  const scrub = $("#scrub");
  const area = $("#timeline");
  const tc = $("#tc");
  const btn = $("#playBtn");
  const layers = addLayers(screen);

  const DURATION = 15; // seconds for the whole sample edit
  const FPS = 25;
  const fmt = (sec) => {
    const s = Math.floor(sec);
    const f = Math.floor((sec - s) * FPS);
    return [Math.floor(s / 60), s % 60, f].map((n) => String(n).padStart(2, "0")).join(":");
  };

  // Audio waveform made of bars (decorative)
  const wave = $("#wave");
  for (let i = 0; i < 110; i++) {
    const h = 25 + Math.abs(Math.sin(i * 0.37) * 38 + Math.sin(i * 1.3) * 22 + Math.sin(i * 0.11) * 10);
    const bar = document.createElement("i");
    bar.style.height = Math.min(100, h) + "%";
    wave.appendChild(bar);
  }

  let progress = 0; // 0 to 100
  function show(p) {
    progress = p;
    area.style.setProperty("--t", p + "%");
    scrub.value = p;
    const sec = (p / 100) * DURATION;
    tc.textContent = fmt(sec);
    scrub.setAttribute("aria-valuetext", `${fmt(sec).slice(0, 5)} of ${fmt(DURATION).slice(0, 5)}`);
    const idx = p >= 68 ? 2 : p >= 28 ? 1 : 0;
    shots.forEach((s, i) => s.classList.toggle("is-on", i === idx));
  }

  let playing = false;
  let raf = 0;
  let last = 0;
  function tick(now) {
    if (!playing) return;
    const dt = (now - last) / 1000;
    last = now;
    const next = progress + (dt / DURATION) * 100;
    if (next >= 100) { show(100); pause(); return; }
    show(next);
    raf = requestAnimationFrame(tick);
  }
  function play() {
    if (progress >= 100) show(0);
    playing = true;
    btn.textContent = "Pause";
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    btn.textContent = progress >= 100 ? "Replay" : "Play preview";
  }
  btn.addEventListener("click", () => (playing ? pause() : play()));
  scrub.addEventListener("input", () => { if (playing) pause(); show(+scrub.value); btn.textContent = "Play preview"; });

  // Grade the reel with the same looks as the photo lab
  const grade = (key) => paint(shotsWrap, layers, lookState(key));
  $$('input[name="grade"]').forEach((r) => r.addEventListener("change", () => grade(r.value)));
  grade("original");
  show(0);
}

/* ---- GFX: editable text, accent colour, replayable animations ---- */
const gfxRoot = $(".gfx");
if (gfxRoot) {
  const tiles = $$("[data-gfx]");
  const play = (el) => { el.classList.remove("is-playing"); void el.offsetWidth; el.classList.add("is-playing"); };
  const playAll = () => tiles.forEach(play);
  let timer;
  const playAllSoon = () => { clearTimeout(timer); timer = setTimeout(playAll, 500); };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  tiles.forEach((t) => io.observe(t));

  $$("[data-replay]").forEach((b) => b.addEventListener("click", () => play($("[data-gfx]", b.closest(".gfx__item")))));

  const bind = (id, fallback, apply) => {
    const el = $("#" + id);
    el.addEventListener("input", () => { apply(el.value.trim() || fallback); playAllSoon(); });
  };
  bind("gfxName", "Your name here", (v) => { $(".lt b").textContent = v; });
  bind("gfxRole", "Title or role", (v) => { $(".lt span").textContent = v; });
  bind("gfxTeamA", "Team A", (v) => { $$(".bug > span")[0].textContent = v; });
  bind("gfxTeamB", "Team B", (v) => { $$(".bug > span")[1].textContent = v; });
  $$('input[name="gfxAccent"]').forEach((r) => r.addEventListener("change", () => {
    gfxRoot.style.setProperty("--accent", r.value);
    playAll();
  }));
}

/* ---- Templates: one headline and colour for every layout ---- */
const tpls = $(".tpls");
if (tpls) {
  const heads = $$("[data-tpl-text]");
  heads.forEach((h) => { h.dataset.orig = h.textContent; });
  $("#tplText").addEventListener("input", (e) => {
    const v = e.target.value.trim();
    heads.forEach((h) => { h.textContent = v || h.dataset.orig; });
  });
  $$('input[name="tplColor"]').forEach((r) => r.addEventListener("change", () => tpls.style.setProperty("--tpl", r.value)));
}

/* ---- Contact links and footer year ---- */
const setHref = (id, href) => { const el = document.getElementById(id); if (!el) return; if (href) { el.href = href; el.hidden = false; } else { el.hidden = true; } };
setHref("linkEmail", "mailto:" + CONTACT.email);
setHref("linkWhatsapp", "https://wa.me/" + CONTACT.whatsapp);
setHref("linkInstagram", CONTACT.instagram);
setHref("socialInstagram", CONTACT.instagram);
setHref("socialYoutube", CONTACT.youtube);
setHref("fabWhatsapp", "https://wa.me/" + CONTACT.whatsapp);
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();


/* =====================================================================
   Showreel: hero video, work grid, reels, lightbox, quote form
   ===================================================================== */

/* ---- Hero video: show the poster only if the visitor prefers less motion ---- */
const heroVideo = $("#heroVideo");
if (heroVideo && reduceMotion) { heroVideo.removeAttribute("autoplay"); heroVideo.pause(); }

/* ---- Grid and reel clips load and play only while on screen ---- */
const clips = $$(".work video, .reel video");
if (clips.length && !reduceMotion && "IntersectionObserver" in window) {
  const clipIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) {
        if (!v.getAttribute("src")) v.src = v.dataset.src;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.35 });
  clips.forEach((v) => clipIO.observe(v));
}

/* ---- Work filters ---- */
const filterBtns = $$(".filter");
filterBtns.forEach((btn) => btn.addEventListener("click", () => {
  const f = btn.dataset.filter;
  filterBtns.forEach((b) => { const on = b === btn; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
  $$("#works > li").forEach((li) => { li.hidden = f !== "all" && li.dataset.cat !== f; });
}));

/* ---- Lightbox for clips and photos ---- */
const box = $("#lightbox");
if (box) {
  const stage = $("#lightboxStage");
  const title = $("#lightboxTitle");
  const clear = () => { stage.querySelectorAll("video").forEach((v) => v.pause()); stage.replaceChildren(); };

  $$(".work, .reel, .pic").forEach((btn) => btn.addEventListener("click", () => {
    const src = btn.dataset.src;
    const isVideo = /\.(mp4|webm|mov)$/i.test(src);
    let el;
    if (isVideo) {
      el = document.createElement("video");
      el.controls = true; el.autoplay = true; el.loop = true; el.playsInline = true;
      el.src = src;
    } else {
      el = document.createElement("img");
      el.src = src; el.alt = btn.dataset.title || "";
    }
    clear();
    stage.append(el);
    title.textContent = btn.dataset.title || "";
    if (typeof box.showModal === "function") box.showModal(); else box.setAttribute("open", "");
  }));

  $("#lightboxClose").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", clear);
}

/* ---- Quote form: no server needed, it opens WhatsApp with the message filled in ---- */
const quote = $("#quoteForm");
if (quote) {
  quote.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = quote.elements.name.value.trim();
    const contact = quote.elements.contact.value.trim();
    const err = $("#quoteError");
    if (!name || !contact) { err.hidden = false; (name ? quote.elements.contact : quote.elements.name).focus(); return; }
    err.hidden = true;
    const text = [
      "Hi Mohit, I'd like a quote.",
      "Name: " + name,
      "Contact: " + contact,
      "Service: " + quote.elements.service.value,
      "Project: " + (quote.elements.message.value.trim() || "(will share details)"),
    ].join("\n");
    window.open("https://wa.me/" + CONTACT.whatsapp + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  });
}


/* ---- Services tree ---- */
const treeBtn = $("#treeToggle");
if (treeBtn) {
  const branches = $$(".branch details");
  treeBtn.addEventListener("click", () => {
    const open = treeBtn.getAttribute("aria-pressed") !== "true";
    branches.forEach((d) => { d.open = open; });
    treeBtn.setAttribute("aria-pressed", String(open));
    treeBtn.textContent = open ? "Close all branches" : "Open all branches";
  });
}
/* Any link with data-service pre-fills the quote form */
$$("a[data-service]").forEach((a) => a.addEventListener("click", () => {
  const sel = $("#qService");
  const msg = $("#qMsg");
  if (sel) sel.value = a.dataset.service;
  if (msg && a.dataset.note && !msg.value.trim()) msg.value = "I'm interested in: " + a.dataset.note + ". ";
}));

/* ---- Case studies ---- */
const caseBox = $("#caseBox");
if (caseBox) {
  const mk = (src) => { const v = document.createElement("video"); v.src = src; v.controls = true; v.loop = true; v.playsInline = true; v.preload = "metadata"; return v; };
  const reset = () => { $$("video", caseBox).forEach((v) => v.pause()); $("#caseVideo").replaceChildren(); $("#caseBreak").replaceChildren(); };
  $$(".case-card").forEach((card) => card.addEventListener("click", () => {
    const d = card.dataset;
    reset();
    $("#caseTitle").textContent = d.title;
    $("#caseClient").textContent = d.client;
    $("#caseRole").textContent = d.role;
    $("#caseIdea").textContent = d.idea;
    $("#caseDeliver").textContent = d.deliver;
    const main = mk(d.src); main.autoplay = true; main.muted = true;
    $("#caseVideo").append(main);
    $("#caseBreakWrap").hidden = !d.break;
    if (d.break) $("#caseBreak").append(mk(d.break));
    const cta = $("#caseCta");
    cta.dataset.service = "Video editing";
    cta.dataset.note = "a project like " + d.title;
    if (typeof caseBox.showModal === "function") caseBox.showModal(); else caseBox.setAttribute("open", "");
  }));
  $("#caseClose").addEventListener("click", () => caseBox.close());
  caseBox.addEventListener("click", (e) => { if (e.target === caseBox) caseBox.close(); });
  caseBox.addEventListener("close", reset);
  $("#caseCta").addEventListener("click", () => {
    const sel = $("#qService"), msg = $("#qMsg"), c = $("#caseCta");
    if (sel) sel.value = c.dataset.service;
    if (msg && !msg.value.trim()) msg.value = "I'm interested in: " + c.dataset.note + ". ";
    caseBox.close();
  });
}

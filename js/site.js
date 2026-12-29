// Menu, video player, card tilt, loops and the contact form.
(() => {
  // Old links such as ../#pricing (from the blog) go to the matching new page.
  const old = { "#contact": "contact.html", "#pricing": "contact.html", "#weddings": "weddings.html" }[location.hash];
  if (old && document.getElementById("ring")) location.replace(old);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const menu = document.querySelector(".menu"), nav = document.getElementById("nav");
  menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", String(nav.classList.toggle("open"))));

  const player = document.getElementById("player"), frame = player?.querySelector(".frame");
  document.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    player.querySelector("p").textContent = c.dataset.title;
    const own = c.dataset.file, f = document.createElement(own ? "video" : "iframe");
    if (own) Object.assign(f, { src: `/uploads/${encodeURIComponent(own)}`, controls: true, autoplay: true, playsInline: true });
    else { f.src = `https://drive.google.com/file/d/${encodeURIComponent(c.dataset.id)}/preview`; f.allow = "autoplay; fullscreen"; f.title = c.dataset.title; }
    frame.replaceChildren(f);
    player.showModal();
  });
  player?.addEventListener("close", () => frame.replaceChildren());

  if (!still && matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest?.(".card");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - .5) * 14}deg`);
      c.style.setProperty("--rx", `${(.5 - (e.clientY - r.top) / r.height) * 14}deg`);
    });
    document.addEventListener("pointerout", (e) => {
      const c = e.target.closest?.(".card");
      if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); }
    });
  }
  if (!still) {
    const io = new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting ? x.target.play().catch(() => {}) : x.target.pause()));
    document.querySelectorAll(".stack video").forEach((v) => io.observe(v));
  }

  // Blog messages can be copied in one tap.
  document.querySelectorAll(".text blockquote").forEach((q) => { const b = Object.assign(document.createElement("button"), { type: "button", className: "copy", textContent: "Copy" }), words = q.innerText; b.onclick = async () => { try { await navigator.clipboard.writeText(words); b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy"; }, 1500); } catch { b.textContent = "Select the text to copy it"; } }; q.append(b); });

  // What the studio changed in the admin page: pictures, clips, videos and prices. Kept for the next visit, so it shows at once.
  const appUrl = document.querySelector('meta[name="f9-app"]')?.content || "", keep = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* fine without it */ } } };
  const card = (w) => { const b = Object.assign(document.createElement("button"), { className: "card" }), i = Object.assign(new Image(), { src: w.thumb, alt: "", loading: "lazy" }), t = document.createElement("span"), li = document.createElement("li"); t.textContent = w.title; b.append(i, t); Object.assign(b.dataset, { id: w.drive, file: "", title: w.title, seed: w.drive }); li.append(b); return li; };
  const show = (m) => {
    document.querySelectorAll("[data-price]").forEach((x) => { const n = m.prices?.[x.dataset.price]; x.textContent = n ? `for ₹${n.toLocaleString("en-IN")}` : ""; });
    if (!appUrl) return; // the studio's own site already serves the changed files
    document.querySelectorAll("img[src]").forEach((x) => { const n = m.files[x.getAttribute("src")]; if (n) x.src = n; });
    document.querySelectorAll("video[src]").forEach((x) => { const n = m.files[x.getAttribute("src")], q = m.files[x.getAttribute("poster")]; if (q) x.poster = q; if (n) { const on = !x.paused; x.src = n; if (on) x.play().catch(() => {}); } });
    document.querySelectorAll(".card[data-id]").forEach((c) => {
      const key = c.dataset.seed ||= c.dataset.id, w = m.works[key]; if (w === undefined) return;
      if (!w) return c.closest("li").remove();
      c.dataset.id = w.drive; c.dataset.title = w.title; c.querySelector("span").textContent = w.title; const i = c.querySelector("img"); if (i.getAttribute("src") !== w.thumb) i.src = w.thumb;
    });
    m.added.forEach((w) => { const g = document.querySelector(`.grid[data-cat="${w.cat}"]`); if (g && ![...g.querySelectorAll(".card")].some((c) => c.dataset.id === w.drive)) g.prepend(card(w)); });
  };
  const full = (u) => (u.startsWith("/uploads/") ? appUrl + u : u);
  const had = keep.get("f9-media"); if (had?.files) try { show(had); } catch { /* the fresh copy follows */ }
  fetch(`${appUrl}/api/media`).then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : null)).then((m) => {
    if (!m) return;
    for (const k in m.files) m.files[k] = full(m.files[k]);
    for (const w of [...Object.values(m.works), ...m.added]) if (w) w.thumb = full(w.thumb);
    keep.set("f9-media", appUrl ? m : { prices: m.prices, files: {}, works: {}, added: [] }); show(m); if (appUrl) dispatchEvent(new CustomEvent("f9media", { detail: m }));
  }).catch(() => {});

  // Enquiry forms: the window on every page, the contact page and the custom invitation form.
  const enq = document.getElementById("enquire"), want = new URLSearchParams(location.search).get("service"), here = location.pathname.split("/").pop().replace(".html", "");
  const choose = (f, v) => { if (v && [...f.elements.service.options].some((o) => o.value === v)) f.elements.service.value = v; };
  const ask = (title, line, about = "", service = here) => {
    const f = enq.querySelector(".send"); f.hidden = false; enq.querySelector(".thanks")?.remove(); f.querySelector("[role=status]").textContent = "";
    f.dataset.about = about; choose(f, service); document.getElementById("enqTitle").textContent = title; document.getElementById("enqAbout").textContent = line;
    nav?.classList.remove("open"); menu?.setAttribute("aria-expanded", "false"); enq.showModal();
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-enquire]");
    if (b && enq) ask("Enquire now", b.dataset.enquire ? `About: ${b.dataset.enquire}` : "Tell me what you need. I reply with a price and a date.", b.dataset.enquire, b.dataset.service);
  });
  const thank = (form, name, text) => {
    const d = document.createElement("div"), h = document.createElement("h3"), p = document.createElement("p"); d.className = "thanks"; d.tabIndex = -1; d.setAttribute("role", "status");
    h.textContent = `Thank you, ${name.trim().split(/\s+/)[0]}!`; p.textContent = text; d.append(h, p); form.hidden = true; form.after(d); d.focus(); keep.set("f9-asked", { sent: Date.now() });
  };
  let awake = false; const wake = () => { if (!awake && appUrl) { awake = true; fetch(`${appUrl}/healthz`, { mode: "no-cors" }).catch(() => {}); } }; // a sleeping server needs up to a minute, so start it early
  document.querySelectorAll("form.send").forEach((form) => {
    if (form.id) choose(form, want);
    form.addEventListener("focusin", wake, { once: true });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(form), about = form.dataset.about ? ` (${form.dataset.about})` : "", own = "custom" in form.dataset, say = form.querySelector("[role=status]"), types = d.getAll("type").join(", ");
      if (own && !types) { say.textContent = "Choose what I should make, or tick \"Not sure yet\"."; form.querySelector("[name=type]").focus(); return; }
      const service = own ? "Custom invitation" : form.elements.service.selectedOptions[0].text + about;
      const details = own ? [`What: ${types}`, ...["Occasion", "Names", "Venue", "Language", "Budget", "Links"].filter((k) => d.get(k)).map((k) => `${k}: ${d.get(k)}`), "", d.get("details")].join("\n") : d.get("details");
      const send = () => fetch(`${appUrl}/api/enquiries`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-F9": "1" }, body: JSON.stringify({ name: d.get("name"), contact: d.get("contact"), service: service.slice(0, 60), due: d.get("when"), details }) });
      if (e.submitter?.value === "wa") {
        send().catch(() => {});
        window.open(`https://wa.me/919610600538?text=${encodeURIComponent(`Hi Mohit, I'm ${d.get("name")} (${d.get("contact")}).\nI need: ${service}\nBy: ${d.get("when") || "not fixed"}\n${details}`)}`, "_blank", "noopener");
        return thank(form, d.get("name"), "WhatsApp is open with your message written out. Press send there and I'll reply as soon as I see it.");
      }
      const btns = form.querySelectorAll(".row .btn"); btns.forEach((b) => { b.disabled = true; }); say.textContent = "Sending your message…";
      const slow = setTimeout(() => { say.textContent = "Still sending. This can take up to a minute, please keep the page open."; }, 7000);
      const r = await send().catch(() => null); clearTimeout(slow); btns.forEach((b) => { b.disabled = false; });
      if (r?.ok) thank(form, d.get("name"), "Your message has reached me. I'll read it properly and write back within 24 hours with a price and a date.");
      else say.textContent = r?.status === 429 ? "You've sent a few messages already. Please use WhatsApp for this one." : "That didn't go through. Please press \"Send on WhatsApp\", your message is ready there.";
    });
  });

  // After some time on the site, offer the form once. It stays away for a week after that, and for two months after an enquiry.
  const asked = keep.get("f9-asked") || {}, day = 864e5;
  if (enq && !["contact", "privacy", "404"].includes(here) && Date.now() - (asked.seen || 0) > 7 * day && Date.now() - (asked.sent || 0) > 60 * day) {
    let secs = +(sessionStorage.getItem("f9-secs") || 0), far = 0, last = scrollY;
    const timer = setInterval(() => {
      if (document.hidden) return;
      far += Math.abs(scrollY - last); last = scrollY; secs++; try { sessionStorage.setItem("f9-secs", secs); } catch { /* counts this page only */ }
      const busy = document.querySelector("dialog[open]") || document.activeElement?.matches("input,textarea,select") || nav?.classList.contains("open");
      if (busy || !(secs >= 45 || (secs >= 15 && far > innerHeight * 5))) return;
      clearInterval(timer); keep.set("f9-asked", { ...asked, seen: Date.now() });
      ask("Planning a video or an invitation?", "I'm Mohit. Tell me what you have in mind and I'll reply within 24 hours with a price and a date.");
    }, 1000);
  }
  const drop = document.querySelector(".drop");
  document.addEventListener("click", (e) => { if (drop?.open && !drop.contains(e.target)) drop.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drop?.open) { drop.open = false; drop.querySelector("summary").focus(); } });
})();

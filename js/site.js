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

  // Enquiry forms: the pop-up on every page and the one on the contact page.
  const enq = document.getElementById("enquire"), want = new URLSearchParams(location.search).get("service");
  const choose = (f, v) => { if (v && [...f.elements.service.options].some((o) => o.value === v)) f.elements.service.value = v; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-enquire]");
    if (!b || !enq) return;
    const f = enq.querySelector(".send"), page = location.pathname.split("/").pop().replace(".html", "");
    f.dataset.about = b.dataset.enquire; choose(f, b.dataset.service || page);
    document.getElementById("enqAbout").textContent = b.dataset.enquire ? `About: ${b.dataset.enquire}` : "Tell me what you need. I reply with a price and a date.";
    nav?.classList.remove("open"); menu?.setAttribute("aria-expanded", "false");
    enq.showModal();
  });
  document.querySelectorAll("form.send").forEach((form) => {
    if (form.id) choose(form, want);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form), about = form.dataset.about ? ` (${form.dataset.about})` : "", service = form.elements.service.selectedOptions[0].text + about;
      const text = `Hi Mohit, I'm ${d.get("name")} (${d.get("contact")}).\nI need: ${service}\nBy: ${d.get("when") || "not fixed"}\n${d.get("details")}`;
      // Keeps a copy in the admin page. Without a server this does nothing.
      fetch(`${document.querySelector('meta[name="f9-app"]')?.content || ""}/api/enquiries`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-F9": "1" }, body: JSON.stringify({ name: d.get("name"), contact: d.get("contact"), service, due: d.get("when"), details: d.get("details") }) }).catch(() => {});
      if (e.submitter?.value === "mail") location.href = `mailto:mohitss1112@gmail.com?subject=${encodeURIComponent("Project enquiry")}&body=${encodeURIComponent(text)}`;
      else window.open(`https://wa.me/919610600538?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      const say = form.querySelector("[role=status]"); if (say) say.textContent = "Your message is ready. Press send there to finish.";
    });
  });
  const drop = document.querySelector(".drop");
  document.addEventListener("click", (e) => { if (drop?.open && !drop.contains(e.target)) drop.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drop?.open) { drop.open = false; drop.querySelector("summary").focus(); } });
})();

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

  const form = document.getElementById("contactForm");
  if (form) {
    const want = new URLSearchParams(location.search).get("service");
    if (want && [...form.service.options].some((o) => o.value === want)) form.service.value = want;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const text = `Hi Mohit, I'm ${d.get("name")} (${d.get("contact")}).\nI need: ${form.service.selectedOptions[0].text}\nBy: ${d.get("when") || "not fixed"}\n${d.get("details")}`;
      // Keeps a copy in the admin page when the site runs on the server; on the static site this does nothing.
      fetch("/api/enquiries", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-F9": "1" }, body: JSON.stringify({ name: d.get("name"), contact: d.get("contact"), service: form.service.selectedOptions[0].text, due: d.get("when"), details: d.get("details") }) }).catch(() => {});
      if (e.submitter?.value === "mail") location.href = `mailto:mohitss1112@gmail.com?subject=${encodeURIComponent("Project enquiry")}&body=${encodeURIComponent(text)}`;
      else window.open(`https://wa.me/919610600538?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    });
  }
})();

// 3D wedding invitation: four original themes drawn in code, an envelope that opens, falling petals.
import * as T from "./vendor/three.min.js";
const canvas = document.getElementById("invite"), form = document.getElementById("inviteForm"), openBtn = document.getElementById("openBtn");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const THEMES = {
  royal:    { name: "Royal Rajwada",   bg: "#3a0715", paper: "#5c0d22", ink: "#f7d98b", accent: "#d9a441", env: "#7a1430", flap: "#8d1a39", fall: "#e8b84a", art: "arch" },
  marigold: { name: "Marigold mandap", bg: "#3d1602", paper: "#fff3d6", ink: "#7a2e06", accent: "#ee8a0c", env: "#c4570b", flap: "#dc6a12", fall: "#ffa216", art: "garland" },
  midnight: { name: "Midnight stars",  bg: "#03051a", paper: "#0d1440", ink: "#eef0ff", accent: "#b9c4ff", env: "#1a2568", flap: "#24327e", fall: "#ffffff", art: "stars" },
  ivory:    { name: "Ivory garden",    bg: "#1f2b22", paper: "#fbf7ee", ink: "#2f4a38", accent: "#c4798a", env: "#8fa58c", flap: "#a3b89f", fall: "#f1b6c2", art: "leaves" },
};
const data = () => Object.fromEntries(new FormData(form));

function drawCard(d, t) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1434;
  const g = c.getContext("2d"), W = c.width, H = c.height;
  g.fillStyle = t.paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = t.accent; g.lineWidth = 8; g.strokeRect(36, 36, W - 72, H - 72); g.lineWidth = 2; g.strokeRect(58, 58, W - 116, H - 116);
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (t.art === "arch") { // palace arch and pillars
    g.lineWidth = 6; g.beginPath(); g.moveTo(130, H - 130); g.lineTo(130, 520);
    g.bezierCurveTo(130, 320, 300, 300, 360, 260); g.quadraticCurveTo(470, 230, 512, 110); g.quadraticCurveTo(554, 230, 664, 260);
    g.bezierCurveTo(724, 300, 894, 320, 894, 520); g.lineTo(894, H - 130); g.stroke();
    for (let x = 150; x <= 874; x += 36) dot(x, H - 100, 7, t.accent);
  } else if (t.art === "garland") { // hanging marigold strings
    for (let i = 0; i < 11; i++) {
      const x = 100 + i * 82, len = 4 + (i % 2 ? 2 : 0) + (i === 0 || i === 10 ? 9 : 0);
      for (let k = 0; k < len; k++) { dot(x, 90 + k * 34, 17, k % 2 ? "#f6b31c" : "#e86a0a"); dot(x, 90 + k * 34, 6, "#b8480a"); }
      g.fillStyle = "#3f7a2c"; g.beginPath(); g.ellipse(x, 100 + len * 34, 9, 22, 0, 0, 7); g.fill();
    }
  } else if (t.art === "stars") { // crescent and constellation
    let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 220; i++) dot(62 + rnd() * 900, 62 + rnd() * 1310, .6 + rnd() * 2, "rgba(255,255,255,.65)");
    dot(512, 230, 90, "#f3e7b3"); dot(552, 205, 82, t.paper);
  } else { // leaf wreath with blossoms
    for (let a = 0; a < Math.PI * 2; a += .17) {
      const x = 512 + Math.cos(a) * 395, y = 717 + Math.sin(a) * 590;
      g.save(); g.translate(x, y); g.rotate(a + 1.9 + Math.sin(a * 9) * .5); g.fillStyle = "#6f8f6a";
      g.beginPath(); g.ellipse(0, 0, 14, 38, 0, 0, 7); g.fill(); g.restore();
    }
    for (const a of [-2.3, -.9, .8, 2.4]) {
      const x = 512 + Math.cos(a) * 395, y = 717 + Math.sin(a) * 590;
      for (let p = 0; p < 6; p++) dot(x + Math.cos(p * 1.05) * 30, y + Math.sin(p * 1.05) * 30, 25, "#e7a3b1");
      dot(x, y, 18, "#f2cf66");
    }
  }
  g.textAlign = "center"; g.fillStyle = t.ink;
  const line = (s, y, px, font = "Hind", weight = 400, max = 690) => { g.font = `${weight} ${px}px ${font}, serif`; g.fillText(s, W / 2, y, max); };
  line("Together with their families", 470, 40);
  line(d.bride || "Bride", 620, 124, "Anybody", 750);
  g.fillStyle = t.accent; line("&", 725, 80, "Anybody", 500); g.fillStyle = t.ink;
  line(d.groom || "Groom", 860, 124, "Anybody", 750);
  line("invite you to celebrate their wedding", 965, 38);
  g.fillStyle = t.accent; g.fillRect(412, 1015, 200, 4); g.fillStyle = t.ink;
  line(d.date, 1100, 54, "Hind", 600); line(d.venue, 1175, 46);
  return c;
}

let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch { canvas.style.display = "none"; openBtn.hidden = true; }
const orderLink = () => {
  const d = data(), t = THEMES[d.theme];
  document.getElementById("order").href = "https://wa.me/919610600538?text=" + encodeURIComponent(`Hi Mohit, I want the "${t.name}" wedding invitation.\nBride: ${d.bride}\nGroom: ${d.groom}\nDate: ${d.date}\nVenue: ${d.venue}`);
};
orderLink(); form.addEventListener("input", orderLink);
if (renderer) scene3d();

function scene3d() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, .1, 100), pack = new T.Group();
  scene.add(pack);
  const flat = (o = {}) => new T.MeshBasicMaterial({ side: T.DoubleSide, ...o });
  const poly = (pts, mat) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.Mesh(new T.ShapeGeometry(s), mat); };
  const back = new T.Mesh(new T.PlaneGeometry(4, 3), flat()); back.position.z = -.04;
  const card = new T.Mesh(new T.PlaneGeometry(2.9, 4.06), flat());
  const left = poly([[-2, -1.5], [0, -.1], [-2, 1.5]], flat()), right = poly([[2, -1.5], [2, 1.5], [0, -.1]], flat()), bottom = poly([[-2, -1.5], [2, -1.5], [0, .1]], flat());
  left.position.z = right.position.z = .04; bottom.position.z = .05;
  const flap = new T.Group(); flap.position.set(0, 1.5, .06);
  const tri = poly([[-2, 0], [2, 0], [0, -1.75]], flat()); flap.add(tri);
  const seal = new T.Mesh(new T.PlaneGeometry(.55, .55), flat({ transparent: true })); seal.position.set(0, -1.6, .01); flap.add(seal);
  pack.add(back, card, left, right, bottom, flap);
  const N = 160, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) pos.set([(Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 5 - 1], i * 3);
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const fall = new T.Points(geo, new T.PointsMaterial({ size: .09 })); scene.add(fall);

  const paint = () => {
    const d = data(), t = THEMES[d.theme];
    scene.background = null; renderer.setClearColor(t.bg);
    card.material.map?.dispose();
    const tex = new T.CanvasTexture(drawCard(d, t)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    card.material.map = tex; card.material.needsUpdate = true;
    back.material.color.set(t.env); left.material.color.set(t.env).multiplyScalar(1.12); right.material.color.set(t.env).multiplyScalar(1.12);
    bottom.material.color.set(t.flap); tri.material.color.set(t.flap).multiplyScalar(1.18); fall.material.color.set(t.fall);
    const s = document.createElement("canvas"); s.width = s.height = 256; const g = s.getContext("2d");
    g.fillStyle = t.accent; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.fillStyle = t.paper; g.font = "750 90px Anybody, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(`${(d.bride || "B")[0]}${(d.groom || "G")[0]}`.toUpperCase(), 128, 134);
    seal.material.map?.dispose(); const st = new T.CanvasTexture(s); st.colorSpace = T.SRGBColorSpace; seal.material.map = st; seal.material.needsUpdate = true;
  };
  document.fonts.load("750 90px Anybody").then(() => document.fonts.load("400 40px Hind")).finally(paint);
  form.addEventListener("input", paint);

  let open = false, p = 0, rx = 0, ry = 0, down = null, moved = 0;
  const toggle = () => { open = !open; openBtn.textContent = open ? "Close the envelope" : "Open the envelope"; };
  openBtn.addEventListener("click", toggle);
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    ry = Math.max(-.7, Math.min(.7, ry + dx * .006)); rx = Math.max(-.4, Math.min(.4, rx + dy * .004));
  });
  canvas.addEventListener("pointerup", () => { down = null; if (moved < 6) toggle(); });
  canvas.addEventListener("pointercancel", () => { down = null; });
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = Math.max(9, 7.2 / camera.aspect); camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();
  const ease = (x) => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, clamp = (x) => Math.max(0, Math.min(1, x));
  let last = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    p = still ? +open : clamp(p + (open ? dt : -dt) / 2.2);
    const a = ease(clamp(p / .35)), b = ease(clamp((p - .3) / .35)), c = ease(clamp((p - .62) / .38));
    flap.rotation.x = -Math.PI * .96 * a;
    flap.position.z = a > .5 ? -.02 : .06;
    // the card rises out of the pocket, then comes to the front
    card.scale.setScalar(.66 + .34 * c);
    card.position.set(0, -.05 + 2.55 * b - 2.35 * c, -.01 + 1.4 * c);
    card.visible = p > .2;
    pack.position.y = -.5 * b + .5 * c;
    pack.rotation.set(rx, ry + (still || down || open ? 0 : Math.sin(now / 1600) * .12), 0);
    if (!still) {
      for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (.35 + (i % 5) * .08); pos[i * 3] += Math.sin(now / 900 + i) * .002; if (pos[i * 3 + 1] < -6) pos[i * 3 + 1] = 6; }
      geo.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  });
}

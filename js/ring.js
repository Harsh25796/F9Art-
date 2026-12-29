// Home page: a ring of video screens you can spin. The links below it work without WebGL.
import * as T from "./vendor/three.min.js";
const canvas = document.getElementById("ring");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let files = {}; try { files = JSON.parse(localStorage.getItem("f9-media") || "{}").files || {}; } catch { /* shows the originals */ }
const swap = (p) => files[p] || p; // clips replaced in the admin page
const picture = (src) => new Promise((ok) => { const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
start().catch(() => { canvas.style.display = "none"; });

function label(text) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#fda400"; g.fillRect(0, 0, 512, 96);
  g.fillStyle = "#070a2a"; g.font = "600 42px Hind, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 52, 480);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
async function start() {
  // Phones look at the ring from outside. Wide screens stand inside it, so the screens curve across the whole width.
  const wide = canvas.clientWidth / canvas.clientHeight > 1.5, all = JSON.parse(document.getElementById("ringData").textContent), items = wide ? all : all.filter((x) => x.small);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .1, 100), ring = new T.Group();
  scene.add(ring);
  const posters = await Promise.all(items.map((it) => picture(swap(it.poster)))), GAP = .4, dir = wide ? -1 : 1;
  // Each screen takes the shape of its video: tall ones 4:5, wide ones 16:9.
  const shape = posters.map((p) => p && p.width > p.height * 1.2 ? (wide ? [4.9, 2.76] : [3.7, 2.08]) : [2.4, 3]);
  const around = shape.reduce((n, [w]) => n + w + GAP, 0), R = Math.max(3.4, around / (Math.PI * 2)), screens = [], videos = new Map();
  let at = 0;
  items.forEach((it, i) => {
    const [W, H] = shape[i], src = swap(it.video), v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
    if (/^https?:/.test(src)) v.crossOrigin = "anonymous";
    v.src = src; videos.set(it.video, v);
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
    const fit = (tex, w, h) => { // fills the screen, cutting off what doesn't fit
      const k = (w / h) / (W / H);
      tex.repeat.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k);
      tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) / 2);
      tex.colorSpace = T.SRGBColorSpace; mat.map = tex; mat.needsUpdate = true;
    };
    if (posters[i]) fit(new T.CanvasTexture(posters[i]), posters[i].width, posters[i].height); else mat.color.set("#121643");
    v.addEventListener("playing", () => { mat.color.set("#fff"); fit(new T.VideoTexture(v), v.videoWidth, v.videoHeight); }, { once: true });
    const mesh = new T.Mesh(new T.PlaneGeometry(W, H), mat);
    const tag = new T.Mesh(new T.PlaneGeometry(2.4, .45), new T.MeshBasicMaterial({ map: label(it.name) }));
    tag.position.set(0, -H / 2 - .28, 0); mesh.add(tag);
    const a = (at + (W + GAP) / 2) / around * Math.PI * 2; at += W + GAP;
    mesh.position.set(Math.sin(a) * R, 0, Math.cos(a) * R * dir); mesh.rotation.y = a * dir;
    mesh.userData = { href: it.href, v, a, half: (W / 2 + GAP) / R };
    ring.add(mesh); screens.push(mesh);
  });
  addEventListener("f9media", (e) => { files = e.detail.files; videos.forEach((v, p) => { const n = swap(p); if (n !== p && v.getAttribute("src") !== n) { v.crossOrigin = "anonymous"; v.src = n; } }); });
  const cruise = (wide ? .0066 : .0075) / R;
  let angle = -screens[0].userData.a, speed = still ? 0 : cruise, down = null, moved = 0, visible = true;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    if (wide) { camera.fov = 33; camera.position.set(0, .1, 7.9 - R); camera.lookAt(0, -.18, -R); } // always the same distance from the screens in front
    else { camera.position.set(0, .35, R + (w / h < 1 ? 7.4 : 5.6)); camera.lookAt(0, -.15, 0); }
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) videos.forEach((v) => v.pause()); }).observe(canvas);
  canvas.addEventListener("pointerdown", (e) => { down = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (down === null) return;
    const dx = e.clientX - down; down = e.clientX; moved += Math.abs(dx);
    angle += dx * (wide ? .0134 : .017) / R; if (!still) speed = dx * (wide ? .003 : .0031) / R;
  });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.addEventListener("pointerup", (e) => {
    down = null;
    if (moved > 6) return;
    const r = canvas.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObjects(screens, true)[0];
    if (hit) location.href = (hit.object.userData.href || hit.object.parent.userData.href);
  });
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    if (down === null) { angle += speed; if (!still) speed += (cruise - speed) * .03; }
    ring.rotation.y = angle * dir;
    const sees = wide ? Math.atan(Math.tan(33 * Math.PI / 360) * camera.aspect) * 7.9 / R : 1.2;
    screens.forEach((m) => { // only the screens in view play
      const d = Math.abs(Math.atan2(Math.sin(m.userData.a + angle), Math.cos(m.userData.a + angle))), v = m.userData.v;
      if (d < sees + m.userData.half) { if (v.paused && !still) v.play().catch(() => {}); } else if (!v.paused) v.pause();
    });
    renderer.render(scene, camera);
  });
}

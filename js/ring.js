// Home page: a ring of video screens you can spin. The links below it work without WebGL.
import * as T from "./vendor/three.min.js";
const canvas = document.getElementById("ring");
const items = JSON.parse(document.getElementById("ringData").textContent);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
try { start(); } catch { canvas.style.display = "none"; }

function label(text) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#fda400"; g.fillRect(0, 0, 512, 96);
  g.fillStyle = "#070a2a"; g.font = "600 42px Hind, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 52, 480);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .1, 100), ring = new T.Group();
  scene.add(ring);
  // Phones look at the ring from outside. Wide screens stand inside it, so the screens curve across the whole width.
  const W = 2.4, H = 3, wide = canvas.clientWidth / canvas.clientHeight > 1.5, all = [];
  while (all.length < (wide ? 14 : items.length)) all.push(...items);
  const n = all.length, R = Math.max(3.4, (n * (W + .35)) / (Math.PI * 2)), dir = wide ? -1 : 1;
  const screens = [], videos = new Map();
  all.forEach((it, i) => {
    let v = videos.get(it.video); // repeated screens share one video
    if (!v) { v = Object.assign(document.createElement("video"), { src: it.video, muted: true, loop: true, playsInline: true, preload: "auto" }); videos.set(it.video, v); }
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
    const img = new Image();
    const fit = (tex, w, h) => { // cover-crop into the 4:5 screen
      const k = (w / h) / (W / H);
      tex.repeat.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k);
      tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) / 2);
      tex.colorSpace = T.SRGBColorSpace; mat.map = tex; mat.needsUpdate = true;
    };
    img.onload = () => { if (!mat.map) fit(new T.CanvasTexture(img), img.width, img.height); };
    img.src = it.poster;
    v.addEventListener("playing", () => fit(new T.VideoTexture(v), v.videoWidth, v.videoHeight), { once: true });
    const mesh = new T.Mesh(new T.PlaneGeometry(W, H), mat);
    const tag = new T.Mesh(new T.PlaneGeometry(W, W * 96 / 512), new T.MeshBasicMaterial({ map: label(it.name) }));
    tag.position.set(0, -H / 2 - .3, 0); mesh.add(tag);
    const a = (i / n) * Math.PI * 2;
    mesh.position.set(Math.sin(a) * R, 0, Math.cos(a) * R * dir); mesh.rotation.y = a * dir;
    mesh.userData = { href: it.href, v };
    ring.add(mesh); screens.push(mesh);
  });
  const cruise = wide ? .0011 : .0022;
  let angle = 0, speed = still ? 0 : cruise, down = null, moved = 0, visible = true;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    if (wide) { camera.fov = 33; camera.position.set(0, .1, 1.6); camera.lookAt(0, -.18, -R); }
    else { camera.position.set(0, .35, R + (w / h < 1 ? 7.4 : 5.6)); camera.lookAt(0, -.15, 0); }
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  canvas.addEventListener("pointerdown", (e) => { down = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (down === null) return;
    const dx = e.clientX - down; down = e.clientX; moved += Math.abs(dx);
    angle += dx * (wide ? .0022 : .005); if (!still) speed = dx * (wide ? .0005 : .0009);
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
    const play = new Set(); // only the screens facing you play
    screens.forEach((m, i) => { if (Math.cos((i / n) * Math.PI * 2 + angle) > (wide ? .5 : .3)) play.add(m.userData.v); });
    videos.forEach((v) => { if (play.has(v) && v.paused && !still) v.play().catch(() => {}); else if (!play.has(v) && !v.paused) v.pause(); });
    renderer.render(scene, camera);
  });
}

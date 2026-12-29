// The 3D envelope: used on the invitations page, inside envelope invitations, and to record a video.
import * as T from "./vendor/three.min.js";
import { tune } from "./tune.js";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const STYLES = {
  royal:    { name: "Royal Rajwada",   bg: "#3a0715", paper: "#5c0d22", ink: "#f7d98b", accent: "#d9a441", env: "#7a1430", flap: "#8d1a39", fall: "#e8b84a", art: "arch" },
  marigold: { name: "Marigold mandap", bg: "#3d1602", paper: "#fff3d6", ink: "#7a2e06", accent: "#ee8a0c", env: "#c4570b", flap: "#dc6a12", fall: "#ffa216", art: "garland" },
  midnight: { name: "Midnight stars",  bg: "#03051a", paper: "#0d1440", ink: "#eef0ff", accent: "#b9c4ff", env: "#1a2568", flap: "#24327e", fall: "#ffffff", art: "stars" },
  ivory:    { name: "Ivory garden",    bg: "#1f2b22", paper: "#fbf7ee", ink: "#2f4a38", accent: "#c4798a", env: "#8fa58c", flap: "#a3b89f", fall: "#f1b6c2", art: "leaves" },
  blush:    { name: "Blush hearts",    bg: "#4a1a2c", paper: "#fff3f2", ink: "#7a2540", accent: "#d9728a", env: "#d98a9a", flap: "#e8a3af", fall: "#ffc2cc", art: "hearts" },
  balloon:  { name: "Balloon party",   bg: "#12408a", paper: "#ffffff", ink: "#1d3f7a", accent: "#ff6b6b", env: "#ffd23f", flap: "#ffdf70", fall: "#ff8fab", art: "balloons" },
  cloud:    { name: "Sleepy moon",     bg: "#4a4a8a", paper: "#f4f1ff", ink: "#4a3f7a", accent: "#a88ad0", env: "#b9b0e8", flap: "#cbc4f2", fall: "#fff0b8", art: "moon" },
  home:     { name: "Toran at the door", bg: "#5a2210", paper: "#fffaf0", ink: "#5f2a12", accent: "#d9691a", env: "#b84a2c", flap: "#cc5a38", fall: "#ffb81f", art: "toran" },
  opening:  { name: "Grand opening",   bg: "#0c3034", paper: "#fdfdf6", ink: "#123f44", accent: "#c9902f", env: "#17686f", flap: "#1f7f86", fall: "#f0c35a", art: "ribbon" },
  diwali:   { name: "Diya night",      bg: "#1c0a3c", paper: "#2a1258", ink: "#ffe3a0", accent: "#ff9a2e", env: "#5a2f9a", flap: "#6d3fb0", fall: "#ffcf5a", art: "diyas" },
};
export function drawCard(d, t) {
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
  } else if (t.art === "hearts") {
    for (let i = 0; i < 26; i++) { const top = i < 13, x = 90 + (i % 13) * 70, y = (top ? 130 : H - 130) + (i % 2) * 44, r = 15 + (i % 3) * 6; g.fillStyle = i % 2 ? t.accent : "#f6b8c4"; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * .4, x - r, y - r * 1.5, x, y - r * .5); g.bezierCurveTo(x + r, y - r * 1.5, x + r * 2, y - r * .4, x, y + r); g.fill(); }
  } else if (t.art === "balloons") {
    [["#ff6b6b", 170, 220, 74], ["#ffd23f", 300, 170, 60], ["#4d96ff", 430, 230, 66], ["#6bcb77", 590, 180, 62], ["#c77dff", 720, 230, 72], ["#ff9f1c", 860, 190, 60]].forEach(([c, x, y, r]) => { g.strokeStyle = "#8aa0c0"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + r); g.quadraticCurveTo(x + 14, y + 130, 512 + (x - 512) * .3, 400); g.stroke(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * .86, r, 0, 0, 7); g.fill(); dot(x - r * .3, y - r * .35, r * .16, "rgba(255,255,255,.7)"); }); for (let i = 0; i < 90; i++) { g.fillStyle = ["#ff6b6b", "#ffd23f", "#4d96ff", "#6bcb77"][i % 4]; g.fillRect(70 + (i * 97) % 880, H - 220 + (i * 53) % 150, 12, 7); }
  } else if (t.art === "moon") {
    dot(512, 250, 120, "#ffe9a8"); dot(562, 222, 104, t.paper); for (let i = 0; i < 40; i++) dot(80 + (i * 137) % 860, 90 + (i * 71) % 330, 3 + i % 4, "#d9c0f0"); for (let i = 0; i < 9; i++) dot(110 + i * 100, H - 110, 62, i % 2 ? "#d9d0f6" : "#e8e2fb");
  } else if (t.art === "toran" || t.art === "ribbon") {
    if (t.art === "ribbon") { g.fillStyle = "#c92f2f"; g.fillRect(58, 250, W - 116, 34); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(512 + s * 72, 250, 74, 40, s * .4, 0, 7); g.fill(); } dot(512, 262, 30, "#e85a4a"); }
    for (let i = 0; i < 17; i++) { const x = 72 + i * 55; dot(x, 84, 20, i % 2 ? "#ffb81f" : "#f07a12"); dot(x, 84, 7, "#b04a08"); g.fillStyle = "#3f8a3a"; g.beginPath(); g.ellipse(x, 138, 13, 36, 0, 0, 7); g.fill(); } for (let i = 0; i < 12; i++) { g.save(); g.translate(512, H - 150); g.rotate(i / 12 * Math.PI * 2); g.fillStyle = i % 2 ? "#ffb81f" : t.accent; g.beginPath(); g.ellipse(0, -48, 13, 30, 0, 0, 7); g.fill(); g.restore(); } dot(512, H - 150, 18, "#fff");
  } else if (t.art === "diyas") {
    for (let i = 0; i < 8; i++) for (const y of [180, H - 130]) { const x = 120 + i * 112; g.fillStyle = "#c2562a"; g.beginPath(); g.ellipse(x, y, 38, 24, 0, 0, Math.PI); g.fill(); g.fillStyle = "#ffb02e"; g.beginPath(); g.ellipse(x, y - 24, 11, 25, 0, 0, 7); g.fill(); dot(x, y - 18, 5, "#fff6c0"); }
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
  const line = (s, y, px, font = "Hind", weight = 400, max = 690) => { g.font = `${weight} ${px}px ${font}, "Rozha Hindi", serif`; g.fillText(s, W / 2, y, max); };
  const wrap = (s, y, px, max = 640, rows = 2) => { g.font = `400 ${px}px Hind, "Rozha Hindi", serif`; const out = [""]; for (const w of String(s).split(/\s+/)) { const n = `${out.at(-1)} ${w}`.trim(); if (g.measureText(n).width > max && out.at(-1) && out.length < rows) out.push(w); else out[out.length - 1] = n; } out.forEach((l, i) => g.fillText(l, W / 2, y + i * px * 1.25, max)); };
  const big = d.font || "Anybody", two = !!d.two; wrap(d.top, 440, 38);
  line(d.one, two ? 620 : 735, 124, big, 750); if (two) { g.fillStyle = t.accent; line("&", 725, 80, big, 500); g.fillStyle = t.ink; line(d.two, 860, 124, big, 750); }
  wrap(d.mid, 950, 38); g.fillStyle = t.accent; g.fillRect(412, 1022, 200, 4); g.fillStyle = t.ink; line(d.date, 1100, 54, "Hind", 600); line(d.venue, 1175, 46);
  return c;
}
// get() returns { style, card: { top, one, two, mid, date, venue, font } }.
export function envelope(canvas, get, { changed, alive } = {}) {
  let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); } catch { return null; }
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
    const { card: d, style } = get(), t = STYLES[style] || STYLES.royal;
    scene.background = null; renderer.setClearColor(t.bg);
    card.material.map?.dispose();
    const tex = new T.CanvasTexture(drawCard(d, t)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    card.material.map = tex; card.material.needsUpdate = true;
    back.material.color.set(t.env); left.material.color.set(t.env).multiplyScalar(1.12); right.material.color.set(t.env).multiplyScalar(1.12);
    bottom.material.color.set(t.flap); tri.material.color.set(t.flap).multiplyScalar(1.18); fall.material.color.set(t.fall);
    const s = document.createElement("canvas"); s.width = s.height = 256; const g = s.getContext("2d");
    g.fillStyle = t.accent; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.fillStyle = t.paper; g.font = "750 90px Anybody, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText([d.one, d.two].map((x) => [...(x || "")][0] || "").join("").toUpperCase() || "F9", 128, 134);
    seal.material.map?.dispose(); const st = new T.CanvasTexture(s); st.colorSpace = T.SRGBColorSpace; seal.material.map = st; seal.material.needsUpdate = true;
  };
  document.fonts.load("750 90px Anybody").then(() => document.fonts.load("400 40px Hind")).then(() => get().card.font && document.fonts.load(`40px "${get().card.font}"`)).finally(paint);

  let open = false, p = 0, rx = 0, ry = 0, down = null, moved = 0;
  const toggle = (to = !open) => { open = to; changed?.(open); };
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    ry = Math.max(-.7, Math.min(.7, ry + dx * .006)); rx = Math.max(-.4, Math.min(.4, rx + dy * .004));
  });
  canvas.addEventListener("pointerup", () => { down = null; if (moved < 6) toggle(); });
  canvas.addEventListener("pointercancel", () => { down = null; });
  let size = null; const resize = () => {
    const [w, h] = size || [canvas.clientWidth, canvas.clientHeight]; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = Math.max(9, 7.2 / camera.aspect); camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();
  const ease = (x) => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, clamp = (x) => Math.max(0, Math.min(1, x));
  let last = 0, after = null;
  let filming = false;
  const step = (now, dt) => {
    p = still && !filming ? +open : clamp(p + (open ? dt : -dt) / 2.2);
    const a = ease(clamp(p / .35)), b = ease(clamp((p - .3) / .35)), c = ease(clamp((p - .62) / .38));
    flap.rotation.x = -Math.PI * .96 * a;
    flap.position.z = a > .5 ? -.02 : .06;
    // the card rises out of the pocket, then comes to the front
    card.scale.setScalar(.66 + .34 * c);
    card.position.set(0, -.05 + 2.55 * b - 2.35 * c, -.01 + 1.4 * c);
    card.visible = p > .2;
    pack.position.y = -.5 * b + .5 * c;
    pack.rotation.set(rx, ry + (still || down || open ? 0 : Math.sin(now / 1600) * .12), 0);
    if (!still || filming) {
      for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (.35 + (i % 5) * .08); pos[i * 3] += Math.sin(now / 900 + i) * .002; if (pos[i * 3 + 1] < -6) pos[i * 3 + 1] = 6; }
      geo.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop((now) => {
    if (alive && !alive()) { renderer.setAnimationLoop(null); renderer.dispose(); return; }
    if (filming) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    step(now, dt); after?.(now);
  });
  // Steps through the opening one frame at a time, for the GIF and the PDF. `each` gets the drawn canvas and the frame number.
  const film = async (W, H, fps, secs, each, opens = .8) => {
    const ratio = renderer.getPixelRatio(); filming = true; renderer.setPixelRatio(1); size = [W, H]; rx = ry = 0; toggle(false); p = 0; resize();
    try { for (let i = 0; i < fps * secs; i++) { const s = i / fps; if (s >= opens && !open) toggle(true); step(s * 1000, 1 / fps); await each(renderer.domElement, i); } }
    finally { filming = false; size = null; renderer.setPixelRatio(ratio); resize(); }
  };
  // Records the envelope opening as a tall phone video. `mark` writes a preview line across every frame.
  const record = (mark, say = () => {}) => new Promise((ok, no) => {
    const type = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((x) => window.MediaRecorder?.isTypeSupported(x));
    const sound = !type?.startsWith("video/mp4") || type.includes("mp4a"); // phones play MP4 sound only as AAC
    if (!type) return no(Error("This browser can't save video. Try Chrome or Safari."));
    const W = 1080, H = 1920, out = document.createElement("canvas"); out.width = W; out.height = H; const g = out.getContext("2d"), ratio = renderer.getPixelRatio();
    let ac = null; const tracks = [...out.captureStream(30).getVideoTracks()]; try { ac = new AudioContext(); const to = ac.createMediaStreamDestination(), m = tune(ac, to); m.on = sound; if (sound) tracks.push(...to.stream.getAudioTracks()); ac.stopTune = () => clearInterval(m.timer); } catch { /* silent video */ }
    const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: type, videoBitsPerSecond: 7e6 }), bits = []; rec.ondataavailable = (e) => e.data.size && bits.push(e.data);
    renderer.setPixelRatio(1); size = [W, H]; rx = ry = 0; toggle(false); p = 0; resize(); let t0 = 0;
    const end = () => { after = null; size = null; renderer.setPixelRatio(ratio); resize(); ac?.stopTune?.(); ac?.close(); };
    rec.onerror = () => { end(); no(Error("The video didn't finish. Please try again.")); };
    rec.onstop = () => { end(); ok(new File(bits, `invitation.${type.includes("mp4") ? "mp4" : "webm"}`, { type: type.split(";")[0] })); };
    after = (now) => {
      t0 ||= now; const s = (now - t0) / 1000; g.drawImage(renderer.domElement, 0, 0, W, H); if (s > 1.6 && s < 2 && !open) toggle(true); if (s > 5) ry = Math.sin((s - 5) * .9) * .22;
      if (mark) { g.save(); g.fillStyle = "rgba(255,255,255,.5)"; g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.font = "600 62px Hind, sans-serif"; g.textAlign = "center"; g.translate(W / 2, H / 2); g.rotate(-.5); for (let y = -900; y <= 900; y += 300) { g.strokeText(mark, 0, y); g.fillText(mark, 0, y); } g.restore(); }
      say(Math.min(99, Math.round(s / 12 * 100))); if (s >= 12 && rec.state === "recording") rec.stop();
    };
    rec.start(500);
  });
  return { toggle, paint, record, film };
}

// Turns a cartoon on a plain background into a paper cut-out: clears the background, trims it, adds a white edge.
// Works in the browser, so the picture isn't sent anywhere until it is saved.
export async function cutout(file) {
  const im = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
  const src = document.createElement("canvas"); src.width = w; src.height = h; const g = src.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const base = g.getImageData(0, 0, w, h); let clear = 0; for (let i = 3; i < base.data.length; i += 4) clear += base.data[i] < 20;
  const already = clear > w * h * .05;
  return { already, make: (limit, edge) => {
    const im2 = new ImageData(new Uint8ClampedArray(base.data), w, h), p = im2.data;
    if (!already) { // spread in from the borders through pixels close to the border's own colour
      const hit = new Uint8Array(w * h), stack = [], ref = new Int32Array(w * h), px = (n) => [p[n * 4], p[n * 4 + 1], p[n * 4 + 2]], far = (a, b) => { const A = px(a), B = px(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
      const add = (n, r) => { if (!hit[n] && far(n, r) < limit) { hit[n] = 1; ref[n] = r; stack.push(n); } }, corners = [0, w - 1, (h - 1) * w, h * w - 1];
      for (let x = 0; x < w; x++) { add(x, corners[x < w / 2 ? 0 : 1]); add((h - 1) * w + x, corners[x < w / 2 ? 2 : 3]); } for (let y = 0; y < h; y++) { add(y * w, corners[y < h / 2 ? 0 : 2]); add(y * w + w - 1, corners[y < h / 2 ? 1 : 3]); }
      while (stack.length) { const n = stack.pop(), x = n % w, r = ref[n]; if (x) add(n - 1, r); if (x < w - 1) add(n + 1, r); if (n >= w) add(n - w, r); if (n < w * (h - 1)) add(n + w, r); }
      for (let n = 0; n < w * h; n++) if (hit[n]) p[n * 4 + 3] = 0; else { let c = 0; for (const m of [n - 1, n + 1, n - w, n + w]) c += m >= 0 && m < w * h && hit[m]; if (c) p[n * 4 + 3] = 255 - c * 55; }
    }
    let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (p[i] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 <= x0) return null;
    const t = document.createElement("canvas"); t.width = w; t.height = h; t.getContext("2d").putImageData(im2, 0, 0);
    const e = edge ? Math.max(5, Math.round(h / 110)) : 0, out = document.createElement("canvas"); out.width = x1 - x0 + 1 + e * 2; out.height = y1 - y0 + 1 + e * 2; const o = out.getContext("2d"), at = (dx, dy) => o.drawImage(t, e - x0 + dx, e - y0 + dy);
    if (e) { for (let i = 0; i < 28; i++) at(Math.cos(i / 28 * 6.283) * e, Math.sin(i / 28 * 6.283) * e); o.globalCompositeOperation = "source-in"; o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height); o.globalCompositeOperation = "source-over"; }
    at(0, 0); return out;
  } };
}
// A small window to check the result before it goes on the invitation. Gives back a PNG file, or null.
export async function askCutout(file) {
  const c = await cutout(file), box = document.createElement("dialog"); box.className = "cut";
  box.innerHTML = `<h2>Check the cut-out</h2><div class="board"></div><p role="status"></p>${c.already ? "" : '<label>How much background to remove<input type="range" min="8" max="120" value="38" name="limit"></label>'}<label class="chk"><input type="checkbox" checked name="edge">White paper edge</label><p class="row"><button type="button" class="btn" value="ok">Use this picture</button><button type="button" class="btn ghost">Cancel</button></p>`;
  document.body.append(box); let last = null; const q = (s) => box.querySelector(s);
  const draw = () => { last = c.make(+(q("[name=limit]")?.value || 0), q("[name=edge]").checked); q(".board").replaceChildren(last || ""); q("[role=status]").textContent = last ? "" : "Everything was removed. Move the slider left."; }; draw(); box.oninput = draw; box.showModal();
  return new Promise((ok) => { box.onclose = () => { box.remove(); ok(null); }; q(".ghost").onclick = () => box.close(); q("[value=ok]").onclick = () => last && last.toBlob((b) => { ok(new File([b], "cutout.png", { type: "image/png" })); box.close(); }, "image/png"); });
}

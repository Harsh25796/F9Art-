import { useEffect, useRef, useState } from "react";
import { api, Do, F, upload, useLoad, Wait } from "./lib.jsx";
// Every picture and moving clip on the site, each with a Replace button.
const LEN = 7, still = (v, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(v, 0, 0, w, h); return c; };
const jpg = (c) => new Promise((ok) => c.toBlob((b) => ok(new File([b], "frame.jpg", { type: "image/jpeg" })), "image/jpeg", .86));
const seek = (v, t) => new Promise((ok) => { if (Math.abs(v.currentTime - t) < .02) return ok(); v.addEventListener("seeked", ok, { once: true }); v.currentTime = t; });
// Cuts a short silent loop out of any video, on this device, so the page stays quick to load.
async function cut(v, from, say) {
  const type = ["video/mp4;codecs=avc1.4D401F", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((x) => window.MediaRecorder?.isTypeSupported(x));
  if (!type) throw Error("This browser can't cut the video. Try Chrome or Safari.");
  const k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * k / 2) * 2, h = Math.round(v.videoHeight * k / 2) * 2, c = still(v, w, h), g = c.getContext("2d");
  v.muted = true; v.pause(); await seek(v, from); g.drawImage(v, 0, 0, w, h); const poster = await jpg(c);
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 1.6e6 }), bits = [], end = Math.min(v.duration, from + LEN); rec.ondataavailable = (e) => e.data.size && bits.push(e.data);
  const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = () => no(Error("The clip didn't finish. Please try again.")); });
  rec.start(500); await v.play();
  const t0 = performance.now();
  await new Promise((ok) => { const go = () => { g.drawImage(v, 0, 0, w, h); say(Math.min(99, Math.round((v.currentTime - from) / (end - from) * 100))); if (v.currentTime >= end - .03 || v.ended || performance.now() - t0 > 30000) return ok(); requestAnimationFrame(go); }; go(); });
  v.pause(); rec.stop(); await done;
  return [new File(bits, "clip", { type: type.split(";")[0] }), poster];
}
function Swap({ x, close }) {
  const clip = x.path.endsWith(".mp4"), dlg = useRef(null), vid = useRef(null), [url, set] = useState(""), [file, pick] = useState(null), [at, move] = useState(0), [len, setLen] = useState(0), [msg, say] = useState(""), [busy, wait] = useState(false);
  useEffect(() => { dlg.current.showModal(); }, []); useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const choose = (f) => { if (!f) return; pick(f); set(URL.createObjectURL(f)); move(0); say(""); };
  const go = async () => {
    wait(true);
    try {
      let b;
      if (clip) { say("Cutting the clip. Keep this page open."); const [f, p] = await cut(vid.current, at, (n) => say(`Cutting the clip, ${n}%`)); say("Uploading…"); b = { src: (await upload("upload/clip", f)).url, poster: (await upload("upload/image", p)).url }; }
      else { say("Uploading…"); b = { src: (await upload("upload/image", file)).url }; }
      await api("admin/media", "PUT", { path: x.path, ...b }); close(true);
    } catch (e) { say(e.message); }
    wait(false);
  };
  return <dialog ref={dlg} onClose={() => close()}><h2>Replace {clip ? "this clip" : "this picture"}</h2><p>{x.name}</p>
    <F label={clip ? "Choose a video from this device" : "Choose a picture"} type="file" accept={clip ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp"} onChange={(e) => choose(e.target.files[0])} />
    {clip && <p>Tall and wide videos both work. We use {LEN} seconds of it, without sound. To take one from Google Drive, download it first.</p>}
    {url && (clip ? <><video ref={vid} src={url} muted playsInline preload="auto" onLoadedMetadata={(e) => { setLen(e.target.duration); e.target.currentTime = 0; }} onError={() => say("This browser can't read that video. Try an MP4.")} />{len > LEN && <F label={`Start at ${at.toFixed(1)} seconds`} type="range" min="0" max={Math.max(0, len - LEN)} step="0.1" value={at} onChange={(e) => { move(+e.target.value); vid.current.currentTime = +e.target.value; }} />}</> : <img src={url} alt="Your new picture" className="fresh" />)}
    <p role="status">{msg}</p><p className="row">{file && <button className="btn" disabled={busy} onClick={go}>{clip ? "Use this part" : "Use this picture"}</button>}<button className="mini" disabled={busy} onClick={() => close()}>Close</button></p></dialog>;
}
export function Media() {
  const [list, load, err] = useLoad("admin/media"), [edit, open] = useState(null), [stamp, bump] = useState(0);
  if (!list) return <Wait error={err} />;
  const done = () => { bump((n) => n + 1); load(); };
  return <><h1>Pictures and clips</h1><p>Press Replace to change one. It changes everywhere it's used, on both of your sites, within a minute or so. For the videos people press play on, open Videos.</p>
    {list.map((g, k) => <details className="slots" key={g.group} open={!k}><summary>{g.group} ({g.items.length})</summary><ul className="grid">{g.items.map((x) => { const clip = x.path.endsWith(".mp4"), pic = x.now ? x.now.poster || x.now.src : `/${x.path.replace(/\.mp4$/, ".jpg")}?v=${stamp}`; return <li key={x.path}><div className="slot"><img src={pic} alt="" loading="lazy" />{clip && <b>Clip</b>}</div><p>{x.name}</p><p className="row"><button className="mini" onClick={() => open(x)}>Replace</button>{x.now && <Do ask="Yes, put it back" run={async () => { await api("admin/media", "PUT", { path: x.path }); done(); }}>Undo</Do>}</p></li>; })}</ul></details>)}
    {edit && <Swap x={edit} close={(changed) => { open(null); if (changed) done(); }} />}</>;
}

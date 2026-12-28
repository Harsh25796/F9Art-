import { useCallback, useEffect, useState } from "react";
export async function api(url, method = "GET", body) {
  const form = body instanceof FormData;
  const r = await fetch("/api/" + url, { method, headers: { "X-F9": "1", ...(body && !form ? { "Content-Type": "application/json" } : {}) }, body: form ? body : body && JSON.stringify(body) }).catch(() => { throw Error("Can't reach the server. Check your internet and try again."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = Error(typeof j.detail === "string" ? j.detail : "Check the form and try again."); e.status = r.status; throw e; }
  return j;
}
export function upload(url, file, extra = {}, onPart) { // XHR because fetch can't report upload progress
  return new Promise((ok, no) => {
    const b = new FormData(); b.append("file", file); for (const [k, v] of Object.entries(extra)) b.append(k, v);
    const x = new XMLHttpRequest(); x.open("POST", "/api/" + url); x.setRequestHeader("X-F9", "1"); x.responseType = "json";
    x.upload.onprogress = (e) => onPart?.(Math.round(e.loaded / e.total * 100));
    x.onload = () => x.status < 300 ? ok(x.response) : no(Error(typeof x.response?.detail === "string" ? x.response.detail : "The upload didn't finish."));
    x.onerror = () => no(Error("The upload didn't finish. Check your internet and try again.")); x.send(b);
  });
}
export function useLoad(url) {
  const [data, set] = useState(null), [error, fail] = useState("");
  const load = useCallback(() => api(url).then((d) => { set(d); fail(""); }, (e) => fail(e.message)), [url]);
  useEffect(() => { set(null); load(); }, [load]);
  return [data, load, error];
}
export const money = (p) => "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const day = (t) => new Date(t * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const wa = (phone, text) => `https://wa.me/${(phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
export const F = ({ label, as: T = "input", children, ...p }) => <label>{label}<T {...p}>{children}</T></label>;
export function Form({ onSend, button, children, reset, ...p }) {
  const [msg, say] = useState(""), [busy, wait] = useState(false);
  return <form {...p} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; wait(true); say(""); try { const m = await onSend(Object.fromEntries(new FormData(f)), f); if (reset) f.reset(); say(typeof m === "string" ? m : ""); } catch (x) { say(x.message); } wait(false); }}>
    {children}<button className="btn" disabled={busy}>{busy ? "Please wait…" : button}</button><p role="status" className="say">{msg}</p></form>;
}
export function Do({ run, children, ask, className = "mini" }) { // a button that asks first when it can't be undone
  const [sure, set] = useState(false), [err, fail] = useState("");
  const go = async () => { if (ask && !sure) return set(true); set(false); try { await run(); fail(""); } catch (e) { fail(e.message); } };
  return <span className="do"><button type="button" className={className} onClick={go}>{sure ? ask : children}</button>{sure && <button type="button" className="mini" onClick={() => set(false)}>Cancel</button>}{err && <em role="alert">{err}</em>}</span>;
}
export const Wait = ({ error }) => <p className="say">{error || "Loading…"}</p>;

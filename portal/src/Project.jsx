import { useRef, useState } from "react";
import { api, clock, day, Do, F, Form, money, upload, useLoad, wa, Wait } from "./lib.jsx";
export const Steps = ({ stages, at }) => <ol className="steps">{stages.map((s, i) => <li key={s} className={i <= stages.indexOf(at) ? "on" : ""} aria-current={s === at ? "step" : undefined}>{s}</li>)}</ol>;
const WORD = { waiting: "Waiting for your review", approved: "Approved", changes: "Changes requested" }, PAY = { due: "To pay", claimed: "Being checked", paid: "Paid" };
function Version({ v, latest, admin, reload }) {
  const vid = useRef(null), [at, setAt] = useState(null);
  const decide = async (status) => { await api(`versions/${v.id}/decide`, "POST", { status }); await reload(); };
  return <article className="box"><header><h3>{v.label}</h3><b className={"tag " + v.status}>{admin && v.status === "waiting" ? "Waiting for the client" : WORD[v.status]}</b></header>
    <div className="screen">{v.file ? <video ref={vid} src={`/api/versions/${v.id}/video`} controls playsInline preload="metadata" /> : <iframe title={v.label} src={`https://drive.google.com/file/d/${encodeURIComponent(v.drive)}/preview`} allow="autoplay; fullscreen" />}</div>
    <ul className="notes">{v.notes.map((n) => <li key={n.id}>{n.at != null && (v.file ? <button className="mini" onClick={() => { vid.current.currentTime = n.at; vid.current.play(); }}>{clock(n.at)}</button> : <b>{clock(n.at)}</b>)}<span><b>{n.who}</b> {n.body}</span></li>)}</ul>
    <Form button="Add note" reset className="inline" onSend={async (d) => { const m = /^(\d{1,3}):([0-5]?\d)$/.exec(d.when || ""); await api(`versions/${v.id}/notes`, "POST", { body: d.body, at: at ?? (m ? +m[1] * 60 + +m[2] : null) }); setAt(null); await reload(); }}>
      <F label="Note" name="body" as="textarea" rows="2" required maxLength="2000" />
      {v.file ? <label className="chk"><input type="checkbox" checked={at !== null} onChange={(e) => setAt(e.target.checked ? vid.current?.currentTime || 0 : null)} />{at === null ? "Pin to this moment in the video" : `Pinned at ${clock(at)}`}</label> : <F label="Moment in the video (optional)" name="when" placeholder="0:24" pattern="\d{1,3}:[0-5]?\d" />}</Form>
    {latest && !admin && v.status === "waiting" && <p className="row"><Do className="btn" ask="Yes, approve it" run={() => decide("approved")}>Approve this edit</Do><Do className="btn ghost" run={() => decide("changes")}>Ask for changes</Do></p>}
  </article>;
}
function Pay({ p, cfg, admin, reload }) {
  const [msg, say] = useState(""), upi = `upi://pay?pa=${encodeURIComponent(cfg.upi)}&pn=F9Art&am=${(p.paise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(p.title)}`;
  const card = async () => {
    const o = await api(`payments/${p.id}/order`, "POST");
    if (!window.Razorpay) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok; s.onerror = () => no(Error("The payment window didn't load.")); document.head.append(s); });
    new window.Razorpay({ key: o.key, order_id: o.order, amount: o.amount, currency: "INR", name: "F9Art", description: o.title, prefill: { name: o.name, email: o.email, contact: o.phone }, theme: { color: "#070a2a" },
      handler: async (r) => { try { await api(`payments/${p.id}/verify`, "POST", { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature }); await reload(); } catch (e) { say(e.message); } } }).open();
  };
  return <li className="box"><header><h3>{p.title}</h3><b className={"tag " + p.status}>{PAY[p.status]}</b></header><p className="sum">{money(p.paise)}</p>
    {p.paid ? <p>Received {day(p.paid)}{p.method && `, ${p.method}`}</p> : p.ref && <p>UPI reference: {p.ref}</p>}
    {admin ? <p className="row">{p.status !== "paid" && <Do ask="Yes, I have the money" run={async () => { await api(`admin/payments/${p.id}`, "PUT", { status: "paid" }); await reload(); }}>Mark as paid</Do>}{p.status !== "due" && p.method !== "Razorpay" && <Do ask="Yes, mark unpaid" run={async () => { await api(`admin/payments/${p.id}`, "PUT", { status: "due" }); await reload(); }}>Mark as unpaid</Do>}{p.status === "due" && <Do ask="Yes, delete" run={async () => { await api(`admin/payments/${p.id}`, "DELETE"); await reload(); }}>Delete</Do>}</p>
      : p.status !== "paid" && <>{cfg.razorpay && <Do className="btn" run={card}>Pay by card, UPI or netbanking</Do>}
        {cfg.upi && <><p>Pay to UPI ID <b>{cfg.upi}</b> <a href={upi}>Open UPI app</a></p><Form button="I've paid" className="inline" onSend={async (d) => { await api(`payments/${p.id}/claim`, "POST", d); await reload(); }}><F label="UPI reference number" name="ref" required minLength="6" maxLength="40" pattern="[A-Za-z0-9_\-]+" /></Form></>}
        {!cfg.razorpay && !cfg.upi && <p>We'll message you the payment details.</p>}</>}
    <p role="status">{msg}</p></li>;
}
export function Project({ id, cfg, admin, back }) {
  const [p, load, err] = useLoad(`projects/${id}`), [part, setPart] = useState(null);
  if (!p) return <Wait error={err} />;
  const save = async (x) => { await api(`admin/projects/${id}`, "PUT", { user_id: p.user_id, title: p.title, service: p.service, stage: p.stage, due: p.due, ...x }); await load(); };
  return <><button className="link" onClick={back}>All projects</button><h1>{p.title}</h1>
    {admin && <p>{p.client} {p.phone && <a target="_blank" rel="noopener" href={wa(p.phone, `Hi ${p.client}, your project "${p.title}" has an update. See it here: ${cfg.site}/client`)}>Message on WhatsApp</a>}</p>}
    <Steps stages={cfg.stages} at={p.stage} />{p.due && <p>Due {p.due}</p>}
    {admin && <div className="cols"><Form className="box" button="Save" onSend={async (d) => { await save(d); return "Saved."; }}><h2>Progress</h2><F label="Stage" as="select" name="stage" key={p.stage} defaultValue={p.stage}>{cfg.stages.map((s) => <option key={s}>{s}</option>)}</F><F label="Due date" name="due" type="date" defaultValue={p.due} /></Form>
      <Form className="box" button="Send for review" reset onSend={async (d, f) => { const file = f.video?.files[0]; let name = ""; if (file) name = (await upload("upload/video", file, { private: "true" }, setPart)).file; setPart(null); await api(`admin/projects/${id}/versions`, "POST", { label: d.label, drive: d.drive, file: name }); await load(); return "The client can see it now."; }}><h2>New edit</h2><F label="Name" name="label" required placeholder="Edit 2" /><F label="Google Drive link" name="drive" required={!cfg.video_files} />{cfg.video_files && <F label="Or upload the video" name="video" type="file" accept="video/mp4,video/quicktime,video/webm" />}{part !== null && <progress max="100" value={part} />}</Form>
      <Form className="box" button="Ask for payment" reset onSend={async (d) => { await api(`admin/projects/${id}/payments`, "POST", { title: d.title, rupees: +d.rupees }); await load(); }}><h2>Payment request</h2><F label="What it's for" name="title" required placeholder="Advance" /><F label="Amount in rupees" name="rupees" type="number" min="1" step="0.01" required /></Form></div>}
    <h2>Edits</h2>{p.versions.length ? p.versions.map((v, i) => <Version key={v.id} v={v} latest={!i} admin={admin} reload={load} />) : <p>{admin ? "Send the first edit when it's ready." : "Your first edit will appear here when it's ready to review."}</p>}
    <h2>Payments</h2>{p.payments.length ? <ul className="cols">{p.payments.map((x) => <Pay key={x.id} p={x} cfg={cfg} admin={admin} reload={load} />)}</ul> : <p>Nothing to pay right now.</p>}
    {admin && <p><Do ask="Yes, delete this project" run={async () => { await api(`admin/projects/${id}`, "DELETE"); back(); }}>Delete project</Do></p>}</>;
}
export function Invites({ admin, clients }) {
  const [list, load, err] = useLoad("invites"), [open, setOpen] = useState(null);
  if (!list) return <Wait error={err} />;
  return <><h1>Invitations</h1>{admin && <Form className="box inline" button="Create invitation" onSend={async (d) => { const { DEFAULTS } = await import(/* @vite-ignore */ `${location.origin}/js/invite-data.js`); const r = await api("invites", "POST", { data: DEFAULTS, user_id: d.user_id ? +d.user_id : null }); location.href = `/make-invite.html?id=${r.id}`; }}><F label="For" as="select" name="user_id"><option value="">Just me, for now</option>{(clients || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</F></Form>}
    {!list.length && <p>{admin ? "Create one, fill in the details, then send the link." : "Your invitation will appear here once we've set it up for you."}</p>}
    <ul className="cols">{list.map((i) => <li className="box" key={i.id}><h3>{[i.data.a?.name, i.data.b?.name].filter(Boolean).join(" & ")}</h3>{admin && <p>{i.client}</p>}<p>{i.replies} replies, {i.coming} people coming</p>{!i.live && <p>Switched off</p>}
      <p className="row"><a className="btn" href={`/make-invite.html?id=${i.id}`}>Edit and share</a><a className="btn ghost" target="_blank" href={`/i/${i.slug}`}>View</a><button className="mini" onClick={async () => setOpen(open?.id === i.id ? null : await api(`invites/${i.id}`))}>Guest replies</button>
        {admin && <><Do run={async () => { await api(`invites/${i.id}`, "PUT", { data: i.data, live: !i.live }); await load(); }}>{i.live ? "Switch off link" : "Switch on link"}</Do><Do ask="Yes, delete it and its replies" run={async () => { await api(`invites/${i.id}`, "DELETE"); await load(); }}>Delete</Do></>}</p>
      {open?.id === i.id && (open.rsvps.length ? <ul className="notes">{open.rsvps.map((r, k) => <li key={k}><span><b>{r.name}</b> {r.coming ? `coming, ${r.count}` : "can't come"} {r.msg}</span></li>)}</ul> : <p>No replies yet.</p>)}</li>)}</ul></>;
}
export function Account({ me, setMe }) {
  return <><h1>Your account</h1><Form className="box narrow" button="Save" onSend={async (d) => { setMe(await api("me", "PUT", d)); return "Saved."; }}><F label="Name" name="name" defaultValue={me.name} required /><F label="Email" name="email" type="email" defaultValue={me.email || ""} /><F label="Mobile number" name="phone" type="tel" defaultValue={me.phone || ""} /><F label="New password (leave empty to keep it)" name="password" type="password" autoComplete="new-password" minLength="8" />{me.password && <F label="Current password, to change your login" name="current" type="password" autoComplete="current-password" />}</Form></>;
}

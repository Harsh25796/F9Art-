import { useRef, useState } from "react";
import { CodeBox } from "./SignIn.jsx";
import { api, clock, day, Do, F, Form, money, upload, useLoad, wa, Wait } from "./lib.jsx";
export const Steps = ({ stages, at }) => <ol className="steps">{stages.map((s, i) => <li key={s} className={i <= stages.indexOf(at) ? "on" : ""} aria-current={s === at ? "step" : undefined}>{s}</li>)}</ol>;
const WORD = { waiting: "Waiting for your review", approved: "Approved", changes: "Changes requested" }, PAY = { due: "To pay", claimed: "Being checked", paid: "Paid" };
function Version({ v, latest, admin, reload }) {
  const vid = useRef(null), [at, setAt] = useState(null);
  const [thanks, thank] = useState(""), decide = async (status) => { await api(`versions/${v.id}/decide`, "POST", { status }); thank(status === "approved" ? "Thank you! I'm so glad you like it. I'll prepare your final files now." : "Thank you, I've got your notes. I'll work on them and send you a new edit."); await reload(); };
  return <article className="box"><header><h3>{v.label}</h3><b className={"tag " + v.status}>{admin && v.status === "waiting" ? "Waiting for the client" : WORD[v.status]}</b></header>
    <div className="screen">{v.file ? <video ref={vid} src={`/api/versions/${v.id}/video`} controls playsInline preload="metadata" /> : <iframe title={v.label} src={`https://drive.google.com/file/d/${encodeURIComponent(v.drive)}/preview`} allow="autoplay; fullscreen" />}</div>
    <ul className="notes">{v.notes.map((n) => <li key={n.id}>{n.at != null && (v.file ? <button className="mini" onClick={() => { vid.current.currentTime = n.at; vid.current.play(); }}>{clock(n.at)}</button> : <b>{clock(n.at)}</b>)}<span><b>{n.who}</b> {n.body}</span></li>)}</ul>
    <Form button="Add note" reset className="inline" onSend={async (d) => { const m = /^(\d{1,3}):([0-5]?\d)$/.exec(d.when || ""); await api(`versions/${v.id}/notes`, "POST", { body: d.body, at: at ?? (m ? +m[1] * 60 + +m[2] : null) }); setAt(null); await reload(); }}>
      <F label="Note" name="body" as="textarea" rows="2" required maxLength="2000" />
      {v.file ? <label className="chk"><input type="checkbox" checked={at !== null} onChange={(e) => setAt(e.target.checked ? vid.current?.currentTime || 0 : null)} />{at === null ? "Pin to this moment in the video" : `Pinned at ${clock(at)}`}</label> : <F label="Moment in the video (optional)" name="when" placeholder="0:24" pattern="\d{1,3}:[0-5]?\d" />}</Form>
    {latest && !admin && v.status === "waiting" && <p className="row"><Do className="btn" ask="Yes, approve it" run={() => decide("approved")}>Approve this edit</Do><Do className="btn ghost" run={() => decide("changes")}>Ask for changes</Do></p>}
    {thanks && <p className="done" role="status">{thanks}</p>}
  </article>;
}
// What the studio sends by WhatsApp after a payment, with the invitation link when there is one.
const thanks = (cfg, p, name, slug) => `Hi ${name.split(" ")[0]}, thank you so much! I've received ${money(p.paise)} for ${p.title}, and your order ${p.no} is confirmed.${slug ? `\n\nThis is the link for your guests: ${cfg.site}/i/${slug}` : ""}\n\nYou can see everything in your account: ${cfg.site}/client\n\nMohit, F9Art`;
function Pay({ p, cfg, admin, reload, who }) {
  const [msg, say] = useState(""), upi = `upi://pay?pa=${encodeURIComponent(cfg.upi)}&pn=F9Art&am=${(p.paise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(p.title)}`;
  const card = async () => {
    const o = await api(`payments/${p.id}/order`, "POST");
    if (!window.Razorpay) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok; s.onerror = () => no(Error("The payment window didn't load.")); document.head.append(s); });
    new window.Razorpay({ key: o.key, order_id: o.order, amount: o.amount, currency: "INR", name: "F9Art", description: o.title, prefill: { name: o.name, email: o.email, contact: o.phone }, theme: { color: "#070a2a" },
      handler: async (r) => { try { await api(`payments/${p.id}/verify`, "POST", { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature }); await reload(); } catch (e) { say(e.message); } } }).open();
  };
  return <li className="box"><header><h3>{p.title}</h3><b className={"tag " + p.status}>{PAY[p.status]}</b></header><p className="sum">{money(p.paise)}</p><p>Order {p.no}</p>
    {!admin && p.status === "claimed" && <p className="alert">Thank you! I'm checking your payment against the bank by hand and will confirm it soon. You don't need to do anything else.</p>}{!admin && p.status === "paid" && <p>Received with thanks. Your order is confirmed.</p>}{admin && p.status === "paid" && who?.phone && <p><a target="_blank" rel="noopener" href={wa(who.phone, thanks(cfg, p, who.name))}>Send confirmation on WhatsApp</a></p>}
    {p.paid ? <p>Received {day(p.paid)}{p.method && `, ${p.method}`}</p> : p.ref && <p>UPI reference: {p.ref}</p>}
    {admin ? <p className="row">{p.status !== "paid" && <Do ask="Yes, I have the money" run={async () => { await api(`admin/payments/${p.id}`, "PUT", { status: "paid" }); await reload(); }}>Mark as paid</Do>}{p.status !== "due" && p.method !== "Razorpay" && <Do ask="Yes, mark unpaid" run={async () => { await api(`admin/payments/${p.id}`, "PUT", { status: "due" }); await reload(); }}>Mark as unpaid</Do>}{p.status === "due" && <Do ask="Yes, delete" run={async () => { await api(`admin/payments/${p.id}`, "DELETE"); await reload(); }}>Delete</Do>}</p>
      : p.status === "due" && <>{cfg.razorpay && <Do className="btn" run={card}>Pay by card, UPI or netbanking</Do>}
        {cfg.upi && <><p>Pay to UPI ID <b>{cfg.upi}</b> <a href={upi}>Open UPI app</a></p><Form button="I've paid" className="inline" onSend={async (d) => { await api(`payments/${p.id}/claim`, "POST", d); await reload(); }}><F label="UPI reference number" name="ref" required minLength="6" maxLength="40" pattern="[A-Za-z0-9_\-]+" /></Form></>}
        {!cfg.razorpay && !cfg.upi && <p>We'll message you the payment details.</p>}</>}
    <p role="status">{msg}</p></li>;
}
export function Project({ id, cfg, admin, back }) {
  const [p, load, err] = useLoad(`projects/${id}`), [part, setPart] = useState(null);
  if (!p) return <Wait error={err} />;
  const save = async (x) => { await api(`admin/projects/${id}`, "PUT", { user_id: p.user_id, title: p.title, service: p.service, stage: p.stage, due: p.due, ...x }); await load(); };
  return <><button className="link" onClick={back}>All projects</button><h1>{p.title}</h1>
    {admin && <p>{p.client} {p.phone && <a target="_blank" rel="noopener" href={wa(p.phone, `Hi ${p.client.split(" ")[0]}, there's something new on ${p.title}. Have a look when you're free: ${cfg.site}/client\n\nMohit, F9Art`)}>Message on WhatsApp</a>}</p>}
    <Steps stages={cfg.stages} at={p.stage} />{p.due && <p>Due {p.due}</p>}
    {admin && <div className="cols"><Form className="box" button="Save" onSend={async (d) => { await save(d); return "Saved."; }}><h2>Progress</h2><F label="Stage" as="select" name="stage" key={p.stage} defaultValue={p.stage}>{cfg.stages.map((s) => <option key={s}>{s}</option>)}</F><F label="Due date" name="due" type="date" defaultValue={p.due} /></Form>
      <Form className="box" button="Send for review" reset onSend={async (d, f) => { const file = f.video?.files[0]; let name = ""; if (file) name = (await upload("upload/video", file, { private: "true" }, setPart)).file; setPart(null); await api(`admin/projects/${id}/versions`, "POST", { label: d.label, drive: d.drive, file: name }); await load(); return "The client can see it now."; }}><h2>New edit</h2><F label="Name" name="label" required placeholder="Edit 2" /><F label="Google Drive link" name="drive" required={!cfg.video_files} />{cfg.video_files && <F label="Or upload the video" name="video" type="file" accept="video/mp4,video/quicktime,video/webm" />}{part !== null && <progress max="100" value={part} />}</Form>
      <Form className="box" button="Ask for payment" reset onSend={async (d) => { await api(`admin/projects/${id}/payments`, "POST", { title: d.title, rupees: +d.rupees }); await load(); }}><h2>Payment request</h2><F label="What it's for" name="title" required placeholder="Advance" /><F label="Amount in rupees" name="rupees" type="number" min="1" step="0.01" required /></Form></div>}
    <h2>Edits</h2>{p.versions.length ? p.versions.map((v, i) => <Version key={v.id} v={v} latest={!i} admin={admin} reload={load} />) : <p>{admin ? "Send the first edit when it's ready." : "Your first edit will appear here when it's ready to review."}</p>}
    <h2>Payments</h2>{p.payments.length ? <ul className="cols">{p.payments.map((x) => <Pay key={x.id} p={x} cfg={cfg} admin={admin} reload={load} who={{ name: p.client, phone: p.phone }} />)}</ul> : <p>Nothing to pay right now.</p>}
    {admin && <p><Do ask="Yes, delete this project" run={async () => { await api(`admin/projects/${id}`, "DELETE"); back(); }}>Delete project</Do></p>}</>;
}
export function Invites({ admin, clients, cfg }) {
  const [list, load, err] = useLoad("invites"), [open, setOpen] = useState(null);
  if (!list) return <Wait error={err} />;
  const put = async (i, x) => { await api(`invites/${i.id}`, "PUT", { data: i.data, live: !!i.live, ...x }); await load(); };
  return <><h1>Invitations</h1>{admin ? <Form className="box inline" button="Create invitation" onSend={async (d) => { const { DEFAULTS } = await import(/* @vite-ignore */ `${location.origin}/js/invite-data.js`); const r = await api("invites", "POST", { data: { ...DEFAULTS, theme: "resham" }, user_id: d.user_id ? +d.user_id : null, paid: !d.user_id }); location.href = `/make-invite.html?id=${r.id}`; }}><F label="For" as="select" name="user_id"><option value="">Just me, unlocked</option>{(clients || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</F></Form>
      : <p><a className="btn" href="/make-invite.html">Make an invitation</a></p>}
    {!list.length && <p>{admin ? "Create one, fill in the details, then send the link." : "Pick a theme and try it with your own names. It's free to try, and only you can see it until you order."}</p>}
    <ul className="cols">{list.map((i) => <li className="box" key={i.id}><header><h3>{[i.data.a?.name, i.data.b?.name].filter(Boolean).join(" & ") || "Untitled"}</h3><b className={"tag " + (i.paid ? "paid" : i.pay?.status || "due")}>{i.paid ? "Unlocked" : i.pay?.status === "claimed" ? "Payment being checked" : "Draft"}</b></header>{admin && <p>{i.client}, number {i.id}</p>}{i.paid ? <p>{i.replies} replies, {i.coming} people coming</p> : <p>{admin ? "Guests can't open it yet." : "Only you can see this. Pay to get the link for your guests."}</p>}{!i.live && <p>Switched off</p>}
      <p className="row"><a className="btn" href={`/make-invite.html?id=${i.id}`}>{i.paid ? "Edit and share" : "Edit"}</a><a className="btn ghost" target="_blank" href={`/i/${i.slug}`}>View</a>{i.paid && <button className="mini" onClick={async () => setOpen(open?.id === i.id ? null : await api(`invites/${i.id}`))}>Guest replies</button>}
        {admin && <Do ask={i.paid ? "Yes, lock it" : "Yes, unlock it"} run={() => put(i, { paid: !i.paid })}>{i.paid ? "Lock again" : "Unlock without payment"}</Do>}{admin && i.paid && <Do run={() => put(i, { live: !i.live })}>{i.live ? "Switch off link" : "Switch on link"}</Do>}
        {(admin || (!i.paid && !i.pay)) && <Do ask={i.paid ? "Yes, delete it and its replies" : "Yes, delete this draft"} run={async () => { await api(`invites/${i.id}`, "DELETE"); await load(); }}>Delete</Do>}</p>
      {i.paid && !admin && <div className="done"><h4>{i.pay ? `Thank you! Order ${i.pay.no} is confirmed` : "Your invitation is open"}</h4><p>This is the link for your guests.{["lifafa", "sitara", "gubbara", "nyota"].includes(i.data.theme) ? " Your MP4, GIF and PDF are under Edit and share." : ""}</p><Copy text={`${cfg.site}/i/${i.slug}`} /><p className="row"><a className="btn" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`You are invited! Open our invitation: ${cfg.site}/i/${i.slug}`)}`}>Share on WhatsApp</a><a className="btn ghost" href={`/make-invite.html?id=${i.id}`}>Links with guest names</a></p></div>}
      {i.paid && admin && i.pay && i.client_phone && <p><a target="_blank" rel="noopener" href={wa(i.client_phone, thanks(cfg, i.pay, i.client, i.slug))}>Send confirmation on WhatsApp</a></p>}
      {!i.paid && (i.pay ? <ul><Pay p={i.pay} cfg={cfg} admin={admin} reload={load} /></ul> : !admin && (i.price ? <Do className="btn" run={async () => { await api(`invites/${i.id}/order`, "POST"); await load(); }}>Pay {money(i.price)} and unlock</Do> : <a className="btn ghost" target="_blank" rel="noopener" href={wa("919610600538", `Hi Mohit, my invitation number ${i.id} is ready. Please tell me the price.`)}>Ask for the price on WhatsApp</a>))}
      {open?.id === i.id && (open.rsvps.length ? <ul className="notes">{open.rsvps.map((r, k) => <li key={k}><span><b>{r.name}</b> {r.coming ? `coming, ${r.count}` : "can't come"} {r.msg}</span></li>)}</ul> : <p>No replies yet.</p>)}</li>)}</ul></>;
}
const Copy = ({ text }) => { const [ok, set] = useState(false); return <p className="row"><input readOnly value={text} aria-label="Link" onFocus={(e) => e.target.select()} /><button type="button" className="mini" onClick={async () => { await navigator.clipboard.writeText(text); set(true); }}>{ok ? "Copied" : "Copy link"}</button></p>; };
function Confirm({ me, setMe }) { // proves the email is theirs, so codes can be used with it
  const [sent, set] = useState(false), ask = () => api("me/code", "POST");
  if (!me.email) return <p>Add your email above first.</p>;
  if (me.email_ok) return <p>{me.email} is confirmed.</p>;
  return sent ? <CodeBox to={me.email} button="Confirm" again={ask} onSend={async (d) => setMe(await api("me/confirm", "POST", { code: d.code }))} /> : <p>{me.email} isn't confirmed yet. <Do run={async () => { await ask(); set(true); }}>Send a code to confirm it</Do></p>;
}
export function Account({ me, setMe, cfg }) {
  return <><h1>Your account</h1>{me.cleared && <p className="alert">You've now confirmed this account is yours, so we removed the old password. Choose a new one here if you want one.</p>}
    <Form className="box narrow" button="Save" onSend={async (d) => { setMe(await api("me", "PUT", d)); return "Saved."; }}><F label="Name" name="name" defaultValue={me.name} required /><F label="Email" name="email" type="email" defaultValue={me.email || ""} /><F label="Mobile number" name="phone" type="tel" defaultValue={me.phone || ""} /><F label="New password (leave empty to keep it)" name="password" type="password" autoComplete="new-password" minLength="8" />{me.password && <F label="Current password, to change your login" name="current" type="password" autoComplete="current-password" />}</Form>
    {cfg.mail && <div className="box narrow"><h2>Sign in with a code</h2><p>Confirm your email once. Then you can sign in with a code, or reset a forgotten password.</p><Confirm me={me} setMe={setMe} /></div>}</>;
}

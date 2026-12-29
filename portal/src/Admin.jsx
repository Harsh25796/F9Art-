import { useEffect, useRef, useState } from "react";
import { api, day, Do, F, Form, money, upload, useLoad, wa, Wait } from "./lib.jsx";
import { Account, Invites, Project } from "./Project.jsx";
import { Shell } from "./Client.jsx";
export function Admin({ cfg, me, setMe, out }) {
  const [tab, setTab] = useState("videos"), [clients, reload] = useLoad("admin/clients");
  return <Shell tabs={{ videos: "Videos", enquiries: "Enquiries", projects: "Projects", clients: "Clients", invites: "Invitations", settings: "Settings" }} tab={tab} setTab={(t) => { setTab(t); if (t === "clients") reload(); }} out={out}>
    {tab === "videos" && <Videos cfg={cfg} />}{tab === "enquiries" && <Enquiries />}{tab === "projects" && <Projects cfg={cfg} clients={clients || []} />}{tab === "clients" && <Clients list={clients} reload={reload} />}{tab === "invites" && <Invites admin clients={clients} cfg={cfg} />}
    {tab === "settings" && <><Account me={me} setMe={setMe} cfg={cfg} /><Form className="box narrow" button="Save" onSend={async (d) => { const prices = Object.fromEntries(Object.keys(cfg.tiers).map((k) => [k, +d["p_" + k] || 0])); await api("admin/settings", "PUT", { upi: d.upi, prices }); cfg.upi = d.upi; cfg.prices = prices; return "Saved."; }}><h2>Invitation prices</h2><p>In rupees. Clients pay this to unlock their link. Leave one empty and they'll be asked to message you for the price.</p>{Object.entries(cfg.tiers).map(([k, n]) => <F key={k} label={n} name={"p_" + k} type="number" min="0" step="1" defaultValue={cfg.prices[k] || ""} />)}<h2>UPI payments</h2><F label="Your UPI ID (clients see this)" name="upi" defaultValue={cfg.upi} placeholder="name@bank" /></Form><Connect cfg={cfg} me={me} /></>}</Shell>;
}
const src = (t) => t && (t.startsWith("/") ? t : "/" + t);
function Editor({ w, cfg, close }) {
  const [v, set] = useState({ title: "", cat: cfg.services[0][0], drive: "", file: "", thumb: "", hidden: 0, ...w }), [local, setLocal] = useState(""), [part, setPart] = useState(null), [msg, say] = useState(""), vid = useRef(null), dlg = useRef(null);
  useEffect(() => { dlg.current.showModal(); }, []); useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  const put = (x) => set((o) => ({ ...o, ...x })), clip = local || (v.file && `/uploads/${v.file}`);
  const picture = async (f) => { if (!f) return; try { say("Uploading the picture…"); put({ thumb: (await upload("upload/image", f)).url }); say(""); } catch (e) { say(e.message); } };
  const video = async (f) => { if (!f) return; setLocal(URL.createObjectURL(f)); if (!cfg.video_files) return say("Pause on a good moment and use it as the picture. The video itself isn't uploaded."); try { put({ file: (await upload("upload/video", f, {}, setPart)).file, drive: "" }); say("Now pause on a good moment and use it as the picture."); } catch (e) { say(e.message); } setPart(null); };
  const grab = () => { const x = vid.current, c = document.createElement("canvas"); if (!x.videoWidth) return say("Press play first, then pause on the moment you want."); c.width = x.videoWidth; c.height = x.videoHeight; c.getContext("2d").drawImage(x, 0, 0); c.toBlob((b) => picture(new File([b], "frame.jpg", { type: "image/jpeg" })), "image/jpeg", .9); };
  return <dialog ref={dlg} onClose={() => close()}><Form button={w.id ? "Save" : "Add to the site"} onSend={async () => { await api(w.id ? `admin/works/${w.id}` : "admin/works", w.id ? "PUT" : "POST", { title: v.title, cat: v.cat, drive: v.drive || "", file: v.file || "", thumb: v.thumb || "", hidden: !!v.hidden }); close(true); }}>
    <h2>{w.id ? "Edit video" : "Add a video"}</h2><div className="ed"><div>{v.thumb ? <img src={src(v.thumb)} alt="Current picture" /> : <p>No picture yet. For a Drive link we take one automatically.</p>}<F label="Upload a picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => picture(e.target.files[0])} /></div>
      <div><F label="Title" value={v.title} required maxLength="120" onChange={(e) => put({ title: e.target.value })} /><F label="Category" as="select" value={v.cat} onChange={(e) => put({ cat: e.target.value })}>{cfg.services.filter((s) => s[0] !== "invitations").map(([k, n]) => <option key={k} value={k}>{n}</option>)}</F>
        <F label="Google Drive link" value={v.drive || ""} onChange={(e) => put({ drive: e.target.value })} /><F label={cfg.video_files ? "Or upload a video" : "Take the picture from a video on this device"} type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => video(e.target.files[0])} />{part !== null && <progress max="100" value={part} />}
        <label className="chk"><input type="checkbox" checked={!v.hidden} onChange={(e) => put({ hidden: !e.target.checked })} />Show on the site</label></div></div>
    {clip && <><video ref={vid} src={clip} controls playsInline /><p><button type="button" className="mini" onClick={grab}>Use this moment as the picture</button></p></>}<p role="status">{msg}</p></Form><p className="row"><button className="mini" onClick={() => close()}>Close</button>{w.id && <Do ask="Yes, delete this video" run={async () => { await api(`admin/works/${w.id}`, "DELETE"); close(true); }}>Delete</Do>}</p></dialog>;
}
function Videos({ cfg }) {
  const [list, load, err] = useLoad("admin/works"), [q, find] = useState(""), [cat, pick] = useState(""), [edit, open] = useState(null), [sent, told] = useState(false);
  if (!list) return <Wait error={err} />;
  const shown = list.filter((w) => (!cat || w.cat === cat) && w.title.toLowerCase().includes(q.toLowerCase()));
  return <><header className="bar"><h1>Videos</h1><p className="row"><button className="btn" onClick={() => open({})}>Add a video</button>{cfg.publish && <Do className="btn ghost" ask="Yes, update the public site" run={async () => { await api("admin/publish", "POST"); told(true); }}>Publish changes</Do>}</p></header>{sent && <p role="status">The public site is updating. Give it a few minutes.</p>}<div className="find"><F label="Search" type="search" value={q} onChange={(e) => find(e.target.value)} /><F label="Category" as="select" value={cat} onChange={(e) => pick(e.target.value)}><option value="">All</option>{cfg.services.filter((s) => s[0] !== "invitations").map(([k, n]) => <option key={k} value={k}>{n}</option>)}</F></div><p>{shown.length} videos</p>
    <ul className="grid">{shown.map((w) => <li key={w.id}><button className={"card" + (w.hidden ? " off" : "")} onClick={() => open(w)}><img src={src(w.thumb)} alt="" loading="lazy" /><span>{w.title}{w.hidden ? " (hidden)" : ""}</span></button></li>)}</ul>{edit && <Editor w={edit} cfg={cfg} close={(changed) => { open(null); if (changed) load(); }} />}</>;
}
function Enquiries() {
  const [list, load, err] = useLoad("admin/enquiries");
  if (!list) return <Wait error={err} />;
  return <><h1>Enquiries</h1>{!list.length && <p>Messages from the contact form will appear here.</p>}<ul className="cols">{list.map((e) => <li className="box" key={e.id}><header><h3>{e.name}</h3><time>{day(e.created)}</time></header><p>{e.service}{e.due && `, by ${e.due}`}</p><p className="body">{e.details}</p><p>{e.contact} {/^[+\d][\d\s-]{8,}$/.test(e.contact) && <a target="_blank" rel="noopener" href={wa(e.contact.replace(/\D/g, "").replace(/^0?(\d{10})$/, "91$1"), `Hi ${e.name}, thank you for writing to F9Art.`)}>Reply on WhatsApp</a>}</p>
    <F label="Status" as="select" value={e.status} onChange={async (x) => { await api(`admin/enquiries/${e.id}`, "PUT", { status: x.target.value }); load(); }}><option value="new">New</option><option value="talking">Talking</option><option value="won">Won</option><option value="closed">Closed</option></F><Do ask="Yes, delete" run={async () => { await api(`admin/enquiries/${e.id}`, "DELETE"); await load(); }}>Delete</Do></li>)}</ul></>;
}
function Projects({ cfg, clients }) {
  const [list, load, err] = useLoad("projects"), [open, go] = useState(null);
  if (open) return <Project id={open} cfg={cfg} admin back={() => { go(null); load(); }} />;
  if (!list) return <Wait error={err} />;
  return <><h1>Projects</h1>{clients.length ? <Form className="box inline" button="Create project" onSend={async (d) => { const r = await api("admin/projects", "POST", { ...d, user_id: +d.user_id }); await load(); go(r.id); }}><F label="Client" as="select" name="user_id">{clients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email || c.phone})</option>)}</F><F label="Project" name="title" required /><F label="Type" as="select" name="service">{cfg.services.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</F><F label="Due date" type="date" name="due" /></Form> : <p>Add a client first, then create their project here.</p>}
    <ul className="cols">{list.map((p) => <li className="box" key={p.id}><header><h3>{p.title}</h3><b className="tag">{p.stage}</b></header><p>{p.client}</p>{p.latest === "changes" && <p className="alert">The client asked for changes.</p>}{p.latest === "approved" && <p>The client approved the latest edit.</p>}{p.owed > 0 && <p>{money(p.owed)} still to come</p>}<button className="btn" onClick={() => go(p.id)}>Open project</button></li>)}</ul></>;
}
function Clients({ list, reload }) {
  const [link, setLink] = useState(null);
  if (!list) return <Wait />;
  return <><h1>Clients</h1><Form className="box inline" reset button="Add client" onSend={async (d) => { const r = await api("admin/clients", "POST", d); setLink({ ...d, link: r.link }); await reload(); }}><F label="Name" name="name" required /><F label="Email" name="email" type="email" /><F label="Mobile number" name="phone" type="tel" /></Form>
    {link && <p className="alert box">Send this to {link.name} only. It lets them choose a password and works for 7 days.<input readOnly value={link.link} onFocus={(e) => e.target.select()} />{link.phone && <a target="_blank" rel="noopener" href={wa(link.phone.replace(/\D/g, "").replace(/^0?(\d{10})$/, "91$1"), `Hi ${link.name}, here is your F9Art account. Choose your password: ${link.link}`)}>Send on WhatsApp</a>}</p>}
    <ul className="cols">{list.map((c) => <li className="box" key={c.id}><h3>{c.name}</h3><p>{[c.email, c.phone].filter(Boolean).join(", ")}</p><p>{c.projects} projects, joined {day(c.created)}{c.email && !c.email_ok ? ". Email not confirmed" : ""}</p><Do run={async () => setLink({ ...c, link: (await api(`admin/clients/${c.id}/reset`, "POST")).link })}>New password link</Do></li>)}</ul></>;
}

// Email and Google switch on as soon as their box is filled in.
function Connect({ cfg, me }) {
  const [v, load, err] = useLoad("admin/settings"), [copied, set] = useState(false);
  if (!v) return <Wait error={err} />;
  const save = (k) => async (d) => { await api("admin/settings", "PUT", { [k]: d[k] }); cfg[k === "mail_url" ? "mail" : k] = d[k]; await load(); return d[k] ? "Saved. It's on." : "Switched off."; }, on = (x) => <b className={"tag " + (x ? "paid" : "")}>{x ? "On" : "Off"}</b>;
  return <div className="box narrow"><h2>Sign-in and messages</h2>
    <details><summary>Email codes and order emails {on(v.mail_url)}</summary><p>Sends login codes, password resets and order confirmations from your own Gmail, free.</p>
      <ol className="setup"><li>Sign in to Google with the Gmail that should send them, then open <a target="_blank" rel="noopener" href="https://script.google.com/home/projects/create">a new Apps Script</a>.</li><li>Delete what's there and paste this code. <button type="button" className="mini" onClick={async () => { await navigator.clipboard.writeText(v.script); set(true); }}>{copied ? "Copied" : "Copy the code"}</button><textarea className="code" readOnly value={v.script} aria-label="Script" /></li><li>Choose "allow" in the function list at the top, press Run, and give permission.</li><li>Press Deploy, New deployment, type "Web app". Execute as: Me. Who has access: Anyone. Press Deploy.</li><li>Copy the Web app URL and paste it here.</li></ol>
      <Form button="Save" onSend={save("mail_url")}><F label="Web app URL" name="mail_url" defaultValue={v.mail_url} placeholder="https://script.google.com/macros/s/…/exec" /></Form>{v.mail_url && <p><Do run={async () => { await api("admin/test-mail", "POST"); set("test"); }}>Send a test to {me.email}</Do> {copied === "test" && "Sent. Check your inbox."}</p>}</details>
    <details><summary>Continue with Google {on(cfg.google)}</summary><ol className="setup"><li>Open <a target="_blank" rel="noopener" href="https://console.cloud.google.com/auth/clients/create">Google Cloud, new client</a> and choose "Web application".</li><li>Under Authorised JavaScript origins add <b>{cfg.site}</b></li><li>Press Create, copy the Client ID and paste it here. You don't need the secret.</li></ol><Form button="Save" onSend={save("google")}><F label="Google client ID" name="google" defaultValue={v.google} placeholder="1234-abc.apps.googleusercontent.com" /></Form></details>
    <p>Card payments through Razorpay: {cfg.razorpay ? "on" : "not set up"}.</p></div>;
}

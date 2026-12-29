import { useState } from "react";
import { money, useLoad, Wait } from "./lib.jsx";
import { Account, Invites, Project, Steps } from "./Project.jsx";
export function Shell({ tabs, tab, setTab, out, children }) {
  return <><header className="top"><a className="logo" href="/"><img src="/img/logo.png" alt="" width="40" height="40" />F9Art</a><button className="mini" onClick={out}>Sign out</button></header>
    <nav className="tabs" aria-label="Account">{Object.entries(tabs).map(([k, n]) => <button key={k} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{n}</button>)}</nav><main className="portal">{children}</main></>;
}
export function Client({ cfg, me, setMe, out }) {
  const [tab, setTab] = useState(new URLSearchParams(location.search).get("tab") === "invites" ? "invites" : me.cleared ? "account" : "projects"), [open, setOpen] = useState(null);
  const [hello, wave] = useState(!!me.new);
  return <Shell tabs={{ projects: "Projects", invites: "Invitations", account: "Account" }} tab={tab} setTab={(t) => { setTab(t); setOpen(null); }} out={out}>
    {hello && <section className="done hello"><h2>Welcome to F9Art, {me.name.split(" ")[0]}!</h2><p>Thank you for joining. I'm Mohit, and I'll be the one working on your videos. Here's what you can do first:</p><p className="row"><a className="btn" href="/make-invite.html">Try an invitation</a><a className="btn ghost" href="/contact.html">Tell me about a video</a><button className="mini" onClick={() => wave(false)}>Got it</button></p></section>}
    {tab === "projects" && (open ? <Project id={open} cfg={cfg} back={() => setOpen(null)} /> : <List cfg={cfg} me={me} go={setOpen} />)}{tab === "invites" && <Invites cfg={cfg} />}{tab === "account" && <Account me={me} setMe={setMe} cfg={cfg} />}</Shell>;
}
function List({ cfg, me, go }) {
  const [list, , err] = useLoad("projects");
  if (!list) return <Wait error={err} />;
  return <><h1>Hello, {me.name.split(" ")[0]}</h1>{!list.length && <><p>Your projects will live here. Send me a few lines about what you need and I'll set the first one up for you.</p><a className="btn" href="/contact.html">Start a project</a></>}
    <ul className="cols">{list.map((p) => <li key={p.id} className="box"><h3>{p.title}</h3><Steps stages={cfg.stages} at={p.stage} />{p.latest === "waiting" && <p className="alert">An edit is waiting for your review.</p>}{p.owed > 0 && <p className="alert">{money(p.owed)} to pay</p>}<button className="btn" onClick={() => go(p.id)}>Open project</button></li>)}</ul></>;
}

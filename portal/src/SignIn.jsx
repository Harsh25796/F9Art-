import { useEffect, useRef, useState } from "react";
import { api, F, Form } from "./lib.jsx";
const script = (src) => new Promise((ok, no) => { const s = document.createElement("script"); Object.assign(s, { src, async: true, onload: ok, onerror: no }); document.head.append(s); });
function Other({ cfg, done }) {
  const box = useRef(null), [msg, say] = useState(""), [apple, ready] = useState(false);
  useEffect(() => {
    if (!cfg.google && !cfg.apple) return;
    (async () => {
      const { nonce } = await api("nonce");
      const send = async (kind, token, name = "") => { try { done(await api(`login/${kind}`, "POST", { token, name })); } catch (e) { say(e.message); } };
      if (cfg.google) script("https://accounts.google.com/gsi/client").then(() => {
        google.accounts.id.initialize({ client_id: cfg.google, nonce, callback: (r) => send("google", r.credential) });
        google.accounts.id.renderButton(box.current, { theme: "filled_blue", size: "large", width: 300, text: "continue_with" });
      }, () => say("Google sign-in didn't load."));
      if (cfg.apple) script("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js").then(() => {
        AppleID.auth.init({ clientId: cfg.apple, scope: "name email", redirectURI: `${cfg.site}/client`, nonce, usePopup: true });
        ready(() => async () => { try { const r = await AppleID.auth.signIn(), n = r.user?.name; await send("apple", r.authorization.id_token, n ? `${n.firstName} ${n.lastName}` : ""); } catch { say("Apple sign-in was closed."); } });
      }, () => say("Apple sign-in didn't load."));
    })().catch((e) => say(e.message));
  }, []);
  if (!cfg.google && !cfg.apple) return null;
  return <div className="other"><div ref={box} />{apple && <button type="button" className="apple" onClick={apple}>Continue with Apple</button>}<p role="status">{msg}</p><p>or</p></div>;
}
const Pw = ({ label = "Password (8 characters or more)" }) => <F label={label} name="password" type="password" autoComplete="new-password" minLength="8" required />;
export function CodeBox({ to, button, again, onSend, children }) {
  const [msg, say] = useState("");
  return <><Form button={button} onSend={onSend}><p>We sent a 6-digit code to <b>{to}</b>. It works for 10 minutes. Check spam too.</p><F label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength="7" required autoFocus />{children}</Form>
    <p><button className="link" onClick={async () => { try { await again(); say("Sent again. Use the newest code."); } catch (e) { say(e.message); } }}>Send a new code</button> <span role="status">{msg}</span></p></>;
}
// password: usual sign-in. code: sign in with a code. forgot: a code, then a new password. join: new account.
export function SignIn({ cfg, done }) {
  const staff = location.pathname === "/admin", codes = cfg.mail || cfg.sms, [mode, setMode] = useState("password"), [sent, setSent] = useState(null);
  const go = (m) => { setSent(null); setMode(m); }, where = cfg.sms && !staff ? (cfg.mail ? "Email or mobile number" : "Mobile number") : "Email";
  const can = (to) => (to.includes("@") ? cfg.mail : cfg.sms), ask = (to) => api("code", "POST", { to });
  const finish = async (d) => done(await api("code/verify", "POST", { to: sent.to, name: sent.name || "", password: sent.password || d.password || "", code: d.code }));
  const title = { password: staff ? "Studio sign in" : "Client sign in", code: "Sign in with a code", forgot: "Choose a new password", join: "Create your account" }[mode];
  return <main className="gate"><a href="/"><img src="/img/logo.png" alt="F9Art home" width="64" height="64" /></a>
    <h1>{title}</h1>
    {!staff && !sent && (mode === "password" || mode === "join") && <Other cfg={cfg} done={done} />}
    {sent ? <CodeBox key="c" to={sent.to} again={() => ask(sent.to)} button={mode === "join" ? "Create account" : mode === "forgot" ? "Save and sign in" : "Sign in"} onSend={finish}>{mode === "forgot" && <Pw label="New password (8 characters or more)" />}</CodeBox>
      : mode === "join" ? <Form key="j" button={codes ? "Continue" : "Create account"} onSend={async (d) => { const to = d.to.trim(); if (can(to)) { await ask(to); setSent({ ...d, to }); } else done(await api("join", "POST", { name: d.name, password: d.password, [to.includes("@") ? "email" : "phone"]: to })); }}>
        <F label="Your name" name="name" autoComplete="name" required maxLength="80" /><F label="Email or mobile number" name="to" autoComplete="email" required maxLength="200" /><Pw /></Form>
      : mode === "password" ? <Form key="s" button="Sign in" onSend={async (d) => done(await api("login", "POST", d))}>
        <F label="Email or mobile number" name="login" autoComplete="username" required /><F label="Password" name="password" type="password" autoComplete="current-password" required /></Form>
      : <Form key={mode} button="Send me a code" onSend={async (d) => { await ask(d.to); setSent({ to: d.to.trim() }); }}><F label={where} name="to" autoComplete="username" required maxLength="200" /></Form>}
    <ul className="ways">
      {mode === "password" && codes && <li><button className="link" onClick={() => go("code")}>Sign in with a code instead</button></li>}
      {mode === "password" && (codes ? <li><button className="link" onClick={() => go("forgot")}>Forgot your password?</button></li> : !staff && <li>Forgot your password? <a href="https://wa.me/919610600538?text=Please%20send%20me%20a%20new%20password%20link%20for%20my%20F9Art%20account.">Ask us on WhatsApp</a> for a new link.</li>)}
      {!staff && mode !== "join" && <li><button className="link" onClick={() => go("join")}>Create an account</button></li>}
      {mode !== "password" && <li><button className="link" onClick={() => go("password")}>{mode === "join" ? "I already have an account" : "Use my password"}</button></li>}
    </ul>
  </main>;
}
export const Reset = ({ token, done }) => <main className="gate"><h1>Choose your password</h1><Form button="Save and sign in" onSend={async (d) => done(await api("reset", "POST", { token, password: d.password }))}><Pw label="New password (8 characters or more)" /></Form><p><a href="/client">Go to sign in</a></p></main>;

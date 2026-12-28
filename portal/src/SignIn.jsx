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
export function SignIn({ cfg, done }) {
  const [join, setJoin] = useState(false), staff = location.pathname === "/admin";
  return <main className="gate"><a href="/"><img src="/img/logo.png" alt="F9Art home" width="64" height="64" /></a>
    <h1>{staff ? "Studio sign in" : join ? "Create your account" : "Client sign in"}</h1>
    {!staff && <Other cfg={cfg} done={done} />}
    {join ? <Form key="j" button="Create account" onSend={async (d) => done(await api("join", "POST", d))}>
      <F label="Your name" name="name" autoComplete="name" required maxLength="80" /><F label="Email" name="email" type="email" autoComplete="email" /><F label="Mobile number" name="phone" type="tel" autoComplete="tel" placeholder="98765 43210" />
      <F label="Password (8 characters or more)" name="password" type="password" autoComplete="new-password" minLength="8" required /></Form>
      : <Form key="s" button="Sign in" onSend={async (d) => done(await api("login", "POST", d))}>
        <F label="Email or mobile number" name="login" autoComplete="username" required /><F label="Password" name="password" type="password" autoComplete="current-password" required /></Form>}
    {!staff && <p><button className="link" onClick={() => setJoin(!join)}>{join ? "I already have an account" : "Create an account"}</button></p>}
    {!join && !staff && <p>Forgot your password? <a href="https://wa.me/919610600538?text=Please%20send%20me%20a%20new%20password%20link%20for%20my%20F9Art%20account.">Ask us on WhatsApp</a> for a new link.</p>}
  </main>;
}
export const Reset = ({ token, done }) => <main className="gate"><h1>Choose your password</h1><Form button="Save and sign in" onSend={async (d) => done(await api("reset", "POST", { token, password: d.password }))}><F label="New password (8 characters or more)" name="password" type="password" autoComplete="new-password" minLength="8" required /></Form><p><a href="/client">Go to sign in</a></p></main>;

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./lib.jsx";
import { SignIn, Reset } from "./SignIn.jsx";
import { Admin } from "./Admin.jsx";
import { Client } from "./Client.jsx";
import "./style.css";
function App() {
  const [cfg, setCfg] = useState(null), [me, setMe] = useState(undefined), [err, fail] = useState("");
  const [token, setToken] = useState(() => new URLSearchParams(location.hash.slice(1)).get("reset"));
  useEffect(() => { if (token) history.replaceState(null, "", location.pathname); api("config").then(setCfg, (e) => fail(e.message)); api("me").then(setMe, (e) => e.status === 401 ? setMe(null) : fail(e.message)); }, []);
  useEffect(() => { // came here from the invitation maker to sign in: save the draft, or go back to it
    if (!me) return;
    const q = new URLSearchParams(location.search), next = q.get("next"), draft = new URLSearchParams(location.hash.slice(1)).get("d");
    if (/^\d+$/.test(next || "")) location.replace(`/make-invite.html?id=${next}`);
    else if (q.get("make") && draft) (async () => { try { const { unpack } = await import(/* @vite-ignore */ `${location.origin}/js/invite-data.js`), r = await api("invites", "POST", { data: await unpack(draft) }); location.replace(`/make-invite.html?id=${r.id}`); } catch (e) { fail(e.message); } })();
  }, [me]);
  if (err) return <main className="gate"><p>{err}</p></main>;
  if (!cfg || me === undefined) return <main className="gate"><p>Loading…</p></main>;
  if (token) return <Reset token={token} done={(u) => { setToken(null); setMe(u); }} />;
  if (!me) return <SignIn cfg={cfg} done={setMe} />;
  const out = async () => { await api("logout", "POST"); setMe(null); };
  return me.admin ? <Admin cfg={cfg} me={me} setMe={setMe} out={out} /> : <Client cfg={cfg} me={me} setMe={setMe} out={out} />;
}
createRoot(document.getElementById("root")).render(<App />);

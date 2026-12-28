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
  if (err) return <main className="gate"><p>{err}</p></main>;
  if (!cfg || me === undefined) return <main className="gate"><p>Loading…</p></main>;
  if (token) return <Reset token={token} done={(u) => { setToken(null); setMe(u); }} />;
  if (!me) return <SignIn cfg={cfg} done={setMe} />;
  const out = async () => { await api("logout", "POST"); setMe(null); };
  return me.admin ? <Admin cfg={cfg} me={me} setMe={setMe} out={out} /> : <Client cfg={cfg} me={me} setMe={setMe} out={out} />;
}
createRoot(document.getElementById("root")).render(<App />);

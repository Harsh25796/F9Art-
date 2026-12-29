// Invitation data: defaults, cleaning, and packing into a link so an invitation works without a server.
export const DEFAULTS = {
  v: 1, theme: "mahal", event: "wedding", emblem: "ganesh", bless: "॥ श्री गणेशाय नमः ॥",
  a: { name: "Aarav", parents: "Son of Mrs. Sunita & Mr. Rajesh Mehta", turban: true, beard: false },
  b: { name: "Meera", parents: "Daughter of Mrs. Kavita & Mr. Anil Sharma" },
  intro: "With the blessings of our elders, we invite you to celebrate the wedding of",
  date: "2027-02-12T19:00", venue: "Your venue name", address: "Jaipur, Rajasthan", map: "",
  story: [
    { t: "How we met", x: "Tell guests where it all began, in two or three lines.", photo: "" },
    { t: "The proposal", x: "Share the moment you both said yes.", photo: "" },
  ],
  schedule: [
    { time: "11:00 AM", t: "Haldi", x: "Wear yellow and come ready to play." },
    { time: "7:00 PM", t: "Baraat", x: "Dance with us to the gate." },
    { time: "9:30 PM", t: "Pheras", x: "Seven vows around the fire." },
  ],
  note: "Your presence is the only gift we need.", rsvp: "",
};
// The wording a theme starts with: a birthday should not open with wedding text.
export const starter = (theme, t) => structuredClone({ ...DEFAULTS, ...(t?.sample || {}), a: { ...DEFAULTS.a, ...(t?.sample?.a || {}), turban: t?.couple[0].turban !== false }, b: { ...DEFAULTS.b, ...(t?.sample?.b || {}) }, theme });
const str = (v, n) => String(v ?? "").slice(0, n);
const url = (v) => { try { const u = new URL(v, location.origin); return ["https:", "http:"].includes(u.protocol) ? String(v).slice(0, 600) : ""; } catch { return ""; } };
export function clean(d = {}) {
  const who = (p = {}) => ({ name: str(p.name, 40), parents: str(p.parents, 160), skin: str(p.skin, 7), hair: str(p.hair, 7), outfit: str(p.outfit, 7), accent: str(p.accent, 7), turban: p.turban !== false, beard: !!p.beard, photo: p.photo ? url(p.photo) : "" });
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    v: 1, theme: str(d.theme, 20), event: str(d.event, 40), emblem: str(d.emblem, 12), bless: str(d.bless, 80), a: who(d.a), b: who(d.b), intro: str(d.intro, 300),
    date: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d.date) ? d.date : "", venue: str(d.venue, 120), address: str(d.address, 200), map: d.map ? url(d.map) : "",
    story: list(d.story).slice(0, 8).map((s) => ({ t: str(s?.t, 80), x: str(s?.x, 500), photo: s?.photo ? url(s.photo) : "" })),
    schedule: list(d.schedule).slice(0, 12).map((s) => ({ time: str(s?.time, 40), t: str(s?.t, 80), x: str(s?.x, 240) })),
    note: str(d.note, 300), scratch: d.scratch === true, duo: d.duo ? url(d.duo) : "", env: /^[a-z]{4,10}$/.test(d.env) ? d.env : "", rsvp: str(d.rsvp, 20).replace(/\D/g, ""),
  };
}
const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(d) {
  const b = await pipe(new TextEncoder().encode(JSON.stringify(clean(d))), new CompressionStream("deflate-raw"));
  let s = ""; b.forEach((x) => { s += String.fromCharCode(x); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function unpack(t) {
  const s = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
  return clean(JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(s, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw")))));
}

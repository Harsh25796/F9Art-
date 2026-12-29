// A quiet plucked melody made in the browser, so there is no copyrighted track to license.
export function tune(ac, to = ac.destination) {
  const out = ac.createGain(); out.gain.value = .16; out.connect(to);
  const pluck = (f, at, v) => { const n = Math.round(ac.sampleRate / f), len = ac.sampleRate * 2 | 0, b = ac.createBuffer(1, len, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = i < n ? Math.random() * 2 - 1 : (x[i - n] + x[Math.max(0, i - n - 1)]) * .4975; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = b; a.gain.value = v; s.connect(a).connect(out); s.start(at); };
  const S = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16], notes = [2, 3, 4, -1, 6, 4, 3, 2, 1, -1, 2, 0, -1, 4, 5, 6, 7, -1, 6, 5, 4, 3, 2, -1]; let i = 0, at = ac.currentTime + .1;
  const me = { ac, on: false }; me.timer = setInterval(() => { if (!me.on) return; at = Math.max(at, ac.currentTime); while (at < ac.currentTime + .8) { if (i % 8 === 0) { pluck(130.8, at, .7); pluck(196, at + .22, .45); } const k = notes[i % notes.length]; if (k >= 0) pluck(261.6 * 2 ** (S[k] / 12), at, .8); i++; at += .44; } }, 200);
  return me;
}

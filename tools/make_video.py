"""Turns any invitation link into an MP4 for WhatsApp status and reels (1080 x 1920, with music).

    python3 tools/make_video.py "https://f9art-studio.onrender.com/i/aarav-meera-1a2b3c4d" aarav-meera.mp4

Needs: pip install playwright numpy, then: playwright install chromium. And ffmpeg (brew install ffmpeg).
Only unlocked invitations work, because a guest's link is what gets filmed.
"""
import argparse, subprocess, sys, tempfile, time, wave
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("link"); ap.add_argument("out", nargs="?", default="invitation.mp4")
ap.add_argument("--seconds", type=float, default=32, help="length of the video")
ap.add_argument("--no-music", action="store_true")
a = ap.parse_args()
FPS, OPEN, READ, TAP = 25, 2.2, 8.5, 0.3
HIDE = ".sound,.cue,.count,.reply,.vid,.venue .btn,#show,.tip,.end small{display:none!important}html{scroll-behavior:auto!important}"
# Every movement is stepped by hand, so the video is smooth however slow the computer is.
STEP = """t => { window.__a ||= new Map(); for (const a of document.getAnimations()) { if (!__a.has(a)) { __a.set(a, t - (a.currentTime || 0)); a.pause(); } const e = a.effect.getComputedTiming().endTime, n = t - __a.get(a); if (n >= e) { try { a.finish(); } catch { a.currentTime = n; } } else a.currentTime = n; } }"""


def music(path, secs, rate=44100):
    out, rng = np.zeros(int(rate * (secs + 3))), np.random.default_rng(4)
    def pluck(f, at, v):
        n, size = round(rate / f), rate * 2; x = np.zeros(size); x[:n] = rng.random(n) * 2 - 1
        for i in range(n, size, n):  # one string length at a time
            prev = x[i - n:i]; k = min(n, size - i); x[i:i + k] = ((prev + np.concatenate(([x[i - n - 1] if i > n else 0], prev[:-1]))) * .4975)[:k]
        s = int(at * rate); e = min(len(out), s + size); out[s:e] += x[:e - s] * v
    scale, tune = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16], [2, 3, 4, -1, 6, 4, 3, 2, 1, -1, 2, 0, -1, 4, 5, 6, 7, -1, 6, 5, 4, 3, 2, -1]
    i, t = 0, OPEN
    while t < secs:
        if i % 8 == 0: pluck(130.8, t, .7); pluck(196, t + .22, .45)
        if tune[i % 24] >= 0: pluck(261.6 * 2 ** (scale[tune[i % 24]] / 12), t, .8)
        i += 1; t += .44
    out = out[:int(rate * secs)]; fade = int(rate * 2); out[-fade:] *= np.linspace(1, 0, fade); out *= .5 / max(1e-6, abs(out).max())
    with wave.open(str(path), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((out * 32767).astype("<i2").tobytes())


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 432, "height": 768}, device_scale_factor=2.5)
    g.clock.install(); g.goto(a.link, wait_until="load")
    try: g.wait_for_selector(".seal", timeout=120_000)
    except Exception: sys.exit("That link didn't open an invitation. Check it is unlocked.")
    if g.query_selector("#mark"): sys.exit("This is a preview. Unlock the invitation first.")
    g.add_style_tag(content=HIDE); g.evaluate("document.fonts.ready"); g.clock.run_for(600); time.sleep(1.5); g.clock.pause_at(g.evaluate("Date.now()") / 1000 + 1)
    end = g.evaluate("document.documentElement.scrollHeight - innerHeight"); total = int(a.seconds * FPS); did = False
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-"]
    if not a.no_music: music(Path(tmp) / "m.wav", a.seconds); cmd += ["-i", str(Path(tmp) / "m.wav"), "-c:a", "aac", "-b:a", "128k", "-shortest"]
    ff = subprocess.Popen(cmd + ["-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    for n in range(total):
        t = n / FPS
        if t >= OPEN and not did: g.evaluate("document.querySelector('.seal').click()"); did = True
        if t > READ:
            x = min(1, (t - READ) / (a.seconds - READ - 1.5)); g.evaluate("y => scrollTo(0, y)", end * (x * x * (3 - 2 * x) * .35 + x * .65))
        g.clock.run_for(1000 // FPS); g.evaluate(STEP, t * 1000)
        ff.stdin.write(g.screenshot(type="jpeg", quality=92))
        if n % 50 == 0: print(f"{n * 100 // total}%", end=" ", flush=True)
    ff.stdin.close(); code = ff.wait(); b.close()
print("\nSaved", a.out) if not code else sys.exit("ffmpeg could not write the video.")

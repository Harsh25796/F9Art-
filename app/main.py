"""F9Art server: the public site, admin and client accounts, projects, payments and invitation links.

Data lives in one folder (DATA_DIR): a SQLite database, uploaded files and the generated gallery pages.
Settings come from environment variables; see .env.example.
"""
import hashlib, hmac, json, os, re, secrets, shutil, sys, threading, time
from contextlib import asynccontextmanager
from pathlib import Path

import httpx, jwt
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "app"))
import build  # noqa: E402
import store  # noqa: E402

env = os.environ.get
DATA = Path(env("DATA_DIR", ROOT / "var")).resolve()
PUB, PRIV, PAGES = DATA / "public", DATA / "private", DATA / "pages"
DB_URL = env("DATABASE_URL", "")  # set on free hosting, where files on the server do not last
SITE_URL = (env("SITE_URL") or env("RENDER_EXTERNAL_URL") or "http://localhost:8080").rstrip("/")
PUBLIC_URL = env("PUBLIC_URL", "").rstrip("/")  # the separate public site, if there is one
DEPLOY_HOOK = env("PUBLIC_DEPLOY_HOOK", "")  # rebuilds the public site after edits
SECURE = SITE_URL.startswith("https://")
GOOGLE, APPLE = env("GOOGLE_CLIENT_ID", ""), env("APPLE_CLIENT_ID", "")
RZP_ID, RZP_SECRET, RZP_HOOK = env("RAZORPAY_KEY_ID", ""), env("RAZORPAY_KEY_SECRET", ""), env("RAZORPAY_WEBHOOK_SECRET", "")
MAX_VIDEO, MAX_IMAGE, DAY = int(env("MAX_VIDEO_MB", "300")) << 20, 15 << 20, 86400
Image.MAX_IMAGE_PIXELS = 60_000_000
SERVICES = [c[0] for c in build.CATS]
STAGES = ["Received", "Planning", "Editing", "Review", "Delivered"]

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, phone TEXT UNIQUE, pw TEXT, google TEXT UNIQUE, apple TEXT UNIQUE, admin INTEGER DEFAULT 0, created INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER);
CREATE TABLE IF NOT EXISTS resets(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER);
CREATE TABLE IF NOT EXISTS works(id INTEGER PRIMARY KEY, title TEXT, cat TEXT, drive TEXT, file TEXT, thumb TEXT, hidden INTEGER DEFAULT 0, pos INTEGER);
CREATE TABLE IF NOT EXISTS enquiries(id INTEGER PRIMARY KEY, name TEXT, contact TEXT, service TEXT, due TEXT, details TEXT, status TEXT DEFAULT 'new', created INTEGER);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, title TEXT, service TEXT, stage TEXT, due TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE, label TEXT, drive TEXT, file TEXT, status TEXT DEFAULT 'waiting', created INTEGER);
CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, version_id INTEGER NOT NULL REFERENCES versions ON DELETE CASCADE, user_id INTEGER, body TEXT, at REAL, created INTEGER);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE, title TEXT, paise INTEGER, status TEXT DEFAULT 'due', method TEXT, ref TEXT, rzp_order TEXT UNIQUE, rzp_payment TEXT, created INTEGER, paid INTEGER);
CREATE TABLE IF NOT EXISTS invites(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, data TEXT, live INTEGER DEFAULT 1, created INTEGER, paid INTEGER DEFAULT 0, pay_id INTEGER);
CREATE TABLE IF NOT EXISTS rsvps(id INTEGER PRIMARY KEY, invite_id INTEGER NOT NULL REFERENCES invites ON DELETE CASCADE, name TEXT, count INTEGER, coming INTEGER, msg TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS pictures(name TEXT PRIMARY KEY, data BYTEA);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
"""


db = store.postgres(DB_URL) if DB_URL else store.sqlite(DATA / "f9art.db")
rows = lambda cur: [dict(r) for r in cur]
now = lambda: int(time.time())
sha = lambda s: hashlib.sha256(s.encode()).hexdigest()


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    return salt + "$" + hashlib.scrypt(pw.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=5, maxmem=64 << 20).hex()


DUMMY = hash_pw("nobody")


def check_pw(pw, stored):
    good = hmac.compare_digest(hash_pw(pw, (stored or DUMMY).split("$")[0]), stored or DUMMY)
    return good and bool(stored)


def norm_email(s):
    s = (s or "").strip().lower()
    if not s:
        return None
    if len(s) > 200 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", s):
        raise HTTPException(400, "Check the email address.")
    return s


def norm_phone(s):
    d = re.sub(r"[^\d+]", "", s or "")
    if not d:
        return None
    if re.fullmatch(r"0?[6-9]\d{9}", d):
        d = "+91" + d[-10:]
    elif re.fullmatch(r"91[6-9]\d{9}", d):
        d = "+" + d
    if not re.fullmatch(r"\+\d{8,15}", d):
        raise HTTPException(400, "Check the mobile number.")
    return d


# ---------- startup ----------
_pages = threading.Lock()


def rebuild():
    """Write the gallery pages again after an edit, so visitors and Google get plain HTML."""
    with _pages, db() as c:
        works = rows(c.execute("SELECT id,title,cat,drive,file,thumb FROM works WHERE hidden=0 ORDER BY pos,id"))
        build.render(works, ROOT, PAGES, SITE_URL + "/", portal=True)


@asynccontextmanager
async def life(_):
    if env("RENDER") and not DB_URL and not env("DATA_DIR"):
        raise RuntimeError("Add DATABASE_URL, or a disk and DATA_DIR. Without one, all accounts would be lost at the next restart.")
    for p in (PUB, PRIV, PAGES):
        p.mkdir(parents=True, exist_ok=True)
    with db() as c:
        if not DB_URL:
            c.execute("PRAGMA journal_mode=WAL")
        c.executescript(SCHEMA)
    try:
        with db() as c:
            c.execute("SELECT paid FROM invites LIMIT 1")
    except Exception:  # a database from before invitations were sold: what was already shared stays open
        with db() as c:
            c.execute("ALTER TABLE invites ADD COLUMN paid INTEGER DEFAULT 0")
            c.execute("ALTER TABLE invites ADD COLUMN pay_id INTEGER")
            c.execute("UPDATE invites SET paid=1")
    with db() as c:
        if not c.execute("SELECT 1 FROM settings WHERE k='seeded'").fetchone():
            for i, w in enumerate(json.loads((ROOT / "data/works.json").read_text())):
                c.execute("INSERT INTO works(title,cat,drive,thumb,pos) VALUES(?,?,?,?,?)", (w["title"], w["cat"], w["drive"], w["thumb"], i))
            c.execute("INSERT INTO settings VALUES('seeded','1')")
        email, pw = norm_email(env("ADMIN_EMAIL")), env("ADMIN_PASSWORD", "")
        if email and not c.execute("SELECT 1 FROM users WHERE admin=1").fetchone():
            if len(pw) < 12:
                raise RuntimeError("ADMIN_PASSWORD must have at least 12 characters")
            c.execute("INSERT INTO users(name,email,pw,admin,created) VALUES('F9Art',?,?,1,?)", (email, hash_pw(pw), now()))
    rebuild()
    yield


app = FastAPI(lifespan=life, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def guard(req: Request, nxt):
    outside = bool(PUBLIC_URL) and req.url.path == "/api/enquiries" and req.headers.get("origin") == PUBLIC_URL
    if outside and req.method == "OPTIONS":
        return Response(status_code=204, headers={"Access-Control-Allow-Origin": PUBLIC_URL, "Access-Control-Allow-Headers": "content-type, x-f9", "Access-Control-Max-Age": "86400", "Vary": "Origin"})
    if req.method not in ("GET", "HEAD", "OPTIONS") and req.url.path != "/api/razorpay/webhook":
        # Another website cannot add this header, so it cannot act with a visitor's login.
        if req.headers.get("x-f9") != "1" or (req.headers.get("origin") and req.headers["origin"] != SITE_URL and not outside):
            return JSONResponse({"detail": "Reload the page and try again."}, 403)
        big = req.url.path.startswith("/api/upload/")
        try:
            size = int(req.headers.get("content-length", "-1" if "transfer-encoding" in req.headers else "0"))
        except ValueError:
            size = -1
        if size < 0 or size > ((MAX_VIDEO + (1 << 20)) if big else 256 << 10):
            return JSONResponse({"detail": "That is too large to send."}, 413)
    res = await nxt(req)
    if outside:
        res.headers["Access-Control-Allow-Origin"] = PUBLIC_URL
        res.headers["Vary"] = "Origin"
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["X-Frame-Options"] = "SAMEORIGIN"
    res.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if SECURE:
        res.headers["Strict-Transport-Security"] = "max-age=31536000"
    if req.url.path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    elif req.url.path.startswith(("/blog", "/css/", "/js/")):
        res.headers["Cache-Control"] = "no-cache"  # keep a copy, but ask if it changed before showing it
    return res


# ---------- limits ----------
_hits, _hl = {}, threading.Lock()


def limit(key, n, secs):
    t = time.time()
    with _hl:
        if len(_hits) > 20000:
            _hits.clear()
        h = [x for x in _hits.get(key, []) if x > t - secs]
        if len(h) >= n:
            raise HTTPException(429, "Too many tries. Wait a few minutes and try again.")
        _hits[key] = h + [t]


def ip(req):
    if env("RENDER") and req.headers.get("cf-connecting-ip"):  # set by Render's edge, not by the visitor
        return req.headers["cf-connecting-ip"]
    if env("BEHIND_PROXY") and req.headers.get("x-forwarded-for"):  # our own Caddy adds the last address
        return req.headers["x-forwarded-for"].split(",")[-1].strip()
    return req.client.host if req.client else "?"


# ---------- accounts ----------
def user(req: Request):
    t = req.cookies.get("f9")
    if t:
        with db() as c:
            u = c.execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?", (sha(t), now())).fetchone()
            if u:
                return dict(u)
    raise HTTPException(401, "Sign in first.")


def admin(u=Depends(user)):
    if not u["admin"]:
        raise HTTPException(403, "Only the studio can do this.")
    return u


def me_of(u):
    return {k: u[k] for k in ("id", "name", "email", "phone")} | {"admin": bool(u["admin"]), "google": bool(u["google"]), "apple": bool(u["apple"]), "password": bool(u["pw"])}


def sign_in(c, res, uid):
    t = secrets.token_urlsafe(32)
    c.execute("DELETE FROM sessions WHERE expires<?", (now(),))
    c.execute("INSERT INTO sessions VALUES(?,?,?)", (sha(t), uid, now() + 30 * DAY))
    res.set_cookie("f9", t, max_age=30 * DAY, httponly=True, secure=SECURE, samesite="lax", path="/")
    return me_of(c.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone())


class Join(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field("", max_length=200)
    phone: str = Field("", max_length=30)
    password: str = Field(min_length=8, max_length=200)


class Login(BaseModel):
    login: str = Field(max_length=200)
    password: str = Field(max_length=200)


class Token(BaseModel):
    token: str = Field(max_length=6000)
    name: str = Field("", max_length=80)


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field("", max_length=200)
    phone: str = Field("", max_length=30)
    password: str = Field("", max_length=200)
    current: str = Field("", max_length=200)


@app.get("/api/config")
def config():
    with db() as c:
        upi = c.execute("SELECT v FROM settings WHERE k='upi'").fetchone()
        price = prices(c)
    return {"prices": price, "tiers": build.TIERS, "google": GOOGLE, "apple": APPLE, "razorpay": RZP_ID if RZP_SECRET else "", "upi": upi[0] if upi else "", "site": SITE_URL, "services": [[c[0], c[1]] for c in build.CATS] + [["invitations", "Wedding invitation"]], "stages": STAGES, "video_files": not DB_URL, "publish": bool(DEPLOY_HOOK)}


@app.get("/api/me")
def get_me(u=Depends(user)):
    return me_of(u)


@app.post("/api/join")
def join(b: Join, req: Request, res: Response):
    limit(("join", ip(req)), 10, 3600)
    email, phone = norm_email(b.email), norm_phone(b.phone)
    if not email and not phone:
        raise HTTPException(400, "Add your email or mobile number.")
    pw = hash_pw(b.password)
    with db() as c:
        try:
            uid = c.execute("INSERT INTO users(name,email,phone,pw,created) VALUES(?,?,?,?,?)", (b.name.strip(), email, phone, pw, now())).lastrowid
        except store.DUPLICATE:
            raise HTTPException(409, "That email or mobile number already has an account. Sign in instead.")
        return sign_in(c, res, uid)


@app.post("/api/login")
def login(b: Login, req: Request, res: Response):
    key = b.login.strip().lower()
    limit(("login-ip", ip(req)), 40, 900)
    limit(("login", ip(req), key), 8, 900)
    limit(("login-any", key), 60, 900)
    try:
        val = norm_email(key) if "@" in key else norm_phone(key)
    except HTTPException:
        val = None
    with db() as c:
        u = c.execute("SELECT * FROM users WHERE email=? OR phone=?", (val, val)).fetchone() if val else None
        if not check_pw(b.password, u["pw"] if u else None):
            raise HTTPException(401, "That login or password isn't right.")
        return sign_in(c, res, u["id"])


@app.post("/api/logout")
def logout(req: Request, res: Response):
    with db() as c:
        c.execute("DELETE FROM sessions WHERE token=?", (sha(req.cookies.get("f9", "")),))
    res.delete_cookie("f9", path="/")
    return {"ok": True}


@app.get("/api/nonce")
def nonce(res: Response):
    n = secrets.token_urlsafe(24)
    res.set_cookie("f9n", n, max_age=1800, httponly=True, secure=SECURE, samesite="lax", path="/api")
    return {"nonce": n}


PROVIDERS = {
    "google": (GOOGLE, ["https://accounts.google.com", "accounts.google.com"], jwt.PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", timeout=10)),
    "apple": (APPLE, ["https://appleid.apple.com"], jwt.PyJWKClient("https://appleid.apple.com/auth/keys", timeout=10)),
}


def verify(kind, token):
    aud, iss, keys = PROVIDERS[kind]
    if not aud:
        raise HTTPException(404, "This sign-in isn't set up yet.")
    return jwt.decode(token, keys.get_signing_key_from_jwt(token).key, algorithms=["RS256"], audience=aud, issuer=iss, options={"require": ["exp", "sub", "iss", "aud"]}, leeway=30)


@app.post("/api/login/{kind}")
def login_with(kind: str, b: Token, req: Request, res: Response):
    if kind not in PROVIDERS:
        raise HTTPException(404)
    limit(("sso", ip(req)), 30, 900)
    try:
        p = verify(kind, b.token)
    except jwt.PyJWTError:
        raise HTTPException(401, "That sign-in didn't work. Try again.")
    n = req.cookies.get("f9n")
    if not n or not hmac.compare_digest(str(p.get("nonce", "")), n):
        raise HTTPException(401, "That sign-in took too long. Try again.")
    res.delete_cookie("f9n", path="/api")
    email = norm_email(p.get("email")) if str(p.get("email_verified")).lower() == "true" else None
    with db() as c:
        u = c.execute(f"SELECT * FROM users WHERE {kind}=?", (p["sub"],)).fetchone()
        if u:
            return sign_in(c, res, u["id"])
        u = c.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone() if email else None
        if u:
            c.execute(f"UPDATE users SET {kind}=? WHERE id=?", (p["sub"], u["id"]))
            if not u["admin"] and not (u["google"] or u["apple"]):
                # Nobody proved they owned this address when the password was set, so the proven owner takes over.
                c.execute("UPDATE users SET pw=NULL, phone=NULL WHERE id=?", (u["id"],))
                c.execute("DELETE FROM sessions WHERE user_id=?", (u["id"],))
            return sign_in(c, res, u["id"])
        name = (p.get("name") or b.name or (email or "Client").split("@")[0])[:80]
        return sign_in(c, res, c.execute(f"INSERT INTO users(name,email,{kind},created) VALUES(?,?,?,?)", (name, email, p["sub"], now())).lastrowid)


@app.put("/api/me")
def put_me(b: Profile, req: Request, u=Depends(user)):
    limit(("profile", u["id"]), 20, 900)
    email, phone = norm_email(b.email), norm_phone(b.phone)
    if not (email or phone or u["google"] or u["apple"]):
        raise HTTPException(400, "Keep an email or mobile number so you can sign in.")
    if u["pw"] and (b.password or email != u["email"] or phone != u["phone"]) and not check_pw(b.current, u["pw"]):
        raise HTTPException(400, "Enter your current password to change these.")
    if b.password and len(b.password) < 8:
        raise HTTPException(400, "Use at least 8 characters for the password.")
    if (u["google"] or u["apple"]) and email != u["email"] and not u["pw"]:
        raise HTTPException(400, "Your email comes from Google or Apple. Set a password first to change it.")
    with db() as c:
        try:
            c.execute("UPDATE users SET name=?,email=?,phone=? WHERE id=?", (b.name.strip(), email, phone, u["id"]))
        except store.DUPLICATE:
            raise HTTPException(409, "Another account uses that email or mobile number.")
        if b.password:
            c.execute("UPDATE users SET pw=? WHERE id=?", (hash_pw(b.password), u["id"]))
            c.execute("DELETE FROM sessions WHERE user_id=? AND token<>?", (u["id"], sha(req.cookies["f9"])))
        return me_of(c.execute("SELECT * FROM users WHERE id=?", (u["id"],)).fetchone())


class Reset(BaseModel):
    token: str = Field(max_length=100)
    password: str = Field(min_length=8, max_length=200)


@app.post("/api/reset")
def reset(b: Reset, req: Request, res: Response):
    limit(("reset", ip(req)), 10, 900)
    with db() as c:
        r = c.execute("DELETE FROM resets WHERE token=? AND expires>? RETURNING user_id", (sha(b.token), now())).fetchone()
        if not r:
            raise HTTPException(400, "This link has expired. Ask F9Art for a new one.")
        c.execute("UPDATE users SET pw=? WHERE id=?", (hash_pw(b.password), r[0]))
        c.execute("DELETE FROM sessions WHERE user_id=?", (r[0],))
        return sign_in(c, res, r[0])


# ---------- files ----------
def drive_id(s):
    s = (s or "").strip()
    if not s:
        return None
    m = re.search(r"/d/([\w-]{20,80})|[?&]id=([\w-]{20,80})", s)
    v = (m[1] or m[2]) if m else s
    if not re.fullmatch(r"[\w-]{20,80}", v):
        raise HTTPException(400, "That doesn't look like a Google Drive video link.")
    return v


def save_image(f, folder, size=1200):
    raw = f.read(MAX_IMAGE + 1)
    if len(raw) > MAX_IMAGE:
        raise HTTPException(413, "Use a picture under 15 MB.")
    import io
    try:
        im = Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"])
        im = ImageOps.exif_transpose(im)
        im.thumbnail((size, size))
        clear = im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info
        name = secrets.token_hex(12) + (".png" if clear else ".jpg")
        im.convert("RGBA" if clear else "RGB").save(folder / name, quality=85)  # saving again drops location data
        if DB_URL:
            with db() as c:
                if c.execute("SELECT COUNT(*) FROM pictures").fetchone()[0] >= 3000:
                    raise HTTPException(507, "Picture storage is full. Delete some old videos or invitations first.")
                c.execute("INSERT INTO pictures VALUES(?,?)", (name, (folder / name).read_bytes()))
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise HTTPException(400, "Use a JPG, PNG or WebP picture.")
    return name


@app.post("/api/upload/image")
def upload_image(file: UploadFile = File(), u=Depends(user)):
    limit(("img", u["id"]), 60, 3600)
    return {"url": "/uploads/" + save_image(file.file, PUB)}


@app.post("/api/upload/video")
def upload_video(file: UploadFile = File(), private: bool = Form(False), u=Depends(admin)):
    if DB_URL:
        raise HTTPException(400, "This server can't keep video files. Add a Google Drive link instead.")
    head = file.file.read(12)
    ext = ".webm" if head[:4] == b"\x1aE\xdf\xa3" else ".mp4" if head[4:8] == b"ftyp" else None
    if not ext:
        raise HTTPException(400, "Use an MP4, MOV or WebM video.")
    if shutil.disk_usage(DATA).free < (file.size or MAX_VIDEO) + (100 << 20):
        raise HTTPException(507, "The server is almost full. Use a Google Drive link instead.")
    name = secrets.token_hex(12) + ext
    file.file.seek(0)
    with open((PRIV if private else PUB) / name, "wb") as out:
        shutil.copyfileobj(file.file, out, 1 << 20)
    return {"file": name}


def drop(folder, name):
    if name and re.fullmatch(r"[0-9a-f]{24}\.\w{3,4}", name):
        (folder / name).unlink(missing_ok=True)
        if DB_URL and folder == PUB:
            with db() as c:
                c.execute("DELETE FROM pictures WHERE name=?", (name,))


def file_name(s, folder):
    if not s:
        return None
    if not re.fullmatch(r"[0-9a-f]{24}\.(mp4|webm)", s) or not (folder / s).exists():
        raise HTTPException(400, "Upload the video again.")
    return s


# ---------- videos on the site ----------
class Work(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    cat: str
    drive: str = Field("", max_length=400)
    file: str = Field("", max_length=60)
    thumb: str = Field("", max_length=200)
    hidden: bool = False


def work_vals(b):
    if b.cat not in SERVICES:
        raise HTTPException(400, "Choose a category.")
    d, f = drive_id(b.drive), file_name(b.file, PUB)
    if not d and not f:
        raise HTTPException(400, "Add a Drive link or upload a video.")
    t = b.thumb
    if t and not re.fullmatch(r"/uploads/[0-9a-f]{24}\.(jpg|png)|media/thumbs/[\w-]+\.jpg", t):
        raise HTTPException(400, "Upload the picture again.")
    if not t and d:  # take Drive's own picture until a better one is chosen
        import io
        try:
            r = httpx.get(f"https://drive.google.com/thumbnail?id={d}&sz=w800", follow_redirects=True, timeout=15)
            r.raise_for_status()
            t = "/uploads/" + save_image(io.BytesIO(r.content), PUB)
        except (httpx.HTTPError, HTTPException):
            raise HTTPException(400, "Couldn't get a picture from Drive. Share the video with anyone who has the link, or add a picture.")
    if not t:
        raise HTTPException(400, "Choose a picture for this video.")
    return b.title.strip(), b.cat, d, f, t, int(b.hidden)


@app.get("/api/admin/works")
def works(_=Depends(admin)):
    with db() as c:
        return rows(c.execute("SELECT * FROM works ORDER BY pos,id"))


@app.post("/api/admin/works")
def add_work(b: Work, _=Depends(admin)):
    v = work_vals(b)
    with db() as c:
        i = c.execute("INSERT INTO works(title,cat,drive,file,thumb,hidden,pos) VALUES(?,?,?,?,?,?,(SELECT COALESCE(MIN(pos),0)-1 FROM works))", v).lastrowid
    rebuild()
    return {"id": i}


@app.put("/api/admin/works/{i}")
def put_work(i: int, b: Work, _=Depends(admin)):
    v = work_vals(b)
    with db() as c:
        old = c.execute("SELECT file,thumb FROM works WHERE id=?", (i,)).fetchone()
        if not old:
            raise HTTPException(404, "That video is gone.")
        c.execute("UPDATE works SET title=?,cat=?,drive=?,file=?,thumb=?,hidden=? WHERE id=?", (*v, i))
    if old["file"] != v[3]:
        drop(PUB, old["file"])
    if old["thumb"] != v[4]:
        drop(PUB, (old["thumb"] or "").removeprefix("/uploads/"))
    rebuild()
    return {"ok": True}


@app.delete("/api/admin/works/{i}")
def del_work(i: int, _=Depends(admin)):
    with db() as c:
        old = c.execute("DELETE FROM works WHERE id=? RETURNING file,thumb", (i,)).fetchone()
    if old:
        drop(PUB, old["file"])
        drop(PUB, (old["thumb"] or "").removeprefix("/uploads/"))
        rebuild()
    return {"ok": True}


@app.get("/api/works")
def public_works():
    """What the public site is built from."""
    with db() as c:
        return rows(c.execute("SELECT title,cat,drive,thumb FROM works WHERE hidden=0 AND drive IS NOT NULL ORDER BY pos,id"))


@app.post("/api/admin/publish")
def publish(u=Depends(admin)):
    if not DEPLOY_HOOK:
        raise HTTPException(404, "Publishing isn't set up.")
    limit(("publish", 0), 6, 3600)
    try:
        httpx.post(DEPLOY_HOOK, timeout=20).raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Render didn't answer. Try again in a minute.")
    return {"ok": True}


# ---------- enquiries ----------
class Enquiry(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    contact: str = Field("", max_length=200)
    service: str = Field("", max_length=60)
    due: str = Field("", max_length=80)
    details: str = Field(min_length=1, max_length=4000)


@app.post("/api/enquiries")
def enquire(b: Enquiry, req: Request):
    limit(("enq", ip(req)), 6, 3600)
    with db() as c:
        c.execute("INSERT INTO enquiries(name,contact,service,due,details,created) VALUES(?,?,?,?,?,?)", (b.name, b.contact, b.service, b.due, b.details, now()))
    return {"ok": True}


@app.get("/api/admin/enquiries")
def enquiries(_=Depends(admin)):
    with db() as c:
        return rows(c.execute("SELECT * FROM enquiries ORDER BY id DESC LIMIT 500"))


class Status(BaseModel):
    status: str


@app.put("/api/admin/enquiries/{i}")
def put_enquiry(i: int, b: Status, _=Depends(admin)):
    if b.status not in ("new", "talking", "won", "closed"):
        raise HTTPException(400)
    with db() as c:
        c.execute("UPDATE enquiries SET status=? WHERE id=?", (b.status, i))
    return {"ok": True}


@app.delete("/api/admin/enquiries/{i}")
def del_enquiry(i: int, _=Depends(admin)):
    with db() as c:
        c.execute("DELETE FROM enquiries WHERE id=?", (i,))
    return {"ok": True}


# ---------- clients ----------
@app.get("/api/admin/clients")
def clients(_=Depends(admin)):
    with db() as c:
        return rows(c.execute("SELECT u.id,u.name,u.email,u.phone,u.google IS NOT NULL AS google,u.apple IS NOT NULL AS apple,u.created,(SELECT COUNT(*) FROM projects p WHERE p.user_id=u.id) AS projects FROM users u WHERE admin=0 ORDER BY u.id DESC"))


class NewClient(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field("", max_length=200)
    phone: str = Field("", max_length=30)


def reset_link(c, uid):
    t = secrets.token_urlsafe(24)
    c.execute("INSERT INTO resets VALUES(?,?,?)", (sha(t), uid, now() + 7 * DAY))
    return f"{SITE_URL}/client#reset={t}"


@app.post("/api/admin/clients")
def add_client(b: NewClient, _=Depends(admin)):
    e, p = norm_email(b.email), norm_phone(b.phone)
    if not e and not p:
        raise HTTPException(400, "Add an email or mobile number.")
    with db() as c:
        try:
            uid = c.execute("INSERT INTO users(name,email,phone,created) VALUES(?,?,?,?)", (b.name, e, p, now())).lastrowid
        except store.DUPLICATE:
            raise HTTPException(409, "This client already has an account.")
        return {"id": uid, "link": reset_link(c, uid)}


@app.post("/api/admin/clients/{i}/reset")
def client_reset(i: int, _=Depends(admin)):
    with db() as c:
        if not c.execute("SELECT 1 FROM users WHERE id=? AND admin=0", (i,)).fetchone():
            raise HTTPException(404)
        c.execute("DELETE FROM resets WHERE user_id=?", (i,))
        return {"link": reset_link(c, i)}


# ---------- projects ----------
def project_for(c, i, u):
    p = c.execute("SELECT * FROM projects WHERE id=?", (i,)).fetchone()
    if not p or not (u["admin"] or p["user_id"] == u["id"]):
        raise HTTPException(404, "That project isn't here.")
    return p


def version_for(c, i, u):
    v = c.execute("SELECT * FROM versions WHERE id=?", (i,)).fetchone()
    if not v:
        raise HTTPException(404, "That edit isn't here.")
    project_for(c, v["project_id"], u)
    return v


class Project(BaseModel):
    user_id: int
    title: str = Field(min_length=1, max_length=120)
    service: str = Field("", max_length=40)
    stage: str = "Received"
    due: str = Field("", max_length=20)


@app.get("/api/projects")
def projects(u=Depends(user)):
    with db() as c:
        q = "SELECT p.*,u.name AS client,u.phone,(SELECT status FROM versions v WHERE v.project_id=p.id ORDER BY v.id DESC LIMIT 1) AS latest,(SELECT COALESCE(SUM(paise),0) FROM payments y WHERE y.project_id=p.id AND y.status<>'paid') AS owed FROM projects p JOIN users u ON u.id=p.user_id"
        return rows(c.execute(q + " ORDER BY p.id DESC")) if u["admin"] else rows(c.execute(q + " WHERE p.user_id=? ORDER BY p.id DESC", (u["id"],)))


@app.get("/api/projects/{i}")
def project(i: int, u=Depends(user)):
    with db() as c:
        p = dict(project_for(c, i, u))
        p["client"], p["phone"] = c.execute("SELECT name,phone FROM users WHERE id=?", (p["user_id"],)).fetchone()
        p["versions"] = rows(c.execute("SELECT * FROM versions WHERE project_id=? ORDER BY id DESC", (i,)))
        for v in p["versions"]:
            v["notes"] = rows(c.execute("SELECT n.id,n.body,n.at,n.created,COALESCE(u.name,'') AS who FROM notes n LEFT JOIN users u ON u.id=n.user_id WHERE version_id=? ORDER BY n.id", (v["id"],)))
        p["payments"] = rows(c.execute("SELECT id,title,paise,status,method,ref,created,paid FROM payments WHERE project_id=? ORDER BY id DESC", (i,)))
        return p


@app.post("/api/admin/projects")
def add_project(b: Project, _=Depends(admin)):
    if b.stage not in STAGES:
        raise HTTPException(400)
    with db() as c:
        if not c.execute("SELECT 1 FROM users WHERE id=? AND admin=0", (b.user_id,)).fetchone():
            raise HTTPException(400, "Choose a client.")
        return {"id": c.execute("INSERT INTO projects(user_id,title,service,stage,due,created) VALUES(?,?,?,?,?,?)", (b.user_id, b.title, b.service, b.stage, b.due, now())).lastrowid}


@app.put("/api/admin/projects/{i}")
def put_project(i: int, b: Project, u=Depends(admin)):
    if b.stage not in STAGES:
        raise HTTPException(400)
    with db() as c:
        project_for(c, i, u)
        c.execute("UPDATE projects SET title=?,service=?,stage=?,due=? WHERE id=?", (b.title, b.service, b.stage, b.due, i))
    return {"ok": True}


@app.delete("/api/admin/projects/{i}")
def del_project(i: int, _=Depends(admin)):
    with db() as c:
        if c.execute("SELECT 1 FROM payments WHERE project_id=? AND status IN ('paid','claimed')", (i,)).fetchone():
            raise HTTPException(409, "This project has payments, so it is kept for your records.")
        files = [r[0] for r in c.execute("SELECT file FROM versions WHERE project_id=?", (i,))]
        c.execute("DELETE FROM projects WHERE id=?", (i,))
    for f in files:
        drop(PRIV, f)
    return {"ok": True}


class Version(BaseModel):
    label: str = Field(min_length=1, max_length=80)
    drive: str = Field("", max_length=400)
    file: str = Field("", max_length=60)


@app.post("/api/admin/projects/{i}/versions")
def add_version(i: int, b: Version, u=Depends(admin)):
    d, f = drive_id(b.drive), file_name(b.file, PRIV)
    if not d and not f:
        raise HTTPException(400, "Add a Drive link or upload the edit.")
    with db() as c:
        project_for(c, i, u)
        c.execute("INSERT INTO versions(project_id,label,drive,file,created) VALUES(?,?,?,?,?)", (i, b.label, d, f, now()))
        c.execute("UPDATE projects SET stage='Review' WHERE id=?", (i,))
    return {"ok": True}


class Note(BaseModel):
    body: str = Field(min_length=1, max_length=2000)
    at: float | None = Field(None, ge=0, le=86400)


@app.post("/api/versions/{i}/notes")
def add_note(i: int, b: Note, u=Depends(user)):
    limit(("note", u["id"]), 120, 3600)
    with db() as c:
        version_for(c, i, u)
        c.execute("INSERT INTO notes(version_id,user_id,body,at,created) VALUES(?,?,?,?,?)", (i, u["id"], b.body, b.at, now()))
    return {"ok": True}


@app.post("/api/versions/{i}/decide")
def decide(i: int, b: Status, u=Depends(user)):
    if b.status not in ("approved", "changes"):
        raise HTTPException(400)
    with db() as c:
        v = version_for(c, i, u)
        if u["admin"]:
            raise HTTPException(403, "Only the client can approve an edit.")
        if c.execute("SELECT MAX(id) FROM versions WHERE project_id=?", (v["project_id"],)).fetchone()[0] != i:
            raise HTTPException(409, "There is a newer edit. Please review that one.")
        if b.status == "changes" and not c.execute("SELECT 1 FROM notes WHERE version_id=? AND user_id=?", (i, u["id"])).fetchone():
            raise HTTPException(400, "Add a note first, so we know what to change.")
        c.execute("UPDATE versions SET status=? WHERE id=?", (b.status, i))
        c.execute("UPDATE projects SET stage=? WHERE id=?", ("Editing" if b.status == "changes" else "Review", v["project_id"]))
    return {"ok": True}


@app.get("/api/versions/{i}/video")
def version_video(i: int, u=Depends(user)):
    with db() as c:
        v = version_for(c, i, u)
    if not v["file"] or not (PRIV / v["file"]).exists():
        raise HTTPException(404)
    return FileResponse(PRIV / v["file"], media_type="video/webm" if v["file"].endswith("webm") else "video/mp4")


# ---------- payments ----------
class Bill(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    rupees: float = Field(gt=0, le=2_000_000)


@app.post("/api/admin/projects/{i}/payments")
def add_payment(i: int, b: Bill, u=Depends(admin)):
    with db() as c:
        project_for(c, i, u)
        c.execute("INSERT INTO payments(project_id,title,paise,created) VALUES(?,?,?,?)", (i, b.title, max(100, round(b.rupees * 100)), now()))
    return {"ok": True}


@app.put("/api/admin/payments/{i}")
def put_payment(i: int, b: Status, _=Depends(admin)):
    if b.status not in ("due", "paid"):
        raise HTTPException(400)
    with db() as c:
        p = c.execute("SELECT * FROM payments WHERE id=?", (i,)).fetchone()
        if not p:
            raise HTTPException(404)
        if p["rzp_payment"]:
            raise HTTPException(409, "Razorpay confirmed this payment, so it can't be changed here.")
        c.execute("UPDATE payments SET status=?,paid=?,method=COALESCE(method,'by hand') WHERE id=?", (b.status, now() if b.status == "paid" else None, i))
        c.execute("UPDATE invites SET paid=? WHERE pay_id=?", (int(b.status == "paid"), i))
    return {"ok": True}


@app.delete("/api/admin/payments/{i}")
def del_payment(i: int, _=Depends(admin)):
    with db() as c:
        if not c.execute("DELETE FROM payments WHERE id=? AND status='due' AND rzp_order IS NULL", (i,)).rowcount:
            raise HTTPException(409, "Only unpaid requests that nobody has opened can be deleted.")
    return {"ok": True}


def payment_for(c, i, u):
    p = c.execute("SELECT * FROM payments WHERE id=?", (i,)).fetchone()
    if not p:
        raise HTTPException(404)
    project_for(c, p["project_id"], u)
    return p


class Ref(BaseModel):
    ref: str = Field(min_length=6, max_length=40, pattern=r"^[\w-]+$")


@app.post("/api/payments/{i}/claim")
def claim(i: int, b: Ref, u=Depends(user)):
    """The client says they paid by UPI. It stays unconfirmed until the studio checks its bank."""
    with db() as c:
        if payment_for(c, i, u)["status"] == "paid":
            raise HTTPException(409, "This is already paid.")
        c.execute("UPDATE payments SET status='claimed',method='UPI',ref=? WHERE id=?", (b.ref, i))
    return {"ok": True}


@app.post("/api/payments/{i}/order")
def order(i: int, u=Depends(user)):
    if not (RZP_ID and RZP_SECRET):
        raise HTTPException(404, "Card payments aren't set up yet.")
    limit(("order", u["id"]), 20, 3600)
    with db() as c:
        p = payment_for(c, i, u)
    if p["status"] == "paid":
        raise HTTPException(409, "This is already paid.")
    oid = p["rzp_order"]
    if not oid:
        try:
            r = httpx.post("https://api.razorpay.com/v1/orders", auth=(RZP_ID, RZP_SECRET), json={"amount": p["paise"], "currency": "INR", "receipt": f"f9-{i}"}, timeout=20)
            r.raise_for_status()
        except httpx.HTTPError:
            raise HTTPException(502, "The payment service didn't answer. Try again.")
        with db() as c:
            c.execute("UPDATE payments SET rzp_order=? WHERE id=? AND rzp_order IS NULL", (r.json()["id"], i))
            oid = c.execute("SELECT rzp_order FROM payments WHERE id=?", (i,)).fetchone()[0]
    return {"order": oid, "amount": p["paise"], "key": RZP_ID, "title": p["title"], "name": u["name"], "email": u["email"] or "", "phone": u["phone"] or ""}


def mark_paid(c, oid, pid):
    c.execute("UPDATE payments SET status='paid',method='Razorpay',rzp_payment=?,ref=?,paid=? WHERE rzp_order=? AND rzp_payment IS NULL", (pid, pid, now(), oid))
    c.execute("UPDATE invites SET paid=1 WHERE pay_id IN (SELECT id FROM payments WHERE rzp_order=? AND status='paid')", (oid,))


class Paid(BaseModel):
    razorpay_order_id: str = Field(max_length=60)
    razorpay_payment_id: str = Field(max_length=60)
    razorpay_signature: str = Field(max_length=200)


@app.post("/api/payments/{i}/verify")
def verify_payment(i: int, b: Paid, u=Depends(user)):
    want = hmac.new(RZP_SECRET.encode(), f"{b.razorpay_order_id}|{b.razorpay_payment_id}".encode(), hashlib.sha256).hexdigest()
    with db() as c:
        p = payment_for(c, i, u)
        if not RZP_SECRET or p["rzp_order"] != b.razorpay_order_id or not hmac.compare_digest(want.encode(), b.razorpay_signature.encode()):
            raise HTTPException(400, "We couldn't confirm that payment.")
        mark_paid(c, b.razorpay_order_id, b.razorpay_payment_id)
    return {"ok": True}


@app.post("/api/razorpay/webhook")
async def webhook(req: Request):
    if not RZP_HOOK:
        raise HTTPException(404)
    body = b""
    async for part in req.stream():
        body += part
        if len(body) > 256 << 10:
            raise HTTPException(413)
    want = hmac.new(RZP_HOOK.encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(want.encode(), req.headers.get("x-razorpay-signature", "").encode()):
        raise HTTPException(400)
    d = json.loads(body)
    if d.get("event") in ("payment.captured", "order.paid"):
        p = d["payload"]["payment"]["entity"]
        with db() as c:
            r = c.execute("SELECT paise FROM payments WHERE rzp_order=?", (p.get("order_id"),)).fetchone()
            if r and r[0] == p.get("amount") and p.get("currency") == "INR":
                mark_paid(c, p["order_id"], p["id"])
    return {"ok": True}


class Settings(BaseModel):
    upi: str = Field("", max_length=100)
    prices: dict[str, float] | None = None


def prices(c):
    """Rupees for each kind of invitation. Empty until the studio sets them."""
    r = c.execute("SELECT v FROM settings WHERE k='prices'").fetchone()
    return json.loads(r[0]) if r else {}


@app.put("/api/admin/settings")
def put_settings(b: Settings, _=Depends(admin)):
    if b.upi and not re.fullmatch(r"[\w.\-]{2,60}@[A-Za-z][\w.]{1,30}", b.upi):
        raise HTTPException(400, "A UPI ID looks like name@bank.")
    if any(k not in build.TIERS or not 0 <= v <= 500_000 for k, v in (b.prices or {}).items()):
        raise HTTPException(400, "Check the prices.")
    with db() as c:
        for k, v in [("upi", b.upi)] + ([] if b.prices is None else [("prices", json.dumps({k: v for k, v in b.prices.items() if v}))]):
            c.execute("INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", (k, v))
    return {"ok": True}


# ---------- invitations ----------
class Invite(BaseModel):
    data: dict
    live: bool = True
    user_id: int | None = None
    paid: bool | None = None  # only the studio can set this


def invite_json(d):
    s = json.dumps(d, ensure_ascii=False)
    if len(s) > 20000:
        raise HTTPException(413, "This invitation has too much text.")
    return s


def names_of(d):
    return [str((d.get(k) or {}).get("name") or "")[:40].strip() if isinstance(d.get(k) or {}, dict) else "" for k in "ab"]


def paise_for(c, d):
    return round(prices(c).get(build.TIER.get(str(d.get("theme")), "premium"), 0) * 100)


def invite_for(c, i, u):
    r = c.execute("SELECT * FROM invites WHERE id=?", (i,)).fetchone()
    if not r or not (u["admin"] or r["user_id"] == u["id"]):
        raise HTTPException(404, "That invitation isn't here.")
    return r


def invite_out(c, r):
    r = dict(r)
    r["data"] = json.loads(r["data"])
    r["paid"] = bool(r["paid"])
    r["price"] = paise_for(c, r["data"])
    pay = c.execute("SELECT id,title,paise,status,method,ref,paid FROM payments WHERE id=?", (r.pop("pay_id"),)).fetchone()
    r["pay"] = dict(pay) if pay else None
    return r


@app.get("/api/invites")
def invites(u=Depends(user)):
    q = "SELECT i.id,i.slug,i.data,i.live,i.paid,i.pay_id,i.user_id,u.name AS client,(SELECT COALESCE(SUM(count),0) FROM rsvps r WHERE r.invite_id=i.id AND coming=1) AS coming,(SELECT COUNT(*) FROM rsvps r WHERE r.invite_id=i.id) AS replies FROM invites i JOIN users u ON u.id=i.user_id"
    with db() as c:
        out = rows(c.execute(q + " ORDER BY i.id DESC")) if u["admin"] else rows(c.execute(q + " WHERE i.user_id=? ORDER BY i.id DESC", (u["id"],)))
        return [invite_out(c, r) for r in out]


@app.get("/api/invites/{i}")
def invite(i: int, u=Depends(user)):
    with db() as c:
        r = invite_out(c, invite_for(c, i, u))
        r["rsvps"] = rows(c.execute("SELECT name,count,coming,msg,created FROM rsvps WHERE invite_id=? ORDER BY id DESC", (i,)))
    return r | {"admin": bool(u["admin"])}


@app.post("/api/invites")
def add_invite(b: Invite, u=Depends(user)):
    """Clients start their own drafts. The studio can start one for a client. Either way it stays private until it is paid for."""
    slug = re.sub(r"[^a-z0-9]+", "-", "-".join(names_of(b.data)).lower()).strip("-")[:40]
    slug = f"{slug or 'invite'}-{secrets.token_hex(4)}"
    with db() as c:
        owner = (b.user_id or u["id"]) if u["admin"] else u["id"]
        if not c.execute("SELECT 1 FROM users WHERE id=?", (owner,)).fetchone():
            raise HTTPException(400, "Choose a client.")
        if not u["admin"] and c.execute("SELECT COUNT(*) FROM invites WHERE user_id=? AND paid=0", (owner,)).fetchone()[0] >= 10:
            raise HTTPException(409, "You have 10 unpaid drafts. Delete one to start another.")
        paid = bool(b.paid) if u["admin"] else False
        i = c.execute("INSERT INTO invites(slug,user_id,data,live,created,paid) VALUES(?,?,?,?,?,?)", (slug, owner, invite_json(b.data), int(b.live), now(), int(paid))).lastrowid
    return {"id": i, "slug": slug}


@app.put("/api/invites/{i}")
def put_invite(i: int, b: Invite, u=Depends(user)):
    new = invite_json(b.data)
    with db() as c:
        r = invite_for(c, i, u)
        live, paid = r["live"], r["paid"]
        if u["admin"]:
            live, paid = int(b.live), paid if b.paid is None else int(b.paid)
        else:
            old = json.loads(r["data"])
            if paid and names_of(old) != names_of(b.data):
                raise HTTPException(409, "The names are fixed after payment. Message us and we'll correct a spelling.")
            pay = c.execute("SELECT * FROM payments WHERE id=?", (r["pay_id"],)).fetchone()
            settled = paid or (pay and (pay["status"] != "due" or pay["rzp_order"]))
            if settled and paise_for(c, b.data) > paise_for(c, old):
                raise HTTPException(409, "That theme costs more than the one you paid for. Message us to upgrade.")
            if pay and not settled:
                c.execute("UPDATE payments SET paise=? WHERE id=?", (paise_for(c, b.data) or pay["paise"], pay["id"]))
        c.execute("UPDATE invites SET data=?,live=?,paid=? WHERE id=?", (new, live, paid, i))
    return {"id": i, "slug": r["slug"], "paid": bool(paid)}


@app.post("/api/invites/{i}/order")
def order_invite(i: int, u=Depends(user)):
    """Creates the payment request that unlocks this invitation."""
    with db() as c:
        r = invite_for(c, i, u)
        if r["paid"]:
            raise HTTPException(409, "This invitation is already unlocked.")
        d = json.loads(r["data"])
        price = paise_for(c, d)
        if not price:
            raise HTTPException(409, "Ask us for the price on WhatsApp and we'll unlock it for you.")
        if not r["pay_id"] or not c.execute("SELECT 1 FROM payments WHERE id=?", (r["pay_id"],)).fetchone():
            title = "Invitation: " + (" & ".join(filter(None, names_of(d))) or "yours")
            p = c.execute("INSERT INTO projects(user_id,title,service,stage,due,created) VALUES(?,?,'invitations','Received','',?)", (r["user_id"], title, now())).lastrowid
            pay = c.execute("INSERT INTO payments(project_id,title,paise,created) VALUES(?,?,?,?)", (p, title, price, now())).lastrowid
            if not c.execute("UPDATE invites SET pay_id=? WHERE id=? AND COALESCE(pay_id,0)=?", (pay, i, r["pay_id"] or 0)).rowcount:
                raise HTTPException(409, "Reload the page and try again.")
        return invite_out(c, invite_for(c, i, u))["pay"]


@app.delete("/api/invites/{i}")
def del_invite(i: int, u=Depends(user)):
    with db() as c:
        r = invite_for(c, i, u)
        if not u["admin"] and (r["paid"] or r["pay_id"]):
            raise HTTPException(409, "Message us to remove an invitation you've ordered.")
        c.execute("DELETE FROM invites WHERE id=?", (i,))
    return {"ok": True}


def live_invite(c, slug):
    r = c.execute("SELECT * FROM invites WHERE slug=? AND live=1 AND paid=1", (slug,)).fetchone()
    if not r:
        raise HTTPException(404)
    return r


@app.get("/api/invites/public/{slug}")
def public_invite(slug: str, req: Request):
    """Guests get an unlocked invitation. Its owner and the studio can also see a draft, marked as a preview."""
    try:
        u = user(req)
    except HTTPException:
        u = None
    with db() as c:
        r = c.execute("SELECT * FROM invites WHERE slug=?", (slug,)).fetchone()
        mine = bool(r and u and (u["admin"] or u["id"] == r["user_id"]))
        if not r or not (mine or (r["live"] and r["paid"])):
            raise HTTPException(404)
        return {"data": json.loads(r["data"]), "preview": not r["paid"], "owner": mine}


class Rsvp(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    count: int = Field(1, ge=1, le=50)
    coming: bool = True
    msg: str = Field("", max_length=300)


@app.post("/api/invites/public/{slug}/rsvp")
def rsvp(slug: str, b: Rsvp, req: Request):
    limit(("rsvp", ip(req)), 20, 3600)
    with db() as c:
        i = live_invite(c, slug)["id"]
        if c.execute("SELECT COUNT(*) FROM rsvps WHERE invite_id=?", (i,)).fetchone()[0] >= 5000:
            raise HTTPException(429)
        c.execute("INSERT INTO rsvps(invite_id,name,count,coming,msg,created) VALUES(?,?,?,?,?,?)", (i, b.name, b.count, int(b.coming), b.msg, now()))
    return {"ok": True}


@app.get("/i/{slug}")
def invite_page(slug: str):
    import html
    page = (ROOT / "invite.html").read_text()
    try:
        with db() as c:
            d = json.loads(live_invite(c, slug)["data"])
        t = html.escape(" & ".join(str(n)[:40] for n in ((d.get("a") or {}).get("name"), (d.get("b") or {}).get("name")) if n) + ": you're invited")
        page = page.replace("You're invited", t)  # so the WhatsApp preview shows the couple's names
    except HTTPException:
        return HTMLResponse(page, 404, headers={"Cache-Control": "no-cache"})  # the page still shows a draft to its owner
    return HTMLResponse(page, headers={"Cache-Control": "no-cache"})


# ---------- pages ----------
@app.get("/healthz")
def health():  # does not touch the database, so a free one can sleep
    return {"ok": True}


@app.get("/client")
@app.get("/admin")
def portal():
    return FileResponse(ROOT / "portal/dist/index.html", headers={"Cache-Control": "no-cache"})


for d in ("css", "js", "img", "fonts", "media", "blog"):
    app.mount("/" + d, StaticFiles(directory=ROOT / d, html=d == "blog"), name=d)
app.mount("/portal", StaticFiles(directory=ROOT / "portal/dist", check_dir=False), name="portal")


@app.get("/uploads/{name}")
def uploaded(name: str):
    m = re.fullmatch(r"[0-9a-f]{24}\.(jpg|png|mp4|webm)", name)
    if not m:
        raise HTTPException(404)
    f = PUB / name
    if not f.exists() and DB_URL:  # the server restarted: bring the picture back from the database
        with db() as c:
            r = c.execute("SELECT data FROM pictures WHERE name=?", (name,)).fetchone()
        if r:
            t = f.with_suffix("." + secrets.token_hex(4))
            t.write_bytes(r[0])
            t.replace(f)
    if not f.exists():
        raise HTTPException(404)
    return FileResponse(f, media_type={"jpg": "image/jpeg", "png": "image/png", "mp4": "video/mp4", "webm": "video/webm"}[m[1]], headers={"Cache-Control": "public, max-age=31536000, immutable"})


@app.get("/{name:path}")
def page(name: str):
    name = name or "index.html"
    if re.fullmatch(r"[a-z0-9-]+\.(html|xml|txt)", name):
        for base in (PAGES, ROOT):
            if (base / name).is_file():
                return FileResponse(base / name, headers={"Cache-Control": "no-cache"})
    if name.startswith("api/"):
        raise HTTPException(404, "Not found")
    return FileResponse(PAGES / "404.html", 404)

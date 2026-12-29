"""Run: python3 -m pytest app/test_app.py"""
import hashlib, hmac, io, json, os, tempfile
os.environ.update(DATA_DIR=tempfile.mkdtemp(), ADMIN_EMAIL="studio@example.com", ADMIN_PASSWORD="a-long-test-password", SITE_URL="http://testserver", RAZORPAY_KEY_ID="rzp_test_x", RAZORPAY_KEY_SECRET="s3cret", RAZORPAY_WEBHOOK_SECRET="hook", GOOGLE_CLIENT_ID="gid")
import pytest
PG = bool(os.environ.get("DATABASE_URL"))  # also run with DATABASE_URL set to an empty test database
os.environ["PUBLIC_URL"] = "https://public.example"
from fastapi.testclient import TestClient
from PIL import Image
from app import main as m

H = {"X-F9": "1"}


@pytest.fixture(scope="module")
def base():
    with TestClient(m.app) as c:
        yield c


@pytest.fixture(autouse=True)
def fresh():
    m._hits.clear()


def person(**kw):
    c = TestClient(m.app, headers=H)
    if kw:
        r = c.post("/api/join", json={"password": "password1", **kw})
        assert r.status_code == 200, r.text
        c.id = r.json()["id"]
    return c


@pytest.fixture(scope="module")
def admin(base):
    c = person()
    assert c.post("/api/login", json={"login": "Studio@Example.com", "password": "a-long-test-password"}).json()["admin"]
    return c


def test_accounts(base):
    a = person(name="A", phone="98765 43210")
    assert a.get("/api/me").json()["phone"] == "+919876543210"
    assert "admin" in a.get("/api/me").json() and not a.get("/api/me").json()["admin"]
    assert person().post("/api/login", json={"login": "09876543210", "password": "password1"}).status_code == 200
    assert person().post("/api/login", json={"login": "09876543210", "password": "wrong"}).status_code == 401
    assert person().post("/api/join", json={"name": "B", "phone": "+91 9876543210", "password": "password1"}).status_code == 409
    assert person().post("/api/join", json={"name": "B", "password": "password1"}).status_code == 400
    a.post("/api/logout")
    assert a.get("/api/me").status_code == 401


def test_login_limit(base):
    c = person()
    codes = [c.post("/api/login", json={"login": "x@y.zz", "password": "n"}).status_code for _ in range(10)]
    assert codes[0] == 401 and codes[-1] == 429


def test_other_sites_cannot_act(base):
    a = person(name="C", email="c@example.com")
    assert TestClient(m.app, cookies=a.cookies).post("/api/logout").status_code == 403
    assert a.post("/api/logout", headers={"Origin": "https://evil.example"}).status_code == 403


def test_admin_only(base):
    a = person(name="D", email="d@example.com")
    for method, path in [("get", "works"), ("get", "clients"), ("get", "enquiries"), ("post", "works"), ("post", "clients"), ("post", "projects"), ("put", "settings"), ("delete", "works/1"), ("put", "payments/1"), ("post", "clients/1/reset")]:
        for who, code in ((a, 403), (person(), 401)):
            assert who.request(method, "/api/admin/" + path, json=None if method in ("get", "delete") else {}).status_code == code, path
    assert a.post("/api/upload/video", files={"file": ("a.mp4", b"0000ftyp0000")}).status_code == 403


def test_project_flow(base, admin):
    a, b = person(name="E", email="e@example.com"), person(name="F", email="f@example.com")
    pid = admin.post("/api/admin/projects", json={"user_id": a.id, "title": "Film"}).json()["id"]
    up = admin.post("/api/upload/video", files={"file": ("x.mp4", b"\0\0\0\x18ftypmp42" + b"v" * 5000)}, data={"private": "true"})
    if PG:
        assert up.status_code == 400
        first = {"label": "Edit 1", "drive": "1zyxwvutsrqponmlkjihgfedcba"}
    else:
        assert base.get("/uploads/" + up.json()["file"]).status_code == 404
        first = {"label": "Edit 1", "file": up.json()["file"]}
    assert admin.post(f"/api/admin/projects/{pid}/versions", json=first).status_code == 200
    p = a.get(f"/api/projects/{pid}").json()
    v = p["versions"][0]["id"]
    assert p["stage"] == "Review"
    if not PG:
        assert len(a.get(f"/api/versions/{v}/video").content) == 5012
        assert a.get(f"/api/versions/{v}/video", headers={"Range": "bytes=0-9"}).status_code == 206
    for path in (f"/api/projects/{pid}", f"/api/versions/{v}/video"):
        assert b.get(path).status_code == 404 and person().get(path).status_code == 401
    assert b.get("/api/projects").json() == []
    assert b.post(f"/api/versions/{v}/notes", json={"body": "hi"}).status_code == 404
    assert b.post(f"/api/versions/{v}/decide", json={"status": "approved"}).status_code == 404
    assert admin.post(f"/api/versions/{v}/decide", json={"status": "approved"}).status_code == 403
    assert a.post(f"/api/versions/{v}/decide", json={"status": "changes"}).status_code == 400
    assert a.post(f"/api/versions/{v}/notes", json={"body": "Trim this", "at": 12.5}).status_code == 200
    assert a.post(f"/api/versions/{v}/decide", json={"status": "changes"}).status_code == 200
    admin.post(f"/api/admin/projects/{pid}/versions", json={"label": "Edit 2", "drive": "https://drive.google.com/file/d/1abcdefghijklmnopqrstuvwxyz/view"})
    assert a.post(f"/api/versions/{v}/decide", json={"status": "approved"}).status_code == 409
    v2 = a.get(f"/api/projects/{pid}").json()["versions"][0]
    assert v2["drive"] == "1abcdefghijklmnopqrstuvwxyz"
    assert a.post(f"/api/versions/{v2['id']}/decide", json={"status": "approved"}).status_code == 200


def test_payments(base, admin, monkeypatch):
    a, b = person(name="G", email="g@example.com"), person(name="H", email="h@example.com")
    pid = admin.post("/api/admin/projects", json={"user_id": a.id, "title": "Reel"}).json()["id"]
    for t in ("One", "Two", "Three"):
        assert admin.post(f"/api/admin/projects/{pid}/payments", json={"title": t, "rupees": 1500.5}).status_code == 200
    three, two, one = [x["id"] for x in a.get(f"/api/projects/{pid}").json()["payments"]]
    n = iter(["order_1", "order_2"])

    class R:
        raise_for_status = lambda s: None
        json = lambda s: {"id": next(n)}
    monkeypatch.setattr(m.httpx, "post", lambda *a, **k: R())
    assert b.post(f"/api/payments/{one}/order").status_code == 404
    o = a.post(f"/api/payments/{one}/order").json()
    assert o["amount"] == 150050 and "s3cret" not in json.dumps(o)
    assert a.post(f"/api/payments/{one}/order").json()["order"] == "order_1"
    a.post(f"/api/payments/{two}/order")
    sig = lambda oid: hmac.new(b"s3cret", f"{oid}|pay_1".encode(), hashlib.sha256).hexdigest()
    body = lambda oid, s: {"razorpay_order_id": oid, "razorpay_payment_id": "pay_1", "razorpay_signature": s}
    assert a.post(f"/api/payments/{one}/verify", json=body("order_1", "0" * 64)).status_code == 400
    assert a.post(f"/api/payments/{two}/verify", json=body("order_1", sig("order_1"))).status_code == 400
    assert a.post(f"/api/payments/{one}/verify", json=body("order_1", sig("order_1"))).status_code == 200
    hook = lambda amt, key=b"hook": (lambda d: base.post("/api/razorpay/webhook", content=d, headers={"X-Razorpay-Signature": hmac.new(key, d, hashlib.sha256).hexdigest()}).status_code)(json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_2", "order_id": "order_2", "amount": amt, "currency": "INR"}}}}).encode())
    status = lambda i: {x["id"]: x["status"] for x in a.get(f"/api/projects/{pid}").json()["payments"]}[i]
    assert hook(150050, b"bad") == 400 and hook(100) == 200 and status(two) == "due"
    assert hook(150050) == 200 and status(two) == "paid" and status(one) == "paid"
    assert admin.put(f"/api/admin/payments/{two}", json={"status": "due"}).status_code == 409
    assert a.post(f"/api/payments/{three}/claim", json={"ref": "123456789012"}).status_code == 200 and status(three) == "claimed"
    assert admin.delete(f"/api/admin/projects/{pid}").status_code == 409


def test_google(base, monkeypatch):
    old = person(name="Squatter", email="owner@example.com", phone="9811111111")
    info = {"sub": "g1", "email": "owner@example.com", "email_verified": True, "name": "Owner"}
    monkeypatch.setattr(m, "verify", lambda k, t: {**info, "nonce": t})
    c = person()
    assert c.post("/api/login/google", json={"token": "guess"}).status_code == 401
    n = c.get("/api/nonce").json()["nonce"]
    assert c.post("/api/login/google", json={"token": n}).status_code == 200
    assert old.get("/api/me").status_code == 401  # whoever set the unproven password is out
    assert person().post("/api/login", json={"login": "owner@example.com", "password": "password1"}).status_code == 401
    info.update(sub="g2", email="studio@example.com", email_verified=False)
    c = person()
    assert not c.post("/api/login/google", json={"token": c.get("/api/nonce").json()["nonce"]}).json()["admin"]
    monkeypatch.undo()
    assert person().post("/api/login/google", json={"token": "abc"}).status_code == 401
    assert person().post("/api/login/apple", json={"token": "abc"}).status_code == 404


def test_reset(base, admin):
    r = admin.post("/api/admin/clients", json={"name": "I", "phone": "9822222222"}).json()
    t = r["link"].split("reset=")[1]
    assert person().post("/api/reset", json={"token": t, "password": "new-password"}).status_code == 200
    assert person().post("/api/reset", json={"token": t, "password": "new-password"}).status_code == 400


def test_profile(base):
    a = person(name="J", email="j@example.com")
    assert a.put("/api/me", json={"name": "J", "email": "j2@example.com"}).status_code == 400
    assert a.put("/api/me", json={"name": "J", "email": "j2@example.com", "current": "password1"}).status_code == 200


def png(**k):
    b = io.BytesIO(); Image.new("RGB", (900, 500), "#ff8800").save(b, "PNG", **k); return b.getvalue()


def test_works_and_uploads(base, admin):
    u = admin.post("/api/upload/image", files={"file": ("a.png", png())}).json()["url"]
    assert admin.post("/api/upload/image", files={"file": ("a.png", b"<svg onload=alert(1)>")}).status_code == 400
    assert admin.post("/api/upload/video", files={"file": ("a.mp4", b"<html>not a video</html>")}).status_code == 400
    w = {"title": "New <script>alert(1)</script>", "cat": "music", "drive": "1abcdefghijklmnopqrstuvwxyz", "thumb": u}
    i = admin.post("/api/admin/works", json=w).json()["id"]
    page = base.get("/music.html").text
    if PG:  # a restart empties the server's own folder
        (m.PUB / u.split("/")[-1]).unlink()
    assert "New &lt;script&gt;" in page and "<script>alert" not in page and base.get(u).status_code == 200
    assert admin.post("/api/admin/works", json={**w, "thumb": "/uploads/../../etc/passwd"}).status_code == 400
    assert admin.put(f"/api/admin/works/{i}", json={**w, "hidden": True}).status_code == 200
    assert "New &lt;script" not in base.get("/music.html").text
    assert admin.delete(f"/api/admin/works/{i}").status_code == 200 and base.get(u).status_code == 404


def test_private_paths(base):
    for p in ("/app/main.py", "/var/f9art.db", "/.git/config", "/data/drive.json", "/css/../app/main.py", "/css/%2e%2e/app/main.py", "/uploads/..%2ff9art.db", "/f9art.db", "/docker-compose.yml", "/render.yaml", "/.env"):
        assert base.get(p).status_code == 404, p
    for p in ("/", "/weddings.html", "/admin", "/client", "/blog/", "/css/site.css", "/sitemap.xml", "/invite.html", "/make-invite.html", "/about.html", "/privacy.html", "/healthz", "/api/works"):
        assert base.get(p).status_code == 200, p


@pytest.fixture
def post(base, admin, monkeypatch):
    """Catches emails instead of sending them."""
    out = []
    monkeypatch.setattr(m, "post_mail", lambda url, key, to, subject, text, body: out.append((to, subject, text)) or True)
    assert admin.put("/api/admin/settings", json={"mail_url": "https://evil.example/exec"}).status_code == 400
    assert admin.put("/api/admin/settings", json={"mail_url": "https://script.google.com/macros/s/" + "A" * 40 + "/exec"}).status_code == 200
    yield out
    admin.put("/api/admin/settings", json={"mail_url": "", "prices": {}})


def code_in(out):
    return out[-1][1][:6]


def test_codes(base, admin, post):
    assert base.get("/api/config").json()["mail"] is True
    assert base.post("/api/join", json={"name": "P", "email": "p@example.com", "password": "password1"}, headers=H).status_code == 409  # prove it first
    assert person().post("/api/code", json={"to": "P@example.com"}).json() == {"ok": True}
    code, bad = code_in(post), "000000" if code_in(post) != "000000" else "111111"
    assert post[-1][0] == "p@example.com" and code.isdigit()
    a = person()
    assert a.post("/api/code/verify", json={"to": "p@example.com", "code": bad}).status_code == 401
    r = a.post("/api/code/verify", json={"to": "p@example.com", "code": code, "name": "Pari", "password": "password1"}).json()
    assert r["name"] == "Pari" and r["email_ok"] and not r["admin"]
    assert person().post("/api/code/verify", json={"to": "p@example.com", "code": code}).status_code == 401  # works once
    assert person().post("/api/login", json={"login": "p@example.com", "password": "password1"}).status_code == 200
    # forgot password: the code sets a new one and signs out every other device
    m._hits.clear(); person().post("/api/code", json={"to": "p@example.com"})
    assert person().post("/api/code/verify", json={"to": "p@example.com", "code": code_in(post), "password": "password2"}).status_code == 200
    assert a.get("/api/me").status_code == 401
    assert person().post("/api/login", json={"login": "p@example.com", "password": "password1"}).status_code == 401
    # five wrong tries end a code
    m._hits.clear(); person().post("/api/code", json={"to": "p@example.com"}); code = code_in(post); bad = "000000" if code != "000000" else "111111"
    for _ in range(5):
        person().post("/api/code/verify", json={"to": "p@example.com", "code": bad})
    assert person().post("/api/code/verify", json={"to": "p@example.com", "code": code}).status_code == 401
    assert person().post("/api/code", json={"to": "p@example.com"}).status_code == 429  # not twice in a row
    assert person().post("/api/code", json={"to": "98111 22334"}).status_code == 400  # codes go by email only


def test_codes_and_unproven_accounts(base, admin, post):
    # someone signed up earlier with an address they never proved
    admin.put("/api/admin/settings", json={"mail_url": ""}); squat = person(name="S", email="real@example.com", phone="+447700900999")
    admin.put("/api/admin/settings", json={"mail_url": "https://script.google.com/macros/s/" + "A" * 40 + "/exec"})
    person().post("/api/code", json={"to": "real@example.com"})
    r = person().post("/api/code/verify", json={"to": "real@example.com", "code": code_in(post)}).json()
    assert r["cleared"] and not r["phone"] and squat.get("/api/me").status_code == 401
    # the studio's own address has to be confirmed before a code can open it
    person().post("/api/code", json={"to": "studio@example.com"}); code = code_in(post)
    assert person().post("/api/code/verify", json={"to": "studio@example.com", "code": code}).status_code == 409
    m._hits.clear(); assert admin.post("/api/me/code").status_code == 200
    assert person().post("/api/code/verify", json={"to": "studio@example.com", "code": code_in(post)}).status_code == 401  # a confirming code can't sign in
    assert admin.post("/api/me/confirm", json={"code": code_in(post)}).json()["email_ok"]
    m._hits.clear(); person().post("/api/code", json={"to": "studio@example.com"})
    assert person().post("/api/code/verify", json={"to": "studio@example.com", "code": code_in(post)}).json()["admin"]


def test_order_emails(base, admin, post):
    u = admin.post("/api/admin/clients", json={"name": "Kavya", "email": "kavya@example.com"}).json()
    a = person(); a.post("/api/code", json={"to": "kavya@example.com"}); a.post("/api/code/verify", json={"to": "kavya@example.com", "code": code_in(post)})
    admin.put("/api/admin/settings", json={"prices": {"classic": 500}})
    r = a.post("/api/invites", json={"data": {"a": {"name": "Kavya"}, "b": {"name": "Dev"}, "theme": "mahal"}}).json()
    pay = a.post(f"/api/invites/{r['id']}/order").json(); post.clear()
    a.post(f"/api/payments/{pay['id']}/claim", json={"ref": "UPI777888"})
    assert [x[0] for x in post] == ["studio@example.com", "kavya@example.com"] and r["slug"] not in post[1][2]
    post.clear(); admin.put(f"/api/admin/payments/{pay['id']}", json={"status": "paid"})
    assert post[0][0] == "kavya@example.com" and f"/i/{r['slug']}" in post[0][2] and pay["no"] in post[0][1] and post[1][0] == "studio@example.com"
    assert base.get(f"/api/invites/public/{r['slug']}").status_code == 200
    post.clear(); admin.put(f"/api/admin/payments/{pay['id']}", json={"status": "due"}); admin.put(f"/api/admin/payments/{pay['id']}", json={"status": "paid"})
    assert not post  # told once
    assert next(c for c in admin.get("/api/admin/clients").json() if c["email"] == "kavya@example.com")["email_ok"]


def test_updates_show_at_once(base):
    for p in ("/", "/blog/index.html", "/css/site.css", "/js/site.js"):
        assert base.get(p).headers["cache-control"] == "no-cache", p


def test_invites(base, admin):
    a, b = person(name="K", email="k@example.com"), person(name="L", email="l@example.com")
    d = {"a": {"name": "Aarav\"><script>x"}, "b": {"name": "Meera"}, "theme": "mahal"}
    r = admin.post("/api/invites", json={"data": d, "user_id": a.id, "paid": True}).json()
    assert a.put(f"/api/invites/{r['id']}", json={"data": {**d, "note": "hi"}}).status_code == 200
    assert b.get(f"/api/invites/{r['id']}").status_code == 404 and b.put(f"/api/invites/{r['id']}", json={"data": d}).status_code == 404
    page = base.get(f"/i/{r['slug']}?to=Chacha").text
    assert "Meera: you" in page and "<script>x" not in page
    pub = f"/api/invites/public/{r['slug']}"
    assert base.get(pub).json()["owner"] is False and base.get(pub).json()["preview"] is False
    assert base.post(pub + "/rsvp", json={"name": "N", "count": 4}, headers=H).status_code == 200
    assert a.get("/api/invites").json()[0]["coming"] == 4
    admin.put(f"/api/invites/{r['id']}", json={"data": d, "live": False})
    assert base.get(pub).status_code == 404 and base.get(f"/i/{r['slug']}").status_code == 404
    a.put(f"/api/invites/{r['id']}", json={"data": d, "live": True})
    assert base.get(pub).status_code == 404
    assert a.put(f"/api/invites/{r['id']}", json={"data": {"x": "y" * 30000}}).status_code == 413


def test_invites_unlock_after_payment(base, admin):
    a, b = person(name="M", email="m@example.com"), person(name="N", email="n@example.com")
    d = {"a": {"name": "Rohan"}, "b": {"name": "Isha"}, "theme": "mahal"}
    r = a.post("/api/invites", json={"data": d, "paid": True, "user_id": 1}).json()
    i, pub = f"/api/invites/{r['id']}", f"/api/invites/public/{r['slug']}"
    me = a.get(i).json()
    assert me["paid"] is False and me["user_id"] == a.id  # a client can't unlock it or give it away
    assert a.get(pub).json()["preview"] is True
    assert base.get(pub).status_code == b.get(pub).status_code == 404
    assert base.post(pub + "/rsvp", json={"name": "N"}, headers=H).status_code == 404
    assert "Rohan" not in base.get(f"/i/{r['slug']}").text
    assert a.put(i, json={"data": d, "paid": True}).json()["paid"] is False
    assert a.post(i + "/order").status_code == 409  # no price yet
    assert admin.put("/api/admin/settings", json={"prices": {"classic": -1}}).status_code == 400
    assert admin.put("/api/admin/settings", json={"prices": {"classic": 500, "premium": 1500}}).status_code == 200
    assert base.get("/api/config").json()["prices"] == {"classic": 500, "premium": 1500}
    assert b.post(i + "/order").status_code == 404
    pay = a.post(i + "/order").json()
    assert pay["paise"] == 50000 and a.post(i + "/order").json()["id"] == pay["id"]
    a.put(i, json={"data": {**d, "theme": "resham"}})
    assert a.get(i).json()["pay"]["paise"] == 150000  # the price follows the theme until payment starts
    a.put(i, json={"data": d})
    assert a.post(f"/api/payments/{pay['id']}/claim", json={"ref": "UPI123456"}).status_code == 200
    assert a.get(i).json()["paid"] is False  # saying it's paid is not enough
    assert a.put(i, json={"data": {**d, "theme": "resham"}}).status_code == 409
    admin.put(f"/api/admin/payments/{pay['id']}", json={"status": "paid"})
    assert base.get(pub).json()["preview"] is False and base.get(f"/i/{r['slug']}").status_code == 200
    assert a.put(i, json={"data": {**d, "note": "New hall"}}).status_code == 200
    assert a.put(i, json={"data": {**d, "a": {"name": "Someone Else"}}}).status_code == 409
    assert a.delete(i).status_code == 409 and a.post(i + "/order").status_code == 409
    admin.put(f"/api/admin/payments/{pay['id']}", json={"status": "due"})
    assert base.get(pub).status_code == 404
    c = person(name="O", email="o@example.com")
    assert [c.post("/api/invites", json={"data": d}).status_code for _ in range(11)][-2:] == [200, 409]
    assert set(m.build.TIER.values()) == set(m.build.TIERS)


def test_enquiry(base, admin):
    assert base.post("/api/enquiries", json={"name": "Q", "details": "Reel"}, headers=H).status_code == 200
    assert admin.get("/api/admin/enquiries").json()[0]["name"] == "Q"
    assert base.post("/api/enquiries", content=b"x" * 400_000, headers=H).status_code == 413


def test_public_site_can_only_enquire(base):
    out = {"Origin": "https://public.example", **H}
    r = base.post("/api/enquiries", json={"name": "Z", "details": "hi"}, headers=out)
    assert r.status_code == 200 and r.headers["access-control-allow-origin"] == "https://public.example"
    assert base.options("/api/enquiries", headers=out).status_code == 204
    assert base.post("/api/join", json={"name": "Z", "email": "z@example.com", "password": "password1"}, headers=out).status_code == 403
    r = base.post("/api/enquiries", json={"name": "Z", "details": "hi"}, headers={**out, "Origin": "https://evil.example"})
    assert r.status_code == 403 and "access-control-allow-origin" not in r.headers


def test_settings_twice(admin):
    for upi in ("one@okbank", "two@okbank"):
        assert admin.put("/api/admin/settings", json={"upi": upi}).status_code == 200
    assert admin.get("/api/config").json()["upi"] == "two@okbank"


def test_replaced_media(base, admin):
    pub, png = person(), io.BytesIO()
    Image.new("RGB", (30, 20), "red").save(png, "PNG")
    pic = lambda: admin.post("/api/upload/image", files={"file": ("a.png", png.getvalue())}).json()["url"]
    slots = {x["path"] for g in admin.get("/api/admin/media").json() for x in g["items"]}
    assert {"img/logo.png", "media/works/jungle.mp4", "img/invites/resham.jpg"} <= slots
    assert person(name="Media", email="media@example.com").get("/api/admin/media").status_code == 403
    before, a = pub.get("/img/invites/resham.jpg").content, pic()
    assert admin.put("/api/admin/media", json={"path": "app/main.py", "src": a}).status_code == 404
    assert admin.put("/api/admin/media", json={"path": "img/invites/resham.jpg", "src": "/uploads/../x.jpg"}).status_code == 400
    assert admin.put("/api/admin/media", json={"path": "img/invites/resham.jpg", "src": a}).status_code == 200
    assert pub.get("/img/invites/resham.jpg").content == pub.get(a).content != before
    r = pub.get("/api/media")
    assert r.json()["files"] == {"img/invites/resham.jpg": a} and r.headers["access-control-allow-origin"] == "*"
    clip = admin.post("/api/upload/clip", files={"file": ("c.mp4", b"\0\0\0\x18ftypmp42" + b"v" * 900)}).json()["url"]
    assert admin.post("/api/upload/clip", files={"file": ("c.mp4", b"\0\0\0\x18ftypmp42" + b"v" * (9 << 20))}).status_code == 413
    assert admin.put("/api/admin/media", json={"path": "media/works/jungle.mp4", "src": clip}).status_code == 400  # needs its still picture
    assert admin.put("/api/admin/media", json={"path": "media/works/jungle.mp4", "src": clip, "poster": pic()}).status_code == 200
    assert pub.get("/media/works/jungle.mp4", headers={"Range": "bytes=0-9"}).status_code == 206
    for p in ("img/invites/resham.jpg", "media/works/jungle.mp4"):
        admin.put("/api/admin/media", json={"path": p})
    assert pub.get("/img/invites/resham.jpg").content == before and pub.get(a).status_code == 404 and pub.get("/api/media").json()["files"] == {}


def test_public_site_sees_edits(base, admin):
    w = next(x for x in admin.get("/api/admin/works").json() if x["cat"] == "healthcare")
    admin.put(f"/api/admin/works/{w['id']}", json={**w, "title": "New name", "file": "", "hidden": False})
    assert person().get("/api/media").json()["works"][w["seed"]]["title"] == "New name"
    admin.put(f"/api/admin/works/{w['id']}", json={**w, "file": "", "hidden": True})
    assert person().get("/api/media").json()["works"][w["seed"]] is None
    admin.put(f"/api/admin/works/{w['id']}", json={**w, "file": "", "hidden": False})


def test_letters(base, admin, post):
    """Welcome, thank-you and project emails go to people who confirmed their address, signed by Mohit."""
    person().post("/api/enquiries", json={"name": "Neha Gupta", "contact": "neha@example.com", "service": "Weddings", "details": "A film"})
    got = [x for x in post if x[0] == "neha@example.com"]
    assert len(got) == 1 and "Hi Neha," in str(got) and "Mohit Sharma" in str(got)
    assert m.first("Dr. Anil Sharma") == "Dr. Anil" and m.first("  ") == "there" and "<" not in m.first("<b>x")

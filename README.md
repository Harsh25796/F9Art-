# F9Art portfolio

Portfolio site for Mohit Sharma / F9Art: photo editing, video editing and motion graphics, with live editing demos (look picker and sliders, a gradable video reel, editable GFX and templates).
Plain HTML, CSS and JavaScript. No build step.

## Edit the content

- **Text:** `index.html`. Sections marked `EDIT:` in comments hold placeholder copy.
- **Contact buttons:** the `CONTACT` block at the top of `js/main.js`.
- **Photos:** replace files in `img/` (keep the names, or update the `src` attributes).
- **Videos and work photos:** everything in `media/` is dummy. Replace `hero.mp4` (the top reel, keep it under about 3 MB, no sound), `w1.mp4` to `w8.mp4` (work grid, 16:9), `r1.mp4` to `r4.mp4` (vertical reels, 9:16) and the matching `.jpg` posters (a still frame from each clip). `p1.jpg` to `p6.jpg` are the Photography section. Titles and filter categories are in `index.html` (`data-title`, `data-cat`). Keep each clip small (a few MB at most) so the site stays fast.
- **Colours and fonts:** variables at the top of `css/styles.css`.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy on Render

1. In Render, choose New, then Blueprint, and select this repository.
2. Render reads `render.yaml` and publishes the site as a static site.

## Full site with admin and client login

- `app/` is the Python server, `portal/` is the React admin and client portal (built into `portal/dist`).
- Try it on your computer: `./run-local.sh`, then open http://localhost:8080/admin. Your login is in the `.env` file.
- Titles and pictures for the free static site are in `data/works.json`. After editing, run `python3 tools/build.py`.
- After changing `portal/src`: `cd portal && npm install && npm run build`.
- Tests: `pip install pytest && python3 -m pytest app/test_app.py`.
- Invitation maker without the server: `/make-invite.html`. Themes are in `js/invite-art.js`.

## Hosting the full site on a Hostinger VPS

1. Buy a VPS (KVM 1 is enough) and choose the Docker template.
2. In hPanel open VPS > Manage > Docker Manager > Compose, and paste `docker-compose.yml`.
3. Set `DOMAIN` (your domain, or the free `srv….hstgr.cloud` name), `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then deploy.
4. Open `https://DOMAIN/admin`. Videos, clients and payments are kept in the `data` volume; back it up.

## Hosting admin and client login for free (Render + Neon)

- The public site stays on Render's free static hosting. The Python server runs as a second, free Render web service.
- Data and pictures are kept in a free Neon Postgres database, because a free Render server loses its own files when it sleeps.
- Render web service: build `pip install -r app/requirements.txt`, start `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/healthz`.
- Its environment: `DATABASE_URL` (from Neon), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PUBLIC_URL` (the static site) and, for the "Publish changes" button, `PUBLIC_DEPLOY_HOOK` (the static site's deploy hook).
- Static site: build command `python3 tools/build.py`, environment `APP_URL` = the web service's address.
- Limits: the server sleeps after 15 quiet minutes and takes about a minute to wake. Videos must be Google Drive links.

Premium invitation themes (satin, velvet, stepwell, auto ride, pop-up book) are drawn in `js/invite-rich.js`.

## Invitations: selling and sending

- Themes: `js/invite-art.js` (classic), `js/invite-rich.js` and `js/invite-more.js` (premium, 3D pop-ups, envelopes). The gallery list and price tier of each theme are in `INVITES` in `tools/build.py`.
- Set prices in Admin, Settings. A client's draft stays private until its payment is marked as paid, or you unlock it in Admin, Invitations.
- Make an MP4 of any unlocked invitation: `python3 tools/make_video.py "<link>" name.mp4`.

## Blog

Each post is one file in `data/blog/`: a line of details (title, description, date, category), then the text. Its picture is `img/blog/<same name>.jpg`. Run `python3 tools/build.py` to rebuild.

## Sign-in and order messages

Admin, Settings, "Sign-in and messages" switches these on: email codes and order emails (through your own Gmail with a small Apps Script) and Google. Without them, people sign in with a password. When a payment is marked as paid, or Razorpay confirms it, the invitation link opens and the client and the studio each get one email.

## Replacing pictures and clips
Admin, "Pictures and clips": every ring clip, page-top clip, logo, invitation tile and blog thumbnail has a Replace button. Admin, "Videos": "Replace or edit" on every video. Changes are kept in the database. The studio site serves them straight away, and the public site reads them from `/api/media`, so no rebuild is needed. The ring order is `RING` in `tools/build.py`.

## 3D envelopes
Ordered on `invitations.html`, unlocked by payment (price: "3D card or envelope"). The MP4, GIF and PDF are made in the client's browser by `js/envelope-files.js`; the link is the normal invitation link.

## Emails to clients
Welcome, enquiry thank-you, project started, edit ready, payment request, payment being checked, order confirmed, delivered. All in `app/main.py` under "letters to clients". Each kind has a daily cap, because Gmail allows about 100 emails a day.

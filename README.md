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

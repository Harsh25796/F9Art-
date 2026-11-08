# F9Art portfolio

Portfolio site for Mohit Sharma / F9Art: photo editing, video editing and motion graphics, with live editing demos (look picker and sliders, a gradable video reel, editable GFX and templates).
Plain HTML, CSS and JavaScript. No build step.

## Edit the content

- **Text:** `index.html`. Sections marked `EDIT:` in comments hold placeholder copy.
- **Contact buttons:** the `CONTACT` block at the top of `js/main.js`.
- **Photos:** replace files in `img/` (keep the names, or update the `src` attributes).
- **Colours and fonts:** variables at the top of `css/styles.css`.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy on Render

1. In Render, choose New, then Blueprint, and select this repository.
2. Render reads `render.yaml` and publishes the site as a static site.

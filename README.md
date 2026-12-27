# Huleetoh — Portfolio

A free, static portfolio site published with GitHub Pages at **https://huleetoh.github.io**.

Built with plain HTML, CSS, and vanilla JavaScript. No build step, no frameworks.

## Files

| File | What it does |
| --- | --- |
| `index.html` | All page content: hero, about, projects, skills, experience & education, contact |
| `styles.css` | Styling, dark/light themes, responsive layout |
| `script.js` | Theme toggle, mobile menu, project filters, copy-email button |
| `assets/images/` | Folder for real project photos |

## Preview locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Change the display name

Search `index.html` for `DISPLAY NAME`. There are comments in the header, the hero, and the footer.
Replace `Huleetoh` in those three places (and in the `<title>` tag) if you want your full name shown.

## Add real project photos

Each project card currently shows a hand-drawn SVG illustration. To swap in a photo:

1. Put the image in `assets/images/`, e.g. `assets/images/stirling-engine.jpg`.
   Landscape images around a 5:3 ratio (e.g. 1200×720) look best. Keep files reasonably small (under ~500 KB).
2. In `index.html`, find the card and the `<!-- PHOTO SWAP: ... -->` comment above its `<svg>`.
3. Replace the whole `<svg class="motif" ...> ... </svg>` block with an image tag:

```html
<img src="assets/images/stirling-engine.jpg" alt="Stirling engine build" loading="lazy">
```

Suggested file names (matching the comments):

- `beam-instrumentation.jpg`
- `nuclear-reactor.jpg`
- `stirling-engine.jpg`
- `3d-modeling.jpg`
- `makerspace.jpg`
- `home-repairs.jpg`

## Edit or add a project

Each project is an `<article class="project-card" data-category="...">` inside `#project-grid`.
Edit the title, description, and chips directly. `data-category` must be one of:

- `electrical` — Electrical Engineering
- `makerspace` — 3D Modeling & Makerspace
- `energy` — Energy & Thermal
- `home` — Home & Hands-On

To add a project, copy an existing `<article>` block, paste it, and change its content and category.

## Update contact links

Search `index.html` for `jcr.engineer@gmail.com`, `linkedin.com/in/realiablereputation`, or `github.com/huleetoh`.
If you change the email, also update `data-email` on the copy button (`id="copy-email"`).

## Change colors

Theme colors are CSS custom properties at the top of `styles.css` (`--copper`, `--cyan`, `--bg`, etc.),
defined separately for the dark and light themes.

## Publish changes

```bash
git add .
git commit -m "Update portfolio"
git push origin main
```

GitHub Pages redeploys automatically from the `main` branch root, usually within a minute or two.

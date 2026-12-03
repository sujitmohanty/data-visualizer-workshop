# Kosmos-KI Data Visualizer – Tutorial

A bilingual (German / English) step-by-step tutorial for the **Data Visualizer** model in Kosmos-KI.
It is a static site: plain HTML, CSS and JavaScript, no build step, published with GitHub Pages.

**Live:** https://sujitmohanty.github.io/data-visualizer-workshop/

## Project structure

```
.
├── index.html                  # all tutorial content (DE and EN side by side)
├── assets/
│   ├── css/styles.css          # theme tokens (light/dark), layout, components
│   ├── js/main.js              # language, theme, chapter view, search, copy buttons, image zoom
│   ├── fonts/                  # Inter variable font (self-hosted) + its OFL licence
│   ├── icons/                  # favicons and Apple touch icon
│   ├── video/                  # hero video on the start page (hero.webm)
│   └── img/
│       ├── brand/              # KOSMOS logo
│       └── screenshots/
│           ├── de/             # German screenshots
│           └── en/             # English screenshots (same file names as de/)
├── .editorconfig
├── .gitattributes
└── .gitignore
```

## Preview locally

Open `index.html` directly in a browser, or – to also load the web font, which browsers
block on `file://` – serve the folder:

```sh
python -m http.server 8000
# then open http://localhost:8000
```

## Editing content

- **Both languages live in `index.html`.** Every piece of text exists twice, marked with
  `class="de"` and `class="en"`; the page hides the language that is not selected.
  When you change one, change the other.
- **Chapters** are `<section class="page" id="…">` elements. The sidebar in `index.html`
  lists them; previous/next links, chapter labels and the search index are generated from
  the sidebar and the sections, so a new chapter only needs a section and a sidebar link.
- **Prompt boxes** use `<div class="codebox" data-copy>` with one `<pre class="de">` and one
  `<pre class="en">`; the copy button copies the prompt in the current language.
- **Callouts:** `callout` (note), `callout green` (tip), `callout warn` (warning),
  `callout stop` (danger).

## Adding a screenshot

1. Save the German and English versions under the **same file name**, prefixed with the
   chapter number, in `assets/img/screenshots/de/` and `assets/img/screenshots/en/`
   (e.g. `ch3-refined-chart.png`).
2. Add one figure per language:

   ```html
   <figure class="shot de">
     <img src="assets/img/screenshots/de/ch3-refined-chart.png" alt="…">
     <figcaption>…</figcaption>
   </figure>
   <figure class="shot en">
     <img src="assets/img/screenshots/en/ch3-refined-chart.png" alt="…">
     <figcaption>…</figcaption>
   </figure>
   ```

   For two images side by side, wrap the figures of one language in `<div class="shotrow de">`.

## Publishing

GitHub Pages serves the `main` branch. Work on a feature branch, open a pull request,
and merge it into `main`; the live site updates within a minute or two.

## Credits

- Font: [Inter](https://rsms.me/inter/) by Rasmus Andersson, SIL Open Font License 1.1
  (`assets/fonts/OFL-Inter.txt`).
- KOSMOS logo © Franckh-Kosmos Verlags-GmbH & Co. KG.

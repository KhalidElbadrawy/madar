# Madar (مدار)

Every role in its orbit.

A workshop tool for governance engagements. Each entity privately claims the activities it owns, the room sees where claims conflict or are missing, and the result becomes a traced RACI. Arabic and English, right-to-left supported.

Status: Phase 0 (look and feel on fictional sample data). Nothing is saved yet.

## Run

    npm install
    npm run dev

## Build

    npm run build

The build is one self-contained file, `dist/index.html`, that runs offline. A copy is kept in `docs/index.html` so GitHub Pages can serve it.

## Deploy

Render: `render.yaml` defines a static site that rebuilds on every push to `main`.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/KhalidElbadrawy/madar)

GitHub Pages: the `gh-pages` branch holds the built page.

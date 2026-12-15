# HK & Macau vlog guide

Phone-first trip guide for Hong Kong & Macau (28 Nov – 3 Dec 2026), La Union & Baguio (7–12 Dec) and Taipei (16–20 Dec), served by GitHub Pages from `index.html`.

- Edit content in `src/data.js` (Taipei days have `region: "tw"`, which switches the Phrases tab to Mandarin and the Taipei hotel address via `regions.tw`), layout and behaviour in `src/app.html`.
- Rebuild with `python3 src/build.py` (inlines the data and Leaflet into `index.html`). Each build stamps its Hong Kong date and time, shown as the version next to the refresh button.
- Design mockups: `mockups/index.html`.

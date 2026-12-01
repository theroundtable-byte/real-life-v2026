# Nookworks

Little tools for the spaces you live in: one static site with three pages.

**Live:** https://theroundtable-byte.github.io/real-life-v2026/

| Page | Path | What it does |
|---|---|---|
| Pixel Wallpapers | `/wallpapers/` | Original pixel-art wallpapers exported in the browser at whole-number scales (4K, 1440p, 1080p, ultrawide, phone, native, custom), with macOS / Windows / iPhone / Android preview overlays, OLED filter, Setup Packs, palettes, crop/focal tool and an RSS feed. |
| Soil Mix Calculator | `/soil/` + `/soil-mix/<plant>/` | Pot-volume-based soil recipes for 47 houseplants in 8 base mixes, with pot material and humidity adjustments, ingredient swaps, unit toggle, visual jar, care card and a printable/shareable label. |
| Paint & Light Visualizer | `/paint/` | Linear-RGB light-cast simulation with undertone shift vectors on a layered SVG room (multiply + screen shading), 5 light modes, split compare, whole-home flow, LRV/undertone inspector and custom hex. |

No ads, no accounts, no tracking, no backend. Hosting is GitHub Pages (free).

## Layout

- `site/`: the published site (committed; Pages uploads it as-is).
- `site/assets/`: shared CSS (`site.css`) plus one CSS/JS file per page.
- `site/wallpapers/wallpapers.json` and `masters/*.png`: wallpaper metadata and native pixel canvases.
- `site/soil/plants.json`: plant, mix and ingredient data.
- `tools/`: generators. `make_pixels.py` (art-src → masters + wallpapers.json), `plants_src.py` (→ plants.json), `build.py` (HTML shells, per-plant pages, RSS, sitemap). Page bodies live in `tools/templates/`.
- `art-src/`: the generated source images the pixel masters were made from.

## Rebuild

```bash
python3 tools/make_pixels.py   # only when art or wallpapers_src.json changes (needs Pillow)
python3 tools/plants_src.py    # only when plant data changes
python3 tools/build.py
git add -A && git commit -m "..." && git push   # deploy.yml publishes site/ on push
```

## Adding a wallpaper drop

1. Put the source image in `art-src/<id>.jpg` and add an entry in `tools/wallpapers_src.json` (update `drop` too).
2. Run the three commands above, add a line to the changelog in `tools/templates/wallpapers.html`, then commit and push.

## History

The previous satirical news site (Real Life v2026) and its generator are preserved in the `news-site-archive` tag and branch.

## Drop 002 additions (Nov 30, 2026)
- `tools/wallpapers_src.json`: 46 pieces, each with a `category` (15 categories) and a `drop`. The optional `patch` list holds hand touch-ups applied after quantizing (it was used to remove a badge-like detail on `sunset-coupe`).
- `site/assets/pixelgen.js`: "Make your own". It sends the prompt to the keyless Pollinations.ai Classic endpoint (`image.pollinations.ai/prompt/...&safe=true`) and pixelates the result in the browser: crop, area-average to 320×180 / 180×390 / 430×180 (or half that for "Chunky"), a k-means or fixed palette with no dithering, and stray-pixel cleanup. A local photo upload goes through the same pipeline. Safeguards: an explicit-content blocklist, a brand/character nudge, a 45 s cooldown, and friendly messages for 402/429/503 and Turnstile responses.
- `tools/plant_lookup.py` writes `site/soil/lookup.json`: 650 genera, 120 families and 200 common names, each mapped to a mix archetype. The soil page checks this table first, then the free GBIF species API (CORS-enabled), then falls back to a group picker.

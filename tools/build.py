"""Build the static Nookworks site into site/.
Run order: python3 tools/make_pixels.py (only when art changes), python3 tools/plants_src.py, python3 tools/build.py
Everything produced is committed, so GitHub Pages just uploads site/ with no build step."""
import json, os, math, html, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
BASE = 'https://theroundtable-byte.github.io/real-life-v2026/'
NAME = 'Nookworks'
TODAY = '2026-11-30'
T = lambda n: open(os.path.join(ROOT, 'tools', 'templates', n)).read()
E = html.escape

LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 14 16 4l12 10v14H4z" fill="#2f6b4f"/><rect x="9" y="15" width="6" height="6" fill="#ffd166"/><rect x="9" y="15" width="3" height="3" fill="#f4a261"/><rect x="18" y="17" width="6" height="11" fill="#c96f4a"/><path d="M21 9c3 0 4 2 4 4-3 0-4-2-4-4z" fill="#8fd19e"/></svg>'
NAV = [('', 'Home'), ('wallpapers/', 'Wallpapers'), ('soil/', 'Soil Mix'), ('paint/', 'Paint & Light')]

def page(path, title, desc, body, css=(), js=(), theme='', og='og-home.png', current=None, extra_head=''):
    depth = path.count('/')
    pre = '../' * depth
    nav = ''.join(f'<a href="{pre}{h}"{" aria-current=\"page\"" if h == current else ""}>{E(t)}</a>' for h, t in NAV)
    canon = BASE + path.replace('index.html', '')
    css_links = ''.join(f'<link rel="stylesheet" href="{pre}assets/{c}">' for c in ('site.css', *css))
    js_tags = ''.join(f'<script src="{pre}assets/{j}" defer></script>' for j in js)
    out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{BASE}assets/og/{og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{BASE}assets/og/{og}">
<meta name="theme-color" content="{'#0e0f13' if theme else '#f6f3ee'}">
<link rel="icon" href="{pre}assets/favicon.svg" type="image/svg+xml">
{css_links}{extra_head}
</head>
<body class="{theme}">
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap"><a class="brand" href="{pre}">{LOGO}<span>{NAME}</span></a><nav class="nav" aria-label="Main">{nav}</nav></div></header>
{body}
<footer class="site-foot"><div class="wrap"><span>{NAME}: little tools for the spaces you live in. No ads, no accounts, no tracking.</span><span><a href="{pre}wallpapers/feed.xml">Wallpaper RSS</a> · <a href="{pre}soil-mix/">Soil mix by plant</a> · <a href="{pre}sitemap.xml">Sitemap</a></span></div></footer>
{js_tags}
</body>
</html>
'''
    full = os.path.join(SITE, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w').write(out)
    return canon

# ---------- soil helpers (mirror of soil.js) ----------
def frustum_in3(d, h_ratio=1.0, b_ratio=0.75):
    R = d / 2; r = R * b_ratio; h = d * h_ratio
    return math.pi * h / 3 * (R * R + R * r + r * r)
def quarter(x):
    q = round(x * 4) / 4; w = int(q); f = q - w
    fs = {0: '', 0.25: '¼', 0.5: '½', 0.75: '¾'}[f]
    if q == 0: return '&lt; ¼'
    return (str(w) if w else '') + ((' ' if w else '') + fs if fs else '') or '0'

def jar_svg(parts, ings):
    order = ['bark', 'charcoal', 'pumice', 'perlite', 'grit', 'sphagnum', 'coco', 'peat', 'soil', 'castings']
    tot = sum(parts.values()); y = 246; bands = ''
    for k in sorted(parts, key=order.index):
        hh = 200 * parts[k] / tot; y -= hh
        bands += f'<rect x="18" y="{y:.1f}" width="124" height="{hh + .6:.1f}" fill="{ings[k]["color"]}"/>'
    return f'<svg viewBox="0 0 160 260" role="img" aria-label="Mix layers"><defs><clipPath id="jc"><path d="M24 44h112a8 8 0 0 1 8 8v178a18 18 0 0 1-18 18H34a18 18 0 0 1-18-18V52a8 8 0 0 1 8-8z"/></clipPath></defs><rect x="30" y="20" width="100" height="18" rx="5" fill="#6b7b6f"/><rect x="26" y="34" width="108" height="10" rx="4" fill="#4f5d53"/><g clip-path="url(#jc)"><rect width="160" height="260" fill="#f4f7f5"/>{bands}</g><path d="M24 44h112a8 8 0 0 1 8 8v178a18 18 0 0 1-18 18H34a18 18 0 0 1-18-18V52a8 8 0 0 1 8-8z" fill="none" stroke="#2c3a31" stroke-width="2.5"/><path d="M28 70v120" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/></svg>'

def main():
    urls = []
    wp = json.load(open(os.path.join(SITE, 'wallpapers', 'wallpapers.json')))
    soil = json.load(open(os.path.join(SITE, 'soil', 'plants.json')))
    ings, archs, plants = soil['ingredients'], soil['archetypes'], soil['plants']

    # ---- home
    by = {w['id']: w for w in wp['wallpapers']}
    thumbs = f'<img class="d" src="wallpapers/{by["neon-rain-alley"]["src"]}" alt=""><img class="m" src="wallpapers/{by["pine-lake-morning-mobile"]["src"]}" alt=""><img class="d" src="wallpapers/{by["synth-sunset"]["src"]}" alt="">'
    room = '''<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><polygon points="0,0 400,0 340,30 60,30" fill="#efe9df"/><polygon points="0,0 60,30 60,160 0,200" fill="#4f5d66"/><polygon points="400,0 340,30 340,160 400,200" fill="#d8cdb8"/><rect x="60" y="30" width="280" height="130" fill="#e6dcc8"/><polygon points="60,160 340,160 400,200 0,200" fill="#b78c5f"/><rect x="220" y="50" width="80" height="80" fill="#f3efe7"/><rect x="226" y="56" width="68" height="68" fill="#bcd0de"/><rect x="90" y="110" width="110" height="40" rx="8" fill="#6b7077"/><circle cx="318" cy="138" r="14" fill="#4f7a45"/><rect x="0" y="0" width="200" height="200" fill="#ff9d4d" opacity=".12"/></svg>'''
    body = T('home.html').replace('{{WP_THUMBS}}', thumbs).replace('{{JAR}}', jar_svg(archs['chunky-aroid']['parts'], ings)).replace('{{ROOM}}', room)
    urls.append(page('index.html', f'{NAME}: little tools for the spaces you live in', 'Free pixel-art wallpapers that stay sharp at any size, a houseplant soil mix calculator, and a paint undertone and lighting visualizer. No ads, no accounts.', body, css=('home.css',), og='og-home.png', current=''))

    # ---- wallpapers
    urls.append(page('wallpapers/index.html', f'Pixel Wallpapers: crisp 4K, ultrawide & phone · {NAME}', '46 original pixel-art wallpapers (cars, flowers, animals, food, cities, space, ocean, sports, music, retro gaming, anime-style and more) that stay sharp at 4K, 1440p, ultrawide and phone sizes. Type a prompt to make your own, or pixelate a photo.',
        T('wallpapers.html'), css=('wallpapers.css',), js=('wallpapers.js', 'pixelgen.js'), theme='theme-dark', og='og-wallpapers.png', current='wallpapers/',
        extra_head=f'<link rel="alternate" type="application/rss+xml" title="{NAME} wallpaper drops" href="feed.xml">'))
    # RSS
    items = ''
    pub = datetime.datetime(2026, 11, 30, 12, 0, tzinfo=datetime.timezone.utc).strftime('%a, %d %b %Y %H:%M:%S +0000')
    for w in wp['wallpapers']:
        link = f'{BASE}wallpapers/?id={w["id"]}'
        items += f'''<item><title>{E(w["title"])} ({E(w["aspect"])})</title><link>{E(link)}</link><guid isPermaLink="false">nookworks-wallpaper-{w["id"]}</guid><pubDate>{pub}</pubDate><category>{E(next(d["title"] for d in wp["drops"] if d["id"] == w["drop"]))}</category><category>{E(w["category"])}</category><description>{E(w["note"] + f' Native canvas {w["canvasSize"][0]}x{w["canvasSize"][1]}, {w["paletteCount"]} colors.')}</description><enclosure url="{BASE}wallpapers/{w["src"]}" type="image/png" length="{os.path.getsize(os.path.join(SITE, "wallpapers", w["src"]))}"/></item>\n'''
    rss = f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>{NAME} · Pixel Wallpaper Drops</title><link>{BASE}wallpapers/</link><description>New pixel-art wallpaper drops from {NAME}.</description><language>en-us</language>
<atom:link href="{BASE}wallpapers/feed.xml" rel="self" type="application/rss+xml"/><lastBuildDate>{pub}</lastBuildDate>
{items}</channel></rss>
'''
    open(os.path.join(SITE, 'wallpapers', 'feed.xml'), 'w').write(rss)

    # ---- soil calculator
    links = ''.join(f'<a href="../soil-mix/{p["slug"]}/">{E(p["name"])}</a>' for p in sorted(plants, key=lambda p: p['name']))
    urls.append(page('soil/index.html', f'Houseplant Soil Mix Calculator: exact cups for your pot · {NAME}', 'Turn vague advice like "chunky aroid mix" into exact cups and quarts for your pot size, pot material and home humidity. 47 houseplants, ingredient swaps, a visual mix jar, care tips and a printable recipe label.',
        T('soil.html').replace('{{PLANT_LINKS}}', links), css=('soil.css',), js=('soil.js',), og='og-soil.png', current='soil/'))

    # ---- per-plant SEO pages
    order = ['bark', 'charcoal', 'pumice', 'perlite', 'grit', 'sphagnum', 'coco', 'peat', 'soil', 'castings']
    for p in plants:
        a = archs[p['archetype']]; parts = a['parts']; tot = sum(parts.values())
        keys = sorted(parts, key=order.index)
        rows = ''.join(f'<tr><td><span class="sw" style="background:{ings[k]["color"]}"></span>{E(ings[k]["name"])}</td><td>{parts[k]:g}</td><td>{round(parts[k] / tot * 100)}%</td></tr>' for k in keys)
        pot_rows = ''
        for d in (4, 6, 8, 10):
            v = frustum_in3(d)
            cups = ', '.join(f'{quarter(v * parts[k] / tot / 14.4375)} c {E(ings[k]["short"].lower())}' for k in keys)
            pot_rows += f'<tr><th scope="row">{d}"</th><td>{quarter(v / 14.4375)} cups</td><td>{cups}</td></tr>'
        siblings = [o for o in plants if o['archetype'] == p['archetype'] and o['slug'] != p['slug']]
        sib = ', '.join(f'<a href="../{o["slug"]}/">{E(o["name"])}</a>' for o in siblings) or 'none'
        tips = ''.join(f'<li><strong>{E(ings[k]["name"])}:</strong> {E(ings[k]["tip"])}</li>' for k in keys)
        ld = json.dumps({"@context": "https://schema.org", "@type": "HowTo", "name": f"{p['name']} soil mix", "description": a['blurb'],
            "supply": [{"@type": "HowToSupply", "name": ings[k]['name']} for k in keys],
            "step": [{"@type": "HowToStep", "text": f"Combine {', '.join(f'{parts[k]:g} part{"s" if parts[k] != 1 else ""} {ings[k]["name"].lower()}' for k in keys)}."},
                     {"@type": "HowToStep", "text": "Mix dry, then lightly moisten so the mix is damp but not wet before potting."}]})
        body = f'''<main id="main" class="wrap plant-page">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../../soil/">Soil Mix Calculator</a> › <a href="../">By plant</a> › {E(p["name"])}</nav>
<div class="pp-grid">
<div>
<p class="kicker">{E(p["family"])} · {E(a["name"])}</p>
<h1>{E(p["name"])} soil mix</h1>
<p class="latin">{E(p["latin"])}</p>
<p class="lead">{E(a["blurb"])}</p>
<h2>Base recipe (by volume)</h2>
<table class="tbl"><thead><tr><th>Ingredient</th><th>Parts</th><th>≈ Share</th></tr></thead><tbody>{rows}</tbody></table>
<p><a class="btn primary" href="../../soil/?plant={p["slug"]}">Open in the calculator</a> <span class="muted small">Adjusts for pot material, humidity and what you have on hand.</span></p>
<h2>How much for common pot sizes</h2>
<p class="muted small">Standard pots, filled to the rim (a little extra for settling). Measurements are rounded to the nearest ¼ cup.</p>
<div class="scroll"><table class="tbl"><thead><tr><th>Pot</th><th>Total</th><th>Measure out</th></tr></thead><tbody>{pot_rows}</tbody></table></div>
<h2>Care</h2>
<ul class="care-list"><li><strong>Water:</strong> {E(a["water"])}</li><li><strong>pH:</strong> about {E(a["ph"])}</li><li><strong>Watch for:</strong> {E(a["pests"])}</li>{f'<li><strong>Tip:</strong> {E(p["tip"])}</li>' if p.get("tip") else ''}</ul>
<h2>Buying the ingredients</h2><ul>{tips}</ul>
<p class="note">{E(soil["disclaimer"])}</p>
<p>Same mix works for: {sib}.</p>
</div>
<div class="pp-jar">{jar_svg(parts, ings)}</div>
</div>
</main>'''
        urls.append(page(f'soil-mix/{p["slug"]}/index.html', f'{p["name"]} soil mix recipe ({p["latin"]}) · {NAME}',
            f'{p["name"]} ({p["latin"]}) soil mix: {a["name"].lower()}. ' + ', '.join(f'{parts[k]:g} part {ings[k]["short"].lower()}' for k in keys) + '. Exact cups for 4–10" pots, care and pest tips.',
            body, css=('soil.css', 'plantpage.css'), og='og-soil.png', current='soil/', extra_head=f'<script type="application/ld+json">{ld}</script>'))
    # index of plants
    groups = {}
    for p in plants: groups.setdefault(a_name := archs[p['archetype']]['name'], []).append(p)
    lst = ''.join(f'<section><h2>{E(g)}</h2><ul>' + ''.join(f'<li><a href="{p["slug"]}/">{E(p["name"])}</a> <span class="muted small"><i>{E(p["latin"])}</i></span></li>' for p in ps) + '</ul></section>' for g, ps in groups.items())
    urls.append(page('soil-mix/index.html', f'Soil mix recipes by houseplant · {NAME}', 'Soil mix recipes for 47 popular houseplants, grouped into 8 base mixes: chunky aroid, airy moisture, fern, gritty succulent, fast-draining tropical, everyday, woody/ficus and orchid.',
        f'<main id="main" class="wrap plant-page"><nav class="crumbs" aria-label="Breadcrumb"><a href="../soil/">Soil Mix Calculator</a> › By plant</nav><h1>Soil mix by plant</h1><p class="lead">Pick a plant for its recipe, pot-size measurements and care notes. Or <a href="../soil/">use the calculator</a> for your exact pot.</p><div class="plant-index">{lst}</div></main>',
        css=('soil.css', 'plantpage.css'), og='og-soil.png', current='soil/'))

    # ---- paint
    urls.append(page('paint/index.html', f'Paint Undertone & Room Lighting Visualizer · {NAME}', 'See how paint colors shift under north daylight, afternoon sun, 2700K, 3000K and 4000K bulbs on a shaded room. Compare two colors or two lights side by side, test wall, trim, accent and floor together, and check undertones and LRV.',
        T('paint.html'), css=('paint.css',), js=('paint.js',), og='og-paint.png', current='paint/'))

    # ---- 404, robots, sitemap
    page('404.html', f'Page not found · {NAME}', 'That page does not exist.', f'<main id="main" class="wrap" style="padding:60px 20px"><h1>That page wandered off.</h1><p>The old news site has been retired. Try <a href="{BASE}wallpapers/">Pixel Wallpapers</a>, the <a href="{BASE}soil/">Soil Mix Calculator</a> or the <a href="{BASE}paint/">Paint &amp; Light Visualizer</a>.</p></main>')
    # 404 is served from any depth, so make its asset links absolute
    p404 = os.path.join(SITE, '404.html'); s = open(p404).read().replace('href="assets/', f'href="{BASE}assets/').replace('href="wallpapers/', f'href="{BASE}wallpapers/').replace('href="soil/', f'href="{BASE}soil/').replace('href="paint/', f'href="{BASE}paint/').replace('href="soil-mix/', f'href="{BASE}soil-mix/').replace('href="sitemap.xml', f'href="{BASE}sitemap.xml').replace('class="brand" href=""', f'class="brand" href="{BASE}"').replace('<a href="">Home', f'<a href="{BASE}">Home')
    open(p404, 'w').write(s)
    open(os.path.join(SITE, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
    sm = ''.join(f'<url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls)
    open(os.path.join(SITE, 'sitemap.xml'), 'w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{sm}</urlset>\n')
    open(os.path.join(SITE, '.nojekyll'), 'w').write('')
    open(os.path.join(SITE, 'assets', 'favicon.svg'), 'w').write(LOGO.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))
    print(len(urls), 'pages')

if __name__ == '__main__':
    main()

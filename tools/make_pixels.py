"""Turn the generated source images in art-src/ into true low-res pixel-art masters.

Steps per piece: crop to the master's aspect ratio (focal point fy), area-average
downscale to the native canvas (320x180 desktop, 430x180 ultrawide, 180x390 phone),
reduce to a small fixed palette with no dithering, clean up stray low-contrast
pixels, and for OLED pieces snap near-black to exact #000000.
Writes site/wallpapers/masters/*.png and site/wallpapers/wallpapers.json.
"""
import json, colorsys, os
from collections import Counter
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src')
OUT = os.path.join(ROOT, 'site', 'wallpapers', 'masters')
SIZES = {'desktop': (320, 180), 'ultrawide': (430, 180), 'mobile': (180, 390)}
EXPORTS = {
    'desktop': ['3840x2160', '2560x1440', '1920x1080', '3440x1440'],
    'ultrawide': ['3440x1440', '2560x1080', '5120x2160'],
    'mobile': ['1290x2796', '1440x3120', '1179x2556'],
}

def crop_to(img, w, h, fx=0.5, fy=0.5):
    W, H = img.size
    target = w / h
    if W / H > target:
        nw = round(H * target); x = round((W - nw) * fx); return img.crop((x, 0, x + nw, H))
    nh = round(W / target); y = round((H - nh) * fy); return img.crop((0, y, W, y + nh))

def dist(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5

def cleanup(px, w, h, thresh=70):
    """Replace isolated pixels whose 4 neighbours agree and are close in colour (noise),
    but keep high-contrast singles such as stars and window lights."""
    changed = 0
    src = [[px[x, y] for x in range(w)] for y in range(h)]
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            c = src[y][x]
            n = [src[y-1][x], src[y+1][x], src[y][x-1], src[y][x+1]]
            if c in n: continue
            m, k = Counter(n).most_common(1)[0]
            if k >= 3 and dist(c, m) < thresh:
                px[x, y] = m; changed += 1
    return changed

def family(rgb):
    r, g, b = [v / 255 for v in rgb]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if l < 0.06: return 'black'
    if s < 0.18 or l > 0.93: return 'neutral'
    deg = h * 360
    for lim, name in [(15, 'red'), (40, 'orange'), (65, 'yellow'), (160, 'green'), (195, 'teal'), (250, 'blue'), (290, 'purple'), (335, 'pink'), (361, 'red')]:
        if deg < lim: return name

def main():
    spec = json.load(open(os.path.join(ROOT, 'tools', 'wallpapers_src.json')))
    os.makedirs(OUT, exist_ok=True)
    items = []
    for p in spec['pieces']:
        w, h = SIZES[p['aspect']]
        img = Image.open(os.path.join(SRC, p['id'] + '.jpg')).convert('RGB')
        img = crop_to(img, w, h, p.get('fx', 0.5), p.get('fy', 0.5))
        small = img.resize((w, h), Image.Resampling.BOX)
        q = small.quantize(colors=p['colors'], method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')
        px = q.load()
        if p.get('oled'):
            for y in range(h):
                for x in range(w):
                    c = px[x, y]
                    if max(c) < 34: px[x, y] = (0, 0, 0)
        cleanup(px, w, h)
        cleanup(px, w, h)
        for x, y, hx in p.get('patch', []):  # hand touch-ups, e.g. removing a badge-like detail
            px[x, y] = tuple(int(hx[i:i + 2], 16) for i in (1, 3, 5))
        counts = Counter(q.get_flattened_data() if hasattr(q, 'get_flattened_data') else q.getdata())
        q.save(os.path.join(OUT, p['id'] + '.png'), optimize=True)
        total = w * h
        palette = [{'hex': '#%02x%02x%02x' % c, 'share': round(n / total, 4)} for c, n in counts.most_common()]
        fam = Counter()
        for c, n in counts.items(): fam[family(c)] += n
        fams = [f for f, n in fam.most_common() if n / total > 0.06][:4]
        black = counts.get((0, 0, 0), 0) / total
        items.append({
            'id': p['id'], 'title': p['title'], 'aspect': p['aspect'],
            'isOled': bool(p.get('oled')) and black > 0.5,
            'trueBlackShare': round(black, 3),
            'palette': palette, 'colorFamilies': fams, 'tags': p['tags'],
            'canvasSize': [w, h], 'paletteCount': len(counts),
            'pairId': p.get('pairId'), 'note': p['note'],
            'src': 'masters/%s.png' % p['id'], 'exports': EXPORTS[p['aspect']],
            'drop': p.get('drop', 'drop-001'), 'added': next(x['date'] for x in spec['drops'] if x['id'] == p.get('drop', 'drop-001')), 'category': p['category'],
            'process': 'AI-generated base image, area-averaged down to %dx%d, reduced to %d colors with no dithering, stray pixels cleaned up%s.' % (w, h, len(counts), ', near-blacks snapped to #000000' if p.get('oled') else ''),
        })
        print(p['id'], w, h, len(counts), 'black=%.2f' % black, fams)
    out = {'drop': spec['drop'], 'drops': spec['drops'], 'collections': spec['collections'], 'wallpapers': items}
    json.dump(out, open(os.path.join(ROOT, 'site', 'wallpapers', 'wallpapers.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()

/* Nookworks · Pixel Wallpapers */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); };

const SIZE_LABELS = {
  '1920x1080': '1080p', '2560x1440': '1440p', '3840x2160': '4K', '3440x1440': 'Ultrawide 3440', '2560x1080': 'Ultrawide 2560',
  '5120x2160': 'Ultrawide 5K', '1290x2796': 'iPhone Pro Max', '1440x3120': 'Android QHD+', '1179x2556': 'iPhone Pro', 'native': 'Native'
};
const ALL_SIZES = ['1920x1080', '2560x1440', '3840x2160', '3440x1440', '2560x1080', '1290x2796', '1179x2556', '1440x3120'];
const CUSTOM_PRESETS = [['Foldable (inner)', 2208, 1768], ['iPad Pro 13"', 2064, 2752], ['Steam Deck', 1280, 800], ['Surface / 3:2', 2880, 1920], ['MacBook Air 13"', 2560, 1664]];
const FAMILY_COLORS = { black: '#000000', neutral: '#b9b4ab', red: '#d64545', orange: '#ec8a2f', yellow: '#f2c94c', green: '#3fae5a', teal: '#2bb0a8', blue: '#3d6fd8', purple: '#8a4fd8', pink: '#e45aa6' };
const CATEGORIES = ['Cars', 'Plants & Flowers', 'Animals', 'Food', 'Landscapes', 'Cities', 'Space', 'Ocean', 'Sports', 'Music', 'Retro Tech & Gaming', 'Anime Style', 'TV Style', 'Cozy', 'Minimal & OLED'];

let DATA, BY_ID = {}, IMG = {};
const state = { q: '', device: 'all', oled: false, color: null, mood: null, collection: null };
const dz = { id: null, size: null, mode: 'fill', fx: .5, fy: .5, zoom: 0, overlay: 'none', custom: null };

const loadImg = (w) => IMG[w.id] || (IMG[w.id] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = w.src; }));
const parseSize = (s) => s === 'native' ? null : s.split('x').map(Number);
const pairOf = (w) => w.pairId ? DATA.wallpapers.find(o => o.pairId === w.pairId && o.id !== w.id) : null;

/* ---------- integer-scale geometry ---------- */
function geometry(w, W, H, mode, fx, fy, zoom = 0) {
  const [mw, mh] = w.canvasSize;
  if (mode === 'fit') {
    const k = Math.max(1, Math.floor(Math.min(W / mw, H / mh)));
    return { k, ox: -Math.floor((W - mw * k) / 2), oy: -Math.floor((H - mh * k) / 2), W, H, pad: true };
  }
  const k = Math.max(Math.ceil(W / mw), Math.ceil(H / mh)) + zoom;
  const ex = mw * k - W, ey = mh * k - H;
  return { k, ox: Math.round(ex * fx), oy: Math.round(ey * fy), W, H, pad: false };
}
function padColor(w) { return w.isOled ? '#000000' : edgeColor(w); }
const _edge = {};
function edgeColor(w) { return _edge[w.id] || '#000000'; }
async function computeEdge(w) {
  const img = await loadImg(w); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; const counts = {};
  const add = (i) => { const k = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); counts[k] = (counts[k] || 0) + 1; };
  for (let px = 0; px < c.width; px++) { add(px * 4); add(((c.height - 1) * c.width + px) * 4); }
  for (let py = 0; py < c.height; py++) { add(py * c.width * 4); add((py * c.width + c.width - 1) * 4); }
  // darkest of the two most common edge colours reads best as a letterbox
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
  const lum = (hx) => parseInt(hx.slice(1, 3), 16) * .3 + parseInt(hx.slice(3, 5), 16) * .59 + parseInt(hx.slice(5, 7), 16) * .11;
  _edge[w.id] = top.sort((a, b) => lum(a) - lum(b))[0];
}
async function renderExport(w, W, H, opts) {
  const img = await loadImg(w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const g = geometry(w, W, H, opts.mode, opts.fx, opts.fy, opts.zoom);
  if (g.pad) { await computeEdge(w); x.fillStyle = padColor(w); x.fillRect(0, 0, W, H); }
  x.drawImage(img, -g.ox, -g.oy, w.canvasSize[0] * g.k, w.canvasSize[1] * g.k);
  return c;
}
async function download(w, size, opts = { mode: 'fill', fx: .5, fy: .5, zoom: 0 }) {
  let c, name;
  if (size === 'native') {
    const img = await loadImg(w); c = document.createElement('canvas'); [c.width, c.height] = w.canvasSize; c.getContext('2d').drawImage(img, 0, 0);
    name = `${w.id}-native-${w.canvasSize.join('x')}.png`;
  } else {
    const [W, H] = parseSize(size); c = await renderExport(w, W, H, opts); name = `${w.id}-${W}x${H}.png`;
  }
  c.toBlob((blob) => {
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    toast(`Saved ${name}`);
  }, 'image/png');
}
function describe(w, W, H, mode, zoom) {
  const [mw, mh] = w.canvasSize; const g = geometry(w, W, H, mode, .5, .5, zoom);
  const exact = mw * g.k === W && mh * g.k === H;
  if (exact) return `Exactly ${g.k}× the ${mw}×${mh} canvas. Nothing is cropped or padded.`;
  if (mode === 'fit') {
    const bx = W - mw * g.k, by = H - mh * g.k;
    return `Scaled ${g.k}× (${mw * g.k}×${mh * g.k}), then centered with ${bx ? bx + ' px of side bars' : ''}${bx && by ? ' and ' : ''}${by ? by + ' px of top/bottom bars' : ''} in the art's own edge color.`;
  }
  const cx = mw * g.k - W, cy = mh * g.k - H;
  const pct = Math.round((1 - (W * H) / (mw * g.k * mh * g.k)) * 100);
  return `Scaled ${g.k}× (${mw * g.k}×${mh * g.k}), then trimmed ${cx ? Math.round(cx / g.k) + ' art px across' : ''}${cx && cy ? ' and ' : ''}${cy ? Math.round(cy / g.k) + ' art px down' : ''} (${pct}% of the image). Drag the box below to pick what stays.`;
}

/* ---------- grid ---------- */
function matches(w) {
  if (state.device === 'pack' && !w.pairId) return false;
  if (['desktop', 'ultrawide', 'mobile'].includes(state.device) && w.aspect !== state.device) return false;
  if (state.oled && !w.isOled) return false;
  if (state.color && !w.colorFamilies.includes(state.color)) return false;
  if (state.mood && w.category !== state.mood) return false;
  if (state.collection) { const col = DATA.collections.find(c => c.id === state.collection); if (!col.ids.includes(w.id)) return false; }
  if (state.q) {
    const hay = [w.title, w.aspect, w.category, ...w.tags, ...w.palette.map(p => p.hex), w.isOled ? 'oled black' : ''].join(' ').toLowerCase();
    if (!state.q.toLowerCase().split(/\s+/).every(t => hay.includes(t))) return false;
  }
  return true;
}
function card(w) {
  const [mw, mh] = w.canvasSize;
  const res = w.exports.map(s => SIZE_LABELS[s] || s);
  return h('article', { class: `wp-card wp-${w.aspect}`, 'data-id': w.id },
    h('button', { class: 'wp-open', 'aria-label': `Open ${w.title}`, onclick: () => openDrawer(w.id) },
      h('img', { src: w.src, alt: '', width: mw, height: mh, loading: 'lazy', style: `aspect-ratio:${mw}/${mh}` }),
      h('span', { class: 'wp-badges', 'aria-hidden': 'true' }, res.map(r => h('span', { class: 'badge' }, r)))),
    h('div', { class: 'wp-meta' },
      h('div', {}, h('h3', {}, w.title), h('p', { class: 'muted' }, `${w.category} · ${cap(w.aspect)} · ${w.paletteCount} colors`,
        w.isOled ? h('span', { class: 'tag oled' }, 'True black') : null, w.pairId ? h('span', { class: 'tag' }, 'Setup Pack') : null)),
      h('button', { class: 'btn small quick', title: `Download ${SIZE_LABELS[w.exports[0]]} (${w.exports[0].replace('x', '×')})`, 'aria-label': `Quick download ${w.title} at ${w.exports[0].replace('x', ' by ')}`, onclick: (e) => { e.stopPropagation(); download(w, w.exports[0]); } }, dlIcon(), SIZE_LABELS[w.exports[0]])));
}
function packCard(a) {
  const b = pairOf(a); const d = a.aspect === 'mobile' ? b : a, m = a.aspect === 'mobile' ? a : b;
  return h('article', { class: 'wp-card wp-pack' },
    h('div', { class: 'pack-row' },
      h('button', { class: 'wp-open', 'aria-label': `Open ${d.title}`, onclick: () => openDrawer(d.id) }, h('img', { src: d.src, alt: '', style: 'aspect-ratio:16/9' })),
      h('button', { class: 'wp-open', 'aria-label': `Open ${m.title}`, onclick: () => openDrawer(m.id) }, h('img', { src: m.src, alt: '', style: 'aspect-ratio:180/390' }))),
    h('div', { class: 'wp-meta' },
      h('div', {}, h('h3', {}, d.title + ' Setup Pack'), h('p', { class: 'muted' }, 'Matching desktop + phone scenes')),
      h('button', { class: 'btn small quick', onclick: () => { download(d, d.exports[0]); setTimeout(() => download(m, m.exports[0]), 700); } }, dlIcon(), 'Both')));
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const dlIcon = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', '14'); s.setAttribute('height', '14'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<path d="M8 1v9m0 0L4.5 6.5M8 10l3.5-3.5M2 13h12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="square"/>'; return s; };

function renderGrid() {
  const grid = $('#grid'); grid.replaceChildren();
  let list = DATA.wallpapers.filter(matches);
  if (state.device === 'pack') {
    const seen = new Set(); list = list.filter(w => { if (seen.has(w.pairId)) return false; seen.add(w.pairId); return true; });
    list.forEach(w => grid.append(packCard(w)));
  } else list.forEach(w => grid.append(card(w)));
  $('#count').textContent = `${list.length} ${state.device === 'pack' ? 'setup pack' : 'wallpaper'}${list.length === 1 ? '' : 's'}`;
  $('#empty').hidden = list.length > 0;
  const active = state.q || state.device !== 'all' || state.oled || state.color || state.mood || state.collection;
  $('#clear').hidden = !active;
  $$('.col-card').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === state.collection)));
}

/* ---------- filter bar ---------- */
function buildFilters() {
  $('#q').addEventListener('input', (e) => { state.q = e.target.value.trim(); renderGrid(); });
  $$('#device button').forEach(b => b.addEventListener('click', () => { state.device = b.dataset.v; $$('#device button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderGrid(); }));
  $('#oled').addEventListener('click', (e) => { state.oled = !state.oled; e.currentTarget.setAttribute('aria-pressed', String(state.oled)); renderGrid(); });
  const fams = [...new Set(DATA.wallpapers.flatMap(w => w.colorFamilies))];
  const order = Object.keys(FAMILY_COLORS);
  fams.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const sw = $('#swatches');
  fams.forEach(f => sw.append(h('button', { class: 'swatch', style: `--c:${FAMILY_COLORS[f]}`, 'aria-pressed': 'false', 'aria-label': `${f} tones`, title: `${cap(f)} tones`, onclick: (e) => {
    state.color = state.color === f ? null : f; $$('.swatch').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget && state.color === f))); renderGrid();
  } })));
  const moods = $('#moods');
  CATEGORIES.filter(m => DATA.wallpapers.some(w => w.category === m)).forEach(m => moods.append(h('button', { class: 'chip', 'aria-pressed': 'false', onclick: (e) => {
    state.mood = state.mood === m ? null : m; $$('#moods .chip').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget && state.mood === m))); renderGrid();
  } }, m, h('span', { class: 'n', 'aria-hidden': 'true' }, String(DATA.wallpapers.filter(w => w.category === m).length)))));
  $('#clear').addEventListener('click', clearAll);
  $('#empty-clear').addEventListener('click', clearAll);
}
function clearAll() {
  Object.assign(state, { q: '', device: 'all', oled: false, color: null, mood: null, collection: null });
  $('#q').value = ''; $$('#device button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === 'all')));
  $('#oled').setAttribute('aria-pressed', 'false'); $$('.swatch,#moods .chip').forEach(x => x.setAttribute('aria-pressed', 'false'));
  renderGrid();
}
function buildCollections() {
  const strip = $('#collections');
  DATA.collections.forEach(c => {
    const thumbs = c.ids.slice(0, 3).map(id => BY_ID[id]);
    strip.append(h('button', { class: 'col-card', 'data-id': c.id, 'aria-pressed': 'false', onclick: () => {
      state.collection = state.collection === c.id ? null : c.id; renderGrid();
      $('#gallery').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } },
      h('span', { class: 'col-thumbs', 'aria-hidden': 'true' }, thumbs.map(w => h('img', { src: w.src, alt: '', class: w.aspect }))),
      h('span', { class: 'col-text' }, h('strong', {}, c.title), h('span', { class: 'muted' }, `${c.ids.length} pieces · ${c.blurb}`))));
  });
}

/* ---------- drawer ---------- */
let lastFocus = null;
function defaultSize(w) { return w.exports[0]; }
function openDrawer(id, push = true) {
  const w = BY_ID[id]; if (!w) return;
  lastFocus = document.activeElement;
  Object.assign(dz, { id, size: defaultSize(w), mode: 'fill', fx: .5, fy: .5, zoom: 0, custom: null, overlay: w.aspect === 'mobile' ? 'ios' : 'macos' });
  const d = $('#drawer');
  $('#d-title').textContent = w.title;
  $('#d-sub').textContent = w.generated ? `${cap(w.aspect)} · made by you` : `${w.category} · ${cap(w.aspect)} · ${w.tags.join(' · ')}`;
  // sizes
  const sizes = $('#d-sizes'); sizes.replaceChildren();
  const list = [...w.exports, ...ALL_SIZES.filter(s => !w.exports.includes(s))];
  list.forEach(s => {
    const [W, H] = parseSize(s); const g = geometry(w, W, H, 'fill', .5, .5);
    const exact = w.canvasSize[0] * g.k === W && w.canvasSize[1] * g.k === H;
    sizes.append(h('button', { class: 'size-btn', 'data-size': s, 'aria-pressed': String(s === dz.size), onclick: () => { dz.size = s; dz.custom = null; dz.zoom = 0; autoOverlay(); syncDrawer(); } },
      h('strong', {}, SIZE_LABELS[s] || s), h('span', {}, s.replace('x', '×')), h('em', { class: exact ? 'exact' : '' }, exact ? `${g.k}× exact` : 'crop/fit')));
  });
  sizes.append(h('button', { class: 'size-btn', 'data-size': 'native', 'aria-pressed': 'false', onclick: () => download(w, 'native') },
    h('strong', {}, 'Native'), h('span', {}, w.canvasSize.join('×')), h('em', { class: 'exact' }, '1× master')));
  // palette
  const pal = $('#d-palette'); pal.replaceChildren();
  w.palette.forEach(p => pal.append(h('button', { class: 'hex', style: `--c:${p.hex}`, title: `${Math.round(p.share * 1000) / 10}% of pixels`, 'aria-label': `Copy ${p.hex}`, onclick: () => copyHex(p.hex) }, h('i', { 'aria-hidden': 'true' }), p.hex)));
  // behind the pixels
  $('#d-btp').replaceChildren(
    h('div', {}, h('dt', {}, 'Canvas'), h('dd', {}, `${w.canvasSize[0]}×${w.canvasSize[1]} px`)),
    h('div', {}, h('dt', {}, 'Palette'), h('dd', {}, `${w.paletteCount} colors`)),
    h('div', {}, h('dt', {}, 'True black'), h('dd', {}, w.trueBlackShare > 0 ? `${Math.round(w.trueBlackShare * 100)}% #000000` : 'None')),
    h('div', {}, h('dt', {}, w.generated ? 'Made' : 'Dropped'), h('dd', {}, w.generated ? (w.generated === 'ai' ? 'Just now · AI-generated' : 'Just now · from your photo') : `${(DATA.drops || [DATA.drop]).find(d => d.id === w.drop)?.title || DATA.drop.title} · ${new Date(w.added + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`)));
  $('#d-note').textContent = w.note;
  $('#d-process').textContent = w.process;
  // pack
  const p = pairOf(w); const pack = $('#d-pack');
  pack.hidden = !p;
  if (p) {
    pack.replaceChildren(h('h3', {}, 'Setup Pack'), h('p', { class: 'muted' }, `Matches ${p.title}.`),
      h('div', { class: 'pack-mini' }, h('button', { class: 'wp-open', 'aria-label': `Open ${p.title}`, onclick: () => openDrawer(p.id) }, h('img', { src: p.src, alt: '', class: p.aspect })),
        h('button', { class: 'btn', onclick: () => { download(w, w.exports[0]); setTimeout(() => download(p, p.exports[0]), 700); } }, dlIcon(), 'Download both')));
  }
  d.hidden = false; document.body.classList.add('drawer-open');
  requestAnimationFrame(() => d.classList.add('open'));
  $('#d-close').focus();
  if (push) history.replaceState(null, '', `?id=${id}`);
  syncDrawer();
}
function closeDrawer() {
  const d = $('#drawer'); d.classList.remove('open'); document.body.classList.remove('drawer-open');
  setTimeout(() => { d.hidden = true; }, 200);
  history.replaceState(null, '', location.pathname);
  if (lastFocus) lastFocus.focus();
}
function autoOverlay() {
  const [W, H] = currentWH(); const portrait = H > W;
  if (portrait && ['macos', 'windows'].includes(dz.overlay)) dz.overlay = 'ios';
  if (!portrait && ['ios', 'android'].includes(dz.overlay)) dz.overlay = 'macos';
}
function currentWH() { return dz.custom || parseSize(dz.size); }
async function syncDrawer() {
  const w = BY_ID[dz.id]; if (!w) return;
  const [W, H] = currentWH();
  $$('#d-sizes .size-btn').forEach(b => b.setAttribute('aria-pressed', String(!dz.custom && b.dataset.size === dz.size)));
  $$('#d-overlay button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === dz.overlay)));
  $$('#d-mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === dz.mode)));
  $('#d-target').textContent = `${W}×${H}`;
  $('#d-explain').textContent = describe(w, W, H, dz.mode, dz.zoom);
  const minK = Math.max(Math.ceil(W / w.canvasSize[0]), Math.ceil(H / w.canvasSize[1]));
  $('#d-zoom').textContent = dz.mode === 'fill' ? `${minK + dz.zoom}×` : '—';
  $('#d-zoom-in').disabled = dz.mode !== 'fill' || dz.zoom >= 6;
  $('#d-zoom-out').disabled = dz.mode !== 'fill' || dz.zoom <= 0;
  $('#d-dl').textContent = `Download ${W}×${H} PNG`;
  // preview
  const stage = $('#d-stage');
  const wrapEl = stage.parentElement; const maxW = Math.max(120, wrapEl.clientWidth - 28), maxH = Math.min(window.innerHeight * (innerWidth < 860 ? .7 : .62), 760);
  const sc = Math.min(maxW / W, maxH / H); stage.style.width = Math.round(W * sc) + 'px'; stage.style.height = Math.round(H * sc) + 'px';
  stage.dataset.overlay = dz.overlay;
  const g = geometry(w, W, H, dz.mode, dz.fx, dz.fy, dz.zoom);
  const img = await loadImg(w);
  const pc = $('#d-canvas'); const P = 4; // preview: 4 device px per art px, keeps the grid crisp
  const vw = Math.max(1, Math.round(W / g.k * P)), vh = Math.max(1, Math.round(H / g.k * P));
  pc.width = vw; pc.height = vh;
  const x = pc.getContext('2d'); x.imageSmoothingEnabled = false;
  if (g.pad) { await computeEdge(w); x.fillStyle = padColor(w); x.fillRect(0, 0, vw, vh); }
  x.drawImage(img, -g.ox / g.k * P, -g.oy / g.k * P, w.canvasSize[0] * P, w.canvasSize[1] * P);
  // crop map
  const map = $('#d-map'), box = $('#d-box');
  const cropping = !g.pad && (w.canvasSize[0] * g.k > W || w.canvasSize[1] * g.k > H);
  $('#d-cropper').hidden = false;
  $('#d-map-img').src = w.src;
  { const mW = Math.min(420, map.parentElement.clientWidth), mH = 300; const s2 = Math.min(mW / w.canvasSize[0], mH / w.canvasSize[1]);
    map.style.width = Math.round(w.canvasSize[0] * s2) + 'px'; map.style.height = Math.round(w.canvasSize[1] * s2) + 'px'; }
  if (g.pad) { box.style.cssText = 'left:0;top:0;width:100%;height:100%'; }
  else {
    const bw = W / g.k / w.canvasSize[0], bh = H / g.k / w.canvasSize[1];
    box.style.width = bw * 100 + '%'; box.style.height = bh * 100 + '%';
    box.style.left = (g.ox / g.k / w.canvasSize[0]) * 100 + '%'; box.style.top = (g.oy / g.k / w.canvasSize[1]) * 100 + '%';
  }
  box.classList.toggle('locked', !cropping);
  box.setAttribute('aria-disabled', String(!cropping));
  $('#d-crop-hint').textContent = cropping ? 'Drag the box (or use arrow keys) to choose which part of the canvas fills the screen.' : 'The whole canvas fits this size, so there is nothing to crop.';
  // overlay clock
  const now = new Date();
  $$('.ov-time').forEach(e => e.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, ''));
  $$('.ov-date').forEach(e => e.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
  $$('.ov-time-ampm').forEach(e => e.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
}
function copyHex(hex) {
  const done = () => toast(`Copied ${hex}`);
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(hex).then(done, () => fallbackCopy(hex, done));
  else fallbackCopy(hex, done);
}
function fallbackCopy(t, done) { const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = t; document.body.append(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast(t); } ta.remove(); }

function buildDrawer() {
  $('#d-close').addEventListener('click', closeDrawer);
  $('#d-scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    const d = $('#drawer'); if (d.hidden) return;
    if (e.key === 'Escape') closeDrawer();
    if (e.key === 'Tab') { // keep focus inside the drawer
      const f = $$('button:not([disabled]),input,select,a[href],[tabindex="0"]', $('#d-panel')).filter(x => x.offsetParent !== null);
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $$('#d-overlay button').forEach(b => b.addEventListener('click', () => {
    dz.overlay = b.dataset.v; const [W, H] = currentWH(); const w = BY_ID[dz.id];
    if (['ios', 'android'].includes(dz.overlay) && W > H) { dz.custom = null; dz.size = w.aspect === 'mobile' ? w.exports[0] : '1290x2796'; dz.zoom = 0; }
    if (['macos', 'windows'].includes(dz.overlay) && H > W) { dz.custom = null; dz.size = w.aspect === 'mobile' ? '3840x2160' : w.exports[0]; dz.zoom = 0; }
    syncDrawer();
  }));
  $$('#d-mode button').forEach(b => b.addEventListener('click', () => { dz.mode = b.dataset.v; syncDrawer(); }));
  $('#d-zoom-in').addEventListener('click', () => { dz.zoom++; syncDrawer(); });
  $('#d-zoom-out').addEventListener('click', () => { dz.zoom = Math.max(0, dz.zoom - 1); syncDrawer(); });
  window.addEventListener('resize', () => { if (!$('#drawer').hidden) syncDrawer(); });
  $('#d-dl').addEventListener('click', () => { const [W, H] = currentWH(); download(BY_ID[dz.id], `${W}x${H}`, { mode: dz.mode, fx: dz.fx, fy: dz.fy, zoom: dz.zoom }); });
  // custom size
  const sel = $('#d-preset');
  CUSTOM_PRESETS.forEach(([n, W, H]) => sel.append(h('option', { value: `${W}x${H}` }, `${n} · ${W}×${H}`)));
  sel.addEventListener('change', () => { if (!sel.value) return; const [W, H] = parseSize(sel.value); $('#d-cw').value = W; $('#d-ch').value = H; applyCustom(); });
  $('#d-custom').addEventListener('submit', (e) => { e.preventDefault(); applyCustom(); });
  // crop box drag
  const map = $('#d-map'), box = $('#d-box');
  let drag = null;
  box.addEventListener('pointerdown', (e) => { if (box.classList.contains('locked')) return; drag = { x: e.clientX, y: e.clientY, l: box.offsetLeft, t: box.offsetTop }; box.setPointerCapture(e.pointerId); e.preventDefault(); });
  box.addEventListener('pointermove', (e) => {
    if (!drag) return; const mw = map.clientWidth, mh = map.clientHeight;
    const l = Math.min(Math.max(0, drag.l + e.clientX - drag.x), mw - box.offsetWidth), t = Math.min(Math.max(0, drag.t + e.clientY - drag.y), mh - box.offsetHeight);
    const fx = (mw - box.offsetWidth) > 0.5 ? l / (mw - box.offsetWidth) : .5, fy = (mh - box.offsetHeight) > 0.5 ? t / (mh - box.offsetHeight) : .5;
    dz.fx = fx; dz.fy = fy; syncDrawer();
  });
  const end = () => { drag = null; };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? .1 : .02; let used = true;
    if (e.key === 'ArrowLeft') dz.fx = Math.max(0, dz.fx - step); else if (e.key === 'ArrowRight') dz.fx = Math.min(1, dz.fx + step);
    else if (e.key === 'ArrowUp') dz.fy = Math.max(0, dz.fy - step); else if (e.key === 'ArrowDown') dz.fy = Math.min(1, dz.fy + step); else used = false;
    if (used) { e.preventDefault(); syncDrawer(); }
  });
}
function applyCustom() {
  const W = Math.round(+$('#d-cw').value), H = Math.round(+$('#d-ch').value);
  if (!(W >= 64 && H >= 64 && W <= 8192 && H <= 8192)) { toast('Use a size between 64 and 8192 px'); return; }
  dz.custom = [W, H]; dz.zoom = 0; autoOverlay(); syncDrawer();
}

/* ---------- boot ---------- */
fetch('wallpapers.json').then(r => r.json()).then(d => {
  DATA = d; d.wallpapers.forEach(w => BY_ID[w.id] = w);
  $('#drop-count').textContent = d.wallpapers.length; $('#drop-new').textContent = d.wallpapers.filter(w => w.drop === d.drop.id).length;
  window.__nookWall = { open: (w) => { IMG[w.id] = null; delete _edge[w.id]; BY_ID[w.id] = w; openDrawer(w.id, false); }, ready: true };
  document.dispatchEvent(new Event('nookwall-ready'));
  buildFilters(); buildCollections(); buildDrawer(); renderGrid();
  const id = new URLSearchParams(location.search).get('id'); if (id && BY_ID[id]) openDrawer(id, false);
}).catch(() => { $('#grid').textContent = 'Could not load the wallpapers. Please refresh.'; });
})();

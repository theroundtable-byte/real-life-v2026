/* Nookworks · Make your own pixel wallpaper
   Text prompt -> free, keyless Pollinations.ai image -> pixelated in the browser with the same steps as the
   hand-made set: crop to aspect, area-average down to the master canvas, reduce colors with no dithering, clean up
   stray pixels. Photos are processed locally and are never uploaded. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const toast = (m) => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); };

const SIZES = { desktop: [320, 180], mobile: [180, 390], ultrawide: [430, 180] };
const REQ = { desktop: [768, 432], mobile: [432, 768], ultrawide: [768, 320] };   // Pollinations anonymous max area is 768x768
const EXPORTS = { desktop: ['3840x2160', '2560x1440', '1920x1080', '3440x1440'], ultrawide: ['3440x1440', '2560x1080', '5120x2160'], mobile: ['1290x2796', '1440x3120', '1179x2556'] };
const COOLDOWN = 46;   // seconds; Pollinations' anonymous tier allows 1 request at a time, ~45 s apart per visitor
const hx = (s) => s.split(' ').map(c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]);
const PALETTES = [
  { id: 'auto16', name: 'Auto · 16', n: 16 },
  { id: 'auto8', name: 'Auto · 8', n: 8 },
  { id: 'auto24', name: 'Auto · 24', n: 24 },
  { id: 'pico', name: 'PICO-8', c: hx('000000 1d2b53 7e2553 008751 ab5236 5f574f c2c3c7 fff1e8 ff004d ffa300 ffec27 00e436 29adff 83769c ff77a8 ffccaa') },
  { id: 'sweetie', name: 'Sweetie 16', c: hx('1a1c2c 5d275d b13e53 ef7d57 ffcd75 a7f070 38b764 257179 29366f 3b5dc9 41a6f6 73eff7 f4f4f4 94b0c2 566c86 333c57') },
  { id: 'gb', name: 'Game Boy', c: hx('0f380f 306230 8bac0f 9bbc0f') },
  { id: 'synth', name: 'Synthwave', c: hx('0d0221 241734 2e2157 541388 8f1d8f d9376e ff6b6b ff9e5e ffd166 2de2e6 0f4c75 f6f1ff') },
  { id: 'pastel', name: 'Pastel', c: hx('2b2a33 5b5874 8e8aa8 c3bfd9 f4f1ff ffd1dc ffb3c6 ffe5b4 fff3b0 c8f7c5 a0e7e5 b4c8ff') },
  { id: 'mono', name: 'Noir', c: hx('000000 1f1f1f 3d3d3d 5e5e5e 808080 a3a3a3 c7c7c7 ffffff') },
];
const IDEAS = ['red sports car on a neon city street', 'cozy cabin in the snow at night', 'cat napping on a sunny windowsill', 'cherry blossom temple in spring',
  'tropical beach with palm trees', 'mushroom forest with fireflies', 'space station above a blue planet', 'vintage pickup truck in a sunflower field',
  'anime-style girl on a rooftop at sunset', 'retro living room with a glowing TV', 'koi pond with lily pads', 'jellyfish in a deep blue ocean',
  'mountain lake at sunrise', 'ramen shop on a rainy night', 'dragon flying over castle ruins', 'basketball court at dusk'];

// Safety: explicit content is refused outright. Named franchises, characters and brands get a nudge to describe something original instead.
const BLOCK = /\b(nsfw|nude|nudity|naked|topless|porn\w*|sex|sexy|sexual|hentai|ecchi|erotic\w*|fetish|lingerie|bikini|boobs?|breasts?|nipples?|genitals?|penis|vagina|onlyfans|xxx|gore|gory|beheaded|dismember\w*|torture|corpse|suicide|self[- ]?harm|rape|loli|shota|underage|child\s+(nude|sexy))\b/i;
const NAMED = /\b(pikachu|pok[eé]mon|mario|luigi|zelda|sonic the hedgehog|kirby|minecraft|fortnite|roblox|naruto|goku|dragon ?ball|one piece|luffy|sailor moon|totoro|ghibli|spirited away|evangelion|gundam|attack on titan|demon slayer|jujutsu|my hero academia|chainsaw man|spongebob|simpsons|family guy|rick and morty|futurama|friends tv|stranger things|breaking bad|game of thrones|star wars|darth|jedi|yoda|mandalorian|star trek|enterprise ncc|marvel|avengers|spider-?man|iron ?man|batman|superman|harry potter|hogwarts|disney|mickey|frozen elsa|pixar|hello kitty|barbie|lego|nintendo|playstation|xbox|ferrari|lamborghini|porsche|bmw|mercedes|audi|tesla|bugatti|mclaren|ford mustang|corvette|camaro|toyota|honda|nissan|subaru|jeep|nike|adidas|apple logo|coca-?cola|starbucks|mcdonald'?s)\b/i;

const st = { tab: 'ai', aspect: 'desktop', detail: 1, pal: 'auto16', oled: false, src: null, kind: null, prompt: '', seed: 0, result: null, busy: false, until: 0 };
let timer = null;

/* ---------- pixel pipeline ---------- */
function downscale(img, W, H) {
  // crop to target aspect (center), then halve with smoothing until close, then a final area-averaged step
  const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
  const ta = W / H; let cw = sw, ch = sh;
  if (sw / sh > ta) cw = Math.round(sh * ta); else ch = Math.round(sw / ta);
  let c = document.createElement('canvas'); c.width = cw; c.height = ch;
  let x = c.getContext('2d'); x.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, cw, ch);
  while (c.width / 2 >= W * 1.5) {
    const n = document.createElement('canvas'); n.width = Math.round(c.width / 2); n.height = Math.round(c.height / 2);
    const nx = n.getContext('2d'); nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = 'high'; nx.drawImage(c, 0, 0, n.width, n.height); c = n;
  }
  const o = document.createElement('canvas'); o.width = W; o.height = H;
  const ox = o.getContext('2d', { willReadFrequently: true }); ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, W, H);
  return o;
}
const d2 = (r1, g1, b1, r2, g2, b2) => { const rm = (r1 + r2) / 2, dr = r1 - r2, dg = g1 - g2, db = b1 - b2; return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; };
function kmeans(px, k) {
  const n = px.length / 4; const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pts[i * 3] = px[i * 4]; pts[i * 3 + 1] = px[i * 4 + 1]; pts[i * 3 + 2] = px[i * 4 + 2]; }
  // k-means++ style init on a deterministic sample
  let s = 1234567; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cents = []; const first = Math.floor(rnd() * n); cents.push([pts[first * 3], pts[first * 3 + 1], pts[first * 3 + 2]]);
  const dist = new Float32Array(n).fill(Infinity);
  while (cents.length < k) {
    const c = cents[cents.length - 1]; let tot = 0;
    for (let i = 0; i < n; i += 3) { const d = d2(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], c[0], c[1], c[2]); if (d < dist[i]) dist[i] = d; tot += dist[i]; }
    let r = rnd() * tot, pick = 0; for (let i = 0; i < n; i += 3) { r -= dist[i]; if (r <= 0) { pick = i; break; } }
    cents.push([pts[pick * 3], pts[pick * 3 + 1], pts[pick * 3 + 2]]);
  }
  const lab = new Uint8Array(n);
  for (let it = 0; it < 10; it++) {
    const sum = cents.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity; const r = pts[i * 3], g = pts[i * 3 + 1], b = pts[i * 3 + 2];
      for (let j = 0; j < k; j++) { const c = cents[j]; const d = d2(r, g, b, c[0], c[1], c[2]); if (d < bd) { bd = d; best = j; } }
      lab[i] = best; const sm = sum[best]; sm[0] += r; sm[1] += g; sm[2] += b; sm[3]++;
    }
    cents.forEach((c, j) => { const sm = sum[j]; if (sm[3]) { c[0] = sm[0] / sm[3]; c[1] = sm[1] / sm[3]; c[2] = sm[2] / sm[3]; } });
  }
  return cents.map(c => c.map(Math.round));
}
function mapTo(px, pal) {
  for (let i = 0; i < px.length; i += 4) {
    let best = pal[0], bd = Infinity;
    for (const c of pal) { const d = d2(px[i], px[i + 1], px[i + 2], c[0], c[1], c[2]); if (d < bd) { bd = d; best = c; } }
    px[i] = best[0]; px[i + 1] = best[1]; px[i + 2] = best[2]; px[i + 3] = 255;
  }
}
function cleanup(px, W, H) { // replace isolated pixels when 3+ of 4 neighbours agree and the color is close
  const src = new Uint8ClampedArray(px);
  const at = (x, y) => (y * W + x) * 4;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = at(x, y); const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
    const key = (j) => (src[j] << 16) | (src[j + 1] << 8) | src[j + 2]; const me = key(i);
    const cnt = {}; nb.forEach(j => { const k = key(j); cnt[k] = (cnt[k] || 0) + 1; });
    for (const [k, v] of Object.entries(cnt)) {
      if (v >= 3 && +k !== me) { const r = (k >> 16) & 255, g = (k >> 8) & 255, b = k & 255; const dd = Math.hypot(r - src[i], g - src[i + 1], b - src[i + 2]); if (dd < 70) { px[i] = r; px[i + 1] = g; px[i + 2] = b; } }
    }
  }
}
function pixelate(img) {
  const [bw, bh] = SIZES[st.aspect]; const W = Math.round(bw / st.detail), H = Math.round(bh / st.detail);
  const c = downscale(img, W, H); const x = c.getContext('2d', { willReadFrequently: true });
  const id = x.getImageData(0, 0, W, H); const px = id.data;
  const p = PALETTES.find(q => q.id === st.pal);
  const pal = p.c || kmeans(px, p.n);
  mapTo(px, pal);
  if (st.oled) for (let i = 0; i < px.length; i += 4) if (Math.max(px[i], px[i + 1], px[i + 2]) < 40) { px[i] = px[i + 1] = px[i + 2] = 0; }
  cleanup(px, W, H); cleanup(px, W, H);
  x.putImageData(id, 0, 0);
  const counts = {}; for (let i = 0; i < px.length; i += 4) { const k = '#' + [px[i], px[i + 1], px[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); counts[k] = (counts[k] || 0) + 1; }
  const total = W * H; const palette = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([hex, n]) => ({ hex, share: n / total }));
  return { canvas: c, W, H, palette, black: (counts['#000000'] || 0) / total };
}

/* ---------- UI ---------- */
function show(which) { // 'empty' | 'busy' | 'canvas'
  $('#gen-empty').hidden = which !== 'empty'; $('#gen-busy').hidden = which !== 'busy'; $('#gen-canvas').hidden = which !== 'canvas';
  $('#gen-badge').hidden = !(which === 'canvas' && st.kind === 'ai');
}
function status(msg, kind = '') { const s = $('#gen-status'); s.textContent = msg; s.dataset.kind = kind; }
function draw() {
  if (!st.src) return;
  const r = pixelate(st.src); st.result = r;
  const cv = $('#gen-canvas'); cv.width = r.W; cv.height = r.H; cv.getContext('2d').drawImage(r.canvas, 0, 0);
  $('#gen-stage').className = 'gen-stage ' + st.aspect; show('canvas');
  $('#gen-open').disabled = false; $('#gen-again').disabled = st.kind !== 'ai' || st.busy;
}
function cooldownTick() {
  const left = Math.ceil((st.until - Date.now()) / 1000); const b = $('#gen-go');
  if (left > 0 && !st.busy) { b.disabled = true; b.textContent = `Wait ${left}s`; $('#gen-again').disabled = true; }
  else if (!st.busy) { b.disabled = false; b.textContent = 'Generate'; $('#gen-again').disabled = !(st.kind === 'ai' && st.src); clearInterval(timer); timer = null; }
}
function startCooldown(sec) {
  st.until = Date.now() + sec * 1000; try { localStorage.setItem('nook-gen-until', String(st.until)); } catch (e) {}
  if (!timer) timer = setInterval(cooldownTick, 500); cooldownTick();
}
function check(prompt) {
  if (prompt.length < 3) return 'Describe what you want to see, like "cozy cabin in the snow".';
  if (BLOCK.test(prompt)) return "That request can't be made here. Nookworks only makes family-friendly wallpapers.";
  const m = prompt.match(NAMED); if (m) return `"${m[0]}" is a brand or copyrighted character, so we can't make it. Describe an original version instead, like "red Italian-style sports car" or "spiky-haired anime hero".`;
  return null;
}
async function generate(newSeed = true) {
  const prompt = $('#gen-q').value.trim().replace(/\s+/g, ' ').slice(0, 120);
  const bad = check(prompt); if (bad) { status(bad, 'warn'); $('#gen-q').focus(); return; }
  const left = Math.ceil((st.until - Date.now()) / 1000);
  if (left > 0) { status(`The free image service allows one picture about every 45 seconds. Try again in ${left}s.`, 'warn'); return; }
  st.prompt = prompt; if (newSeed || !st.seed) st.seed = Math.floor(Math.random() * 1e9);
  const [rw, rh] = REQ[st.aspect];
  const full = `pixel art wallpaper, 16-bit retro game style, ${prompt}, scenic composition, vibrant limited palette, crisp pixels, no text, no watermark, no logos`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(full)}?width=${rw}&height=${rh}&seed=${st.seed}&safe=true&referrer=nookworks`;
  st.busy = true; $('#gen-go').disabled = true; $('#gen-again').disabled = true; $('#gen-open').disabled = true;
  $('#gen-stage').className = 'gen-stage ' + st.aspect; show('busy'); status('');
  const t0 = Date.now(); const tick = setInterval(() => { const b = $('#gen-busy-t'); if (!b.textContent.startsWith('The free service')) b.textContent = `Painting pixels… ${Math.round((Date.now() - t0) / 1000)}s`; }, 1000);
  const ctl = new AbortController(); const kill = setTimeout(() => ctl.abort(), 180000);
  try {
    let r, tries = 0;
    for (;;) { $('#gen-busy-t').textContent = 'Painting pixels…'; // the free tier sometimes answers 503 "at its limit": wait and retry twice
      r = await fetch(url, { signal: ctl.signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (r.status !== 503 || ++tries > 2) break;
      // a busy answer still counts toward the 1-picture-per-45s allowance, so wait out the full window before retrying
      const wait = Math.max(COOLDOWN, Math.min(90, +(r.headers.get('retry-after') || 0)));
      for (let k = wait; k > 0; k--) { $('#gen-busy-t').textContent = `The free service is busy. Retrying in ${k}s… (try ${tries + 1} of 3)`; await new Promise(res => setTimeout(res, 1000)); if (ctl.signal.aborted) throw Object.assign(new Error('timeout'), { name: 'AbortError' }); }
    }
    if (r.status === 402 || r.status === 429 || r.status === 503) {
      const ra = +(r.headers.get('retry-after') || 0); startCooldown(Math.min(300, Math.max(ra || COOLDOWN, 20)));
      throw Object.assign(new Error('busy'), { friendly: `The free image service is busy right now. It allows one picture about every 45 seconds per visitor. Try again in ${Math.ceil((st.until - Date.now()) / 1000)}s, or pixelate your own photo meanwhile.` });
    }
    if (r.status === 403) { const j = await r.json().catch(() => ({})); if (/turnstile/i.test(j.error || '')) { startCooldown(60); throw Object.assign(new Error('turnstile'), { friendly: 'The free image service is asking for an extra bot check that this page can\'t do right now. Try again in a minute, or pixelate your own photo instead.' }); } }
    if (!r.ok) throw Object.assign(new Error('http ' + r.status), { friendly: r.status === 400 || r.status === 403 ? "The image service turned that prompt down. Try describing it a different way." : `The free image service isn't responding properly (error ${r.status}). Try again in a minute, or use "Your photo" instead.` });
    const type = r.headers.get('content-type') || '';
    if (!type.startsWith('image/')) throw Object.assign(new Error('not image'), { friendly: "The image service sent something that wasn't a picture. Try again in a minute." });
    const blob = await r.blob(); const img = await loadBlob(blob);
    st.src = img; st.kind = 'ai'; draw(); startCooldown(COOLDOWN);
    status(`Done. "${prompt}" is pixelated to ${st.result.W}×${st.result.H} in ${st.result.palette.length} colors. Open it to preview on your screen and download it at 4K or phone size.`, 'ok');
  } catch (e) {
    show(st.src ? 'canvas' : 'empty');
    if (!e.friendly) startCooldown(15);
    status(e.friendly || (e.name === 'AbortError' ? 'The image service took too long to answer. It may be overloaded, so try again shortly, or use "Your photo" instead.' : "We couldn't reach the free image service. Check your connection, or pixelate your own photo instead, which works offline."), 'warn');
  } finally {
    clearTimeout(kill); clearInterval(tick); st.busy = false; cooldownTick(); if (st.src) $('#gen-open').disabled = false;
  }
}
const loadBlob = (blob) => new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = () => { URL.revokeObjectURL(u); rej(Object.assign(new Error('decode'), { friendly: "That file couldn't be read as an image. Try a JPG or PNG." })); }; i.src = u; });

function openInDrawer() {
  if (!st.result || !window.__nookWall) return;
  const r = st.result; const id = `my-${st.kind}-${Date.now().toString(36)}`;
  const title = st.kind === 'ai' ? (st.prompt.charAt(0).toUpperCase() + st.prompt.slice(1)) : 'My photo, pixelated';
  const w = {
    id, title, aspect: st.aspect, canvasSize: [r.W, r.H], src: r.canvas.toDataURL('image/png'), exports: EXPORTS[st.aspect],
    palette: r.palette, paletteCount: r.palette.length, trueBlackShare: r.black, isOled: st.oled && r.black > 0.5, tags: [st.kind === 'ai' ? 'ai-generated' : 'your photo'],
    category: 'Made by you', colorFamilies: [], pairId: null, generated: st.kind, drop: 'mine', added: new Date().toISOString().slice(0, 10),
    note: st.kind === 'ai' ? `AI-generated from your prompt "${st.prompt}" by Pollinations.ai (free tier), then pixelated by Nookworks. AI results can be imperfect.` : 'Pixelated from your photo right in your browser. Nothing was uploaded.',
    process: `${st.kind === 'ai' ? 'AI-generated base image' : 'Your photo'}, center-cropped, area-averaged down to ${r.W}x${r.H}, mapped to ${PALETTES.find(p => p.id === st.pal).name} (${r.palette.length} colors) with no dithering, stray pixels cleaned up${st.oled ? ', near-blacks snapped to #000000' : ''}.`,
  };
  window.__nookWall.open(w);
}

function init() {
  if (!$('#make')) return;
  try { const u = +localStorage.getItem('nook-gen-until'); if (u > Date.now()) startCooldown((u - Date.now()) / 1000); } catch (e) {}
  // ideas
  const ideas = $('#gen-ideas'); const pick = IDEAS.slice().sort(() => Math.random() - .5).slice(0, 5);
  pick.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip idea'; b.textContent = t; b.addEventListener('click', () => { $('#gen-q').value = t; $('#gen-q').focus(); }); ideas.append(b); });
  // palettes
  const pals = $('#gen-pal');
  PALETTES.forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pal'; b.dataset.v = p.id; b.setAttribute('aria-pressed', String(p.id === st.pal));
    const sw = (p.c || hx('e45aa6 3d6fd8 3fae5a f2c94c 1a1c2c ef7d57')).slice(0, 8).map(c => `<i style="background:rgb(${c.join(',')})"></i>`).join('');
    b.innerHTML = `<span class="pal-sw" aria-hidden="true">${sw}</span><span>${p.name}</span>`;
    b.addEventListener('click', () => { st.pal = p.id; $$('#gen-pal .pal').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    pals.append(b);
  });
  const seg = (sel, key, conv = (v) => v) => $$(sel + ' button').forEach(b => b.addEventListener('click', () => {
    const old = st[key]; st[key] = conv(b.dataset.v); $$(sel + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (key === 'aspect') { $('#gen-stage').className = 'gen-stage ' + st.aspect; if (st.src && st.kind === 'ai' && old !== st.aspect) status('Screen changed, so the picture is re-cropped. Hit "Try another" to generate one framed for this shape.', ''); }
    draw();
  }));
  seg('#gen-size', 'aspect'); seg('#gen-detail', 'detail', Number);
  $('#gen-oled').addEventListener('change', (e) => { st.oled = e.target.checked; draw(); });
  $$('#make-tabs button').forEach(b => b.addEventListener('click', () => {
    st.tab = b.dataset.v; $$('#make-tabs button').forEach(x => { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-selected', String(x === b)); });
    $('#pane-ai').hidden = st.tab !== 'ai'; $('#pane-photo').hidden = st.tab !== 'photo';
  }));
  $('#gen-form').addEventListener('submit', (e) => { e.preventDefault(); if (!st.busy) generate(true); });
  $('#gen-again').addEventListener('click', () => { if (!st.busy) generate(true); });
  $('#gen-open').addEventListener('click', openInDrawer);
  $('#up-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { status('Pick an image file (JPG, PNG, HEIC, WebP).', 'warn'); return; }
    if (f.size > 40 * 1024 * 1024) { status('That photo is over 40 MB. Try a smaller one.', 'warn'); return; }
    try { const img = await loadBlob(f); st.src = img; st.kind = 'photo'; draw(); status(`Your photo is pixelated to ${st.result.W}×${st.result.H} in ${st.result.palette.length} colors. It never left your device.`, 'ok'); }
    catch (err) { status(err.friendly || "That photo couldn't be read. Try a JPG or PNG.", 'warn'); }
    e.target.value = '';
  });
  window.__nookGen = { st, pixelate, check, PALETTES };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Nookworks · Paint & Light Visualizer
   Model: sRGB -> linear RGB, multiply by a light-source tint (normalised to unit luminance) and an
   intensity, nudge toward the colour's undertone when light is low or cool, slightly desaturate in
   dim light, then back to sRGB. The SVG room adds depth with multiply (shadows) and screen (light) layers. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); };

/* ---------- colour science helpers ---------- */
const s2l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const l2s = (v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
const hex2rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const rgb2hex = (c) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const Y = (l) => 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
const lrv = (hex) => Math.round(Y(hex2rgb(hex).map(s2l)) * 100); // relative luminance x100: a common LRV estimate

const UNDERTONES = {
  neutral: { label: 'Neutral', v: [0, 0, 0] },
  yellow: { label: 'Yellow', v: [0.45, 0.35, -0.8] },
  beige: { label: 'Beige', v: [0.4, 0.2, -0.6] },
  pink: { label: 'Pink', v: [0.6, -0.35, 0.1] },
  green: { label: 'Green', v: [-0.45, 0.6, -0.25] },
  'green-gray': { label: 'Green-gray', v: [-0.3, 0.35, -0.1] },
  blue: { label: 'Blue', v: [-0.4, 0, 0.7] },
  violet: { label: 'Violet', v: [0.3, -0.45, 0.5] },
  'orange-clay': { label: 'Orange clay', v: [0.65, 0.05, -0.6] },
  plum: { label: 'Dusty plum', v: [0.4, -0.5, 0.25] },
};
const CUSTOM_FAMILIES = { warm: 'yellow', cool: 'blue', 'green-gray': 'green-gray', terracotta: 'orange-clay', violet: 'violet', pink: 'pink', neutral: 'neutral' };

// Curated generic colours. Names and hex values are our own; they are not matches for any brand's paint.
const GROUPS = [
  ['Warm whites', [
    ['Linen Hush', '#efe8da', 'beige'], ['Morning Milk', '#f1efe6', 'green'], ['Buttercream Wall', '#f1e6cc', 'yellow'],
    ['Chalk Gesso', '#f4f2ec', 'neutral'], ['Gallery Frost', '#edf0f1', 'blue'], ['Pearl Mauve', '#ece6e6', 'violet']]],
  ['Earth & terracotta', [
    ['Fired Clay', '#b5654a', 'orange-clay'], ['Dusty Adobe', '#c38d74', 'pink'], ['Plum Terracotta', '#9b5e58', 'plum'],
    ['Ochre Field', '#c69a4e', 'yellow'], ['Cinnamon Bark', '#8a5238', 'orange-clay']]],
  ['Slate & charcoals', [
    ['Harbor Slate', '#5e6a71', 'blue'], ['Storm Pewter', '#7b807c', 'green'], ['Graphite Wool', '#45474a', 'violet'],
    ['Soft Ink', '#2e3236', 'blue'], ['Lake Mist', '#8fa3ad', 'blue']]],
  ['Greens & neutrals', [
    ['Sage Whisper', '#a9b19a', 'green-gray'], ['Olive Grove', '#6e7253', 'yellow'], ['Fern Shadow', '#4d5c4b', 'green'],
    ['Oat Greige', '#c9c0ae', 'beige'], ['Mushroom Taupe', '#a89a8c', 'violet'], ['Pebble Greige', '#a39e94', 'green-gray']]],
];
const COLORS = []; GROUPS.forEach(([g, list]) => list.forEach(([name, hex, ut]) => COLORS.push({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, hex, ut, group: g })));
const BY = Object.fromEntries(COLORS.map(c => [c.id, c]));

const LIGHTS = {
  north: { label: 'North day', long: 'North-facing daylight', tint: [0.92, 0.98, 1.12], I: 0.78, cool: 0.6, sky: '#b9c6d3' },
  sunny: { label: 'Sunny day', long: 'South/West afternoon sun', tint: [1.1, 1.0, 0.8], I: 1.05, cool: 0, sky: '#f4d9a8' },
  k2700: { label: '2700K warm', long: '2700K warm lamp bulbs (evening)', tint: [1.22, 0.97, 0.64], I: 0.6, cool: 0, sky: '#1d2740' },
  k3000: { label: '3000K soft', long: '3000K warm-white LEDs', tint: [1.15, 0.99, 0.74], I: 0.7, cool: 0, sky: '#24304d' },
  k4000: { label: '4000K cool', long: '4000K+ neutral/cool white', tint: [1.03, 1.0, 0.95], I: 0.86, cool: 0.35, sky: '#2a3656' },
};
for (const L of Object.values(LIGHTS)) { const y = Y(L.tint); L.tint = L.tint.map(t => t / y); }

function simulate(hex, ut, light, dim = 1) {
  const L = LIGHTS[light]; const I = L.I * dim;
  let c = hex2rgb(hex).map(s2l).map((v, i) => v * L.tint[i] * I);
  // undertone emphasis: grows as light drops or cools; scaled by the colour's own luminance
  const u = (UNDERTONES[ut] || UNDERTONES.neutral).v; const y0 = Y(c);
  const e = 0.07 * (Math.max(0, 1 - I) * 1.6 + L.cool);
  c = c.map((v, i) => v + u[i] * e * y0);
  // dim light mutes saturation a little (colours go earthy/muddy rather than just darker)
  const y1 = Y(c), s = 1 - 0.22 * Math.max(0, 1 - I);
  c = c.map(v => y1 + (v - y1) * s);
  return rgb2hex(c.map(l2s));
}

/* ---------- state ---------- */
const FLOORS = { oak: { label: 'Oak', hex: '#c49a6c', ut: 'yellow' }, walnut: { label: 'Walnut', hex: '#6b4a33', ut: 'orange-clay' }, slate: { label: 'Slate / stone', hex: '#6f7377', ut: 'blue' } };
const st = { wall: 'linen-hush', trim: 'chalk-gesso', accent: 'harbor-slate', floor: 'oak', green: true, light: 'north', view: 'single', slot: 'wall', cmpKind: 'colors', cmpColor: 'morning-milk', cmpLight: 'k2700', split: 50, custom: [] };
const col = (id) => BY[id] || st.custom.find(c => c.id === id);

/* ---------- room SVG ---------- */
function roomSVG(key, opts = {}) {
  const narrow = opts.hall;
  const bx0 = narrow ? 330 : 140, bx1 = narrow ? 670 : 860;
  return `<svg viewBox="0 0 1000 620" class="room" data-key="${key}" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="${key}-ceilsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="${key}-lsh" x1="0" x2="1"><stop offset="0" stop-color="#7a7a7a"/><stop offset="1" stop-color="#cfcfcf"/></linearGradient>
    <linearGradient id="${key}-rsh" x1="1" x2="0"><stop offset="0" stop-color="#8a8a8a"/><stop offset="1" stop-color="#d4d4d4"/></linearGradient>
    <linearGradient id="${key}-bsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8c8c8"/><stop offset=".15" stop-color="#fff"/><stop offset=".85" stop-color="#f2f2f2"/><stop offset="1" stop-color="#b9b9b9"/></linearGradient>
    <linearGradient id="${key}-fsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a9a"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <radialGradient id="${key}-win" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="${key}-lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb35c" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    <pattern id="${key}-planks" width="120" height="24" patternUnits="userSpaceOnUse"><path d="M0 23.5h120M60 0v24" stroke="#000" stroke-opacity=".18"/></pattern>
  </defs>
  <!-- base colour layer -->
  <polygon data-p="ceil" points="0,0 1000,0 ${bx1},70 ${bx0},70"/>
  <polygon data-p="${narrow ? 'wall' : 'accent'}" points="0,0 ${bx0},70 ${bx0},470 0,620"/>
  <polygon data-p="wall" points="1000,0 ${bx1},70 ${bx1},470 1000,620"/>
  <rect data-p="${narrow ? 'accent' : 'wall'}" x="${bx0}" y="70" width="${bx1 - bx0}" height="400"/>
  <polygon data-p="floor" points="${bx0},470 ${bx1},470 1000,620 0,620"/>
  <polygon points="${bx0},470 ${bx1},470 1000,620 0,620" fill="url(#${key}-planks)" opacity="1" class="planks"/>
  <!-- trim -->
  <polygon data-p="trim" points="${bx0},70 ${bx1},70 ${bx1},80 ${bx0},80"/>
  <polygon data-p="trim" points="0,0 ${bx0},70 ${bx0},80 0,16"/>
  <polygon data-p="trim" points="1000,0 ${bx1},70 ${bx1},80 1000,16"/>
  <rect data-p="trim" x="${bx0}" y="452" width="${bx1 - bx0}" height="18"/>
  <polygon data-p="trim" points="0,594 ${bx0},452 ${bx0},470 0,620"/>
  <polygon data-p="trim" points="1000,594 ${bx1},452 ${bx1},470 1000,620"/>
  ${narrow ? `
  <rect data-p="trim" x="420" y="190" width="160" height="262"/><rect data-p="doorway" x="434" y="204" width="132" height="248"/>
  <polygon data-p="trim" points="80,200 118,180 118,455 80,500"/><polygon data-p="door" points="86,210 112,193 112,452 86,488"/>
  <rect data-p="art" x="190" y="200" width="70" height="90" transform="skewY(-10)"/>` : `
  <rect data-p="trim" x="572" y="128" width="236" height="246"/>
  <rect data-p="sky" x="586" y="142" width="208" height="218"/>
  <path d="M690 142v218M586 251h208" stroke-width="10" data-s="trim"/>
  <rect data-p="trim" x="562" y="368" width="256" height="12"/>
  <polygon data-p="trim" points="900,170 960,150 960,560 900,520"/><polygon data-p="door" points="910,184 950,171 950,544 910,515"/>
  <!-- rug, sofa, lamp, art -->
  <polygon data-p="rug" points="250,500 690,500 760,590 170,590"/>
  <rect data-p="art" x="300" y="170" width="170" height="110" rx="2"/><rect x="310" y="180" width="150" height="90" fill="#000" opacity=".08"/>
  <rect data-p="sofa" x="210" y="360" width="330" height="70" rx="16"/>
  <rect data-p="sofa2" x="196" y="400" width="358" height="66" rx="14"/>
  <rect data-p="wood" x="214" y="466" width="12" height="16"/><rect data-p="wood" x="524" y="466" width="12" height="16"/>
  <rect data-p="wood" x="606" y="476" width="4" height="0"/>
  <line x1="150" y1="250" x2="150" y2="478" stroke-width="6" data-s="metal"/><path d="M118 250h64l-12-48h-40z" data-p="shade"/>
  `}
  <g class="greens">${narrow ? '' : `
    <path d="M790 470h50l-8 44h-34z" data-p="pot"/>
    <g data-g="leaf"><ellipse cx="800" cy="410" rx="30" ry="12" transform="rotate(-35 800 410)"/><ellipse cx="836" cy="396" rx="34" ry="13" transform="rotate(30 836 396)"/><ellipse cx="812" cy="372" rx="28" ry="11" transform="rotate(-70 812 372)"/><ellipse cx="846" cy="440" rx="30" ry="11" transform="rotate(10 846 440)"/><ellipse cx="786" cy="446" rx="26" ry="10" transform="rotate(-10 786 446)"/></g>`}
  </g>
  <!-- shading: multiply -->
  <g style="mix-blend-mode:multiply">
    <polygon points="0,0 ${bx0},70 ${bx0},470 0,620" fill="url(#${key}-lsh)"/>
    <polygon points="1000,0 ${bx1},70 ${bx1},470 1000,620" fill="url(#${key}-rsh)"/>
    <rect x="${bx0}" y="70" width="${bx1 - bx0}" height="400" fill="url(#${key}-bsh)"/>
    <polygon points="${bx0},470 ${bx1},470 1000,620 0,620" fill="url(#${key}-fsh)"/>
    <polygon points="0,0 1000,0 ${bx1},70 ${bx0},70" fill="#d8d8d8"/>
    ${narrow ? '' : '<ellipse cx="375" cy="488" rx="200" ry="16" fill="#555" opacity=".6"/><ellipse cx="815" cy="516" rx="40" ry="7" fill="#555" opacity=".6"/>'}
    <rect class="dimmer" x="0" y="0" width="1000" height="620" fill="#fff"/>
  </g>
  <!-- light: screen -->
  <g style="mix-blend-mode:screen" class="lights">
    ${narrow ? '' : `<polygon class="sunpatch" points="560,500 820,500 900,610 520,610" fill="#ffe2a8"/>
    <ellipse class="winglow" cx="690" cy="250" rx="260" ry="200" fill="url(#${key}-win)"/>
    <ellipse class="lampglow" cx="150" cy="230" rx="230" ry="230" fill="url(#${key}-lamp)"/>`}
  </g>
</svg>`;
}
const FIXED = { sofa: ['#6b7077', 'blue'], sofa2: ['#5f646b', 'blue'], rug: ['#d9d0c1', 'beige'], art: ['#c2b49a', 'beige'], wood: ['#5a3d2b', 'orange-clay'], metal: ['#2b2b2b', 'neutral'], shade: ['#efe6d4', 'yellow'], pot: ['#b7735a', 'orange-clay'], leaf: ['#4f7a45', 'green'], door: ['#f4f2ec', 'neutral'], doorway: ['#6b6052', 'beige'] };
function paintRoom(svg, cfg) {
  const L = LIGHTS[cfg.light]; const dim = cfg.dim || 1;
  const map = { wall: col(cfg.wall), accent: col(cfg.accent), trim: col(cfg.trim), ceil: col(cfg.trim), floor: FLOORS[cfg.floor] };
  $$('[data-p]', svg).forEach(el => {
    const p = el.dataset.p;
    let hex, ut;
    if (map[p]) { hex = map[p].hex; ut = map[p].ut; }
    else if (p === 'sky') { el.style.fill = L.sky; return; }
    else if (FIXED[p]) [hex, ut] = FIXED[p];
    else return;
    if (p === 'door') { hex = map.trim.hex; ut = map.trim.ut; }
    el.style.fill = simulate(hex, ut, cfg.light, (p === 'ceil' ? 0.9 : 1) * dim);
  });
  $$('[data-s]', svg).forEach(el => { const p = el.dataset.s; const c = p === 'trim' ? [map.trim.hex, map.trim.ut] : FIXED[p]; el.style.stroke = simulate(c[0], c[1], cfg.light, dim); });
  const leaf = simulate(...FIXED.leaf, cfg.light, dim); $$('[data-g="leaf"] ellipse', svg).forEach(e => e.style.fill = leaf);
  $$('.greens', svg).forEach(g => g.style.display = cfg.green ? '' : 'none');
  const pl = $('.planks', svg); if (pl) pl.setAttribute('opacity', cfg.floor === 'slate' ? '.35' : '1');
  const sun = $('.sunpatch', svg); if (sun) sun.style.opacity = cfg.light === 'sunny' ? .35 : cfg.light === 'north' ? .06 : 0;
  const wg = $('.winglow', svg); if (wg) wg.style.opacity = cfg.light === 'sunny' ? .55 : cfg.light === 'north' ? .35 : 0;
  const lg = $('.lampglow', svg); if (lg) lg.style.opacity = { k2700: .9, k3000: .7, k4000: .25, north: 0, sunny: 0 }[cfg.light];
  const dm = $('.dimmer', svg); dm.style.fill = dim < 1 ? `rgb(${Math.round(255 * (0.55 + 0.45 * dim))},${Math.round(255 * (0.55 + 0.45 * dim))},${Math.round(255 * (0.55 + 0.45 * dim))})` : '#fff';
}

/* ---------- UI ---------- */
function cfgA() { return { wall: st.wall, trim: st.trim, accent: st.accent, floor: st.floor, green: st.green, light: st.light }; }
function cfgB() {
  const c = cfgA();
  if (st.cmpKind === 'lights') c.light = st.cmpLight; else c[st.slot === 'floor' ? 'wall' : st.slot] = st.cmpColor;
  return c;
}
function render() {
  $$('#lights button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.light)));
  $$('#views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.view)));
  $$('#cmpkind button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.cmpKind)));
  $$('.slot').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.slot === st.slot)));
  $$('#floors button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.floor)));
  $('#green').setAttribute('aria-pressed', String(st.green));
  // slots
  ['wall', 'trim', 'accent'].forEach(s => { const c = col(st[s]); $(`#slot-${s} .slot-sw`).style.background = c.hex; $(`#slot-${s} .slot-name`).textContent = c.name; });
  $('#slot-floor .slot-sw').style.background = FLOORS[st.floor].hex; $('#slot-floor .slot-name').textContent = FLOORS[st.floor].label;
  // stage
  const single = $('#stage-single'), flow = $('#stage-flow');
  single.hidden = st.view === 'flow'; flow.hidden = st.view !== 'flow';
  $('#cmp-tools').hidden = st.view !== 'split';
  $('#cmp-light-wrap').hidden = st.cmpKind !== 'lights';
  $('#cmp-color-wrap').hidden = st.cmpKind !== 'colors';
  if (st.view !== 'flow') {
    paintRoom($('#roomA svg'), cfgA());
    const b = $('#roomB'); b.hidden = st.view !== 'split'; $('#divider').hidden = st.view !== 'split'; single.classList.toggle('is-split', st.view === 'split');
    if (st.view === 'split') { paintRoom($('#roomB svg'), cfgB()); b.style.clipPath = `inset(0 0 0 ${st.split}%)`; $('#divider').style.left = st.split + '%'; $('#divider').setAttribute('aria-valuenow', Math.round(st.split)); }
    const la = $('#tagA'), lb = $('#tagB');
    la.textContent = st.view === 'split' ? (st.cmpKind === 'lights' ? LIGHTS[st.light].label : col(st[slotKey()]).name) : LIGHTS[st.light].long;
    lb.hidden = st.view !== 'split';
    lb.textContent = st.cmpKind === 'lights' ? LIGHTS[st.cmpLight].label : (col(st.cmpColor) || {}).name;
  } else {
    paintRoom($('#flow1 svg'), cfgA());
    paintRoom($('#flow2 svg'), { ...cfgA(), dim: 0.62 });
    paintRoom($('#flow3 svg'), { ...cfgA(), wall: st.accent, accent: st.wall });
  }
  $$('#cmp-light button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.cmpLight)));
  const cc = col(st.cmpColor); $('#cmp-color-sw').style.background = cc ? cc.hex : '#ccc'; $('#cmp-color-name').textContent = cc ? cc.name : '—';
  inspector(); takeaways(); markPicker();
}
const slotKey = () => st.slot === 'floor' ? 'wall' : st.slot;
function inspector() {
  const c = col(st[slotKey()]);
  const sim = simulate(c.hex, c.ut, st.light);
  $('#ins-name').textContent = c.name; $('#ins-hex').textContent = c.hex.toUpperCase();
  $('#ins-chip').style.background = c.hex; $('#ins-wall').style.background = sim;
  $('#ins-wall-label').textContent = `On the wall · ${LIGHTS[st.light].label}`; $('#ins-sim').textContent = sim.toUpperCase();
  $('#ins-lrv').textContent = `${lrv(c.hex)} (est.)`; $('#ins-lrv-bar').style.width = lrv(c.hex) + '%';
  $('#ins-fam').textContent = c.group || 'Custom'; $('#ins-ut').textContent = UNDERTONES[c.ut].label;
  $('#ins-slot').textContent = { wall: 'Primary wall', trim: 'Trim & ceiling', accent: 'Accent wall', floor: 'Primary wall' }[st.slot];
}
function warmth(hex) { const [r, , b] = hex2rgb(hex); return (r - b) / 255; }
function takeaways() {
  const c = col(st[slotKey()]); const L = st.light; const w = warmth(c.hex); const v = lrv(c.hex); const ut = c.ut;
  const out = [];
  const warm = w > 0.08, cool = w < -0.02;
  if (L === 'k2700') out.push(warm ? `In 2700K lamp light, ${c.name} deepens and glows. Warm reds, ochres and clays get richer at night.` : cool ? `In 2700K lamp light, ${c.name} loses its coolness and can look flat or slightly muddy. Cool grays and blues fight warm bulbs.` : `In 2700K lamp light, ${c.name} shifts creamy and golden.`);
  if (L === 'k3000') out.push(warm ? `Under 3000K warm-white LEDs, ${c.name} stays cozy without turning orange.` : `Under 3000K LEDs, ${c.name} softens. Cool undertones are muted but still there.`);
  if (L === 'k4000') out.push(`4000K light is the most neutral here, so ${c.name} looks closest to its true chip. If you see its ${UNDERTONES[ut].label.toLowerCase()} undertone now, it's really there.`);
  if (L === 'north') out.push(warm ? `North light is cool and indirect. It balances ${c.name}'s warmth, but light warm whites can go a little gray or dingy here.` : `North light is cool and indirect, so ${c.name}'s cool side gets stronger. Expect it to read grayer and bluer than the chip.`);
  if (L === 'sunny') out.push(warm ? `Direct afternoon sun pushes ${c.name} warmer and brighter, sometimes close to orange or yellow at its peak.` : `Afternoon sun warms ${c.name} up and makes it look its cleanest. This is its best-case light.`);
  if (['green', 'green-gray'].includes(ut) && ['north', 'k4000'].includes(L)) out.push('Its green undertone shows most in cool light. Check it next to green plants or a green sofa.');
  if (ut === 'violet' && ['north', 'k4000'].includes(L)) out.push('That violet undertone can read lilac or "dirty" in cool light. Check it at different times of day.');
  if (ut === 'pink' && L === 'k2700') out.push('Pink undertones can tip peachy under warm bulbs.');
  if (ut === 'yellow' && L === 'sunny') out.push('A yellow undertone plus sun can look buttery. Hold the sample on the sunniest wall at 4 PM.');
  if (v >= 80) out.push(`LRV ≈${v}: very light. It bounces a lot of light, which is great for dim rooms but can glare in strong sun.`);
  else if (v <= 20) out.push(`LRV ≈${v}: dark. In a dim hallway it can read almost black, so it works best as an accent or in a well-lit room.`);
  else if (v <= 45) out.push(`LRV ≈${v}: medium-dark. It looks clean in a bright room and heavier in a dim one.`);
  $('#takeaways').innerHTML = out.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('');
}
function markPicker() { const cur = st[slotKey()]; $$('.pk').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === cur))); }

function buildPicker() {
  const wrap = $('#picker-groups'); wrap.innerHTML = '';
  const q = $('#pq').value.trim().toLowerCase();
  const groups = [...GROUPS.map(([g]) => [g, COLORS.filter(c => c.group === g)]), ['Custom', st.custom]];
  groups.forEach(([g, list]) => {
    list = list.filter(c => !q || (c.name + ' ' + c.hex + ' ' + UNDERTONES[c.ut].label + ' ' + g).toLowerCase().includes(q));
    if (!list.length) return;
    wrap.insertAdjacentHTML('beforeend', `<h3>${esc(g)}</h3><ul class="pk-list">${list.map(c => `<li><button class="pk" data-id="${c.id}" aria-pressed="false"><span class="pk-sw" style="background:${c.hex}"></span><span class="pk-t"><strong>${esc(c.name)}</strong><small>LRV ${lrv(c.hex)} est. · ${esc(UNDERTONES[c.ut].label)} undertone</small></span></button><button class="btn small pk-cmp" data-id="${c.id}" aria-label="Compare ${esc(c.name)}">Compare</button></li>`).join('')}</ul>`);
  });
  $$('.pk', wrap).forEach(b => b.addEventListener('click', () => { if (st.slot === 'floor') st.slot = 'wall'; st[st.slot] = b.dataset.id; render(); }));
  $$('.pk-cmp', wrap).forEach(b => b.addEventListener('click', () => { if (st.slot === 'floor') st.slot = 'wall'; st.cmpColor = b.dataset.id; st.cmpKind = 'colors'; st.view = 'split'; render(); $('#stage').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
  markPicker();
}

function bind() {
  const lights = $('#lights'), cmpl = $('#cmp-light');
  Object.entries(LIGHTS).forEach(([k, L]) => { lights.insertAdjacentHTML('beforeend', `<button data-v="${k}" title="${esc(L.long)}">${esc(L.label)}</button>`); cmpl.insertAdjacentHTML('beforeend', `<button data-v="${k}">${esc(L.label)}</button>`); });
  $$('#lights button').forEach(b => b.addEventListener('click', () => { st.light = b.dataset.v; render(); }));
  $$('#cmp-light button').forEach(b => b.addEventListener('click', () => { st.cmpLight = b.dataset.v; render(); }));
  $$('#views button').forEach(b => b.addEventListener('click', () => { st.view = b.dataset.v; render(); }));
  $$('#cmpkind button').forEach(b => b.addEventListener('click', () => { st.cmpKind = b.dataset.v; render(); }));
  $$('.slot').forEach(b => b.addEventListener('click', () => { st.slot = b.dataset.slot; render(); if (st.slot !== 'floor' && innerWidth < 900) $('#picker').scrollIntoView({ behavior: 'smooth' }); }));
  $$('#floors button').forEach(b => b.addEventListener('click', () => { st.floor = b.dataset.v; render(); }));
  $('#green').addEventListener('click', () => { st.green = !st.green; render(); });
  $('#pq').addEventListener('input', buildPicker);
  // divider: drag anywhere on the split stage. Horizontal gestures never reach the browser,
  // so a sideways swipe can't trigger back/forward navigation.
  const stage = $('#stage-single'), dv = $('#divider'); let dragId = null;
  const move = (x) => { const r = stage.getBoundingClientRect(); st.split = Math.min(95, Math.max(5, (x - r.left) / r.width * 100)); render(); };
  const isSplit = () => st.view === 'split';
  const end = (e) => { if (dragId === null || (e && e.pointerId !== undefined && e.pointerId !== dragId)) return; try { stage.releasePointerCapture(dragId); } catch (_) {} dragId = null; stage.classList.remove('dragging'); };
  let pend = null; // touch on the art (not the handle): wait to see if the finger moves sideways (drag) or up/down (page scroll)
  const begin = (e) => { dragId = e.pointerId; stage.classList.add('dragging'); try { stage.setPointerCapture(e.pointerId); } catch (_) {} };
  stage.addEventListener('pointerdown', (e) => {
    if (!isSplit() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const onHandle = !!e.target.closest('#divider');
    if (e.pointerType === 'touch' && !onHandle) { pend = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    begin(e); e.preventDefault(); move(e.clientX);
    if (onHandle) dv.focus({ preventScroll: true });
  });
  stage.addEventListener('pointermove', (e) => {
    if (pend && pend.id === e.pointerId) {
      const dx = Math.abs(e.clientX - pend.x), dy = Math.abs(e.clientY - pend.y);
      if (dx > 6 && dx > dy) { pend = null; begin(e); } else if (dy > 10) { pend = null; return; } else return;
    }
    if (dragId === e.pointerId) { e.preventDefault(); move(e.clientX); }
  });
  stage.addEventListener('pointerup', (e) => { if (pend && pend.id === e.pointerId) { move(e.clientX); } pend = null; });
  stage.addEventListener('pointercancel', () => { pend = null; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, end));
  // touch: once a drag is underway, block the default (scroll / edge swipe) entirely
  let tx = 0, ty = 0, horiz = null;
  stage.addEventListener('touchstart', (e) => { if (!isSplit()) return; const t = e.touches[0]; tx = t.clientX; ty = t.clientY; horiz = e.target.closest('#divider') ? true : null; if (horiz) e.preventDefault(); }, { passive: false });
  stage.addEventListener('touchmove', (e) => {
    if (!isSplit()) return; const t = e.touches[0];
    const dx = Math.abs(t.clientX - tx), dy = Math.abs(t.clientY - ty);
    if (horiz === null && (dx > 6 || dy > 6)) horiz = dx > dy;
    if (horiz && e.cancelable) e.preventDefault();
  }, { passive: false });
  stage.addEventListener('touchend', () => { horiz = null; });
  // trackpad: a two-finger sideways swipe over the stage moves the divider instead of going back a page
  stage.addEventListener('wheel', (e) => {
    if (!isSplit() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); const r = stage.getBoundingClientRect();
    st.split = Math.min(95, Math.max(5, st.split + e.deltaX / r.width * 100)); render();
  }, { passive: false });
  ['dragstart', 'selectstart', 'contextmenu'].forEach(t => stage.addEventListener(t, (e) => { if (isSplit()) e.preventDefault(); }));
  dv.addEventListener('keydown', (e) => {
    const k = e.key; let v = st.split;
    if (k === 'ArrowLeft' || k === 'ArrowDown') v -= e.shiftKey ? 10 : 2; else if (k === 'ArrowRight' || k === 'ArrowUp') v += e.shiftKey ? 10 : 2;
    else if (k === 'Home') v = 5; else if (k === 'End') v = 95; else return;
    e.preventDefault(); st.split = Math.min(95, Math.max(5, v)); render();
  });
  // custom hex
  $('#custom').addEventListener('submit', (e) => {
    e.preventDefault(); let hx = $('#cx').value.trim(); if (!hx.startsWith('#')) hx = '#' + hx;
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hx)) { toast('Enter a hex like #C9B8A6'); return; }
    if (hx.length === 4) hx = '#' + hx.slice(1).split('').map(c => c + c).join('');
    const fam = $('#cfam').value; const n = $('#cname').value.trim() || `Custom ${hx.toUpperCase()}`;
    const c = { id: 'custom-' + hx.slice(1).toLowerCase() + '-' + fam, name: n, hex: hx.toLowerCase(), ut: CUSTOM_FAMILIES[fam], group: 'Custom' };
    st.custom = st.custom.filter(x => x.id !== c.id); st.custom.unshift(c);
    if (st.slot === 'floor') st.slot = 'wall'; st[st.slot] = c.id; buildPicker(); render(); toast(`${n} applied to ${st.slot}`);
  });
}
function init() {
  ['roomA', 'roomB', 'flow1', 'flow2', 'flow3'].forEach(id => { $('#' + id).insertAdjacentHTML('afterbegin', roomSVG(id, { hall: id === 'flow2' })); });
  bind(); buildPicker(); render();
}
init();
window.__nook = { simulate, lrv, LIGHTS };
})();

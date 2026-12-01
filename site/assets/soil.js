/* Nookworks · Soil Mix Calculator */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); };
const IN3 = { cups: 14.4375, quarts: 57.75, liters: 61.0237, gallons: 231 };
const SHAPES = { standard: { h: 1.0, b: 0.75, label: 'Standard' }, deep: { h: 1.3, b: 0.8, label: 'Deep' }, shallow: { h: 0.45, b: 0.65, label: 'Shallow bowl' } };
const MATERIALS = { plastic: 'Nursery plastic', terracotta: 'Terracotta', glazed: 'Glazed ceramic' };
const HUMID = { dry: 'Dry home (<40%)', avg: 'Average', humid: 'Humid (>60%)' };
const FAMILIES = ['Aroids', 'Calatheas', 'Ficus', 'Succulents', 'Ferns', 'Orchids', 'Hoyas & epiphytes', 'Easy care'];

let D;
const st = { plant: 'monstera-deliciosa', pot: 6, custom: 7, shape: 'standard', gal: 2, mat: 'plastic', hum: 'avg', unit: 'cups', off: new Set(), family: null };

/* ---------- math ---------- */
function potVolumeIn3() {
  if (st.pot === 'bulk') return st.gal * IN3.gallons;
  const d = st.pot === 'custom' ? st.custom : st.pot; const s = SHAPES[st.shape];
  const R = d / 2, r = R * s.b, hgt = d * s.h;               // truncated cone (frustum)
  return Math.PI * hgt / 3 * (R * R + R * r + r * r);
}
function addToGroup(pct, groups, pts) {
  const present = Object.keys(pct).filter(k => groups.includes(D.ingredients[k].group));
  const tgt = present.length ? present : [groups.includes('moist') ? 'coco' : 'perlite'];
  const tot = tgt.reduce((a, k) => a + (pct[k] || 0), 0) || 1;
  tgt.forEach(k => pct[k] = (pct[k] || 0) + pts * ((pct[k] || 0) / tot || 1 / tgt.length));
}
function recipe() {
  const a = D.archetypes[plant().archetype];
  const sum = Object.values(a.parts).reduce((x, y) => x + y, 0);
  let pct = {}; for (const [k, v] of Object.entries(a.parts)) pct[k] = v / sum * 100;
  const notes = [];
  if (st.pot !== 'bulk') {
    if (st.mat === 'terracotta') { addToGroup(pct, ['moist'], 10); notes.push('Terracotta pulls water out through its walls, so the mix gets about 10% more water-holding material.'); }
    if (st.mat === 'plastic') { addToGroup(pct, ['air', 'chunk'], 10); notes.push("Plastic nursery pots don't breathe, so the mix gets about 10% more bark and perlite for air."); }
    if (st.mat === 'glazed') { addToGroup(pct, ['air', 'chunk'], 5); notes.push("Glazed ceramic doesn't breathe either, so the mix gets about 5% more bark and perlite."); }
  }
  if (st.hum === 'dry') { addToGroup(pct, ['moist'], 5); notes.push('In a dry home the mix gets about 5% more coir or peat so it dries out more slowly.'); }
  if (st.hum === 'humid') { addToGroup(pct, ['air'], 5); notes.push('In a humid home the mix gets about 5% more perlite or pumice so it dries out faster.'); }
  // "use what you have": move each missing ingredient's share to its closest available substitute
  for (const k of Object.keys(pct)) {
    if (!st.off.has(k)) continue;
    const share = pct[k]; delete pct[k];
    const alt = D.ingredients[k].alts.find(x => !st.off.has(x) && !(a.avoid || []).includes(x));
    if (alt) { pct[alt] = (pct[alt] || 0) + share; notes.push(`No ${D.ingredients[k].short.toLowerCase()}? Its share goes to ${D.ingredients[alt].short.toLowerCase()}.`); }
    else { const rest = Object.keys(pct); const t = rest.reduce((x, y) => x + pct[y], 0); rest.forEach(r => pct[r] += share * pct[r] / t); notes.push(`No ${D.ingredients[k].short.toLowerCase()}, and none of its substitutes are checked, so its share is spread across the rest.`); }
  }
  const tot = Object.values(pct).reduce((x, y) => x + y, 0);
  for (const k in pct) pct[k] = pct[k] / tot * 100;
  const order = ['bark', 'charcoal', 'pumice', 'perlite', 'grit', 'sphagnum', 'coco', 'peat', 'soil', 'castings'];
  const list = Object.entries(pct).filter(([, v]) => v > 0.05).sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0]));
  return { list, notes, arch: a };
}
const plant = () => (st.plant === 'custom' && st.cp) ? st.cp : D.plants.find(p => p.slug === st.plant);
function frac(x) { // nearest 1/4
  const q = Math.round(x * 4) / 4; const w = Math.floor(q), f = q - w;
  const fs = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[f];
  if (q === 0) return '< ¼'; return (w ? w : '') + (fs ? (w ? ' ' : '') + fs : '') || '0';
}
function amount(in3, unit) {
  if (unit === 'cups') { const c = in3 / IN3.cups; return c >= 20 ? `${Math.round(c)} cups` : `${frac(c)} cup${c > 1.125 ? 's' : ''}`; }
  if (unit === 'quarts') { const q = in3 / IN3.quarts; return q < 0.25 ? `${frac(q * 4)} cup${q * 4 > 1.125 ? 's' : ''}` : `${frac(q)} qt`; }
  if (unit === 'liters') { const l = in3 / IN3.liters; return l < 1 ? `${Math.round(l * 10) * 100 || 50} ml` : `${(Math.round(l * 10) / 10).toFixed(1)} L`; }
  return '';
}
function totalText(v) {
  const c = v / IN3.cups, q = v / IN3.quarts, l = v / IN3.liters;
  return `${c >= 20 ? Math.round(c) : frac(c)} cups · ${(Math.round(q * 4) / 4)} qt · ${l.toFixed(1)} L`;
}

/* ---------- jar ---------- */
const PAT = {
  chunks: (c) => `<rect width="14" height="14" fill="${c}"/><path d="M1 3h5v3H1zM8 8h5v4H8zM9 1h3v3H9zM2 9h4v3H2z" fill="#000" opacity=".22"/><path d="M2 3h3v1H2zM9 8h3v1H9z" fill="#fff" opacity=".18"/>`,
  speckle: (c) => `<rect width="10" height="10" fill="${c}"/><circle cx="2" cy="3" r="1.4" fill="#d9d5cb"/><circle cx="7" cy="7" r="1.6" fill="#ffffff"/><circle cx="7.5" cy="2" r=".8" fill="#cfcac0"/>`,
  gravel: (c) => `<rect width="10" height="10" fill="${c}"/><circle cx="3" cy="3" r="2" fill="#000" opacity=".12"/><circle cx="7.5" cy="7" r="1.8" fill="#fff" opacity=".22"/>`,
  sand: (c) => `<rect width="6" height="6" fill="${c}"/><rect x="1" y="1" width="1" height="1" fill="#000" opacity=".25"/><rect x="4" y="3" width="1" height="1" fill="#fff" opacity=".3"/>`,
  fiber: (c) => `<rect width="12" height="12" fill="${c}"/><path d="M0 4q3-2 6 0t6 0M0 10q3-2 6 0t6 0" stroke="#000" stroke-opacity=".22" fill="none"/>`,
  fine: (c) => `<rect width="6" height="6" fill="${c}"/><rect x="2" y="2" width="1" height="1" fill="#fff" opacity=".12"/>`,
  crumb: (c) => `<rect width="8" height="8" fill="${c}"/><circle cx="2" cy="2" r="1" fill="#000" opacity=".35"/><circle cx="6" cy="5" r="1.2" fill="#5a4636" opacity=".6"/>`,
};
function jarSVG(list) {
  const top = 46, bottom = 246, H = bottom - top;
  let defs = '', bands = '', y = bottom;
  list.forEach(([k, v]) => {
    const ing = D.ingredients[k]; const sz = { chunks: 14, speckle: 10, gravel: 10, sand: 6, fiber: 12, fine: 6, crumb: 8 }[ing.texture];
    defs += `<pattern id="p-${k}" width="${sz}" height="${sz}" patternUnits="userSpaceOnUse">${PAT[ing.texture](ing.color)}</pattern>`;
    const hh = H * v / 100; y -= hh;
    bands += `<rect x="18" y="${y.toFixed(2)}" width="124" height="${(hh + 0.6).toFixed(2)}" fill="url(#p-${k})"/>`;
  });
  return `<svg viewBox="0 0 160 260" role="img" aria-label="Mixing jar showing layers: ${list.map(([k, v]) => `${Math.round(v)}% ${D.ingredients[k].short}`).join(', ')}">
    <defs>${defs}<clipPath id="jarclip"><path d="M24 44h112a8 8 0 0 1 8 8v178a18 18 0 0 1-18 18H34a18 18 0 0 1-18-18V52a8 8 0 0 1 8-8z"/></clipPath>
    <linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".18" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
    <rect x="30" y="20" width="100" height="18" rx="5" fill="#6b7b6f"/><rect x="26" y="34" width="108" height="10" rx="4" fill="#4f5d53"/>
    <g clip-path="url(#jarclip)"><rect x="0" y="0" width="160" height="260" fill="#f4f7f5"/>${bands}<rect x="0" y="0" width="160" height="260" fill="url(#glass)"/></g>
    <path d="M24 44h112a8 8 0 0 1 8 8v178a18 18 0 0 1-18 18H34a18 18 0 0 1-18-18V52a8 8 0 0 1 8-8z" fill="none" stroke="#2c3a31" stroke-width="2.5"/>
    <path d="M28 70v120" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/></svg>`;
}

/* ---------- render ---------- */
function render() {
  const p = plant(); const { list, notes, arch } = recipe(); const vol = potVolumeIn3();
  $('#plant-name').textContent = p.name; $('#plant-latin').textContent = p.latin;
  $('#mix-name').textContent = arch.name; $('#mix-blurb').textContent = arch.blurb;
  $('#q').value = '';
  $('#jar').innerHTML = jarSVG(list);
  const potLabel = st.pot === 'bulk' ? `${st.gal}-gallon bulk bin` : `${st.pot === 'custom' ? st.custom : st.pot}" ${SHAPES[st.shape].label.toLowerCase()} ${MATERIALS[st.mat].toLowerCase()} pot`;
  $('#total').textContent = `${potLabel}: about ${totalText(vol)} of mix`;
  const lines = $('#lines'); lines.innerHTML = '';
  list.forEach(([k, v]) => {
    const ing = D.ingredients[k];
    lines.insertAdjacentHTML('beforeend', `<li><span class="sw" style="background:${ing.color}"></span><span class="amt">${st.unit === 'pct' ? Math.round(v) + '%' : esc(amount(vol * v / 100, st.unit))}</span><span class="ing">${esc(ing.name)}<small>${Math.round(v)}%</small></span></li>`);
  });
  // ingredient checklist (everything the base recipe + substitutes could use)
  const base = Object.keys(arch.parts);
  const used = new Set([...base, ...base.flatMap(k => D.ingredients[k].alts.filter(x => !(arch.avoid || []).includes(x)).slice(0, 2))]);
  const have = $('#have'); have.innerHTML = '';
  [...used].forEach(k => have.insertAdjacentHTML('beforeend', `<label class="have-item"><input type="checkbox" data-k="${k}" ${st.off.has(k) ? '' : 'checked'}><span>${esc(D.ingredients[k].short)}</span></label>`));
  $$('#have input').forEach(cb => cb.addEventListener('change', () => { cb.checked ? st.off.delete(cb.dataset.k) : st.off.add(cb.dataset.k); render(); }));
  $('#adjust').innerHTML = notes.length ? notes.map(n => `<li>${esc(n)}</li>`).join('') : '<li>No adjustments. This is the base recipe.</li>';
  $('#care-water').textContent = arch.water; $('#care-ph').textContent = arch.ph; $('#care-pests').textContent = arch.pests;
  $('#care-tip').textContent = p.tip || ''; $('#care-tip').hidden = !p.tip;
  $('#seo-link').hidden = !!p.custom; if (!p.custom) { $('#seo-link').href = `../soil-mix/${p.slug}/`; $('#seo-link').textContent = `Permanent page for ${p.name} soil mix`; }
  renderEst(p);
  // label
  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  $('#label').innerHTML = `<div class="lbl-top"><strong>${esc(p.name)}</strong><span>${esc(date)}</span></div><div class="lbl-mix">${esc(arch.name)}</div>
    <div class="lbl-bar">${list.map(([k, v]) => `<i style="flex:${v};background:${D.ingredients[k].color}" title="${esc(D.ingredients[k].short)}"></i>`).join('')}</div>
    <ul>${list.map(([k, v]) => `<li><b>${Math.round(v)}%</b> ${esc(D.ingredients[k].short)}</li>`).join('')}</ul>
    <div class="lbl-foot">${esc(potLabel)} · ${esc(arch.water)}</div>`;
  // pressed states
  $$('#pots button').forEach(b => b.setAttribute('aria-pressed', String(String(st.pot) === b.dataset.v)));
  $$('#shape button').forEach(b => b.setAttribute('aria-pressed', String(st.shape === b.dataset.v)));
  $$('#gal button').forEach(b => b.setAttribute('aria-pressed', String(String(st.gal) === b.dataset.v)));
  $$('#mat button').forEach(b => b.setAttribute('aria-pressed', String(st.mat === b.dataset.v)));
  $$('#hum button').forEach(b => b.setAttribute('aria-pressed', String(st.hum === b.dataset.v)));
  $$('#units button').forEach(b => b.setAttribute('aria-pressed', String(st.unit === b.dataset.v)));
  $('#shape').hidden = st.pot === 'bulk'; $('#gal').hidden = st.pot !== 'bulk'; $('#custom-wrap').hidden = st.pot !== 'custom';
  $('#mat').classList.toggle('dim', st.pot === 'bulk');
  $$('.fam-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === st.family)));
  history.replaceState(null, '', '?' + toQuery());
  document.title = `${p.name} soil mix calculator · Nookworks`;
}
function toQuery() {
  const q = new URLSearchParams({ plant: st.plant, pot: st.pot, shape: st.shape, mat: st.mat, hum: st.hum, unit: st.unit });
  if (st.plant === 'custom' && st.cp) { q.set('name', st.cp.name); q.set('g', st.cp.archetype); if (st.cp.latin) q.set('latin', st.cp.latin); if (st.cp.why) q.set('why', st.cp.why); }
  if (st.pot === 'bulk') q.set('gal', st.gal); if (st.pot === 'custom') q.set('d', st.custom);
  if (st.off.size) q.set('skip', [...st.off].join(','));
  return q.toString();
}
function fromQuery() {
  const q = new URLSearchParams(location.search);
  if (q.get('plant') && D.plants.some(p => p.slug === q.get('plant'))) st.plant = q.get('plant');
  if (q.get('plant') === 'custom' && q.get('name') && D.archetypes[q.get('g')]) { st.plant = 'custom'; st.cp = makeCustom(q.get('name').slice(0, 60), q.get('g'), (q.get('latin') || '').slice(0, 80), (q.get('why') || 'picked').slice(0, 120)); }
  const pot = q.get('pot'); if (pot) st.pot = pot === 'bulk' || pot === 'custom' ? pot : (+pot || 6);
  if (q.get('d')) st.custom = Math.min(36, Math.max(2, +q.get('d') || 7));
  if (SHAPES[q.get('shape')]) st.shape = q.get('shape'); if (MATERIALS[q.get('mat')]) st.mat = q.get('mat');
  if (HUMID[q.get('hum')]) st.hum = q.get('hum'); if (['cups', 'quarts', 'liters', 'pct'].includes(q.get('unit'))) st.unit = q.get('unit');
  if (q.get('gal')) st.gal = +q.get('gal') || 2;
  if (q.get('skip')) q.get('skip').split(',').filter(k => D.ingredients[k]).forEach(k => st.off.add(k));
}

/* ---------- search ---------- */
function buildSearch() {
  const q = $('#q'), box = $('#results');
  let idx = -1;
  const show = () => {
    const t = q.value.trim().toLowerCase();
    let list = D.plants.filter(p => (!st.family || p.family === st.family) && (!t || (p.name + ' ' + p.latin + ' ' + p.family).toLowerCase().includes(t)));
    if (!t && !st.family) { box.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
    box.innerHTML = (list.length ? list.map((p, i) => `<li role="option" id="opt-${i}" data-slug="${p.slug}" aria-selected="false"><strong>${esc(p.name)}</strong> <span>${esc(p.latin)}</span></li>`).join('') : '<li class="none">Not one of our profiled plants.</li>')
      + (t.length > 1 ? `<li role="option" id="opt-own" class="own-opt" data-own="${esc(q.value.trim())}" aria-selected="false">＋ Get a mix for “${esc(q.value.trim())}” <span>(estimate by plant group)</span></li>` : '');
    box.hidden = false; q.setAttribute('aria-expanded', 'true'); idx = -1;
  };
  const pick = (slug) => { st.plant = slug; st.cp = null; st.off.clear(); box.hidden = true; q.setAttribute('aria-expanded', 'false'); st.family = null; render(); q.blur(); $('#recipe').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  q.addEventListener('input', show); q.addEventListener('focus', () => { if (q.value) show(); });
  q.addEventListener('keydown', (e) => {
    const opts = $$('li[role=option]', box);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!opts.length) return; idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === idx))); q.setAttribute('aria-activedescendant', opts[idx].id); opts[idx].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); const o = opts[idx] || opts[0]; if (o) o.dataset.own !== undefined ? own(o.dataset.own) : pick(o.dataset.slug); }
    if (e.key === 'Escape') { box.hidden = true; }
  });
  box.addEventListener('click', (e) => { const li = e.target.closest('li[data-slug]'); if (li) pick(li.dataset.slug); const o = e.target.closest('li[data-own]'); if (o) own(o.dataset.own); });
  const own = (txt) => { box.hidden = true; q.setAttribute('aria-expanded', 'false'); q.blur(); lookupPlant(txt); };
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.hidden = true; });
  const chips = $('#fams');
  FAMILIES.forEach(f => chips.insertAdjacentHTML('beforeend', `<button class="chip fam-chip" data-f="${esc(f)}" aria-pressed="false">${esc(f)}</button>`));
  $$('.fam-chip').forEach(b => b.addEventListener('click', () => { st.family = st.family === b.dataset.f ? null : b.dataset.f; $$('.fam-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.f === st.family))); q.focus(); show(); }));
}

/* ---------- your own plant ---------- */
const GROUPS = [
  ['gritty', 'Succulent or cactus'], ['chunky-aroid', 'Aroid or climber'], ['fern', 'Fern'], ['orchid', 'Orchid or epiphyte'],
  ['carnivorous', 'Carnivorous'], ['airy-moist', 'Thin-leaf tropical'], ['woody', 'Tree, shrub or ficus'],
  ['arid-tropical', 'Tough & drought-proof'], ['everyday', 'Not sure: everyday mix'],
];
const GROUP_NAME = Object.fromEntries(GROUPS);
let L = null;
const loadLookup = () => L ? Promise.resolve(L) : fetch('lookup.json').then(r => r.json()).then(j => (L = j));
const SMALL = new Set(['of', 'the', 'and', 'in', 'a', 'on', 'de', 'for']);
const titleCase = (s) => s.replace(/\s+/g, ' ').trim().split(' ').map((w, i) => (i && SMALL.has(w.toLowerCase())) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
function makeCustom(name, arch, latin, why) {
  const g = (latin || '').split(/\s+/).filter(w => w !== '×' && w !== 'x')[0] || '';
  const note = L && L.notes && L.notes[g.toLowerCase()];
  return { slug: 'custom', custom: true, name: titleCase(name), latin: latin || '', archetype: arch, why, family: 'Your plant',
    tip: note || `${GROUP_NAME[arch] || 'This group'} plants usually do well in this mix. Watch how fast the pot dries for the first few weeks and adjust.` };
}
function renderEst(p) {
  const box = $('#est'); box.hidden = !p.custom; if (!p.custom) return;
  const a = D.archetypes[p.archetype];
  $('#est-why').innerHTML = `<strong>${esc(p.name)}</strong> isn't one of our ${D.plants.length} profiled plants. ${esc(p.why || '')} So it gets the <strong>${esc(a.name)}</strong>. Treat the amounts as a starting point, not a species-specific recipe.`;
  $('#groups').innerHTML = GROUPS.map(([k, l]) => `<button class="chip" data-g="${k}" aria-pressed="${k === p.archetype}">${esc(l)}</button>`).join('');
  $$('#groups button').forEach(b => b.addEventListener('click', () => {
    st.cp = makeCustom(p.name, b.dataset.g, p.latin, `You picked "${GROUP_NAME[b.dataset.g]}".`); st.off.clear(); render();
  }));
}
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`"“”]/g, '').replace(/[^a-z×\s-]/g, ' ').replace(/\s+/g, ' ').trim();
async function gbif(name) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
  const get = (u) => fetch(u, { signal: ctl.signal }).then(r => r.ok ? r.json() : null);
  try {
    const m = await get(`https://api.gbif.org/v1/species/match?kingdom=Plantae&name=${encodeURIComponent(name)}`);
    if (m && m.matchType && m.matchType !== 'NONE' && m.kingdom === 'Plantae' && (m.genus || m.family)) return { genus: m.genus, family: m.family, sci: m.species || m.canonicalName || m.genus };
    const v = await get(`https://api.gbif.org/v1/species/search?datasetKey=d7dddbf4-2cf0-4f39-9b2a-bb099caae36c&qField=VERNACULAR&limit=5&q=${encodeURIComponent(name)}`);
    const hit = v && (v.results || []).find(r => r.kingdom === 'Plantae' && (r.genus || r.family));
    if (hit) return { genus: hit.genus, family: hit.family, sci: hit.species || hit.canonicalName || hit.genus };
  } catch (e) { return { error: true }; } finally { clearTimeout(t); }
  return null;
}
async function lookupPlant(raw) {
  const name = String(raw || '').trim().slice(0, 60); if (name.length < 2) { toast('Type a plant name first'); return; }
  const n = norm(name);
  // 1) one of our profiled plants after all?
  const known = D.plants.find(p => norm(p.name) === n || norm(p.latin) === n || norm(p.latin).startsWith(n + ' '));
  if (known) { st.plant = known.slug; st.cp = null; st.off.clear(); render(); $('#recipe').scrollIntoView({ behavior: 'smooth', block: 'start' }); toast(`${known.name} is on our list`); return; }
  const est = $('#est'); est.hidden = false; est.classList.add('loading'); $('#est-why').textContent = `Looking up ${name}…`; $('#groups').innerHTML = '';
  try { await loadLookup(); } catch (e) { L = { genera: {}, families: {}, species: {}, common: {}, notes: {} }; }
  const cn = L.common[n] || L.common[n.replace(/s$/, '')] || L.common[n.replace(/ plant$/, '')];
  const sci = cn || name; const words = norm(sci).split(' ').filter(w => w !== '×' && w !== 'x');
  const genus = words[0] || '', sp = words.slice(0, 2).join(' ');
  let arch = null, why = '', latin = cn || '';
  if (L.species[sp]) { arch = L.species[sp]; latin = latin || titleCase(sp).replace(/ (\S+)$/, (m, a) => ' ' + a.toLowerCase()); why = `We know ${latin} specifically.`; }
  else if (L.genera[genus]) { arch = L.genera[genus]; latin = latin || (words.length > 1 ? titleCase(genus) + ' ' + words.slice(1).join(' ') : titleCase(genus)); why = `${cn ? `"${name}" is ${cn}. ` : ''}Its genus, ${titleCase(genus)}, belongs with the ${GROUP_NAME[arch].toLowerCase()} group.`; }
  else {
    $('#est-why').textContent = `Checking the GBIF plant database for ${name}…`;
    const g = await gbif(cn || name);
    if (g && !g.error) {
      const gk = (g.genus || '').toLowerCase(), fk = (g.family || '').toLowerCase();
      latin = g.sci || '';
      if (L.genera[gk]) { arch = L.genera[gk]; why = `GBIF matched it to ${g.sci} (genus ${g.genus}), which belongs with the ${GROUP_NAME[arch].toLowerCase()} group.`; }
      else if (L.families[fk]) { arch = L.families[fk]; why = `GBIF matched it to ${g.sci}, family ${g.family}. Most of that family does well in the ${GROUP_NAME[arch].toLowerCase()} group.`; }
      else if (g.family) why = `GBIF matched it to ${g.sci} (family ${g.family}), but we don't have a group for that family yet.`;
    } else if (g && g.error) why = `We couldn't reach the GBIF plant database just now.`;
  }
  est.classList.remove('loading');
  if (!arch) {
    st.pending = { name, latin };
    $('#est-why').innerHTML = `${esc(why || `We couldn't place "${name}" in our table or in GBIF.`)} Pick the group that sounds closest and we'll build the mix:`;
    $('#est-ask').hidden = true;
    $('#groups').innerHTML = GROUPS.map(([k, l]) => `<button class="chip" data-g="${k}" aria-pressed="false">${esc(l)}</button>`).join('');
    $$('#groups button').forEach(b => b.addEventListener('click', () => { $('#est-ask').hidden = false; st.plant = 'custom'; st.cp = makeCustom(name, b.dataset.g, latin, `You picked "${GROUP_NAME[b.dataset.g]}".`); st.off.clear(); render(); }));
    return;
  }
  $('#est-ask').hidden = false;
  st.plant = 'custom'; st.cp = makeCustom(name, arch, latin, why); st.off.clear(); render();
  $('#own').open = false; $('#est').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- label export ---------- */
function labelPNG() {
  const p = plant(); const { list, arch } = recipe();
  const W = 900, H = 520, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2f6b4f'; x.lineWidth = 6; x.strokeRect(12, 12, W - 24, H - 24);
  x.fillStyle = '#1f1d1a'; x.font = '800 44px system-ui, sans-serif'; x.fillText(p.name, 44, 86);
  x.font = '500 24px system-ui, sans-serif'; x.fillStyle = '#5d5850'; x.fillText(arch.name + '  ·  ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), 44, 126);
  let bx = 44; const bw = W - 88; list.forEach(([k, v]) => { x.fillStyle = D.ingredients[k].color; const w = bw * v / 100; x.fillRect(bx, 156, w, 40); bx += w; });
  x.strokeStyle = '#1f1d1a'; x.lineWidth = 2; x.strokeRect(44, 156, bw, 40);
  x.font = '600 26px system-ui, sans-serif';
  list.forEach(([k, v], i) => { const col = i % 2, row = Math.floor(i / 2); const px = 44 + col * 420, py = 250 + row * 44; x.fillStyle = D.ingredients[k].color; x.fillRect(px, py - 22, 26, 26); x.strokeRect(px, py - 22, 26, 26); x.fillStyle = '#1f1d1a'; x.fillText(`${Math.round(v)}%  ${D.ingredients[k].short}`, px + 40, py); });
  x.font = '500 20px system-ui, sans-serif'; x.fillStyle = '#5d5850'; x.fillText(arch.water, 44, H - 70); x.fillText('Made with Nookworks Soil Mix Calculator', 44, H - 40);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${p.slug}-soil-label.png`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Label saved'); });
}

/* ---------- texture guide ---------- */
function textureTiles() {
  const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tile = (kind) => {
    const r = rnd({ fine: 7, coarse: 11, perlite: 23, pumice: 31 }[kind]); let s = '';
    const bg = { fine: '#5a3b24', coarse: '#3b2616', perlite: '#3d2e24', pumice: '#3d2e24' }[kind];
    const n = { fine: 260, coarse: 34, perlite: 70, pumice: 60 }[kind];
    for (let i = 0; i < n; i++) {
      const cx = r() * 200, cy = r() * 130;
      if (kind === 'fine') s += `<rect x="${cx}" y="${cy}" width="${3 + r() * 5}" height="${2 + r() * 3}" fill="${['#8a5a36', '#6e4527', '#a06c43'][i % 3]}" transform="rotate(${r() * 90} ${cx} ${cy})"/>`;
      if (kind === 'coarse') s += `<rect x="${cx}" y="${cy}" width="${14 + r() * 16}" height="${8 + r() * 10}" rx="2" fill="${['#8a5a36', '#7a4c2c', '#9c6a40'][i % 3]}" stroke="#2b1a0e" transform="rotate(${r() * 60 - 30} ${cx} ${cy})"/>`;
      if (kind === 'perlite') s += `<circle cx="${cx}" cy="${cy}" r="${3 + r() * 5}" fill="#f6f4ee" stroke="#cfcac0"/>`;
      if (kind === 'pumice') s += `<path d="M${cx} ${cy}l${5 + r() * 4} ${-2 - r() * 3}l${4 + r() * 3} ${4 + r() * 3}l${-3} ${5 + r() * 3}l${-7 - r() * 3} ${0}z" fill="${['#cfc6b4', '#bfb5a1', '#d9d1c1'][i % 3]}" stroke="#8d8471"/>`;
    }
    return `<svg viewBox="0 0 200 130" role="img" aria-label="${kind} texture illustration"><rect width="200" height="130" fill="${bg}"/>${s}</svg>`;
  };
  $$('[data-tile]').forEach(el => el.innerHTML = tile(el.dataset.tile));
}

/* ---------- wire up ---------- */
function bind() {
  $$('#pots button').forEach(b => b.addEventListener('click', () => { const v = b.dataset.v; st.pot = v === 'bulk' || v === 'custom' ? v : +v; render(); }));
  $$('#shape button').forEach(b => b.addEventListener('click', () => { st.shape = b.dataset.v; render(); }));
  $$('#gal button').forEach(b => b.addEventListener('click', () => { st.gal = +b.dataset.v; render(); }));
  $$('#mat button').forEach(b => b.addEventListener('click', () => { st.mat = b.dataset.v; render(); }));
  $$('#hum button').forEach(b => b.addEventListener('click', () => { st.hum = b.dataset.v; render(); }));
  $$('#units button').forEach(b => b.addEventListener('click', () => { st.unit = b.dataset.v; render(); }));
  $('#custom-d').addEventListener('input', (e) => { const v = +e.target.value; if (v >= 2 && v <= 36) { st.custom = v; render(); } });
  $('#print').addEventListener('click', () => window.print());
  $('#save').addEventListener('click', labelPNG);
  $('#share').addEventListener('click', async () => {
    const url = location.href; const p = plant();
    if (navigator.share) { try { await navigator.share({ title: `${p.name} soil mix`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { prompt('Copy this link:', url); }
  });
  $('#reset-have').addEventListener('click', () => { st.off.clear(); render(); });
  $('#own-form').addEventListener('submit', (e) => { e.preventDefault(); lookupPlant($('#own-q').value); });
}
fetch('plants.json').then(r => r.json()).then(d => {
  D = d; $('#disclaimer').textContent = d.disclaimer;
  if (new URLSearchParams(location.search).get('plant') === 'custom') loadLookup().catch(() => {}).finally(() => { if (st.cp) { st.cp = makeCustom(st.cp.name, st.cp.archetype, st.cp.latin, st.cp.why); render(); } });
  fromQuery(); $('#custom-d').value = st.custom; buildSearch(); bind(); textureTiles(); render();
  $('#plant-count').textContent = d.plants.length;
}).catch(() => { $('#recipe').textContent = 'Could not load plant data. Please refresh.'; });
})();

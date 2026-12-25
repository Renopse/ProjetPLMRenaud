// ===== Sweet Valley — moteur de jeu (règles v1.4) =====
const TILES = DATA.tiles;
const TERR = { F: { n: 'Forêt', np: 'Forêts', c: '#2f7a3e' }, P: { n: 'Plaine', np: 'Plaines', c: '#e9c84a' },
               M: { n: 'Montagne', np: 'Montagnes', c: '#8d8c94' }, L: { n: 'Lande', np: 'Landes', c: '#a2569f' } };
// 5 items très connus, aux couleurs bien distinctes (rouge, orange, jaune, vert, bleu) : végétaux et animaux qu'on trouve dans une vallée
const ITEMS = { C: { n: 'Pomme', np: 'Pommes', e: '🍎', g: 'f', c: '#d62828' }, P: { n: 'Renard', np: 'Renards', e: '🦊', g: 'm', c: '#f08a24' }, T: { n: 'Tournesol', np: 'Tournesols', e: '🌻', g: 'm', c: '#f4c20d' },
                R: { n: 'Trèfle', np: 'Trèfles', e: '🍀', g: 'm', c: '#2e9e44' }, K: { n: 'Papillon', np: 'Papillons', e: '🦋', g: 'm', c: '#2b7bd6' } };
const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];   // voisin par bord k (hex à bord plat, y vers le bas)
const TURNS = 8;
const key = (q, r) => q + ',' + r;
const unkey = k => k.split(',').map(Number);
const neigh = (q, r) => DIRS.map(([dq, dr]) => [q + dq, r + dr]);

// ---------- objectifs : texte + famille
const FAMILY = {
  item1: 'items', six: 'items', noitem: 'absence', double: 'items', four: 'items',
  itemterr: 'surtuile',
  group3: 'terrain', motif: 'terrain', noterr: 'absence', least: 'absence',
  bridge: 'chemin', longpath: 'chemin', longriver: 'chemin', empty: 'chemin',
  items20: 'items', pair: 'items', adjitem: 'items', cluster4: 'defi',
  ten: 'defi', sixsix: 'defi',
  surround: 'terrain', perobj: 'divers', balance: 'chemin', territems: 'terrain', voyage: 'chemin', vadrouille: 'chemin',
  big: 'divers', pathterr: 'chemin', riverterr: 'chemin', allall: 'defi', wide: 'defi', narrow: 'divers'
};
// faces objectif de la partie (choisies au lancement) ; sinon, celles de la planche
let OBJMAP = null;
function objOf(id) { return (OBJMAP && OBJMAP[id]) || TILES[id].o; }
const IK = 'CPTRK', TK = 'FPML';
const PAIRS6 = [['F', 'P'], ['F', 'M'], ['F', 'L'], ['P', 'M'], ['P', 'L'], ['M', 'L']];
const one = k => () => [{ k }];
// catalogue : onglet « Objectifs » du tableau des auteurs (une ligne = un objectif précis, avec son nombre par défaut)
// items : A = Pomme, B = Renard, C = Tournesol, D = Trèfle, E = Papillon
const OBJROWS = [
  ...[...IK].map(i => ({ id: 'six_' + i, o: { k: 'six', i }, def: 3 })),
  { id: 'double', o: { k: 'double' }, def: 5 },
  { id: 'four', o: { k: 'four' }, def: 5 },
  { id: 'items20', o: { k: 'items20' }, def: 5 },
  ...[...IK].map(i => ({ id: 'pair_' + i, o: { k: 'pair', i }, def: 3 })),
  ...[...IK].map(i => ({ id: 'adjitem_' + i, o: { k: 'adjitem', i }, def: 3 })),
  ...[...IK].map(i => ({ id: 'cluster4_' + i, o: { k: 'cluster4', i }, def: 3 })),
  ...['M', 'P', 'L', 'F'].map(t => ({ id: 'noterr_' + t, o: { k: 'noterr', t }, def: 4 })),
  ...['C', 'P', 'T'].map(i => ({ id: 'noitem_' + i, o: { k: 'noitem', i }, def: 4 })),
  ...['M', 'P', 'L', 'F'].map(t => ({ id: 'least_' + t, o: { k: 'least', t }, def: 0 })),
  { id: 'group3', o: { k: 'group3' }, def: 5 },
  { id: 'motif_PM', o: { k: 'motif', a: 'P', b: 'M' }, def: 4 },
  { id: 'motif_LF', o: { k: 'motif', a: 'L', b: 'F' }, def: 4 },
  { id: 'surround', o: { k: 'surround' }, def: 5 },
  ...['P', 'L', 'M', 'F'].map(t => ({ id: 'territems_' + t, o: { k: 'territems', t }, def: 5 })),
  { id: 'empty', o: { k: 'empty' }, def: 5 },
  { id: 'bridge', o: { k: 'bridge' }, def: 5 },
  { id: 'longpath', o: { k: 'longpath' }, def: 5 },
  { id: 'longriver', o: { k: 'longriver' }, def: 5 },
  { id: 'voyage', o: { k: 'voyage' }, def: 5 },
  { id: 'vadrouille', o: { k: 'vadrouille' }, def: 5 },
  ...[...IK].map(i => ({ id: 'ten_' + i, o: { k: 'ten', i }, def: 2 })),
  { id: 'allall', o: { k: 'allall' }, def: 5 },
  { id: 'wide', o: { k: 'wide' }, def: 5 },
  ...[['C', 'L'], ['P', 'M'], ['T', 'P'], ['R', 'F'], ['K', 'L'], ['C', 'M'], ['P', 'P'], ['T', 'F'], ['R', 'L'], ['K', 'M']]
    .map(([i, t]) => ({ id: 'sixsix_' + i + t, o: { k: 'sixsix', i, t }, def: 1 }))
];
const DEFAULT_COUNTS = Object.fromEntries(OBJROWS.map(r => [r.id, r.def]));
const BASE_N = TILES.length;   // 125 faces paysage dessinées
// paquet de la partie : autant de tuiles que de faces objectif demandées.
// Moins de 125 : on retire des tuiles ; plus de 125 : on crée des tuiles paysage en reprenant
// des faces existantes, choisies pour garder les items et les terrains aussi équilibrés que possible.
function setupTiles(extra) { TILES.length = BASE_N; for (const b of (extra || [])) TILES.push(TILES[b]); }
function buildDeck(counts, rnd = Math.random) {
  counts = counts || DEFAULT_COUNTS;
  const inst = [];
  for (const r of OBJROWS) for (let c = 0; c < Math.max(0, Math.floor(counts[r.id] || 0)); c++) inst.push({ ...r.o });
  if (!inst.length) return buildDeck(DEFAULT_COUNTS, rnd);
  const N = inst.length, extra = [];
  if (N > BASE_N) {
    const itm = {}, pair = {}, ter = {}, used = {}, net = { r: 0, p: 0 };
    const add = T => { if (T.r.length) net.r++; if (T.p.length) net.p++; ter[T.t] = (ter[T.t] || 0) + 1; for (const i of T.i) { itm[i] = (itm[i] || 0) + 1; pair[T.t + i] = (pair[T.t + i] || 0) + 1; } };
    for (let b = 0; b < BASE_N; b++) add(TILES[b]);
    const sq = (m, keys) => { const xs = keys.map(k => m[k] || 0), mu = xs.reduce((a, x) => a + x, 0) / xs.length; return xs.reduce((a, x) => a + (x - mu) ** 2, 0); };
    const pk = [...TK].flatMap(t => [...IK].map(i => t + i));
    for (let n = BASE_N; n < N; n++) {
      let best = -1, bs = Infinity;
      for (const b of shuffle([...Array(BASE_N).keys()], rnd)) {
        const T = TILES[b], i2 = { ...itm }, p2 = { ...pair }, t2 = { ...ter };
        t2[T.t] = (t2[T.t] || 0) + 1; for (const i of T.i) { i2[i] = (i2[i] || 0) + 1; p2[T.t + i] = (p2[T.t + i] || 0) + 1; }
        const dr = net.r + (T.r.length ? 1 : 0) - net.p - (T.p.length ? 1 : 0);   // autant de rivières que de chemins
        const sc = (used[b] || 0) * 1e4 + sq(i2, [...IK]) + sq(p2, pk) + 2 * sq(t2, [...TK]) + 6 * dr * dr;
        if (sc < bs) { bs = sc; best = b; }
      }
      extra.push(best); used[best] = (used[best] || 0) + 1; add(TILES[best]);
    }
  }
  setupTiles(extra);
  const byT = { F: [], P: [], M: [], L: [] };
  for (let id = 0; id < TILES.length; id++) byT[TILES[id].t].push(id);
  for (const t in byT) shuffle(byT[t], rnd);
  const order = []; const tk = shuffle([...TK], rnd);
  while (order.length < TILES.length) for (const t of tk) if (byT[t].length) order.push(byT[t].pop());
  const ids = order.slice(0, N);
  const map = []; inst.forEach((o, i) => map[ids[i]] = o);
  const bad = id => { const o = map[id]; return o.i && [...TILES[id].i].filter(x => x === o.i).length >= 2; };
  for (const id of ids) if (bad(id)) {
    const sw = shuffle(ids.slice(), rnd).find(j => { if (j === id) return false; const a = map[id], b = map[j]; map[id] = b; map[j] = a; const ok = !bad(id) && !bad(j); map[id] = a; map[j] = b; return ok; });
    if (sw != null) { const a = map[id]; map[id] = map[sw]; map[sw] = a; }
  }
  return { objMap: map, extra, ids };
}
function countsTotal(counts) { return OBJROWS.reduce((a, r) => a + Math.max(0, Math.floor((counts || DEFAULT_COUNTS)[r.id] || 0)), 0); }
const FAMCOL = { items: '#f8d5c2', surtuile: '#e2d9f1', terrain: '#d5eac6', chemin: '#cfe4f3', defi: '#f5df98', divers: '#f2d6e2', absence: '#e1e6ea' };
const FAMNAME = { items: 'Items', surtuile: 'Items sur les tuiles', terrain: 'Terrains', chemin: 'Chemins et rivières', defi: 'Grands défis', divers: 'Divers', absence: 'Absence' };
function aucun(i) { return (ITEMS[i].g === 'm' ? 'aucun ' : 'aucune ') + ITEMS[i].n; }
function objInfo(o) {
  const I = o.i && ITEMS[o.i], T = o.t && TERR[o.t];
  switch (o.k) {
    case 'item1': return { pts: '+1', icon: I.e, txt: 'par ' + I.n };
    case 'six': return { pts: '+12', icon: '6× ' + I.e, txt: 'si au moins 6 × ' + I.n };
    case 'ten': return { pts: '+25', icon: '10× ' + I.e, txt: 'si au moins 10 × ' + I.n };
    case 'noitem': return { pts: '+10', icon: '0× ' + I.e, txt: 'si la Vallée n’a ' + aucun(o.i) };
    case 'noterr': return { pts: '+10', icon: '0× ⬢', iconCol: T.c, txt: 'si la Vallée n’a aucune tuile ' + T.n };
    case 'least': return { pts: '+10', icon: 'min ⬢', iconCol: T.c, txt: 'si la Vallée a le moins de ' + T.np + ' (ex aequo compris)' };
    case 'sixsix': return { pts: '+25', icon: '6× ' + I.e + ' & 6× ⬢', iconCol: T.c, txt: 'si au moins 6 × ' + I.n + ' et 6 tuiles ' + T.n };
    case 'itemterr': return { pts: '+4', icon: I.e + ' / ⬢', iconCol: T.c, txt: 'par ' + I.n + ' en ' + T.n };
    case 'double': return { pts: '+2', icon: '●●', txt: 'par tuile avec 2 fois le même item' };
    case 'four': return { pts: '+5', icon: '●●●●', txt: 'par tuile avec 4 items ou plus' };
    case 'empty': return { pts: '+3', icon: '∅', txt: 'par tuile sans rivière ni chemin' };
    case 'bridge': return { pts: '+4', icon: '⌒', txt: 'par pont (chemin sur une rivière)' };
    case 'longpath': return { pts: '+2', icon: '〰', txt: 'par tuile de votre plus long chemin' };
    case 'longriver': return { pts: '+2', icon: '≈', txt: 'par tuile de votre plus longue rivière' };
    case 'items20': return { pts: '+20', icon: '20×', txt: 'si la Vallée compte 20 items ou plus' };
    case 'pair': return { pts: '+4', icon: '2× ' + I.e, txt: 'par tuile avec au moins 2 ' + I.np };
    case 'adjitem': return { pts: '+3', icon: I.e + I.e, txt: 'par tuile à ' + I.n + ' voisine d’une tuile à ' + I.n };
    case 'cluster4': return { pts: '+12', icon: '4 ⬢ ' + I.e, txt: 'si 4 tuiles voisines portent chacune ' + (I.g === 'm' ? 'un ' : 'une ') + I.n };
    case 'group3': return { pts: '+3', icon: '3+ ⬢', txt: 'par groupe de 3 tuiles ou plus du même terrain' };
    case 'motif': return { pts: '+10', icon: '⬢⬢⬢⬢', motif: [o.a, o.b], txt: 'si la Vallée a le motif 2 ' + TERR[o.a].np + ' + 2 ' + TERR[o.b].np };
    case 'surround': return { pts: '+8', icon: '⬢✱', txt: 'par tuile entourée de ses 6 voisines' };
    case 'perobj': return { pts: '+2', icon: '★', txt: 'par objectif posé dans la Vallée (celui-ci compris)' };
    case 'balance': return { pts: '+10', icon: '≈ = 〰', txt: 'si autant de tuiles avec rivière que de tuiles avec chemin' };
    case 'territems': return { pts: '+1', icon: '●●● / ⬢', iconCol: T.c, txt: 'par item sur une tuile ' + T.n };
    case 'voyage': return { pts: '+15', icon: '≈ ⬢⬢⬢⬢', txt: 'si votre plus longue rivière passe par les 4 terrains' };
    case 'vadrouille': return { pts: '+15', icon: '〰 ⬢⬢⬢⬢', txt: 'si votre plus long chemin passe par les 4 terrains' };
    case 'big': return { pts: '+10', icon: '20 ⬢', txt: 'si la Vallée compte 20 tuiles ou plus (objectifs compris)' };
    case 'pathterr': return { pts: '+5', icon: '〰 / ⬢', iconCol: T.c, txt: 'par tuile ' + T.n + ' traversée par un chemin' };
    case 'riverterr': return { pts: '+5', icon: '≈ / ⬢', iconCol: T.c, txt: 'par tuile ' + T.n + ' traversée par une rivière' };
    case 'allall': return { pts: '+20', icon: '🍎🦊🌻🍀🦋', txt: 'si la Vallée a les 5 items et les 4 terrains' };
    case 'wide': return { pts: '+15', icon: '⟷ 8', txt: 'si 2 tuiles de la Vallée sont à 8 tuiles d’écart ou plus' };
    case 'narrow': return { pts: '+10', icon: '⟷ ≤' + o.w, txt: 'si la Vallée fait au plus ' + o.w + ' tuiles de large' };
  }
}
function objLabel(o) { const x = objInfo(o); return x.pts + ' ' + x.txt; }

// ---------- géométrie des tuiles posées
function rotEdges(segs, rot) { return segs.map(s => s.map(e => e < 0 ? e : (e + rot) % 6)); }
function cellsOf(v) { return Object.entries(v.cells).map(([k, c]) => { const [q, r] = unkey(k); return { q, r, k, id: c.id, rot: c.rot, T: TILES[c.id] }; }); }
function frontier(v) {
  const out = new Set();
  for (const k in v.cells) { const [q, r] = unkey(k); for (const [a, b] of neigh(q, r)) { const kk = key(a, b); if (!v.cells[kk]) out.add(kk); } }
  return [...out];
}

// composantes de terrain
let MEMO = null;   // cache pendant une évaluation de bot
function terrainComponents(v) {
  if (MEMO && MEMO.v === v && MEMO.comps) return MEMO.comps;
  const r = terrainComponents0(v); if (MEMO && MEMO.v === v) MEMO.comps = r; return r;
}
function terrainComponents0(v) {
  const seen = new Set(), comps = [];
  for (const k in v.cells) {
    if (seen.has(k)) continue;
    const t = TILES[v.cells[k].id].t, stack = [k], comp = []; seen.add(k);
    while (stack.length) {
      const c = stack.pop(); comp.push(c); const [q, r] = unkey(c);
      for (const [a, b] of neigh(q, r)) { const kk = key(a, b); if (!seen.has(kk) && v.cells[kk] && TILES[v.cells[kk].id].t === t) { seen.add(kk); stack.push(kk); } }
    }
    comps.push({ t, cells: comp });
  }
  return comps;
}
// plus long réseau (chemin 'p' ou rivière 'r') : nombre de tuiles d'un seul tenant
function longestNetwork(v, f) { return networks(v, f).reduce((m, c) => Math.max(m, c.size), 0); }
function networks(v, f) {
  if (MEMO && MEMO.v === v && MEMO[f]) return MEMO[f];
  const r = networks0(v, f); if (MEMO && MEMO.v === v) MEMO[f] = r; return r;
}
function networks0(v, f) {
  const nodes = [];  // {k, si, edges}
  const byCell = {};
  for (const c of cellsOf(v)) {
    rotEdges(c.T[f], c.rot).forEach((s, si) => { const n = { k: c.k, q: c.q, r: c.r, e: s.filter(e => e >= 0), i: nodes.length }; nodes.push(n); (byCell[c.k] = byCell[c.k] || []).push(n); });
  }
  const seen = new Set(), comps = [];
  for (const n0 of nodes) {
    if (seen.has(n0.i)) continue;
    const st = [n0], cells = new Set(); seen.add(n0.i);
    while (st.length) {
      const n = st.pop(); cells.add(n.k);
      for (const e of n.e) {
        const [dq, dr] = DIRS[e], nk = key(n.q + dq, n.r + dr);
        for (const m of (byCell[nk] || [])) if (!seen.has(m.i) && m.e.includes((e + 3) % 6)) { seen.add(m.i); st.push(m); }
      }
    }
    comps.push(cells);
  }
  return comps;
}
// largeur : plus grande étendue d'un bord à l'autre, en tuiles (plus grande distance entre deux tuiles + 1)
function valleyWidth(v) {
  const cs = Object.keys(v.cells).map(unkey); if (!cs.length) return 0;
  const span = f => { const xs = cs.map(f); return Math.max(...xs) - Math.min(...xs); };
  return Math.max(span(c => c[0]), span(c => c[1]), span(c => -c[0] - c[1])) + 1;
}
function voyageTerrains(v, f = 'r') {  // nb max de terrains traversés par un plus long réseau (rivière ou chemin)
  const cs = networks(v, f); if (!cs.length) return 0;
  const L = Math.max(...cs.map(c => c.size));
  return Math.max(...cs.filter(c => c.size === L).map(c => new Set([...c].map(k => TILES[v.cells[k].id].t)).size));
}
function hasMotif(v, a, b) {
  const terr = k => v.cells[k] ? TILES[v.cells[k].id].t : null;
  for (const k in v.cells) {
    const [q, r] = unkey(k), tx = terr(k);
    if (tx !== a && tx !== b) continue;
    for (let d = 0; d < 6; d++) {
      const yk = key(q + DIRS[d][0], r + DIRS[d][1]), ty = terr(yk);
      if (!ty) continue;
      if (!((tx === a && ty === b) || (tx === b && ty === a))) continue;   // petite diagonale : un de chaque
      const z = key(q + DIRS[(d + 1) % 6][0], r + DIRS[(d + 1) % 6][1]), w = key(q + DIRS[(d + 5) % 6][0], r + DIRS[(d + 5) % 6][1]);
      const tz = terr(z), tw = terr(w);
      if (!tz || !tw) continue;
      if ((tz === a && tw === b) || (tz === b && tw === a)) {
        // la paire de même terrain doit être côte à côte : X est voisin de Z et W, donc il faut que X et le voisin de même terrain se touchent (toujours vrai)
        return true;
      }
    }
  }
  return false;
}
function valleyStats(v) {
  const cs = cellsOf(v), items = { C: 0, P: 0, T: 0, R: 0, K: 0 }, terr = { F: 0, P: 0, M: 0, L: 0 };
  for (const c of cs) { terr[c.T.t]++; for (const ch of c.T.i) items[ch]++; }
  return { cs, items, terr };
}
// « le moins de » : nombre minimal de tuiles du terrain t dans les AUTRES Vallées de la partie (null hors partie)
let LAST_S = null;
function leastOthers(v, t) {
  const SS = LAST_S; if (!SS || !SS.valleys) return null;
  let m = Infinity;
  for (const w of SS.valleys) { if (w === v || String(w.owners) === String(v.owners)) continue; /* la Vallée elle-même, ou sa copie pendant la réflexion d'un bot */ let n = 0; for (const k in w.cells) if (TILES[w.cells[k].id].t === t) n++; m = Math.min(m, n); }
  return m === Infinity ? null : m;
}
// tuiles portant l'item i et voisines d'une autre tuile portant i ; plus grand groupe d'un seul tenant de tuiles portant i
function hasItem(v, k, i) { const c = v.cells[k]; return !!c && TILES[c.id].i.includes(i); }
function adjItemTiles(v, i) { let n = 0; for (const k in v.cells) { if (!hasItem(v, k, i)) continue; const [q, r] = unkey(k); if (neigh(q, r).some(([a, b]) => hasItem(v, key(a, b), i))) n++; } return n; }
function itemClusterMax(v, i) {
  const seen = new Set(); let best = 0;
  for (const k in v.cells) { if (seen.has(k) || !hasItem(v, k, i)) continue; let n = 0; const st = [k]; seen.add(k);
    while (st.length) { const c = st.pop(); n++; const [q, r] = unkey(c); for (const [a, b] of neigh(q, r)) { const kk = key(a, b); if (!seen.has(kk) && hasItem(v, kk, i)) { seen.add(kk); st.push(kk); } } }
    best = Math.max(best, n); }
  return best;
}
function scoreObjective(o, v, st) {
  st = st || valleyStats(v);
  const { cs, items, terr } = st;
  switch (o.k) {
    case 'item1': return items[o.i];
    case 'six': return items[o.i] >= 6 ? 12 : 0;
    case 'ten': return items[o.i] >= 10 ? 25 : 0;
    case 'noitem': return items[o.i] === 0 ? 10 : 0;
    case 'noterr': return terr[o.t] === 0 ? 10 : 0;
    case 'sixsix': return items[o.i] >= 6 && terr[o.t] >= 6 ? 25 : 0;
    case 'itemterr': return 4 * cs.filter(c => c.T.t === o.t).reduce((s, c) => s + [...c.T.i].filter(x => x === o.i).length, 0);
    case 'double': return 2 * cs.filter(c => new Set(c.T.i).size < c.T.i.length).length;
    case 'four': return 5 * cs.filter(c => c.T.i.length >= 4).length;
    case 'empty': return 3 * cs.filter(c => !c.T.r.length && !c.T.p.length).length;
    case 'bridge': return 4 * cs.filter(c => c.T.b).length;
    case 'group3': return 3 * terrainComponents(v).filter(c => c.cells.length >= 3).length;
    case 'motif': return hasMotif(v, o.a, o.b) ? 10 : 0;
    case 'longpath': return 2 * longestNetwork(v, 'p');
    case 'longriver': return 2 * longestNetwork(v, 'r');
    case 'least': { const m = leastOthers(v, o.t); return m != null && terr[o.t] <= m ? 10 : 0; }
    case 'items20': return Object.values(items).reduce((a, x) => a + x, 0) >= 20 ? 20 : 0;
    case 'pair': return 4 * cs.filter(c => [...c.T.i].filter(x => x === o.i).length >= 2).length;
    case 'adjitem': return 3 * adjItemTiles(v, o.i);
    case 'cluster4': return itemClusterMax(v, o.i) >= 4 ? 12 : 0;
    case 'surround': return 8 * cs.filter(c => neigh(c.q, c.r).every(([a, b]) => v.cells[key(a, b)])).length;
    case 'perobj': return 2 * v.objs.length;
    case 'balance': return cs.filter(c => c.T.r.length).length === cs.filter(c => c.T.p.length).length ? 10 : 0;
    case 'territems': return cs.filter(c => c.T.t === o.t).reduce((s, c) => s + c.T.i.length, 0);
    case 'voyage': return voyageTerrains(v) === 4 ? 15 : 0;
    case 'vadrouille': return voyageTerrains(v, 'p') === 4 ? 15 : 0;
    case 'big': return cs.length + v.objs.length >= 20 ? 10 : 0;
    case 'pathterr': return 5 * cs.filter(c => c.T.t === o.t && c.T.p.length).length;
    case 'riverterr': return 5 * cs.filter(c => c.T.t === o.t && c.T.r.length).length;
    case 'allall': return Object.values(items).every(x => x > 0) && Object.values(terr).every(x => x > 0) ? 20 : 0;
    case 'wide': return valleyWidth(v) >= 8 ? 15 : 0;
    case 'narrow': return valleyWidth(v) <= o.w ? 10 : 0;
  }
  return 0;
}
// score d'une Vallée : points de base (plus long chemin / plus longue rivière), bonus +15, objectifs
function scoreValley(v, S, vi) {
  if (S) LAST_S = S;
  const st = valleyStats(v);
  const lp = longestNetwork(v, 'p'), lr = longestNetwork(v, 'r');
  const base = [{ label: 'Plus long chemin : 1 pt par tuile', fam: 'chemin', base: true, pts: lp },
                { label: 'Plus longue rivière : 1 pt par tuile', fam: 'chemin', base: true, pts: lr }];
  if (S && S.longest) {
    if (S.longest.p.v === vi) base.push({ label: 'Bonus du plus long chemin (5 tuiles ou plus)', fam: 'defi', base: true, pts: 15 });
    if (S.longest.r.v === vi) base.push({ label: 'Bonus de la plus longue rivière (5 tuiles ou plus)', fam: 'defi', base: true, pts: 15 });
  }
  const det = v.objs.map(id => ({ id, label: objLabel(objOf(id)), fam: FAMILY[objOf(id).k], pts: scoreObjective(objOf(id), v, st) }));
  const all = base.concat(det);
  return { total: all.reduce((s, d) => s + d.pts, 0), det: all, objs: det, lp, lr, st };
}
// état d'avancement d'un objectif (pour l'affichage « validé »)
function objStatus(o, v, st) {
  st = st || valleyStats(v);
  const it = o.i ? st.items[o.i] : 0, te = o.t ? st.terr[o.t] : 0;
  switch (o.k) {
    case 'six': return { ok: it >= 6, prog: Math.min(it, 6) + '/6' };
    case 'ten': return { ok: it >= 10, prog: Math.min(it, 10) + '/10' };
    case 'sixsix': return { ok: it >= 6 && te >= 6, prog: Math.min(it, 6) + '/6 · ' + Math.min(te, 6) + '/6' };
    case 'noitem': return it ? { fail: true, prog: it + ' présent' + (it > 1 ? 's' : '') } : { ok: true, prog: 'aucun pour l’instant' };
    case 'noterr': return te ? { fail: true, prog: te + ' tuile' + (te > 1 ? 's' : '') } : { ok: true, prog: 'aucune pour l’instant' };
    case 'items20': { const n = Object.values(st.items).reduce((a, x) => a + x, 0); return { ok: n >= 20, prog: Math.min(n, 20) + '/20 items' }; }
    case 'cluster4': { const n = itemClusterMax(v, o.i); return { ok: n >= 4, prog: 'groupe de ' + Math.min(n, 4) + '/4' }; }
    case 'least': { const m = leastOthers(v, o.t); if (m == null) return { prog: '' }; return te <= m ? { ok: true, prog: te + ' ici · min ailleurs ' + m } : { fail: true, prog: te + ' ici · min ailleurs ' + m }; }
    case 'motif': return hasMotif(v, o.a, o.b) ? { ok: true, prog: 'motif réalisé' } : { prog: 'à réaliser' };
    case 'balance': { const r = st.cs.filter(c => c.T.r.length).length, p = st.cs.filter(c => c.T.p.length).length; return { ok: r === p, prog: r + ' rivière' + (r > 1 ? 's' : '') + ' · ' + p + ' chemin' + (p > 1 ? 's' : '') }; }
    case 'voyage': { const n = voyageTerrains(v); return { ok: n === 4, prog: n + '/4 terrains' }; }
    case 'vadrouille': { const n = voyageTerrains(v, 'p'); return { ok: n === 4, prog: n + '/4 terrains' }; }
    case 'big': { const n = st.cs.length + v.objs.length; return { ok: n >= 20, prog: Math.min(n, 20) + '/20 tuiles' }; }
    case 'wide': { const w = valleyWidth(v); return { ok: w >= 8, prog: 'écart ' + w + '/8' }; }
    case 'narrow': { const w = valleyWidth(v); return w <= o.w ? { ok: true, prog: 'largeur ' + w + ' (max ' + o.w + ')' } : { fail: true, prog: 'largeur ' + w + ' > ' + o.w }; }
    case 'allall': { const a = Object.values(st.items).filter(x => x).length, b = Object.values(st.terr).filter(x => x).length; return { ok: a === 5 && b === 4, prog: 'items ' + a + '/5 · terrains ' + b + '/4' }; }
  }
  const pts = scoreObjective(o, v, st);
  return { ok: pts > 0, linear: true, prog: '' };
}
// déclenche-t-on une tuile bonus en posant le terrain t en k ?
function bonusTrigger(v, k) {
  const t = TILES[v.cells[k].id].t;
  const comps = terrainComponents(v), comp = comps.find(c => c.cells.includes(k));
  if (comp.cells.length < 3) return false;
  // tailles des groupes voisins avant la pose
  const saved = v.cells[k]; delete v.cells[k];
  const before = terrainComponents(v).filter(c => c.t === t && c.cells.some(x => comp.cells.includes(x)));
  v.cells[k] = saved;
  return before.every(c => c.cells.length < 3);
}
function updateLongest(S, vi) {
  for (const f of ['p', 'r']) {
    const L = S.longest[f], len = longestNetwork(S.valleys[vi], f);
    if (L.v === vi) { L.len = len; continue; }
    if (len >= 5 && (L.v == null || len > L.len)) {
      const prev = L.v; L.v = vi; L.len = len;
      logm(S, '🏆 ' + (f === 'p' ? 'Plus long chemin' : 'Plus longue rivière') + ' (' + len + ' tuiles) : bonus +15 pour la ' + valleyName(S, vi) + (prev != null ? ' (pris à la ' + valleyName(S, prev) + ')' : '') + '.');
    }
  }
}

// ---------- mélange
function shuffle(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- état de partie
function newGame(players, opts = {}) {
  const n = players.length, duo = n === 2;
  const counts = opts.counts || DEFAULT_COUNTS;
  const dk = buildDeck(counts);
  OBJMAP = dk.objMap;
  const S = { phase: 'play', duo, players: players.map(p => ({ name: p.name, bot: !!p.bot, strat: p.strat || 'expert', taste: p.taste != null ? p.taste : Math.random() * 2 })),
              deck: shuffle(dk.ids.slice()), discard: [], turn: 1, log: [], valleys: [], hands: [], need: [], bonus: [], done: [],
              longest: { p: { v: null, len: 0 }, r: { v: null, len: 0 } }, undo: {}, hold: {}, doneDiscard: [], objMap: OBJMAP, counts, extra: dk.extra, deckSize: dk.ids.length };
  const nv = n;
  for (let i = 0; i < nv; i++) {
    const id = draw(S);
    S.valleys.push({ cells: { [key(0, 0)]: { id, rot: Math.floor(Math.random() * 6) } }, objs: [], owners: duo ? [i] : [i, (i + 1) % n], last: key(0, 0) });
  }
  if (duo) {
    S.piles = []; for (let t = 0; t < TURNS; t++) S.piles.push([0, 1, 2, 3, 4].map(() => draw(S)).filter(x => x != null));
    startDuoTurn(S); skipEmptyDuo(S);
  } else { startMultiTurn(S); if (S.hands.some(h => !h.length)) advance(S); }
  S.valleys.forEach((_, vi) => updateLongest(S, vi));
  return S;
}
function draw(S) {
  if (!S.deck.length && S.discard.length) { S.deck = shuffle(S.discard); S.discard = []; logm(S, 'La pioche est vide : la défausse est mélangée.'); }
  return S.deck.length ? S.deck.pop() : null;
}
function logm(S, m) { S.log.push(m); if (S.log.length > 60) S.log.shift(); }
function valleysOf(S, p) {  // [droite, gauche]
  const n = S.players.length;
  return S.duo ? [p] : [p, (p - 1 + n) % n];
}
function valleyName(S, vi, forP) {
  const v = S.valleys[vi];
  if (S.duo) return 'Vallée de ' + S.players[v.owners[0]].name;
  const others = v.owners.filter(o => o !== forP);
  if (forP != null && v.owners.includes(forP)) return 'Vallée avec ' + S.players[others[0]].name;
  return 'Vallée ' + S.players[v.owners[0]].name + ' & ' + S.players[v.owners[1]].name;
}
function startMultiTurn(S) {
  S.hands = S.players.map(() => [draw(S), draw(S), draw(S)].filter(x => x != null));
  S.need = S.players.map((_, p) => valleysOf(S, p).slice());
  S.bonus = S.players.map(() => []);
  S.done = S.players.map(() => false);
  S.undo = {}; S.hold = {}; S.doneDiscard = []; S.hist = {}; S.wait = [];
  S.valleys.forEach(v => { delete v.ban; });
  logm(S, '— Tour ' + S.turn + ' / ' + TURNS + ' —');
}
function startDuoTurn(S) {
  const t = S.turn - 1, f = t % 2, s = 1 - f;
  S.offer = S.piles[t].slice(); S.offerStart = S.offer.length;
  S.seq = [f, s, s, f].slice(0, S.offer.length); S.seqi = 0;
  S.bonus = [[], []]; S.hist = {};
  logm(S, '— Tour ' + S.turn + ' / ' + TURNS + ' — ' + S.players[f].name + ' choisit en premier');
}
function duoActor(S) { return S.seq[S.seqi]; }
function skipEmptyDuo(S) { let g = 0; while (S.phase === 'play' && S.duo && !S.seq.length && g++ < TURNS) { logm(S, 'Plus de tuiles pour ce tour.'); S.discard.push(...S.offer); S.offer = []; endTurn(S); } }
// que doit faire le joueur p ?
function todo(S, p) {
  if (S.phase !== 'play') return null;
  if (S.bonus[p] && S.bonus[p].length) return { kind: 'bonus', valley: S.bonus[p][0].valley, tile: S.bonus[p][0].tile };
  if (S.duo) {
    if (S.bonus.some(b => b.length)) return null;
    return duoActor(S) === p ? { kind: 'pick', tiles: S.offer, valleys: [p] } : null;
  }
  if (S.need[p].length && S.hands[p].length) {
    let vs = S.need[p];
    // un bot ne joue aucune tuile tant que son voisin humain n'a pas joué dans leur Vallée commune
    if (S.players[p].bot && valleysOf(S, p).some(vi => S.valleys[vi].owners.some(o => o !== p && !S.players[o].bot && S.need[o].includes(vi)))) return null;
    // un bot dont on a annulé le coup attend que l'humain ait joué dans la Vallée commune
    // et un bot ne joue pas dans une Vallée où un humain a une tuile bonus à poser ou à défausser
    if (S.players[p].bot) vs = vs.filter(vi => !S.valleys[vi].owners.some(o => o !== p && !S.players[o].bot && S.bonus[o].some(b => b.valley === vi)));
    if (S.players[p].bot && S.hold) vs = vs.filter(vi => !(S.hold[vi] === p && S.valleys[vi].owners.some(o => o !== p && S.need[o].includes(vi))));
    if (!vs.length) return null;
    return { kind: 'place', tiles: S.hands[p], valleys: vs };
  }
  return null;
}
function isLegalCell(v, q, r) {
  const k = key(q, r);
  if (v.cells[k]) return false;
  return neigh(q, r).some(([a, b]) => v.cells[key(a, b)]);
}
// action : {p, tile, valley, side:'L'|'O', q, r, rot}
function partnerOf(S, vi, p) { return S.valleys[vi].owners.find(o => o !== p); }
// reprend des tuiles défaussées (la défausse a pu être remélangée dans la pioche) ; renvoie celles qu'on a retrouvées
function takeBack(S, ids) {
  const ok = ids.filter(x => S.discard.includes(x) || S.deck.includes(x));
  S.discard = S.discard.filter(x => !ok.includes(x)); S.deck = S.deck.filter(x => !ok.includes(x));
  return ok;
}
function undoBot(S, a) {
  const vi = a.valley, rec = S.undo && S.undo[vi];
  if (S.duo || !rec || rec.turn !== S.turn || S.phase !== 'play') return 'Il n’y a pas de coup de bot à annuler ici.';
  if (!S.valleys[vi].owners.includes(a.p) || S.players[a.p].bot) return 'Seul votre voisin humain de cette Vallée peut annuler.';
  const bp = rec.p;
  // le bot ne doit pas rejouer aussitôt le même coup
  const cur = S.valleys[vi], ban = (cur.ban || []).concat([cur.lastKind === 'O' ? { tile: rec.tile, side: 'O' } : { tile: rec.tile, side: 'L', k: cur.last }]);
  S.valleys[vi] = rec.before; S.valleys[vi].ban = ban;
  S.wait = [];
  if (S.done[bp]) { S.done[bp] = false; S.hands[bp] = takeBack(S, S.doneDiscard[bp] || []); }
  S.hands[bp].push(rec.tile); S.need[bp].push(vi);
  S.bonus = S.bonus.map(q => q.filter(b => !(b.valley === vi && rec.drawn.includes(b.tile))));
  S.deck.push(...rec.drawn);
  for (const f of ['p', 'r']) {
    if (S.longest[f].v === vi && rec.longest[f].v !== vi) S.longest[f] = rec.longest[f];
    const L = S.longest[f]; if (L.v != null) L.len = longestNetwork(S.valleys[L.v], f);
  }
  delete S.undo[vi]; S.hold[vi] = bp;
  logm(S, '↶ ' + S.players[a.p].name + ' annule le coup de ' + S.players[bp].name + ' dans la ' + valleyName(S, vi) + ' : il rejouera autrement.' + (rec.drawn.length ? ' La tuile bonus gagnée par ce coup est annulée aussi.' : ''));
  return null;
}
const HINTS = [['', 'Aucune consigne'], ['river', 'Allonge la plus longue rivière'], ['path', 'Allonge le plus long chemin'],
  ['groups', 'Fais des groupes de 3 tuiles du même terrain'], ['objs', 'Pose plutôt des objectifs'], ['lands', 'Pose plutôt des paysages'],
  ['clean', 'Évite les rivières et les chemins'], ['compact', 'Garde la Vallée compacte'], ['wide', 'Étale la Vallée en largeur'],
  ...[...IK].map(i => ['item:' + i, 'Ramène des ' + ITEMS[i].n + 's ' + ITEMS[i].e]),
  ...[...IK].map(i => ['avoid:' + i, 'Évite les ' + ITEMS[i].n + 's ' + ITEMS[i].e]),
  ...[...TK].map(t => ['terr:' + t, 'Pose des tuiles ' + TERR[t].n])];
const HINTNAME = Object.fromEntries(HINTS);
function setHint(S, a) {
  const v = S.valleys[a.valley];
  if (!v || S.duo || !v.owners.includes(a.p) || S.players[a.p].bot) return 'Vous ne pouvez donner de consigne que dans une Vallée que vous partagez.';
  if (!(a.hint in HINTNAME)) return 'Consigne inconnue.';
  S.hints = S.hints || {};
  if (a.hint) S.hints[a.valley] = { h: a.hint, by: a.p }; else delete S.hints[a.valley];
  logm(S, '💬 ' + S.players[a.p].name + ' → ' + valleyName(S, a.valley) + ' : ' + HINTNAME[a.hint] + '.');
  return null;
}
function canUndoOwn(S, p) {
  const h = S.hist && S.hist[p], rec = h && h[h.length - 1];
  if (!rec || rec.turn !== S.turn || S.phase !== 'play' || S.players[p].bot) return null;
  if (S.valleys[rec.vi].lastGi !== rec.gi) return null;
  if (S.duo && S.actCount - 1 !== rec.gi) return null;
  if (rec.disc != null && !S.discard.includes(rec.disc) && !S.deck.includes(rec.disc)) return null;
  return rec;
}
function undoOwn(S, a) {
  const rec = canUndoOwn(S, a.p);
  if (!rec) return 'Ce coup ne peut plus être annulé (quelqu’un a joué après dans cette Vallée, ou le tour est fini).';
  const p = a.p, vi = rec.vi;
  if (S.valleys[vi].ban) rec.before.ban = S.valleys[vi].ban;
  S.valleys[vi] = rec.before;
  if (rec.disc != null) takeBack(S, [rec.disc]);
  if (!S.duo) {
    S.wait = [];
    if (rec.undo) S.undo[vi] = rec.undo;
    if (S.done[p] && !rec.done) takeBack(S, S.doneDiscard[p] || []);
    S.done[p] = rec.done; S.hands[p] = rec.hand; S.need[p] = rec.need;
    if (rec.hold != null) S.hold[vi] = rec.hold;
  } else { S.offer = rec.offer; S.seqi = rec.seqi; }
  // on garde les tuiles bonus reçues entre-temps dans l'autre Vallée
  S.bonus[p] = (rec.bt ? [rec.bt] : []).concat(S.bonus[p].filter(b => !rec.drawn.includes(b.tile)));
  S.deck.push(...rec.drawn);
  for (const f of ['p', 'r']) {
    if (S.longest[f].v === vi && rec.longest[f].v !== vi) S.longest[f] = rec.longest[f];
    const L = S.longest[f]; if (L.v != null) L.len = longestNetwork(S.valleys[L.v], f);
  }
  S.hist[p].pop();
  logm(S, '↶ ' + S.players[p].name + ' annule son coup dans la ' + valleyName(S, vi) + '.');
  return null;
}
function applyAction(S, a) {
  if (a.type === 'undo') return undoBot(S, a);
  if (a.type === 'undoOwn') return undoOwn(S, a);
  if (a.type === 'hint') return setHint(S, a);
  if (a.type === 'suggest') return suggest(S, a);
  if (a.type === 'ok') {  // fin de tour validée par un humain
    if (!S.wait || !S.wait.includes(a.p)) return 'Il n’y a rien à valider.';
    S.wait = S.wait.filter(x => x !== a.p);
    if (!S.wait.length) endTurn(S);
    return null;
  }
  const td = todo(S, a.p);
  if (!td) return 'Ce n’est pas à vous de jouer.';
  const v = S.valleys[a.valley];
  if (!v) return 'Vallée inconnue.';
  let bonus = false;
  if (td.kind === 'bonus') {
    if (a.tile !== td.tile || a.valley !== td.valley) return 'Vous devez d’abord poser la tuile bonus.';
    if (a.side !== 'L' && a.side !== 'D') return 'La tuile bonus se pose côté paysage, ou se défausse.';
    bonus = true;
  } else {
    if (!td.tiles.includes(a.tile)) return 'Tuile non disponible.';
    if (!td.valleys.includes(a.valley)) return 'Vous avez déjà posé dans cette Vallée ce tour-ci.';
  }
  if (a.side === 'L') {
    if (!isLegalCell(v, a.q, a.r)) return 'La tuile doit toucher une tuile de la Vallée, sur une case libre.';
  } else if (a.side !== 'O' && !(bonus && a.side === 'D')) return 'Côté inconnu.';
  // mémorisation pour l'annulation d'un coup de bot dans une Vallée partagée avec un humain
  const partner = S.duo ? null : partnerOf(S, a.valley, a.p);
  const isBot = S.players[a.p].bot, partnerHuman = partner != null && !S.players[partner].bot;
  const undoRec = !S.duo && S.undo[a.valley] ? JSON.parse(JSON.stringify(S.undo[a.valley])) : null;
  if (!S.duo) {
    if (isBot && partnerHuman && !bonus) S.undo[a.valley] = { p: a.p, tile: a.tile, before: JSON.parse(JSON.stringify(v)), longest: JSON.parse(JSON.stringify(S.longest)), drawn: [], turn: S.turn, hand: S.hands[a.p].slice(), sugg: [] };
    else if (!isBot) { delete S.undo[a.valley]; if (!bonus) delete S.hold[a.valley]; }
  }
  // mémorisation pour l'annulation de ses propres coups (joueurs humains)
  S.actCount = S.actCount || 0; S.hist = S.hist || {};
  let ownRec = null;
  if (!isBot) {
    ownRec = { vi: a.valley, gi: S.actCount, turn: S.turn, before: JSON.parse(JSON.stringify(v)), longest: JSON.parse(JSON.stringify(S.longest)), drawn: [],
      bt: bonus ? { valley: a.valley, tile: a.tile } : null, hand: S.duo ? null : S.hands[a.p].slice(), need: S.duo ? null : S.need[a.p].slice(),
      done: S.duo ? null : S.done[a.p], hold: S.duo ? null : (S.hold[a.valley] != null ? S.hold[a.valley] : null), offer: S.duo ? S.offer.slice() : null, seqi: S.duo ? S.seqi : null,
      undo: undoRec, disc: a.side === 'D' ? a.tile : null };
    (S.hist[a.p] = S.hist[a.p] || []).push(ownRec);
  }
  v.lastGi = S.actCount; S.actCount++;
  // pose
  const who = S.players[a.p].name, vname = valleyName(S, a.valley);
  let triggered = false;
  if (a.side === 'L') {
    const t = TILES[a.tile].t;
    v.cells[key(a.q, a.r)] = { id: a.tile, rot: ((a.rot % 6) + 6) % 6 };
    v.last = key(a.q, a.r); v.lastBy = a.p; v.lastKind = 'L';
    triggered = bonusTrigger(v, key(a.q, a.r));
    logm(S, who + ' pose ' + (bonus ? 'la tuile bonus ' : 'une tuile ') + TERR[t].n + ' dans la ' + vname + '.');
  } else if (a.side === 'D') {
    S.discard.push(a.tile);
    logm(S, who + ' défausse la tuile bonus de la ' + vname + '.');
  } else {
    v.objs.push(a.tile); (v.objTurn = v.objTurn || {})[a.tile] = S.turn; v.objBy = v.objBy || {}; v.objBy[a.tile] = a.p; v.lastBy = a.p; v.lastKind = 'O'; v.lastObj = a.tile;
    logm(S, who + ' pose l’objectif « ' + objLabel(objOf(a.tile)) + ' » dans la ' + vname + '.');
  }
  // mise à jour
  if (bonus) S.bonus[a.p].shift();
  else if (S.duo) { S.offer = S.offer.filter(x => x !== a.tile); }
  else { S.hands[a.p] = S.hands[a.p].filter(x => x !== a.tile); S.need[a.p] = S.need[a.p].filter(x => x !== a.valley); }
  if (triggered) {
    const b = draw(S);
    if (b != null) {
      // dans une Vallée partagée, la tuile bonus gagnée par un bot est posée par le joueur humain
      const placer = isBot && partnerHuman ? partner : a.p;
      S.bonus[placer].push({ valley: a.valley, tile: b });
      if (isBot && S.undo[a.valley] && S.undo[a.valley].p === a.p) S.undo[a.valley].drawn.push(b);
      if (ownRec) ownRec.drawn.push(b);
      logm(S, '✨ Groupe de 3 ' + TERR[TILES[a.tile].t].np + ' : ' + who + ' gagne une tuile bonus' + (placer !== a.p ? ', que ' + S.players[placer].name + ' pose dans la Vallée' : '') + ' !');
    }
  }
  if (a.side === 'L') updateLongest(S, a.valley);
  advance(S);
  return null;
}
function advance(S) {
  if (S.duo) {
    if (S.bonus.some(b => b.length)) return;
    // passer au choix suivant si le joueur courant a posé
    if (S.offer.length === (S.offerStart || 5) - (S.seqi + 1)) S.seqi++;
    if (S.seqi >= S.seq.length) {
      S.discard.push(...S.offer); S.offer = [];
      endTurn(S);
    }
    return;
  }
  S.players.forEach((_, p) => {
    if (!S.done[p] && (!S.need[p].length || !S.hands[p].length) && !S.bonus[p].length) {
      S.done[p] = true; S.doneDiscard[p] = S.hands[p].slice(); S.discard.push(...S.hands[p]); S.hands[p] = [];
    }
  });
  if (S.done.every(x => x) && S.bonus.every(q => !q.length)) {
    // l'humain valide les coups des bots dans ses Vallées avant la fin du tour (il peut encore annuler ou suggérer)
    S.wait = S.players.map((_, p) => p).filter(p => !S.players[p].bot && valleysOf(S, p).some(vi => S.players[partnerOf(S, vi, p)].bot));
    if (!S.wait.length) endTurn(S);
  }
}
function endTurn(S) {
  if (S.turn >= TURNS) { finish(S); return; }
  S.turn++;
  if (S.duo) { startDuoTurn(S); skipEmptyDuo(S); } else { startMultiTurn(S); if (S.hands.some(h => !h.length)) advance(S); }
}
function finish(S) {
  S.phase = 'end';
  S.valleyScores = S.valleys.map((v, vi) => scoreValley(v, S, vi));
  S.final = S.players.map((pl, p) => {
    const vs = S.duo ? [p] : valleysOf(S, p);
    const parts = vs.map(vi => S.valleyScores[vi].total);
    return { p, name: pl.name, total: parts.reduce((a, b) => a + b, 0), best: Math.max(...parts), parts: vs };
  }).sort((a, b) => b.total - a.total || b.best - a.best);
  logm(S, 'Fin de la partie !');
}

// ---------- bots
// stratégies (réglages de l'évaluation) ; 'normal' est celle de l'interface
const STRATS = {
  normal:     { objMul: 1,   objAdd: 0,  grp: 1,   bonus: 1,   net: 1 },
  paysagiste: { objMul: 0.6, objAdd: -3, grp: 1,   bonus: 1,   net: 1 },
  objectifs:  { objMul: 1.5, objAdd: 2,  grp: 1,   bonus: 1,   net: 1 },
  groupes:    { objMul: 1,   objAdd: 0,  grp: 2.2, bonus: 1.8, net: 0.6 },
  chemins:    { objMul: 1,   objAdd: 0,  grp: 0.5, bonus: 0.7, net: 3 },
  hasard:     { random: true },
  expert:     { expert: true },
  expert0:    { expert: true, noAnt: true, noConf: true }
};
// ---------- bot « expert » : valeur espérée de chaque objectif en fin de partie
const XP = { ant: 0.25, conf: 6, itemRate: 0.45, terrRate: 0.33, pL: 0.72, base: 1.2, itemTile: 0.35, avoid: 0.85, objPen: 0.3, net: 0.5, grp: 1.0, early: [4, 2] };
// exigence du bot envers les objectifs en début de partie (tours 1 et 2) : attendre de voir la Vallée se dessiner.
// Elle dépend du tempérament du bot, tiré au hasard à chaque partie (0 = pose volontiers un objectif d'entrée, 2 = préfère nettement les paysages).
function earlyPen(S, p) { const t = S.players[p].taste; return (XP.early[S.turn - 1] || 0) * (t == null ? 1 : t); }
function poisAtLeast(k, lam) { if (k <= 0) return 1; let p = Math.exp(-lam), c = p; for (let i = 1; i < k; i++) { p *= lam / i; c += p; } return Math.max(0, 1 - c); }
// gain moyen par future tuile paysage, pour les objectifs « par tuile »
const GAIN = { pair: 0.25, adjitem: 0.55, item1: 0.45, itemterr: 0.6, double: 0.4, four: 0.6, empty: 1.2, bridge: 0.35, longpath: 0.8, longriver: 0.6, group3: 0.75,
  surround: 1.5, perobj: 0, territems: 0.45, pathterr: 0.65, riverterr: 0.5 };
function evObj(o, v, st, r) {
  // r = nombre de poses encore à venir dans cette Vallée (paysage ou objectif)
  const L = r * XP.pL, it = o.i ? st.items[o.i] : 0, te = o.t ? st.terr[o.t] : 0;
  const now = scoreObjective(o, v, st);
  switch (o.k) {
    case 'six': return 12 * poisAtLeast(6 - it, XP.itemRate * L);
    case 'ten': return 25 * poisAtLeast(10 - it, XP.itemRate * L);
    case 'sixsix': return 25 * poisAtLeast(6 - it, XP.itemRate * L) * poisAtLeast(6 - te, XP.terrRate * L);
    case 'noitem': return it ? 0 : 10 * Math.pow(1 - 0.34 * (1 - XP.avoid), L);
    case 'noterr': return te ? 0 : 10 * Math.pow(1 - 0.25 * (1 - XP.avoid), L);
    case 'items20': { const n = Object.values(st.items).reduce((a, x) => a + x, 0); return 20 * poisAtLeast(20 - n, 1.4 * L); }
    case 'cluster4': { const n = itemClusterMax(v, o.i); if (n >= 4) return 12; return 12 * Math.min(0.85, poisAtLeast(4 - n, XP.itemRate * L * 0.55)); }
    case 'least': { const m = leastOthers(v, o.t); if (m == null) return 5; const d = te - m; return r === 0 ? (d <= 0 ? 10 : 0) : 10 * Math.max(0, Math.min(0.85, 0.55 - 0.18 * d)); }
    case 'motif': {
      if (now) return 10;
      if (!st.terr[o.a] || !st.terr[o.b]) return 10 * 0.12 * Math.min(1, L / 4);
      // une paire voisine a-b existe-t-elle ?
      const adj = st.cs.some(c => (c.T.t === o.a || c.T.t === o.b) && neigh(c.q, c.r).some(([a, b]) => { const n = v.cells[key(a, b)]; return n && TILES[n.id].t === (c.T.t === o.a ? o.b : o.a); }));
      return 10 * Math.min(0.85, (adj ? 0.25 : 0.12) * L / 2);
    }
    case 'voyage': { if (now) return 15; const n = voyageTerrains(v); return 15 * Math.min(0.9, [0.05, 0.1, 0.2, 0.45][n] * Math.min(1, L / 3)); }
    case 'vadrouille': { if (now) return 15; const n = voyageTerrains(v, 'p'); return 15 * Math.min(0.9, [0.05, 0.1, 0.2, 0.45][n] * Math.min(1, L / 3)); }
    case 'balance': { const nr = st.cs.filter(c => c.T.r.length).length, np = st.cs.filter(c => c.T.p.length).length, d = Math.abs(nr - np);
      return r === 0 ? (d ? 0 : 10) : 10 * Math.max(0, (d === 0 ? 0.7 : 0.6 - 0.12 * d)) * (d <= L ? 1 : 0); }
    case 'big': { const need = 20 - (st.cs.length + v.objs.length) - r; return 10 * poisAtLeast(need, 0.25 * r / 2); }
    case 'allall': { if (now) return 20; let p = 1;
      for (const i of IK) if (!st.items[i]) p *= 1 - Math.exp(-XP.itemRate * 0.7 * L);
      for (const t of TK) if (!st.terr[t]) p *= 1 - Math.exp(-XP.terrRate * 0.7 * L);
      return 20 * p; }
    case 'perobj': return now + 2 * 0.25 * r;
    case 'wide': { const need = 8 - valleyWidth(v); if (need <= 0) return 15; if (r === 0) return 0; return 15 * Math.min(0.95, Math.max(0.02, 0.5 + (0.6 * L - need) * 0.15)); }
    case 'narrow': { const w = valleyWidth(v); if (w > o.w) return 0; return r === 0 ? 10 : 10 * Math.min(1, 0.55 + 0.15 * (o.w - w)); }
    default: return now + (GAIN[o.k] || 0) * L;
  }
}
// objectifs qui se contredisent (poser l'un rend l'autre plus dur)
function conflict(a, b) {
  const has = (o, ks) => ks.includes(o.k);
  const net = ['longpath', 'longriver', 'bridge', 'balance', 'voyage', 'vadrouille', 'pathterr', 'riverterr'];
  const pair = (x, y, f) => f(x, y) || f(y, x);
  if (pair(a, b, (x, y) => x.k === 'empty' && has(y, net))) return 1;
  if (pair(a, b, (x, y) => x.k === 'narrow' && y.k === 'wide')) return 1;
  if (pair(a, b, (x, y) => x.k === 'noitem' && (y.i === x.i || y.k === 'allall' || y.k === 'double' || y.k === 'four' || y.k === 'items20'))) return 1;
  if (pair(a, b, (x, y) => (x.k === 'noterr' || x.k === 'least') && (y.t === x.t || y.a === x.t || y.b === x.t || y.k === 'allall'))) return 1;
  if (pair(a, b, (x, y) => x.k === 'noterr' && (y.k === 'voyage' || y.k === 'vadrouille'))) return 1;
  return 0;
}
function futurePlacements(S, vi) {
  const tl = TURNS - S.turn;
  if (S.duo) return 2 * tl + (S.seq ? S.seq.slice(S.seqi + 1).filter(p => p === S.valleys[vi].owners[0]).length : 0);
  return 2 * tl + S.valleys[vi].owners.filter(o => S.need[o] && S.need[o].includes(vi)).length;
}
function evValley(S, vi, v, r) {
  if (S) LAST_S = S;
  const st = valleyStats(v);
  let tot = 0;
  for (const id of v.objs) tot += evObj(objOf(id), v, st, r);
  // points de base + bonus du plus long chemin / de la plus longue rivière
  for (const f of ['p', 'r']) {
    const len = longestNetwork(v, f); tot += len;
    const Lg = S.longest[f];
    if (Lg.v === vi || (len >= 5 && len > (Lg.v == null ? 4 : Lg.len))) tot += 15;
  }
  // potentiel tenant compte des objectifs présents
  const ks = v.objs.map(id => objOf(id).k);
  const netW = XP.net * (1 + ks.filter(k => k === 'longpath' || k === 'longriver' || k === 'voyage' || k === 'vadrouille').length);
  const grpW = XP.grp * (1 + 0.6 * ks.filter(k => k === 'group3' || k === 'motif').length);
  for (const c of st.cs) for (const f of ['p', 'r']) for (const sg of rotEdges(c.T[f], c.rot)) for (const e of sg) {
    if (e < 0) continue;
    const [dq, dr] = DIRS[e], o = v.cells[key(c.q + dq, c.r + dr)];
    if (o) tot += (rotEdges(TILES[o.id][f], o.rot).some(s2 => s2.includes((e + 3) % 6)) ? 1 : -0.3) * netW * 0.5;
  }
  for (const comp of terrainComponents(v)) { const n = comp.cells.length; tot += (n % 3 === 2 ? 0.9 : n % 3 === 1 && n > 1 ? 0.3 : 0) * grpW; }
  if (ks.includes('surround')) tot += 1.9 * ks.filter(k => k === 'surround').length * st.cs.filter(c => neigh(c.q, c.r).filter(([a, b]) => v.cells[key(a, b)]).length === 5).length;
  return tot;
}
function hintScore(h, v) {
  if (!h) return 0;
  const [k, x] = h.split(':');
  switch (k) {
    case 'river': return 3 * longestNetwork(v, 'r');
    case 'path': return 3 * longestNetwork(v, 'p');
    case 'groups': return terrainComponents(v).reduce((s, c) => s + 4 * Math.floor(c.cells.length / 3) + (c.cells.length % 3 === 2 ? 1.5 : 0), 0);
    case 'compact': return -3 * valleyWidth(v);
    case 'wide': return 3 * valleyWidth(v);
    case 'clean': return 3 * cellsOf(v).filter(c => !c.T.r.length && !c.T.p.length).length;
    case 'item': return 2.5 * cellsOf(v).reduce((s, c) => s + [...c.T.i].filter(y => y === x).length, 0);
    case 'avoid': return -5 * cellsOf(v).reduce((s, c) => s + [...c.T.i].filter(y => y === x).length, 0);
    case 'terr': return 2.5 * cellsOf(v).filter(c => c.T.t === x).length;
  }
  return 0;
}
// objectifs actifs dans la partie : sert à anticiper les objectifs qui viendront plus tard
const ANTCACHE = new Map();
function antVariants(S) {
  const cnt = S.counts || DEFAULT_COUNTS, key = JSON.stringify(cnt);
  if (!ANTCACHE.has(key)) {
    const vs = []; for (const r of OBJROWS) if ((cnt[r.id] || 0) > 0 && vs.filter(o => o.k === r.o.k).length < 2) vs.push(r.o);
    ANTCACHE.set(key, vs);
  }
  return ANTCACHE.get(key);
}
function anticipation(S, v, r) {
  const vs = antVariants(S); if (!vs.length || r <= 0) return 0;
  const st = valleyStats(v); let sum = 0;
  for (const o of vs) sum += evObj(o, v, st, r);
  return sum / vs.length * Math.min(3, r * 0.45);
}
function expertOptions(S, p, vi, id, landscapeOnly, objOnly) {
  const v = S.valleys[vi], r = Math.max(0, futurePlacements(S, vi) - 1);
  const sp0 = stratOf(S, p), hint = !S.duo && S.hints && S.hints[vi] && v.owners.includes(p) ? S.hints[vi] : null;
  const evx = () => { MEMO = { v }; const x = evValley(S, vi, v, r) + (sp0.noAnt ? 0 : XP.ant * anticipation(S, v, r)) + (hint ? hintScore(hint.h, v) : 0); MEMO = null; return x; };
  const base = evx();
  let best = objOnly ? { val: -Infinity } : null;
  if (!objOnly) for (const o of landscapeOptions(v, id)) {
    const k = key(o.q, o.r);
    v.cells[k] = { id, rot: o.rot };
    let val = evx() - base + XP.base + TILES[id].i.length * XP.itemTile + (hint && hint.h === 'lands' ? 4 : 0);
    if (bonusTrigger(v, k)) val += 5 + 0.4 * (TURNS - S.turn);
    delete v.cells[k];
    val += Math.random() * 0.02;
    if (!best || val > best.val) best = { val, side: 'L', ...o };
  }
  if (!landscapeOnly && !banObj(v, id)) {
    v.objs.push(id);
    let val = evx() - base;
    v.objs.pop();
    // pénalité si l'objectif contredit un objectif déjà posé
    if (!sp0.noConf) { const on = objOf(id); for (const oid of v.objs) if (conflict(on, objOf(oid))) val -= XP.conf; }
    if (hint && hint.h === 'objs') val += 4;
    val -= earlyPen(S, p);
    // ne pas étouffer la Vallée sous les objectifs
    const nO = v.objs.length, nL = Object.keys(v.cells).length + r * XP.pL;
    val -= Math.max(0, nO + 1 - nL / 3.2) * XP.objPen;
    if (val > best.val) best = { val, side: 'O' };
  }
  return best;
}
// ---------- suggérer une autre tuile à un bot qui vient de jouer dans une Vallée partagée
const SUGG_MARGIN = 2;  // le bot accepte une suggestion à peine moins bonne que son coup
// valeur d'un coup pour le bot, en comptant ce qu'il lui resterait pour son autre Vallée
function moveValue(C, p, vi, tile, side) {
  const m = { tile, ...expertOptions(C, p, vi, tile, side === 'L', side === 'O') };
  const ov = C.need[p].find(x => x !== vi);
  m.other = ov == null ? 0 : Math.max(...C.hands[p].filter(x => x !== tile).map(x => expertOptions(C, p, ov, x, false).val));
  m.ov = ov; m.total = m.val + m.other;
  return m;
}
// effet d'un coup sur chaque objectif déjà posé (points espérés en fin de partie)
function moveEffects(C, vi, m) {
  const v = C.valleys[vi], r = Math.max(0, futurePlacements(C, vi) - 1), ids = v.objs.slice();
  const ev = () => { const st = valleyStats(v); return ids.map(id => evObj(objOf(id), v, st, r)); };
  const before = ev(); let own = 0, trig = false;
  if (m.side === 'L') v.cells[key(m.q, m.r)] = { id: m.tile, rot: m.rot }; else v.objs.push(m.tile);
  const after = ev();
  if (m.side === 'L') { trig = bonusTrigger(v, key(m.q, m.r)); delete v.cells[key(m.q, m.r)]; }
  else { own = evObj(objOf(m.tile), v, valleyStats(v), r); v.objs.pop(); }
  return { d: ids.map((id, i) => ({ id, x: after[i] - before[i] })), own, trig };
}
function whyNot(C, p, vi, mine, sug) {
  const v = C.valleys[vi], A = moveEffects(C, vi, mine), B = moveEffects(C, vi, sug), lab = id => '« ' + objLabel(objOf(id)) + ' »';
  const c = [];  // raisons possibles, avec leur poids en points
  if (sug.side === 'O') {
    const x = v.objs.find(id => conflict(objOf(sug.tile), objOf(id)));
    if (x != null) c.push([XP.conf, 'cet objectif contredit ' + lab(x) + ', déjà posé ici']);
  }
  if (mine.ov != null && mine.other - sug.other > 0) c.push([mine.other - sug.other, 'je préfère garder cette tuile pour la ' + valleyName(C, mine.ov)]);
  for (let i = 0; i < B.d.length; i++) {
    const gap = A.d[i].x - B.d[i].x; if (gap <= 0) continue;
    c.push([gap, B.d[i].x < -0.5 ? 'cette tuile gênerait ' + lab(B.d[i].id) : 'mon coup fait mieux avancer ' + lab(B.d[i].id)]);
  }
  if (A.trig && !B.trig) c.push([5 + 0.4 * (TURNS - C.turn), 'mon coup forme un groupe de 3 et rapporte une tuile bonus']);
  if (mine.side === 'O') c.push([A.own - B.own, 'j’attends environ ' + Math.round(A.own) + ' pts de mon objectif' + (sug.side === 'O' ? ', contre ' + Math.round(B.own) + ' pour celui-ci' : '')]);
  else if (sug.side === 'O') c.push([mine.val - B.own, Math.round(B.own) > 0 ? 'je n’attends qu’environ ' + Math.round(B.own) + (Math.round(B.own) > 1 ? ' pts' : ' pt') + ' de cet objectif ici' : 'cet objectif ne rapporterait sans doute rien ici']);
  if (sug.side === 'O' && mine.side === 'L') c.push([earlyPen(C, p), 'il est tôt, je préfère d’abord dessiner la Vallée']);
  const h = C.hints && C.hints[vi];
  if (h && mine.side === 'L' && sug.side === 'L') {
    const hs = m => { const k = key(m.q, m.r); v.cells[k] = { id: m.tile, rot: m.rot }; const x = hintScore(h.h, v); delete v.cells[k]; return x; };
    c.push([hs(mine) - hs(sug), 'mon coup suit mieux votre consigne']);
  }
  const best = c.filter(x => x[0] >= 1).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
  return best.length ? best.join(', et ') : 'mon coup s’intègre mieux aux chemins, rivières et terrains de la Vallée';
}
function suggest(S, a) {
  const vi = a.valley, rec = S.undo && S.undo[vi], v = S.valleys[vi];
  if (S.duo || S.phase !== 'play' || !rec || rec.turn !== S.turn || v.lastBy !== rec.p) return 'Il n’y a pas de coup de bot à discuter ici.';
  if (!v.owners.includes(a.p) || S.players[a.p].bot) return 'Seul le voisin humain de cette Vallée peut faire une suggestion.';
  if (a.side !== 'L' && a.side !== 'O') return 'Côté inconnu.';
  const bp = rec.p, side0 = v.lastKind;
  if (a.tile === rec.tile && a.side === side0) return 'C’est déjà le coup du bot.';
  if ((rec.sugg || []).some(x => x.tile === a.tile && x.side === a.side)) return 'Vous avez déjà fait cette suggestion.';
  // on rejoue la situation d'avant son coup sur une copie
  const C = JSON.parse(JSON.stringify(S));
  undoBot(C, { p: a.p, valley: vi }); delete C.valleys[vi].ban;
  if (!C.hands[bp].includes(a.tile)) return 'Le bot n’a plus cette tuile.';
  const mine = moveValue(C, bp, vi, rec.tile, side0), sug = moveValue(C, bp, vi, a.tile, a.side);
  const gap = mine.total - sug.total, bot = S.players[bp].name;
  const what = a.side === 'O' ? 'l’objectif « ' + objLabel(objOf(a.tile)) + ' »' : 'une tuile ' + TERR[TILES[a.tile].t].n;
  logm(S, '💡 ' + S.players[a.p].name + ' suggère à ' + bot + ' de poser ' + what + '.');
  if (gap > SUGG_MARGIN) {
    const why = whyNot(C, bp, vi, mine, sug);
    (rec.sugg = rec.sugg || []).push({ tile: a.tile, side: a.side, ok: false, why });
    logm(S, bot + ' garde son coup : ' + why + '.');
    return null;
  }
  const past = rec.sugg || [], hand = rec.hand;
  undoBot(S, { p: a.p, valley: vi }); S.log.pop();
  const ban = S.valleys[vi].ban; delete S.valleys[vi].ban; delete S.hold[vi];
  logm(S, bot + ' accepte la suggestion.');
  const err = applyAction(S, { p: bp, tile: a.tile, valley: vi, side: a.side, q: sug.q, r: sug.r, rot: sug.rot });
  if (err) { S.valleys[vi].ban = ban; return err; }
  if (S.undo[vi]) { S.undo[vi].hand = hand; S.undo[vi].sugg = past.concat([{ tile: a.tile, side: a.side, ok: true }]); }
  return null;
}
function expertMove(S, p, td) {
  if (td.kind === 'bonus') {
    const b = expertOptions(S, p, td.valley, td.tile, true);
    return { p, tile: td.tile, valley: td.valley, ...(b.val < 0 ? { side: 'D' } : b) };  // défausse si la poser ferait perdre des points
  }
  const tab = {};
  for (const id of td.tiles) for (const vi of td.valleys) tab[id + ':' + vi] = expertOptions(S, p, vi, id, false);
  let best = null;
  if (!S.duo && td.valleys.length === 2 && td.tiles.length >= 2) {
    // choix conjoint : une tuile pour chaque Vallée, la 3e est défaussée
    const [v1, v2] = td.valleys;
    for (const a of td.tiles) for (const b of td.tiles) {
      if (a === b) continue;
      const x = tab[a + ':' + v1], y = tab[b + ':' + v2], sum = x.val + y.val;
      if (!best || sum > best.sum) best = { sum, first: x.val >= y.val ? { ...x, tile: a, valley: v1 } : { ...y, tile: b, valley: v2 } };
    }
    return { p, ...best.first };
  }
  for (const id of td.tiles) for (const vi of td.valleys) { const b = tab[id + ':' + vi]; if (!best || b.val > best.val) best = { ...b, tile: id, valley: vi }; }
  return { p, ...best };
}
const stratOf = (S, p) => STRATS[(S.players[p] && S.players[p].strat) || 'normal'] || STRATS.normal;
const banObj = (v, id) => (v.ban || []).some(b => b.tile === id && b.side === 'O');
function landscapeOptions(v, id) {
  const out = [];
  for (const k of frontier(v)) { if ((v.ban || []).some(b => b.tile === id && b.k === k)) continue; const [q, r] = unkey(k); for (let rot = 0; rot < 6; rot++) out.push({ q, r, rot }); }
  if (!out.length && v.ban) { const b = v.ban; delete v.ban; const all = landscapeOptions(v, id); v.ban = b; return all; }  // tout a été refusé : on repart de zéro
  return out;
}
function potential(v, st, sp) {
  sp = sp || STRATS.normal;
  // valeur « d'avenir » d'une vallée, en plus du score courant
  st = st || valleyStats(v);
  let p = 0;
  // raccords chemin/rivière
  for (const c of st.cs) for (const f of ['p', 'r']) for (const s of rotEdges(c.T[f], c.rot)) for (const e of s) {
    if (e < 0) continue;
    const [dq, dr] = DIRS[e], o = v.cells[key(c.q + dq, c.r + dr)];
    if (!o) continue;
    const ok = rotEdges(TILES[o.id][f], o.rot).some(s2 => s2.includes((e + 3) % 6));
    p += (ok ? 0.6 : -0.15) * sp.net;
  }
  // terrains groupés
  for (const comp of terrainComponents(v)) {
    const n = comp.cells.length;
    p += (Math.floor(n / 3) * 2.5 + (n % 3 === 2 ? 1.4 : n % 3 === 1 && n > 1 ? 0.4 : 0)) * sp.grp;
  }
  return p;
}
function objEstimate(o, v, turnsLeft) {
  const st = valleyStats(v), n = st.cs.length, grow = Math.max(1, (n + 2 * turnsLeft + 1) / Math.max(n, 1));
  const now = scoreObjective(o, v, st);
  const proj = x => x * grow;
  switch (o.k) {
    case 'six': return proj(st.items[o.i]) >= 6.5 ? 12 * 0.75 : (now ? 12 : 1);
    case 'ten': return now ? 25 : (proj(st.items[o.i]) >= 11 ? 25 * 0.6 : 1);
    case 'sixsix': return now ? 25 : (proj(st.items[o.i]) >= 7 && proj(st.terr[o.t]) >= 7 ? 25 * 0.5 : 1);
    case 'noitem': return now ? 10 * (0.35 + 0.65 * (1 - turnsLeft / TURNS)) : 0;
    case 'noterr': return now ? 10 * (0.35 + 0.65 * (1 - turnsLeft / TURNS)) : 0;
    case 'least': return now ? 10 * (0.4 + 0.5 * (1 - turnsLeft / TURNS)) : 10 * 0.2 * (turnsLeft / TURNS);
    case 'items20': { const n = Object.values(st.items).reduce((a, x) => a + x, 0); return now ? 20 : (n * grow >= 21 ? 20 * 0.6 : 2); }
    case 'cluster4': { const n = itemClusterMax(v, o.i); return n >= 4 ? 12 : 12 * Math.min(0.7, 0.15 * n * (turnsLeft / TURNS + 0.3)); }
    case 'motif': return now ? 10 : (st.terr[o.a] && st.terr[o.b] ? 10 * 0.35 * (turnsLeft / TURNS) + 1 : 0.5);
    case 'surround': return Math.max(now, 8 * 0.12 * (n + 2 * turnsLeft));
    case 'perobj': return 2 * (v.objs.length + 1 + 0.5 * turnsLeft);
    case 'balance': { const r = st.cs.filter(c => c.T.r.length).length, p = st.cs.filter(c => c.T.p.length).length; return 10 * (turnsLeft === 0 ? (r === p ? 1 : 0) : Math.abs(r - p) <= 1 ? 0.6 : 0.3); }
    case 'voyage': return now ? 15 : 15 * 0.5 * voyageTerrains(v) / 4 * (turnsLeft > 0 ? 1 : 0);
    case 'vadrouille': return now ? 15 : 15 * 0.5 * voyageTerrains(v, 'p') / 4 * (turnsLeft > 0 ? 1 : 0);
    case 'big': { const tot = n + v.objs.length + 2 * turnsLeft + 1; return 10 * (tot >= 20 ? 0.8 : tot >= 18 ? 0.4 : 0.1); }
    case 'allall': { if (now) return 20; const miss = Object.values(st.items).filter(x => !x).length + Object.values(st.terr).filter(x => !x).length; return turnsLeft ? 20 * Math.max(0, 0.8 - 0.25 * miss) : 0; }
    case 'territems': case 'pathterr': case 'riverterr': return Math.max(now, 1) * (0.6 + 0.4 * grow);
    default: return now * (0.6 + 0.4 * grow);
  }
}
function evalValley(S, v, turnsLeft, sp) {
  const sc = scoreValley(v).total;
  return sc + potential(v, null, sp);
}
function bestFor(S, p, vi, id, landscapeOnly) {
  const v = S.valleys[vi], turnsLeft = TURNS - S.turn, sp = stratOf(S, p);
  const base = evalValley(S, v, turnsLeft, sp);
  let best = null;
  for (const o of landscapeOptions(v, id)) {
    const k = key(o.q, o.r);
    v.cells[k] = { id, rot: o.rot };
    // valeur de base d'une tuile paysage : elle nourrit les objectifs futurs
    let val = evalValley(S, v, turnsLeft, sp) - base + 2.2 + TILES[id].i.length * 0.4;
    // former un groupe de 3 tuiles du même terrain rapporte une tuile bonus immédiate
    if (bonusTrigger(v, k)) val += (7 + turnsLeft * 0.2) * sp.bonus;
    delete v.cells[k];
    val += Math.random() * 0.05;
    if (!best || val > best.val) best = { val, side: 'L', ...o };
  }
  if (!landscapeOnly && !banObj(v, id)) {
    const nObj = v.objs.length, nL = Object.keys(v.cells).length;
    let val = objEstimate(objOf(id), v, turnsLeft) * sp.objMul + sp.objAdd - Math.max(0, nObj + 1 - (nL + 2 * turnsLeft) / 4) * 3;
    if (S.turn === TURNS && objEstimate(objOf(id), v, 0) === 0) val = -1;
    if (val > best.val) best = { val, side: 'O' };
  }
  return best;
}
function botMove(S, p) {
  const td = todo(S, p);
  if (!td) return null;
  if (stratOf(S, p).expert) return expertMove(S, p, td);
  if (stratOf(S, p).random) {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const tile = td.kind === 'bonus' ? td.tile : pick(td.tiles), valley = td.kind === 'bonus' ? td.valley : pick(td.valleys);
    if (td.kind !== 'bonus' && Math.random() < 0.3) return { p, tile, valley, side: 'O' };
    return { p, tile, valley, side: 'L', ...pick(landscapeOptions(S.valleys[valley], tile)) };
  }
  if (td.kind === 'bonus') {
    const b = bestFor(S, p, td.valley, td.tile, true);
    return { p, tile: td.tile, valley: td.valley, ...b };
  }
  let best = null;
  for (const id of td.tiles) for (const vi of td.valleys) {
    const b = bestFor(S, p, vi, id, false);
    // en mode multi, garder une bonne tuile pour l'autre vallée : simple glouton sur la meilleure valeur
    if (!best || b.val > best.val) best = { ...b, tile: id, valley: vi };
  }
  return { p, ...best };
}

if (typeof module !== 'undefined') module.exports = { suggest, HINTS, canUndoOwn, valleyWidth, XP, OBJROWS, DEFAULT_COUNTS, buildDeck, setupTiles, countsTotal, BASE_N, objOf, setObjMap: m => { OBJMAP = m; }, STRATS, scoreObjective, valleyStats, objLabel, FAMILY, newGame, applyAction, botMove, todo, scoreValley, TILES, valleysOf, finish, objStatus, longestNetwork };

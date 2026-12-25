// ===== Sweet Valley — interface, bots et réseau =====
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SQ3 = Math.sqrt(3);
const HEXPTS = '1,0 0.5,0.866 -0.5,0.866 -1,0 -0.5,-0.866 0.5,-0.866';
const center = (q, r) => [1.5 * q, SQ3 * (r + q / 2)];

let S = null;          // état de partie (copie locale)
let me = 0;            // mon siège
let role = 'local';    // 'local' | 'host' | 'client'
let sel = null;        // {tile, side, valley, q, r, rot}
let viewAll = false;
let peek = {};          // Vallées où l'on regarde la main du bot
let net = { peer: null, conns: [], conn: null, code: null, lobby: [], seats: 4, token: null };

// ---------- tuiles tour (même dessin que sur la planche à imprimer)
// Tuiles spéciales : tours 1 à 8 (le soleil se lève puis se couche) et bonus du plus long chemin / de la plus longue rivière.
// specialSVG(spec, pointy) -> chaîne <svg> ; spec = {type:'turn', n} ou {type:'bonus', f:'p'|'r'}
// rivière « naturelle » : berges, eau, reflet doux et quelques scintillements irréguliers (plus de marquage central façon route)
function riverPath(d, w = 1) {
  return `<path d="${d}" fill="none" stroke="#2f6e98" stroke-width="${0.22 * w}" stroke-linecap="round" stroke-opacity=".85"/><path d="${d}" fill="none" stroke="#4f9fd4" stroke-width="${0.16 * w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#86c8ee" stroke-width="${0.07 * w}" stroke-linecap="round" stroke-opacity=".7"/><path d="${d}" fill="none" stroke="#eef8fd" stroke-width="${0.022 * w}" stroke-linecap="round" stroke-dasharray=".015 .19 .035 .27" stroke-opacity=".9"/>`;
}
const EDGE = '#1a1a1a', EDGE_W = 0.045, RED = '#d62828';   // bord noir de toutes les tuiles, liseré rouge des objectifs et bonus
function specialSVG(spec, pointy) {
  const sq = spec.type === 'turn';   // les tuiles tour sont carrées
  const vb = sq ? '-1 -1 2 2' : pointy ? '-0.866 -1 1.732 2' : '-1 -0.866 2 1.732';
  const hex = pointy ? '0,-1 0.866,-0.5 0.866,0.5 0,1 -0.866,0.5 -0.866,-0.5' : '1,0 0.5,0.866 -0.5,0.866 -1,0 -0.5,-0.866 0.5,-0.866';
  const uid = 'sp' + Math.random().toString(36).slice(2, 8);
  let g = '';
  if (spec.type === 'turn') {
    const n = spec.n, t = (n - 1) / 7;
    const SKY = [['#f6a58f', '#fde2b0'], ['#f9c6a0', '#fdeccb'], ['#8cc3ee', '#e3f1fb'], ['#6fb1e8', '#d8ecfb'], ['#6fb1e8', '#d8ecfb'], ['#8cc3ee', '#f3e6c4'], ['#f39a62', '#fbd08a'], ['#5d4a8c', '#ee8a5c']][n - 1];
    const SUN = ['#ff8a3d', '#ffb347', '#ffd54a', '#ffe066', '#ffe066', '#ffd54a', '#ffa23d', '#ff7a33'][n - 1];
    const HILL = [['#8fbf7a', '#5e9150'], ['#8fc27a', '#5f9752'], ['#86c06f', '#579a4a'], ['#86c06f', '#579a4a'], ['#86c06f', '#579a4a'], ['#8ab86f', '#5d924c'], ['#8aa46a', '#5f7f4b'], ['#6b7a5c', '#485a43']][n - 1];
    const th = Math.PI * (n - 0.5) / 8;                 // de l'horizon gauche (tour 1) à l'horizon droit (tour 8)
    const sx = -0.78 * Math.cos(th), sy = 0.22 - 0.72 * Math.sin(th);
    g += `<defs><linearGradient id="${uid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset="1" stop-color="${SKY[1]}"/></linearGradient>
      <radialGradient id="${uid}g"><stop offset="0" stop-color="${SUN}" stop-opacity=".55"/><stop offset="1" stop-color="${SUN}" stop-opacity="0"/></radialGradient></defs>
      <rect x="-1.1" y="-1.1" width="2.2" height="2.2" fill="url(#${uid}s)"/>
      <circle cx="${sx}" cy="${sy}" r="0.34" fill="url(#${uid}g)"/><circle cx="${sx}" cy="${sy}" r="0.15" fill="${SUN}"/>`;
    if (n === 8) g += `<circle cx="-0.45" cy="-0.55" r="0.012" fill="#fff"/><circle cx="-0.2" cy="-0.7" r="0.01" fill="#fff"/><circle cx="0.05" cy="-0.5" r="0.012" fill="#fff"/><circle cx="-0.6" cy="-0.3" r="0.009" fill="#fff"/>`;
    g += `<path d="M-1.1,0.3 C-0.6,0.05 -0.3,0.12 0.05,0.28 C0.4,0.42 0.75,0.08 1.1,0.18 L1.1,1.1 L-1.1,1.1 Z" fill="${HILL[0]}"/>
      <path d="M-1.1,0.55 C-0.5,0.32 0.1,0.62 0.5,0.45 C0.8,0.33 1,0.42 1.1,0.4 L1.1,1.1 L-1.1,1.1 Z" fill="${HILL[1]}"/>
      <path d="M-0.15,0.33 C0.05,0.45 -0.25,0.6 0.0,0.72 C0.2,0.82 0.05,0.95 0.1,1.1" fill="none" stroke="#7ec0e6" stroke-width="0.07" stroke-linecap="round" opacity="${n === 8 ? 0.6 : 0.9}"/>
      <text x="0" y="${pointy ? 0.62 : 0.6}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="0.3" fill="#fff" stroke="#4a3b2a" stroke-width="0.022" paint-order="stroke">Tour ${n}</text>`;
  } else {
    // tuiles bonus : fond noir, pour les distinguer d'un coup d'œil des objectifs ordinaires
    const riv = spec.f === 'r', D = 'M-1.1,0.55 C-0.4,0.25 0.3,0.75 1.1,0.4';
    g += `<rect x="-1.1" y="-1.1" width="2.2" height="2.2" fill="#161616"/>`;
    g += riv ? riverPath(D, 1.2) : `<path d="${D}" fill="none" stroke="#8a6a3e" stroke-width="0.19" stroke-linecap="round"/><path d="${D}" fill="none" stroke="#efdcb0" stroke-width="0.12"/>`;
    g += `<text x="0" y="-0.42" text-anchor="middle" font-size="0.32">🏆</text>
      <text x="0" y="0.02" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="0.36" fill="#f5c542">+15</text>
      <text x="0" y="0.22" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="0.13" fill="#fff">${riv ? 'Plus longue rivière' : 'Plus long chemin'}</text>`;
    if (spec.len != null) g += `<text x="0" y="0.78" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="0.17" fill="#fff" stroke="#4a3b2a" stroke-width="0.03" paint-order="stroke">${spec.len} tuiles</text>`;
  }
  if (sq) return `<svg viewBox="${vb}" style="width:100%;height:100%;display:block"><defs><clipPath id="${uid}c"><rect x="-1" y="-1" width="2" height="2"/></clipPath></defs><g clip-path="url(#${uid}c)">${g}</g><rect x="-1" y="-1" width="2" height="2" fill="none" stroke="${EDGE}" stroke-width="${2 * EDGE_W}"/></svg>`;
  return `<svg viewBox="${vb}" style="width:100%;height:100%;display:block"><defs><clipPath id="${uid}c"><polygon points="${hex}"/></clipPath></defs><g clip-path="url(#${uid}c)">${g}<polygon points="${hex}" transform="scale(0.88)" fill="none" stroke="${RED}" stroke-width="0.05"/></g><polygon points="${hex}" fill="none" stroke="${EDGE}" stroke-width="${2 * EDGE_W}" clip-path="url(#${uid}c)"/></svg>`;
}

// ---------- dessin des tuiles
function landscapeG(id, rot, x, y, extra = '') {
  const T = TILES[id];
  // les items restent à l'endroit quand la tuile tourne : chaque emoji est placé dans un groupe contre-tourné
  const svg = rot % 6 ? T.s.replace(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)<\/text>/g, (m, a, b, rest, txt) => `<g transform="translate(${a} ${b}) rotate(${-60 * rot})"><text x="0" y="0"${rest}>${txt}</text></g>`) : T.s;
  return `<g transform="translate(${x} ${y}) rotate(${60 * rot})" ${extra}><g clip-path="url(#hexclip)"><polygon points="${HEXPTS}" fill="${TERR[T.t].c}"/>${svg}<polygon points="${HEXPTS}" fill="none" stroke="${EDGE}" stroke-width="${2 * EDGE_W}"/></g></g>`;
}
function tileSVG(id, rot = 0, cls = '') {
  return `<svg class="${cls}" viewBox="-1.05 -0.92 2.1 1.84">${landscapeG(id, rot, 0, 0)}</svg>`;
}
function motifSVG(a, b) {
  const r = 0.5, cells = [[0, 0, a], [1.5 * r, -0.866 * r, a], [1.5 * r, 0.866 * r, b], [3 * r, 0, b]];
  return `<svg viewBox="-0.6 -0.95 2.7 1.9" class="motif">${cells.map(([x, y, t]) => `<polygon transform="translate(${x} ${y}) scale(${r})" points="${HEXPTS}" fill="${TERR[t].c}" stroke="#5a4a33" stroke-width="0.08"/>`).join('')}</svg>`;
}
const OBJEDGE = `<svg class="edge" viewBox="-1 -0.866 2 1.732" preserveAspectRatio="none"><polygon points="${HEXPTS}" transform="scale(0.9)" fill="none" stroke="${RED}" stroke-width="0.045"/><polygon points="${HEXPTS}" fill="none" stroke="${EDGE}" stroke-width="${2 * EDGE_W}"/></svg>`;
// ---------- icônes des objectifs : petits dessins précis (terrain, item, chemin, rivière, nombre), sans symbole ambigu
const IC_HEX = (x, y, r, fill, extra = '') => `<polygon transform="translate(${x} ${y}) scale(${r})" points="${HEXPTS}" fill="${fill}" stroke="#4a3b2a" stroke-width="${0.09 / r * 0.5}"/>${extra}`;
const IC_NEUTRAL = '#efe6cf';
function icItem(i, x, y, sz = 0.5) { return `<circle cx="${x}" cy="${y}" r="${sz * 0.62}" fill="#fffaf0" stroke="${ITEMS[i].c}" stroke-width="0.05"/><text x="${x}" y="${y + sz * 0.04}" font-size="${sz * 0.78}" text-anchor="middle" dominant-baseline="central">${ITEMS[i].e}</text>`; }
function icNum(t, x, sz = 0.5) { return `<text x="${x}" y="0.02" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="${sz}" fill="#4a3b2a" text-anchor="middle" dominant-baseline="central">${t}</text>`; }
function icSlash(x, y, r) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#d62828" stroke-width="0.07"/><line x1="${x - r * 0.7}" y1="${y + r * 0.7}" x2="${x + r * 0.7}" y2="${y - r * 0.7}" stroke="#d62828" stroke-width="0.07"/>`; }
function icLine(kind, d, w = 0.55) { return kind === 'r' ? riverPath(d, w) : `<path d="${d}" fill="none" stroke="#8a6a3e" stroke-width="${0.19 * w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#efdcb0" stroke-width="${0.11 * w}" stroke-linecap="round"/>`; }
function icRow(parts) {   // parts : [largeur, contenu dessiné entre x=0 et x=largeur, y de -0.5 à 0.5]
  let x = 0, g = '';
  for (const [w, f] of parts) { g += `<g transform="translate(${x} 0)">${f}</g>`; x += w + 0.08; }
  x -= 0.08;
  return `<svg class="oico" viewBox="-0.05 -0.52 ${x + 0.1} 1.04" style="height:2.1em;width:${(x + 0.1) * 2.1 / 1.04}em">${g}</svg>`;
}
function objIcon(o) {
  const T = o.t && TERR[o.t], hx = (fill, inner = '') => [0.9, IC_HEX(0.45, 0, 0.42, fill) + inner];
  const dots = (n, col = '#4a3b2a') => { const pos = { 2: [[-0.12, 0], [0.12, 0]], 3: [[-0.15, 0.07], [0.15, 0.07], [0, -0.13]], 4: [[-0.12, -0.11], [0.12, -0.11], [-0.12, 0.11], [0.12, 0.11]] }[n]; return pos.map(([a, b]) => `<circle cx="${0.45 + a}" cy="${b}" r="0.075" fill="${col}"/>`).join(''); };
  const chain = (kind, cols) => { const n = cols.length, r = 0.26, w = 0.45 * n + 0.1; let g = ''; cols.forEach((c, k) => g += IC_HEX(0.3 + 0.39 * k, k % 2 ? 0.12 : -0.12, r, c)); g += icLine(kind, `M0.08,-0.12 ${cols.map((c, k) => `L${0.3 + 0.39 * k},${k % 2 ? 0.12 : -0.12}`).join(' ')} L${0.3 + 0.39 * (n - 1) + 0.22},${(n - 1) % 2 ? 0.12 : -0.12}`); return [w, g]; };
  switch (o.k) {
    case 'six': return icRow([[0.55, icNum('6×', 0.27)], [0.7, icItem(o.i, 0.35, 0)]]);
    case 'ten': return icRow([[0.75, icNum('10×', 0.37)], [0.7, icItem(o.i, 0.35, 0)]]);
    case 'pair': return icRow([hx(IC_NEUTRAL, icItem(o.i, 0.3, 0, 0.32) + icItem(o.i, 0.6, 0, 0.32))]);
    case 'noitem': return icRow([[0.8, icItem(o.i, 0.4, 0) + icSlash(0.4, 0, 0.36)]]);
    case 'noterr': return icRow([[0.9, IC_HEX(0.45, 0, 0.42, T.c) + icSlash(0.45, 0, 0.36)]]);
    case 'least': return icRow([[0.7, icNum('min', 0.35, 0.36)], hx(T.c)]);
    case 'sixsix': return icRow([[0.5, icNum('6×', 0.25, 0.42)], [0.62, icItem(o.i, 0.31, 0, 0.45)], [0.5, icNum('6×', 0.25, 0.42)], hx(T.c)]);
    case 'double': return icRow([hx(IC_NEUTRAL, dots(2))]);
    case 'four': return icRow([hx(IC_NEUTRAL, dots(4))]);
    case 'territems': return icRow([hx(T.c, dots(3, '#fffaf0'))]);
    case 'items20': return icRow([[0.75, icNum('20×', 0.37)], [1.1, [...IK].map((i, k) => `<circle cx="${0.11 + k * 0.22}" cy="0" r="0.1" fill="${ITEMS[i].c}" stroke="#4a3b2a" stroke-width="0.025"/>`).join('')]]);
    case 'adjitem': return icRow([[1.3, IC_HEX(0.38, 0, 0.36, IC_NEUTRAL) + IC_HEX(0.92, 0, 0.36, IC_NEUTRAL) + icItem(o.i, 0.38, 0, 0.42) + icItem(o.i, 0.92, 0, 0.42)]]);
    case 'cluster4': { let g = ''; [[0.3, -0.2], [0.75, -0.2], [0.52, 0.2], [0.97, 0.2]].forEach(([a, b]) => g += IC_HEX(a, b, 0.25, IC_NEUTRAL) + icItem(o.i, a, b, 0.28)); return icRow([[0.55, icNum('4', 0.27)], [1.25, g]]); }
    case 'empty': return icRow([[0.9, IC_HEX(0.45, 0, 0.42, IC_NEUTRAL) + icLine('r', 'M0.2,-0.3 L0.7,0.3', 0.45) + icLine('p', 'M0.15,0.1 L0.75,-0.1', 0.45) + icSlash(0.45, 0, 0.36)]]);
    case 'bridge': return icRow([[0.9, IC_HEX(0.45, 0, 0.42, IC_NEUTRAL) + icLine('r', 'M0.45,-0.38 L0.45,0.38', 0.6) + icLine('p', 'M0.05,0 L0.85,0', 0.6)]]);
    case 'longpath': return icRow([chain('p', [IC_NEUTRAL, IC_NEUTRAL, IC_NEUTRAL])]);
    case 'longriver': return icRow([chain('r', [IC_NEUTRAL, IC_NEUTRAL, IC_NEUTRAL])]);
    case 'voyage': return icRow([chain('r', [...TK].map(t => TERR[t].c))]);
    case 'vadrouille': return icRow([chain('p', [...TK].map(t => TERR[t].c))]);
    case 'group3': return icRow([[0.55, icNum('3+', 0.27, 0.42)], [0.95, IC_HEX(0.25, 0.14, 0.24, '#b9c9a6') + IC_HEX(0.62, 0.14, 0.24, '#b9c9a6') + IC_HEX(0.435, -0.18, 0.24, '#b9c9a6')]]);
    case 'surround': { let g = IC_HEX(0.5, 0, 0.17, '#f5c542'); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g += IC_HEX(0.5 + 0.3 * Math.cos(a), 0.3 * Math.sin(a), 0.17, IC_NEUTRAL); } return icRow([[1, g]]); }
    case 'allall': return icRow([[1.15, [...IK].map((i, k) => `<text x="${0.12 + k * 0.23}" y="-0.2" font-size="0.24" text-anchor="middle" dominant-baseline="central">${ITEMS[i].e}</text>`).join('') + [...TK].map((t, k) => IC_HEX(0.16 + k * 0.28, 0.22, 0.12, TERR[t].c)).join('')]]);
    case 'wide': return icRow([[0.5, IC_HEX(0.25, 0, 0.22, IC_NEUTRAL)], [0.8, icNum('↔ 8', 0.4, 0.38)], [0.5, IC_HEX(0.25, 0, 0.22, IC_NEUTRAL)]]);
  }
  return null;
}
function objCard(id, small = false) {
  const o = objOf(id), x = objInfo(o), fam = FAMILY[o.k];
  let icon = esc(x.icon);
  if (x.iconCol) icon = icon.replace('⬢', `<span style="color:${x.iconCol}">⬢</span>`);
  if (x.motif) icon = motifSVG(...x.motif);
  else { const svg = objIcon(o); if (svg) icon = svg; }
  return `<div class="obj ${small ? 'small' : ''}" style="--fam:${FAMCOL[fam]}">${OBJEDGE}<div class="pts">${x.pts}</div><div class="ic">${icon}</div><div class="tx ${x.txt.length > 40 ? 'l' : ''}">${esc(x.txt)}</div></div>`;
}

// ---------- plateau d'une vallée
function boardSVG(vi, interactive) {
  const v = S.valleys[vi];
  const ks = Object.keys(v.cells);
  const front = interactive ? frontier(v) : [];
  const all = ks.concat(front).map(unkey).map(([q, r]) => center(q, r));
  let x0 = Math.min(...all.map(p => p[0])) - 1.1, x1 = Math.max(...all.map(p => p[0])) + 1.1;
  let y0 = Math.min(...all.map(p => p[1])) - 1, y1 = Math.max(...all.map(p => p[1])) + 1;
  const w = Math.max(x1 - x0, 6), h = Math.max(y1 - y0, 5);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let g = '';
  for (const k of ks) {
    const [q, r] = unkey(k), [x, y] = center(q, r), c = v.cells[k];
    g += landscapeG(c.id, c.rot, x, y);
    if (k === v.last) g += `<polygon transform="translate(${x} ${y})" points="${HEXPTS}" fill="none" stroke="#fff" stroke-width="0.06" stroke-dasharray="0.15 0.1" opacity="0.8"/>`;
  }
  if (canUndo(vi) && v.lastKind === 'L' && v.last) {
    const [q, r] = unkey(v.last), [x, y] = center(q, r);
    g += `<g class="undo" data-v="${vi}" transform="translate(${x} ${y})"><title>Annuler le coup de ${esc(S.players[v.lastBy].name)}</title><polygon points="${HEXPTS}" fill="rgba(255,255,255,.15)" stroke="#c0392b" stroke-width="0.07"/><circle cx="0.55" cy="-0.5" r="0.26" fill="#c0392b"/><text x="0.55" y="-0.5" font-size="0.34" fill="#fff" text-anchor="middle" dominant-baseline="central">↶</text></g>`;
  }
  for (const k of front) {
    const [q, r] = unkey(k), [x, y] = center(q, r);
    const on = sel && sel.valley === vi && sel.q === q && sel.r === r;
    if (on && sel.side === 'L') g += landscapeG(sel.tile, sel.rot, x, y, 'opacity="0.85" class="ghost"');
    g += `<polygon class="slot ${on ? 'on' : ''}" data-v="${vi}" data-q="${q}" data-r="${r}" transform="translate(${x} ${y}) scale(0.96)" points="${HEXPTS}"/>`;
  }
  return `<svg class="board" viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
}
function canUndo(vi) {
  const v = S.valleys[vi], rec = S.undo && S.undo[vi];
  return !!(S.phase === 'play' && !S.duo && rec && rec.turn === S.turn && v.lastBy === rec.p && v.owners.includes(me) && !S.players[me].bot);
}
function statsBar(vi, sc) {
  const st = sc.st, L = S.longest || { p: {}, r: {} };
  const items = Object.keys(ITEMS).map(i => `<span class="st ${st.items[i] ? '' : 'zero'}" title="${ITEMS[i].n}">${ITEMS[i].e}<b>${st.items[i]}</b></span>`).join('');
  const terr = Object.keys(TERR).map(t => `<span class="st ${st.terr[t] ? '' : 'zero'}" title="${TERR[t].n}"><i class="hx" style="background:${TERR[t].c}"></i><b>${st.terr[t]}</b></span>`).join('');
  const bridges = st.cs.filter(c => c.T.b).length;
  const net = `<span class="st" title="Plus long chemin (1 pt par tuile)">🛤️<b>${sc.lp}</b>${L.p.v === vi ? '<em class="trophy" title="Bonus +15 du plus long chemin">🏆+15</em>' : ''}</span>`
            + `<span class="st" title="Plus longue rivière (1 pt par tuile)">🌊<b>${sc.lr}</b>${L.r.v === vi ? '<em class="trophy" title="Bonus +15 de la plus longue rivière">🏆+15</em>' : ''}</span>`
            + `<span class="st ${bridges ? '' : 'zero'}" title="Ponts">🌉<b>${bridges}</b></span>`;
  return `<div class="stats">${items}<span class="sep"></span>${terr}<span class="sep"></span>${net}</div>`;
}
function hintBox(vi) {
  const v = S.valleys[vi], h = S.hints && S.hints[vi];
  if (S.duo || S.phase !== 'play') return '';
  const bot = v.owners.find(o => o !== me && S.players[o].bot);
  if (v.owners.includes(me) && !S.players[me].bot && bot != null)
    return `<div class="hintrow">💬 Consigne à ${esc(S.players[bot].name)} : <select class="hintsel" data-v="${vi}">${HINTS.map(([k, n]) => `<option value="${k}" ${h && h.h === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
  return h ? `<div class="hintrow">💬 Consigne de ${esc(S.players[h.by].name)} : ${esc(HINTS.find(x => x[0] === h.h)[1])}</div>` : '';
}
function peekBox(vi) {
  const rec = S.undo[vi], v = S.valleys[vi], bot = S.players[rec.p].name;
  const btn = `<button class="peekbtn" data-v="${vi}">${peek[vi] ? 'Masquer' : '👁 Voir'} la main de ${esc(bot)}</button>`;
  if (!peek[vi] || !rec.hand) return btn;
  const left = S.done[rec.p] ? (S.doneDiscard[rec.p] || []) : S.hands[rec.p];
  const sg = rec.sugg || [], last = sg[sg.length - 1];
  const face = (id, side) => {
    const played = id === rec.tile && side === v.lastKind, gone = id !== rec.tile && !left.includes(id), no = sg.some(x => !x.ok && x.tile === id && x.side === side);
    return `<button class="face sugg ${played ? 'chosen' : ''}" data-v="${vi}" data-t="${id}" data-s="${side}" ${played || gone || no ? 'disabled' : ''}>${side === 'L' ? tileSVG(id) : objCard(id, true)}<span>${played ? 'son coup' : gone ? 'déjà posée' : no ? 'refusé' : 'Suggérer'}</span></button>`;
  };
  return btn + `<div class="peek"><div class="none">Sa main au moment de jouer. Touchez une face pour la lui suggérer : il reste libre de refuser.</div>
    ${last ? `<div class="answer">${last.ok ? `<b>${esc(bot)} accepte</b> votre suggestion.` : `<b>${esc(bot)} garde son coup</b> : ${esc(last.why)}.`}</div>` : ''}
    ${rec.hand.map(id => `<div class="faces">${face(id, 'L')}${face(id, 'O')}</div>`).join('')}</div>`;
}
function valleyPanel(vi, mine) {
  const v = S.valleys[vi], sc = scoreValley(v, S, vi);
  const td = todo(S, me);
  const canHere = td && sel && sel.tile != null && (td.kind === 'bonus' ? td.valley === vi : td.valleys.includes(vi));
  const interactive = canHere && sel.side === 'L';
  const undoObj = canUndo(vi) && v.lastKind === 'O';
  const objs = sc.objs.map(d => {
    const o = objOf(d.id), stt = objStatus(o, v, sc.st);
    const cls = stt.fail ? 'fail' : (stt.ok && !stt.linear ? 'ok' : '');
    const undo = undoObj && d.id === v.lastObj ? `<button class="undoobj" data-v="${vi}" title="Annuler cet objectif posé par ${esc(S.players[v.lastBy].name)}">↶ annuler</button>` : '';
    return `<div class="objwrap ${cls}">${cls === 'ok' ? '<span class="check">✓</span>' : cls === 'fail' ? '<span class="check">✗</span>' : ''}${objCard(d.id, true)}<div class="objpts">${d.pts} pt${d.pts > 1 ? 's' : ''}</div>${stt.prog ? `<div class="prog">${esc(stt.prog)}</div>` : ''}${undo}</div>`;
  }).join('');
  const L = S.longest || { p: {}, r: {} };
  const bonus = ['p', 'r'].filter(f => L[f] && L[f].v === vi).map(f => `<div class="objwrap bonuswrap" title="Tuile bonus : elle passe à la Vallée qui fait plus long (5 tuiles ou plus)"><div class="bonustile">${specialSVG({ type: 'bonus', f, len: L[f].len }, false)}</div><div class="objpts">15 pts</div><div class="prog">${f === 'p' ? 'chemin' : 'rivière'} de ${L[f].len} tuiles</div></div>`).join('');
  const objsAll = bonus + objs || '<div class="none">Aucun objectif pour l’instant.</div>';
  const needHere = td && (td.kind === 'bonus' ? td.valley === vi : td.valleys.includes(vi));
  return `<section class="valley ${mine ? 'mine' : ''} ${needHere ? 'need' : ''}" data-v="${vi}">
    <header><h3>${esc(valleyName(S, vi, me))}</h3><span class="score">${sc.total} pts</span>${needHere ? '<span class="badge">à jouer ici</span>' : ''}</header>
    ${hintBox(vi)}
    ${statsBar(vi, sc)}
    ${canUndo(vi) ? `<div class="undohint">${esc(S.players[v.lastBy].name)} vient de jouer ici : cliquez sur ${v.lastKind === 'L' ? 'sa tuile (↶)' : 'son objectif (↶)'} pour annuler son coup. Il jouera alors autre chose.${S.undo[vi].drawn.length ? ' La tuile bonus gagnée par ce coup sera annulée aussi.' : ''}</div><div>${peekBox(vi)}</div>` : ''}
    ${boardSVG(vi, interactive)}
    ${canHere && sel.side === 'O' ? `<button class="primary placeobj" data-v="${vi}">Poser l’objectif dans cette Vallée</button>` : ''}
    ${interactive && sel.q != null && sel.valley === vi ? `<div class="ctrl"><button class="rot" data-d="-1">↺</button><button class="rot" data-d="1">↻</button><button class="primary confirm">Poser ici</button></div>` : ''}
    <div class="objs">${objsAll}</div>
  </section>`;
}

// ---------- rendu principal
function render() {
  if (!S) return;
  OBJMAP = S.objMap || null;
  if (TILES.length !== BASE_N + (S.extra || []).length) setupTiles(S.extra);
  if (S.phase === 'end') return renderEnd();
  $('#lobby').hidden = true; $('#game').hidden = false; $('#end').hidden = true;
  const td = todo(S, me);
  // titre / statut
  // les 8 tuiles tour en ligne : tours passés estompés, tour en cours en grand
  $('#turn').innerHTML = [...Array(TURNS)].map((_, i) => `<span class="tt ${i + 1 === S.turn ? 'on' : i + 1 < S.turn ? 'past' : ''}" title="Tour ${i + 1} / ${TURNS}">${specialSVG({ type: 'turn', n: i + 1 }, false)}</span>`).join('');
  let status = '';
  if (!td) {
    if (S.duo) status = S.bonus.some(b => b.length) ? 'Attente de la tuile bonus…' : 'Au tour de ' + esc(S.players[duoActor(S)].name) + '…';
    else if (S.wait && S.wait.includes(me)) status = 'Les bots ont joué dans vos Vallées : validez pour finir le tour, ou annulez un coup (↶), ou suggérez une autre tuile. <button id="okturn" class="primary">✓ Valider et finir le tour</button>';
    else if (S.wait && S.wait.length) status = 'Fin du tour : en attente de ' + S.wait.map(i => esc(S.players[i].name)).join(', ');
    else status = 'En attente des autres joueurs : ' + S.players.map((p, i) => S.done[i] ? '' : esc(p.name)).filter(Boolean).join(', ');
  } else if (td.kind === 'bonus') status = '✨ Tuile bonus ! Posez-la côté paysage dans la ' + esc(valleyName(S, td.valley, me)) + ', ou défaussez-la.';
  else if (td.kind === 'pick') status = 'Choisissez une tuile parmi les ' + S.offer.length + ' proposées et posez-la dans votre Vallée (paysage ou objectif).';
  else status = 'Posez une tuile dans : ' + td.valleys.map(vi => '<b>' + esc(valleyName(S, vi, me)) + '</b>').join(' et ') + '. La 3ᵉ tuile sera défaussée.';
  $('#status').innerHTML = status;
  // main
  let hand = [];
  if (td && td.kind === 'bonus') hand = [td.tile];
  else if (S.duo) hand = S.offer || [];
  else hand = S.hands[me] || [];
  if (sel && !hand.includes(sel.tile)) sel = null;
  if (td && td.kind === 'bonus' && (!sel || sel.tile !== td.tile)) sel = { tile: td.tile, side: 'L', valley: td.valley, rot: 0 };
  $('#handtitle').textContent = td && td.kind === 'bonus' ? 'Tuile bonus' : S.duo ? 'Tuiles proposées' : 'Votre main';
  const own = canUndoOwn(S, me);
  $('#undoown').hidden = !own;
  if (own) $('#undoown').textContent = '↶ Annuler mon dernier coup (' + valleyName(S, own.vi, me) + ')';
  $('#hand').innerHTML = hand.map(id => {
    const on = sel && sel.tile === id;
    const can = !!td;
    return `<div class="card ${on ? 'on' : ''} ${can ? '' : 'off'}" data-t="${id}">
      <div class="faces">
        <button class="face ${on && sel.side === 'L' ? 'chosen' : ''}" data-t="${id}" data-s="L" title="Poser côté paysage">${tileSVG(id, on && sel.side === 'L' ? sel.rot : 0)}<span>Paysage</span></button>
        <button class="face ${on && sel.side === 'O' ? 'chosen' : ''}" data-t="${id}" data-s="O" title="Poser côté objectif" ${td && td.kind === 'bonus' ? 'disabled' : ''}>${objCard(id)}<span>Objectif</span></button>
      </div>${td && td.kind === 'bonus' ? '<button id="discbonus" style="width:100%;margin-top:6px">Défausser la tuile bonus</button>' : ''}</div>`;
  }).join('') || '<div class="none">—</div>';
  // vallées
  const mineV = S.duo ? [me, 1 - me] : valleysOf(S, me);
  $('#valleys').innerHTML = mineV.map(vi => valleyPanel(vi, true)).join('');
  const others = S.valleys.map((_, i) => i).filter(i => !mineV.includes(i));
  $('#others').hidden = !others.length;
  $('#otherv').innerHTML = viewAll ? others.map(vi => valleyPanel(vi, false)).join('') : '';
  $('#toggleall').textContent = viewAll ? 'Masquer les autres Vallées' : 'Voir les autres Vallées (' + others.length + ')';
  // joueurs
  $('#players').innerHTML = S.players.map((p, i) => {
    const t = todo(S, i);
    return `<li class="${i === me ? 'me' : ''}">${p.bot ? '🤖' : '🙂'} ${esc(p.name)} ${t ? '<i>joue…</i>' : !S.duo && !S.done[i] ? '<i>attend</i>' : '<i class="ok">✓</i>'}</li>`;
  }).join('');
  $('#log').innerHTML = S.log.slice(-14).map(l => `<div>${esc(l)}</div>`).join('');
  $('#log').scrollTop = 1e6;
}
function renderEnd() {
  $('#lobby').hidden = true; $('#game').hidden = true; $('#end').hidden = false;
  const medals = ['🥇', '🥈', '🥉'];
  $('#ranking').innerHTML = S.final.map((f, i) => `<tr class="${f.p === me ? 'me' : ''}"><td>${medals[i] || i + 1}</td><td>${S.players[f.p].bot ? '🤖' : '🙂'} ${esc(f.name)}</td><td>${f.parts.map(vi => S.valleyScores[vi].total).join(' + ')}</td><td><b>${f.total}</b></td></tr>`).join('');
  $('#endvalleys').innerHTML = S.valleys.map((v, vi) => {
    const sc = S.valleyScores[vi];
    return `<section class="valley"><header><h3>${esc(valleyName(S, vi, null))}</h3><span class="score">${sc.total} pts</span></header>${boardSVG(vi, false)}
      <table class="det">${sc.det.map(d => `<tr style="--fam:${FAMCOL[d.fam]}"><td>${esc(d.label)}</td><td>${d.pts}</td></tr>`).join('') || '<tr><td>Aucun objectif</td><td>0</td></tr>'}</table></section>`;
  }).join('');
  $('#again').hidden = role === 'client';
}

// ---------- interactions
document.addEventListener('click', e => {
  const t = e.target.closest('button, .slot, .card, .undo');
  if (!t || !S) return;
  const td = todo(S, me);
  if (t.id === 'undoown') {
    const a = { type: 'undoOwn', p: me };
    if (role === 'client') net.conn.send({ t: 'act', a });
    else { const err = applyAction(S, a); if (err) toast(err); changed(); }
    return;
  }
  if (t.classList.contains('peekbtn')) { peek[t.dataset.v] = !peek[t.dataset.v]; render(); return; }
  if (t.classList.contains('sugg')) {
    const a = { type: 'suggest', p: me, valley: +t.dataset.v, tile: +t.dataset.t, side: t.dataset.s };
    if (role === 'client') net.conn.send({ t: 'act', a });
    else { const err = applyAction(S, a); if (err) toast(err); changed(); }
    return;
  }
  if (t.id === 'okturn') { act({ type: 'ok', p: me }); return; }
  if (t.id === 'discbonus') { if (td && td.kind === 'bonus') act({ p: me, tile: td.tile, valley: td.valley, side: 'D' }); return; }
  if (t.classList.contains('undo') || t.classList.contains('undoobj')) {
    const vi = +t.dataset.v;
    if (role === 'client') net.conn.send({ t: 'act', a: { type: 'undo', p: me, valley: vi } });
    else { const err = applyAction(S, { type: 'undo', p: me, valley: vi }); if (err) toast(err); else toast('Coup annulé : le bot va jouer autre chose.'); changed(); }
    return;
  }
  if (t.classList.contains('face')) {
    if (!td) return;
    const id = +t.dataset.t, side = t.dataset.s;
    if (td.kind === 'bonus' && side === 'O') return;
    const valley = td.kind === 'bonus' ? td.valley : (sel && sel.valley != null && td.valleys.includes(sel.valley) ? sel.valley : (td.valleys.length === 1 ? td.valleys[0] : null));
    sel = { tile: id, side, valley: side === 'O' ? null : valley, rot: sel && sel.tile === id ? sel.rot : 0, q: null, r: null };
    render();
    return;
  }
  if (t.classList.contains('slot')) {
    if (!sel || sel.side !== 'L') return;
    sel.valley = +t.dataset.v; sel.q = +t.dataset.q; sel.r = +t.dataset.r;
    render(); return;
  }
  if (t.classList.contains('rot')) { sel.rot = (sel.rot + +t.dataset.d + 6) % 6; render(); return; }
  if (t.classList.contains('confirm')) { act({ p: me, tile: sel.tile, valley: sel.valley, side: 'L', q: sel.q, r: sel.r, rot: sel.rot }); return; }
  if (t.classList.contains('placeobj')) { act({ p: me, tile: sel.tile, valley: +t.dataset.v, side: 'O' }); return; }
  if (t.id === 'toggleall') { viewAll = !viewAll; render(); }
});
document.addEventListener('keydown', e => {
  if (!sel || sel.side !== 'L' || e.target.tagName === 'INPUT') return;
  if (e.key === 'r' || e.key === 'R') { sel.rot = (sel.rot + (e.shiftKey ? 5 : 1)) % 6; render(); }
});
function toast(m) { const d = $('#toast'); d.textContent = m; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => d.hidden = true, 3500); }
function act(a) {
  sel = null;
  if (role === 'client') { net.conn.send({ t: 'act', a }); return; }
  const err = applyAction(S, a);
  if (err) toast(err);
  changed();
}

// ---------- hôte : diffusion + bots
let botTimer = null;
function changed() {
  render();
  if (role === 'host') broadcast();
  scheduleBots();
}
function scheduleBots() {
  clearTimeout(botTimer);
  if (!S || S.phase !== 'play') return;
  const ready = S.players.map((p, i) => i).filter(i => S.players[i].bot && todo(S, i));
  if (!ready.length) return;
  botTimer = setTimeout(() => {
    const p = ready[Math.floor(Math.random() * ready.length)];
    const a = botMove(S, p);
    if (a) { const err = applyAction(S, a); if (err) console.warn('bot', err, a); }
    changed();
  }, 450 + Math.random() * 500);
}
// envoi allégé : les données fixes de la partie (objectifs des tuiles, tuiles ajoutées) ne partent qu'une fois par invité,
// l'historique d'annulation est réduit au dernier coup du joueur concerné, le journal aux dernières lignes,
// et plusieurs changements rapprochés (coups de bots enchaînés) ne donnent qu'un seul envoi.
const STATIC_KEYS = ['objMap', 'extra', 'counts'];
function stateFor(c, seat) {
  const o = {};
  for (const k in S) if (!STATIC_KEYS.includes(k) && k !== 'hist' && k !== 'log') o[k] = S[k];
  o.log = S.log.slice(-20);
  const h = S.hist && S.hist[seat];
  o.hist = h && h.length ? { [seat]: [h[h.length - 1]] } : {};
  if (c.stS !== S) { c.stS = S; for (const k of STATIC_KEYS) o[k] = S[k]; o.full = 1; }
  return { t: 'state', S: o };
}
function sendState(c) { const seat = net.lobby.findIndex(x => x.conn === c); if (c.open) c.send(stateFor(c, seat)); }
function broadcast() {
  if (net.bcTimer) return;
  net.bcTimer = setTimeout(() => { net.bcTimer = null; if (S) for (const c of net.conns) sendState(c); }, 40);
}
function recvState(d) {
  const n = d.S;
  if (!n.full && S) for (const k of STATIC_KEYS) n[k] = S[k];
  delete n.full;
  S = n; setupTiles(S.extra); render();
}

// ===== Relais de secours : messagerie MQTT publique (passe là où la connexion directe entre navigateurs est bloquée) =====
// Client MQTT 3.1.1 minimal sur WebSocket (QoS 0). Les messages sont relayés par un serveur public : pas de compte nécessaire.
const RELAY_BROKERS = (() => {
  const h = new URLSearchParams(location.search).get('relay');
  return h ? [h] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
})();
const RELAY_PREFIX = 'sweetvalley-jeu-v1/';
class Mqtt {
  constructor(url) {
    this.url = url; this.subs = {}; this.buf = new Uint8Array(0); this.pid = 1; this.ready = false; this.onclose = null;
  }
  static enc(s) { return new TextEncoder().encode(s); }
  static len(n) { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; o.push(b); } while (n > 0); return o; }
  static str(s) { const b = Mqtt.enc(s); return [b.length >> 8, b.length & 255, ...b]; }
  packet(type, body) { const h = [type, ...Mqtt.len(body.length)]; const a = new Uint8Array(h.length + body.length); a.set(h); a.set(body, h.length); return a; }
  connect(timeout = 6000) {
    return new Promise((ok, ko) => {
      let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { ko(e); return; }
      this.ws = ws; ws.binaryType = 'arraybuffer';
      const t = setTimeout(() => { try { ws.close(); } catch (e) { } ko(new Error('délai')); }, timeout);
      ws.onopen = () => {
        const cid = 'sv' + Math.random().toString(36).slice(2, 12);
        const body = [...Mqtt.str('MQTT'), 4, 2, 0, 60, ...Mqtt.str(cid)];
        ws.send(this.packet(0x10, body));
      };
      ws.onmessage = ev => this.recv(new Uint8Array(ev.data), () => { clearTimeout(t); this.ready = true; this.ping = setInterval(() => { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) { } }, 25000); ok(this); });
      ws.onerror = () => { clearTimeout(t); if (!this.ready) ko(new Error('erreur')); };
      ws.onclose = () => { clearTimeout(t); clearInterval(this.ping); const was = this.ready; this.ready = false; if (!was) ko(new Error('fermé')); else if (this.onclose) this.onclose(); };
    });
  }
  recv(chunk, onConnack) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      if (this.buf.length < 2) return;
      let mul = 1, len = 0, i = 1, byte;
      do { if (i >= this.buf.length) return; byte = this.buf[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
      if (this.buf.length < i + len) return;
      const type = this.buf[0], body = this.buf.slice(i, i + len); this.buf = this.buf.slice(i + len);
      if ((type >> 4) === 2) onConnack && onConnack();
      else if ((type >> 4) === 3) {
        const tl = (body[0] << 8) | body[1], topic = new TextDecoder().decode(body.slice(2, 2 + tl));
        let off = 2 + tl; if (type & 6) off += 2;
        const txt = new TextDecoder().decode(body.slice(off));
        for (const f in this.subs) if (f === topic) { try { this.subs[f](JSON.parse(txt)); } catch (e) { } }
      }
    }
  }
  sub(topic, cb) { this.subs[topic] = cb; const id = this.pid++; this.ws.send(this.packet(0x82, [id >> 8, id & 255, ...Mqtt.str(topic), 0])); }
  pub(topic, obj) { if (!this.ready) return; this.ws.send(this.packet(0x30, [...Mqtt.str(topic), ...Mqtt.enc(JSON.stringify(obj))])); }
  close() { try { this.ws.send(new Uint8Array([0xE0, 0])); this.ws.close(); } catch (e) { } }
}
// connexion « virtuelle » qui se comporte comme une connexion PeerJS (send / on('data'|'close') / open)
class RelayConn {
  constructor(sendFn) { this.h = {}; this.open = true; this.sendFn = sendFn; this.relay = true; }
  on(ev, cb) { (this.h[ev] = this.h[ev] || []).push(cb); return this; }
  emit(ev, x) { for (const cb of (this.h[ev] || [])) cb(x); }
  send(d) { if (this.open) this.sendFn(d); }
  close() { if (!this.open) return; this.open = false; this.emit('close'); }
}
// côté hôte : écoute sur tous les relais (reconnexion automatique), crée une connexion par invité
function relayHost(code, onConn) {
  const clients = {}, ms = [];
  let stopped = false;
  const listen = (bi) => {
    if (stopped) return;
    const m = ms[bi] = new Mqtt(RELAY_BROKERS[bi]);
    m.onclose = () => setTimeout(() => listen(bi), 3000);
    m.connect().then(() => {
      m.sub(RELAY_PREFIX + code + '/h', msg => {
        if (!msg || !msg.from) return;
        let c = clients[msg.from];
        if (msg.bye) { if (c) { delete clients[msg.from]; c.close(); } return; }
        if (!c || !c.open) {
          c = clients[msg.from] = new RelayConn(d => { const mm = ms[c.bi]; if (mm) mm.pub(RELAY_PREFIX + code + '/c/' + msg.from, d); });
          c.seen = Date.now(); c.bi = bi; onConn(c);
        }
        c.seen = Date.now(); c.bi = bi; // on répond par le relais que l'invité utilise en ce moment
        if (msg.d) c.emit('data', msg.d);
      });
    }).catch(() => setTimeout(() => listen(bi), 15000));
  };
  RELAY_BROKERS.forEach((u, bi) => listen(bi));
  // un invité silencieux depuis 45 s est considéré comme parti
  const iv = setInterval(() => { for (const id in clients) if (Date.now() - clients[id].seen > 45000) { const c = clients[id]; delete clients[id]; c.close(); } }, 10000);
  return () => { stopped = true; clearInterval(iv); ms.forEach(m => { if (m) { m.onclose = null; m.close(); } }); };
}
// côté invité : premier relais qui répond ; si la liaison avec le relais tombe, on se reconnecte en gardant la même identité
function relayJoin(code) {
  const me = Math.random().toString(36).slice(2, 12);
  let m = null, hb = null, closing = false;
  const c = new RelayConn(d => m && m.pub(RELAY_PREFIX + code + '/h', { from: me, d }));
  const open = async (first) => {
    for (let round = 0; round < (first ? 1 : 4); round++) {
      for (const url of RELAY_BROKERS) {
        const x = new Mqtt(url);
        try { await x.connect(); } catch (e) { continue; }
        if (closing) { x.close(); return true; }
        m = x;
        m.sub(RELAY_PREFIX + code + '/c/' + me, d => c.emit('data', d));
        m.pub(RELAY_PREFIX + code + '/h', { from: me });
        m.onclose = () => { m = null; if (!closing) open(false).then(ok => { if (!ok) c.close(); }); };
        return true;
      }
      await new Promise(r => setTimeout(r, 3000));
    }
    return false;
  };
  hb = setInterval(() => m && m.pub(RELAY_PREFIX + code + '/h', { from: me }), 15000);
  const origClose = c.close.bind(c);
  c.close = () => { closing = true; clearInterval(hb); if (m) { m.pub(RELAY_PREFIX + code + '/h', { from: me, bye: 1 }); const mm = m; mm.onclose = null; setTimeout(() => mm.close(), 300); } origClose(); };
  window.addEventListener('beforeunload', () => m && m.pub(RELAY_PREFIX + code + '/h', { from: me, bye: 1 }));
  return open(true).then(ok => { if (!ok) { clearInterval(hb); throw new Error('aucun relais joignable'); } return c; });
}

// ---------- lobby
// serveurs utilisés pour établir la connexion directe entre navigateurs (STUN) ou la relayer quand les réseaux la bloquent (TURN)
const ICE = { iceServers: [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
], sdpSemantics: 'unified-plan' };
function peerOpts() { const h = new URLSearchParams(location.search).get('peerhost'); const base = { config: ICE }; if (!h) return base; const [host, port] = h.split(':'); return { ...base, host, port: +port || 9000, path: '/', secure: false }; }
function newCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...Array(5)].map(() => a[Math.floor(Math.random() * a.length)]).join(''); }
function myName() { const n = $('#name').value.trim() || 'Joueur'; try { localStorage.setItem('sv_name', n); } catch (e) { } return n.slice(0, 20); }
function token() { if (!net.token) { try { net.token = localStorage.getItem('sv_tok'); } catch (e) { } if (!net.token) { net.token = Math.random().toString(36).slice(2); try { localStorage.setItem('sv_tok', net.token); } catch (e) { } } } return net.token; }

function startLocal() {
  const n = +$('#nbots').value + 1;
  role = 'local'; me = 0;
  const players = [{ name: myName() }];
  const names = ['Bot Myrtille', 'Bot Noisette', 'Bot Sureau', 'Bot Mélisse', 'Bot Ortie'];
  for (let i = 1; i < n; i++) players.push({ name: names[i - 1], bot: true });
  S = newGame(players, { counts: chosenCounts() }); sel = null; changed();
}
function hostOnline() {
  if (typeof Peer === 'undefined') { toast('Le module réseau n’a pas pu se charger (connexion internet ?).'); return; }
  role = 'host'; me = 0; net.code = newCode();
  net.lobby = [{ name: myName(), tok: token(), conn: null }];
  net.peer = new Peer('sweetvalley-' + net.code.toLowerCase(), peerOpts());
  $('#lobbyhost').hidden = false; $('#lobbychoice').hidden = true;
  const url = location.origin + location.pathname + location.search + '#' + net.code;
  $('#invite').value = url; $('#code').textContent = net.code;
  $('#netstate').textContent = 'Connexion au serveur de rendez-vous…';
  net.peer.on('open', () => { $('#netstate').textContent = 'Partie ouverte : partagez le lien ou le code ci-dessous. Gardez cette page ouverte et au premier plan.'; });
  net.peer.on('disconnected', () => { $('#netstate').textContent = 'Liaison avec le serveur de rendez-vous perdue : reconnexion…'; try { net.peer.reconnect(); } catch (e) { } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && net.peer && net.peer.disconnected && !net.peer.destroyed) try { net.peer.reconnect(); } catch (e) { } });
  net.peer.on('error', err => { $('#netstate').textContent = 'Erreur réseau : ' + err.type; if (err.type === 'unavailable-id') { net.peer.destroy(); net.relayStop && net.relayStop(); hostOnline(); } });
  const onConn = c => {
    net.conns.push(c);
    c.on('data', d => hostMsg(c, d));
    c.on('close', () => { net.conns = net.conns.filter(x => x !== c); const l = net.lobby.find(x => x.conn === c); if (l) { l.conn = null; } renderLobby(); if (l) hostChat(null, l.name + ' s’est déconnecté.'); });
  };
  net.peer.on('connection', onConn);
  net.relayStop = relayHost(net.code, onConn); // relais de secours, pour les invités dont le réseau bloque la connexion directe
  renderLobby();
}
function hostMsg(c, d) {
  if (d.t === 'join') {
    let l = net.lobby.find(x => x.tok === d.tok);
    if (!l) {
      if (S) { c.send({ t: 'full', why: 'La partie a déjà commencé.' }); return; }
      if (net.lobby.length >= 6) { c.send({ t: 'full', why: 'La partie est complète.' }); return; }
      l = { name: String(d.name || 'Joueur').slice(0, 20), tok: d.tok }; net.lobby.push(l);
    }
    l.conn = c;
    c.send({ t: 'welcome', seat: net.lobby.indexOf(l) });
    if (S) { c.stS = null; sendState(c); hostChat(null, l.name + ' est de retour.'); }
    renderLobby(); broadcastLobby();
    return;
  }
  const seat = net.lobby.findIndex(x => x.conn === c);
  if (d.t === 'act' && S) {
    d.a.p = seat;
    const err = applyAction(S, d.a);
    if (err) c.send({ t: 'err', m: err });
    changed();
  }
  if (d.t === 'chat') hostChat(net.lobby[seat] ? net.lobby[seat].name : '?', String(d.m).slice(0, 300));
}
function hostChat(who, m) {
  const msg = { t: 'chat', who, m };
  addChat(msg);
  for (const c of net.conns) if (c.open) c.send(msg);
}
function broadcastLobby() {
  const msg = { t: 'lobby', names: net.lobby.map(l => l.name), seats: net.seats, counts: chosenCounts() };
  for (const c of net.conns) if (c.open) c.send(msg);
}
function renderLobby() {
  const n = +$('#seats').value; net.seats = n;
  const list = [];
  for (let i = 0; i < Math.max(n, net.lobby.length); i++) {
    const l = net.lobby[i];
    list.push(`<li>${l ? '🙂 ' + esc(l.name) + (i === 0 ? ' (hôte)' : l.conn ? '' : ' <i>(déconnecté)</i>') : '🤖 <i>place libre : un bot jouera</i>'}</li>`);
  }
  $('#seatlist').innerHTML = list.join('');
  broadcastLobby();
}
function startOnline() {
  const n = Math.max(+$('#seats').value, net.lobby.length);
  const names = ['Bot Myrtille', 'Bot Noisette', 'Bot Sureau', 'Bot Mélisse', 'Bot Ortie'];
  const players = [];
  for (let i = 0; i < n; i++) players.push(net.lobby[i] ? { name: net.lobby[i].name } : { name: names[i % 5], bot: true });
  S = newGame(players, { counts: chosenCounts() }); sel = null;
  hostChat(null, 'La partie commence !');
  changed();
}
function joinOnline(code) {
  role = 'client'; net.code = code.toUpperCase().trim();
  $('#lobbychoice').hidden = true; $('#lobbyjoin').hidden = false;
  let done = false, relayStarted = false;
  const say = (m, retry) => { $('#joinstate').innerHTML = m + (retry ? ' <button id="joinretry">Réessayer</button>' : ''); const b = $('#joinretry'); if (b) b.onclick = () => location.reload(); };
  const HELP = '<br><small>Causes possibles : la page de l’hôte n’est plus ouverte ou est en veille (téléphone verrouillé, autre application au premier plan), ou le code est faux. L’hôte peut recharger sa page et recréer la partie.</small>';
  const onData = d => {
    if (d.t === 'welcome') { me = d.seat; say('Connecté' + (net.conn && net.conn.relay ? ' (via le relais)' : '') + ' ! En attente du lancement par l’hôte…'); }
    if (d.t === 'lobby') {
      $('#joinlist').innerHTML = d.names.map(n => '<li>🙂 ' + esc(n) + '</li>').join('') + (d.seats > d.names.length ? `<li>🤖 <i>+ ${d.seats - d.names.length} bot(s)</i></li>` : '');
      if (d.counts) $('#jointypes').innerHTML = '<b>Objectifs choisis par l’hôte (' + countsTotal(d.counts) + ' tuiles) :</b><ul>' + OBJROWS.filter(r => d.counts[r.id] > 0).map(r => '<li>' + d.counts[r.id] + ' × ' + esc(objLabel(r.o)) + '</li>').join('') + '</ul>';
    }
    if (d.t === 'state') recvState(d);
    if (d.t === 'err') { toast(d.m); render(); }
    if (d.t === 'full') say(esc(d.why));
    if (d.t === 'chat') addChat(d);
  };
  // la première liaison qui s'ouvre (directe ou relais) est retenue
  const adopt = (c) => {
    if (done) { try { c.close(); } catch (e) { } return; }
    done = true; clearTimeout(net.timer); net.conn = c;
    if (!c.relay && net.relayConn) { try { net.relayConn.close(); } catch (e) { } }
    say(c.relay ? 'Relais joint : recherche de la partie ' + esc(net.code) + ' auprès de l’hôte…' : 'Connexion établie, inscription…');
    c.on('data', onData);
    c.on('close', () => { if (net.conn !== c) return; toast('Connexion à l’hôte perdue.'); say('Connexion perdue. Rechargez la page pour revenir dans la partie (vous retrouverez votre place).', true); });
    c.send({ t: 'join', name: myName(), tok: token() });
  };
  // relais de secours : messagerie publique, utilisée si la connexion directe n'aboutit pas
  const startRelay = (why) => {
    if (done || relayStarted) return; relayStarted = true;
    say((why ? why + ' ' : '') + 'Passage par le relais…');
    relayJoin(net.code).then(c => {
      net.relayConn = c;
      // l'hôte doit répondre (« welcome ») : sinon la partie n'existe pas
      let ok = false;
      c.on('data', d => { if (d.t === 'welcome' || d.t === 'full') ok = true; });
      if (done) { c.close(); return; }
      adopt(c);
      setTimeout(() => { if (!ok && net.conn === c) say('Partie ' + esc(net.code) + ' introuvable (ni en direct, ni via le relais).' + HELP, true); }, 12000);
    }).catch(() => { if (!done) say('Impossible de joindre l’hôte : ni la connexion directe ni le relais ne passent depuis ce réseau.' + HELP, true); });
  };
  say('Étape 1/3 : connexion au serveur de rendez-vous…');
  const forceRelay = new URLSearchParams(location.search).has('relayonly');
  if (typeof Peer === 'undefined' || forceRelay) { startRelay(); return; }
  net.peer = new Peer(peerOpts());
  // au bout de 8 s sans liaison directe, on bascule sur le relais
  net.timer = setTimeout(() => startRelay('La connexion directe tarde.'), 8000);
  net.peer.on('open', () => {
    say('Étape 2/3 : recherche de la partie ' + esc(net.code) + '…');
    const c = net.peer.connect('sweetvalley-' + net.code.toLowerCase(), { reliable: true });
    c.on('iceStateChanged', st => { if (done) return; if (st === 'checking' && !relayStarted) say('Étape 3/3 : la partie est trouvée, ouverture de la connexion avec l’hôte…'); if (st === 'failed' || st === 'disconnected') startRelay('La connexion directe est bloquée par le réseau.'); });
    c.on('open', () => adopt(c));
    c.on('error', () => startRelay());
  });
  net.peer.on('disconnected', () => { if (!net.peer.destroyed) try { net.peer.reconnect(); } catch (e) { } });
  net.peer.on('error', err => {
    if (done && net.conn && !net.conn.relay) return;
    startRelay(err.type === 'peer-unavailable' ? '' : 'Le serveur de rendez-vous ne répond pas.');
  });
}
function addChat(d) {
  const box = $('#chatlog'); if (!box) return;
  const div = document.createElement('div');
  div.innerHTML = d.who ? `<b>${esc(d.who)}</b> : ${esc(d.m)}` : `<i>${esc(d.m)}</i>`;
  box.appendChild(div); box.scrollTop = 1e6;
  $('#chat').hidden = false;
}
function sendChat() {
  const m = $('#chatin').value.trim(); if (!m) return; $('#chatin').value = '';
  if (role === 'client') net.conn.send({ t: 'chat', m });
  else if (role === 'host') hostChat(net.lobby[0].name, m);
}

// ---------- instructions pour Claude (via un formulaire Google, sans compte Claude)
const FEEDBACK = { form: 'https://docs.google.com/forms/d/e/1FAIpQLSdMPTmJETVw2zd1A91SXa94vFKcy5H1NkMzsHPJhsX4iJQlQA/formResponse', entry: 'entry.1201158378' };
const feedbackReady = () => /^https:\/\/docs\.google\.com\/forms\//.test(FEEDBACK.form) && /^entry\.\d+$/.test(FEEDBACK.entry);
function notesHistory() { try { return JSON.parse(localStorage.getItem('sv_notes') || '[]'); } catch (e) { return []; } }
function renderNotes() {
  const h = notesHistory();
  $('#noteshist').innerHTML = h.slice().reverse().map(n => `<li><small>${esc(n.d)} · ${n.sent ? '✓ envoyé' : 'non envoyé'}</small><br>${esc(n.m)}</li>`).join('') || '<li class="none">Aucune instruction pour l’instant.</li>';
  $('#notesstate').innerHTML = feedbackReady() ? 'Vos messages sont enregistrés dans un tableau Google que Claude lira lors de votre prochaine session (dites-lui : « lis les instructions du jeu »).'
    : '⚠️ L’envoi automatique n’est pas encore relié. Vos messages sont gardés sur cet appareil : copiez-les et collez-les dans Claude.';
}
async function sendNote() {
  const m = $('#notestext').value.trim(); if (!m) return;
  const ctx = S ? `mode ${S.duo ? '2 joueurs' : S.players.length + ' joueurs'}, tour ${S.turn}/${TURNS}, phase ${S.phase}` : 'hors partie';
  const full = `[${myName()} · ${new Date().toLocaleString('fr-FR')} · ${ctx}] ${m}`;
  let sent = false;
  if (feedbackReady()) {
    try { await fetch(FEEDBACK.form, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [FEEDBACK.entry]: full }) }); sent = true; } catch (e) { }
  }
  const h = notesHistory(); h.push({ d: new Date().toLocaleString('fr-FR'), m: full, sent }); try { localStorage.setItem('sv_notes', JSON.stringify(h.slice(-100))); } catch (e) { }
  $('#notestext').value = ''; renderNotes();
  toast(sent ? 'Instruction envoyée !' : 'Instruction gardée sur cet appareil.');
}

// ---------- nombre de faces de chaque objectif (onglet « Objectifs » du tableau des auteurs)
const CKEY = 'sv_counts_v1';
function chosenCounts() {
  const c = {};
  document.querySelectorAll('#objchoice input[type=number]').forEach(i => c[i.dataset.r] = Math.max(0, Math.min(40, Math.floor(+i.value || 0))));
  return Object.keys(c).length ? c : { ...DEFAULT_COUNTS };
}
function renderObjChoice(counts) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (e) { }
  const cnt = counts || saved || DEFAULT_COUNTS;
  const fams = ['items', 'absence', 'terrain', 'chemin', 'defi'];
  $('#objchoice').innerHTML = fams.map(f => {
    const rows = OBJROWS.filter(r => FAMILY[r.o.k] === f);
    if (!rows.length) return '';
    return `<fieldset style="--fam:${FAMCOL[f]}"><legend>${FAMNAME[f]}</legend>${rows.map(r => `<label class="cnt"><input type="number" min="0" max="40" step="1" data-r="${r.id}" value="${cnt[r.id] != null ? cnt[r.id] : r.def}"><span>${esc(objLabel(r.o))}</span></label>`).join('')}</fieldset>`;
  }).join('');
  updateObjCount();
}
function updateObjCount() {
  const c = chosenCounts(), n = countsTotal(c);
  try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) { }
  let msg;
  if (!n) msg = 'Mettez au moins un objectif.';
  else if (n > BASE_N) msg = n + ' tuiles : les ' + BASE_N + ' tuiles paysage + ' + (n - BASE_N) + ' tuiles paysage créées (copies de faces existantes, choisies pour garder les items équilibrés).';
  else if (n < BASE_N) msg = n + ' tuiles : ' + (BASE_N - n) + ' tuiles paysage sont retirées du paquet.';
  else msg = n + ' tuiles : exactement les ' + BASE_N + ' tuiles paysage.';
  if (n && n < 52) msg += ' ⚠️ Petit paquet : la pioche risque de s’épuiser avant la fin.';
  $('#objcount').textContent = msg;
  $('#playlocal').disabled = $('#start').disabled = !n;
  if (role === 'host' && net.peer) broadcastLobby();
}

// ---------- nouveautés
function vgt(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
function lastSeen() { try { return localStorage.getItem('sv_seen') || ''; } catch (e) { return ''; } }
function renderChanges() {
  const seen = lastSeen();
  $('#changelist').innerHTML = CHANGELOG.map(c => `<section class="chg ${seen && vgt(c.v, seen) ? 'unseen' : ''}"><h3>Version ${c.v} <small>· ${c.d}</small>${seen && vgt(c.v, seen) ? ' <em class="new">nouveau pour vous</em>' : ''}</h3><ul>${c.items.map(i => '<li>' + esc(i) + '</li>').join('')}</ul></section>`).join('');
}
function renderLatest() {
  const seen = lastSeen(), fresh = CHANGELOG.filter(c => !seen || vgt(c.v, seen));
  const show = seen && fresh.length ? fresh : [CHANGELOG[0]];
  $('#latest').innerHTML = `<h2>📝 ${fresh.length && seen ? 'Nouveau depuis votre dernière visite' : 'Nouveautés de la version ' + VERSION}</h2>` +
    show.slice(0, 3).map(c => `<p><b>Version ${c.v}</b> <small>(${c.d})</small></p><ul>${c.items.map(i => '<li>' + esc(i) + '</li>').join('')}</ul>`).join('') +
    `<button id="changesbtn3">Voir toutes les versions</button>`;
  $('#changesbtn3').onclick = openChanges;
  document.querySelectorAll('.vtag').forEach(e => e.textContent = 'v' + VERSION);
  document.querySelectorAll('.dot').forEach(e => e.hidden = !(seen && vgt(VERSION, seen)) && !!seen);
}
function openChanges() {
  renderChanges(); $('#changes').showModal();
  try { localStorage.setItem('sv_seen', VERSION); } catch (e) { }
  document.querySelectorAll('.dot').forEach(e => e.hidden = true);
}

document.addEventListener('change', e => {
  const s = e.target.closest('.hintsel'); if (!s || !S) return;
  const a = { type: 'hint', p: me, valley: +s.dataset.v, hint: s.value };
  if (role === 'client') net.conn.send({ t: 'act', a });
  else { const err = applyAction(S, a); if (err) toast(err); changed(); }
});
// ---------- démarrage
window.addEventListener('DOMContentLoaded', () => {
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><defs><clipPath id="hexclip"><polygon points="${HEXPTS}"/></clipPath>${DATA.defs}</defs></svg>`);
  try { $('#name').value = localStorage.getItem('sv_name') || ''; } catch (e) { }
  renderLatest();
  $('#changesbtn').onclick = $('#changesbtn2').onclick = openChanges;
  renderObjChoice();
  $('#objchoice').addEventListener('input', updateObjCount);
  $('#objall').onclick = () => renderObjChoice({ ...DEFAULT_COUNTS });
  $('#objnone').onclick = () => renderObjChoice(Object.fromEntries(OBJROWS.map(r => [r.id, 0])));
  $('#playlocal').onclick = startLocal;
  $('#host').onclick = hostOnline;
  $('#join').onclick = () => { const c = $('#joincode').value.trim(); if (c) joinOnline(c); };
  $('#seats').onchange = renderLobby;
  $('#start').onclick = startOnline;
  $('#copy').onclick = () => { $('#invite').select(); try { navigator.clipboard.writeText($('#invite').value); toast('Lien copié !'); } catch (e) { document.execCommand('copy'); } };
  $('#chatsend').onclick = sendChat;
  $('#chatin').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
  $('#again').onclick = () => { if (role === 'host') { S = null; $('#end').hidden = true; $('#lobby').hidden = false; renderLobby(); } else { location.hash = ''; location.reload(); } };
  $('#rulesbtn').onclick = $('#rulesbtn2').onclick = () => {
    const seen = new Set();
    $('#objrules').innerHTML = '<ul>' + OBJROWS.filter(r => !seen.has(r.o.k) && seen.add(r.o.k)).map(r => { const x = objInfo(r.o); return '<li><b>' + esc(x.pts) + '</b> ' + esc(x.txt) + '</li>'; }).join('') + '</ul>';
    $('#rules').showModal();
  };
  $('#notesbtn').onclick = $('#notesbtn2').onclick = () => { renderNotes(); $('#notes').showModal(); };
  $('#notessend').onclick = sendNote;
  $('#notescopy').onclick = () => { const t = notesHistory().map(n => n.m).join('\n'); try { navigator.clipboard.writeText(t); toast('Instructions copiées.'); } catch (e) { } };
  const code = location.hash.replace('#', '').trim();
  if (/^[A-Za-z0-9]{5}$/.test(code)) {
    $('#joincode').value = code.toUpperCase();
    $('#joinhint').hidden = false;
    $('#name').focus();
  }
});

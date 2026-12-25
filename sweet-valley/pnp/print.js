// Génère la planche de découpe recto-verso (PDF vectoriel) + la feuille de score, à partir du jeu en ligne.
// Usage : node sweet-valley/pnp/print.js [dossier de sortie]
// Il lit docs/index.html (le jeu assemblé par sweet-valley/build.py) : construire le jeu d'abord.
// Sorties : decoupe.pdf (planche complète, dernière page = feuille de score) et deck.json (tuile -> objectif).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const GAME = path.join(__dirname, '..', '..', 'docs', 'index.html');
const OUT = process.argv[2] || __dirname;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + GAME);
  const info = await p.evaluate(() => {
    // paquet figé (graine fixe) : nombres par défaut de l'onglet « Objectifs »
    let a = 20261215; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const dk = buildDeck(DEFAULT_COUNTS, rnd);
    OBJMAP = dk.objMap;
    // ordre d'impression : par objectif (famille), pour retrouver facilement une tuile
    const ids = dk.ids.slice().sort((x, y) => x - y);
    const R = 30, HH = Math.sqrt(3) * R, COLS = 3, ROWS = 5, per = COLS * ROWS;
    const x0 = (210 - COLS * 2 * R) / 2, y0 = (297 - ROWS * HH) / 2;
    const SPECIALS = [...[1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ type: 'turn', n })), { type: 'bonus', f: 'p' }, { type: 'bonus', f: 'r' }];
    const all = ids.concat(SPECIALS);   // tuiles tour (carrées) et bonus dans les dernières cases
    const nsheets = Math.ceil(all.length / per);
    const css = `@page{size:A4;margin:0} body{margin:0;background:#fff} .pg{position:relative;width:210mm;height:297mm;overflow:hidden;page-break-after:always;break-after:page;background:#fff}
      .cell{position:absolute;width:${2 * R}mm;height:${HH}mm} .cell svg{width:100%;height:100%;display:block}
      .ob{position:absolute;left:0;top:0;width:104px;height:91px;transform-origin:0 0} .lab{position:absolute;left:${x0}mm;bottom:6mm;font:7pt Nunito,sans-serif;color:#888}
      .ob .obj{width:104px;height:91px;padding:4px 19px} .ob .obj .tx{font-size:9px}`;
    let html = `<style>${css}</style>`;
    const scale = (2 * R / 25.4 * 96) / 104;  // 104 px -> 60 mm
    const cuts = () => { let s = `<svg style="position:absolute;left:0;top:0;width:210mm;height:297mm" viewBox="0 0 210 297">`;
      for (let c = 0; c <= COLS; c++) s += `<line x1="${x0 + c * 2 * R}" y1="0" x2="${x0 + c * 2 * R}" y2="297" stroke="#bbb" stroke-width="0.15" stroke-dasharray="1.2 0.8"/>`;
      for (let r = 0; r <= ROWS; r++) s += `<line x1="0" y1="${y0 + r * HH}" x2="210" y2="${y0 + r * HH}" stroke="#bbb" stroke-width="0.15" stroke-dasharray="1.2 0.8"/>`;
      return s + '</svg>'; };
    for (let s = 0; s < nsheets; s++) {
      const chunk = all.slice(s * per, (s + 1) * per);
      for (const verso of [false, true]) {
        html += `<section class="pg">${cuts()}`;
        chunk.forEach((id, i) => {
          let c = i % COLS; const r = Math.floor(i / COLS); if (verso) c = COLS - 1 - c;   // verso en miroir (recto-verso bord long)
          const L = x0 + c * 2 * R, T = y0 + r * HH;
          if (typeof id === 'object') { html += `<div class="cell" style="left:${L}mm;top:${T}mm">${specialSVG(id, false)}</div>`; return; }
          html += `<div class="cell" style="left:${L}mm;top:${T}mm">` + (verso
            ? `<div class="ob" style="transform:scale(${scale})">${objCard(id)}</div>`
            : `<svg viewBox="-1.0 -0.866 2 1.732">${landscapeG(id, 0, 0, 0)}</svg>`) + `</div>`;
        });
        html += `<div class="lab">Sweet Valley v${VERSION} · feuille ${s + 1}/${nsheets} · ${verso ? 'VERSO (objectifs) — imprimer en recto-verso bord long' : 'RECTO (paysages)'}</div></section>`;
      }
    }
    // feuille de score
    const fam = (col, n) => `<tr class="fam" style="background:${col}"><td>${n}</td>${'<td></td>'.repeat(6)}</tr>`;
    const F = FAMCOL, B = '#ede6da';
    const groups = [
      [B, 'Points de base (toutes les Vallées)', ['Plus long chemin : 1 pt par tuile', 'Plus longue rivière : 1 pt par tuile', 'Bonus plus long chemin, 5 tuiles ou plus (+15)', 'Bonus plus longue rivière, 5 tuiles ou plus (+15)']],
      [F.items, 'Items', ['Au moins 6 fois le même item (+12)', '20 items ou plus (+20)', 'Tuile avec 2 fois le même item (+2 par tuile)', 'Tuile avec au moins 2 fois un item précis (+4 par tuile)', 'Tuile à item voisine d’une tuile au même item (+3 par tuile)', 'Tuile avec 4 items ou plus (+5 par tuile)']],
      [F.absence, 'Absence', ['Aucune tuile d’un terrain (+10)', 'Aucun item d’un type (+10)', 'Le moins de tuiles d’un terrain (+10)']],
      [F.terrain, 'Terrains', ['Groupe de 3 tuiles ou plus du même terrain (+3 par groupe)', 'Motif de 4 tuiles (+10)', 'Tuile entourée de ses 6 voisines (+8 par tuile)', 'Item sur un terrain (+1 par item)']],
      [F.chemin, 'Chemins et rivières', ['Tuile sans rivière ni chemin (+3 par tuile)', 'Pont (+4 par pont)', 'Votre plus long chemin (+2 par tuile)', 'Votre plus longue rivière (+2 par tuile)', 'Grande traversée (+15)', 'Grande vadrouille (+15)']],
      [F.defi, 'Grands défis', ['Au moins 10 fois le même item (+25)', 'Les 5 items et les 4 terrains (+20)', 'Écart de 8 ou plus entre 2 tuiles (+15)', '6 fois un item et 6 tuiles d’un terrain (+25)', '4 tuiles voisines avec le même item (+12)']]];
    let tb = '<tr class="hd"><td>Objectif</td>' + [1, 2, 3, 4, 5, 6].map(i => '<td>Vallée ' + i + '</td>').join('') + '</tr>';
    for (const [c, n, rs] of groups) { tb += fam(c, n); for (const r of rs) tb += `<tr><td style="background:${c}">${r}</td>${'<td></td>'.repeat(6)}</tr>`; }
    tb += '<tr class="tot"><td>TOTAL DE LA VALLÉE</td>' + '<td></td>'.repeat(6) + '</tr>';
    const score = `<section class="pg score"><h1>Sweet Valley — feuille de score</h1><p class="sub">Version ${VERSION} · Une colonne par Vallée. Notez les points de chaque tuile objectif posée sous la Vallée, dans la ligne de son type (même couleur que la tuile).</p><table>${tb}</table>
      <p class="foot">Score d’un joueur = total de sa Vallée de gauche + total de sa Vallée de droite. En cas d’égalité, la meilleure Vallée départage.</p></section>`;
    const css2 = `<style>.score{padding:12mm 12mm;box-sizing:border-box;font-family:Nunito,sans-serif;color:#3b3226}.score h1{font-family:Fraunces,Georgia,serif;color:#b5781c;font-size:20pt;margin:0}.score .sub{font-size:8.5pt;margin:3mm 0}
      .score table{border-collapse:collapse;width:100%;font-size:8.6pt}.score td{border:0.3mm solid #c9bba0;padding:1.3mm 2mm;height:3.8mm}.score td:not(:first-child){width:15mm;background:#fff}
      .score tr.hd td{font-weight:800;background:#faf3e2;text-align:center}.score tr.hd td:first-child{text-align:left}.score tr.fam td{font-weight:800;color:#5a4a33}.score tr.tot td{background:#5a4a33!important;color:#fff;font-weight:800;height:7mm}
      .score .foot{font-size:9pt;font-weight:800;color:#b5781c;margin-top:4mm} .pg:last-of-type{page-break-after:auto;break-after:auto}</style>`;
    // le svg des définitions (motifs des décors) doit rester présent, en premier
    const defs = document.body.querySelector('svg[width="0"]').outerHTML;
    document.body.innerHTML = defs + css2 + html + score;
    // textes longs : police un peu plus petite
    document.querySelectorAll('.ob .tx').forEach(t => { const n = t.textContent.length; if (n > 36) t.style.fontSize = (n > 52 ? 7 : 7.8) + 'px'; });
    return { n: ids.length, nsheets, extra: dk.extra.length, version: VERSION, counts: ids.reduce((m, id) => { const k = OBJMAP[id].k; m[k] = (m[k] || 0) + 1; return m; }, {}), map: ids.map(id => [id, id >= BASE_N ? dk.extra[id - BASE_N] : id, OBJMAP[id]]) };
  });
  fs.writeFileSync(path.join(OUT, 'deck.json'), JSON.stringify(info.map));
  await p.waitForTimeout(800);
  await p.pdf({ path: path.join(OUT, 'decoupe.pdf'), format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log(JSON.stringify({ version: info.version, n: info.n, nsheets: info.nsheets, extra: info.extra, counts: info.counts }), errs);
  await b.close();
})();

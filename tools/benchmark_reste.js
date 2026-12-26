#!/usr/bin/env node
'use strict';
// Habitat et saison des 16 espèces du catalogue absentes des deux premiers tests. Aucun réseau, aucune météo.
// Données : research/habitat-obs-reste.json.gz (python3 tools/habitat_attributs.py --reste) et le témoin de research/habitat-obs.json.gz.
// Usage : node tools/benchmark_reste.js -> research/benchmark-reste.json et .md
const fs = require('fs'), path = require('path');
const S = require('./benchmark_stats.js'), BM = require('./benchmark_meteo.js');
const BH = require('./benchmark_habitat.js'), BS = require('./benchmark_saison.js');
const ROOT = path.resolve(__dirname, '..');

// Saison SEULE (sans météo) sur 2024-2025, témoin pondéré par l'effort réel de tous les champignons. Sans saison, l'AUC vaudrait 0,5.
function saisonSeule(sp, bg, g, cible) {
  const t = r => r.y >= 2024, compte = Array(12).fill(0);
  bg.filter(t).forEach(r => compte[r.m - 1]++);
  const c = cible.map((v, i) => (compte[i] >= 5 ? v : 0));
  const garde = r => t(r) && c[r.m - 1] > 0, a = sp.filter(garde), b = bg.filter(garde);
  if (a.length < 20 || b.length < 20) return { n_obs: a.length, note: 'échantillon trop petit' };
  const side = (rows, x, y) => ({ ck: rows.map(r => r.ck), mo: rows.map(r => r.m), a: x, b: y });
  const act = r => BS.sfApp(g, r.y, r.m, r.d), cen = r => BS.sfCentre(g, r.y, r.m, r.d);
  const un = (f) => {
    const z = S.pairedBoot(side(a, a.map(f), a.map(() => 0)), side(b, b.map(f), b.map(() => 0)), { B: 400, seed: 42, levels: [0.95], cibleMois: c });
    return { auc: +z.aucA.toFixed(3), ci95: z.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) };
  };
  const z = S.pairedBoot(side(a, a.map(cen), a.map(act)), side(b, b.map(cen), b.map(act)), { B: 1000, seed: 42, levels: [0.95], cibleMois: c });
  return { n_obs: a.length, actuelle: un(act), centree: un(cen), ecart_centree: { delta: +z.delta.toFixed(4), ci95: z.ci['0.95'], verdict: S.verdict(z.ci['0.95']) } };
}

const f3 = v => String(v).replace('.', ',');
const ic = c => '[' + f3(c[0]) + ' ; ' + f3(c[1]) + ']';

async function main() {
  const MD = require('./benchmark_model.js');
  const cellOf = BM.makeGrid(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')).cells);
  const D = BH.lire(cellOf, 'research/habitat-obs-reste.json.gz'), T = BH.lire(cellOf);
  const vu = new Set(), bg = T.temoin.anciennes.concat(T.temoin.nouvelles).filter(r => { const k = [r.ck, r.y, r.m, r.d].join('|'); return !vu.has(k) && vu.add(k) });
  const cible = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/gbif-effort-mensuel.json'), 'utf8')).fungi.test;
  const model = await MD.loadModel(), b0 = BH.foretOuiNon(MD), res = { genere: new Date().toISOString().slice(0, 10), n_temoin: bg.length, especes: {} };
  try {
    for (const [nom, sp] of Object.entries(D.especes)) {
      const H = rows => rows.map(r => model.habitat(nom, r).H), hs = H(sp), hb = H(bg);
      const sansAgglo = rows => rows.map(r => (r.urb === '#' ? Object.assign({}, r, { urb: '.' }) : r));
      const A = { sp: hs, bg: hb }, O = { sp: sp.map(b0), bg: bg.map(b0) }, N = { sp: H(sansAgglo(sp)), bg: H(sansAgglo(bg)) };
      res.especes[nom] = { n_obs: sp.length, auc: BH.auc(sp, bg, A), auc_oui_non: BH.auc(sp, bg, O), ecart: BH.diff(sp, bg, A, O),
        part_agglo: +(sp.filter(r => r.urb === '#').length / sp.length).toFixed(3), ecart_sans_agglo: BH.diff(sp, bg, N, A),
        saison: saisonSeule(sp, bg, model.espece(nom).gb, cible) };
      console.log(nom, sp.length);
    }
  } finally { model.close() }
  const E = Object.values(res.especes), S16 = E.filter(e => !e.saison.note);
  res.moyennes = { habitat_vs_oui_non: BH.groupe(E.map(e => e.ecart)), saison_centree: BH.groupe(S16.map(e => e.saison.ecart_centree)) };
  const m = res.moyennes, L = ['# Habitat et saison des 16 autres espèces', '',
    'Généré par `tools/benchmark_reste.js` le ' + res.genere + '. Observations GBIF 2018-2025, témoin : ' + bg.length + ' observations d\'autres champignons (celui des deux premiers tests).', '',
    '**Ce test n\'est pas indépendant** : les poids de saison viennent de GBIF, et une partie des paramètres d\'habitat y a été ajustée. **La saison est testée seule, sans météo** : ces chiffres ne se comparent pas à ceux de `benchmark-saison.md`.', '',
    'Habitat contre « forêt oui / non », écart moyen d\'AUC : ' + f3(m.habitat_vs_oui_non.delta) + ' ' + ic(m.habitat_vs_oui_non.ci95) + ' (' + m.habitat_vs_oui_non.n_especes + ' espèces).', '',
    'Saison centrée contre actuelle, écart moyen : ' + f3(m.saison_centree.delta) + ' ' + ic(m.saison_centree.ci95) + ' (' + m.saison_centree.n_especes + ' espèces).', '',
    '## Habitat', '', '| Espèce | n | Habitat | Forêt oui/non | Écart [IC 95 %] | Verdict | En agglomération | Écart sans la règle [IC 95 %] |', '|---|---|---|---|---|---|---|---|'];
  for (const [n, e] of Object.entries(res.especes)) L.push('| ' + [n, e.n_obs, f3(e.auc.auc), f3(e.auc_oui_non.auc), f3(e.ecart.delta) + ' ' + ic(e.ecart.ci95), e.ecart.verdict, f3(+(100 * e.part_agglo).toFixed(1)) + ' %', f3(e.ecart_sans_agglo.delta) + ' ' + ic(e.ecart_sans_agglo.ci95)].join(' | ') + ' |');
  L.push('', '## Saison seule (2024-2025)', '', '| Espèce | n | Actuelle [IC 95 %] | Centrée | Écart [IC 95 %] | Verdict |', '|---|---|---|---|---|---|');
  for (const [n, e] of Object.entries(res.especes)) { const s = e.saison; L.push('| ' + (s.note ? [n, s.n_obs, s.note, '—', '—', '—'] : [n, s.n_obs, f3(s.actuelle.auc) + ' ' + ic(s.actuelle.ci95), f3(s.centree.auc), f3(s.ecart_centree.delta) + ' ' + ic(s.ecart_centree.ci95), s.ecart_centree.verdict]).join(' | ') + ' |') }
  L.push('', 'Limites : le témoin n\'est pas une absence ; effort d\'observation non corrigé pour l\'habitat ; comparaisons multiples. Aucune modification de `species.js` ni de `score()`.');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-reste.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-reste.md'), L.join('\n') + '\n');
}

module.exports = { saisonSeule };
if (require.main === module) main().catch(e => { console.error(e.stack || e); process.exit(1) });

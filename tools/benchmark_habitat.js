#!/usr/bin/env node
'use strict';
// Test de l'habitat (sol, altitude, forêt) : le facteur habitat de score() classe-t-il les observations d'une espèce devant celles des autres champignons ?
// Facteur réel d'app.js (Ha x forêt^0,7, nul en agglomération), zone reconstruite comme l'appli à partir des attributs de chaque observation
// (tools/habitat_attributs.py). Témoin : autres champignons, pondérés par mois. Deux questions :
//  1. Les 10 espèces avec leurs paramètres actuels : l'habitat bat-il « forêt oui / non » (règle sans paramètre) et chacune de ses parties ?
//  2. Les 7 nouvelles espèces ont des paramètres dérivés de GBIF (règles R2 à R5 de tools/fiches_nouvelles.py) : sur les MÊMES observations, c'est
//     circulaire. Validation croisée spatiale : les paramètres sont redérivés sans une région (5 plis de tuiles de 2 degrés) et testés dans cette région.
// Aucun réseau. Usage : node tools/benchmark_habitat.js -> research/benchmark-habitat.json et .md
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('./benchmark_stats.js');
const BM = require('./benchmark_meteo.js');
const ROOT = path.resolve(__dirname, '..');
const B = 1000, SEED = 42, FOLDS = 5;
const ANCIENNES = ['Cèpe de Bordeaux', 'Girolle', 'Morille'];
const NOUVELLES = ['Polypore soufré', 'Oreille de Judas', 'Sparassis crépu', 'Cèpe bronzé', 'Bolet rude', 'Hygrophore des prés', 'Coprin chevelu'];
const GROUPE = { 'Cèpe de Bordeaux': 'foret', 'Girolle': 'foret', 'Morille': 'foret', 'Polypore soufré': 'bois', 'Oreille de Judas': 'bois', 'Sparassis crépu': 'foret',
  'Cèpe bronzé': 'foret', 'Bolet rude': 'foret', 'Hygrophore des prés': 'prairie', 'Coprin chevelu': 'prairie' };

// Percentile par rang le plus proche, comme gbif_calib.py.
function pct(v, p) { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))] : null; }
const r1 = x => Math.round(x * 10) / 10;

// Règles R2 (altitude), R3 (pH) et R5 (forêt) de tools/fiches_nouvelles.py, appliquées à un ensemble d'observations.
function deriveHabitat(rows, base, grp, spReal) {
  const alts = rows.map(r => r.alt).filter(v => v != null), phs = rows.map(r => r.ph).filter(v => v != null);
  const p5 = pct(alts, 0.05), p95 = pct(alts, 0.95), a1 = p5 < 150 ? 0 : Math.floor(p5 / 50) * 50, a2 = Math.ceil(p95 / 100) * 100;
  const h5 = pct(phs, 0.05), h95 = pct(phs, 0.95);
  const cnt = { broadleaf: 0, conifer: 0, mixed: 0 };
  let n = 0;
  for (const r of rows) { if (r.forest == null) continue; n++; const c = r.forest; if (c === 'f' || c === 'F') cnt.broadleaf++; else if (c === 'r' || c === 'R') cnt.conifer++; else if (c !== '.') cnt.mixed++ }
  const lift = { f: (cnt.broadleaf / n) / base.broadleaf, r: (cnt.conifer / n) / base.conifer, m: (cnt.mixed / n) / base.mixed }, lm = Math.max(lift.f, lift.r, lift.m);
  const fo = grp === 'prairie' ? spReal.fo : { f: Math.max(0.15, Math.round(100 * lift.f / lm) / 100), r: Math.max(0.15, Math.round(100 * lift.r / lm) / 100), m: Math.max(0.15, Math.round(100 * lift.m / lm) / 100) };
  return { al: [0, a1, a2, a2 + 500], ph: [r1(h5 - 1.2), r1(h5 - 0.4), r1(h95 + 0.8), r1(h95 + 1.8)], fo };
}

// Pli spatial : tuiles de 2 degrés de latitude et de longitude réparties en 5 plis.
function foldOf(lat, lon) { return (((Math.floor(lat / 2) * 31 + Math.floor(lon / 2) * 17) % FOLDS) + FOLDS) % FOLDS }

const f3 = v => (v == null ? '—' : String(v).replace('.', ','));
const ic = c => (c ? '[' + f3(c[0]) + ' ; ' + f3(c[1]) + ']' : '—');
const se = ci => (ci ? (ci[1] - ci[0]) / (2 * 1.96) : NaN);
const side = (rows, a, b) => ({ ck: rows.map(r => r.ck), mo: rows.map(r => r.m), a, b });
function groupe(items) {
  const k = items.length, m = items.reduce((a, x) => a + x.delta, 0) / k, s = Math.sqrt(items.reduce((a, x) => a + se(x.ci95) ** 2, 0)) / k;
  return { n_especes: k, delta: +m.toFixed(4), ci95: [+(m - 1.96 * s).toFixed(4), +(m + 1.96 * s).toFixed(4)] };
}
const auc = (sp, bg, a, b, k) => { const z = S.pairedBoot(side(sp, a.sp, a.sp.map(() => 0)), side(bg, a.bg, a.bg.map(() => 0)), { B: 400, seed: SEED, levels: [0.95] }); return { auc: +z.aucA.toFixed(3), ci95: z.ci['0.95'] ? z.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) : null } };
function diff(sp, bg, A, Bs) {
  const z = S.pairedBoot(side(sp, A.sp, Bs.sp), side(bg, A.bg, Bs.bg), { B, seed: SEED, levels: [0.95, 0.99] });
  return { delta: +z.delta.toFixed(4), ci95: z.ci['0.95'], ci99: z.ci['0.99'], verdict: S.verdict(z.ci['0.95']) };
}

function lire(cellOf, fichier = 'research/habitat-obs.json.gz') {
  const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, fichier))));
  const cols = d.colonnes, mk = l => Object.fromEntries(cols.map((c, i) => [c, l[i]]));
  const prep = liste => { const seen = new Set(), out = []; for (const l of liste) { const r = mk(l); if (r.alt == null || r.forest == null) continue; r.ck = cellOf(r.lat, r.lon); if (!r.ck) continue; const k = r.ck + '|' + r.y + '|' + r.m + '|' + r.d; if (seen.has(k)) continue; seen.add(k); out.push(r) } return out };
  const res = { especes: {}, temoin: { anciennes: prep(d.temoin.anciennes), nouvelles: prep(d.temoin.nouvelles) } };
  for (const [n, v] of Object.entries(d.especes)) res.especes[n] = prep(v);
  return res;
}

// Habitat forêt oui / non, sans paramètre ni espèce : 1 en forêt (dense ou éparse), 0,03 hors forêt, 0 en agglomération.
function foretOuiNon(MD) { return r => { const z = MD.zoneDepuis(r); return z.anth ? 0 : (z.nf ? 0.03 : 1) } }

async function runHabitat() {
  const MD = require('./benchmark_model.js');
  const cellOf = BM.makeGrid(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')).cells);
  const D = lire(cellOf), model = await MD.loadModel(), b0 = foretOuiNon(MD);
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/gbif-calibration-nouvelles.json'), 'utf8')).baseline_tous_blocs.forest_share;
  const res = { genere: new Date().toISOString().slice(0, 10), parametres: { B, graine: SEED, plis: FOLDS }, especes: {}, groupes: {} };
  try {
    for (const nom of ANCIENNES.concat(NOUVELLES)) {
      const sp = D.especes[nom], bg = D.temoin[ANCIENNES.includes(nom) ? 'anciennes' : 'nouvelles'];
      const calc = (rows, over) => rows.map(r => model.habitat(nom, r, over));
      const hs = calc(sp), hb = calc(bg);
      const A = { H: { sp: hs.map(x => x.H), bg: hb.map(x => x.H) }, foret: { sp: hs.map(x => Math.pow(x.fo, 0.7)), bg: hb.map(x => Math.pow(x.fo, 0.7)) },
        altitude: { sp: hs.map(x => x.al), bg: hb.map(x => x.al) }, sol: { sp: hs.map(x => x.so), bg: hb.map(x => x.so) }, oui_non: { sp: sp.map(b0), bg: bg.map(b0) } };
      // Règle « agglomération = score nul » : même habitat avec les points en agglomération traités comme un milieu non forestier ordinaire.
      const sansAgglo = rows => rows.map(r => (r.urb === '#' ? Object.assign({}, r, { urb: '.' }) : r)), h2s = calc(sansAgglo(sp)), h2b = calc(sansAgglo(bg));
      A.sans_agglo = { sp: h2s.map(x => x.H), bg: h2b.map(x => x.H) };
      const part = rows => rows.filter(r => r.urb === '#').length / rows.length;
      const e = { n_obs: sp.length, n_temoin: bg.length, groupe: GROUPE[nom], aucs: {}, ecarts: {}, agglomeration: { part_obs: +part(sp).toFixed(3), part_temoin: +part(bg).toFixed(3) } };
      for (const k of Object.keys(A)) e.aucs[k] = auc(sp, bg, A[k]);
      for (const k of ['foret', 'altitude', 'sol', 'oui_non']) e.ecarts['H_vs_' + k] = diff(sp, bg, A.H, A[k]);
      e.ecarts.sans_agglo_vs_H = diff(sp, bg, A.sans_agglo, A.H);
      if (NOUVELLES.includes(nom)) {
        // validation croisée spatiale : paramètres redérivés hors du pli, évalués dans le pli
        const spReal = model.espece(nom), hcv = { sp: Array(sp.length).fill(NaN), bg: Array(bg.length).fill(NaN) };
        for (let k = 0; k < FOLDS; k++) {
          const train = sp.filter(r => foldOf(r.lat, r.lon) !== k);
          if (train.length < 20) continue;
          const over = deriveHabitat(train, base, GROUPE[nom], spReal);
          sp.forEach((r, i) => { if (foldOf(r.lat, r.lon) === k) hcv.sp[i] = model.habitat(nom, r, over).H });
          bg.forEach((r, i) => { if (foldOf(r.lat, r.lon) === k) hcv.bg[i] = model.habitat(nom, r, over).H });
        }
        const ks = sp.map((_, i) => i).filter(i => !Number.isNaN(hcv.sp[i])), kb = bg.map((_, i) => i).filter(i => !Number.isNaN(hcv.bg[i]));
        const sp2 = ks.map(i => sp[i]), bg2 = kb.map(i => bg[i]);
        const C = { sp: ks.map(i => hcv.sp[i]), bg: kb.map(i => hcv.bg[i]) }, H2 = { sp: ks.map(i => A.H.sp[i]), bg: kb.map(i => A.H.bg[i]) }, O2 = { sp: ks.map(i => A.oui_non.sp[i]), bg: kb.map(i => A.oui_non.bg[i]) };
        e.validation_croisee = { n_obs: sp2.length, n_temoin: bg2.length, auc: auc(sp2, bg2, C), auc_en_echantillon: auc(sp2, bg2, H2), auc_oui_non: auc(sp2, bg2, O2),
          ecart_vs_oui_non: diff(sp2, bg2, C, O2), ecart_vs_en_echantillon: diff(sp2, bg2, C, H2) };
      }
      res.especes[nom] = e;
      console.log(nom + ' : ' + sp.length + ' observations, ' + bg.length + ' témoins');
    }
  } finally { model.close() }
  res.groupes = calcGroupes(res);
  return res;
}

// Moyennes d'écarts d'AUC (espèces indépendantes) avec « forêt oui / non », en échantillon et hors région.
function calcGroupes(res) {
  const pick = (liste, k) => liste.map(n => res.especes[n]).map(e => (k === 'cv' ? e.validation_croisee.ecart_vs_oui_non : e.ecarts[k]));
  return { H_vs_oui_non_dix: groupe(pick(ANCIENNES.concat(NOUVELLES), 'H_vs_oui_non')), H_vs_oui_non_anciennes: groupe(pick(ANCIENNES, 'H_vs_oui_non')),
    H_vs_oui_non_nouvelles: groupe(pick(NOUVELLES, 'H_vs_oui_non')), croisee_vs_oui_non_nouvelles: groupe(pick(NOUVELLES, 'cv')) };
}

function rapport(res) {
  const L = ['# Test de l\'habitat du modèle (GBIF)', ''];
  L.push('Généré par `tools/benchmark_habitat.js` le ' + res.genere + '. Aucun réseau : `research/habitat-obs.json.gz` (attributs de chaque observation, `tools/habitat_attributs.py`).', '');
  L.push('**Question.** Le facteur habitat de `score()` (sol × altitude × forêt^0,7, nul en agglomération) classe-t-il les observations d\'une espèce devant celles des autres champignons (témoin pondéré par mois) ? Mieux qu\'une règle sans paramètre « forêt oui / non » (1 en forêt, 0,03 sinon, 0 en agglomération) ?', '');
  L.push('**Circularité.** Les paramètres d\'habitat des 7 nouvelles espèces viennent de ces mêmes observations (règles R2 à R5). Pour elles, la mesure fiable est la **validation croisée spatiale** : paramètres redérivés sans une région (5 plis de tuiles de 2 degrés), testés dans cette région. Pour le cèpe, la girolle et la morille (paramètres de la littérature), le test est direct.', '');
  L.push('## Écart moyen d\'AUC avec « forêt oui / non »', '', '| Mesure | Écart moyen [IC 95 %] |', '|---|---|');
  const g = res.groupes;
  L.push('| Habitat actuel, 10 espèces (en échantillon pour les 7 nouvelles) | ' + f3(g.H_vs_oui_non_dix.delta) + ' ' + ic(g.H_vs_oui_non_dix.ci95) + ' |');
  L.push('| Habitat actuel, 3 espèces aux paramètres de la littérature | ' + f3(g.H_vs_oui_non_anciennes.delta) + ' ' + ic(g.H_vs_oui_non_anciennes.ci95) + ' |');
  L.push('| Habitat actuel, 7 nouvelles espèces, en échantillon | ' + f3(g.H_vs_oui_non_nouvelles.delta) + ' ' + ic(g.H_vs_oui_non_nouvelles.ci95) + ' |');
  L.push('| **Habitat redérivé hors région (validation croisée), 7 nouvelles espèces** | **' + f3(g.croisee_vs_oui_non_nouvelles.delta) + ' ' + ic(g.croisee_vs_oui_non_nouvelles.ci95) + '** |', '');
  L.push('## Par espèce', '', '| Espèce | n | Habitat | Forêt seule | Altitude seule | Sol seul | Forêt oui/non | Écart habitat − oui/non [IC 95 %] | Verdict |', '|---|---|---|---|---|---|---|---|---|');
  for (const nom of ANCIENNES.concat(NOUVELLES)) {
    const e = res.especes[nom], a = e.aucs, x = e.ecarts.H_vs_oui_non, c = k => f3(a[k].auc) + ' ' + ic(a[k].ci95);
    L.push('| ' + nom + ' | ' + e.n_obs + ' | ' + c('H') + ' | ' + c('foret') + ' | ' + c('altitude') + ' | ' + c('sol') + ' | ' + c('oui_non') + ' | ' + f3(x.delta) + ' ' + ic(x.ci95) + ' | ' + x.verdict + ' |');
  }
  L.push('', '## Règle « agglomération = score nul »', '', 'Part des observations situées en agglomération (selon `urbain.json`), où l\'appli met l\'habitat à zéro, et AUC de l\'habitat si ces points étaient traités comme un milieu non forestier ordinaire.', '', '| Espèce | Observations en agglomération | Témoin | AUC actuel | AUC sans la règle | Écart [IC 95 %] | Verdict |', '|---|---|---|---|---|---|---|');
  for (const nom of ANCIENNES.concat(NOUVELLES)) {
    const e = res.especes[nom], x = e.ecarts.sans_agglo_vs_H, a = e.agglomeration;
    L.push('| ' + nom + ' | ' + f3(+(100 * a.part_obs).toFixed(1)) + ' % | ' + f3(+(100 * a.part_temoin).toFixed(1)) + ' % | ' + f3(e.aucs.H.auc) + ' | ' + f3(e.aucs.sans_agglo.auc) + ' | ' + f3(x.delta) + ' ' + ic(x.ci95) + ' | ' + x.verdict + ' |');
  }
  L.push('', '**Lecture.** Le calcul de la ligne « actuel » met bien ces points à zéro. Supprimer la règle améliorerait la carte pour les espèces qui poussent en ville, mais **c\'est aussi une règle de prudence** (pollution, métaux lourds dans le coprin chevelu, cueillette sur domaine public) : un changement est une décision séparée.', '');
  L.push('', '## Validation croisée spatiale (7 nouvelles espèces)', '', '| Espèce | n | AUC hors région [IC 95 %] | AUC en échantillon | AUC forêt oui/non | Écart hors région − oui/non [IC 95 %] | Verdict | Optimisme (en échantillon − hors région) |', '|---|---|---|---|---|---|---|---|');
  for (const nom of NOUVELLES) {
    const v = res.especes[nom].validation_croisee, x = v.ecart_vs_oui_non;
    L.push('| ' + nom + ' | ' + v.n_obs + ' | ' + f3(v.auc.auc) + ' ' + ic(v.auc.ci95) + ' | ' + f3(v.auc_en_echantillon.auc) + ' | ' + f3(v.auc_oui_non.auc) + ' | ' + f3(x.delta) + ' ' + ic(x.ci95) + ' | ' + x.verdict + ' | ' + f3(+(v.auc_en_echantillon.auc - v.auc.auc).toFixed(3)) + ' |');
  }
  L.push('', '## Limites', '');
  for (const l of [
    'Le témoin (autres champignons) n\'est pas une absence : on mesure si l\'habitat classe les observations de l\'espèce devant celles des autres champignons, pas la probabilité de trouver.',
    'Les observateurs fréquentent forêts, parcs et chemins : l\'effort d\'observation n\'est pas corrigé, il pèse sur forêt, altitude et sol.',
    'Position GBIF à moins de 1 km (comme le calibrage) : encore grossière pour une pente ou une lisière ; la classe « clairière ou lisière » de l\'appli n\'est pas reconstruite.',
    'Altitude des observations : couche fine de relief.json ; l\'appli utilise l\'altitude de la maille de 17 km selon les cas.',
    'Les 16 espèces du catalogue sans observations enregistrées ne sont pas testées (il faudrait les collecter).',
    'Aucune modification de `species.js` à la suite de ce test.',
  ]) L.push('- ' + l);
  return L.join('\n') + '\n';
}

async function main() {
  const res = await runHabitat();
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-habitat.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-habitat.md'), rapport(res));
  console.log('écrit : research/benchmark-habitat.json et .md');
}

module.exports = { auc, diff, pct, deriveHabitat, foldOf, lire, foretOuiNon, runHabitat, rapport, groupe, calcGroupes };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1) });

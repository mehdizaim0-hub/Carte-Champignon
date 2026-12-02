#!/usr/bin/env node
'use strict';
// Couches candidates (température du sol, humidité de l'air, déficit de pression de vapeur, neige) : apportent-elles quelque chose
// au modèle météo actuel, sur des observations GBIF qui n'ont pas servi à ajuster leur forme ?
// Pour chaque espèce et chaque variable : forme du facteur = trapèze [p5, p25, p75, p95] des valeurs observées pour l'espèce en 2018-2023 UNIQUEMENT ;
// jugement sur 2024-2025 : gain marginal = AUC(modèle x facteur) - AUC(modèle), intervalle par rééchantillonnage des mailles.
// « Qualifiée » seulement si l'intervalle à 99 % est entièrement > 0 sur 2024-2025 ET que le gain 2018-2023 (en échantillon : simple contrôle de cohérence) est > 0.
// Aucune couche n'entre dans score() à la suite de ce seul test.
// Usage : node tools/benchmark_candidats.js  (après node tools/benchmark_meteo.js ; données : research/meteo-candidats.json.gz)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('./benchmark_stats.js');
const BM = require('./benchmark_meteo.js');
const ROOT = path.resolve(__dirname, '..');
const TEST_FROM = 2024, LOOKBACK = 45, B = 1000, SEED = 42, PLANCHER = 0.05;
const ESPECES = ['Cèpe de Bordeaux', 'Girolle', 'Morille'];
const VARS = ['soil7', 'hr3', 'vpd3', 'neige7', 'hauteur7'];
const LIBELLE = { soil7: 'Température du sol 0-7 cm (moyenne 7 j)', hr3: 'Humidité relative de l\'air (moyenne 3 j)', vpd3: 'Déficit de pression de vapeur (moyenne 3 j)', neige7: 'Chute de neige (somme 7 j)', hauteur7: 'Hauteur de neige (maximum 7 j)' };

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const last = (a, n) => a.slice(a.length - n);

// Fenêtres glissantes se terminant le jour d'observation (dernier indice).
function windows(s) {
  return { soil7: mean(last(s.soil, 7)), hr3: mean(last(s.hr, 3)), vpd3: mean(last(s.vpd, 3)),
    neige7: last(s.snow, 7).reduce((x, y) => x + y, 0), hauteur7: Math.max(...last(s.depth, 7)) };
}

// Trapèze [p5, p25, p75, p95] (percentiles à interpolation linéaire).
function fitTrapeze(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  return [0.05, 0.25, 0.75, 0.95].map(q => +S.percentile(v, q).toFixed(6));
}

// Ajustement sur les observations d'AVANT 2024 uniquement : aucune fuite vers la période de test.
function fitFromRows(rows, get) {
  return fitTrapeze(rows.filter(r => r.y < TEST_FROM).map(get));
}

// Facteur [plancher ; 1] : 1 entre p25 et p75, rampe linéaire jusqu'à p5 et p95, plancher en dehors (comme les autres facteurs du modèle).
function facteur(t, x, plancher = PLANCHER) {
  const [a, b, c, d] = t;
  let f;
  if (x < a || x > d) f = 0;
  else if (x < b) f = (x - a) / (b - a);
  else if (x <= c) f = 1;
  else f = (d - x) / (d - c);
  return Math.max(plancher, f);
}

const DM = new WeakMap();
function candMap(cand, ck) {
  let byCk = DM.get(cand);
  if (!byCk) { byCk = new Map(); DM.set(cand, byCk) }
  let r = byCk.get(ck);
  if (!r) {
    r = new Map();
    for (const e of (cand[ck] || [])) {
      const d0 = Date.parse(e[0] + 'T00:00:00Z') / 864e5;
      for (let i = 0; i < e[1].length; i++) r.set(d0 + i, [e[1][i], e[2][i], e[3][i], e[4][i], e[5][i]]);
    }
    byCk.set(ck, r);
  }
  return r;
}

// 46 jours chronologiques des cinq variables candidates, ou null si un jour manque.
function candSeries(cand, ck, y, m, d) {
  const mp = candMap(cand, ck);
  if (!mp.size) return null;
  const D = Date.UTC(y, m - 1, d) / 864e5, s = { soil: [], hr: [], vpd: [], snow: [], depth: [] };
  for (let k = LOOKBACK; k >= 0; k--) {
    const v = mp.get(D - k);
    if (!v || v.some(x => x == null)) return null;
    s.soil.push(v[0]); s.hr.push(v[1]); s.vpd.push(v[2]); s.snow.push(v[3]); s.depth.push(v[4]);
  }
  return s;
}

function collectC(model, name, obs, cellOf, cache, cand) {
  const seen = new Set(), rows = [];
  for (const [y, m, d, la, lo] of obs) {
    const ck = cellOf(la, lo);
    if (!ck) continue;
    const key = ck + '|' + y + '|' + m + '|' + d;
    if (seen.has(key)) continue;
    seen.add(key);
    const s = BM.buildSeries(cache, ck, y, m, d), c = candSeries(cand, ck, y, m, d);
    if (!s || !c) continue;                          // même échantillon pour le modèle seul et pour le modèle avec candidate
    rows.push(Object.assign({ ck, y, mo: m, modele: model.run(name, s).M }, windows(c)));
  }
  return rows;
}

const col = (rows, k) => rows.map(r => r[k]);
const f3 = v => (v == null ? '—' : String(v).replace('.', ','));
const f2 = v => f3(+(+v).toFixed(2));
const ic = c => (c ? '[' + f3(c[0]) + ' ; ' + f3(c[1]) + ']' : '—');

function analyseVar(sp, bg, trap, k) {
  const fs_ = sp.map(r => facteur(trap, r[k])), fb = bg.map(r => facteur(trap, r[k]));
  const base = { ck: col(sp, 'ck'), mo: col(sp, 'mo') }, baseB = { ck: col(bg, 'ck'), mo: col(bg, 'mo') };
  const alone = S.pairedBoot(Object.assign({ a: fs_, b: fs_.map(() => 0) }, base), Object.assign({ a: fb, b: fb.map(() => 0) }, baseB), { B: 400, seed: SEED, levels: [0.95] });
  const mf = sp.map((r, i) => r.modele * fs_[i]), mb = bg.map((r, i) => r.modele * fb[i]);
  const gain = S.pairedBoot(Object.assign({ a: mf, b: col(sp, 'modele') }, base), Object.assign({ a: mb, b: col(bg, 'modele') }, baseB), { B, seed: SEED, levels: [0.95, 0.99] });
  return {
    auc_facteur: { auc: +alone.aucA.toFixed(3), ci95: alone.ci['0.95'] ? alone.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) : null },
    auc_modele: +gain.aucB.toFixed(3), auc_modele_x_facteur: +gain.aucA.toFixed(3),
    gain: +gain.delta.toFixed(3), ci95: gain.ci['0.95'], ci99: gain.ci['0.99'],
  };
}

function analyseEspece(sp, bg) {
  const out = { n_test: 0, n_controle: 0, variables: {} };
  const T = r => r.y >= TEST_FROM;
  const spT = sp.filter(T), bgT = bg.filter(T), spC = sp.filter(r => !T(r)), bgC = bg.filter(r => !T(r));
  out.n_test = spT.length; out.n_controle = spC.length;
  for (const k of VARS) {
    const trap = fitFromRows(sp, r => r[k]);
    const v = { trapeze: trap };
    if (spT.length < 20 || bgT.length < 20 || spC.length < 20 || bgC.length < 20) { v.note = 'échantillon trop petit pour conclure'; out.variables[k] = v; continue }
    v.test = analyseVar(spT, bgT, trap, k);
    v.controle = analyseVar(spC, bgC, trap, k);
    v.qualifiee = !!(v.test.ci99 && v.test.ci99[0] > 0 && v.controle.gain > 0);
    out.variables[k] = v;
  }
  return out;
}

function rapport(res) {
  const L = [];
  L.push('# Couches candidates : apportent-elles quelque chose au modèle météo ?', '');
  L.push('Généré par `tools/benchmark_candidats.js` le ' + res.genere + '. Aucun réseau : `research/meteo-candidats.json.gz` (archive Open-Meteo, collectée par workflow).', '');
  L.push('**Méthode.** Pour chaque espèce et chaque variable, la forme du facteur (trapèze p5-p25-p75-p95, plancher ' + f3(PLANCHER) + ') est ajustée sur les observations de l\'espèce **d\'avant ' + TEST_FROM + ' uniquement** ; elle est jugée sur ' + TEST_FROM + '+. Gain = AUC(modèle × facteur) − AUC(modèle seul), mêmes observations. Une couche n\'est **qualifiée** que si l\'intervalle à 99 % du gain est entièrement > 0 sur ' + TEST_FROM + '+ et que le gain avant ' + TEST_FROM + ' (en échantillon : simple contrôle de cohérence) est positif. Même une couche qualifiée n\'entre pas dans le score sans décision séparée.', '');
  L.push('**Déjà connu pour la morille** (test antérieur, `research/soiltemp-morille.txt` sur `calibrage-meteo`) : le trapèze du modèle appliqué à la température du sol donnait une AUC de 0,493 [0,439 ; 0,550], verdict « non soutenue » ; le décalage de -3 °C qui donnait 0,592 avait été repéré sur ces mêmes observations.', '');
  L.push(res.nb_qualifiees + ' couche(s) qualifiée(s) sur ' + res.nb_tests + ' essais (espèce × variable). Avec un intervalle à 99 %, environ ' + f3(+(0.01 * res.nb_tests).toFixed(2)) + ' qualification serait due au hasard.', '');
  for (const nom of ESPECES) {
    const e = res.especes[nom];
    L.push('## ' + nom, '', 'Observations utilisables : ' + e.n_test + ' (test), ' + e.n_controle + ' (avant ' + TEST_FROM + ').', '');
    L.push('| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant ' + TEST_FROM + ' | Qualifiée |', '|---|---|---|---|---|---|---|');
    for (const k of VARS) {
      const v = e.variables[k];
      if (v.note) { L.push('| ' + LIBELLE[k] + ' | ' + v.trapeze.map(f2).join(' - ') + ' | _' + v.note + '_ | | | | |'); continue }
      L.push('| ' + LIBELLE[k] + ' | ' + v.trapeze.map(f2).join(' - ') + ' | ' + f3(v.test.auc_facteur.auc) + ' ' + ic(v.test.auc_facteur.ci95) + ' | ' + f3(v.test.gain) + ' ' + ic(v.test.ci95) + ' | ' + ic(v.test.ci99) + ' | ' + f3(v.controle.gain) + ' | ' + (v.qualifiee ? '**oui**' : 'non') + ' |');
    }
    L.push('');
  }
  L.push('## Limites', '');
  for (const l of [
    'Réanalyse ERA5/ERA5-Land, pas les prévisions utilisées par l\'appli ; la température du sol vient d\'un modèle, pas d\'une mesure en forêt.',
    'Le modèle de base est la variante « pluie » en terrain neutre (voir `research/benchmark-meteo.md`).',
    'La forme de chaque facteur est estimée sur les observations de l\'espèce : une plage « favorable » reflète où et quand les gens ont observé, pas seulement la biologie.',
    'Neige : la plupart des observations n\'ont aucune neige ; le facteur est alors presque dégénéré (tout ce qui n\'est pas zéro est pénalisé).',
    'Un gain inférieur à 0,01 d\'AUC n\'a pas d\'intérêt pratique, même si son intervalle exclut 0 (c\'est le cas de la neige du cèpe, dont le facteur est dégénéré).',
    'Quinze essais sont faits : un gain isolé est un indice, pas une preuve. L\'absence de qualification ne prouve pas qu\'une couche est inutile (puissance limitée, surtout pour la morille).',
  ]) L.push('- ' + l);
  return L.join('\n') + '\n';
}

async function runCand() {
  const { loadModel } = require('./benchmark_model.js');
  const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, f))));
  const obs = gz('research/meteo-obs.json.gz'), cache = gz('research/meteo-cache.json.gz'), cand = gz('research/meteo-candidats.json.gz');
  const cellOf = BM.makeGrid(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')).cells);
  const model = await loadModel();
  const res = { genere: new Date().toISOString().slice(0, 10), parametres: { test_from: TEST_FROM, B, graine: SEED, plancher: PLANCHER }, especes: {} };
  try {
    for (const nom of ESPECES) {
      const sp = collectC(model, nom, obs.especes[nom], cellOf, cache, cand), bg = collectC(model, nom, obs.temoin, cellOf, cache, cand);
      res.especes[nom] = analyseEspece(sp, bg);
      console.log(nom + ' : ' + sp.length + ' observations et ' + bg.length + ' témoins avec météo candidate complète');
    }
  } finally { model.close() }
  const all = ESPECES.flatMap(n => VARS.map(k => res.especes[n].variables[k]));
  res.nb_tests = all.filter(v => !v.note).length;
  res.nb_qualifiees = all.filter(v => v.qualifiee).length;
  return res;
}

async function main() {
  const res = await runCand();
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-candidats.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-candidats.md'), rapport(res));
  console.log('écrit : research/benchmark-candidats.json et .md');
}

module.exports = { windows, fitTrapeze, fitFromRows, facteur, candSeries, analyseEspece, rapport, runCand };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1) });

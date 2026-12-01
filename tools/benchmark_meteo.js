#!/usr/bin/env node
'use strict';
// Banc d'essai : la logique météo du modèle bat-elle des références simples, sur des observations GBIF réelles ?
// Principe : pour chaque observation (espèce, ou témoin = autres champignons du même mois), on calcule des scores à partir de la météo
// historique des 46 jours qui précèdent, puis l'AUC pondérée par mois (espèce contre témoin) et l'écart modèle - référence avec un
// intervalle par rééchantillonnage des mailles. Le modèle est le VRAI score() d'app.js sur un terrain neutre (voir benchmark_model.js).
// Aucun réseau : tout vient de research/meteo-obs.json.gz et research/meteo-cache.json.gz (calibrage-meteo).
// Usage : node tools/benchmark_meteo.js   -> research/benchmark-meteo.json et research/benchmark-meteo.md
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('./benchmark_stats.js');
const ROOT = path.resolve(__dirname, '..');
const TEST_FROM = 2024, LOOKBACK = 45, B_CMP = 1000, B_AUC = 400, SEED = 42;
const ESPECES = ['Cèpe de Bordeaux', 'Girolle', 'Morille'];
const SCORES = ['modele', 'pluie_decalee', 'pluie14', 'temperature'];
const LIBELLE = { modele: 'Modèle météo complet', pluie_decalee: 'Pluie décalée seule', pluie14: 'Pluie 14 j sans décalage', temperature: 'Température seule' };

// Arrondi de Python (moitié vers le pair) : indispensable pour retrouver les mêmes mailles que tools/gbif_meteo.py.
function pyRound(x) {
  const f = Math.floor(x), d = x - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

// Maille de data.json la plus proche d'un point, clé « lat,lon » au format du cache.
function makeGrid(cells) {
  const uniq = i => [...new Set(cells.map(c => c[i]))].sort((a, b) => a - b);
  const mind = a => { let m = Infinity; for (let i = 1; i < a.length; i++) m = Math.min(m, a[i] - a[i - 1]); return m };
  const la = uniq(0), lo = uniq(1), dla = mind(la), dlo = mind(lo), la0 = la[0], lo0 = lo[0];
  const cm = new Map();
  for (const c of cells) cm.set(pyRound((c[0] - la0) / dla) + ',' + pyRound((c[1] - lo0) / dlo), c[0].toFixed(4) + ',' + c[1].toFixed(4));
  return (lat, lon) => cm.get(pyRound((lat - la0) / dla) + ',' + pyRound((lon - lo0) / dlo)) || null;
}

const DM = new WeakMap();
function dayMap(cache, ck) {
  let byCk = DM.get(cache);
  if (!byCk) { byCk = new Map(); DM.set(cache, byCk) }
  let r = byCk.get(ck);
  if (!r) {
    r = new Map();
    for (const [s, P, T, N] of (cache[ck] || [])) {
      const d0 = Date.parse(s + 'T00:00:00Z') / 864e5;
      for (let i = 0; i < P.length; i++) r.set(d0 + i, [P[i], T[i], N[i]]);
    }
    byCk.set(ck, r);
  }
  return r;
}

// 46 jours de météo se terminant le jour d'observation, dans l'ordre CHRONOLOGIQUE (dernier indice = jour d'observation).
function buildSeries(cache, ck, y, m, d) {
  const mp = dayMap(cache, ck);
  if (!mp.size) return null;
  const D = Date.UTC(y, m - 1, d) / 864e5, p = [], t = [], tn = [];
  for (let k = LOOKBACK; k >= 0; k--) {
    const v = mp.get(D - k);
    if (!v || v[0] == null || v[1] == null || v[2] == null) return null;
    p.push(v[0]); t.push(v[1]); tn.push(v[2]);
  }
  return { p, t, tn };
}

// Lignes de scores d'une espèce pour un ensemble d'observations (dédoublonnées par maille et jour, comme gbif_meteo.py).
function collect(model, name, obs, cellOf, cache) {
  const seen = new Set(), rows = [];
  for (const [y, m, d, la, lo] of obs) {
    const ck = cellOf(la, lo);
    if (!ck) continue;
    const key = ck + '|' + y + '|' + m + '|' + d;
    if (seen.has(key)) continue;
    seen.add(key);
    const s = buildSeries(cache, ck, y, m, d);
    if (!s) continue;
    const r = model.run(name, s);
    rows.push({ ck, y, mo: m, modele: r.M, pluie_decalee: r.R, pluie14: s.p.slice(32).reduce((a, b) => a + b, 0), temperature: r.tf });
  }
  return rows;
}

const col = (rows, k) => rows.map(r => r[k]);
const side = (rows, k) => ({ ck: col(rows, 'ck'), mo: col(rows, 'mo'), a: col(rows, k), b: rows.map(() => 0) });

function analyseSplit(sp, bg) {
  const out = { n: sp.length, n_temoin: bg.length, aucs: {}, ecarts: {} };
  if (sp.length < 20 || bg.length < 20) return Object.assign(out, { note: 'échantillon trop petit pour conclure' });
  for (const k of SCORES) {
    const z = S.pairedBoot(side(sp, k), side(bg, k), { B: B_AUC, seed: SEED, levels: [0.95] });   // 2e score constant : AUC = 0,5, donc écart = AUC - 0,5
    out.aucs[k] = { auc: +z.aucA.toFixed(3), ci95: z.ci['0.95'] ? z.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) : null };
  }
  for (const k of SCORES.slice(1)) {
    const s2 = side(sp, 'modele'), b2 = side(bg, 'modele');
    s2.b = col(sp, k); b2.b = col(bg, k);
    const z = S.pairedBoot(s2, b2, { B: B_CMP, seed: SEED, levels: [0.95, 0.99] });
    out.ecarts[k] = { delta: +z.delta.toFixed(3), ci95: z.ci['0.95'], ci99: z.ci['0.99'], verdict: S.verdict(z.ci['0.95']) };
  }
  return out;
}

// Lecture d'ensemble : combien de comparaisons, combien « significatives » à 95 %, lesquelles tiennent à 99 % et se confirment sur l'autre période.
function synthese(res) {
  let n = 0;
  const sig = [], aSig = v => v === 'supérieur' || v === 'inférieur';
  for (const [espece, v] of Object.entries(res.especes)) {
    for (const k of SCORES.slice(1)) {
      for (const [periode, autre] of [['test', 'controle'], ['controle', 'test']]) {
        const x = v[periode].ecarts && v[periode].ecarts[k], o = v[autre].ecarts && v[autre].ecarts[k];
        if (!x) continue;
        n++;
        if (aSig(x.verdict)) sig.push({ espece, periode, reference: k, delta: x.delta, verdict: x.verdict, persiste99: aSig(S.verdict(x.ci99)), confirme_en_controle: !!o && o.verdict === x.verdict });
      }
    }
  }
  return { n, attendues_par_hasard: +(0.05 * n).toFixed(1), significatifs: sig };
}

const f3 = v => (v == null ? '—' : String(v).replace('.', ','));
const ic = c => (c ? '[' + f3(c[0]) + ' ; ' + f3(c[1]) + ']' : '—');

function rapport(res) {
  const L = [];
  L.push('# Test hors échantillon de la logique météo (GBIF)', '');
  L.push('Généré par `tools/benchmark_meteo.js` le ' + res.genere + '. Aucun réseau : données de `research/meteo-obs.json.gz` et `research/meteo-cache.json.gz`.', '');
  L.push('**Lecture.** AUC = probabilité qu\'une observation de l\'espèce ait un score plus élevé qu\'une observation témoin (autres champignons du même mois, pondérés par mois). 0,5 = aucun signal. Intervalles à 95 % par rééchantillonnage des mailles. Test : observations de ' + TEST_FROM + ' et après ; contrôle : avant ' + TEST_FROM + '. L\'écart est « modèle moins référence » ; **supérieur / inférieur** seulement si l\'intervalle exclut 0 ; sinon **pas de preuve** (jamais « prouvé inutile ») ou **puissance insuffisante** si l\'intervalle dépasse 0,2 de large.', '');
  const sy = res.synthese;
  L.push('## Lecture d\'ensemble', '');
  L.push(sy.n + ' comparaisons ont été faites : avec un seuil de 95 %, environ ' + f3(sy.attendues_par_hasard) + ' sortiraient « significatives » par pur hasard. Observé : ' + sy.significatifs.length + '. Un résultat n\'est solide que s\'il tient à 99 % **et** se retrouve sur l\'autre période.', '');
  for (const s of sy.significatifs) L.push('- ' + s.espece + ', ' + (s.periode === 'test' ? 'test' : 'contrôle') + ', modèle ' + s.verdict + ' à « ' + LIBELLE[s.reference].toLowerCase() + ' » (écart ' + f3(s.delta) + ') : ' + (s.persiste99 ? 'tient à 99 %' : 'ne tient pas à 99 %') + ' ; ' + (s.confirme_en_controle ? 'confirmé' : 'non confirmé') + ' sur l\'autre période.');
  if (!sy.significatifs.length) L.push('- Aucune comparaison significative.');
  L.push('');
  for (const nom of ESPECES) {
    const e = res.especes[nom];
    L.push('## ' + nom, '');
    L.push('Observations utilisables : ' + e.test.n + ' (test) et ' + e.controle.n + ' (contrôle) ; témoins : ' + e.test.n_temoin + ' et ' + e.controle.n_temoin + '.', '');
    for (const [titre, s] of [['Test (' + TEST_FROM + '+)', e.test], ['Contrôle (avant ' + TEST_FROM + ')', e.controle]]) {
      L.push('**' + titre + '**', '');
      if (s.note) { L.push('_' + s.note + '_', ''); continue }
      L.push('| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |', '|---|---|---|---|');
      for (const k of SCORES) {
        const a = s.aucs[k], x = s.ecarts[k];
        L.push('| ' + LIBELLE[k] + ' | ' + f3(a.auc) + ' ' + ic(a.ci95) + ' | ' + (x ? f3(x.delta) + ' ' + ic(x.ci95) : '—') + ' | ' + (x ? x.verdict : '—') + ' |');
      }
      L.push('');
    }
  }
  L.push('## Limites', '');
  for (const l of [
    'Variante « pluie » du modèle : le cache historique ne contient pas l\'humidité du sol que l\'appli utilise quand elle l\'a.',
    'Terrain neutre : sol, forêt, altitude et saison valent 1 (ils ont été calibrés sur GBIF et ne peuvent pas être testés honnêtement sur les mêmes observations).',
    'La météo vient de la réanalyse ERA5, pas des prévisions utilisées par l\'appli.',
    'Une date d\'observation n\'est pas une date de sortie ; il n\'y a pas de vraies absences ; les observateurs se concentrent près des villes et des routes.',
    'Le témoin (autres champignons du même mois) retire l\'essentiel du biais « on sort quand il fait beau », pas tout.',
    'Plusieurs comparaisons sont faites : un intervalle à 95 % qui exclut 0 peut arriver par hasard. Un résultat isolé est un indice, pas une preuve.',
    'La morille a peu d\'observations sur la période de test : les intervalles y sont larges.',
  ]) L.push('- ' + l);
  return L.join('\n') + '\n';
}

async function runBench() {
  const { loadModel } = require('./benchmark_model.js');
  const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, f))));
  const obs = gz('research/meteo-obs.json.gz'), cache = gz('research/meteo-cache.json.gz');
  const cellOf = makeGrid(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')).cells);
  const model = await loadModel();
  const res = { genere: new Date().toISOString().slice(0, 10), parametres: { test_from: TEST_FROM, B_ecarts: B_CMP, B_auc: B_AUC, graine: SEED }, especes: {} };
  try {
    for (const nom of ESPECES) {
      const sp = collect(model, nom, obs.especes[nom], cellOf, cache), bg = collect(model, nom, obs.temoin, cellOf, cache);
      // Contrôle de cohérence avec les résultats déjà publiés : la pluie décalée doit discriminer à peu près comme dans research/synthese-modele.md.
      const auc = S.wauc(col(sp, 'pluie_decalee'), col(bg, 'pluie_decalee'), S.wweights(col(sp, 'mo'), col(bg, 'mo')));
      if (!(auc >= 0.52 && auc <= 0.68)) throw new Error('Contrôle de cohérence : AUC de la pluie décalée de ' + nom + ' = ' + auc.toFixed(3) + ', hors de [0,52 ; 0,68] : le montage (mailles, séries, modèle) est probablement faux.');
      const test = r => r.y >= TEST_FROM;
      res.especes[nom] = {
        auc_pluie_decalee_toutes_annees: +auc.toFixed(3),
        test: analyseSplit(sp.filter(test), bg.filter(test)),
        controle: analyseSplit(sp.filter(r => !test(r)), bg.filter(r => !test(r))),
      };
      console.log(nom + ' : ' + sp.length + ' observations, ' + bg.length + ' témoins, AUC pluie décalée (toutes années) ' + auc.toFixed(3));
    }
  } finally { model.close() }
  res.synthese = synthese(res);
  return res;
}

async function main() {
  const res = await runBench();
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-meteo.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-meteo.md'), rapport(res));
  console.log('écrit : research/benchmark-meteo.json et .md');
}

module.exports = { pyRound, makeGrid, buildSeries, collect, analyseSplit, synthese, rapport, runBench };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1) });

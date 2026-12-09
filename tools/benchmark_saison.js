#!/usr/bin/env node
'use strict';
// Test de la saison du modèle. Le facteur saison de score() est `max(0,05 ; poids mensuel GBIF interpolé)`, LINÉAIRE (l'habitat est élevé à 0,7,
// la météo à 0,9) : un mois à 0,2 divise le score par 5. Le poids mensuel est la part d'observations GBIF du mois, qui mélange la biologie et
// l'effort des observateurs ; et il est interprété comme la valeur au 1er du mois, interpolée vers le mois suivant (courbe décalée d'un demi-mois).
// Ce script compare, sur des observations de 2024-2025 qui n'ont pas servi à ajuster les formes, six formes de saison (voir FORMES) :
// AUC de (météo x saison) contre un témoin pondéré par l'EFFORT RÉEL de tous les champignons (research/gbif-effort-mensuel.json).
// Aucun réseau. Usage : node tools/benchmark_saison.js -> research/benchmark-saison.json et .md
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('./benchmark_stats.js');
const BM = require('./benchmark_meteo.js');
const ROOT = path.resolve(__dirname, '..');
const TEST_FROM = 2024, B = 1000, SEED = 42, FLOOR = 0.05;
const ANCIENNES = ['Cèpe de Bordeaux', 'Girolle', 'Morille'];
const NOUVELLES = ['Polypore soufré', 'Oreille de Judas', 'Sparassis crépu', 'Cèpe bronzé', 'Bolet rude', 'Hygrophore des prés', 'Coprin chevelu'];
const FORMES = ['sans', 'actuelle', 'actuelle_sqrt', 'centree', 'effort', 'effort_sqrt'];
const LIBELLE = { sans: 'Sans saison', actuelle: 'Actuelle (poids au 1er du mois, linéaire)', actuelle_sqrt: 'Actuelle adoucie (racine carrée)',
  centree: 'Centrée sur le milieu du mois', effort: 'Corrigée de l\'effort, centrée', effort_sqrt: 'Corrigée de l\'effort, centrée, adoucie' };

const dimOf = (y, m) => new Date(y, m, 0).getDate();
// Formule de l'appli (app.js, score()) : g[m-1] vaut au 1er du mois, interpolé vers g[m] au dernier jour.
function sfApp(g, y, m, d, tr) {
  const v = g[m - 1] + (g[m % 12] - g[m - 1]) * (d / dimOf(y, m));
  return Math.max(FLOOR, tr ? tr(v) : v);
}
// Variante : g[m-1] vaut au milieu du mois (la part du mois est une moyenne sur tout le mois).
function sfCentre(g, y, m, d, tr) {
  const t = (d - 0.5) / dimOf(y, m);
  let v;
  if (t >= 0.5) v = g[m - 1] + (g[m % 12] - g[m - 1]) * (t - 0.5);
  else { const gp = g[(m + 10) % 12]; v = gp + (g[m - 1] - gp) * (t + 0.5) }
  return Math.max(FLOOR, tr ? tr(v) : v);
}
// Poids mensuel corrigé de l'effort : (part de l'espèce) / (part de tous les champignons), lissé (+0,5), normalisé au maximum ;
// janvier ramené à février pour une espèce non hivernale, comme le réglage de démarrage de l'appli (artefact du 1er janvier).
function liftNormalise(cSp, cF, winter) {
  const sS = cSp.reduce((a, b) => a + b, 0) + 6, sF = cF.reduce((a, b) => a + b, 0) + 6;
  const l = cSp.map((c, i) => ((c + 0.5) / sS) / ((cF[i] + 0.5) / sF)), mx = Math.max(...l), g = l.map(v => v / mx);
  if (!winter && g[0] > g[1]) g[0] = g[1];
  return g;
}

function collectS(model, name, obs, cellOf, cache) {
  const seen = new Set(), rows = [];
  for (const [y, m, d, la, lo] of obs) {
    const ck = cellOf(la, lo);
    if (!ck) continue;
    const key = ck + '|' + y + '|' + m + '|' + d;
    if (seen.has(key)) continue;
    seen.add(key);
    const s = BM.buildSeries(cache, ck, y, m, d);
    if (!s) continue;
    rows.push({ ck, y, mo: m, d, M: model.run(name, s).M });
  }
  return rows;
}

function scores(rows, g, gl) {
  const out = {};
  for (const f of FORMES) out[f] = [];
  for (const r of rows) {
    const sq = Math.sqrt;
    out.sans.push(r.M);
    out.actuelle.push(r.M * sfApp(g, r.y, r.mo, r.d));
    out.actuelle_sqrt.push(r.M * sfApp(g, r.y, r.mo, r.d, sq));
    out.centree.push(r.M * sfCentre(g, r.y, r.mo, r.d));
    out.effort.push(r.M * sfCentre(gl, r.y, r.mo, r.d));
    out.effort_sqrt.push(r.M * sfCentre(gl, r.y, r.mo, r.d, sq));
  }
  return out;
}

const side = (rows, a, b) => ({ ck: rows.map(r => r.ck), mo: rows.map(r => r.mo), a, b });
const f3 = v => (v == null ? '—' : String(v).replace('.', ','));
const ic = c => (c ? '[' + f3(c[0]) + ' ; ' + f3(c[1]) + ']' : '—');
const se = ci => (ci ? (ci[1] - ci[0]) / (2 * 1.96) : NaN);

// Moyenne d'écarts de plusieurs espèces (indépendantes) : IC 95 % par la somme des variances.
function groupe(items) {
  const k = items.length, m = items.reduce((a, x) => a + x.delta, 0) / k, s = Math.sqrt(items.reduce((a, x) => a + se(x.ci95) ** 2, 0)) / k;
  return { n_especes: k, delta: +m.toFixed(4), ci95: [+(m - 1.96 * s).toFixed(4), +(m + 1.96 * s).toFixed(4)] };
}

function analyseEspece(nom, sp, bg, g, gl, effort) {
  // Témoin et cible : effort réel de 2024-2025 ; on ne garde que les mois présents dans l'échantillon de témoin.
  const test = r => r.y >= TEST_FROM, spT = sp.filter(test), bgT = bg.filter(test);
  const compte = Array(12).fill(0); for (const r of bgT) compte[r.mo - 1]++;
  const cible = effort.fungi.test.map((v, i) => (compte[i] >= 5 ? v : 0));
  const spU = spT.filter(r => cible[r.mo - 1] > 0), bgU = bgT.filter(r => cible[r.mo - 1] > 0);
  const out = { n_obs_test: spU.length, n_temoin_test: bgU.length, formes: {} };
  if (spU.length < 20 || bgU.length < 20) return Object.assign(out, { note: 'échantillon de test trop petit pour conclure' });
  const A = scores(spU, g, gl), Bt = scores(bgU, g, gl);
  for (const f of FORMES) {
    const alone = S.pairedBoot(side(spU, A[f], spU.map(() => 0)), side(bgU, Bt[f], bgU.map(() => 0)), { B: 400, seed: SEED, levels: [0.95], cibleMois: cible });
    const o = { auc: +alone.aucA.toFixed(3), ci95: alone.ci['0.95'] ? alone.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) : null };
    if (f !== 'actuelle') {
      const z = S.pairedBoot(side(spU, A[f], A.actuelle), side(bgU, Bt[f], Bt.actuelle), { B, seed: SEED, levels: [0.95, 0.99], cibleMois: cible });
      o.ecart_vs_actuelle = { delta: +z.delta.toFixed(4), ci95: z.ci['0.95'], ci99: z.ci['0.99'], verdict: S.verdict(z.ci['0.95']) };
    }
    out.formes[f] = o;
  }
  return out;
}

// Dans les mois que la saison actuelle juge faibles (sf < 0,25), la météo discrimine-t-elle encore ? Toutes années, témoin du même mois.
function meteoMoisFaibles(sp, bg, g) {
  const sfr = r => sfApp(g, r.y, r.mo, r.d), res = {};
  for (const [nom, f] of [['faible_sf_lt_0_25', r => sfr(r) < 0.25], ['moyen_0_25_a_0_5', r => sfr(r) >= 0.25 && sfr(r) < 0.5], ['fort_sf_ge_0_5', r => sfr(r) >= 0.5]]) {
    const s = sp.filter(f), mois = new Set(s.map(r => r.mo)), b = bg.filter(r => mois.has(r.mo));
    if (s.length < 20 || b.length < 20) { res[nom] = { n: s.length, note: 'trop peu d\'observations' }; continue }
    const z = S.pairedBoot(side(s, s.map(r => r.M), s.map(() => 0)), side(b, b.map(r => r.M), b.map(() => 0)), { B: 400, seed: SEED, levels: [0.95] });
    res[nom] = { n: s.length, auc: +z.aucA.toFixed(3), ci95: z.ci['0.95'] ? z.ci['0.95'].map(v => +(v + 0.5).toFixed(3)) : null };
  }
  return res;
}

function rapport(res) {
  const L = ['# Test de la saison du modèle (GBIF)', ''];
  L.push('Généré par `tools/benchmark_saison.js` le ' + res.genere + '. Aucun réseau : `research/meteo-obs*.json.gz`, `research/meteo-cache.json.gz`, `research/gbif-effort-mensuel.json`.', '');
  L.push('**Question.** La saison entre dans `score()` en facteur linéaire (plancher 0,05) alors que l\'habitat est élevé à la puissance 0,7 et la météo à 0,9 : un mois à 0,2 divise le score par 5. Son poids mensuel est la part d\'observations GBIF du mois (biologie **et** effort des observateurs), lue comme la valeur au 1er du mois puis interpolée (courbe décalée d\'un demi-mois). Cette forme est-elle la meilleure ?', '');
  L.push('**Méthode.** Observations de ' + TEST_FROM + '-2025 (non utilisées pour ajuster les formes « corrigées de l\'effort », ajustées sur 2005-2023). Mesure : AUC de météo × saison contre un témoin pondéré par l\'effort réel de **tous** les champignons en 2024-2025 (donc : « parmi les observations de champignons faites ce mois-là, laquelle est de cette espèce ? »). Intervalles à 95 % par rééchantillonnage des mailles. **Limite** : les poids actuels des 7 nouvelles espèces ont été calculés sur toutes les années, test compris, ce qui avantage la forme actuelle.', '');
  L.push('## Résultat d\'ensemble (moyenne des écarts d\'AUC par rapport à la forme actuelle)', '', '| Forme | 10 espèces [IC 95 %] | 7 nouvelles | 3 anciennes |', '|---|---|---|---|');
  for (const f of FORMES.filter(x => x !== 'actuelle')) {
    const g = res.groupes[f];
    L.push('| ' + LIBELLE[f] + ' | ' + f3(g.toutes.delta) + ' ' + ic(g.toutes.ci95) + ' | ' + f3(g.nouvelles.delta) + ' ' + ic(g.nouvelles.ci95) + ' | ' + f3(g.anciennes.delta) + ' ' + ic(g.anciennes.ci95) + ' |');
  }
  L.push('', '## Par espèce (AUC de la forme, puis écart avec la forme actuelle)', '');
  for (const nom of ANCIENNES.concat(NOUVELLES)) {
    const e = res.especes[nom];
    L.push('### ' + nom, '', 'Observations de test : ' + e.n_obs_test + ' ; témoins : ' + e.n_temoin_test + '.', '');
    if (e.note) { L.push('_' + e.note + '_', ''); continue }
    L.push('| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |', '|---|---|---|---|');
    for (const f of FORMES) {
      const o = e.formes[f], x = o.ecart_vs_actuelle;
      L.push('| ' + LIBELLE[f] + ' | ' + f3(o.auc) + ' ' + ic(o.ci95) + ' | ' + (x ? f3(x.delta) + ' ' + ic(x.ci95) : '—') + ' | ' + (x ? x.verdict : '—') + ' |');
    }
    L.push('');
  }
  L.push('## La météo discrimine-t-elle encore dans les mois jugés faibles ?', '', 'AUC de la météo seule (modèle neutre) contre le témoin du même mois, toutes années, selon le poids de saison actuel à la date de l\'observation.', '', '| Espèce | Saison < 0,25 | 0,25 à 0,5 | ≥ 0,5 |', '|---|---|---|---|');
  const cel = c => (c.note ? '_' + c.n + ' obs : ' + c.note + '_' : f3(c.auc) + ' ' + ic(c.ci95) + ' (n = ' + c.n + ')');
  for (const nom of ANCIENNES.concat(NOUVELLES)) { const m = res.especes[nom].meteo_par_saison; L.push('| ' + nom + ' | ' + cel(m.faible_sf_lt_0_25) + ' | ' + cel(m.moyen_0_25_a_0_5) + ' | ' + cel(m.fort_sf_ge_0_5) + ' |') }
  L.push('', '## Limites', '');
  for (const l of [
    'Le témoin (autres champignons) n\'est pas une absence : la mesure dit comment le score classe les observations de l\'espèce parmi celles des autres champignons, pas la probabilité de trouver.',
    'Le test sur « effort réel » favorise par construction une saison relative aux autres champignons ; il ne dit pas si un mois est biologiquement favorable en soi.',
    'Petits échantillons de test (cèpe bronzé, bolet rude, hygrophore, sparassis, morille) : intervalles larges.',
    'Variante « pluie » en terrain neutre (voir `research/benchmark-meteo.md`) ; météo ERA5, pas les prévisions.',
    'Comparaisons multiples : 5 formes x 10 espèces ; seul un écart dont l\'intervalle exclut 0 de façon cohérente dans plusieurs espèces compte comme un indice.',
    'Aucune modification de `score()` à la suite de ce test : un changement de forme est une décision séparée.',
  ]) L.push('- ' + l);
  return L.join('\n') + '\n';
}

async function runSaison() {
  const { loadModel } = require('./benchmark_model.js');
  const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, f))));
  const obs1 = gz('research/meteo-obs.json.gz'), obs2 = gz('research/meteo-obs-nouvelles.json.gz'), cache = gz('research/meteo-cache.json.gz');
  const effort = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/gbif-effort-mensuel.json'), 'utf8'));
  const cellOf = BM.makeGrid(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')).cells);
  const model = await loadModel();
  const res = { genere: new Date().toISOString().slice(0, 10), parametres: { test_from: TEST_FROM, B, graine: SEED }, especes: {}, groupes: {} };
  try {
    for (const nom of ANCIENNES.concat(NOUVELLES)) {
      const src = ANCIENNES.includes(nom) ? obs1 : obs2, { gb, winter } = model.espece(nom);
      const sp = collectS(model, nom, src.especes[nom], cellOf, cache), bg = collectS(model, nom, src.temoin, cellOf, cache);
      const gl = liftNormalise(effort.especes[nom].apprentissage, effort.fungi.apprentissage, winter);
      res.especes[nom] = Object.assign(analyseEspece(nom, sp, bg, gb, gl, effort), { gb_actuel: gb, gb_corrige_effort: gl.map(v => +v.toFixed(2)), meteo_par_saison: meteoMoisFaibles(sp, bg, gb) });
      console.log(nom + ' : ' + sp.length + ' observations, ' + bg.length + ' témoins ; test ' + res.especes[nom].n_obs_test);
    }
  } finally { model.close() }
  for (const f of FORMES.filter(x => x !== 'actuelle')) {
    const pick = liste => liste.map(n => res.especes[n]).filter(e => e.formes).map(e => e.formes[f].ecart_vs_actuelle);
    res.groupes[f] = { toutes: groupe(pick(ANCIENNES.concat(NOUVELLES))), nouvelles: groupe(pick(NOUVELLES)), anciennes: groupe(pick(ANCIENNES)) };
  }
  return res;
}

async function main() {
  const res = await runSaison();
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-saison.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'research/benchmark-saison.md'), rapport(res));
  console.log('écrit : research/benchmark-saison.json et .md');
}

module.exports = { sfApp, sfCentre, liftNormalise, collectS, scores, analyseEspece, meteoMoisFaibles, groupe, rapport, runSaison };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1) });

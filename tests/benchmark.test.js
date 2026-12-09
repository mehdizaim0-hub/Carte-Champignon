// Tests du banc d'essai GBIF de la logique météo (statistiques, modèle neutre, séries, candidates). Usage : node tests/benchmark.test.js (code 1 au moindre échec).
const S = require('../tools/benchmark_stats.js');
const ok = (n, c, d = '') => { console.log((c ? '  ok   ' : '  ÉCHEC ') + n + (c ? '' : '  ' + d)); if (!c) process.exitCode = 1; };
ok('AUC parfaite = 1, inversée = 0, égalités = 0,5', S.wauc([3, 4], [1, 2], [1, 1]) === 1 && S.wauc([1, 2], [3, 4], [1, 1]) === 0 && S.wauc([1], [1], [1]) === 0.5);
const r = S.rng(7), U = n => Array.from({ length: n }, r);
ok('AUC au hasard proche de 0,5', Math.abs(S.wauc(U(2000), U(2000), Array(2000).fill(1)) - 0.5) < 0.03);
const w = S.wweights([3, 4], [3, 3, 3, 4]);
ok('poids des témoins : 0,5/0,75 le mois 3 et 0,5/0,25 le mois 4', Math.abs(w[0] - 2 / 3) < 1e-9 && Math.abs(w[3] - 2) < 1e-9, JSON.stringify(w));
const mk = (n, f, off) => ({ ck: Array.from({ length: n }, (_, i) => 'm' + (i % 60)), mo: Array(n).fill(7), a: Array.from({ length: n }, (_, i) => f(i) + off), b: U(n) });
const rr = S.rng(3), sig = mk(300, () => rr() * 0.3, 0.6), neg = mk(1500, () => rr() * 0.3, 0);
const d1 = S.pairedBoot(sig, neg, { B: 400, seed: 5, levels: [0.95, 0.99] });
ok('signal vrai contre hasard : écart > 0, intervalle 95 % au-dessus de 0', d1.delta > 0.2 && d1.ci['0.95'][0] > 0, JSON.stringify(d1));
const same = { ...sig, b: sig.a }, d2 = S.pairedBoot(same, { ...neg, b: neg.a }, { B: 400, seed: 5, levels: [0.95] });
ok('scores identiques : écart 0 et 0 dans l\'intervalle', d2.delta === 0 && d2.ci['0.95'][0] <= 0 && d2.ci['0.95'][1] >= 0);
ok('déterminisme (même graine, même résultat)', JSON.stringify(S.pairedBoot(sig, neg, { B: 100, seed: 9, levels: [0.95] })) === JSON.stringify(S.pairedBoot(sig, neg, { B: 100, seed: 9, levels: [0.95] })));
ok('verdicts', S.verdict([0.01, 0.05]) === 'supérieur' && S.verdict([-0.05, -0.01]) === 'inférieur' && S.verdict([-0.02, 0.03]) === 'pas de preuve' && S.verdict([-0.15, 0.12]) === 'puissance insuffisante' && S.verdict([0.02, 0.25]) === 'supérieur');

(async () => {
  const M = await require('../tools/benchmark_model.js').loadModel();
  const flat = { p: Array(46).fill(0), t: Array(46).fill(12), tn: Array(46).fill(6) };
  const wet = { ...flat, p: Array(46).fill(8) };
  const a = M.run('Cèpe de Bordeaux', flat), b = M.run('Cèpe de Bordeaux', wet);
  ok('terrain neutre : so = fo = al = sf = 1', a.so === 1 && a.fo === 1 && a.al === 1 && a.sf === 1, JSON.stringify(a));
  ok('terrain neutre : score = 100 x M (arrondi)', Math.abs(b.sc - Math.min(100, Math.round(100 * b.M))) <= 1, JSON.stringify(b));
  ok('plus de pluie ne baisse pas le facteur météo', b.M >= a.M, a.M + ' / ' + b.M);
  ok('les 3 espèces du test existent', ['Cèpe de Bordeaux', 'Girolle', 'Morille'].every(n => M.names.includes(n)));
  M.close();
})();

// ---- Séries météo et rattachement aux mailles (Tâche 4)
(() => {
  const BM = require('../tools/benchmark_meteo.js');
  ok('pyRound : moitié vers le pair, comme Python', BM.pyRound(0.5) === 0 && BM.pyRound(1.5) === 2 && BM.pyRound(2.5) === 2 && BM.pyRound(-0.5) === 0 && BM.pyRound(-1.5) === -2 && BM.pyRound(2.4) === 2 && BM.pyRound(2.6) === 3);
  const ck = '45.0000,2.0000', P = Array.from({ length: 60 }, (_, i) => i), toy = { [ck]: [['2025-06-01', P, Array(60).fill(10), Array(60).fill(5)]] };
  const s = BM.buildSeries(toy, ck, 2025, 7, 21);   // 21 juillet = 1er juin + 50 jours
  ok('série : 46 jours chronologiques, dernier indice = jour d\'observation', !!s && s.p.length === 46 && s.t.length === 46 && s.tn.length === 46 && s.p[45] === 50 && s.p[44] === 49 && s.p[0] === 5 && s.tn[45] === 5, JSON.stringify(s && s.p.slice(0, 3)));
  ok('série absente si un jour manque (fin du cache, début du cache, maille inconnue)', BM.buildSeries(toy, ck, 2025, 7, 31) === null && BM.buildSeries(toy, ck, 2025, 7, 15) === null && BM.buildSeries(toy, '0,0', 2025, 7, 21) === null);
  const cellOf = BM.makeGrid([[45, 2, 0], [45, 2.15, 0], [45.15, 2, 0], [45.15, 2.15, 0]]);
  ok('rattachement à la maille la plus proche, clé au format du cache', cellOf(45.07, 2.0) === '45.0000,2.0000' && cellOf(45.09, 2.0) === '45.1500,2.0000' && cellOf(45.0, 2.14) === '45.0000,2.1500');
})();

(() => {
  const BM = require('../tools/benchmark_meteo.js');
  const e = (verdict, ci95, ci99, delta) => ({ delta, ci95, ci99, verdict });
  const SY = BM.synthese({ especes: { X: {
    test: { ecarts: { pluie14: e('supérieur', [0.02, 0.13], [0.005, 0.14], 0.07), temperature: e('pas de preuve', [-0.05, 0.05], [-0.06, 0.06], 0) } },
    controle: { ecarts: { pluie14: e('pas de preuve', [-0.04, 0.05], [-0.05, 0.06], 0.001), temperature: e('pas de preuve', [-0.05, 0.05], [-0.06, 0.06], 0) } } } } });
  ok('synthèse : 4 comparaisons, 1 significative, tient à 99 %, non confirmée sur l\'autre période', SY.n === 4 && SY.significatifs.length === 1 && SY.significatifs[0].persiste99 === true && SY.significatifs[0].confirme_en_controle === false && SY.attendues_par_hasard === 0.2, JSON.stringify(SY));
})();

// ---- Couches candidates (Tâche 6)
(() => {
  const BC = require('../tools/benchmark_candidats.js');
  const cent = Array.from({ length: 101 }, (_, i) => i);
  ok('fitTrapeze : percentiles 5, 25, 75, 95', JSON.stringify(BC.fitTrapeze(cent)) === JSON.stringify([5, 25, 75, 95]), JSON.stringify(BC.fitTrapeze(cent)));
  const t = [5, 25, 75, 95];
  ok('facteur : 1 au centre, rampe linéaire, plancher 0,05 hors de [p5 ; p95]', BC.facteur(t, 50) === 1 && BC.facteur(t, 15) === 0.5 && BC.facteur(t, 85) === 0.5 && BC.facteur(t, 2) === 0.05 && BC.facteur(t, 99) === 0.05);
  ok('facteur : trapèze dégénéré (toutes les valeurs égales, ex. pas de neige) sans division par zéro', BC.facteur([0, 0, 0, 0], 0) === 1 && BC.facteur([0, 0, 0, 0], 3) === 0.05);
  // anti-fuite : l'ajustement n'utilise que les observations d'avant 2024
  const rows = Array.from({ length: 60 }, (_, i) => ({ y: 2018 + (i % 6), x: i }));
  const f1 = BC.fitFromRows(rows, r => r.x), f2 = BC.fitFromRows([...rows, { y: 2024, x: 1e6 }, { y: 2025, x: -1e6 }], r => r.x);
  ok('anti-fuite : ajouter des observations de 2024-2025 ne change pas la forme ajustée', JSON.stringify(f1) === JSON.stringify(f2), JSON.stringify([f1, f2]));
  // fenêtres : dernier indice = jour d'observation
  const ser = { soil: Array.from({ length: 46 }, (_, i) => i), hr: Array(46).fill(60), vpd: Array(46).fill(1), snow: Array.from({ length: 46 }, (_, i) => (i >= 40 ? 1 : 0)), depth: Array.from({ length: 46 }, (_, i) => (i === 41 ? 0.3 : 0)) };
  const w = BC.windows(ser);
  ok('fenêtres : sol 7 j = moyenne des 7 derniers jours, neige 7 j = somme, hauteur 7 j = maximum', w.soil7 === 42 && w.hr3 === 60 && w.vpd3 === 1 && w.neige7 === 6 && w.hauteur7 === 0.3, JSON.stringify(w));
})();

// ---- Saison : pondération du témoin par l'effort réel de chaque mois
(() => {
  const S = require('../tools/benchmark_stats.js');
  const rep = (a, k) => Array.from({ length: k }, () => a).flat();          // répéter ne change pas l'AUC (taille minimale de pairedBoot : 20)
  const xs0 = [3, 4, 5, 2.5], xb0 = [1, 2, 6, 0, 3.5, 4.5], mb0 = [3, 3, 3, 4, 4, 4];
  const xs = rep(xs0, 6), xb = rep(xb0, 6), mb = rep(mb0, 6);
  const attendu = S.wauc(xs0, xb0, S.wweights([3, 4], mb0));                   // témoin ramené à 50 % mois 3, 50 % mois 4
  const cible = [0, 0, 0.5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0];
  const sp = { ck: xs.map((_, i) => 's' + i), mo: xs.map(() => 7), a: xs, b: xs.map(() => 0) }, bg = { ck: xb.map((_, i) => 'b' + i), mo: mb, a: xb, b: xb.map(() => 0) };
  const r = S.pairedBoot(sp, bg, { B: 50, seed: 1, levels: [0.95], cibleMois: cible });
  ok('témoin pondéré par une cible de mois (effort réel) : AUC identique au calcul direct', Math.abs(r.aucA - attendu) < 1e-12, r.aucA + ' / ' + attendu);
  const sp2 = { ...sp, mo: xs.map((_, i) => (i % 2 ? 4 : 3)) };
  const r2 = S.pairedBoot(sp2, bg, { B: 50, seed: 1, levels: [0.95] });
  ok('sans cible, comportement inchangé (poids alignés sur les mois de l\'espèce)', Math.abs(r2.aucA - S.wauc(xs, xb, S.wweights(sp2.mo, mb))) < 1e-12, r2.aucA + '');
})();

// ---- Saison : formes comparées (Tâche saison)
(async () => {
  const SA = require('../tools/benchmark_saison.js');
  const M = await require('../tools/benchmark_model.js').loadModel();
  // 1. la formule reproduite ici est celle de l'appli (aujourd'hui + d jours)
  let maxEcart = 0;
  for (const nom of ['Cèpe de Bordeaux', 'Oreille de Judas', 'Morille']) {
    const { gb } = M.espece(nom);
    for (const d of [0, 1, 7, 15, 31, 40]) {
      const j = new Date(); j.setDate(j.getDate() + d);
      maxEcart = Math.max(maxEcart, Math.abs(SA.sfApp(gb, j.getFullYear(), j.getMonth() + 1, j.getDate()) - M.sfApp(nom, d)));
    }
  }
  ok('saison : la formule reproduite égale celle de l\'appli (3 espèces, 6 dates)', maxEcart < 1e-9, 'écart max ' + maxEcart);
  M.close();
  // 2. forme centrée sur le milieu du mois
  const g = [1, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5];
  ok('saison centrée : vaut le poids du mois à mi-mois et reste continue entre deux mois', Math.abs(SA.sfCentre(g, 2026, 1, 16) - 1) < 1e-9 && Math.abs(SA.sfCentre(g, 2026, 1, 31) - SA.sfCentre(g, 2026, 2, 1)) < 0.04 && SA.sfCentre([0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3], 2026, 7, 9) === 0.3);
  ok('saison de l\'appli : le poids du mois vaut au 1er du mois et décroît vers le mois suivant', SA.sfApp(g, 2026, 1, 1) > SA.sfApp(g, 2026, 1, 15) && Math.abs(SA.sfApp(g, 2026, 1, 31) - (1 + (0.5 - 1) * 31 / 31)) < 1e-9);
  // 3. effort réel : le poids corrigé est neutre quand l'espèce suit l'effort de tous les champignons
  const eff = [5, 5, 6, 7, 8, 9, 9, 9, 8, 16, 11, 5];
  const lf = SA.liftNormalise(eff, eff, false);
  ok('saison corrigée de l\'effort : espèce proportionnelle à l\'effort = poids constant à 1', lf.every(v => Math.abs(v - 1) < 1e-9), JSON.stringify(lf));
  const sp3 = [0, 0, 0, 0, 0, 30, 0, 0, 0, 30, 0, 0], lf3 = SA.liftNormalise(sp3, eff, false);
  ok('saison corrigée de l\'effort : à nombre égal d\'observations, le mois où l\'effort est le plus faible ressort davantage', lf3[5] === 1 && lf3[9] > 0.4 && lf3[9] < 0.7, JSON.stringify(lf3.map(v => +v.toFixed(2))));
  ok('janvier ramené à février pour une espèce non hivernale, comme l\'appli', SA.liftNormalise([30, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10], false)[0] <= SA.liftNormalise([30, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10], false)[1] + 1e-12);
})();

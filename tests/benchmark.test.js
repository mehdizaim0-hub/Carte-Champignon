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

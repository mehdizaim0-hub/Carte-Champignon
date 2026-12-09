'use strict';
// Statistiques du banc d'essai GBIF : mêmes définitions que tools/gbif_meteo.py (AUC pondérée par mois, rééchantillonnage des mailles),
// avec un bootstrap APPARIÉ pour comparer deux scores sur les mêmes tirages.

// Générateur pseudo-aléatoire déterministe (mulberry32).
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const order = x => Array.from({ length: x.length }, (_, i) => i).sort((i, j) => x[i] - x[j]);

// Parcours unique : AUC pondérée. xs/ws = scores et poids des positifs, xb/wb = scores et poids des témoins, ob = ordre croissant des témoins.
function sweep(xs, ws, os, xb, wb, ob) {
  let tot = 0;
  for (let k = 0; k < ob.length; k++) tot += wb[ob[k]];
  let sw = 0;
  for (const i of os) sw += ws[i];
  if (tot <= 0 || sw <= 0) return NaN;
  let j = 0, less = 0, acc = 0;
  for (let p = 0; p < os.length; p++) {
    const i = os[p], x = xs[i];
    while (j < ob.length && xb[ob[j]] < x) { less += wb[ob[j]]; j++; }
    let eq = 0;
    for (let k = j; k < ob.length && xb[ob[k]] === x; k++) eq += wb[ob[k]];
    acc += ws[i] * (less + 0.5 * eq) / tot;
  }
  return acc / sw;
}

// AUC pondérée : moyenne, sur les positifs, de (poids des témoins strictement inférieurs + moitié des égaux) / poids total.
function wauc(xs, xb, wb) {
  return sweep(xs, Array(xs.length).fill(1), order(xs), xb, wb, order(xb));
}

// Poids d'un témoin du mois m : (part du mois m chez l'espèce) / (part du mois m chez le témoin).
function wweights(mos, mob) {
  const cs = {}, cb = {};
  for (const m of mos) cs[m] = (cs[m] || 0) + 1;
  for (const m of mob) cb[m] = (cb[m] || 0) + 1;
  return mob.map(m => ((cs[m] || 0) / mos.length) / (cb[m] / mob.length));
}

function percentile(sorted, q) {
  const k = (sorted.length - 1) * q, f = Math.floor(k), c = Math.min(f + 1, sorted.length - 1);
  return sorted[f] + (sorted[c] - sorted[f]) * (k - f);
}

// sp = {ck, mo, a, b} (positifs : maille, mois, score A, score B) ; bg = idem pour les témoins.
// Rééchantillonne les mailles (les observations d'une même maille ne sont pas indépendantes), mêmes tirages pour A et B.
function pairedBoot(sp, bg, opt = {}) {
  const B = opt.B || 1000, levels = opt.levels || [0.95], rnd = rng(opt.seed || 1);
  const ns = sp.a.length, nb = bg.a.length;
  const names = [...new Set([...sp.ck, ...bg.ck])].sort(), idx = new Map(names.map((c, i) => [c, i]));
  const cs = sp.ck.map(c => idx.get(c)), cb = bg.ck.map(c => idx.get(c));
  const oSa = order(sp.a), oSb = order(sp.b), oBa = order(bg.a), oBb = order(bg.b);   // un seul tri par score
  // cibleMois (12 parts, janvier..décembre) : si fournie, le témoin est pondéré pour reproduire cette répartition (ex. effort réel de tous les champignons)
  // au lieu de s'aligner sur les mois de l'espèce.
  const tgt = opt.cibleMois ? (s => Object.fromEntries(opt.cibleMois.map((v, i) => [String(i + 1), v / s])))(opt.cibleMois.reduce((x, y) => x + y, 0)) : null;
  const month = (arr) => arr.map(String);
  const mS = month(sp.mo), mB = month(bg.mo);
  const run = (ms, mb) => {
    // poids de mois recalculés sur l'échantillon rééchantillonné (comme boot_ci de gbif_meteo.py)
    const cS = {}, cB = {}; let nS = 0, nB = 0;
    for (let i = 0; i < ns; i++) if (ms[i]) { cS[mS[i]] = (cS[mS[i]] || 0) + ms[i]; nS += ms[i]; }
    for (let i = 0; i < nb; i++) if (mb[i]) { cB[mB[i]] = (cB[mB[i]] || 0) + mb[i]; nB += mb[i]; }
    if (nS < 20 || nB < 20) return null;
    const wb = new Array(nb);
    for (let i = 0; i < nb; i++) wb[i] = mb[i] ? mb[i] * (tgt ? (tgt[mB[i]] || 0) : (cS[mB[i]] || 0) / nS) / (cB[mB[i]] / nB) : 0;
    return [sweep(sp.a, ms, oSa.filter(i => ms[i]), bg.a, wb, oBa), sweep(sp.b, ms, oSb.filter(i => ms[i]), bg.b, wb, oBb)];
  };
  const full = run(Array(ns).fill(1), Array(nb).fill(1));
  const draws = [];
  for (let t = 0; t < B; t++) {
    const mult = new Array(names.length).fill(0);
    for (let k = 0; k < names.length; k++) mult[Math.floor(rnd() * names.length)]++;
    const r = run(cs.map(c => mult[c]), cb.map(c => mult[c]));
    if (r && r[0] === r[0] && r[1] === r[1]) draws.push(r[0] - r[1]);
  }
  draws.sort((x, y) => x - y);
  const ci = {};
  for (const L of levels) ci[String(L)] = draws.length >= 30 ? [+percentile(draws, (1 - L) / 2).toFixed(4), +percentile(draws, 1 - (1 - L) / 2).toFixed(4)] : null;
  return { aucA: full[0], aucB: full[1], delta: full[0] - full[1], ci, tirages: draws.length };
}

// Verdict sur l'intervalle de l'écart (modèle - référence). « Puissance insuffisante » prime sur « pas de preuve » si l'intervalle est trop large.
function verdict(ci) {
  if (!ci) return 'puissance insuffisante';
  const [lo, hi] = ci;
  if (lo > 0) return 'supérieur';
  if (hi < 0) return 'inférieur';
  return (hi - lo > 0.2) ? 'puissance insuffisante' : 'pas de preuve';
}

module.exports = { rng, wauc, wweights, pairedBoot, verdict, order, percentile };

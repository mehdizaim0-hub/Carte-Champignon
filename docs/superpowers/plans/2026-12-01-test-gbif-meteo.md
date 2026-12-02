# Test GBIF de la logique météo — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** mesurer, sur des observations GBIF non utilisées pour régler le modèle, si la logique météo de `score()` bat des références simples, puis qualifier des couches candidates (température du sol, humidité de l'air, neige).

**Architecture :** scripts Node dans `tools/` qui chargent le vrai `score()` d'`app.js` (jsdom) avec un terrain neutre et la météo historique du cache ; AUC pondérée par mois contre le témoin, écarts appariés avec rééchantillonnage par maille. Les données viennent de `calibrage-meteo` (copiées fichier par fichier). La collecte de variables supplémentaires passe par GitHub Actions (le bac à sable n'a pas de réseau).

**Tech :** Node 20, jsdom (déjà présent), Python 3 (collecte, importe `tools/gbif_meteo.py`), CI GitHub Actions.

**Spec :** `docs/superpowers/specs/2026-12-01-test-gbif-meteo-design.md`.

## Contraintes globales
- Français partout. Aucun appel réseau depuis le bac à sable. Aucune modification de `app.js`, `species.js` ni des paramètres du modèle.
- Un paramètre estimé n'est jamais présenté comme étayé. On écrit « pas de preuve », jamais « prouvé inutile ».
- Formes de facteurs candidats estimées sur 2018-2023 uniquement ; jugement sur 2024-2025 (`TEST_FROM = 2024`).
- Données de rattachement identiques à `gbif_meteo.py` : maille de `data.json` par `round((lat-la0)/dla)` ; en JS, l'arrondi de Python est « moitié vers le pair » (écrire `pyRound`). Observations dédoublonnées par (maille, jour). Série de 46 jours (`LOOKBACK=45`) ; dans le cache le jour 0 est le jour d'observation et k remonte dans le temps : **inverser** pour la chronologie attendue par `weather()` (dernier indice = jour d'observation, `L.off = 45`).
- Jeton jamais dans un fichier ni dans une URL de remote. Tests Node 20 détachés (`setsid nohup`), attente par condition.
- Travail sur `benchmark-meteo`. La fusion dans `main` est soumise à l'accord de l'utilisateur.

## Points d'attention (Review Focus)
1. Fuite : aucune forme de candidate ne doit dépendre d'une observation de 2024-2025 (Tâche 6, testé).
2. Terrain neutre réellement neutre : `so = fo = al = sf = 1` (Tâche 3, testé).
3. Sens et alignement des séries (Tâche 4, testé sur un cache jouet).
4. Verdicts : « puissance insuffisante » prime sur « pas de preuve » quand l'intervalle est plus large que 0,2 (Tâche 4, testé).
5. Cohérence avec les résultats déjà publiés : l'AUC de la pluie décalée doit tomber entre 0,52 et 0,68 pour les 3 espèces, sinon le montage est faux (Tâche 4).

---

### Task 1: Données et squelette
**Fichiers :** créer `research/meteo-obs.json.gz`, `research/meteo-cache.json.gz`, `tools/gbif_meteo.py` (copiés de `origin/calibrage-meteo`).
- [ ] **Étape 1 :** `git checkout origin/calibrage-meteo -- research/meteo-obs.json.gz research/meteo-cache.json.gz tools/gbif_meteo.py`.
- [ ] **Étape 2 :** vérifier : `node -e` charge les deux `.gz` (zlib) ; attendu : espèces `Cèpe de Bordeaux` 515, `Girolle` 271, `Morille` 154 ; témoin 16 366 ; cache 1 223 mailles, 2 737 plages.
- [ ] **Étape 3 :** commit « Données du calibrage météo (copiées de calibrage-meteo) ».

### Task 2: Statistiques
**Fichiers :** créer `tools/benchmark_stats.js`, `tests/benchmark.test.js` ; modifier `.github/workflows/ci.yml` (ajouter `- run: node tests/benchmark.test.js`).
**Interfaces :**
- `rng(seed) -> () => number` (mulberry32).
- `wauc(xs, xb, wb) -> number` : moyenne sur les positifs de (poids des négatifs strictement inférieurs + moitié des égaux) / poids total (même formule que `gbif_meteo.py`).
- `wweights(mos, mob) -> number[]` : poids d'un témoin du mois m = (part de m chez l'espèce) / (part de m chez le témoin).
- `pairedBoot(sp, bg, {B, seed, levels:[0.95,0.99]}) -> {aucA, aucB, delta, ci:{"0.95":[lo,hi],"0.99":[lo,hi]}}` avec `sp = {ck, mo, a, b}`, `bg` idem (`ck` maille, `mo` mois, `a`/`b` deux scores à comparer) ; rééchantillonnage des mailles de l'union, mêmes tirages pour A et B, déterministe selon `seed`. Algorithme exigé : un seul tri par score, puis poids de multiplicité par maille (pas de re-tri à chaque tirage).
- `verdict(ci95, ci99?) -> "supérieur" | "inférieur" | "pas de preuve" | "puissance insuffisante"`.
- [ ] **Étape 1 : tests qui échouent** (`tests/benchmark.test.js`, avec un `check` comme dans `page.test.js`, code de sortie 1 si échec) :
```js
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
```
- [ ] **Étape 2 :** lancer `node tests/benchmark.test.js`. Attendu : échec (module absent).
- [ ] **Étape 3 :** implémenter `tools/benchmark_stats.js` d'après les interfaces ; `node --check` ; relancer. Attendu : tout vert, code 0.
- [ ] **Étape 4 :** commit « Statistiques du banc d'essai : AUC pondérée, bootstrap apparié, verdicts ».

### Task 3: Modèle réel en terrain neutre
**Fichiers :** créer `tools/benchmark_model.js` ; compléter `tests/benchmark.test.js` (test async après les précédents).
**Interfaces :** `loadModel() -> Promise<{names: string[], run(spName, {p, t, tn}) -> {M, R, tf, rf, fr, amp, sc, sf, so, fo, al}, close()}>`. Montage : jsdom comme `tests/page.test.js` (lignes de création de `JSDOM`, `w.eval(species.js + app.js + ';window.__sp=SP;window.__score=score')`) ; essayer d'abord un `fetch` factice qui répond 404 ; si l'initialisation de la page empêche l'exposition de `__score`, copier le serveur factice des tests. `run` copie l'espèce avec `so:{n:1}, fo:{n:1}, al:[0,0,9999,9999], gb:Array(12).fill(1)` et appelle `__score(spN, {i:-1, lat:46, lon:2, alt:0, so:'n', fo:'n', mi:0, nf:false, L:{p, t, tn, off:p.length-1}}, 0)`.
- [ ] **Étape 1 : test qui échoue** :
```js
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
```
- [ ] **Étape 2 :** lancer (échec : module absent) ; **Étape 3 :** implémenter, `node --check`, relancer (vert) ; **Étape 4 :** commit.

### Task 4: Banc d'essai météo et rapport
**Fichiers :** créer `tools/benchmark_meteo.js` ; modifier `tests/benchmark.test.js` ; produire `research/benchmark-meteo.json` et `research/benchmark-meteo.md`.
**Interfaces :** `buildSeries(cache, ck, y, m, d) -> {p, t, tn} | null` (46 jours chronologiques, `null` si un jour manque) ; `runBench() -> {especes:{nom:{n, test:{…}, controle:{…}}}}`.
Quatre scores par observation, tous issus du vrai `score()` : `modele = r.M` ; `pluie_decalee = r.w.R` ; `pluie14 = somme de p[32..45]` ; `temperature = r.tf`. Pour chaque espèce : témoin = `meteo-obs.temoin` ; années de test ≥ 2024, contrôle ≤ 2023 ; `pairedBoot` du modèle contre chacune des trois références (B = 1000, graine fixe), intervalles 95 % et 99 %.
- [ ] **Étape 1 : tests qui échouent** (cache jouet à 1 maille) : `buildSeries` renvoie 46 valeurs, le dernier élément est celui du jour d'observation, la pluie d'un jour précis tombe au bon indice, `null` si un jour est absent ; et `pyRound(0.5) === 0 && pyRound(1.5) === 2 && pyRound(2.5) === 2`.
- [ ] **Étape 2 :** échec ; **Étape 3 :** implémenter ; **Étape 4 :** exécuter `node tools/benchmark_meteo.js` (sans réseau). Contrôle intégré : AUC de `pluie_decalee` toutes années entre 0,52 et 0,68 pour chaque espèce, sinon le script s'arrête avec un message. Le rapport `.md` contient, par espèce : n d'observations, AUC de chaque score (test et contrôle), écarts avec leurs intervalles, verdicts, puis la liste des limites du design (pas d'humidité du sol, ERA5 ≠ prévisions, pas de vraies absences, observations proches des routes, témoin = autres champignons du même mois, comparaisons multiples).
- [ ] **Étape 5 :** relire le `.md` produit : aucune formulation du type « prouvé inutile » ; commit « Banc d'essai de la logique météo : résultats ».

### Task 5: Collecte des couches candidates (GitHub Actions)
**Fichiers :** créer `tools/collecte_candidats.py`, `.github/workflows/collecte-candidats.yml` ; produit `research/meteo-candidats.json.gz`.
**Interfaces :** le script importe `tools/gbif_meteo.py` (`gm.OM`, `gm.http`, `gm.load_gz`, `gm.save_gz`) comme `soiltemp_morille.py` ; lit les plages de `research/meteo-cache.json.gz` (mêmes mailles et dates) ; variables horaires `soil_temperature_0_to_7cm`, `relative_humidity_2m`, `vapour_pressure_deficit`, `snowfall`, `snow_depth`, agrégées en jour (moyenne, moyenne, moyenne, somme, maximum). Modes : `--sonde` (une maille, 46 jours : affiche l'erreur HTTP si une variable est refusée et ne commite rien), `--selftest` (agrégations sur des données synthétiques), collecte avec `METEO_BUDGET`, `METEO_MAXMIN` et reprise.
- [ ] **Étape 1 :** `--selftest` qui échoue, puis implémentation ; `python3 -m py_compile` ; validation YAML du workflow.
- [ ] **Étape 2 :** contrainte de déclenchement : le workflow n'étant pas sur `main`, le pousser sur une branche jetable `collecte-run` avec un déclencheur `push` sur cette branche (comme `ci-run`), `pip install numpy` dans le job, commit des résultats sur cette branche.
- [ ] **Étape 3 :** lancer la sonde ; corriger les noms de variables refusés ; relancer jusqu'à couverture de toutes les plages ; récupérer le fichier avec `git checkout origin/collecte-run -- research/meteo-candidats.json.gz`, commit sur `benchmark-meteo` ; supprimer `collecte-run`.

### Task 6: Analyse des couches candidates
**Fichiers :** créer `tools/benchmark_candidats.js` ; compléter `tests/benchmark.test.js` ; compléter `research/benchmark-meteo.{json,md}`.
**Interfaces :** `fitTrapeze(valeurs) -> [p5, p25, p75, p95]` ; `facteur(trapeze, x) -> [0..1]` (1 entre p25 et p75, décroissance linéaire jusqu'à 0 en p5 et p95). Pour chaque espèce × variable (moyenne 7 j ; 3 j pour l'humidité de l'air et le déficit de pression de vapeur) : forme estimée sur les observations **de l'espèce** de 2018-2023 ; (1) AUC de `facteur(x)` sur 2024-2025 ; (2) gain marginal = AUC(`M × facteur`) − AUC(`M`), `pairedBoot`, 95 % et 99 %. « Qualifiée » seulement si l'intervalle 99 % est entièrement > 0 sur 2024-2025 et que le gain en 2018-2023 (en échantillon : simple contrôle de cohérence) est de même signe.
- [ ] **Étape 1 : tests qui échouent :** `fitTrapeze` sur une série connue ; **garde anti-fuite** : modifier une observation de 2024 ne change pas le trapèze ajusté ; `facteur` vaut 1 au centre, 0 hors de [p5, p95].
- [ ] **Étape 2 :** implémenter ; **Étape 3 :** exécuter, ajouter au rapport une section « Couches candidates » ; rappeler le résultat déjà obtenu pour la morille (`research/soiltemp-morille.txt` sur `calibrage-meteo` : AUC 0,493, « NON SOUTENUE »), sans le refaire ; **Étape 4 :** commit.

### Task 7: Mise à jour du design, de la synthèse et de CLAUDE.md
**Fichiers :** modifier `docs/superpowers/specs/2026-12-01-test-gbif-meteo-design.md`, `research/synthese-modele.md`, `CLAUDE.md`.
- [ ] **Étape 1 :** design : statut « implémenté », section « Écarts constatés » (ce qui a changé par rapport au plan, ex. noms de variables refusés, plages incomplètes, température du sol de la morille déjà testée) et « Résultats » (lien vers le rapport, verdicts en une phrase prudente par espèce).
- [ ] **Étape 2 :** `synthese-modele.md` : section « Test hors échantillon de la logique météo » (résultats, limites) ; `CLAUDE.md` : commandes `node tools/benchmark_meteo.js` et `node tools/benchmark_candidats.js`, et la règle « aucune couche n'entre dans le score sans passer ce test ».
- [ ] **Étape 3 :** commit.

### Task 8: Validation en CI
- [ ] Branche jetable `ci-run` avec copie de `ci.yml` déclenchée sur cette branche (le `ci.yml` modifié inclut `tests/benchmark.test.js`), YAML validé, attendre le succès. **S'arrêter avant la fusion dans `main` et demander l'accord de l'utilisateur** ; ensuite `POST /merges`, CI de `main`, suppression de `ci-run` et de `benchmark-meteo`.

# Design : test GBIF de la logique météo (2026-12-01)

Statut : **implémenté** le 2026-12-02 sur la branche `benchmark-meteo` (non fusionnée dans `main` au moment de l'écriture). Approuvé par l'utilisateur le 2026-12-01. Phase 1 (météo) ; la phase 2 (habitat, saison) est un projet séparé.

## Pourquoi
Savoir si la logique météo du modèle bat des règles simples, sur des observations réelles qui n'ont pas servi à la régler. Objectif général : améliorer la fiabilité de l'application (usage personnel).

## Hors périmètre
- Habitat, saison, altitude, pH (phase 2 : calibrés sur GBIF sans jeu de validation, nécessitent une nouvelle collecte).
- Toute modification du modèle ou de `species.js`.
- Tout appel à GBIF ou Open-Meteo : on utilise les données déjà collectées.

## À éviter absolument
Conclure « le modèle est inefficace » quand le test manque de puissance : on écrit « pas de preuve », jamais « prouvé inutile ». Un paramètre estimé n'est jamais présenté comme étayé.

## Approches considérées
- A. Réécrire la logique météo en Python : simple, mais on teste une copie qui peut diverger d'`app.js`.
- B. Faire tourner le vrai `score()` d'`app.js` dans Node (jsdom comme les tests) avec un terrain neutre. **Choisi** : on juge le code réellement utilisé.

## Décisions
- Données : fichiers de la branche `calibrage-meteo` (`research/meteo-obs.json.gz`, `research/meteo-cache.json.gz`, `tools/gbif_meteo.py` pour le rattachement aux mailles), copiés fichier par fichier dans `benchmark-meteo` (partie de `main`), sans fusionner les 31 commits divergents.
- Score testé : `score()` réel avec une espèce au terrain neutre (sol, forêt, altitude, saison à 1) ; météo injectée via `z.L` (p, t, éventuellement tn). Si le cache n'a pas la température minimale, la composante gel n'est pas testée (à écrire dans le rapport).
- Quatre scores comparés : modèle météo complet ; pluie décalée seule ; pluie sur 14 jours sans décalage ; température seule.
- Mesure : AUC contre le témoin du même mois (même définition que `gbif_meteo.py`) ; écart modèle moins référence, intervalle de confiance par rééchantillonnage des mailles.
- Verdict (2024-2025 ; 2018-2023 en contrôle) : « supérieur » si l'intervalle est entièrement > 0 ; « inférieur » s'il est entièrement < 0 ; sinon « pas de preuve ». Intervalle plus large que 0,2 : « puissance insuffisante ».
- Sorties : `research/benchmark-meteo.md` et `.json`, `tools/benchmark_meteo.js`, exécuté dans le bac à sable sans réseau.
- Contrôles : AUC = 1 pour un classement parfait et ≈ 0,5 au hasard ; le terrain neutre redonne exactement `score()`.
- Limites écrites dans le rapport : pas d'humidité du sol (variante « pluie »), réanalyse ERA5 différente des prévisions, pas de vraies absences, observations proches des routes, témoin = autres champignons du même mois.

## Laissé au réalisateur
Format exact du rapport, nombre de rééchantillonnages, structure du montage jsdom (copié des tests, pas refactoré).

## Extension (demandée le 2026-12-01) : couches candidates
Les couches suivantes sont ajoutées au test comme **candidates**. Aucune n'entre dans `score()` ni dans `species.js` à la suite de ce seul test : l'intégration est un projet séparé.
- Température du sol (`soil_temperature_0_to_7cm`, `7_to_28cm`) : les 3 espèces (jusqu'ici la morille seule, cf. `soiltemp-morille` sur `calibrage-meteo`).
- Humidité de l'air (`relative_humidity_2m`, `vapour_pressure_deficit`), moyennes sur 3 et 7 jours.
- Neige (`snow_depth`, `snowfall_sum`), surtout utile à la morille et à la montagne.
- Hors de ce test : l'essence de l'arbre hôte (données spatiales BD Forêt par observation, donc phase 2 ; les listes d'hôtes doivent venir de sources écrites, pas de la mémoire).

Mesure d'une candidate : (1) AUC seule contre le témoin du même mois ; (2) gain marginal = AUC(modèle météo × facteur candidat) moins AUC(modèle météo seul), avec intervalle de confiance. La forme du facteur (plage favorable) est estimée **uniquement sur 2018-2023** et évaluée sur 2024-2025 : aucune fuite.
Comparaisons multiples (3 couches x 3 espèces x plusieurs variables) : les verdicts utilisent l'intervalle à 95 %, mais une couche n'est dite « qualifiée » que si l'intervalle à 99 % est entièrement > 0 sur 2024-2025 et que le signe est le même sur 2018-2023 (contrôle).
Données : nouveau workflow GitHub Actions qui complète le cache météo (mêmes mailles et dates) via l'archive Open-Meteo, avec budget et reprise comme `gbif_meteo.py`, et commite `research/meteo-candidats.json.gz`. Le bac à sable n'ayant pas accès au réseau, ce workflow est une étape préalable à l'analyse locale.

## Écarts constatés à l'implémentation
- **Collecte en deux passages** : le premier s'est arrêté à 2 541 plages sur 2 737 (Open-Meteo a répondu 429, limite horaire) ; un second passage l'a complétée (2 735 plages distinctes, 2 étant en double dans le cache). L'analyse a été refaite sur les données complètes : même conclusion (0 couche qualifiée sur 15), gains de la température du sol de +0,014 (cèpe), +0,010 (girolle) et +0,024 (morille).
- **Résultats des candidates dans des fichiers séparés** (`research/benchmark-candidats.{json,md}`) et non dans `benchmark-meteo.*`, pour qu'une relance de `benchmark_meteo.js` ne les écrase pas.
- **Lecture d'ensemble ajoutée au rapport météo** (non prévue) : nombre de comparaisons, nombre attendu de faux positifs, tenue à 99 % et confirmation sur l'autre période. Sans elle, 4 verdicts « supérieur/inférieur » à 95 % pouvaient passer pour des résultats solides.
- `verdict()` prend le seul intervalle à 95 % ; l'intervalle à 99 % sert à la qualification des candidates.
- Le test de la température du sol de la morille existait déjà (`research/soiltemp-morille.txt` sur `calibrage-meteo` : AUC 0,493, « non soutenue ») ; la forme ajustée ici est différente, les deux résultats sont rappelés dans le rapport.
- Chargeur de modèle : `fetch` factice qui ne répond jamais (un 404 déclenchait du code de la page après `window.close()`).
- Les neuf branches déjà fusionnées ont été supprimées avant ce travail ; `calibrage-meteo` est conservée (31 commits non fusionnés, dont les données utilisées ici).

## Résultats (résumé ; détail dans `research/benchmark-meteo.md` et `research/benchmark-candidats.md`)
- Le modèle météo complet a une AUC de 0,55 à 0,58 sur 2024-2025 : **pas de preuve qu'il fasse mieux que ses composantes simples**, et pas de preuve non plus qu'il fasse moins bien, sauf un indice isolé pour la morille (35 observations) non confirmé sur l'autre période.
- **Aucune couche candidate n'est qualifiée** (0 sur 15). La température du sol est la seule au gain positif pour les trois espèces et les deux périodes (+0,014, +0,010, +0,024 sur 2024-2025), mais compatible avec zéro.
- Aucun paramètre du modèle n'a été modifié.


# Design : test GBIF de la logique météo (2026-12-01)

Statut : approuvé par l'utilisateur le 2026-12-01. Phase 1 (météo) ; la phase 2 (habitat, saison) est un projet séparé.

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

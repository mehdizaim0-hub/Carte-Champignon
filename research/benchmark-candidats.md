# Couches candidates : apportent-elles quelque chose au modèle météo ?

Généré par `tools/benchmark_candidats.js` le 2026-12-02. Aucun réseau : `research/meteo-candidats.json.gz` (archive Open-Meteo, collectée par workflow).

**Méthode.** Pour chaque espèce et chaque variable, la forme du facteur (trapèze p5-p25-p75-p95, plancher 0,05) est ajustée sur les observations de l'espèce **d'avant 2024 uniquement** ; elle est jugée sur 2024+. Gain = AUC(modèle × facteur) − AUC(modèle seul), mêmes observations. Une couche n'est **qualifiée** que si l'intervalle à 99 % du gain est entièrement > 0 sur 2024+ et que le gain avant 2024 (en échantillon : simple contrôle de cohérence) est positif. Même une couche qualifiée n'entre pas dans le score sans décision séparée.

**Déjà connu pour la morille** (test antérieur, `research/soiltemp-morille.txt` sur `calibrage-meteo`) : le trapèze du modèle appliqué à la température du sol donnait une AUC de 0,493 [0,439 ; 0,550], verdict « non soutenue » ; le décalage de -3 °C qui donnait 0,592 avait été repéré sur ces mêmes observations.

0 couche(s) qualifiée(s) sur 15 essais (espèce × variable). Avec un intervalle à 99 %, environ 0,15 qualification serait due au hasard.

## Cèpe de Bordeaux

Observations utilisables : 121 (test), 255 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 7,1 - 10,61 - 15,27 - 19,23 | 0,568 [0,53 ; 0,607] | 0,021 [-0,0049 ; 0,0467] | [-0,0116 ; 0,0543] | 0,007 | non |
| Humidité relative de l'air (moyenne 3 j) | 62,27 - 74,27 - 86,47 - 90,51 | 0,495 [0,452 ; 0,543] | -0,014 [-0,0577 ; 0,0308] | [-0,0753 ; 0,0447] | -0,019 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,1 - 0,2 - 0,5 - 0,89 | 0,495 [0,455 ; 0,535] | -0,024 [-0,0633 ; 0,0129] | [-0,0815 ; 0,0246] | -0,034 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 0 | 0,52 [0,51 ; 0,53] | 0,004 [0,0008 ; 0,0068] | [0,0004 ; 0,0084] | 0 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0 | 0,501 [0,484 ; 0,517] | -0,002 [-0,0087 ; 0,002] | [-0,0107 ; 0,0037] | -0,002 | non |

## Girolle

Observations utilisables : 86 (test), 134 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 8,07 - 13,2 - 18,55 - 21,63 | 0,576 [0,521 ; 0,624] | 0,01 [-0,0183 ; 0,0377] | [-0,0294 ; 0,0471] | 0,011 | non |
| Humidité relative de l'air (moyenne 3 j) | 53,68 - 71 - 83,24 - 89,43 | 0,539 [0,49 ; 0,59] | -0,021 [-0,0654 ; 0,0258] | [-0,0785 ; 0,0391] | -0,005 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,15 - 0,29 - 0,64 - 1,36 | 0,571 [0,524 ; 0,621] | 0,01 [-0,026 ; 0,0473] | [-0,0423 ; 0,0586] | -0,004 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 0 | 0,517 [0,509 ; 0,527] | 0,001 [0 ; 0,0014] | [0 ; 0,0019] | 0,001 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0 | 0,51 [0,504 ; 0,518] | 0 [0,0001 ; 0,001] | [0 ; 0,0013] | 0,001 | non |

## Morille

Observations utilisables : 31 (test), 83 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 4,44 - 8,37 - 11,56 - 13,52 | 0,58 [0,484 ; 0,683] | 0,026 [-0,0299 ; 0,0796] | [-0,0481 ; 0,0983] | 0,025 | non |
| Humidité relative de l'air (moyenne 3 j) | 57,38 - 65,72 - 77,02 - 84,08 | 0,58 [0,481 ; 0,679] | 0,041 [-0,0492 ; 0,1305] | [-0,0806 ; 0,1575] | 0,035 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,18 - 0,27 - 0,5 - 0,74 | 0,456 [0,363 ; 0,554] | -0,017 [-0,0948 ; 0,0622] | [-0,1149 ; 0,089] | -0,003 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 3,01 | 0,507 [0,452 ; 0,558] | -0,007 [-0,0521 ; 0,0222] | [-0,068 ; 0,0264] | -0,014 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0,05 | 0,395 [0,305 ; 0,479] | -0,046 [-0,1016 ; -0,0005] | [-0,1236 ; 0,0112] | -0,009 | non |

## Limites

- Réanalyse ERA5/ERA5-Land, pas les prévisions utilisées par l'appli ; la température du sol vient d'un modèle, pas d'une mesure en forêt.
- Le modèle de base est la variante « pluie » en terrain neutre (voir `research/benchmark-meteo.md`).
- La forme de chaque facteur est estimée sur les observations de l'espèce : une plage « favorable » reflète où et quand les gens ont observé, pas seulement la biologie.
- Neige : la plupart des observations n'ont aucune neige ; le facteur est alors presque dégénéré (tout ce qui n'est pas zéro est pénalisé).
- Un gain inférieur à 0,01 d'AUC n'a pas d'intérêt pratique, même si son intervalle exclut 0 (c'est le cas de la neige du cèpe, dont le facteur est dégénéré).
- Quinze essais sont faits : un gain isolé est un indice, pas une preuve. L'absence de qualification ne prouve pas qu'une couche est inutile (puissance limitée, surtout pour la morille).

# Couches candidates : apportent-elles quelque chose au modèle météo ?

Généré par `tools/benchmark_candidats.js` le 2026-12-02. Aucun réseau : `research/meteo-candidats.json.gz` (archive Open-Meteo, collectée par workflow).

**Méthode.** Pour chaque espèce et chaque variable, la forme du facteur (trapèze p5-p25-p75-p95, plancher 0,05) est ajustée sur les observations de l'espèce **d'avant 2024 uniquement** ; elle est jugée sur 2024+. Gain = AUC(modèle × facteur) − AUC(modèle seul), mêmes observations. Une couche n'est **qualifiée** que si l'intervalle à 99 % du gain est entièrement > 0 sur 2024+ et que le gain avant 2024 (en échantillon : simple contrôle de cohérence) est positif. Même une couche qualifiée n'entre pas dans le score sans décision séparée.

**Déjà connu pour la morille** (test antérieur, `research/soiltemp-morille.txt` sur `calibrage-meteo`) : le trapèze du modèle appliqué à la température du sol donnait une AUC de 0,493 [0,439 ; 0,550], verdict « non soutenue » ; le décalage de -3 °C qui donnait 0,592 avait été repéré sur ces mêmes observations.

0 couche(s) qualifiée(s) sur 15 essais (espèce × variable). Avec un intervalle à 99 %, environ 0,15 qualification serait due au hasard.

## Cèpe de Bordeaux

Observations utilisables : 132 (test), 281 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 6,91 - 10,6 - 15,21 - 19,18 | 0,564 [0,529 ; 0,601] | 0,014 [-0,0109 ; 0,0404] | [-0,0185 ; 0,0498] | 0,008 | non |
| Humidité relative de l'air (moyenne 3 j) | 62,25 - 74,56 - 86,6 - 90,44 | 0,512 [0,462 ; 0,56] | -0,004 [-0,053 ; 0,0429] | [-0,0681 ; 0,057] | -0,017 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,1 - 0,2 - 0,48 - 0,91 | 0,506 [0,463 ; 0,55] | -0,018 [-0,0595 ; 0,0176] | [-0,0732 ; 0,0301] | -0,029 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 0 | 0,522 [0,511 ; 0,533] | 0,004 [0,001 ; 0,0067] | [0,0006 ; 0,0074] | 0 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0 | 0,503 [0,485 ; 0,517] | -0,002 [-0,0082 ; 0,0022] | [-0,0127 ; 0,0028] | -0,002 | non |

## Girolle

Observations utilisables : 93 (test), 143 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 7,87 - 12,83 - 18,54 - 21,56 | 0,565 [0,509 ; 0,615] | 0,01 [-0,0184 ; 0,0374] | [-0,0294 ; 0,0473] | 0,011 | non |
| Humidité relative de l'air (moyenne 3 j) | 54,22 - 70,22 - 83,22 - 89,21 | 0,535 [0,488 ; 0,582] | -0,017 [-0,0599 ; 0,026] | [-0,082 ; 0,0344] | -0,004 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,15 - 0,29 - 0,65 - 1,32 | 0,572 [0,524 ; 0,62] | 0,015 [-0,0213 ; 0,0503] | [-0,0315 ; 0,0603] | 0,003 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 0 | 0,517 [0,508 ; 0,526] | 0,001 [0,0001 ; 0,0014] | [0 ; 0,0019] | 0,001 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0 | 0,51 [0,504 ; 0,518] | 0,001 [0,0001 ; 0,0013] | [0 ; 0,0015] | 0,001 | non |

## Morille

Observations utilisables : 35 (test), 96 (avant 2024).

| Variable | Plage favorable p5-p25-p75-p95 | AUC du facteur seul (test) | Gain sur le modèle (test) [IC 95 %] | IC 99 % | Gain avant 2024 | Qualifiée |
|---|---|---|---|---|---|---|
| Température du sol 0-7 cm (moyenne 7 j) | 4,33 - 8,22 - 11,81 - 14,15 | 0,569 [0,483 ; 0,655] | 0,024 [-0,0221 ; 0,0665] | [-0,0354 ; 0,08] | 0,023 | non |
| Humidité relative de l'air (moyenne 3 j) | 58,86 - 65,88 - 77,02 - 84,52 | 0,559 [0,462 ; 0,655] | 0,023 [-0,0561 ; 0,1031] | [-0,0968 ; 0,1333] | 0,04 | non |
| Déficit de pression de vapeur (moyenne 3 j) | 0,17 - 0,27 - 0,5 - 0,75 | 0,46 [0,373 ; 0,543] | -0,016 [-0,0834 ; 0,0467] | [-0,1113 ; 0,0638] | -0,003 | non |
| Chute de neige (somme 7 j) | 0 - 0 - 0 - 3,31 | 0,482 [0,411 ; 0,543] | -0,022 [-0,0772 ; 0,017] | [-0,0889 ; 0,0247] | -0,013 | non |
| Hauteur de neige (maximum 7 j) | 0 - 0 - 0 - 0,06 | 0,395 [0,318 ; 0,469] | -0,042 [-0,0962 ; 0,0018] | [-0,1144 ; 0,0082] | -0,009 | non |

## Limites

- Réanalyse ERA5/ERA5-Land, pas les prévisions utilisées par l'appli ; la température du sol vient d'un modèle, pas d'une mesure en forêt.
- Le modèle de base est la variante « pluie » en terrain neutre (voir `research/benchmark-meteo.md`).
- La forme de chaque facteur est estimée sur les observations de l'espèce : une plage « favorable » reflète où et quand les gens ont observé, pas seulement la biologie.
- Neige : la plupart des observations n'ont aucune neige ; le facteur est alors presque dégénéré (tout ce qui n'est pas zéro est pénalisé).
- Un gain inférieur à 0,01 d'AUC n'a pas d'intérêt pratique, même si son intervalle exclut 0 (c'est le cas de la neige du cèpe, dont le facteur est dégénéré).
- Quinze essais sont faits : un gain isolé est un indice, pas une preuve. L'absence de qualification ne prouve pas qu'une couche est inutile (puissance limitée, surtout pour la morille).

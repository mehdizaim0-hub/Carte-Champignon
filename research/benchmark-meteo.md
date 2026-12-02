# Test hors échantillon de la logique météo (GBIF)

Généré par `tools/benchmark_meteo.js` le 2026-12-01. Aucun réseau : données de `research/meteo-obs.json.gz` et `research/meteo-cache.json.gz`.

**Lecture.** AUC = probabilité qu'une observation de l'espèce ait un score plus élevé qu'une observation témoin (autres champignons du même mois, pondérés par mois). 0,5 = aucun signal. Intervalles à 95 % par rééchantillonnage des mailles. Test : observations de 2024 et après ; contrôle : avant 2024. L'écart est « modèle moins référence » ; **supérieur / inférieur** seulement si l'intervalle exclut 0 ; sinon **pas de preuve** (jamais « prouvé inutile ») ou **puissance insuffisante** si l'intervalle dépasse 0,2 de large.

## Lecture d'ensemble

18 comparaisons ont été faites : avec un seuil de 95 %, environ 0,9 sortiraient « significatives » par pur hasard. Observé : 4. Un résultat n'est solide que s'il tient à 99 % **et** se retrouve sur l'autre période.

- Cèpe de Bordeaux, test, modèle supérieur à « pluie 14 j sans décalage » (écart 0,069) : tient à 99 % ; non confirmé sur l'autre période.
- Cèpe de Bordeaux, contrôle, modèle supérieur à « température seule » (écart 0,033) : ne tient pas à 99 % ; non confirmé sur l'autre période.
- Morille, test, modèle inférieur à « pluie décalée seule » (écart -0,183) : ne tient pas à 99 % ; non confirmé sur l'autre période.
- Morille, test, modèle inférieur à « pluie 14 j sans décalage » (écart -0,17) : ne tient pas à 99 % ; non confirmé sur l'autre période.

## Cèpe de Bordeaux

Observations utilisables : 132 (test) et 281 (contrôle) ; témoins : 1620 et 1934.

**Test (2024+)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,547 [0,502 ; 0,596] | — | — |
| Pluie décalée seule | 0,522 [0,47 ; 0,582] | 0,025 [-0,0179 ; 0,0672] | pas de preuve |
| Pluie 14 j sans décalage | 0,478 [0,43 ; 0,528] | 0,069 [0,0193 ; 0,1296] | supérieur |
| Température seule | 0,555 [0,517 ; 0,588] | -0,008 [-0,0474 ; 0,0345] | pas de preuve |

**Contrôle (avant 2024)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,559 [0,525 ; 0,597] | — | — |
| Pluie décalée seule | 0,577 [0,532 ; 0,609] | -0,017 [-0,0586 ; 0,0265] | pas de preuve |
| Pluie 14 j sans décalage | 0,558 [0,519 ; 0,59] | 0,001 [-0,0413 ; 0,0474] | pas de preuve |
| Température seule | 0,527 [0,49 ; 0,569] | 0,033 [0,0025 ; 0,0634] | supérieur |

## Girolle

Observations utilisables : 93 (test) et 143 (contrôle) ; témoins : 1620 et 1934.

**Test (2024+)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,584 [0,528 ; 0,633] | — | — |
| Pluie décalée seule | 0,619 [0,564 ; 0,667] | -0,035 [-0,092 ; 0,0246] | pas de preuve |
| Pluie 14 j sans décalage | 0,612 [0,552 ; 0,661] | -0,028 [-0,0941 ; 0,0353] | pas de preuve |
| Température seule | 0,557 [0,509 ; 0,601] | 0,027 [-0,0115 ; 0,0574] | pas de preuve |

**Contrôle (avant 2024)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,544 [0,497 ; 0,602] | — | — |
| Pluie décalée seule | 0,568 [0,498 ; 0,632] | -0,024 [-0,0827 ; 0,0308] | pas de preuve |
| Pluie 14 j sans décalage | 0,571 [0,501 ; 0,639] | -0,027 [-0,0828 ; 0,0253] | pas de preuve |
| Température seule | 0,546 [0,495 ; 0,596] | -0,002 [-0,0612 ; 0,052] | pas de preuve |

## Morille

Observations utilisables : 35 (test) et 96 (contrôle) ; témoins : 1620 et 1934.

**Test (2024+)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,571 [0,479 ; 0,666] | — | — |
| Pluie décalée seule | 0,753 [0,66 ; 0,837] | -0,183 [-0,3284 ; -0,0353] | inférieur |
| Pluie 14 j sans décalage | 0,741 [0,646 ; 0,825] | -0,17 [-0,3177 ; -0,0127] | inférieur |
| Température seule | 0,538 [0,449 ; 0,617] | 0,033 [-0,0516 ; 0,1197] | pas de preuve |

**Contrôle (avant 2024)**

| Score | AUC [IC 95 %] | Écart modèle − score [IC 95 %] | Verdict |
|---|---|---|---|
| Modèle météo complet | 0,603 [0,526 ; 0,68] | — | — |
| Pluie décalée seule | 0,585 [0,499 ; 0,68] | 0,018 [-0,0574 ; 0,0873] | pas de preuve |
| Pluie 14 j sans décalage | 0,573 [0,488 ; 0,671] | 0,03 [-0,0447 ; 0,0978] | pas de preuve |
| Température seule | 0,585 [0,52 ; 0,645] | 0,018 [-0,0423 ; 0,0799] | pas de preuve |

## Limites

- Variante « pluie » du modèle : le cache historique ne contient pas l'humidité du sol que l'appli utilise quand elle l'a.
- Terrain neutre : sol, forêt, altitude et saison valent 1 (ils ont été calibrés sur GBIF et ne peuvent pas être testés honnêtement sur les mêmes observations).
- La météo vient de la réanalyse ERA5, pas des prévisions utilisées par l'appli.
- Une date d'observation n'est pas une date de sortie ; il n'y a pas de vraies absences ; les observateurs se concentrent près des villes et des routes.
- Le témoin (autres champignons du même mois) retire l'essentiel du biais « on sort quand il fait beau », pas tout.
- Plusieurs comparaisons sont faites : un intervalle à 95 % qui exclut 0 peut arriver par hasard. Un résultat isolé est un indice, pas une preuve.
- La morille a peu d'observations sur la période de test : les intervalles y sont larges.

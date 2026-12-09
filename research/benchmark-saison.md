# Test de la saison du modèle (GBIF)

Généré par `tools/benchmark_saison.js` le 2026-12-09. Aucun réseau : `research/meteo-obs*.json.gz`, `research/meteo-cache.json.gz`, `research/gbif-effort-mensuel.json`.

**Question.** La saison entre dans `score()` en facteur linéaire (plancher 0,05) alors que l'habitat est élevé à la puissance 0,7 et la météo à 0,9 : un mois à 0,2 divise le score par 5. Son poids mensuel est la part d'observations GBIF du mois (biologie **et** effort des observateurs), lue comme la valeur au 1er du mois puis interpolée (courbe décalée d'un demi-mois). Cette forme est-elle la meilleure ?

**Méthode.** Observations de 2024-2025 (non utilisées pour ajuster les formes « corrigées de l'effort », ajustées sur 2005-2023). Mesure : AUC de météo × saison contre un témoin pondéré par l'effort réel de **tous** les champignons en 2024-2025 (donc : « parmi les observations de champignons faites ce mois-là, laquelle est de cette espèce ? »). Intervalles à 95 % par rééchantillonnage des mailles. **Limite** : les poids actuels des 7 nouvelles espèces ont été calculés sur toutes les années, test compris, ce qui avantage la forme actuelle.

## Résultat d'ensemble (moyenne des écarts d'AUC par rapport à la forme actuelle)

| Forme | 10 espèces [IC 95 %] | 7 nouvelles | 3 anciennes |
|---|---|---|---|
| Sans saison | -0,1032 [-0,1206 ; -0,0858] | -0,0969 [-0,1188 ; -0,075] | -0,1179 [-0,1451 ; -0,0907] |
| Actuelle adoucie (racine carrée) | -0,0055 [-0,0102 ; -0,0007] | -0,005 [-0,0113 ; 0,0013] | -0,0065 [-0,0122 ; -0,0008] |
| Centrée sur le milieu du mois | 0,0114 [0,0016 ; 0,0212] | 0,0192 [0,0059 ; 0,0325] | -0,0068 [-0,017 ; 0,0035] |
| Corrigée de l'effort, centrée | 0,013 [-0,0005 ; 0,0264] | 0,02 [0,0014 ; 0,0385] | -0,0034 [-0,0152 ; 0,0083] |
| Corrigée de l'effort, centrée, adoucie | 0,0027 [-0,0111 ; 0,0164] | 0,0081 [-0,0109 ; 0,0271] | -0,0101 [-0,022 ; 0,0018] |

## Par espèce (AUC de la forme, puis écart avec la forme actuelle)

### Cèpe de Bordeaux

Observations de test : 132 ; témoins : 2088.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,666 [0,636 ; 0,702] | -0,135 [-0,1682 ; -0,1047] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,802 [0,769 ; 0,834] | — | — |
| Actuelle adoucie (racine carrée) | 0,788 [0,758 ; 0,821] | -0,0131 [-0,0224 ; -0,0043] | inférieur |
| Centrée sur le milieu du mois | 0,781 [0,754 ; 0,805] | -0,0208 [-0,0385 ; -0,0029] | inférieur |
| Corrigée de l'effort, centrée | 0,769 [0,743 ; 0,792] | -0,0327 [-0,0593 ; -0,007] | inférieur |
| Corrigée de l'effort, centrée, adoucie | 0,759 [0,733 ; 0,785] | -0,0421 [-0,0689 ; -0,0166] | inférieur |

### Girolle

Observations de test : 92 ; témoins : 2088.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,7 [0,656 ; 0,742] | -0,0111 [-0,0413 ; 0,0199] | pas de preuve |
| Actuelle (poids au 1er du mois, linéaire) | 0,711 [0,671 ; 0,748] | — | — |
| Actuelle adoucie (racine carrée) | 0,713 [0,673 ; 0,75] | 0,0019 [-0,0074 ; 0,0109] | pas de preuve |
| Centrée sur le milieu du mois | 0,702 [0,667 ; 0,734] | -0,0091 [-0,0293 ; 0,0114] | pas de preuve |
| Corrigée de l'effort, centrée | 0,73 [0,693 ; 0,767] | 0,0189 [-0,0042 ; 0,0381] | pas de preuve |
| Corrigée de l'effort, centrée, adoucie | 0,728 [0,691 ; 0,765] | 0,0177 [-0,0033 ; 0,0364] | pas de preuve |

### Morille

Observations de test : 35 ; témoins : 2088.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,665 [0,582 ; 0,742] | -0,2076 [-0,276 ; -0,1384] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,873 [0,786 ; 0,926] | — | — |
| Actuelle adoucie (racine carrée) | 0,864 [0,78 ; 0,919] | -0,0084 [-0,0215 ; 0,0011] | pas de preuve |
| Centrée sur le milieu du mois | 0,882 [0,8 ; 0,936] | 0,0096 [-0,0043 ; 0,0247] | pas de preuve |
| Corrigée de l'effort, centrée | 0,876 [0,793 ; 0,93] | 0,0035 [-0,0072 ; 0,0145] | pas de preuve |
| Corrigée de l'effort, centrée, adoucie | 0,867 [0,784 ; 0,922] | -0,0058 [-0,0201 ; 0,0081] | pas de preuve |

### Polypore soufré

Observations de test : 425 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,69 [0,669 ; 0,712] | -0,092 [-0,1113 ; -0,0732] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,782 [0,767 ; 0,799] | — | — |
| Actuelle adoucie (racine carrée) | 0,775 [0,759 ; 0,793] | -0,0072 [-0,0113 ; -0,0033] | inférieur |
| Centrée sur le milieu du mois | 0,761 [0,744 ; 0,779] | -0,021 [-0,0311 ; -0,0107] | inférieur |
| Corrigée de l'effort, centrée | 0,763 [0,746 ; 0,781] | -0,0192 [-0,03 ; -0,0091] | inférieur |
| Corrigée de l'effort, centrée, adoucie | 0,755 [0,736 ; 0,775] | -0,0276 [-0,0385 ; -0,0164] | inférieur |

### Oreille de Judas

Observations de test : 369 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,559 [0,533 ; 0,589] | -0,09 [-0,1099 ; -0,0685] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,649 [0,623 ; 0,676] | — | — |
| Actuelle adoucie (racine carrée) | 0,631 [0,607 ; 0,656] | -0,0181 [-0,0247 ; -0,0111] | inférieur |
| Centrée sur le milieu du mois | 0,669 [0,644 ; 0,698] | 0,0198 [0,0101 ; 0,0304] | supérieur |
| Corrigée de l'effort, centrée | 0,667 [0,644 ; 0,695] | 0,018 [0,0019 ; 0,0362] | supérieur |
| Corrigée de l'effort, centrée, adoucie | 0,647 [0,621 ; 0,675] | -0,0027 [-0,0176 ; 0,0148] | pas de preuve |

### Sparassis crépu

Observations de test : 47 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,599 [0,515 ; 0,671] | -0,1412 [-0,1986 ; -0,0836] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,741 [0,68 ; 0,792] | — | — |
| Actuelle adoucie (racine carrée) | 0,728 [0,665 ; 0,784] | -0,0127 [-0,0281 ; 0,0001] | pas de preuve |
| Centrée sur le milieu du mois | 0,725 [0,653 ; 0,783] | -0,0158 [-0,0486 ; 0,0187] | pas de preuve |
| Corrigée de l'effort, centrée | 0,72 [0,646 ; 0,784] | -0,0205 [-0,0503 ; 0,0155] | pas de preuve |
| Corrigée de l'effort, centrée, adoucie | 0,708 [0,63 ; 0,776] | -0,033 [-0,067 ; 0,0081] | pas de preuve |

### Cèpe bronzé

Observations de test : 29 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,785 [0,708 ; 0,857] | -0,0105 [-0,0723 ; 0,047] | pas de preuve |
| Actuelle (poids au 1er du mois, linéaire) | 0,795 [0,753 ; 0,838] | — | — |
| Actuelle adoucie (racine carrée) | 0,8 [0,752 ; 0,848] | 0,0051 [-0,0122 ; 0,0203] | pas de preuve |
| Centrée sur le milieu du mois | 0,797 [0,754 ; 0,84] | 0,0022 [-0,0343 ; 0,0378] | pas de preuve |
| Corrigée de l'effort, centrée | 0,795 [0,743 ; 0,847] | -0,0003 [-0,0577 ; 0,0501] | pas de preuve |
| Corrigée de l'effort, centrée, adoucie | 0,806 [0,749 ; 0,859] | 0,011 [-0,0381 ; 0,058] | pas de preuve |

### Bolet rude

Observations de test : 41 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,625 [0,535 ; 0,718] | -0,143 [-0,1935 ; -0,0964] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,768 [0,684 ; 0,858] | — | — |
| Actuelle adoucie (racine carrée) | 0,765 [0,682 ; 0,85] | -0,003 [-0,0189 ; 0,0111] | pas de preuve |
| Centrée sur le milieu du mois | 0,779 [0,722 ; 0,84] | 0,0107 [-0,0333 ; 0,0477] | pas de preuve |
| Corrigée de l'effort, centrée | 0,778 [0,702 ; 0,853] | 0,0097 [-0,0177 ; 0,0356] | pas de preuve |
| Corrigée de l'effort, centrée, adoucie | 0,767 [0,686 ; 0,845] | -0,0013 [-0,0289 ; 0,0248] | pas de preuve |

### Hygrophore des prés

Observations de test : 43 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,551 [0,497 ; 0,595] | -0,0973 [-0,2371 ; -0,0082] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,648 [0,57 ; 0,757] | — | — |
| Actuelle adoucie (racine carrée) | 0,654 [0,594 ; 0,734] | 0,0059 [-0,0367 ; 0,0319] | pas de preuve |
| Centrée sur le milieu du mois | 0,758 [0,7 ; 0,818] | 0,11 [0,0335 ; 0,1643] | supérieur |
| Corrigée de l'effort, centrée | 0,774 [0,706 ; 0,838] | 0,1264 [-0,0038 ; 0,2122] | puissance insuffisante |
| Corrigée de l'effort, centrée, adoucie | 0,748 [0,679 ; 0,808] | 0,0999 [-0,0411 ; 0,1845] | puissance insuffisante |

### Coprin chevelu

Observations de test : 411 ; témoins : 2448.

| Forme | AUC [IC 95 %] | Écart vs actuelle [IC 95 %] | Verdict |
|---|---|---|---|
| Sans saison | 0,628 [0,601 ; 0,654] | -0,1042 [-0,1238 ; -0,0832] | inférieur |
| Actuelle (poids au 1er du mois, linéaire) | 0,732 [0,71 ; 0,754] | — | — |
| Actuelle adoucie (racine carrée) | 0,727 [0,703 ; 0,749] | -0,005 [-0,0103 ; 0,001] | pas de preuve |
| Centrée sur le milieu du mois | 0,761 [0,738 ; 0,781] | 0,0284 [0,0194 ; 0,0384] | supérieur |
| Corrigée de l'effort, centrée | 0,758 [0,734 ; 0,779] | 0,0258 [0,0153 ; 0,0373] | supérieur |
| Corrigée de l'effort, centrée, adoucie | 0,743 [0,719 ; 0,766] | 0,0104 [-0,0007 ; 0,0221] | pas de preuve |

## La météo discrimine-t-elle encore dans les mois jugés faibles ?

AUC de la météo seule (modèle neutre) contre le témoin du même mois, toutes années, selon le poids de saison actuel à la date de l'observation.

| Espèce | Saison < 0,25 | 0,25 à 0,5 | ≥ 0,5 |
|---|---|---|---|
| Cèpe de Bordeaux | 0,577 [0,524 ; 0,626] (n = 84) | 0,583 [0,517 ; 0,648] (n = 94) | 0,577 [0,54 ; 0,612] (n = 235) |
| Girolle | 0,449 [0,344 ; 0,576] (n = 26) | 0,654 [0,57 ; 0,734] (n = 33) | 0,559 [0,513 ; 0,614] (n = 177) |
| Morille | _13 obs : trop peu d'observations_ | 0,668 [0,58 ; 0,758] (n = 30) | 0,551 [0,481 ; 0,624] (n = 88) |
| Polypore soufré | 0,514 [0,467 ; 0,565] (n = 93) | 0,57 [0,529 ; 0,604] (n = 294) | 0,519 [0,487 ; 0,547] (n = 492) |
| Oreille de Judas | 0,38 [0,303 ; 0,457] (n = 52) | 0,49 [0,421 ; 0,575] (n = 53) | 0,564 [0,538 ; 0,585] (n = 636) |
| Sparassis crépu | 0,481 [0,383 ; 0,594] (n = 27) | 0,558 [0,485 ; 0,63] (n = 54) | 0,504 [0,446 ; 0,562] (n = 101) |
| Cèpe bronzé | _13 obs : trop peu d'observations_ | 0,743 [0,667 ; 0,808] (n = 36) | 0,712 [0,624 ; 0,789] (n = 40) |
| Bolet rude | _17 obs : trop peu d'observations_ | 0,562 [0,452 ; 0,661] (n = 22) | 0,554 [0,493 ; 0,615] (n = 73) |
| Hygrophore des prés | 0,549 [0,479 ; 0,612] (n = 21) | _5 obs : trop peu d'observations_ | 0,45 [0,38 ; 0,543] (n = 53) |
| Coprin chevelu | 0,561 [0,517 ; 0,599] (n = 198) | 0,571 [0,536 ; 0,608] (n = 251) | 0,487 [0,457 ; 0,516] (n = 633) |

## Limites

- Le témoin (autres champignons) n'est pas une absence : la mesure dit comment le score classe les observations de l'espèce parmi celles des autres champignons, pas la probabilité de trouver.
- Le test sur « effort réel » favorise par construction une saison relative aux autres champignons ; il ne dit pas si un mois est biologiquement favorable en soi.
- Petits échantillons de test (cèpe bronzé, bolet rude, hygrophore, sparassis, morille) : intervalles larges.
- Variante « pluie » en terrain neutre (voir `research/benchmark-meteo.md`) ; météo ERA5, pas les prévisions.
- Comparaisons multiples : 5 formes x 10 espèces ; seul un écart dont l'intervalle exclut 0 de façon cohérente dans plusieurs espèces compte comme un indice.
- Aucune modification de `score()` à la suite de ce test : un changement de forme est une décision séparée.

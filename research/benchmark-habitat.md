# Test de l'habitat du modèle (GBIF)

Généré par `tools/benchmark_habitat.js` le 2026-12-11. Aucun réseau : `research/habitat-obs.json.gz` (attributs de chaque observation, `tools/habitat_attributs.py`).

**Question.** Le facteur habitat de `score()` (sol × altitude × forêt^0,7, nul en agglomération) classe-t-il les observations d'une espèce devant celles des autres champignons (témoin pondéré par mois) ? Mieux qu'une règle sans paramètre « forêt oui / non » (1 en forêt, 0,03 sinon, 0 en agglomération) ?

**Circularité.** Les paramètres d'habitat des 7 nouvelles espèces viennent de ces mêmes observations (règles R2 à R5). Pour elles, la mesure fiable est la **validation croisée spatiale** : paramètres redérivés sans une région (5 plis de tuiles de 2 degrés), testés dans cette région. Pour le cèpe, la girolle et la morille (paramètres de la littérature), le test est direct.

## Écart moyen d'AUC avec « forêt oui / non »

| Mesure | Écart moyen [IC 95 %] |
|---|---|
| Habitat actuel, 10 espèces (en échantillon pour les 7 nouvelles) | 0,0383 [0,0262 ; 0,0504] |
| Habitat actuel, 3 espèces aux paramètres de la littérature | 0,0315 [0,0137 ; 0,0493] |
| Habitat actuel, 7 nouvelles espèces, en échantillon | 0,0412 [0,0256 ; 0,0568] |
| **Habitat redérivé hors région (validation croisée), 7 nouvelles espèces** | **0,0442 [0,0275 ; 0,0609]** |

## Par espèce

| Espèce | n | Habitat | Forêt seule | Altitude seule | Sol seul | Forêt oui/non | Écart habitat − oui/non [IC 95 %] | Verdict |
|---|---|---|---|---|---|---|---|---|
| Cèpe de Bordeaux | 413 | 0,618 [0,586 ; 0,652] | 0,627 [0,597 ; 0,657] | 0,505 [0,47 ; 0,543] | 0,614 [0,587 ; 0,641] | 0,599 [0,575 ; 0,621] | 0,0193 [-0,0061 ; 0,0431] | pas de preuve |
| Girolle | 236 | 0,666 [0,62 ; 0,712] | 0,659 [0,613 ; 0,699] | 0,614 [0,577 ; 0,646] | 0,567 [0,507 ; 0,628] | 0,608 [0,581 ; 0,632] | 0,0578 [0,0252 ; 0,0898] | supérieur |
| Morille | 131 | 0,539 [0,48 ; 0,598] | 0,506 [0,442 ; 0,568] | 0,479 [0,433 ; 0,53] | 0,604 [0,537 ; 0,667] | 0,521 [0,466 ; 0,572] | 0,0174 [-0,017 ; 0,052] | pas de preuve |
| Polypore soufré | 879 | 0,483 [0,443 ; 0,527] | 0,467 [0,435 ; 0,504] | 0,578 [0,561 ; 0,599] | 0,5 [0,494 ; 0,505] | 0,428 [0,395 ; 0,463] | 0,055 [0,0402 ; 0,0734] | supérieur |
| Oreille de Judas | 741 | 0,476 [0,443 ; 0,514] | 0,466 [0,438 ; 0,497] | 0,55 [0,535 ; 0,567] | 0,514 [0,506 ; 0,522] | 0,443 [0,415 ; 0,473] | 0,0333 [0,02 ; 0,0497] | supérieur |
| Sparassis crépu | 182 | 0,689 [0,642 ; 0,737] | 0,687 [0,64 ; 0,732] | 0,497 [0,478 ; 0,516] | 0,513 [0,508 ; 0,52] | 0,61 [0,575 ; 0,642] | 0,0796 [0,0455 ; 0,1147] | supérieur |
| Cèpe bronzé | 89 | 0,65 [0,58 ; 0,721] | 0,63 [0,567 ; 0,702] | 0,606 [0,58 ; 0,632] | 0,497 [0,475 ; 0,513] | 0,542 [0,487 ; 0,599] | 0,1082 [0,0744 ; 0,1431] | supérieur |
| Bolet rude | 112 | 0,578 [0,523 ; 0,633] | 0,561 [0,509 ; 0,613] | 0,526 [0,508 ; 0,542] | 0,502 [0,479 ; 0,52] | 0,567 [0,522 ; 0,611] | 0,0108 [-0,0212 ; 0,0462] | pas de preuve |
| Hygrophore des prés | 79 | 0,385 [0,303 ; 0,512] | 0,501 [0,372 ; 0,607] | 0,47 [0,419 ; 0,5] | 0,511 [0,441 ; 0,562] | 0,461 [0,355 ; 0,602] | -0,0758 [-0,1523 ; 0,0103] | pas de preuve |
| Coprin chevelu | 1081 | 0,47 [0,441 ; 0,5] | 0,596 [0,572 ; 0,62] | 0,498 [0,49 ; 0,506] | 0,474 [0,457 ; 0,488] | 0,393 [0,371 ; 0,413] | 0,0772 [0,0445 ; 0,1153] | supérieur |

## Règle « agglomération = score nul »

Part des observations situées en agglomération (selon `urbain.json`), où l'appli met l'habitat à zéro, et AUC de l'habitat si ces points étaient traités comme un milieu non forestier ordinaire.

| Espèce | Observations en agglomération | Témoin | AUC actuel | AUC sans la règle | Écart [IC 95 %] | Verdict |
|---|---|---|---|---|---|---|
| Cèpe de Bordeaux | 5,8 % | 17,2 % | 0,618 | 0,609 | -0,0091 [-0,019 ; 0,0016] | pas de preuve |
| Girolle | 5,5 % | 17,2 % | 0,666 | 0,67 | 0,0039 [-0,0044 ; 0,0131] | pas de preuve |
| Morille | 20,6 % | 17,2 % | 0,539 | 0,545 | 0,0062 [-0,0249 ; 0,0416] | pas de preuve |
| Polypore soufré | 27,5 % | 18,4 % | 0,483 | 0,557 | 0,0738 [0,0359 ; 0,1117] | supérieur |
| Oreille de Judas | 31,4 % | 18,4 % | 0,476 | 0,546 | 0,0703 [0,0393 ; 0,0978] | supérieur |
| Sparassis crépu | 6 % | 18,4 % | 0,689 | 0,686 | -0,0037 [-0,0173 ; 0,0123] | pas de preuve |
| Cèpe bronzé | 13,5 % | 18,4 % | 0,65 | 0,681 | 0,0314 [-0,0122 ; 0,0858] | pas de preuve |
| Bolet rude | 8,9 % | 18,4 % | 0,578 | 0,575 | -0,0025 [-0,0186 ; 0,0154] | pas de preuve |
| Hygrophore des prés | 30,4 % | 18,4 % | 0,385 | 0,428 | 0,0429 [-0,1269 ; 0,1891] | puissance insuffisante |
| Coprin chevelu | 29,7 % | 18,4 % | 0,47 | 0,572 | 0,1014 [0,0701 ; 0,1302] | supérieur |

**Lecture.** Le calcul de la ligne « actuel » met bien ces points à zéro. Supprimer la règle améliorerait la carte pour les espèces qui poussent en ville, mais **c'est aussi une règle de prudence** (pollution, métaux lourds dans le coprin chevelu, cueillette sur domaine public) : un changement est une décision séparée.


## Validation croisée spatiale (7 nouvelles espèces)

| Espèce | n | AUC hors région [IC 95 %] | AUC en échantillon | AUC forêt oui/non | Écart hors région − oui/non [IC 95 %] | Verdict | Optimisme (en échantillon − hors région) |
|---|---|---|---|---|---|---|---|
| Polypore soufré | 879 | 0,494 [0,453 ; 0,538] | 0,483 | 0,428 | 0,0659 [0,0491 ; 0,0879] | supérieur | -0,011 |
| Oreille de Judas | 741 | 0,481 [0,448 ; 0,52] | 0,476 | 0,443 | 0,0379 [0,0225 ; 0,0562] | supérieur | -0,005 |
| Sparassis crépu | 182 | 0,699 [0,65 ; 0,746] | 0,689 | 0,61 | 0,0892 [0,0537 ; 0,1256] | supérieur | -0,01 |
| Cèpe bronzé | 89 | 0,658 [0,586 ; 0,73] | 0,65 | 0,542 | 0,1156 [0,0836 ; 0,1512] | supérieur | -0,008 |
| Bolet rude | 112 | 0,554 [0,5 ; 0,604] | 0,578 | 0,567 | -0,0129 [-0,042 ; 0,0195] | pas de preuve | 0,024 |
| Hygrophore des prés | 79 | 0,398 [0,312 ; 0,536] | 0,385 | 0,461 | -0,063 [-0,1455 ; 0,0381] | pas de preuve | -0,013 |
| Coprin chevelu | 1081 | 0,47 [0,441 ; 0,5] | 0,47 | 0,393 | 0,0767 [0,0437 ; 0,1138] | supérieur | 0 |

## Limites

- Le témoin (autres champignons) n'est pas une absence : on mesure si l'habitat classe les observations de l'espèce devant celles des autres champignons, pas la probabilité de trouver.
- Les observateurs fréquentent forêts, parcs et chemins : l'effort d'observation n'est pas corrigé, il pèse sur forêt, altitude et sol.
- Position GBIF à moins de 1 km (comme le calibrage) : encore grossière pour une pente ou une lisière ; la classe « clairière ou lisière » de l'appli n'est pas reconstruite.
- Altitude des observations : couche fine de relief.json ; l'appli utilise l'altitude de la maille de 17 km selon les cas.
- Les 16 espèces du catalogue sans observations enregistrées ne sont pas testées (il faudrait les collecter).
- Aucune modification de `species.js` à la suite de ce test.

# Habitat et saison des 16 autres espèces

Généré par `tools/benchmark_reste.js` le 2026-12-26. Observations GBIF 2018-2025, témoin : 12787 observations d'autres champignons (celui des deux premiers tests).

**Ce test n'est pas indépendant** : les poids de saison viennent de GBIF, et une partie des paramètres d'habitat y a été ajustée. **La saison est testée seule, sans météo** : ces chiffres ne se comparent pas à ceux de `benchmark-saison.md`.

Habitat contre « forêt oui / non », écart moyen d'AUC : 0,0538 [0,0415 ; 0,0661] (16 espèces).

Saison centrée contre actuelle, écart moyen : 0,0208 [0,0115 ; 0,03] (14 espèces).

## Habitat

| Espèce | n | Habitat | Forêt oui/non | Écart [IC 95 %] | Verdict | En agglomération | Écart sans la règle [IC 95 %] |
|---|---|---|---|---|---|---|---|
| Trompette de la mort | 157 | 0,717 | 0,638 | 0,0789 [0,0522 ; 0,1041] | supérieur | 3,2 % | -0,0074 [-0,0197 ; 0,0045] |
| Pied-de-mouton | 185 | 0,659 | 0,632 | 0,027 [-0,0111 ; 0,065] | pas de preuve | 5,4 % | 0,0056 [-0,0064 ; 0,0201] |
| Lactaire délicieux | 114 | 0,596 | 0,546 | 0,05 [0,0107 ; 0,0855] | supérieur | 15,8 % | 0,0052 [-0,0199 ; 0,0335] |
| Bolet bai | 318 | 0,631 | 0,601 | 0,0296 [-0,0009 ; 0,0597] | pas de preuve | 6,9 % | -0,003 [-0,012 ; 0,0073] |
| Chanterelle en tube | 187 | 0,675 | 0,639 | 0,036 [-0,0026 ; 0,071] | pas de preuve | 5,9 % | -0,001 [-0,0143 ; 0,0163] |
| Coulemelle | 749 | 0,567 | 0,549 | 0,0183 [-0,0007 ; 0,0371] | pas de preuve | 8,5 % | -0,0166 [-0,0312 ; -0,0019] |
| Cèpe d'été | 161 | 0,597 | 0,544 | 0,0533 [0,0267 ; 0,0818] | supérieur | 10,6 % | -0,0029 [-0,0222 ; 0,021] |
| Russule charbonnière | 143 | 0,587 | 0,576 | 0,0113 [-0,0222 ; 0,045] | pas de preuve | 7,7 % | -0,0013 [-0,0211 ; 0,0261] |
| Bolet jaune | 70 | 0,578 | 0,576 | 0,002 [-0,0653 ; 0,0653] | pas de preuve | 8,6 % | -0,0246 [-0,0413 ; -0,0105] |
| Pleurote en huître | 180 | 0,508 | 0,496 | 0,0117 [-0,0192 ; 0,0419] | pas de preuve | 22,2 % | 0,0159 [-0,0137 ; 0,0505] |
| Rosé des prés | 113 | 0,525 | 0,375 | 0,1503 [0,0833 ; 0,2251] | supérieur | 23 % | 0,0577 [0,0009 ; 0,1149] |
| Mousseron de la Saint-Georges | 47 | 0,521 | 0,454 | 0,0664 [-0,0308 ; 0,1513] | pas de preuve | 14,9 % | -0,0222 [-0,0749 ; 0,0362] |
| Marasme des oréades | 232 | 0,525 | 0,402 | 0,1234 [0,0668 ; 0,1774] | supérieur | 24,1 % | 0,086 [0,0308 ; 0,1386] |
| Langue de bœuf | 771 | 0,59 | 0,498 | 0,0918 [0,0692 ; 0,1186] | supérieur | 20 % | 0,0716 [0,0316 ; 0,1169] |
| Vesse de loup perlée | 716 | 0,565 | 0,563 | 0,0017 [-0,0119 ; 0,0154] | pas de preuve | 11,2 % | -0,0044 [-0,0162 ; 0,0105] |
| Vesse de loup géante | 64 | 0,507 | 0,398 | 0,1092 [0,0184 ; 0,2015] | supérieur | 21,9 % | 0,0478 [-0,0297 ; 0,1353] |

## Saison seule (2024-2025)

| Espèce | n | Actuelle [IC 95 %] | Centrée | Écart [IC 95 %] | Verdict |
|---|---|---|---|---|---|
| Trompette de la mort | 86 | 0,725 [0,689 ; 0,758] | 0,802 | 0,0771 [0,0555 ; 0,0982] | supérieur |
| Pied-de-mouton | 58 | 0,62 [0,556 ; 0,675] | 0,711 | 0,0906 [0,0655 ; 0,1134] | supérieur |
| Lactaire délicieux | 31 | 0,736 [0,667 ; 0,795] | 0,797 | 0,0613 [0,019 ; 0,1045] | supérieur |
| Bolet bai | 134 | 0,75 [0,711 ; 0,786] | 0,79 | 0,0399 [0,0154 ; 0,0632] | supérieur |
| Chanterelle en tube | 97 | 0,696 [0,654 ; 0,738] | 0,773 | 0,0775 [0,0544 ; 0,0973] | supérieur |
| Coulemelle | 160 | 0,75 [0,715 ; 0,783] | 0,712 | -0,0382 [-0,0593 ; -0,0157] | inférieur |
| Cèpe d'été | 62 | 0,767 [0,716 ; 0,815] | 0,777 | 0,0091 [-0,021 ; 0,0394] | pas de preuve |
| Russule charbonnière | 28 | 0,787 [0,738 ; 0,836] | 0,748 | -0,0394 [-0,1036 ; 0,0404] | pas de preuve |
| Bolet jaune | 27 | 0,839 [0,778 ; 0,893] | 0,819 | -0,02 [-0,0657 ; 0,0345] | pas de preuve |
| Pleurote en huître | 46 | 0,642 [0,587 ; 0,699] | 0,698 | 0,0557 [0,0201 ; 0,0866] | supérieur |
| Rosé des prés | 12 | échantillon trop petit | — | — | — |
| Mousseron de la Saint-Georges | 20 | 0,928 [0,909 ; 0,945] | 0,927 | -0,0012 [-0,0254 ; 0,0247] | pas de preuve |
| Marasme des oréades | 69 | 0,606 [0,549 ; 0,66] | 0,616 | 0,0093 [-0,0253 ; 0,0434] | pas de preuve |
| Langue de bœuf | 320 | 0,838 [0,825 ; 0,852] | 0,83 | -0,0078 [-0,0212 ; 0,0053] | pas de preuve |
| Vesse de loup perlée | 204 | 0,793 [0,768 ; 0,822] | 0,77 | -0,0233 [-0,0485 ; 0,0002] | pas de preuve |
| Vesse de loup géante | 15 | échantillon trop petit | — | — | — |

Limites : le témoin n'est pas une absence ; effort d'observation non corrigé pour l'habitat ; comparaisons multiples. Aucune modification de `species.js` ni de `score()`.

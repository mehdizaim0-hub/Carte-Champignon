# Design : nouvelles espèces du catalogue (2026-12-03)

Statut : **esquisse validée en principe** par l'utilisateur le 2026-12-03 ; chaque phase sera détaillée avant d'être exécutée.

## Pourquoi
Agrandir la collection après le retrait de l'armillaire couleur de miel (19 espèces). Le groupe d'habitat « bois » ne compte plus que 2 espèces (pleurote, langue de bœuf), contre 12 en forêt et 5 en prairie.

## Espèces retenues (7) et décision
Proposées le 2026-12-03, toutes acceptées par l'utilisateur, puis comptage GBIF (France, observations humaines, position à moins de 1 km, 2010-2026 ; `research/gbif-comptage-candidats.txt`) :

| Espèce | Groupe | Observations ≤ 1 km | Données |
|---|---|---|---|
| Coprin chevelu (*Coprinus comatus*) | prairie | 1 240 | abondantes |
| Polypore soufré (*Laetiporus sulphureus*) | bois | 901 | abondantes |
| Oreille de Judas (*Auricularia auricula-judae*) | bois | 805 | abondantes |
| Sparassis crépu (*Sparassis crispa*) | forêt | 180 | suffisantes |
| Cèpe bronzé (*Boletus aereus*) | forêt | 118 | suffisantes |
| Bolet rude (*Leccinum scabrum*) | forêt | 112 | suffisantes |
| Hygrophore des prés (*Cuphophyllus pratensis*) | prairie | 75 | limite (comme le bolet jaune : 83) |

**Cèpe des pins (*Boletus pinophilus*) : abandonné** (23 observations ≤ 1 km, insuffisant pour calibrer ; beaucoup d'observateurs saisissent « cèpe » sans préciser, ce qui sous-déclare aussi le bronzé). Option écartée : le garder sans calibrage GBIF avec le niveau de preuve « estimé ».
Repères du catalogue : cèpe de Bordeaux 460, bolet jaune 83, pleurote 159, langue de bœuf 758.

## À éviter absolument
- Présenter un paramètre non calibré ou estimé comme étayé (règle de `CLAUDE.md` : niveau de preuve par paramètre).
- Écrire ou laisser entendre qu'une espèce n'a « aucun sosie » ; chaque fiche cite ses sources.
- Écraser le calibrage existant des 19 espèces (`research/gbif-calibration.json`).
- Ajouter les espèces écartées pour sécurité ou parce que le modèle ne les représente pas : tricholome équestre (toxique), pholiote changeante et collybie à pied velouté (sosie mortel : galère marginée), amanite des Césars et amanite rouvelle (sosies mortels), truffe (souterraine, observations non représentatives). Russule verdoyante : seulement avec une fiche très prudente (confusion avec l'amanite phalloïde verte).

## Phases
- **A. Calibrage GBIF des 7 espèces (terminée le 2026-12-03, voir « Résultats de la phase A »)** : variante de `tools/gbif_calib.py` limitée aux nouvelles espèces, sortie dans un fichier séparé (`research/gbif-calibration-nouvelles.json`), lancée par workflow. Le comptage mensuel brut montre un pic d'avril sans sens biologique (lot de données mal daté probable) ; le calibrage doit utiliser le sous-ensemble précis (≤ 1 km) et le vérifier.
- **B. Fiches** : paramètres (pH, sol, forêt, altitude, température, décalage de pluie, saison `gb`), texte d'identification, hôtes, sosies sourcés, niveau de preuve par paramètre ; sources à croiser comme dans `research/sources-recoupees-oct2026.md`.
- **C. Intégration** : `species.js`, `build_gbif.py` et `gbif_calib.py` (listes), tests (19 → 26 espèces), arbres hôtes, photo, documentation.
- **D. Données** : relancer `gbif-obs.yml` pour inclure les nouvelles espèces dans `gbif.json`.
- **E. Validation** : tests, CI sur branche jetable, accord de l'utilisateur avant la fusion dans `main`.

## Limites connues
Observations proches des routes et des villes ; effort d'observation variable ; espèces « bois » et prairie très sensibles à l'humidité du substrat, que le modèle ne mesure pas ; hygrophore des prés à la limite des données.

## Résultats de la phase A (calibrage GBIF, position ≤ 1 km, 2005-2026 ; `research/gbif-calibration-nouvelles.{json,txt}`)
Lancé par `gbif-nouvelles.yml` (variable `CALIB_LISTE=nouvelles` de `tools/gbif_calib.py`, qui n'écrase pas `research/gbif-calibration.json`). **Coprin chevelu** : déjà calibré dans le fichier existant (n = 995), non refait.

| Espèce | n | Mois principaux | Altitude p5 / p50 / p95 | pH p5 / p50 / p95 | Milieu (part des observations) |
|---|---|---|---|---|---|
| Polypore soufré | 918 | août 27 %, sept. 26 %, mai 12 % | 20 / 160 / 940 m | 5,3 / 6,2 / 7,0 | feuillus 57 %, hors forêt 31 %, urbain 24 % |
| Oreille de Judas | 834 | fév. 16 %, janv. 14 %, mars 12 %, avril 11 % | 0 / 120 / 720 m | 5,7 / 6,5 / 7,4 | feuillus 55 %, hors forêt 36 %, urbain 28 % |
| Sparassis crépu | 191 | oct. 41 %, sept. 18 %, nov. 17 % | 20 / 240 / 1 280 m | 5,2 / 5,9 / 6,8 | feuillus 40 %, conifères 32 %, mixte 20 % |
| Cèpe bronzé | 127 | oct. 39 %, août 23 %, sept. 13 % | 40 / 180 / 660 m | 5,3 / 6,1 / 6,8 | feuillus 69 %, conifères 3 % |
| Bolet rude | 126 | oct. 34 %, sept. 24 %, nov. 14 %, juin 14 % | 40 / 200 / 1 260 m | 5,3 / 5,8 / 6,6 | feuillus 49 %, mixte 23 %, conifères 14 % |
| Hygrophore des prés | 80 | nov. 25 %, déc. 22 %, juin 17 %, oct. 17 % | 0 / 100 / 1 080 m | 5,7 / 6,0 / 6,6 | prairie 17 % (base 11 %), feuillus 42 % |

Points d'attention :
- **Pic d'avril** du comptage brut : absent du sous-ensemble précis pour le cèpe bronzé, le sparassis, le bolet rude et l'hygrophore (0 %), donc artefact des observations sans précision de position. Pour le polypore soufré et l'oreille de Judas, avril est une vraie saison (printemps, hiver doux).
- **Hygrophore des prés** : n = 80 et une répartition mensuelle étrange (17 % en juin, 0 % en juillet-septembre) : saison peu fiable, niveau de preuve bas.
- **Sparassis crépu** : 40 % des observations en « feuillus » alors que l'espèce est liée aux conifères (souches de pins) : la carte d'essences est approximative (déjà signalé dans `build_forets.py`), le facteur forêt de cette espèce ne doit pas être déduit des seules données.
- **Polypore soufré et oreille de Judas** : 31 à 36 % hors forêt et 24 à 28 % en zone urbaine, comme le pleurote (34 % et 21 %) : traitement du groupe « bois » à reprendre, pas de facteur forêt strict.


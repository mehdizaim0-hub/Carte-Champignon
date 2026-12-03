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
- **A. Calibrage GBIF des 7 espèces** : variante de `tools/gbif_calib.py` limitée aux nouvelles espèces, sortie dans un fichier séparé (`research/gbif-calibration-nouvelles.json`), lancée par workflow. Le comptage mensuel brut montre un pic d'avril sans sens biologique (lot de données mal daté probable) ; le calibrage doit utiliser le sous-ensemble précis (≤ 1 km) et le vérifier.
- **B. Fiches** : paramètres (pH, sol, forêt, altitude, température, décalage de pluie, saison `gb`), texte d'identification, hôtes, sosies sourcés, niveau de preuve par paramètre ; sources à croiser comme dans `research/sources-recoupees-oct2026.md`.
- **C. Intégration** : `species.js`, `build_gbif.py` et `gbif_calib.py` (listes), tests (19 → 26 espèces), arbres hôtes, photo, documentation.
- **D. Données** : relancer `gbif-obs.yml` pour inclure les nouvelles espèces dans `gbif.json`.
- **E. Validation** : tests, CI sur branche jetable, accord de l'utilisateur avant la fusion dans `main`.

## Limites connues
Observations proches des routes et des villes ; effort d'observation variable ; espèces « bois » et prairie très sensibles à l'humidité du substrat, que le modèle ne mesure pas ; hygrophore des prés à la limite des données.

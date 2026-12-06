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
- **B. Fiches (écrite le 2026-12-06 sur la branche `nouvelles-fiches`, voir « État et écarts »)** : paramètres (pH, sol, forêt, altitude, température, décalage de pluie, saison `gb`), texte d'identification, hôtes, sosies sourcés, niveau de preuve par paramètre ; sources à croiser comme dans `research/sources-recoupees-oct2026.md`.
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

## Résultats du calibrage météo (phase A2, 2026-12-04 ; `research/calibration-meteo-nouvelles.{json,txt}`)
Lancé par `meteo-nouvelles.yml` (`METEO_LISTE=nouvelles` de `tools/gbif_meteo.py` ; échantillon séparé `meteo-obs-nouvelles.json.gz`, cache météo partagé). Couverture complète en un passage (3 499 plages), 3 084 observations, 3 000 témoins du même mois. Méthode identique à celle du cèpe, de la girolle et de la morille : AUC pondérée par mois contre le témoin, délai et fenêtre de pluie réglés sur 2018-2023 puis testés sur 2024-2025. **Le délai « hérité » de l'espèce voisine est une estimation, pas une mesure ; l'intervalle de l'AUC de test n'est pas fourni par le script.**

| Espèce | n | Meilleur délai / fenêtre (AUC, IC 95 %) | Réglage 2018-23 → test 2024-25 | Délai hérité (AUC) | Lecture |
|---|---|---|---|---|---|
| Oreille de Judas | 741 | 0 j / 7 j (0,594 [0,573 ; 0,619]) | 0,591 → 0,595 (n = 369) | 0,556 | **signal net et stable** : pluie des 7 derniers jours |
| Cèpe bronzé | 89 | 10 j / 14 j (0,664 [0,61 ; 0,723]) | 0,690 → test impossible (n = 29) | 0,588 | signal le plus fort, non validé ; centre de pluie ≈ 15 j |
| Coprin chevelu | 1 082 | 10 j / 14 j (0,565 [0,541 ; 0,59]) | 0,562 → 0,530 (n = 411) | 0,493 | signal faible ; le délai hérité (1 j) est faux, la mesure indique ≈ 15 j |
| Sparassis crépu | 182 | 0 j / 21 j (0,568 [0,53 ; 0,607]) | 0,567 → 0,553 (n = 47) | 0,558 | signal faible |
| Bolet rude | 112 | 12 j / 7 j (0,558 [0,505 ; 0,615]) | 0,569 → 0,532 (n = 41) | 0,503 | signal très faible ; le délai hérité n'a aucun signal |
| Hygrophore des prés | 79 | 1 j / 21 j (0,629 [0,566 ; 0,704]) | 0,655 → 0,546, délai instable (n = 43) | 0,621 | instable, peu de données |
| Polypore soufré | 879 | 6 j / 7 j (0,489 [0,462 ; 0,517]) | 0,473 → 0,504 (n = 425) | **0,456** | **aucun signal de pluie** ; le délai hérité du pleurote prédit à l'envers |

Températures (moyenne 7 j) : le cèpe bronzé est observé par temps plus chaud que le témoin du même mois (médiane 17,0 °C contre 14,0 °C) ; l'oreille de Judas évite les gelées (15,7 % des observations après un gel contre 22,5 % pour le témoin).

Conséquences pour la phase B :
- **Hériter le délai du voisin est une mauvaise règle** pour le coprin, le bolet rude, le cèpe bronzé (délais mesurés 10 à 15 j contre 1 à 5 j hérités) et le polypore (aucun effet de la pluie). La règle de la phase B devient : délai et fenêtre **mesurés** quand un signal existe, sinon facteur pluie neutre, avec le niveau de preuve en conséquence.
- Provisoire, à recaler sur les seuils des documents de `research/` : étayé = oreille de Judas (pluie courte) ; partiel = cèpe bronzé (délai ≈ 10-15 j, non validé), coprin chevelu ; estimé = sparassis, bolet rude, hygrophore des prés ; polypore soufré : pas d'effet de la pluie démontré.
- Aucun signal n'atteint la force d'un résultat net : cohérent avec le banc d'essai (la météo seule discrimine peu, AUC 0,55 à 0,6).

## État et écarts au 2026-12-06 (phases B, C et D)
- **Fiches écrites** pour les 7 espèces (`species.js`, 26 espèces), avec sosies sourcés, arbres hôtes, sources et règles dans `research/sources-nouvelles-especes-dec2026.md`. Les paramètres sont **générés** par `tools/fiches_nouvelles.py` à partir des calibrages GBIF et des fiches voisines (règles R1 à R9, reproductibles, sans réseau).
- **Écart sur le niveau de preuve** : `ev` mesure le soutien de la littérature (2 études directes, 1 partiel, 0 estimé), pas la qualité d'un calibrage GBIF. Mon classement initial « étayé / partiel / estimé d'après l'AUC » était donc inadapté : **tous les paramètres des 7 espèces sont à `ev = 0`**.
- **Écart sur le délai de pluie** : hériter le délai du voisin est une mauvaise règle (cf. résultats de la phase A2). Retenu : délai **mesuré** quand le pic est précis (oreille de Judas, cèpe bronzé, bolet rude, coprin chevelu), sinon délai du voisin signalé comme estimé ; **pas de facteur pluie pour le polypore soufré** (aucun signal).
- **Correction d'une observation de la phase A** : le sparassis a bien un habitat « conifères et mixte » une fois comparé à la base de référence (facteur 3,6 et 4,1) ; les 40 % d'observations en « feuillus » n'étaient que la proportion de fond. Mon soupçon de confusions entre sparassis était exagéré.
- **Corrections de deux fiches existantes** (autorisées) : bolet jaune (« Pas de sosie toxique grave » contredit par VAPKO) et pleurote (« Pas de sosie dangereux courant » reformulé d'après VAPKO).
- **Phase D rendue nécessaire par les tests** : le calque « Observations GBIF » et le lien de partage échouaient quand l'espèce courante (une des nouvelles) n'avait pas de données dans `gbif.json`. Les 7 espèces sont ajoutées à `build_gbif.py` et `gbif.json` est reconstruit par le workflow `gbif-obs.yml` lancé sur la branche.
- **Limites** : pas d'icône d'arbre pour le sureau ni le bouleau ; sources du polypore soufré nord-américaines ; cèpe bronzé, bolet rude et hygrophore sous 130 observations.
- **Phase E** (validation, CI, accord de l'utilisateur avant la fusion dans `main`) : à faire.


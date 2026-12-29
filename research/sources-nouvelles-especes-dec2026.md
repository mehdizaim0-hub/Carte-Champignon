# Nouvelles espèces du catalogue : sources, règles de conversion et limites (décembre 2026)

Sept espèces ajoutées au catalogue (26 au total) : **polypore soufré, oreille de Judas, sparassis crépu, cèpe bronzé, bolet rude, hygrophore des prés, coprin chevelu**. Le cèpe des pins a été abandonné (23 observations à moins de 1 km, `research/gbif-comptage-candidats.txt`). Design : `docs/superpowers/specs/2026-12-03-nouvelles-especes-design.md`.

## Niveau de preuve : tout est « estimé » (`ev = 0`)
Dans ce projet, `ev` mesure le soutien de la **littérature** (2 = études directes, 1 = partiel, 0 = estimé par prudence). Aucune étude directe sur la phénologie météorologique de ces espèces n'a été trouvée : `ev`, `evp` et `evt` valent 0 pour les sept. Les plages issues de GBIF décrivent **où et quand elles ont été observées**, pas leurs seuils physiologiques ; elles sont affichées avec cette mention dans la fiche.

## Règles de conversion GBIF → paramètres (`tools/fiches_nouvelles.py`, reproductible, sans réseau)
Entrées : `research/gbif-calibration.json` (coprin) et `research/gbif-calibration-nouvelles.json` (distributions, position ≤ 1 km), `research/calibration-meteo-nouvelles.json` (météo), fiches voisines de `species.js`. Sortie : `research/fiches-nouvelles-parametres.json` et `research/fiches-nouvelles.js.txt`.

| Règle | Paramètre | Calcul |
|---|---|---|
| R1 | `gb` (saison) | part mensuelle des observations ÷ le mois maximal, 2 décimales (même principe que les fiches existantes) |
| R2 | `al` (altitude) | [0 ; p5 si ≥ 150 m sinon 0 ; p95 arrondi à 100 m ; +500 m] |
| R3 | `ph` | [p5 − 1,2 ; p5 − 0,4 ; p95 + 0,8 ; p95 + 1,8] |
| R4 | `so` (classes de sol) | selon le pH médian : ≤ 5,9 acide, ≤ 6,4 intermédiaire, sinon neutre/calcaire |
| R5 | `fo` (forêt) | part observée ÷ part de base, normalisée au maximum, plancher 0,15 ; **prairie : copié du voisin** (le milieu ouvert est géré par `open`) |
| R6 | `pf, wc, ws, soc, evo, open, sparse, hu, ro, frost` | copiés de l'espèce voisine (estimation) : polypore et oreille ← pleurote ; sparassis ← bolet jaune ; cèpe bronzé ← cèpe de Bordeaux ; bolet rude ← bolet bai ; hygrophore et coprin ← rosé des prés |
| R7 | `t` (température moyenne 7 j) | [p5 − 2 ; p25 − 1 ; p75 + 1 ; p95 + 2] des observations ; **marges doublées sous 120 observations** (cèpe bronzé, bolet rude, hygrophore) |
| R8 | `lag`, `ro` (pluie) | signal si AUC ≥ 0,55 et borne basse de l'IC > 0,5. Si le pic de délai a un IC ≤ 12 j : `lag` = centre mesuré − 2,5 (le centre de fenêtre de l'appli vaut `lag + 2,5`), minimum 2. Sinon `lag` du voisin. **Sans signal (polypore) : `ro = 1`, facteur pluie neutre** |
| R9 | `frost` | celui du voisin, sauf si les observations suivent nettement moins souvent un gel que le témoin (rapport < 0,75, témoin ≥ 5 %) : au moins 0,6 (oreille de Judas) |

| Espèce | n (calibrage) | Délai de pluie | Source du `lag` | Remarque |
|---|---|---|---|---|
| Oreille de Judas | 834 | `lag` 2 | mesuré (pic à 0 j, AUC 0,59, stable 2018-23 → 2024-25) | signal le plus net |
| Cèpe bronzé | 127 | `lag` 12 | mesuré (centre ≈ 15 j, AUC 0,66) | non validé hors échantillon (29 observations de test) |
| Bolet rude | 126 | `lag` 14 | mesuré (centre ≈ 17 j, AUC 0,56) | signal très faible, validation 0,53 |
| Coprin chevelu | 995 / 1 082 | `lag` 12 | mesuré (centre ≈ 15 j, AUC 0,565) | signal faible, validation 0,53 ; le délai hérité (1 j) n'avait aucun signal |
| Sparassis crépu | 191 | `lag` 6 | hérité du voisin (estimé) | IC du pic trop large (0 à 16 j) |
| Hygrophore des prés | 80 | `lag` 5 | hérité du voisin (estimé) | IC du pic trop large, saison instable |
| Polypore soufré | 918 | `lag` 3, `ro` 1 | aucun signal de pluie (AUC 0,49) : facteur neutre | le délai hérité du pleurote prédisait à l'envers (0,456) |

## Sources consultées (France d'abord ; paraphrasées, jamais recopiées)
- **Confusions des bolets, du coprin et des pleurotes** : tableau des confusions de VAPKO (association suisse des contrôleurs officiels) https://www.vapko.ch/phocadownload/public/FR/A-Z/confusions.pdf. Pour les bolets, la liste (bolet de Satan, bolet de fiel, bolet poivré, section Calopodes, amanite tue-mouches jeune) est indiquée « valable pour tout le groupe » (cèpes, bolet du bouleau, bolet jaune, bolet bai). Pour *Coprinus comatus* : le coprin noir d'encre est toxique avec l'alcool ; pour les pleurotes : « pas de confusion possible ».
- **Polypore soufré** : Missouri Department of Conservation https://mdc.mo.gov/discover-nature/field-guide/sulfur-colored-chicken-woods (arbres feuillus morts ou mourants, parfois vivants et racines enterrées ; seule espèce proche : le polypore soufré pâle, à pores blancs) ; Université de Floride, publication PP358 https://ask.ifas.ufl.edu/publication/PP358 (cru ou mal cuit : troubles digestifs signalés, allergies chez certaines personnes) ; Wikipédia (anglais) https://www.wikipedia.org/wiki/Laetiporus (chêne surtout, aussi châtaignier, saule, if, conifères pour certaines espèces ; fin du printemps au début de l'automne). **Source française ajoutée (2026-12-12)** : Mycologues de Charente-Maritime, fiche *Laetiporus sulphureus* https://www.mycocharentes.fr/pdf1/1680.pdf (septembre 2025) : sur bois vivant ou mort de feuillus, plus rarement de conifères ; observé sur chêne, marronnier, saule, aulne, merisier, et sur cyprès du littoral ; chapeau jaune à orange, **parfois blanc**, face inférieure jaune soufre vif dans la jeunesse ; fructification à partir d'août, parfois jusqu'en décembre. Cette fiche **ne traite pas de la comestibilité** : les mises en garde sanitaires (cru ou mal cuit, allergies) restent appuyées par les sources du Missouri et de Floride, nord-américaines.
- **Oreille de Judas** : Mycologues de Charente-Maritime https://mycocharentes.fr/pdf1/94.pdf (surtout sur le sureau, fructification possible tous les mois selon la météo) ; Woodland Trust https://woodlandtrust.org.uk/trees-woods-and-wildlife/fungi-and-lichens/jelly-ear ; commune de Bruges https://www.mairie-bruges.fr/uploads/files/Oreille_de_Judas.pdf ; Missouri Department of Conservation https://mdc.mo.gov/discover-nature/field-guide/wood-ear-tree-ear. **Aucune de ces sources ne décrit de sosie toxique précis : la fiche le dit sans en conclure qu'il n'en existe pas.**
- **Sparassis crépu** : Mycologues de Charente-Maritime https://mycocharentes.fr/media/pdf/fiches/175-1.pdf et https://mycocharentes.fr/media/pdf/pdf1/191.pdf (à la base des conifères, surtout des pins ; août à novembre) ; Wikipédia (anglais) https://en.wikipedia.org/wiki/Sparassis_crispa (comestible jeune et frais, à blanchir) ; Fungipedia https://www.fungipedia.org/en/hongos/sparassis-laminosa.html (*S. laminosa*, sous feuillus, odeur chlorée).
- **Cèpe bronzé** : Smart Champi, Université de Rouen https://smartchampi.univ-rouen.fr/sites/smartchampi.univ-rouen.fr/files/atoms/files/boletus_aereus_juin2021.pdf (feuillus, chênes et châtaigniers ; répartition plutôt méridionale ; bolet blafard toxique cru) ; Mycologues de Charente-Maritime https://www.mycocharentes.fr/pdf1/265.pdf.
- **Bolet rude** : Mycologues de Charente-Maritime https://www.mycocharentes.fr/pdf1/1678.pdf (sous bouleaux) ; VAPKO (ci-dessus).
- **Hygrophore des prés** : Communauté de Madrid, fiche *Hygrocybe pratensis* https://comunidad.madrid/sites/default/files/doc/sanidad/sali/a_hygrocybe_pratensis.pdf (confusion avec *Lepiota brunneoincarnata*, amanitines, intoxications mortelles) ; Conservatoire botanique de Franche-Comté https://cbnfc-ori.org/sites/default/files/2024-06/4067_CONSERVATOIRE-BOTANIQUE-DOUBLE-CHAMPIGNONS_WEB.pdf (clitocybe blanchi « très toxique » dans les mêmes prairies ; prairies à hygrophores fortement régressées) ; Wikipédia (anglais) https://en.wikipedia.org/wiki/Cuphophyllus_pratensis.
- **Coprin chevelu** : VAPKO ; Conservatoire botanique de Franche-Comté (ci-dessus) ; CIUSSS de la Capitale-Nationale (Québec) https://www.ciusss-capitalenationale.gouv.qc.ca/sites/d8/files/Microsites/CAPQ/Champignons-sauvages-a-vendre.pdf (accumulation du mercure) ; Mycologues de Charente-Maritime https://www.mycocharentes.fr/pdf1/316.pdf (bords de routes, jardins, friches).
- **Sources écartées** : le site grand public jardiner-malin.fr affirme qu'une confusion de l'hygrophore des prés serait sans conséquence, ce qui contredit le document de Madrid ; une fiche en ligne sans auteur sur le bolet rude (brouillon) ; des articles grand public de santé non sourcés.

## Corrections de fiches existantes (autorisées par l'utilisateur le 2026-12-03)
- **Bolet jaune** : « Pas de sosie toxique grave » contredisait le tableau VAPKO, qui liste pour tout le groupe des bolets le bolet de Satan et l'amanite tue-mouches jeune. La phrase est remplacée par un renvoi à la liste, et l'espèce reçoit les sosies du groupe.
- **Pleurote en huître** : « Pas de sosie dangereux courant » devient « Le tableau VAPKO ne signale pas de confusion pour les pleurotes, ce qui n'est pas une garantie : faire vérifier en cas de doute ». La règle du projet est qu'une espèce absente de `SOSIES` n'a pas « aucun sosie ».

## Limites et points ouverts
- Aucune icône d'arbre pour le **sureau** ni le **bouleau** dans l'appli : la fiche utilise l'icône générique « feuillus » et cite l'arbre dans le texte.
- **Cèpe bronzé, bolet rude et hygrophore** : moins de 130 observations, marges de température doublées, validations hors échantillon impossibles ou faibles.
- Les observations GBIF des champignons « bois » et des prairies sont très sensibles à l'effort d'observation (parcs, villes) ; la carte reste un **indice de conditions réunies**, pas une probabilité de trouver.
- Pour le polypore soufré, l'écologie et l'identification sont confirmées par une source française, mais les mises en garde sanitaires restent appuyées par des sources nord-américaines (Missouri, Floride) ; une source française sur la comestibilité est toujours à chercher.
- L'hygrophore des prés pousse dans des prairies en forte régression : le cueillir n'est pas neutre pour ces milieux.

## Complément du 27 décembre 2026 : sosies et comestibilité

- **Polypore soufré** : liste DGCCRF établie à partir de l'avis ANSES du 4 avril 2017 (« à consommer jeune », confusion avec le polypore rutilant, *Hapalopilus nidulans*) https://www.economie.gouv.fr/files/files/directions_services/dgccrf/securite/produits_alimentaires/Liste-champignons-comestibles-ANSES.pdf ; description du rutilant : https://franco.wiki/fr/Hapalopilus_rutilans.html (miroir de Wikipédia). La source française sur la comestibilité, jusqu'ici manquante, est trouvée ; la remarque « cru ou mal cuit » reste appuyée sur l'Université de Floride.
- **Mousseron de la Saint-Georges** : même liste (confusion avec l'inocybe de Patouillard) ; syndrome à muscarine : annexe 1 du bilan ANSES 2025-VIG-0015. L'entolome livide, cité dans la fiche, n'a pas encore d'entrée dans SOSIES.
- **Sosies complétés (28 décembre 2026)** : d'après le bilan ANSES 2025-VIG-0015 (tableaux IV et VIII, annexe 1) et la liste DGCCRF. Sources secondaires (site de jardinage) pour les critères de la lépiote des jardins et pour la confusion entolome livide / mousseron : à remplacer par une source mycologique si possible.

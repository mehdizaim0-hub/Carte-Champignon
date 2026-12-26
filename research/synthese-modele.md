# Synthèse : paramètres du modèle issus de la recherche (oct. 2026)

Sources : 3 rapports détaillés dans ce dossier (conditions-*.md), compilés
depuis MycoDB, guides de cueillette français, littérature (INRA, PubMed),
avec citations. Les valeurs "estimé/INCONNU" des rapports sont interpolées
prudemment ici et marquées (~).

## Paramètres retenus par espèce

| Espèce | T°moy 7j (trap) | Pluie seuil ro | Délai lag (j) | Sol (pH) | Gel | Humidité sol (m³/m³) |
|---|---|---|---|---|---|---|
| Cèpe de Bordeaux | 5-12-19-23 | 35 mm | 8 (5-15) | acide 4.5-6.5 | tue | .12-.28 |
| Girolle | 8-14-20-26 | 30 mm | 6 (3-10) | acide | tue | .12-.28 |
| Morille | 2-6-12-17 (calé sur GBIF, estimé ; était 6-10-16-21) | 20 mm | 5 (4-5) | CALCAIRE 7.2-8.1 strict | tue primordia | .14-.30 |
| Trompette de la mort | 2-7-14-19 | 30 mm | 9 (5-13) | ACIDE 4.5-6.0 | léger = stimule ! | .16-.32 (3-4 sem humide) |
| Pied-de-mouton | 3-9-17-21 | 30 mm | 11 (8-14) | acide pH 5.5 | tolère (arrêt < -5) | .13-.29 |
| Lactaire délicieux | 4-10-16-20 | 20 mm | 12* (réel 21-40 !) | ACIDE 5.0-6.5 strict | tolère | .13-.30 |
| Bolet bai | 4-11-18-23 | 30 mm | 9 (~6-12) | acide | tue | .12-.28 |
| Chanterelle en tube | 0-4-11-16 | 30 mm | 11 (~7-15) | acide | léger = stimule | .16-.32 |
| Coulemelle | 7-12-19-25 | 15 mm | 6 (5-8) | peu exigeant pH~6 | tue (<0) | .10-.24 (saprophyte) |

*lactaire : délai réel 21-40 j après pluie ; lag plafonné à 12 (choix du modèle,
non validé). La série météo couvre 40 j passés, mais la fenêtre de pluie du calcul
reste de 14 j (voir « Décalage de la fenêtre de pluie » plus bas).

## Corrections majeures vs ancien modèle
1. Lactaire délicieux était noté sol calcaire (c:1) -> la recherche dit
   acidité stricte pH 5.0-6.5. Corrigé en a:1, c:.3.
2. Pied-de-mouton idem (pH 5.5) : c:1 -> a:1, c:.5.
3. Trompette : était so calcaire-favorable -> pH 4.5-6.0 acide. Corrigé.
4. Morille : calcaire rendu quasi obligatoire (a:.1) ; pH 7.2-8.1 sourcé.
5. Gel : trompette et chanterelle en tube sont STIMULÉES par les gels légers
   (-1 à -3 °C) -> nouveau mécanisme frost négatif (bonus léger).
6. Choc thermique : amplitude jour/nuit 6-12 °C favorable pour toutes les
   espèces (déclencheur documenté cèpe/morille/pied-de-mouton) -> facteur
   d'amplitude 0.9-1.1 calculé sur 2x(Tmoy-Tmin) des 3 derniers jours.
7. Humidité du sol : exigence par espèce (coulemelle modeste .10-.24,
   chanterelle/trompette très exigeantes .16-.32) au lieu d'une plage unique.
8. Températures : trapèzes recalés sur les plages sol/air sourcées
   (ex. chanterelle en tube espèce froide 0-4-11-16, arrêt > 18 °C).
9. Délais pluie->pousse par espèce affinés (morille 5 j, girolle 6,
   cèpe 8, pied-de-mouton/chanterelle 11, lactaire 12+).

## Mécanisme (page index.html, fonction score)
score = 100 x habitat^0.7 x (température x humidité)^0.9 x saison(GBIF) x gel x amplitude
- habitat = sol(pH) x forêt(IGN ou massif) x altitude
- température : trapèze sur T°moy 7 j
- humidité : humidité du sol réelle 7 j mappée sur la plage de l'espèce,
  pénalité si bilan pluie-ET0 14 j < -40 mm ; repli pluie décalée de lag jours
- saison : poids mensuels GBIF interpolés au jour
- gel : coupe (sensibles), neutre (tolérants), bonus si gel léger (stimulées)
- amplitude : bonus jusqu'à +10 % si choc thermique 6-13 °C

## Décalage de la fenêtre de pluie (le « +4 »)

Dans `weather()`, la fenêtre de pluie de 14 j se termine au jour `i - lag + 4`, et non à
`i - lag`. Ce `+4` existe depuis le premier ajout du `lag` (commit 6c9afe3, « modèle
calibré ») et n'est justifié nulle part. Conséquences : la pluie moyenne prise en compte
est celle d'environ `lag + 2,5` jours avant le jour évalué (et non `lag + 6,5` avec la
définition ci-dessus), et un `lag` de 3 ou moins fait finir la fenêtre au lendemain
(pluie prévue). Ce décalage ne joue que sans humidité du sol réelle (repli) et pour la
fenêtre longue `rr`.

État : comportement conservé. Un calibrage sur observations GBIF datées (météo ERA5 par
maille, comparaison à un groupe témoin d'autres champignons du même mois) est en cours
sur la branche `calibrage-meteo` pour trancher. Aucun paramètre ne sera modifié sans
intervalle de confiance excluant l'absence de signal et confirmation hors échantillon.

## Calibrage sur observations GBIF (novembre 2026)

Méthode : observations humaines GBIF en France, 2018-2025 (cèpe de Bordeaux 413, girolle 236,
morille 131), météo ERA5 (archive Open-Meteo) par maille de 17 km, comparées à un groupe
témoin d'observations d'autres champignons du même mois. Indicateur : AUC (0,5 = aucun signal),
intervalles à 95 % par rééchantillonnage des mailles. Scripts : `tools/gbif_meteo.py` et
`tools/soiltemp_morille.py` (branche `calibrage-meteo`).

- **Pluie** : les trois espèces sont observées après plus de pluie que le témoin (AUC de 0,58 à
  0,63, intervalles excluant 0,5). Le sens du modèle est confirmé ; le signal est faible.
- **Délai pluie -> observation** : cèpe, pic vers 15 j (stable sur quatre découpages de
  période), à lire comme un majorant puisqu'une date d'observation suit l'apparition ; morille,
  3 à 5 j (cohérent avec lag = 5) ; girolle, délai non identifiable. Aucun `lag` modifié.
- **Le +4** : ni confirmé ni infirmé (les écarts d'AUC restent dans les intervalles). Inchangé.
- **Températures** : les trapèzes du cèpe et de la girolle sont cohérents avec les observations.
  Celui de la morille, `[6, 10, 16, 21]`, ne discrimine pas mieux que le hasard (AUC 0,48 sur la
  température de l'air, 0,49 sur celle du sol à 0-7 cm). L'hypothèse « seuils de sol appliqués à
  l'air » est écartée : l'écart sol - air médian des observations n'est que de +0,3 °C.
  Environ 11 à 13 % des observations tombent hors du trapèze (score nul). Le décaler de -3 °C
  améliore l'AUC (0,57 sur l'air, 0,59 sur le sol), et sur l'air l'amélioration se retrouve
  sur 2018-2023 et sur 2024-2025. Non appliqué : 131 observations seulement, pas de correction
  d'altitude, et une date d'observation n'est pas une date de sortie.
- **Gel** : signal faible (cèpe 2,2 % d'observations après gel contre 4,2 % pour le témoin ;
  morille 16 % contre 11 %).

Limites : aucune vraie absence (témoin statistique), réanalyse et non prévisions, observateurs
concentrés près des villes et des sentiers. Aucun paramètre de `species.js` n'a été modifié.

### Trapèze de température de la morille : décalage de -4 °C (novembre 2026)

Le trapèze d'origine `[6, 10, 16, 21]` (seuils de sol à 5 cm tirés des notes de recherche) ne
discriminait pas les observations de morille du groupe témoin (AUC 0,48 sur la température de
l'air) et donnait un score nul à 13 % des observations réelles. Sur 131 observations, décaler le
trapèze de -4 °C donne `[2, 6, 12, 17]` : AUC 0,558 (IC 95 % 0,51-0,61), meilleure que l'ancien
trapèze sur 2018-2023 (0,575 contre 0,497) et sur 2024-2025 (0,540 contre 0,461), et 3 % des
observations seulement à score nul. C'est le plus petit décalage dont l'intervalle de confiance
exclut 0,5 (-3 °C : borne basse 0,498).

Ce paramètre est **estimé** (calé sur des dates d'observation GBIF), pas étayé par une source
de terrain : la date d'une observation n'est pas la date de sortie, l'échantillon est petit
(131) et l'analyse n'applique pas la correction d'altitude de l'appli. À revalider avec le
carnet « Trouvailles » ou davantage d'observations. Pour revenir en arrière : `t:[6,10,16,21]`.

### Test hors échantillon de la logique météo et couches candidates (décembre 2026)

Banc d'essai : `tools/benchmark_meteo.js` et `tools/benchmark_candidats.js` (rapports : `research/benchmark-meteo.md`,
`research/benchmark-candidats.md`). Le **vrai** `score()` d'`app.js` est évalué sur un terrain neutre (sol, forêt, altitude et saison à 1,
variante « pluie » sans humidité du sol) contre trois références simples, sur les observations GBIF et le témoin du même mois, en
séparant 2024-2025 (test) des années précédentes (contrôle).

- **Le modèle météo complet discrimine peu** : AUC de 0,547 (cèpe), 0,584 (girolle) et 0,571 (morille) sur 2024-2025, de 0,54 à 0,60 avant.
- **Pas de preuve qu'il fasse mieux que ses composantes simples** (pluie décalée seule, pluie sur 14 jours, température seule) : sur 18
  comparaisons, 4 sont « significatives » à 95 % (0,9 attendue au hasard), une seule tient à 99 % (cèpe contre la pluie sur 14 jours, dont
  l'AUC est de 0,478 sur cette période, donc sous le hasard) et aucune ne se retrouve sur l'autre période.
- **Morille, 2024-2025 (35 observations)** : la pluie décalée seule (AUC 0,753) fait mieux que le modèle complet (0,571). L'indice est
  isolé, ne tient pas à 99 % et ne se retrouve pas avant 2024, mais il va dans le sens du résultat déjà connu : le facteur température de
  la morille ne discrimine pas (AUC de la température seule : 0,538).
- **Couches candidates** (température du sol, humidité de l'air, déficit de pression de vapeur, neige) : **aucune n'est qualifiée** (0 sur 15
  essais). La température du sol est la seule dont le gain est positif pour les trois espèces et sur les deux périodes (+0,014 cèpe, +0,010
  girolle, +0,024 morille sur 2024-2025), mais les intervalles contiennent 0 : c'est une piste, pas un résultat. L'humidité de l'air n'apporte
  rien ; la neige est quasi absente des observations (facteur dégénéré).

Limites : réanalyse ERA5 et non prévisions ; pas de vraies absences ; observations proches des routes ; collecte des couches candidates complète
(2 735 plages distinctes pour 2 737 demandées, 2 étant en double dans le cache) ; petits échantillons de test. L'habitat et la saison, calibrés sur GBIF sans jeu de
validation, restent à tester par une méthode de mise de côté spatiale (phase 2). **Aucun paramètre du modèle n'a été modifié.**

### Test de la saison (décembre 2026)

Banc d'essai : `tools/benchmark_saison.js` (rapport : `research/benchmark-saison.md`) ; effort d'observation réel de tous les champignons par mois :
`research/gbif-effort-mensuel.json` (`tools/gbif_comptage.py --effort`). Remarque de départ : la saison est un facteur **linéaire** (plancher 0,05)
alors que l'habitat est élevé à la puissance 0,7 et la météo à 0,9 : un mois à 0,2 divise le score par 5. 24 à 59 % des observations réelles tombent à
une date où ce facteur est inférieur à 0,5 (cèpe de Bordeaux 44 %, cèpe bronzé 59 %, coprin chevelu 39 %).

Sur 2024-2025 (10 espèces dont on a les observations), AUC de météo × saison contre un témoin pondéré par l'effort réel de tous les champignons :
- **La saison actuelle est très utile** : la supprimer fait perdre en moyenne 0,10 d'AUC (significatif pour 8 espèces sur 10).
- **L'adoucir n'améliore rien** : la racine carrée fait perdre 0,005 en moyenne (significatif pour le cèpe, le polypore et l'oreille de Judas). Le soupçon « saison trop punitive » n'est **pas soutenu** par cette mesure.
- **Décalage d'un demi-mois** : le poids mensuel est lu comme la valeur au 1er du mois puis interpolé ; centré sur le milieu du mois, il gagne en moyenne 0,011 [0,002 ; 0,021] (oreille de Judas, coprin chevelu, hygrophore) mais perd 0,014 pour le cèpe de Bordeaux : **résultat mitigé, pas de changement justifié**.
- **Correction de l'effort** (poids = part de l'espèce ÷ part de tous les champignons, ajusté sur 2005-2023) : équivalente à la forme actuelle (+0,013 [-0,0005 ; 0,026]) alors qu'elle est calculée hors échantillon et la forme actuelle en échantillon pour la plupart des espèces.
- **Météo dans les mois jugés faibles** : elle ne discrimine pas moins que dans les mois forts (cèpe 0,58 contre 0,58 ; coprin chevelu 0,56 contre 0,49), sauf l'oreille de Judas (0,38 en été, où la pluie ne prédit rien).

Limites : la mesure classe les observations d'une espèce parmi celles des autres champignons ; elle favorise par construction une saison relative aux autres champignons et ne dit pas la probabilité de trouver quand on sort. Les poids actuels de plusieurs espèces sont calculés sur toutes les années, test compris. Petits échantillons pour la morille, le sparassis, le cèpe bronzé, le bolet rude et l'hygrophore. **Aucune modification de `score()`.**

### Test de l'habitat (décembre 2026)

Banc d'essai : `tools/benchmark_habitat.js` (rapport : `research/benchmark-habitat.md`), attributs de chaque observation (sol, altitude, forêt fine, agglomération)
calculés localement par `tools/habitat_attributs.py` avec les couches et le découpage de `gbif_calib.py`. Le **vrai** facteur habitat de `score()` (sol × altitude × forêt^0,7,
nul en agglomération) est comparé à une règle sans paramètre « forêt oui / non », contre les autres champignons (pondérés par mois), pour les 10 espèces dont on a les observations.
Pour les 7 nouvelles espèces, dont les paramètres viennent de ces mêmes observations, **validation croisée spatiale** : paramètres redérivés sans une région (5 plis de tuiles de 2 degrés).

- **L'habitat apporte un signal modeste mais réel** : en moyenne +0,038 d'AUC [0,026 ; 0,050] par rapport à « forêt oui / non » (10 espèces). Pour les trois espèces aux paramètres de la littérature : +0,032 [0,014 ; 0,049], significatif pour la girolle (+0,058), **non démontré pour le cèpe de Bordeaux (+0,019) ni la morille (+0,017)**.
- **Les règles de dérivation R2 à R5 généralisent d'une région à l'autre** : hors région, +0,044 [0,028 ; 0,061] contre « forêt oui / non », et l'optimisme (AUC en échantillon moins hors région) est proche de zéro (-0,011 à +0,024). Sont concernées 5 espèces sur 7 ; **pas le bolet rude ni l'hygrophore des prés** (peu d'observations).
- **L'habitat complet ne fait pas mieux que ses parties** : face à la forêt seule, la différence n'est significative que pour le polypore soufré (+0,016) et le bolet rude (+0,017), et négative pour le coprin chevelu (-0,126). L'altitude porte peu de signal (AUC proche de 0,5 pour le cèpe, le sparassis, le coprin) ; pour la morille, le sol seul (0,604) fait mieux que l'habitat complet (0,539).
- **La règle « agglomération = score nul » pénalise les espèces de milieu urbain** : 27 à 31 % des observations du coprin chevelu, du polypore soufré, de l'oreille de Judas et de l'hygrophore des prés sont en agglomération (18 % pour le témoin). La supprimer ferait gagner +0,10 d'AUC au coprin chevelu, +0,07 au polypore et à l'oreille de Judas ; sans effet pour les espèces forestières. **C'est aussi une règle de prudence** (pollution, métaux lourds dans le coprin chevelu, cueillette en ville) : décision séparée, non prise.
- **Attention à la lecture des AUC absolus** : le témoin est dominé par des champignons de forêt, donc l'AUC des espèces non forestières (polypore, oreille, coprin, hygrophore) tombe sous 0,5 y compris pour la règle « forêt oui / non » (0,39 à 0,46). Seuls les **écarts** entre variantes sont interprétables pour elles.

Limites : le témoin n'est pas une absence ; l'effort d'observation n'est pas corrigé ; position GBIF à moins de 1 km ; la classe « clairière ou lisière » de l'appli n'est pas reconstruite ; seules 10 espèces sur 26 ont des observations enregistrées. **Aucune modification de `species.js` ni de `score()`.**


### Habitat et saison des 16 autres espèces (26 décembre 2026)

Observations collectées par `tools/collecte_obs_reste.py` (workflow `collecte-obs-reste.yml`), analyse `node tools/benchmark_reste.js` (rapport : `research/benchmark-reste.md`), même témoin que les tests précédents. **Test non indépendant** : poids de saison tirés de GBIF, habitat en partie ajusté dessus.

- **Habitat** : +0,054 d'AUC [0,042 ; 0,066] contre « forêt oui / non » ; écart positif et net pour 7 espèces sur 16, pas de preuve pour les 9 autres.
- **Saison seule, sans météo** (14 espèces, 2024-2025) : la forme actuelle classe au-dessus du hasard les 14. La centrer sur le milieu du mois gagne 0,021 [0,012 ; 0,030] en moyenne (mieux pour 6 espèces, moins bien pour la coulemelle). Non comparable au test avec météo sur les 10 premières espèces (+0,011, mitigé) ; des poids mensuels évalués sur leurs propres données favorisent sans doute la forme centrée. **Aucun changement.**
- **Agglomération** : supprimer la règle gagnerait pour le marasme (+0,086), la langue de bœuf (+0,072) et le rosé des prés (+0,058), et perdrait un peu pour la coulemelle et le bolet jaune. Décision toujours ouverte.

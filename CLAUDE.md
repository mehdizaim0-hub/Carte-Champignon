# Guide du projet (pour qui reprend le travail)

Carte des zones favorables aux champignons en France : météo réelle des 40 derniers jours + prévisions à J+7, sol, forêt, relief.
Site statique servi par GitHub Pages : https://mehdizaim0-hub.github.io/Carte-Champignon/ (branche `main`, racine du dépôt).
Pas de serveur : la page lit des fichiers JSON du dépôt et interroge quelques services depuis le navigateur.

## Carte des fichiers

| Fichier | Rôle | Produit par | Fréquence |
|---|---|---|---|
| `index.html`, `style.css`, `species.js`, `app.js` | l'application : page, styles, catalogue des espèces (`SP`), logique (scripts classiques, `species.js` chargé avant `app.js`) | à la main | — |
| `data.json` | météo par maille de 17 km (2 419 mailles, 48 jours) | `build_data.py` (Open-Meteo) | **chaque jour 5 h UTC** (`daily.yml`) |
| `forets.json` | forêt par blocs de 1,4 km (IGN BD Forêt, image 480 px) | `build_forets.py` | rare (`forets.yml`) |
| `urbain.json` | blocs artificialisés et milieux ouverts (CORINE) | `build_urbain.py` | rare (`urbain.yml`) |
| `routes.json` | autoroutes et grands axes (BD TOPO) | `build_routes.py` | rare (`masques.yml`) |
| `sol.json` | pH, sable, argile, carbone organique, blocs de 2,8 km (SoilGrids) | `build_sol.py` | rare (`sol.yml`) |
| `relief.json` | altitude, pente, exposition, position topographique, blocs de 2,8 km | `build_relief.py` | rare (`relief.yml`) |
| `gbif.json` | observations de cueilleurs : jours d'observation distincts par bloc de 2,8 km et par espèce (GBIF, 2010-2026), pour le calque « Observations GBIF » | `build_gbif.py` | **chaque mois** (`gbif-obs.yml`, 1er du mois) |
| `terrain.json` | pH et forêt par maille (ancien, sert de repli) | `build_terrain.py` | rare |
| `research/` | sources scientifiques et justification des paramètres | à la main | — |
| `tools/gbif_calib.py` | calibrage saisons, altitude, pH, habitat sur observations GBIF (workflow « Calibrage GBIF » ; avec `CALIB_LISTE=nouvelles`, les espèces candidates vont dans `research/gbif-calibration-nouvelles.json` sans écraser l'existant, workflow `gbif-nouvelles.yml` sur la branche jetable `calibrage-nouvelles-run`) | à la main | à la demande |
| `tools/gbif_comptage.py` | comptage des observations GBIF (France, ≤ 1 km) d'espèces candidates, pour savoir si elles ont assez de données (workflow `gbif-comptage.yml` ; mode `--effort` : effort mensuel de tous les champignons et saison de chaque espèce, workflow `gbif-effort.yml`) | à la main | à la demande |
| `tools/gbif_meteo.py` | calibrage météo sur observations GBIF (délai et fenêtre de pluie, température, validé sur 2024-2025) ; par défaut cèpe, girolle, morille ; `METEO_LISTE=nouvelles` pour les 7 nouvelles espèces (échantillon et résultats séparés, cache `meteo-cache.json.gz` partagé). Workflow `meteo.yml` (attention : le lancer par défaut réécrit `research/calibration-meteo.json`) ; quota Open-Meteo : 5 000/heure | à la main | à la demande |
| `tools/soiltemp_morille.py` | test de la température du sol pour la morille (résultat : AUC 0,493, non soutenue, `research/soiltemp-morille.txt`) ; workflow `soiltemp.yml` | à la main | terminé |
| `tests/` | `validate_data.py` (intégrité des données), `page.test.js` (page entière), `screens.py` (captures) | — | à chaque push (`ci.yml`) |

Les scripts `build_*.py` n'ont **aucune dépendance** sauf `build_sol.py` et `build_relief.py` (numpy, rasterio, pillow : installés par leur workflow).
Les collectes lourdes se lancent depuis GitHub (Actions > workflow > Run workflow), car la sandbox de travail ne joint ni l'IGN, ni SoilGrids, ni Open-Meteo.

## Architecture de `app.js` (et `species.js`)

Un seul script, sections dans l'ordre :
1. **Données et paramètres** : `SP` (26 espèces, champs `grp` (forêt, prairie, bois), `toxic` (espèce toxique : puce et fiche signalées, jamais proposée parmi les « meilleures espèces »), `open`/`sparse` (milieux ouverts), `winter` (janvier réel) ; saison `gb`, température `t`, pluie `ro`, sol `ph/pf/wc/ws`, altitude `al`, forêt `fo`, fiche), `REF` (massifs de référence, repli).
2. **Modèle** : `weather()` (fenêtres de pluie et de température, gel, humidité du sol, correction d'altitude), `score()` = `100 × sol × altitude × forêt^0,7 × M` où `M` = météo × saison × gel × amplitude × relief ; `viewScore()` (vues jour, durable, meilleur jour, habitat), `soilFactor()`, `terrainFactors()`.
3. **Champ de score** : `buildField()` (grossier, mailles) ou `buildFineField()` (blocs de forêt de 1,4 km, sol et relief par blocs), `fieldAt()`, `outlineSegs()` (contours par marching squares), `drawDots()` (nuage de points), `paintHeat()` (aplat).
4. **Interface** : `build()` (câblage), `render()` (tout redessiner), `renderDetail()` (carte du point), `renderSpecies()` (fiche + photo Wikipédia), `setPoint()`/`makeZone()`/`refinePoint()` (point GPS, avec appels directs Open-Meteo, IGN, SoilGrids), préférences (`loadPrefs`/`savePrefs`, `localStorage` + hash `#e=espèce&v=vue&p=lat,lon`).
5. **Chargement** : `loadLive()` charge `data.json` puis `forets/urbain/routes/sol/relief` en parallèle.

Conventions : français partout (texte, commentaires) ; les identifiants HTML sont stables (`chips`, `views`, `days`, `detail`, `near`, `gps`, `mode`…), les tests s'appuient dessus.

## Interface (organisation du panneau, de haut en bas)

1. Titre, bouton `?` (ouvre « Comment cette carte est fabriquée »), une phrase d'accroche.
2. **Commandes** : espèce (`chips`), vue (`views`), jour (`days`, masqué en vues « durable » et « meilleur jour »), état des données, options repliées (rendu points/aplat, fond gris).
3. **Résultat** (`detail`) : invitation à toucher la carte, puis avis sur le point (niveau, comparaison à la France, lieu vs conditions, tendance), calcul détaillé repliable. `setPoint()` fait défiler le panneau jusqu'ici (`scrollToDetail`).
4. **Fiche espèce** repliable (photo Wikipédia, hôtes, sol, relief, saison, reconnaissance).
Sur la carte : légende repliable (`maplegend`), bouton « France entière », info-bulle de score au survol, contours plus fins au petit zoom (`drawOutline`). Les choix sont mémorisés (`localStorage` `cm:v1`) et le lien partage espèce, vue et point : `#e=1&v=dur&p=lat,lon`.

- **Calque « Observations GBIF »** (sélecteur de calques) : suit l'espèce choisie ; blocs en indigo selon le nombre de jours d'observation (1, 2-3, 4-9, 10 et +). Indice de présence signalée, **pas une abondance** (les observateurs se concentrent près des villes et des sentiers) ; il n'entre pas dans le score. Source à citer : GBIF.org.

- **Indices par zone et icône de l'espèce qui se démarque** : « Ce qui sort ici » classe les espèces par **indice de conditions favorables (0-100)**, jamais présenté comme une probabilité (le calibrage sur observations réelles ne donne qu'environ 0,6 d'AUC). Sur la carte, des marqueurs à vignette photo (`computeIcons()`, `placeIcons()`, au plus 14, recalculés au déplacement) montrent l'espèce qui se démarque dans chaque zone visible : indice d'au moins 55 et d'au moins 8 points d'avance sur la suivante (`standout()`, constantes `STAND_MIN` et `STAND_GAP`). Bascule dans les options (`optIcons`). Les noms de lieux n'ont plus de distance en km (« Secteur… », « Autour de… », « Région de… »). L'ancien système de rayon kilométrique (cercle et « Meilleurs coins ») est supprimé ; « Mes spots » (points enregistrés) est une autre fonction et reste.
- **Sorties sans trouvaille** : entrées de `spot.finds` portant `z:1` (bouton « Rien trouvé » du formulaire du spot et de la fenêtre ouverte depuis la carte). Toute lecture de `finds` doit filtrer `z` (compteur « 🧺 », `calibSummary`) ; `sortiesSummary` calcule les taux de trouvaille par niveau (seuil 55 ; verdict seulement avec ≥ 8 sorties évaluées dont ≥ 3 de chaque sorte, sur ≥ 3 jours). Le bilan ne modifie jamais le modèle.
- Trouvailles et sorties sont dans le `localStorage` de l'appareil : penser à « Exporter » (panneau des spots) de temps en temps.

## Travailler sur le projet

```
npm install            # une fois (jsdom, leaflet)
npm test               # validation des données + test de la page entière (25 vérifications)
```
Cycle recommandé : modifier → `npm test` → pousser → lancer **Actions > Captures d'écran** (branche `screenshots`, images bureau et mobile de la vraie page) → regarder les images.
Les captures s'obtiennent par `git fetch <dépôt> +screenshots:refs/remotes/shots/screenshots` (le `+` est nécessaire : la branche est réécrite à chaque exécution), puis `git archive refs/remotes/shots/screenshots | tar -x -C /tmp/shots`. Le fichier `console.txt` liste les erreurs du navigateur.
Les patchs se font par remplacement de texte exact : toujours contrôler `node --check` du script (`<script>` final) avant de pousser.

## Pièges connus (déjà rencontrés)

- **Clés de maille** : un flottant entier s'écrit `48.0` en Python et `48` en JavaScript. La page utilise `ckey()` ; `tests/validate_data.py` vérifie que toutes les mailles retrouvent forêt, masque et terrain. Ce défaut avait créé des bandes de forêt à 42°, 45°, 48° et 51° de latitude.
- **Précision des images IGN** : à 96 px le serveur gonfle le boisement ; garder 480 px (`research/sources-recoupees-oct2026.md`).
- **Réseau** : la sandbox ne joint que GitHub, PyPI, npm. Tout le reste passe par un workflow Actions (qui écrit son résultat dans le dépôt, car les journaux ne sont pas téléchargeables).
- **Pousser depuis un workflow** : toujours `for i in 1 2 3; do git pull --rebase && git push && break || sleep 5; done` (le workflow quotidien pousse aussi).
- **Données et pas de temps** : `data.json` contient 40 jours passés + 8 de prévision ; la page déduit « aujourd'hui » de la date de début (`st.off`).
- **Jeton GitHub** : jamais dans un fichier ni dans l'URL d'un `git remote` enregistré ; à révoquer après chaque session de travail.

- **`git add` avec un chemin absent abandonne tout** : dans un workflow, ajouter fichier par fichier (`if [ -e "$f" ]; then git add -f "$f"; fi`), sinon rien n'est commité.
- **Tests et âge des données** : le faux serveur de `page.test.js` recale `data.json` sur aujourd'hui (`start`, `generated`). Sans cela, l'appli affiche « Données anciennes » et deux tests de la vue « Toutes les espèces » échouent dès que le fichier a quelques jours.
- **Open-Meteo** : refuse trop de requêtes simultanées (429 « concurrent ») : attendre et réessayer, ne pas s'arrêter ; les requêtes horaires (température du sol) sont lentes (quelques secondes). Le quota gratuit pèse `lieux × jours/14 × variables/10`.
- **Workflow sur une branche** : un `workflow_dispatch` seul n'apparaît pas dans l'interface tant que le fichier n'est pas sur la branche par défaut. Utiliser un déclencheur `push` limité à un fichier de lancement (`paths:`), ou lancer par l'API.
- **Journaux Actions non téléchargeables** (domaine bloqué) : faire écrire au workflow sa progression dans le dépôt (commits réguliers), et un job annulé par délai ne lance pas ses étapes finales.

## Rigueur scientifique

Les paramètres par espèce sont documentés dans `research/` avec un niveau de preuve (étayé / partiel / estimé), affiché dans la fiche de l'espèce. Les scores sont un **indice de conditions réunies**, pas une probabilité de trouver : aucune validation sur des cueillettes réelles n'a été faite (`calibrate_gbif.py` prépare une comparaison saisons/altitudes avec GBIF). Ne jamais présenter un paramètre estimé comme étayé.

- **Banc d'essai GBIF** : `node tools/benchmark_meteo.js` (logique météo contre références simples, vrai `score()` en terrain neutre) puis `node tools/benchmark_candidats.js` (couches candidates) ; rapports `research/benchmark-meteo.md` et `research/benchmark-candidats.md`. Les tests purs sont dans `tests/benchmark.test.js` (lancé par la CI). Données : `research/meteo-obs.json.gz`, `meteo-cache.json.gz`, `meteo-candidats.json.gz` ; la collecte passe par le workflow `collecte-candidats.yml` (branche jetable `collecte-run`, déclenché par le fichier `research/lancer-candidats.txt` ; collecte complète ; Open-Meteo impose une limite horaire, relancer un passage si elle est atteinte).
- **Test de la saison** : `node tools/benchmark_saison.js` (formes de saison comparées sur 2024-2025 contre l'effort réel ; rapport `research/benchmark-saison.md`). État : la saison actuelle est très utile (la supprimer coûte 0,10 d'AUC), l'adoucir n'améliore rien ; centrer l'interpolation sur le milieu du mois est mitigé (+0,011 en moyenne, -0,014 pour le cèpe).
- **Test de l'habitat** : `python3 tools/habitat_attributs.py` (attributs de chaque observation, une seule fois) puis `node tools/benchmark_habitat.js` ; rapport `research/benchmark-habitat.md`. État : signal modeste (+0,038 d'AUC contre « forêt oui / non »), règles de dérivation validées hors région pour 5 espèces sur 7, et la règle « agglomération = score nul » pénalise le coprin chevelu, le polypore soufré et l'oreille de Judas (décision à prendre, c'est aussi une règle de prudence).
- **Aucune nouvelle couche n'entre dans `score()` sans avoir passé ce banc d'essai** (gain marginal, intervalle à 99 %, confirmation sur l'autre période). État : aucune des 15 couches candidates n'est qualifiée ; la température du sol est la piste la plus prometteuse (non prouvée).

## Règle de sécurité : sosies

Toute entrée de `SOSIES` (species.js) doit citer au moins une source de `SOURCES`. Ne jamais écrire ni laisser entendre qu une espèce n a « aucun sosie ». Ne pas ajouter de critère de distinction sans source.

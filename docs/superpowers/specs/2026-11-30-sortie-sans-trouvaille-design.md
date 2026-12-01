# Design : « Sortie sans trouvaille » (2026-11-30)

Statut : approuvé par l'utilisateur le 2026-11-30.

## Pourquoi
Améliorer la fiabilité de l'application pour un usage strictement personnel. Aujourd'hui seules les
réussites sont enregistrées (`finds`) : sans les sorties sans trouvaille, impossible de savoir si
l'indice discrimine (un score toujours haut paraîtrait bon).

## Objectifs
- Enregistrer en un geste « cherché ici, rien trouvé », avec le même instantané de score que pour
  une trouvaille (`findSnapshot`).
- Le bilan compare sorties avec et sans trouvaille.

## Hors périmètre
- Modifier le modèle automatiquement (jamais fait par le bilan, et ne le sera pas).
- Synchronisation entre appareils.

## À éviter absolument
Qu'une sortie vide soit comptée comme une trouvaille.

## Approches considérées
- A. Test hors ligne sur GBIF (score complet contre « pluie seule » et « saison seule ») : objectif
  mais limité à 3 espèces, lourd (rejouer `score()` sur météo historique). Projet distinct, à
  traiter ensuite.
- B. Sortie sans trouvaille : mesure la fiabilité pour ses espèces et ses coins ; lent.
- C. B d'abord, A ensuite. **Choisi** : chaque sortie non enregistrée est perdue, l'historique GBIF
  reste disponible.

## Décisions (choix de l'assistant, validés)
- Stockage : même tableau `spot.finds`, marqueur `z:1` ; export/import inchangés et compatibles.
- Piège : `renderFinds`, `calibSummary`, le compteur « 🧺 N trouvailles » et la ligne du dernier
  spot lisent tout `finds` ; tous doivent filtrer les entrées `z`.
- Interface : bouton « Rien trouvé » à côté de « Ajouter », dans le formulaire du spot et dans la
  fenêtre de saisie ouverte depuis la carte (`findq`). Même espèce, même date.
- Bilan : taux par niveau (« à 55+ : X trouvailles sur Y sorties ; en dessous : X sur Y »).
  Verdict seulement avec au moins 8 sorties évaluées dont 3 de chaque sorte, sur 3 jours ou plus.
  Aucun ajustement automatique du modèle.
- Le bilan signale le biais : l'utilisateur choisit où aller avec la carte, le bilan mesure donc la
  carte telle qu'il l'utilise.
- Méthode : branche, `node --check`, tests Node 20 avec nouvelles vérifications, puis `ci-run` et
  `/merges`.

## Laissé au réalisateur
Libellés exacts, présentation du taux par niveau, détails du balisage de `findq`.

## Limite connue
Données dans le `localStorage` de l'appareil : exporter de temps en temps.

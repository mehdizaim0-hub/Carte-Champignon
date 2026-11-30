# Sortie sans trouvaille — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** enregistrer des « sorties sans trouvaille » et les comparer aux trouvailles dans le bilan, pour mesurer si l'indice discrimine.

**Architecture :** une sortie vide est une entrée de `spot.finds` portant `z:1` (même instantané de score que `findSnapshot`). Un nouveau résumé pur `sortiesSummary` calcule les taux par niveau ; `calibSummary` (bilan existant des trouvailles) est conservé tel quel mais ignore les entrées `z`. Deux boutons « Rien trouvé » (formulaire du spot, fenêtre `findq`) créent ces entrées.

**Tech :** JavaScript classique (`app.js`, `index.html`), tests `tests/page.test.js` (jsdom, Node 20), CI GitHub Actions.

**Spec :** `docs/superpowers/specs/2026-11-30-sortie-sans-trouvaille-design.md` (branche `sortie-sans-trouvaille`).

## Contraintes globales
- Français partout (texte, commentaires) ; le bilan existant tutoie (« tes trouvailles ») : même ton.
- Identifiants HTML stables ; seul ajout : `fqNone`.
- Seuil de niveau : 55 (le même que `hi` dans `calibSummary`). Verdict « mesure » seulement si ≥ 8 sorties évaluées, ≥ 3 avec trouvaille, ≥ 3 sans, sur ≥ 3 jours distincts.
- Aucun ajustement automatique du modèle ; aucun paramètre de `species.js` touché.
- Travail sur la branche `sortie-sans-trouvaille`, jamais sur `main`. Jeton : jamais dans un fichier ni dans l'URL d'un `git remote`.
- Remplacement de texte exact, puis `node --check` des scripts ; tests sous Node 20, lancés détachés (~5 min) ; attendre par `until`, pas de `sleep` fixe.

## Points d'attention (Review Focus)
1. Une sortie vide ne doit jamais gonfler « 🧺 N trouvailles » ni le bilan des trouvailles (Tâches 1 et 2).
2. Import : `z` n'est conservé que s'il vaut exactement 1 ; anciennes sauvegardes (sans `z`) et valeurs fantaisistes (`"oui"`) restent des trouvailles (Tâche 1).
3. Sortie sans instantané (date trop ancienne, zone urbaine) : enregistrée sans `m`, exclue des taux, sans erreur (Tâche 1).
4. Même spot, même jour, deux espèces (une vide, une trouvée) : deux entrées indépendantes (Tâche 1).
5. « Rien trouvé » sans point sur la carte : la fenêtre se ferme, rien n'est enregistré (Tâche 3).

---

### Tâche 1 : couche de données

**Fichiers :** modifier `app.js` (`recordFind` ~l.1481, `calibSummary` ~l.1558, `spotsImport` ~l.1587) ; tests : `tests/page.test.js`.

**Interfaces :**
- Produit : `recordFind(lat, lon, spName, iso, q, empty?: boolean) -> {spot, find}` ; si `empty` vaut vrai, `find.z === 1` et `find.q === ""`.
- Produit : `sortiesSummary(finds) -> {n, nf, nz, days, hiN, hiF, loN, loF, verdict}` avec `verdict` ∈ `"insuffisant" | "mesure"`. Une entrée est évaluée si `f.m` a un `sc` fini. `n` = évaluées ; `nf` = évaluées sans `z` ; `nz` = évaluées avec `z` ; `days` = jours distincts (`f.d` ou `isoDay(f.ts)`) des évaluées ; `hiN`/`hiF` = évaluées à `sc >= 55` / dont trouvaille ; `loN`/`loF` = idem pour `sc < 55`.
- `calibSummary(finds)` : mêmes champs et même verdict qu'avant, calculés sans les entrées `z`.

- [ ] **Étape 1 : cloner et préparer** — `git -c http.extraHeader="Authorization: Basic $(printf 'x-access-token:%s' "$T" | base64 -w0)" clone --branch sortie-sans-trouvaille https://github.com/mehdizaim0-hub/Carte-Champignon.git && npm install`.

- [ ] **Étape 2 : écrire les tests qui échouent** dans `tests/page.test.js`, bloc « Trouvailles et modèle », juste après la vérification « import : date invalide remplacée… » et son nettoyage (`iso`, `CB`, `mk` sont déjà dans la portée) :
```js
const ent = (sc, z, i) => ({ ts: Date.now() - i * 864e5, d: iso(i % 4), m: { sc }, ...(z ? { z: 1 } : {}) });
const jeu = [...[70, 80, 60, 40].map((s, i) => ent(s, 0, i)), ...[65, 30, 20, 10].map((s, i) => ent(s, 1, i))];
const sm1 = w.sortiesSummary(jeu);
check('sorties : taux par niveau exacts (3/4 à 55+, 1/4 en dessous), verdict mesuré', sm1.n === 8 && sm1.nf === 4 && sm1.nz === 4 && sm1.hiN === 4 && sm1.hiF === 3 && sm1.loN === 4 && sm1.loF === 1 && sm1.verdict === 'mesure', JSON.stringify(sm1));
check('sorties : verdict insuffisant sous 8 évaluées, sous 3 vides, ou sur 2 jours ; entrée sans score ignorée',
  w.sortiesSummary(jeu.slice(0, 6)).verdict === 'insuffisant' &&
  w.sortiesSummary([...[70, 80, 60, 40, 75, 55].map((s, i) => ent(s, 0, i)), ...[30, 20].map((s, i) => ent(s, 1, i))]).verdict === 'insuffisant' &&
  w.sortiesSummary(jeu.map((e, i) => ({ ...e, d: iso(i % 2) }))).verdict === 'insuffisant' &&
  w.sortiesSummary([...jeu, { ts: Date.now(), d: iso(0), z: 1 }]).n === 8);
const cs = w.calibSummary([...mk([60, 70, 80, 65, 72, 58, 90, 61]), ...[10, 5, 20].map(sc => ({ ts: Date.now(), d: iso(0), z: 1, m: { sc } }))]);
check('bilan des trouvailles : les sorties sans trouvaille ne sont pas comptées', cs.n === 8 && cs.verdict === 'coherent', JSON.stringify(cs));
w.localStorage.removeItem('cm:spots:v1');
const rz = w.recordFind(47.0, 4.0, CB, iso(0), '2 kg', true), rg = w.recordFind(47.0, 4.0, 'Girolle', iso(0), '', false);
check('sortie vide : z=1, quantité vide, score conservé ; trouvaille sans z ; deux espèces, même spot et jour = deux entrées', rz.find.z === 1 && rz.find.q === '' && Number.isFinite(rz.find.m.sc) && rg.find.z === undefined && JSON.parse(w.localStorage.getItem('cm:spots:v1'))[0].finds.length === 2);
const rold = w.recordFind(47.0, 4.0, CB, iso(80), '', true);
check('sortie vide trop ancienne : enregistrée sans score, exclue des taux', rold.find.z === 1 && !rold.find.m && w.sortiesSummary([rold.find]).n === 0);
w.spotsImport(new w.File([JSON.stringify({ v: 1, spots: [{ lat: 44, lon: 3, name: 'Imz', ts: 1, finds: [{ ts: 1700000000000, d: '2023-11-14', sp: CB, q: '', z: 1, m: { sc: 30 } }, { ts: 1700000000000, d: '2023-11-14', sp: CB, q: 'y', z: 'oui', m: { sc: 61 } }, { ts: 1700000000000, d: '2023-11-14', sp: CB, q: 'z' }] }] })], 'z.json'));
await until(() => JSON.parse(w.localStorage.getItem('cm:spots:v1') || '[]').some(x => x.name === 'Imz'));
const imz = JSON.parse(w.localStorage.getItem('cm:spots:v1')).find(x => x.name === 'Imz').finds;
check('import : z conservé seulement s\'il vaut 1 ; anciennes entrées sans z', imz[0].z === 1 && imz[1].z === undefined && imz[2].z === undefined, JSON.stringify(imz));
w.localStorage.removeItem('cm:spots:v1'); w.renderMySpots();
```

- [ ] **Étape 3 : lancer les tests, constater l'échec** — `(npx -y -p node@20 node tests/page.test.js > /tmp/t.log 2>&1; echo EXIT=$? >> /tmp/t.log) &` puis attendre `EXIT=` dans le journal. Attendu : les 6 nouvelles vérifications échouent (`sortiesSummary` non défini), les autres passent.

- [ ] **Étape 4 : implémenter** (a) `recordFind(...)` : sixième paramètre `empty` ; si vrai, `o.z=1` et `q` forcé à `""` ; reste inchangé (spot créé au besoin, date plafonnée à aujourd'hui, `findSnapshot`). (b) `calibSummary` : ajouter `&&!f.z` au filtre existant. (c) `sortiesSummary` juste après `calibSummary`, d'après l'interface ci-dessus. (d) `spotsImport` : ajouter `if(f.z===1)o.z=1;` après la construction de `o`.

- [ ] **Étape 5 : `node --check` d'`app.js`, relancer les tests.** Attendu : `EXIT=0`, 6 nouvelles vérifications au vert.

- [ ] **Étape 6 : commit** — `git add app.js tests/page.test.js && git commit -m "Sorties sans trouvaille : données, bilan et import"`.

### Tâche 2 : affichage du bilan et du compteur

**Fichiers :** modifier `app.js` (`renderFinds` ~l.1567, ligne du compteur de `renderMySpots` ~l.1621) ; tests : `tests/page.test.js`.

**Interfaces :** consomme `sortiesSummary` et `z` (Tâche 1). Produit : aucun nouveau nom.

- [ ] **Étape 1 : tests qui échouent**, juste après ceux de la Tâche 1 (donc après leur nettoyage ; `ent` et `jeu` sont dans la portée), en terminant par `w.localStorage.removeItem('cm:spots:v1'); w.renderMySpots();` :
```js
const synth = f => w.localStorage.setItem('cm:spots:v1', JSON.stringify([{ lat: 47, lon: 4, name: 'Synth', ts: 1, finds: f.map(e => ({ ...e, sp: CB, q: '' })) }]));
const ouvre = () => { $('myspots').open = true; $('myspots').dispatchEvent(new w.Event('toggle')); w.renderMySpots(); };
synth(jeu); ouvre();
const mf2 = txt('myfinds'), sp2 = doc.querySelector('#myspl li').textContent;
check('bilan des sorties : taux par niveau et biais affichés', /à 55 et plus, 3 trouvailles sur 4 sorties/.test(mf2) && /en dessous de 55, 1 sur 4/.test(mf2) && /carte telle que tu l'utilises/.test(mf2), mf2);
check('compteur du spot : seulement les 4 trouvailles, sorties vides à part', /🧺 4 trouvailles/.test(sp2) && /Sans trouvaille : 4 sorties/.test(sp2), sp2);
synth([ent(70, 0, 0), ent(80, 0, 1), ent(30, 1, 2)]); ouvre();
check('bilan des sorties : pas assez de sorties, aucune conclusion', /Sorties : 3 évaluées \(2 avec trouvaille, 1 sans\)\. Il en faut au moins 8, dont 3 avec et 3 sans trouvaille, sur au moins 3 jours/.test(txt('myfinds')), txt('myfinds'));
synth([ent(70, 0, 0), ent(80, 0, 1)]); ouvre();
check('sans sortie vide : aucun paragraphe « Sorties » (comportement d\'avant)', !/Sorties :/.test(txt('myfinds')));
```

- [ ] **Étape 2 : lancer, constater l'échec** (comme Tâche 1, étape 3). Attendu : les 4 nouvelles vérifications échouent.

- [ ] **Étape 3 : implémenter.** `renderFinds` : (a) les lignes de la liste (6 plus récentes, toutes entrées) affichent « Rien trouvé » à la place de la quantité pour une entrée `z`, texte : `fmtDay(f.ts)+" · Rien trouvé · "+f.sp+" · "+s.name` ; (b) quand `sortiesSummary(...).nz>0`, ajouter un paragraphe `fc` après le bilan existant : si `verdict==="mesure"` → `"Sorties : à 55 et plus, "+hiF+" trouvaille(s) sur "+hiN+" sortie(s) ; en dessous de 55, "+loF+" sur "+loN+". Tu choisis où aller avec la carte : ce bilan mesure la carte telle que tu l'utilises. Le modèle n'est pas modifié."` (accords au pluriel comme dans le bilan existant) ; sinon → `"Sorties : "+n+" évaluée(s) ("+nf+" avec trouvaille, "+nz+" sans). Il en faut au moins 8, dont 3 avec et 3 sans trouvaille, sur au moins 3 jours : pas encore de conclusion."`. Compteur du spot : `fl` = entrées sans `z` ; si au moins une entrée `z`, ajouter un `div.fc` : `"Sans trouvaille : "+nz+" sortie"+(nz>1?"s":"")`.

- [ ] **Étape 4 : `node --check`, relancer les tests.** Attendu : `EXIT=0`, anciennes vérifications (dont « 1 trouvaille ») toujours vertes.

- [ ] **Étape 5 : commit** — `git commit -am "Sorties sans trouvaille : bilan et compteur"`.

### Tâche 3 : boutons « Rien trouvé »

**Fichiers :** modifier `index.html` (bloc `fq-btns` ~l.88), `app.js` (gestionnaire `fqOk` ~l.692, formulaire `finform` dans `renderMySpots` ~l.1625), `CLAUDE.md` (section Interface) ; tests : `tests/page.test.js`.

**Interfaces :** consomme `recordFind(..., true)`. Produit : bouton `#fqNone`.

- [ ] **Étape 1 : tests qui échouent.** (a) Formulaire du spot, juste après la vérification « bloc « Trouvailles et modèle » : score du jour… » et avant le commentaire `// import` :
```js
const nb = [...ff.querySelectorAll('button')].find(b => /Rien trouvé/.test(b.textContent));
check('formulaire du spot : bouton « Rien trouvé » à côté d\'« Ajouter »', !!nb);
if (nb) { nb.click(); await until(() => JSON.parse(w.localStorage.getItem('cm:spots:v1') || '[]')[0].finds.some(f => f.z === 1)); }
check('« Rien trouvé » du spot : entrée z, sans quantité, avec score', (z => !!z && z.q === '' && !!z.m)(JSON.parse(w.localStorage.getItem('cm:spots:v1'))[0].finds.find(f => f.z === 1)));
```
(b) Fenêtre depuis la carte, juste après la vérification « Échap ferme la fenêtre sans rien enregistrer » :
```js
$('actFind').click(); $('fqSp').value = 'Girolle'; $('fqNone').click();
await until(() => JSON.parse(w.localStorage.getItem('cm:spots:v1') || '[]')[0].finds.length === 3);
const sv3 = JSON.parse(w.localStorage.getItem('cm:spots:v1'));
check('« Rien trouvé » depuis la carte : entrée z (Girolle, sans quantité), fenêtre fermée, même spot', $('findq').hidden && sv3.length === 1 && sv3[0].finds.filter(f => f.z === 1).length === 1 && sv3[0].finds.find(f => f.z === 1).sp === 'Girolle' && sv3[0].finds.find(f => f.z === 1).q === '');
```
(c) Sans point : poser `w.__st.pt = null; w.__st.ptZ = null;` (comme le test existant),  `$('findq').hidden = false; $('fqNone').click();` puis vérifier `$('findq').hidden` et que le nombre d'entrées du spot est inchangé.

- [ ] **Étape 2 : lancer, constater l'échec.** Attendu : les 3 groupes échouent (`fqNone` absent).

- [ ] **Étape 3 : implémenter.** `index.html` : `<button type="button" class="btn" id="fqNone">Rien trouvé</button>` entre `fqOk` et `fqNo`. `app.js` : gestionnaire `$("fqNone").onclick` sur le modèle de `fqOk` (`if(!st.pt)return closeFindQ();` puis `recordFind(st.pt.lat,st.pt.lon,$("fqSp").value,$("fqDate").value,"",true)`, `closeFindQ()`, `spotSay("Sortie sans trouvaille enregistrée"+(r.find.m?" · modèle : "+r.find.m.sc+"/100":""))`) ; dans `renderMySpots`, bouton `nb` (`type="button"`, classe `btn`, texte « Rien trouvé ») ajouté par `form.append(sel,dt,q,ad,nb)`, qui appelle `recordFind(s.lat,s.lon,sel.value,dt.value,"",true)` (même garde `spotNear` que « Ajouter »). `CLAUDE.md` : trois lignes dans « Interface » (entrées `z:1` dans `spot.finds`, filtre obligatoire des lectures de `finds`, bilan `sortiesSummary` et son seuil) et une ligne rappelant d'exporter régulièrement (données dans le `localStorage`).

- [ ] **Étape 4 : `node --check` ; tests ; attendu `EXIT=0`** puis commit — `git add -A && git commit -m "Sorties sans trouvaille : boutons et documentation"` et `git push` (branche `sortie-sans-trouvaille`).

### Tâche 4 : validation en CI et fusion

**Fichiers :** créer (branche jetable `ci-run`) une copie de `.github/workflows/ci.yml` déclenchée sur cette branche.

- [ ] **Étape 1 :** créer `ci-run` depuis `sortie-sans-trouvaille`, y remplacer le déclencheur de la copie de `ci.yml` par `push` sur `ci-run` ; valider le YAML (`python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" ci.yml`). Attendu : aucune erreur.
- [ ] **Étape 2 :** pousser ; attendre la fin du run par l'API (`GET /repos/mehdizaim0-hub/Carte-Champignon/actions/runs?branch=ci-run`). Attendu : `conclusion: success`.
- [ ] **Étape 3 :** fusionner par `POST /repos/mehdizaim0-hub/Carte-Champignon/merges` avec `{"base":"main","head":"sortie-sans-trouvaille"}`, puis vérifier la CI de `main`. Attendu : `success`.
- [ ] **Étape 4 :** supprimer `ci-run` et `sortie-sans-trouvaille` (`DELETE /git/refs/heads/...`). Rappeler à l'utilisateur de révoquer le jeton.

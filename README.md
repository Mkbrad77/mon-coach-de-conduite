# Mon Coach de Conduite

Application web progressive (PWA) pour iPhone : un programme de 30 jours, de 15 à 20 minutes par jour, pour apprendre le Code de la route en pensant d'abord à la conduite réelle.
Elle fonctionne entièrement hors ligne après le premier chargement. Elle n'utilise ni IA, ni compte, ni service payant : tout le contenu est embarqué et l'adaptation est calculée sur l'appareil.

**En ligne :** https://mkbrad77.github.io/mon-coach-de-conduite/ (à ouvrir dans Safari sur iPhone, puis Partager → Sur l'écran d'accueil).

Contenu à jour au 14/12/2026 (dates de consultation des sources dans `content/sources.js`).

---

## 1. Ce que contient l'application

| Écran | Rôle |
|---|---|
| **Aujourd'hui** (accueil) | Séance du jour, série en cours, moyenne, jours faits ou restants, thèmes à retravailler, objectifs de la semaine |
| **Calendrier** | Les 30 jours (débloqués au fil de l'eau), révisions J7/J14/J21/J28, examen blanc J29, bilan final J30 ; relecture de chaque leçon |
| **Séance** | Leçon → illustration → situation pratique (tu réponds avant la correction) → quiz → renforts ciblés → simulation éventuelle → bilan |
| **Entraînement** | Simulations (9), entraînement par thème, « refaire mes erreurs », mélange adaptatif |
| **Examen** | Déroulé officiel de l'épreuve pratique, 32 vérifications intérieures et extérieures avec leur question de sécurité routière, 14 fiches de premiers secours, simulation d'oral |
| **Progrès** | Courbe des scores, maîtrise par thème, badges, historique des erreurs, examens blancs |
| **Réglages** | Installation sur iPhone, export et import de la progression, réinitialisation, sources officielles, note sur les illustrations |

**Volume de contenu :**
- 30 jours ;
- 187 questions de quiz, chacune avec la bonne réponse, une explication, la raison pour laquelle chaque autre réponse est fausse et la règle ;
- 30 situations pratiques ;
- 9 simulations de 3 étapes chacune ;
- 71 scènes illustrées et environ 75 panneaux dessinés ;
- 32 vérifications et 14 fiches de premiers secours.

**Nature des règles.** Chaque règle porte une étiquette :
- **Obligation** : ce que le Code impose ;
- **Recommandation** : un conseil de sécurité ;
- **Pratique** : un bon réflexe de conduite ;
- **Exception** : un cas particulier.

Quand un point n'est pas écrit tel quel dans le Code, il est présenté comme tel (par exemple « tolérance enseignée »).

**Adaptation (calculée sur l'appareil) :**
- chaque question passe par des boîtes de Leitner, de 1 à 5 ;
- la maîtrise d'un thème est une moyenne pondérée de tes 20 dernières réponses, les plus récentes comptant davantage ;
- un thème est jugé faible après au moins 3 réponses avec moins de 70 % de réussite ;
- un thème faible déclenche jusqu'à 3 questions de renfort par séance, sans décaler le calendrier ;
- les journées de révision piochent en priorité dans tes erreurs et tes thèmes faibles.

## 2. Arborescence

```
index.html               page unique (balises iOS, manifeste, icônes)
manifest.webmanifest
sw.js                    service worker GÉNÉRÉ (ne pas éditer à la main)
css/app.css              styles (clair/sombre, zones sûres de l'iPhone)
icons/                   icônes PNG générées
js/
  app.js                 routeur (#/...), accueil, calendrier, entraînement, progrès, réglages
  session.js             déroulé d'une séance et bilan
  sims.js                simulations
  examui.js              module examen pratique et oral
  engine.js              moteur : progression, Leitner, maîtrise, renforts, badges, objectifs
  store.js               sauvegarde IndexedDB, copie localStorage, export/import
  ui.js                  composants (question, retours, sources, illustrations)
  svg/signs.js           panneaux français en SVG (codes de la nomenclature)
  svg/scenes.js          générateur de scènes vues du dessus
content/
  week1.js … week4.js    les 24 journées de leçons
  program.js             assemble les 30 jours (révisions, examen blanc, bilan)
  simulations.js, exam.js, themes.js, sources.js
tools/
  serve.mjs              petit serveur statique local
  build-sw.mjs           génère sw.js (liste de pré-cache et version)
  make-icons.mjs         génère les icônes PNG (sans dépendance)
  validate-content.mjs   contrôle de cohérence du contenu
  e2e-offline.mjs        test de bout en bout hors ligne (Edge sans interface)
  gallery.html           galerie de développement : tous les panneaux et scènes
```

Il n'y a aucune dépendance npm : il suffit de Node 18 ou plus.

## 3. Lancer en local

```powershell
node tools/serve.mjs 8080
```
Ouvrir ensuite http://localhost:8080/.

**Après toute modification** du contenu ou du code, régénère le service worker (sinon les appareils garderont l'ancienne version en cache) :
```powershell
node tools/validate-content.mjs
```
```powershell
node tools/build-sw.mjs
```
La version du cache est une empreinte du contenu. Les appareils déjà installés affichent alors un bandeau « Nouvelle version disponible ».

**Autres commandes :**
- `node tools/make-icons.mjs` régénère les icônes.
- `node tools/e2e-offline.mjs ["chemin\vers\msedge.exe"]` lance le test complet. Les captures vont dans `tools/e2e-screens/` ou dans le dossier défini par la variable `E2E_OUT`.

## 4. Installer sur iPhone

Une PWA ne s'installe que depuis une adresse **HTTPS**. Il faut donc héberger le dossier sur un hébergement statique, par exemple GitHub Pages, Netlify ou Cloudflare Pages : on y envoie le dossier tel quel, sans étape de construction.

1. Ouvrir l'adresse dans **Safari** (pas un autre navigateur).
2. Attendre que l'accueil s'affiche : tout est alors mis en cache.
3. Toucher **Partager**, puis **Sur l'écran d'accueil**, puis **Ajouter**.
4. Lancer l'app depuis son icône. Elle fonctionne ensuite en mode avion.

La progression reste sur le téléphone. Pour la sauvegarder ou la transférer, utilise **Réglages → Exporter**, qui produit un fichier JSON.

> Sur iOS, les données d'une app web installée sur l'écran d'accueil sont conservées. Pense quand même à exporter de temps en temps : supprimer l'app de l'écran d'accueil efface ses données.

## 5. Format du contenu (pour l'enrichir)

**Une journée** (`content/weekN.js`) contient :
- `theme` et `title` ;
- `lesson` : `intro`, `rules` sous la forme `[[nature, texte]]` (nature `O`, `R`, `P` ou `E`), `when`, `mistakes`, `exceptions`, `examples`, `deeper`, `memo` ;
- `visuals` ;
- `situation` ;
- `quiz` ;
- `sources` ;
- `sim`, facultatif.

**Une question** a cette forme : `{ id:'d05-3', n:'notion', q, choices, answer:[index], explain, why:{index:'pourquoi faux'}, rule }`. Pour une réponse rédigée : `{ type:'short', expected, keys:[mots-clés] }`.

**Une illustration** est de l'un de ces types :
- `{ signs:['AB4','B14-50'] }` ;
- `{ scene:{ layout:'cross'|'round'|'road'|'motorway', opts, els:[…] } }` ;
- `{ photo:{ src, alt, credit } }`, déjà pris en charge : place les photos libres de droits dans un dossier `images/`, que `build-sw.mjs` ajoute automatiquement au cache.

Pour vérifier chaque scène visuellement, ouvre `tools/gallery.html`.

## 6. Tests réellement effectués (14/12/2026)

- **Contrôle du contenu** (`validate-content.mjs`) : identifiants uniques, réponses valides, explications et « pourquoi faux » présents, sources existantes, scènes et panneaux connus. **Réussi.**
- **Test de bout en bout** (`e2e-offline.mjs`) dans Microsoft Edge sans interface, avec un écran de 390×844 et l'identité d'un iPhone. **Tous les tests sont passés.** Il vérifie :
  - le premier chargement, l'activation du service worker et la mise en cache de 26 ressources ;
  - la séance du jour 1 faite **via l'interface** ;
  - la fermeture de l'onglet, l'arrêt du serveur et la coupure du réseau, puis la réouverture : l'accueil s'affiche et la progression est conservée ;
  - le jour 2 entièrement hors ligne ;
  - l'affichage hors ligne de tous les écrans ;
  - une simulation ;
  - une seconde réouverture hors ligne : la sauvegarde IndexedDB est bien relue ;
  - le parcours complet J3 → J30 hors ligne : révision de 12 questions, examen blanc de 40 questions, bilan de 15 questions ; renforts proposés sur 22 séances ; thèmes faibles détectés ; badges obtenus.
- **Relecture visuelle** : les 71 scènes et les panneaux ont été vérifiés dans la galerie, et les captures d'écran du parcours sur mobile ont été relues.

## 7. Limites connues

- **Pas testé sur un vrai iPhone ni dans Safari.** Les tests ont été faits dans Edge (Chromium) avec un écran et une identité d'iPhone. Les balises iOS (`apple-mobile-web-app-*`, icône 180 px, zones sûres) sont en place, mais l'installation réelle et le comportement hors ligne dans Safari restent à vérifier sur l'appareil.
- **Pas de vraies photos.** Les illustrations sont des scènes et panneaux dessinés en SVG. Ils sont libres de droits car créés pour le projet, mais schématiques. Le champ `photo` est prêt pour des images libres de droits (Wikimedia Commons par exemple).
- **Questions de l'examen pratique.** Elles reprennent les thèmes de la liste officielle, mais leur formulation n'en est pas la copie mot pour mot.
- **Sources à contrôler.** Deux sources sont marquées « à contrôler » (non vérifiées en ligne lors de la rédaction). Les règles changent : relis les sources officielles avant l'examen.
- **Pas de synchronisation entre appareils.** La progression est stockée sur l'appareil ; utilise l'export et l'import pour la transférer.
- **Simulations rédigées.** Le texte saisi dans les simulations rédigées n'est pas corrigé automatiquement. L'app compare avec la réponse attendue et les mots-clés, puis tu t'auto-évalues.
- **Calendrier.** Le jour suivant se débloque dès que le précédent est terminé. Rien n'empêche donc d'enchaîner plusieurs jours : le rythme d'un jour par jour repose sur toi. Les jours terminés restent consultables en relecture.

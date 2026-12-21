# Physica

[Ouvrir Physica](https://ismailadeh.github.io/Physica/) · [Laboratoire](https://ismailadeh.github.io/Physica/laboratoire/)

Site de formation en français pour un Master 2 de physique fondamentale. Le catalogue va du terminal aux logiciels de recherche. Il comprend 19 parcours, 56 modules et 117 leçons, soit environ 28 h 21 de lecture et de pratique guidée selon les durées indicatives. Les ateliers spécialisés servent d’introduction aux logiciels cités. Ils ne couvrent pas intégralement leurs manuels.

## Première utilisation

- Pour partir de zéro, suivre A → B → C → D. La touche Ctrl+K ou ⌘K ouvre la recherche plein texte, même au milieu d’une leçon. Utiliser les flèches et Entrée ou choisir une entrée à la souris.
- Pour préparer un stage de simulation, poursuivre avec G, H et N. Pour une expérience, commencer par Q et K après Python. Pour un mémoire, relier J, R et S aux travaux réalisés.
- Le marque-page sauvegarde un parcours ou une leçon. Le bouton de fin de leçon enregistre sa validation et permet de l’annuler. La progression, la dernière leçon, la vue, les favoris, le thème et le brouillon Python restent dans le stockage local de cette origine. Effacer les données du navigateur les supprime. Il n’y a ni compte, ni synchronisation, ni mesure d’audience.
- Les durées de lecture sont estimées, comme la durée totale avec exercices. La fin de la demande reçue s’arrête à Semantic Scholar. Le parcours S porte donc sur la veille bibliographique, la gestion des références, la lecture assistée et la vérification des sources.

## Essayer la version déjà construite

L’archive statique correspond à un site servi à la racine. Décompresser le ZIP dans un répertoire vide puis exécuter dans le dossier contenant index.html avec Python 3.

```bash
python3 -m http.server 3000 --bind 127.0.0.1
```

Ouvrir http://127.0.0.1:3000/ dans un navigateur moderne. L’ouverture directe en file:// ne prend pas en charge les modules et le service worker. Seule la version de production installe la PWA.

## Développement depuis les sources

Prérequis testés sur Linux avec Node 24, npm, curl et Chromium. Le premier lancement nécessite le réseau pour npm et les paquets Pyodide. Aucune clé d’API. Les commandes suivantes fonctionnent dans le répertoire du projet.

```bash
npm ci
npm run dev
```

L’adresse de développement est indiquée par Astro, généralement http://localhost:4321/. Pour tester le rendu final, arrêter le serveur de développement puis utiliser le mode production.

```bash
npm run check
npm run build
npm run verify
npm run preview
```

Dans un autre terminal, exécuter les tests de navigateur. Si Chromium n’est pas à /usr/bin/chromium, définir CHROME avec le chemin du binaire local ou installer le navigateur de Playwright avec npx playwright install chromium.

```bash
npm test
```

Pour tester sous un préfixe de dépôt, conserver BASE_PATH pour la compilation, la vérification et le serveur.

```bash
export BASE_PATH=/Physica
npm run build
npm run verify
npm run preview -- --port 4545
# Dans un autre terminal
URL=http://localhost:4545/Physica/ npm test
```

## Publication sur GitHub Pages

Le dépôt [IsmailaDEH/Physica](https://github.com/IsmailaDEH/Physica) contient les sources sur `main`. GitHub Pages sert la racine de `gh-pages` en mode **Deploy from a branch**. Cette branche contient les fichiers statiques et le marqueur `.nojekyll` nécessaire aux ressources sous `_astro/`.

À chaque envoi sur `main`, [Publier Physica](https://github.com/IsmailaDEH/Physica/actions/workflows/pages.yml) vérifie et compile le projet avec le nom du dépôt comme chemin de base. Le job de publication synchronise les fichiers vérifiés sur `gh-pages`, demande la construction Pages puis compare [la version déployée](https://ismailadeh.github.io/Physica/version.txt) à l’identifiant du commit source. On peut aussi relancer le workflow depuis Actions.

Pour publier une copie sous un autre nom, initialiser une branche `gh-pages` et la sélectionner dans **Settings → Pages → Deploy from a branch** avec le dossier racine. Le workflow utilise uniquement le jeton intégré de GitHub. Modifier les sources sur `main` car chaque publication remplace le contenu généré de `gh-pages`.

## Architecture et choix

| Élément | Implémentation |
| --- | --- |
| Site | Astro 5 statique, TypeScript strict, Tailwind CSS 4 et styles personnalisés. Les pages de cours sont lisibles sans exécution Python. |
| Cours | src/catalog.ts définit l’ordre des parcours. Les fichiers MDX de src/lessons sont ordonnés par lettre et numéro. Les métadonnées structurent les activités et le corps MDX contient l’explication. |
| Présentation | DM Sans, DM Mono, pictogrammes Lucide, illustrations SVG locales, formules KaTeX, coloration Shiki, carte d’accueil générée par un maillage mathématique illustratif. |
| Mouvement | Dessin du maillage dans un worker avec solution de repli sur canvas. Animation de fond sur le compositeur, pause manuelle et automatique hors champ. GSAP anime le filtrage. Les deux respectent la préférence de réduction des mouvements. |
| Recherche | src/pages/search.json.ts rassemble le texte intégral des MDX et les noms de parcours. FlexSearch est chargé à la demande. Les accents sont normalisés. |
| Laboratoire | src/pages/laboratoire.astro et src/scripts/lab.ts pilotent les trois ateliers. public/python-worker.js exécute Python indépendamment de l’interface. |
| Installation | scripts/runtime.mjs copie Monaco et Pyodide depuis npm et télécharge les paquets complémentaires de la distribution 0.27.7. Chaque archive est contrôlée par le SHA-256 de pyodide-lock.json. Ces fichiers reconstruits sont exclus de Git. |
| Hors ligne | scripts/offline.mjs ajoute le manifeste, les icônes et le service worker après la compilation. Chaque version du cache dépend du contenu distribué. Les fichiers de secours pour les polices anciennes sont exclus du cache, les WOFF2 utilisées sont incluses. |

### Périmètre hors ligne

Le site de production fait environ 68 Mio avant compression réseau, dont environ 55 Mio de Python et bibliothèques. Le premier accès télécharge les ressources en arrière-plan à faible priorité, y compris les pages non visitées. Lors des mises à jour suivantes, les fichiers de même chemin et de même empreinte sont repris depuis le cache précédent. Le nouveau cache devient actif après installation complète. Attendre **Disponible hors ligne** en pied de page avant de couper la connexion. L’installation nécessite HTTPS ou localhost, les service workers activés et un quota suffisant. En cas d’interruption, recharger en ligne. Un navigateur peut évincer le cache s’il manque de place. Les documentations externes, les services tiers et les logiciels de bureau conservent leurs propres prérequis.

### Laboratoire et limites

- **Python** propose 34 exemples exécutables avec Monaco, Pyodide, NumPy, Matplotlib, SciPy, pandas, SymPy et SQLite. Le champ de code est utilisable immédiatement. Le bouton **Éditeur Monaco** active ou désactive la coloration et les fonctions d’édition avancées. Il garde le texte et mémorise le choix sur cet appareil. Utiliser print pour les résultats. Les graphiques statiques sont rendus en PNG avec le moteur Agg. Le bouton Arrêter termine le worker. Les variables de l’exemple sont isolées entre exécutions, les modules et le système de fichiers virtuel peuvent persister jusqu’au rechargement. Un worker évite de bloquer la page mais ne garantit pas l’isolation de code hostile. Relire le code externe avant de l’exécuter.
- **Git** simule un graphe en mémoire avec branche initiale main. Les commits supposent un changement indexé. Essayer les boutons ou saisir git branch, switch, checkout, commit -m, merge, log, status, tag, reflog, reset --soft, revert ou rebase sur une branche linéaire. Les numéros représentent les commits. Les anciens sommets restent visibles. Il n’y a ni dépôt réel, ni système de fichiers, ni simulation des conflits de contenu, ni connexion à GitHub. Réinitialiser ou quitter la page efface le graphe.
- **Ising** utilise un réseau carré périodique de 48 × 48 spins, des propositions de site aléatoires avec remise et l’acceptation de Metropolis à champ nul. Un balayage correspond à 2 304 propositions. La courbe représente la valeur absolue de l’aimantation par site sur les 250 dernières mesures. Le premier aperçu effectue 140 balayages à T = 2,10. Réinitialiser applique la graine et le départ sélectionné. Ce générateur pseudo-aléatoire simple est destiné à la démonstration. La simulation ne calcule pas une température critique dans la limite thermodynamique.
- Les leçons sur MATLAB, Mathematica, COMSOL, VASP et les autres logiciels externes expliquent les manipulations sur une installation disponible. Certaines nécessitent une licence universitaire, du matériel, des versions ou des extensions distinctes. Le site lui-même ne dépend d’aucun abonnement. Les captures Python montrent les résultats dans le laboratoire. Les autres sont des captures des exemples annotés de Physica. Elles ne montrent pas les interfaces propriétaires.
- Les textes sont des ateliers pédagogiques. Les exemples sur les outils externes n’ont pas tous été exécutés dans leur logiciel cible. Valider unités, versions et hypothèses avant de réutiliser un résultat scientifique.

### Ajouter une leçon

Copier un MDX du même parcours, garder les champs et incrémenter le numéro sans changer les identifiants déjà utilisés. Le champ module regroupe les leçons contiguës. Renseigner un langage Shiki valide, le code, les étapes, l’exercice, le corrigé, les deux choix de quiz, la synthèse et les URL séparées par une espace. Mettre run à true seulement pour un script compatible avec les dépendances embarquées. Les calculs peuvent employer la syntaxe dollar de remark-math. Le gabarit commun src/pages/cours/[id].astro fournit le sommaire et les dix sections.

Après compilation, servir dist avec npm run preview puis exécuter npm run captures dans un autre terminal pour régénérer les captures avec Chromium. SKIP=1 npm run captures conserve les images existantes. Recompiler ensuite pour inclure les nouveaux PNG dans le cache. Les principales notices des dépendances sont dans public/licences et les paquets distribués.

## Contrôles de livraison

- npm run check vérifie les sources TypeScript et Astro. Le contrôle cible src pour exclure les distributions tierces de Monaco et Pyodide.
- npm run verify parcourt les HTML, contrôle les liens et ressources internes, les sections, la structure des quiz, les blocs Shiki et la présence de l’index. Il ne valide ni le contenu des liens externes ni la justesse physique des exercices.
- npm test visite le site avec Playwright, attend le cache puis coupe le réseau. Il couvre préférences, favoris, recherche, progression, calcul, tracé, branches, fusion, récupération, rebase, température et largeurs 375, 768 et 1 280 px.
- La commande npm run captures possède son propre contrôle d’erreurs Python. Les 34 exemples compatibles ont été exécutés. Les dimensions et la présence des 117 captures ont été contrôlées.

### Performances et audits Lighthouse

Au premier chargement, l’accueil intègre ses styles et réserve la place des illustrations du catalogue. Le navigateur décode les illustrations à l’approche de l’écran. Le worker dessine l’onde uniquement si le bandeau est visible et que ses dimensions ou son thème ont changé. Les autres pages partagent les styles du site sans charger les règles du bandeau. Les polices de l’interface sont des sous-ensembles latins WOFF2 de DM Sans et DM Mono. Le script optionnel `sh scripts/fonts.sh` les régénère après `npm ci` avec FontTools et Brotli installés. Les licences OFL figurent dans `public/licences`.

La progression initiale à zéro et l’exemple Python sont déjà présents dans le HTML. La page Favoris construit uniquement les lignes sélectionnées. Le laboratoire charge le code des ateliers Git et Ising à la première ouverture de chaque onglet. Ces modules restent inclus dans le cache hors ligne.

[Le workflow Lighthouse](https://github.com/IsmailaDEH/Physica/actions/workflows/lighthouse.yml) se lance après publication réussie ou manuellement sur main. Il vérifie la révision publique puis contrôle six pages représentatives sur GitHub Pages. L’accueil, le parcours A, la leçon C3, le laboratoire, les favoris et la progression couvrent les six gabarits.

Chaque URL dispose de sa propre machine GitHub Actions. Le workflow installe Chrome for Testing 159.0.8154.112 avec vérification SHA-256 pour que les six machines utilisent exactement le même navigateur. Pour le mettre à jour, modifier ensemble la version et l’empreinte de l’archive officielle Linux x64 dans le workflow. Aucun accès préalable à la page auditée n’est effectué sur cette machine. Le contrôle de version porte uniquement sur `version.txt`.

Les trois passages mobiles précèdent les trois passages sur ordinateur. Chaque audit ouvre une nouvelle instance de Chrome avec un profil vierge et les réglages standards de simulation Lighthouse. **Les 36 mesures doivent chacune dépasser 95 dans toutes les catégories, dès le premier passage.** Le rapport de chaque tâche indique tous les scores, le LCP, le temps de blocage total et le décalage de mise en page. Les fichiers HTML et JSON des passages individuels restent disponibles dans les artefacts pendant 14 jours, y compris en cas d’échec du seuil.

Pour relancer les mesures avec Chrome ou Chromium et les dépendances du projet installées, utiliser les commandes suivantes.

```bash
# Accueil public, trois mesures sur chaque profil
npm run lighthouse
# Une mesure par profil sur une version locale déjà servie
URL=http://127.0.0.1:3000/laboratoire/ RUNS=1 REPORTS=reports/lab npm run lighthouse
```

La commande enregistre les résultats dans `reports/lighthouse/` par défaut. Le code de sortie signale une erreur si un seul score est inférieur ou égal à 95. Le fichier `scores.json` récapitule chaque passage et les minimums par profil. Les mesures varient avec la machine, le réseau et la version de Chrome. Ces audits de laboratoire ne couvrent pas les 140 pages individuellement, les sessions personnalisées ou la conformité WCAG complète.

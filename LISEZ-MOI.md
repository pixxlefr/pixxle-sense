# Pixxle Sense · V1 bêta — 1.0.0-beta.1

[English documentation](docs/en/INSTALLATION.md) · **Français**

Distribution locale prête à intégrer. Aucun compte Pixxle Sense, CDN, modèle LLM ou
serveur de réponses n’est nécessaire. Les questions sont traitées sur le CPU
du visiteur, dans un Worker pour le widget et les adaptateurs. Le GPU n’est pas
utilisé dans cette bêta. Les vidéos, images distantes et liens contactent leurs
fournisseurs lorsqu’ils sont affichés ou ouverts.

## Essayer immédiatement

Décompresser l’archive, ouvrir un terminal dans son dossier et lancer :

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvrir http://127.0.0.1:8080 dans un navigateur moderne. Le chat fourni utilise
une petite documentation fictive, visible sur la page. Servir les fichiers en
HTTP(S) : un double-clic en `file://` ne suffit pas pour charger les Workers.

## Installer sur un site web

Copier **tout le dossier `web/`**, avec ses fichiers `assets/`, sur le site,
par exemple sous `/sense/`. Ajouter à la page :

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant appearance="search" response-mode="word"
  title="Comment pouvons-nous vous aider ?" root="main">
</sense-assistant>
```

L’attribut `root` doit viser la documentation réelle de votre page. Sans index,
Pixxle Sense lit le contenu accessible de cette page ; il ne connaît pas automatiquement
toutes les pages du site. Pour une documentation complète, produire l’index
ci-dessous et utiliser `index="/sense-index/index.json"` sur la balise.
Servir JS et JSON avec les bons types MIME. La CSP doit autoriser les scripts
locaux et les Workers (`worker-src 'self'`), ainsi que les domaines des médias
souhaités. Adapter le script inline à votre politique de nonce si nécessaire.

Changer `appearance="search"` en `appearance="button"` et ajouter `button-label="Ouvrir l’aide"` pour afficher un bouton. Les deux entrées ouvrent le même type de modal à 20 px des bords, arrondi et refermable. `response-mode="word"` anime les mots ; `instant` affiche immédiatement la réponse. La balise est utilisable en HTML ou dans une page PHP. Voir `PERSONNALISATION.md` pour tous les attributs et l’API JavaScript.

## Indexer sa documentation

Installer Node.js 22 ou supérieur sur votre ordinateur de préparation. Aucun
Node.js n’est requis sur l’hébergement du site.

```sh
node indexer/sense-index.mjs https://votre-site.fr/aide --include-path /aide --out sense-index
```

Copier le dossier `sense-index/` produit sur **le même domaine** que le chat.
Relancer cette commande puis remplacer l’index après une modification des docs.
`node indexer/sense-index.mjs --help` donne les limites, exclusions et sélecteurs.
L’indexeur lit des pages publiques HTML et leurs liens/sitemaps, sans cookies.
Un site dont la documentation apparaît uniquement après exécution JavaScript
peut nécessiter un export HTML. Vérifier le nombre de pages, les avertissements
et les preuves avant la mise en ligne.

Pour enrichir une capture existante sans la télécharger à nouveau :

```sh
node indexer/sense-index.mjs --from-index ancien/capture.json --out sense-index
```

L’index contient textes, sources, procédures, prérequis bornés, durées, liens et
médias. Son contrôle de cohérence est effectué au chargement. Ce contrôle ne
remplace pas la vérification éditoriale du contenu source.

## WordPress

Dans Extensions → Ajouter une extension → Téléverser, choisir le ZIP contenu
dans `wordpress/sense-local-1.0.0-beta.1.zip`, puis activer l’extension.
Dans une page, ajouter un bloc Code court :

```text
[sense_assistant title="Besoin d’aide ?" index="/sense-index/index.json"]
```

L’index est préparé avec la commande précédente puis téléversé sur votre site.
Pour essayer uniquement le contenu de la page courante :

```text
[sense_assistant root="main"]
```

Ne pas installer le ZIP général comme extension : utiliser le ZIP WordPress.
L’extension n’ajoute pas de robot d’indexation automatique dans l’administration.

## Personnaliser le chat

Deux styles sont proposés : `design="modern"` ou `design="glass"`, combinables avec `theme="light"` ou `theme="dark"`. `accent`, `background` et `color` règlent les couleurs en hexadécimal. Ces attributs fonctionnent aussi dans le shortcode WordPress.


Logo, titre, sous-titre, accueil, couleur, thème et mention Pixxle Sense / Pixxle sont configurables. Consulter `PERSONNALISATION.md` pour les options JavaScript et leurs équivalents dans le shortcode WordPress.

## Applications mobiles et natives

- **Swift iOS/macOS** : ajouter `swift/` comme package local dans Xcode,
  sélectionner `SenseKit`, puis suivre `swift/README.md` à partir de l’étape
  d’ajout du package. Les ressources sont déjà compilées. Minimum iOS 16.4 /
  macOS 13.3.
- **Kotlin Android** : copier `kotlin/sense-android-release.aar` dans `app/libs/`
  puis suivre son README à partir de la dépendance Gradle. Le projet source
  permet aussi de reconstruire l’AAR avec JDK 17 et SDK Android 35, en exécutant
  `./gradlew assembleRelease` depuis `kotlin/`. Android 26 minimum et WebView récente.
- **Capacitor** : copier tout `capacitor/` dans les ressources frontend,
  y compris `assets/` et `types/`, puis suivre le README à partir de la copie
  des fichiers. Aucun `npm run build:adapters` supplémentaire n’est nécessaire.
- **Windows / autres hôtes JavaScript** : le module autonome `core/sense-core.js`
  peut être embarqué dans un Worker de votre application. Il n’y a pas encore
  d’adaptateur .NET/WinUI dédié.

Les adaptateurs reçoivent `{index: votreIndexJSON}` ou `{pack: votrePackJSON}`
ou `{articles: vosArticles}` à l’initialisation. Préférer `index` pour conserver
le corpus enrichi. Ils exposent les réponses structurées ; l’application fournit
son interface et le rendu des médias. Les README d’origine mentionnent aussi la
reconstruction depuis le laboratoire ; les scripts du moteur sont déjà inclus ici.

## API sans interface

```js
import {loadSiteIndex,createConversation} from './core/sense-core.js';
const index = loadSiteIndex(indexJSON);
const chat = createConversation(index.pack, {contentCorpus: index.contentCorpus});
const response = chat.ask('Comment créer un compte ?');
console.log(response.answer, response.evidence, response.links, response.media);
chat.reset();
```

Cette API est synchrone : la placer dans un Worker si la fluidité de l’interface
le nécessite. La session de conversation doit être conservée entre les questions.

## Périmètre et vérifications

La compréhension relationnelle ajoutée à cette livraison est expérimentale et
principalement française. Les autres langues passent par les capacités limitées
du moteur documentaire existant. Pixxle Sense peut demander une précision ou ne pas
trouver de réponse. Il ne consulte pas l’état réel d’un compte, n’effectue pas
d’action métier et ne transforme pas un délai minimum en promesse de publication.
L’indexation extrait des informations explicites ; elle ne crée pas des règles
absentes des documents. La bêta ne constitue pas une compréhension générale.

Les tests automatisés, le contrôle du bundle et les essais de navigateur sont
décrits dans le rapport de vérification joint après préparation. Les essais sur
vos téléphones et votre WordPress restent nécessaires avant une mise en production.
Les évaluations synthétiques n’ont pas valeur de validation humaine indépendante.

## Licence et sources

Code et documentation technique : Apache 2.0, voir LICENSE et NOTICE.
Le modèle fourni est issu des données synthétiques de développement incluses.
La démonstration fictive est fournie sous la même licence. Les contenus réels
Pixxle Help et les médias tiers ne sont pas inclus dans cette archive communautaire.
Chaque intégrateur fournit son corpus et conserve les droits associés.

`source/` contient les sources nécessaires à cette livraison. Pour reconstruire :

```sh
cd source
npm ci
node release/build.mjs
```

Pour reconstruire aussi l’AAR et exécuter les tests Swift, sur un Mac équipé
des outils Apple, de JDK 17 et du SDK Android : `node release/build.mjs --native`.
Configurer `ANDROID_HOME` vers votre SDK Android. Sans cette option, les sources
Kotlin et le moteur compilé sont inclus, mais l’AAR reste à construire.

Le manifeste historique du laboratoire est conservé dans ces sources pour ne pas
modifier l’expérience initiale ; la version distribuée figure dans le
`package.json` et le `MANIFEST.json` à la racine de cette livraison.

## Site multilingue ou contenu anglais pour un site français

Voir [MULTILINGUE.md](MULTILINGUE.md) : index séparés par langue, import de traductions vérifiées, balise `lang="auto"` ou `lang="en"`, sélecteur dans le chat et shortcode WordPress.

## Nom public et compatibilité

Le produit se nomme désormais **Pixxle Sense**. Les identifiants techniques existants (`sense-assistant`, `sense_assistant`, `@pixxle/sense`, `SenseKit`) sont conservés : les intégrations actuelles continuent de fonctionner.

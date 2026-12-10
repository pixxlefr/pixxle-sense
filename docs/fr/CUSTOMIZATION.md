# Personnaliser le chat Pixxle Sense

[Documentation](README.md) · [English](../en/CUSTOMIZATION.md)

Ces options modifient uniquement la présentation. Elles ne changent ni le corpus ni le moteur. Les intégrations existantes continuent de fonctionner sans option supplémentaire.

## Balise HTML ou PHP : recherche ou bouton

Copier **tout** le dossier `web/` sous `/sense/`, puis inclure le script une seule fois par page. La balise fonctionne dans une page HTML comme dans le HTML produit par PHP.

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant
  index="/sense-index/index.json"
  appearance="search"
  response-mode="word"
  title="Aide du site"
  theme="light"
  accent="#7c3aed">
</sense-assistant>
```

Pour afficher un bouton à la place de la barre :

```html
<sense-assistant index="/sense-index/index.json"
  appearance="button" button-label="Ouvrir l’aide"
  response-mode="word" title="Aide du site">
</sense-assistant>
```

Chaque entrée ouvre une conversation dans un modal à **20 px des quatre bords**, avec un rayon de **20 px** et un bouton **Fermer**, sur ordinateur et sur mobile. La page complète fournie est une démonstration ; elle n’est pas imposée à votre site. Échap ferme le modal et le focus revient à l’entrée d’origine. La conversation reste disponible après fermeture.

La balise utilise `response-mode="word"` par défaut. `response-mode="instant"` affiche immédiatement toute la réponse. Le visiteur peut modifier ce choix dans le modal ; « Afficher tout » termine l’animation en cours. Les préférences système de réduction des animations sont respectées. Le mot à mot anime le texte déjà calculé ; il ne change pas le moteur ni les preuves. Liens, sources et médias ne sont pas animés.

Sans `index`, utiliser `root="#documentation"` pour lire seulement une zone de la page courante. Un index reste nécessaire pour répondre sur l’ensemble du site. Les attributs visuels sont `title`, `subtitle`, `logo`, `logo-alt`, `welcome`, `placeholder`, `accent`, `font-family`, `theme`, `brand`, `brand-url` et `branding`. Les attributs sont des textes, jamais du code.

PHP peut générer ces mêmes balises. Échapper les valeurs dynamiques placées dans les attributs avec `htmlspecialchars($valeur, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`. Aucun calcul de réponse n’a lieu en PHP : le navigateur charge l’index et exécute le Worker local. Servir le script, ses fichiers `assets/` et l’index en HTTP(S), avec des types MIME adaptés ; autoriser les modules locaux et `worker-src 'self'` dans la CSP.

Plusieurs balises peuvent coexister : chaque instance a sa propre conversation. Modifier ses attributs réinitialise son instance ; la retirer termine sa session. Après chargement, ses méthodes `open()`, `close()` et `submit(question)` permettent aussi de la piloter en JavaScript.

## Deux styles et une palette personnalisable

`design="modern"` est le style opaque par défaut. `design="glass"` propose un verre translucide avec flou d’arrière-plan de 48 px, saturation de 180 %, reflets et bord lumineux. La teinte principale est à 52 % en clair et 60 % en sombre ; le reste laisse traverser le fond flouté. Ce rendu web est inspiré des matériaux Apple, sans reproduire leur moteur natif de réfraction. Le style est indépendant de `theme="dark"` ou `theme="light"` : quatre combinaisons sont possibles.

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant index="/sense-index/index.json"
  appearance="search" design="glass" theme="light"
  accent="#7c3aed" background="#ffffff" color="#172131"
  response-mode="word" title="Aide du site">
</sense-assistant>
```

Le même style s’applique avec `appearance="button"`. Les attributs `accent` (boutons et focus), `background` (fond principal) et `color` (texte) acceptent uniquement les couleurs hexadécimales `#RGB` ou `#RRGGBB`. Les autres surfaces utilisent la palette clair/sombre du thème. Sans fond ou texte personnalisé, le thème fournit les valeurs par défaut. Le contraste du texte des boutons s’adapte à l’accent ; choisir soi-même des couleurs de fond et de texte suffisamment contrastées.

Le verre utilise les fonctions CSS du navigateur, sans image ni bibliothèque distante supplémentaire. Si le flou n’est pas pris en charge, le fond reste opaque. La préférence système de réduction de transparence retire le flou et opacifie le fond quand le navigateur la prend en charge. Les marges de 20 px et le bouton fermer sont conservés. Les vidéos tierces gardent leur propre présentation.

En JavaScript : `design: 'glass'`, `theme: 'light'`, `accentColor: '#7c3aed'`, `backgroundColor: '#ffffff'`, `textColor: '#172131'`. WordPress :

```text
[sense_assistant appearance="button" button_label="Ouvrir l’aide" design="glass" theme="light" accent="#7c3aed" background="#ffffff" color="#172131" response_mode="word" index="/sense-index/index.json"]
```

Changer les attributs d’une balise réinitialise sa conversation. Les contrôles de personnalisation de l’aperçu local sont destinés à comparer les rendus avant de copier la configuration dans son site.

## WordPress / Elementor

Installer le ZIP `wordpress/sense-local-1.0.0-beta.3.zip`, puis utiliser un bloc ou widget **Code court** :

```text
[sense_assistant title="Pixxle Help" subtitle="Votre assistant documentaire" logo="/wp-content/uploads/logo-pixxle.png" logo_alt="Pixxle Help" welcome="Bonjour ! Comment pouvons-nous vous aider ?" placeholder="Posez votre question sur Pixxle…" accent="#7c3aed" theme="light" brand="Pixxle Sense" brand_url="https://www.pixxle.io" index="/wp-content/uploads/sense/index.json"]
```

Remplacer le chemin du logo par l’URL réelle du fichier dans la médiathèque. Le shortcode configure chaque instance du chat ; aucun écran d’administration dédié n’est nécessaire ni fourni pour cette version.

| Attribut WordPress | Option JavaScript | Valeur par défaut |
| --- | --- | --- |
| `title` | `title` | WordPress : Pixxle Sense · Aide |
| `subtitle` | `subtitle` | Aucun sous-titre |
| `logo` | `logoUrl` | Aucun logo |
| `logo_alt` | `logoAlt` | Texte alternatif vide, logo décoratif |
| `welcome` | `welcomeMessage` | Posez une question sur le contenu de ce site. |
| `placeholder` | `placeholder` | Posez votre question… |
| `accent` | `accentColor` | #53ddae |
| `font_family` | `fontFamily` | system-ui, sans-serif |
| `theme` | `theme` | dark ; accepte light ou dark |
| `brand` | `brandingText` | Pixxle Sense, avec signature Pixxle |
| `brand_url` | `brandingUrl` | Aucun lien |
| `branding` | `showBranding` | true |

Pour masquer la mention visuelle : `branding="false"` dans WordPress ou `showBranding: false` en JavaScript. Une mention vide est aussi acceptée. Cela ne supprime pas les fichiers LICENSE et NOTICE de la distribution.

## Intégration web

```html
<div id="assistant"></div>
<script type="module">
import {mountSiteAssistant} from '/sense/sense-embed.js';
await mountSiteAssistant({
  container: document.querySelector('#assistant'),
  indexUrl: '/sense-index/index.json',
  title: 'Pixxle Help',
  subtitle: 'Votre assistant documentaire',
  logoUrl: '/images/logo-pixxle.svg',
  logoAlt: 'Pixxle Help',
  welcomeMessage: 'Bonjour ! Comment pouvons-nous vous aider ?',
  placeholder: 'Posez votre question sur Pixxle…',
  theme: 'light',
  accentColor: '#7c3aed',
  brandingText: 'Pixxle Sense',
  brandingUrl: 'https://www.pixxle.io',
  showBranding: true
});
</script>
```

Les textes sont affichés comme du texte, sans interprétation HTML. Les couleurs acceptent uniquement `#RGB` ou `#RRGGBB` ; une couleur invalide revient à la couleur par défaut. Le texte des boutons s’adapte à la luminosité de la couleur choisie.

Les URL de logo et de mention acceptent HTTP(S) ; en JavaScript, les chemins relatifs sont résolus par rapport à la page. Dans WordPress, utiliser une URL complète ou un chemin commençant par `/`. Un logo indisponible est retiré de l’affichage. Les liens s’ouvrent dans un nouvel onglet. Le logo Pixxle est embarqué localement sous forme vectorielle. La signature comporte un lien vers https://www.pixxle.io/ ; aucune requête vers Pixxle n’est déclenchée par son affichage. Un logo distant charge son hébergeur ; une CSP doit autoriser cet hébergeur.

L’interface est isolée dans un Shadow DOM pour limiter les conflits avec le thème du site. Les applications Swift/Kotlin qui construisent leur propre interface appliquent leur identité visuelle dans cette interface native ; ces options concernent le widget web, y compris son utilisation dans une WebView ou Capacitor.


## Présentation par l’API JavaScript

Pour les nouvelles intégrations JavaScript, utiliser `trigger: 'search'` ou `trigger: 'button'` : les deux ouvrent le modal à 20 px des bords. `buttonLabel` règle le texte du bouton ; `responseMode: 'word'` active le mot à mot (par défaut `instant` dans cette API pour compatibilité). Les anciennes options restent disponibles. `presentation: 'search'` affiche cette barre ; `display: 'inline'` ouvre les réponses dans la page et `display: 'dialog'` ouvre un grand panneau modal, plein écran sur mobile. Sans ces options, le chat intégré existant est conservé.

```js
const assistant = await mountSiteAssistant({
  container: document.querySelector('#assistant'),
  indexUrl: '/sense-index/index.json',
  trigger: 'search',
  responseMode: 'word',
  title: 'Aide du site',
  placeholder: 'Que souhaitez-vous savoir ?',
  theme: 'light'
});
```

WordPress / Elementor :

```text
[sense_assistant appearance="search" response_mode="word" title="Aide du site" theme="light" index="/wp-content/uploads/sense/index.json"]
[sense_assistant appearance="button" button_label="Ouvrir l’aide" response_mode="word" index="/wp-content/uploads/sense/index.json"]
```

Le panneau conserve la conversation lorsqu’on le ferme. Échap ou « Fermer » ferme la fenêtre modale et rend le focus au contrôle d’origine. « Nouvelle conversation » efface le contexte de discussion. Les sources, liens et lecteurs multimédias restent ceux du corpus documentaire.

### Raccorder une barre de recherche existante

Le développeur conserve son formulaire et transmet la question à `submit`, qui ouvre l’interface et affiche la réponse. `ask` reste l’API de réponse sans affichage ; `open()` et `close()` pilotent la présentation. Ne raccorder que le formulaire destiné à Pixxle Sense, afin de conserver les autres recherches du site.

```js
const form = document.querySelector('#recherche-aide');
const field = form.querySelector('input[name="q"]');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!field.value.trim()) return;
  await assistant.submit(field.value);
});
```

La barre incluse reste disponible. L’intégration charge toujours les fichiers statiques et l’index du site ; les réponses sont calculées dans le navigateur.

Le style `glass` utilise des boutons en pilule et des boutons circulaires de 44 px pour fermer et envoyer. Les icônes conservent un libellé accessible.

La saisie `glass` forme une capsule centrée de 900 px maximum, avec bouton intégré et focus discret sur le bloc complet. Sa largeur s’adapte aux petits écrans.

`lang="auto"` (par défaut) ou `lang="en"` sélectionne la langue à partir d’un `index="/sense-index/languages.json"`. Un sélecteur apparaît si plusieurs corpus sont disponibles. Voir [Indexation multilingue](MULTILINGUAL.md).

## Signature Pixxle

Par défaut, le pied du chat affiche « Pixxle Sense », le logo officiel fourni et « © année en cours - Pixxle ». Seul le logo forme un lien accessible vers https://www.pixxle.io/, ouvert dans un nouvel onglet sans transmission du référent. Le dessin vectoriel est embarqué dans le widget, sans chargement distant, et suit la couleur du thème. Le fichier original `pixxle-logo.svg` accompagne la distribution.

`logo` / `logoUrl` personnalise toujours l’identité du site dans l’en-tête ; il ne remplace pas la signature de l’éditeur du moteur. `brand` et `brand-url` personnalisent le texte adjacent. `branding="false"` (WordPress ou balise HTML) ou `showBranding: false` (JavaScript) masque le pied complet ; un `brand` vide conserve également le comportement antérieur de masquage. La signature visuelle reste configurable ; les fichiers LICENSE et NOTICE sont conservés dans la distribution. Les marques et le logo restent distincts de la licence du code, comme indiqué dans NOTICE.

### Format de la signature

La signature par défaut est « Pixxle Sense [logo Pixxle] — © année en cours - Pixxle ». Seul le logo pointe vers https://www.pixxle.io/. Le copyright est en gras et l’année est calculée à l’ouverture du widget avec l’horloge de l’appareil.

## Soutenir le projet

Nous vous conseillons de conserver la signature **Pixxle Sense [logo Pixxle] — © année en cours - Pixxle** visible dans votre intégration, avec le lien du logo vers [Pixxle](https://www.pixxle.io/). C’est une façon de remercier l’équipe Pixxle Developer et de faire découvrir le projet à d’autres développeurs.

Il s’agit d’une recommandation, pas d’une condition supplémentaire à Apache 2.0. Le masquage du pied de page reste possible ; les obligations de conservation des mentions légales prévues par la licence restent applicables.

Le widget réinitialise aussi les styles hérités du site (police, alignement, interligne et transformations du texte). Son interface conserve ainsi sa propre apparence. Utilisez les attributs de personnalisation de SENSE pour changer le thème, les couleurs ou le logo ; une police appliquée sur le site ou directement sur `<sense-assistant>` ne modifie pas la police interne du widget.

## Police personnalisée

La police se choisit explicitement avec `font-family` en HTML, `font_family` dans le shortcode WordPress ou `fontFamily` en JavaScript. Cela conserve l’isolation des autres styles du site. Par défaut : `system-ui, sans-serif`.

Pour Pixxle Help, ajoutez cet attribut à votre balise existante :

```html
<sense-assistant font-family="Nunito, sans-serif" index="/sense-index/languages.json"></sense-assistant>
```

WordPress :

```text
[sense_assistant font_family="Nunito, sans-serif" index="/sense-index/languages.json"]
```

JavaScript : `fontFamily: 'Nunito, sans-serif'` dans les options de `mountSiteAssistant`.

Nunito doit déjà être chargée par le site via sa feuille de style ou une déclaration `@font-face` au niveau de la page. SENSE ne télécharge aucune police automatiquement. Si elle est absente, le navigateur utilise `sans-serif`. Vous pouvez héberger vos fichiers de police sur votre propre serveur ; aucun service externe n’est nécessaire. Le réglage s’applique aux réponses, titres, champs et boutons ; il ne modifie pas les textes intégrés aux images et lecteurs vidéo externes.

## Demandes de précision

Lorsqu’une réponse demande de préciser la situation, les choix radio restent disponibles si les sujets sont distincts. Les pages sources sont aussi accessibles directement. Si plusieurs passages portent le même titre, SENSE affiche les liens des pages correspondantes sans doublons, avec leur chemin pour les distinguer. Une demande trop générale peut toujours nécessiter une précision écrite.

## Bulles et présentation du chat (bêta 5)

Les options suivantes s’ajoutent aux thèmes clair/sombre et aux designs `modern`/`glass`. Sans `chat-style`, l’apparence précédente est conservée.

```html
<sense-assistant
  index="/sense-index/languages.json"
  appearance="search" theme="light" design="modern"
  font-family="Nunito, sans-serif"
  chat-style="bubbles" bubble-radius="22" message-gap="16"
  conversation-width="800"
  user-bubble-color="#ede9fe" user-text-color="#452475"
  answer-bubble-color="#ffffff" answer-text-color="#172131"
  response-mode="word">
</sense-assistant>
```

- `chat-style` : `auto` (compatibilité), `bubbles` ou `plain` (texte sans fond).
- `bubble-radius` : arrondi des bulles, de 0 à 40 pixels.
- `message-gap` : marge verticale des messages, de 8 à 40 pixels.
- `conversation-width` : largeur maximale, de 480 à 1200 pixels ; les petits écrans restent fluides.
- Les quatre couleurs acceptent un code hexadécimal `#RGB` ou `#RRGGBB`. Choisissez des couples texte/fond suffisamment contrastés. Une couleur explicite est opaque, y compris avec le design verre ; omettez-la pour garder la palette du thème.

WordPress :

```text
[sense_assistant index="/sense-index/languages.json" appearance="search" theme="light" chat_style="bubbles" bubble_radius="22" message_gap="16" conversation_width="800" user_bubble_color="#ede9fe" user_text_color="#452475" answer_bubble_color="#ffffff" answer_text_color="#172131"]
```

API JavaScript : mêmes options en camelCase (`chatStyle`, `bubbleRadius`, `messageGap`, `conversationWidth`, `userBubbleColor`, `userTextColor`, `answerBubbleColor`, `answerTextColor`) dans `mountSiteAssistant`. La police doit déjà être chargée par le site. Les styles restent isolés dans le Shadow DOM. L’indexation et les réponses sont indépendantes de la présentation.

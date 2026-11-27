# Pixxle Sense pour WordPress — première intégration bêta

Chat documentaire local, sans LLM ni API d’IA. Le moteur fonctionne sur le CPU du visiteur dans un Web Worker. WordPress distribue les fichiers ; aucun calcul de réponse PHP n’est ajouté. Le code est sous Apache-2.0 ; les contenus et marques conservent leurs droits respectifs.

## Installation

1. Utiliser l’archive WordPress de la distribution courante. Pour reconstruire cette version depuis ses sources : `npm ci`, puis `node release/build.mjs`.
2. Dans WordPress : **Extensions → Ajouter une extension → Téléverser une extension**, choisir `wordpress/sense-local-1.0.0-beta.4.zip`, puis activer.
3. Ajouter un bloc **Code court / Shortcode**, ou le widget **Shortcode** d’Elementor, dans une page publiée :

```text
[sense_assistant subject="Mon produit" title="Comment pouvons-nous vous aider ?"]
```

Prérequis déclarés : WordPress 6.5+, PHP 7.4+, navigateur moderne compatible avec les modules JavaScript ES2022 et les Workers. Aucun Node.js n’est nécessaire sur l’hébergement WordPress ; Node sert à préparer la distribution et l’index sur la machine de l’éditeur.

## Contenu de la page ou documentation complète

**Sans index**, Pixxle Sense lit uniquement le HTML de la page affichée. Il privilégie `[data-sense-content]`, `main`, `[role="main"]`, puis `article`, avec repli sur `body`. Un sélecteur explicite permet de délimiter le guide :

```text
[sense_assistant subject="Mon produit" root=".entry-content"]
```

Le sélecteur doit exister sur la page. Navigation, formulaires et éléments `data-sense-ignore` sont écartés. Vérifier le contenu extrait avec son thème ; ne pas utiliser cette collecte pour publier des informations privées.

**Pour toute la documentation**, préparer un index avec l’indexeur existant, sur son ordinateur :

```sh
npm run index:site -- https://example.org/aide \
  --include-path /aide --out public/sense-index
```

Héberger ensuite le fichier généré `index.json` sur le même domaine, par exemple en le déposant via SFTP dans `wp-content/uploads/sense/`, puis utiliser :

```text
[sense_assistant subject="Mon produit" index="/wp-content/uploads/sense/index.json"]
```

L’index doit être accessible publiquement en JSON. Le shortcode refuse les URL d’index hors origine ; schéma, domaine et port doivent correspondre. Le navigateur vérifie aussi cette origine. Régénérer et republier l’index lorsque les articles changent. Cette extension ne programme pas encore d’indexation automatique lors de l’édition des articles. Le guide complet de l’indexeur se trouve dans `WEB_INTEGRATION.md` du projet.

Les réponses conservent les sources, liens, images et lecteurs vidéo reconnus par le moteur. Ces médias peuvent charger les services de leurs fournisseurs ; les questions ne sont pas envoyées à un service d’IA par Pixxle Sense. Les autres scripts installés sur le site restent sous la responsabilité de l’éditeur.

## Personnalisation

Les attributs `logo`, `logo_alt`, `title`, `subtitle`, `welcome`, `placeholder`, `accent`, `theme`, `brand`, `brand_url` et `branding` personnalisent chaque chat. Exemple :

```text
[sense_assistant title="Pixxle Help" logo="/wp-content/uploads/logo.png" accent="#7c3aed" theme="light" brand="Pixxle Sense" index="/wp-content/uploads/sense/index.json"]
```

Utiliser `branding="false"` pour masquer la mention visuelle. Voir `PERSONNALISATION.md` à la racine de la distribution pour toutes les options.

## Compatibilité et limites

- Conserver **tout** le dossier de l’extension : le module importe un Worker et d’autres fichiers locaux.
- Exclure les fichiers Pixxle Sense de la concaténation ou de la réécriture des modules par un optimiseur/CDN si celui-ci casse leurs chemins relatifs.
- Une politique CSP doit autoriser les scripts et Workers locaux et, si utilisés, les images et lecteurs des fournisseurs de médias. L’extension ne modifie pas la CSP du site.
- Le thème doit appeler les hooks WordPress habituels, notamment `wp_footer`. Le chargement est demandé seulement lorsqu’un shortcode est rendu.
- Il s’agit du même moteur extractif : il peut manquer une formulation, demander une clarification ou refuser faute de preuve. Ce n’est pas une compréhension générale de toutes les langues.
- Aucun écran de réglages, bloc Gutenberg spécifique, crawl PHP, télémétrie ou publication dans le catalogue WordPress n’est ajouté.

## Validation locale

`npm run test:wordpress` vérifie la syntaxe PHP et le contrat du shortcode avec des fonctions WordPress simulées. `node release/build.mjs` construit la distribution actuelle et son archive WordPress. La page `examples/wordpress.html` permet de vérifier le module livré et son vrai Worker dans un navigateur (`npm run dev`). Ces contrôles ne remplacent pas une activation dans une installation WordPress réelle avec son thème, Elementor, ses caches et sa CSP.

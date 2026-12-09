# WordPress et Elementor — installation pas à pas

> Bêta 2 : [télécharger la distribution](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.2). Voir [la migration bêta 2](BETA2.md).


[Documentation](README.md) · [English](../en/WORDPRESS.md)

WordPress sert les fichiers du chat ; les réponses sont calculées dans le navigateur du visiteur. Prérequis déclarés : WordPress 6.5+, PHP 7.4+ et navigateur moderne compatible avec les modules ES2022 et Workers.

## 1. Installer l’extension

1. Utilisez le ZIP **`sense-local-1.0.0-beta.2.zip`** fourni dans `wordpress/` de l’archive complète bêta 2. Il est aussi disponible dans les **Assets** de la [release bêta 2](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.2).
2. Dans WordPress, ouvrez **Extensions → Ajouter une extension → Téléverser une extension**.
3. Choisissez ce ZIP, cliquez sur **Installer**, puis **Activer**. N’installez pas le ZIP général comme extension.
4. Créez ou modifiez une page. Ajoutez un bloc **Code court** dans Gutenberg ou un widget **Code court / Shortcode** dans Elementor.

## 2. Essayer sur le contenu de la page

La page doit contenir une véritable documentation. Ajoutez :

```text
[sense_assistant title="Besoin d’aide ?" lang="fr" root="main"]
```

Publiez la page et ouvrez-la côté visiteur. Posez une question portant sur son contenu. `main` doit exister et contenir la documentation de votre thème. Si nécessaire, remplacez-le par un sélecteur comme `.entry-content` ou la classe du conteneur Elementor concerné. Sans index, le chat ne connaît que cette page. Menus, formulaires et zones `data-sense-ignore` sont exclus de l’extraction.

## 3. Indexer toute votre documentation

1. Téléchargez et décompressez aussi la **distribution complète**, qui contient `indexer/`.
2. Installez Node.js 22+ sur votre poste ou serveur et vérifiez `node --version`.
3. Ouvrez le terminal dans le dossier contenant `indexer/`.
4. Remplacez l’URL et le périmètre dans cette commande :

```sh
node indexer/sense-index.mjs https://example.com/help --include-path /help --out ./sense-index
```

Pour une documentation répartie sur tout le site Pixxle Help :

```sh
node indexer/sense-index.mjs https://help.pixxle.io --out ./sense-index
```

5. Attendez la fin et contrôlez les pages, langues, statistiques et avertissements. Le [guide d’installation](INSTALLATION.md) détaille les budgets et le test local.

L’extension ne contient pas de robot PHP ni de planification d’indexation dans l’administration. L’indexeur peut fonctionner directement sur un serveur Node.js ; il n’est pas nécessaire de l’exécuter sur votre poste.

## 4. Publier l’index sur WordPress

1. Par SFTP ou le gestionnaire de fichiers de votre hébergeur, créez `wp-content/uploads/sense/` dans l’installation WordPress.
2. Copiez-y **le contenu complet** du dossier généré `sense-index/`, en conservant les sous-dossiers. Vous devez obtenir `wp-content/uploads/sense/languages.json`, puis par exemple `wp-content/uploads/sense/fr/index.json`.
3. Ouvrez `https://votre-site/wp-content/uploads/sense/languages.json` dans le navigateur : le JSON doit être accessible sans connexion. Si WordPress est sous `/blog`, adaptez aussi ce chemin.
4. Remplacez le shortcode de la page par :

```text
[sense_assistant title="Besoin d’aide ?" index="/wp-content/uploads/sense/languages.json" lang="auto" appearance="search" response_mode="word"]
```

5. Publiez, purgez le cache de la page si nécessaire et testez côté visiteur une question documentée. Vérifiez la source et les liens proposés.

Le protocole, l’hôte et le port des JSON doivent correspondre à ceux du site WordPress. Utilisez votre URL de publication réelle : les redirections vers un autre domaine peuvent bloquer le chargement. Le transfert du dossier se fait par les fichiers de l’hébergement, pas par un téléversement individuel des JSON dans la médiathèque.

## 5. Choisir l’apparence

Pour un bouton et le thème glass :

```text
[sense_assistant title="Besoin d’aide ?" index="/wp-content/uploads/sense/languages.json" lang="auto" appearance="button" button_label="Ouvrir l’aide" response_mode="word" design="glass" theme="light" accent="#7c3aed"]
```

Voir [Personnalisation](CUSTOMIZATION.md) pour le logo, les couleurs et les textes, et [Multilingue](MULTILINGUAL.md) pour plusieurs URL et langues. Un plugin de traduction WordPress n’est pas obligatoire.

## 6. Mettre à jour et vérifier

Après modification des docs, relancez l’indexeur, transférez tout le nouveau dossier et purgez les caches des JSON. Rechargez le chat pour démarrer avec le nouvel index.

Conservez tous les fichiers de l’extension. Si un plugin d’optimisation casse le chargement, excluez ses modules et Workers de la concaténation et de la réécriture. Le thème doit appeler les hooks WordPress habituels, dont `wp_footer`. La CSP doit autoriser les scripts et Workers locaux ainsi que les médias utilisés ; l’extension ne la modifie pas.

La bêta a passé des contrôles PHP et 40 vérifications de shortcode **simulées**. Cela ne vaut pas une activation sur un WordPress réel. Vérifiez votre thème, Elementor, les caches et la CSP sur votre site avant production ; voir [Vérifications](VERIFICATION.md). Aucun écran de réglages dédié ni bloc Gutenberg spécifique n’est fourni.

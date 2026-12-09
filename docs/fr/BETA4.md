# Bêta 4 — index général et contexte de rubrique

[Documentation](README.md) · [English](../en/BETA4.md)

## Installation simple

1. Téléchargez `sense-1.0.0-beta.4.zip` dans les [Assets de la release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.4).
2. Sauvegardez vos fichiers déployés et vos index.
3. Remplacez tout le dossier `web/`, Workers compris, ou installez `sense-local-1.0.0-beta.4.zip` pour WordPress. Conservez votre configuration et votre personnalisation.
4. Depuis la distribution extraite, avec Node.js 22 ou supérieur, lancez par exemple :

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ \
  --url https://help.pixxle.io/en \
  --max-pages 500 --max-depth 8 --max-total-bytes 100000000 \
  --out ./sense-index
```

5. Téléversez tout le dossier généré `sense-index/` à la racine publique du site.
6. Configurez **tous** les widgets sur `index="/sense-index/languages.json"`. Dans WordPress, utilisez le champ ou attribut `index` de votre intégration. Un ancien widget visant `/sense-index/apps/pixxle-places/languages.json` doit donc être reconfiguré si vous choisissez l’index général.
7. Purgez les caches des modules, Workers et JSON. Vérifiez le manifeste, ses fichiers FR/EN et une conversation depuis chaque rubrique.

Les limites de crawl restent configurables ; consultez `crawl-report.json` pour les pages indisponibles et avertissements de budget. Plusieurs URLs de départ et les alternances `hreflang` restent pris en charge. La commande ne publie rien sur le serveur.

## Comment le contexte intervient

Chaque index de langue contient une structure `sense-site-structure/1` : documents, branches d’URL et liens entre contenus indexés. Le widget transmet automatiquement l’URL de la page actuelle, y compris après un changement d’URL dans une application web.

Quand plusieurs réponses obtiennent le même meilleur score, le moteur privilégie les documents de la page, ses liens de contenu ou sa branche. Les liens génériques répétés sont filtrés par une heuristique de fréquence. La navigation globale du crawler ne sert pas à attribuer un sujet aux documents. Une page d’accueil ou une origine étrangère ne force pas de préférence.

**Le contexte ne restreint pas le corpus.** Une règle de validation située ailleurs reste accessible ; un meilleur résultat documentaire conserve sa priorité. Les preuves exactes, contraintes de vocabulaire et refus restent applicables. Cette évolution ne constitue pas une compréhension universelle du site.

## Compatibilité et scopes

Les anciens index restent lisibles : la structure est reconstruite localement depuis les articles validés. Une nouvelle indexation permet de récupérer les derniers contenus et de conserver les métadonnées dans les fichiers. Aucune traduction automatique n’est ajoutée.

`--scope nom=/chemin` reste disponible pour un corpus volontairement restreint ; répétez le nom pour plusieurs chemins. Ces index se trouvent dans `sense-index/apps/nom/`. Ils ne peuvent répondre à partir de documents exclus. Voir [les commandes avancées](BETA3.md). Aucun dossier `apps/` n’est créé sans scope explicite et un index manquant ne déclenche pas de remplacement silencieux.

Pour le cœur portable, `createConversation(pack, {pageUrl: "https://example.com/apps/guide"})` active cette préférence. Le protocole JSON natif accepte aussi `pageUrl` à l’initialisation. Les appels existants sans cette option restent compatibles ; les adaptateurs Swift, Kotlin et Capacitor sont conservés.

## Fonctionnalités conservées et vérification

FR/EN/ES, multi-URL, `hreflang`, liens, images, vidéos, choix de clarification, thèmes, couleurs, police chargée par le site, isolation CSS, mode immédiat/mot à mot, WordPress et ponts natifs restent présents.

Le 9 décembre 2026, une nouvelle capture de Pixxle Help a récupéré 255 pages (151 FR, 104 EN). Seize cas FR/EN et quatre relances ont été vérifiés avec le cœur distribué et leurs preuves exactes. Le chat a été essayé sur deux rubriques partageant un index, avec accès à un guide transversal. Cinq erreurs du site source sont signalées dans le rapport de crawl.

Les tests synthétiques couvrent aussi l’espagnol. Ils ne constituent pas une validation humaine indépendante. La publication GitHub ne déploie pas cette version sur Pixxle Help. Voir [les limites](VERIFICATION.md).

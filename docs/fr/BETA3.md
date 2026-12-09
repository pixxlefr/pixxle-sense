# Bêta 3 — indexation et sélection documentaire

[Documentation](README.md) · [English](../en/BETA3.md)

Cette version conserve le moteur local sans LLM. Les archives des bêtas précédentes restent disponibles.

## Correctifs

- L’action nommée dans le titre principal d’un guide est prioritaire sur une action mentionnée dans le corps d’une procédure différente.
- Les sections d’un même document fournissent le contexte manquant ; le chemin de la source peut identifier le produit. Les mots inconnus restent des contraintes, et chaque réponse conserve ses preuves exactes.
- Les index par rubrique se génèrent explicitement depuis une capture unique avec `--scope nom=/chemin`, sans nouveau crawl pour chaque rubrique.
- `crawl-report.json` expose les statuts, erreurs, avertissements et chemins des index de rubrique. Les pages indisponibles déclenchent un avertissement visible.
- Un index introuvable affiche son chemin et son statut HTTP. Le widget ne remplace pas silencieusement le corpus demandé par l’index général.

## Installer la mise à jour

1. Téléchargez `sense-1.0.0-beta.3.zip` dans les [Assets de la release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3).
2. Sauvegardez le dossier web et les index déployés.
3. Remplacez tout le dossier `web/`, y compris ses Workers, ou installez le ZIP du plugin WordPress bêta 3. Ne mélangez pas les versions.
4. Générez les index avec les exemples ci-dessous et téléversez **tout** le dossier `sense-index/`, y compris `apps/`.
5. Purgez les caches des modules, Workers et JSON, puis vérifiez les manifestes et le chat FR/EN.

## Un crawl, plusieurs rubriques

Exemple générique : les chemins décrivent le contenu à inclure dans la rubrique, et non les pages de départ du crawl.

```sh
node indexer/sense-index.mjs https://example.com/fr/help --url https://example.com/en/help --scope catalog=/fr/help/catalog --scope catalog=/en/help/catalog --max-pages 500 --out ./sense-index
```

L’index général est conservé à `sense-index/languages.json`. L’index de rubrique est généré à `sense-index/apps/catalog/languages.json`. Utilisez ce dernier chemin dans l’attribut `index` du widget de la rubrique. Plusieurs occurrences du même nom ajoutent des chemins au même corpus ; les noms différents créent des corpus distincts. Les préfixes respectent les limites de segments : `/help/catalog` n’inclut pas `/help/catalog-other`.

Les pages doivent avoir été découvertes et autorisées par les filtres du crawl. Une rubrique vide fait échouer la commande avant l’écriture des index. Pour régénérer les rubriques depuis une capture existante :

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json --scope catalog=/fr/help/catalog --scope catalog=/en/help/catalog --out ./sense-index
```

Ajoutez aussi les chemins des guides transversaux nécessaires ; un article de gestion peut appartenir à une autre section du site. L’outil ne devine pas une taxonomie universelle et ne crée pas automatiquement des rubriques sans configuration.

## Exemple Pixxle Help / Places

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ --url https://help.pixxle.io/en --scope pixxle-places=/par-service/pixxle-places --scope pixxle-places=/en/par-service/pixxle-places --scope pixxle-places=/pixxle-places --scope pixxle-places=/en/pixxle-places --scope pixxle-places=/pixxle-business-manager/articles/ajouter-ou-revendiquer-votre-fiche-detablissement-sur-pixxle --scope pixxle-places=/en/pixxle-business-manager/articles/add-or-claim-your-business-listing-on-pixxle --max-pages 500 --max-depth 8 --max-total-bytes 100000000 --out ./sense-index
```

Après téléversement, contrôlez `/sense-index/apps/pixxle-places/languages.json` et les cibles FR/EN qu’il référence. Changer les fichiers locaux ne les téléverse pas sur le serveur.

## Erreurs et limites

Une erreur HTTP 404 ou 500 est une réponse du site source. SENSE la signale et poursuit les autres pages ; il ne répare pas les routes du site. Les pages avec connexion, les redirections externes et les contenus exclus ne sont pas importés en contournant ces restrictions. Un crawl sans avertissement de budget ne démontre pas une couverture exhaustive.

Pas de traduction automatique, d’OCR, de transcription vidéo ou de rendu JavaScript. Les contrôles synthétiques et essais sur Pixxle Help constituent des données de développement, pas une validation humaine indépendante. Voir [les vérifications](VERIFICATION.md).

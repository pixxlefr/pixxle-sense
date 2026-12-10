# Bêta 5 — pertinence et bulles personnalisables

Bêta publique du 10 décembre 2026. La publication sur GitHub est distincte du déploiement sur votre site.

Le classement tient compte de l’objet qui suit l’action dans les titres, conserve les noms explicitement demandés même s’ils apparaissent dans le titre du site et rattache les relances de téléchargement à la documentation active. Ces mécanismes sont partagés entre les corpus, sans réponse codée pour Pixxle Help.

Les bulles, leurs couleurs, leur arrondi, leur espacement et la largeur du chat sont configurables en HTML, JavaScript et WordPress. Voir [personnalisation](CUSTOMIZATION.md).

Pour migrer depuis la bêta 4, remplacer le dossier `web/` complet (Worker compris), ou mettre à jour le plugin WordPress complet. Purger le cache du site/CDN. Les index existants restent compatibles : aucune réindexation obligatoire pour ces corrections. Conserver les réglages et l’index général `languages.json`. Les fonctionnalités multilingues, médias, liens, choix de clarification et accès aux autres rubriques sont conservées.

Les essais sur les exemples ayant révélé les erreurs sont des tests de régression, pas une mesure indépendante de compréhension générale. Le site de production n’est pas modifié par la préparation de cette version.

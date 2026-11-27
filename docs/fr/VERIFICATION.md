# Vérifications et limites — 1.0.0-beta.1

[Documentation](README.md) · [English](../en/VERIFICATION.md)

Cette première bêta publique a été préparée le **27 novembre 2026**. Les contrôles décrivent des comportements précis ; ils ne garantissent pas toutes les réponses ni toutes les intégrations.

## Contrôles reproductibles du dépôt public

Depuis un clone, avec Node.js 22 ou supérieur :

```sh
npm ci
npm run typecheck
npm run build
npm test
```

La commande de test exécute **23 contrôles** : 14 sur les langues, l’indexation et la conversation ; 9 sur le widget, la signature, la configuration et l’animation. GitHub Actions construit le widget, le cœur portable, l’indexeur et les Workers, puis exécute ces contrôles synthétiques. Ils ne constituent pas une validation humaine indépendante.

Les archives complètes, le ZIP WordPress et leurs empreintes SHA-256 sont publiés dans [la version](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.1). Les empreintes des assets GitHub ont été comparées aux fichiers locaux.

## Contrôles complémentaires réalisés pour la bêta

- Indexation réelle de Pixxle Help : 33 pages, 198 sections, 98 médias et 307 liens structurés, sans avertissement. Création de compte avec vidéo et ajout d’établissement retrouvés. Cette capture ne fournissait que du français.
- Vérification du CLI, du cœur et des Workers sur des corpus synthétiques FR/EN/ES, avec preuves exactes, plusieurs entrées, budgets partagés, déduplication, `hreflang`, variantes régionales, règles robots et même origine.
- Imports de contenu, rejet des traductions périmées, sélection de langue et réinitialisation de la conversation contrôlés.
- Syntaxe PHP et 40 contrôles de shortcode dans un environnement WordPress simulé.
- Deux tests Swift sur macOS ; compilation de l’AAR Android avec SDK 35. Un avertissement Kotlin d’API dépréciée subsistait.
- Contrôles navigateur de l’interface, des thèmes, de la signature, du passage français/anglais et du chargement d’un lecteur YouTube.

Les vérifications locales dépendant de captures privées ne sont pas toutes reproductibles depuis le dépôt public ; ces captures ne sont pas distribuées.

## Limites connues

L’analyse relationnelle enrichie concerne actuellement le français. Anglais et espagnol utilisent des vocabulaires symboliques limités. Les cas synthétiques ne mesurent pas une compréhension générale ni une qualité validée par des utilisateurs indépendants.

La relance réelle **« Tu as une vidéo pour me guider ? »** n’a pas été résolue, bien que la réponse de création de compte joigne déjà sa vidéo. Toutes les formulations conversationnelles ne sont pas couvertes.

Le moteur ne traduit pas automatiquement, n’effectue pas d’opérations sur les comptes et ne consulte pas leur état réel. Une empreinte de traduction protège la capture utilisée, mais ne détecte pas un changement du site sans nouvelle indexation.

Une activation de l’extension sur un WordPress réel, l’exécution du pont Android sur appareil, un essai sur téléphone physique et la lecture complète des vidéos ne sont pas établis par ces contrôles. Validez votre thème, Elementor, les caches, la CSP, les lecteurs et les appareils cibles avant production.

Le corpus réel Pixxle Help et les annotations réservées restent exclus de la distribution communautaire.

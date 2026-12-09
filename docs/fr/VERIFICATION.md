# Vérifications et limites — 1.0.0-beta.4

[Documentation](README.md) · [English](../en/VERIFICATION.md)

Bêta 4 préparée le 9 décembre 2026. Les vérifications et leurs limites sont détaillées ci-dessous.

## Contrôles reproductibles

```sh
npm ci
npm run check:headers
npm run typecheck
npm run build
npm test
```

La suite couvre l’indexation multi-entrée et `hreflang`, les partitions FR/EN/ES, la provenance exacte, les imports, les Workers web et natifs, le cœur portable, les archives et leurs empreintes, les liens de clarification et les options du widget. Douze régressions supplémentaires couvrent l’extraction CMS, les FAQ, tableaux et titres, les paragraphes de procédure, les ressources locales et les relances FR/EN/ES.

Un contrôle historique nécessite l’archive privée de l’expérience 1 ; il est explicitement ignoré quand cette archive est absente. Aucun résultat de cette expérience n’a été modifié. Les réponses attendues du test final réservé n’ont pas été consultées.

Une capture réelle de Pixxle Help est utilisée localement pour les vérifications exploratoires. Elle n’est pas incluse dans la distribution communautaire. Ces tests de développement ne constituent pas une validation humaine indépendante.

La suite automatisée comporte 70 contrôles : 69 réussites et un contrôle historique ignoré. La nouvelle capture réelle du 9 décembre contient 151 pages françaises et 104 anglaises. Le crawl signale cinq pages indisponibles (deux HTTP 500, deux HTTP 404 et une redirection externe).

Seize cas réels FR/EN et quatre relances de validation passent avec le cœur distribué et la vérification des preuves exactes. Les essais navigateur confirment que deux rubriques partagent un index en privilégiant leurs guides respectifs, tout en retrouvant un guide transversal. Les tests synthétiques couvrent le contexte FR/EN/ES, les partitions, les anciens index, les changements d’URL, le transport Worker et les scopes explicites. Aucun corpus espagnol réel n’a été validé. Ce sont des contrôles de développement ; certaines formulations peuvent encore recevoir un refus.

## Vérifications distinctes

Le build produit les modules web, le plugin WordPress, les ressources Worker et les sources des adaptateurs Swift/Kotlin/Capacitor. Les tests de Worker natif ne constituent pas une compilation native ni un essai sur appareil. Swift, Android, lecture complète des vidéos, CSP et caches doivent être vérifiés sur leurs cibles respectives. Cette version ne contient pas d’AAR précompilé nouvellement validé.

Les vérifications antérieures en production concernaient la bêta 2. La bêta 4 a été testée localement avec une nouvelle capture réelle ; elle n’a pas encore été déployée sur Pixxle Help. Après téléversement, vérifier les manifestes, leurs cibles, les caches et le chat réel. Voir [le guide bêta 4](BETA4.md).

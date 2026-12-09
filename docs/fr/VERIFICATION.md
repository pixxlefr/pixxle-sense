# Vérifications et limites — 1.0.0-beta.2

[Documentation](README.md) · [English](../en/VERIFICATION.md)

Bêta 2 préparée le 9 décembre 2026. Les vérifications et leurs limites sont détaillées ci-dessous.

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

Le chat local a été vérifié dans le navigateur sur le corpus réel : procédure de création de compte, lecteur YouTube français et relance vers les deux boutiques. La parité entre extraction DOM et HTML a également été vérifiée. Le lecteur a chargé ; la lecture complète de la vidéo n’a pas été testée. Les 55 contrôles automatisés donnent 54 réussites et un contrôle historique ignoré.

## Vérifications distinctes

Le build produit les modules web, le plugin WordPress, les ressources Worker et les sources des adaptateurs Swift/Kotlin/Capacitor. Les tests de Worker natif ne constituent pas une compilation native ni un essai sur appareil. Swift, Android, lecture complète des vidéos, CSP et caches doivent être vérifiés sur leurs cibles respectives. Cette version ne contient pas d’AAR précompilé nouvellement validé.

Pixxle Help en production a été retesté le 9 décembre 2026 avec les modules corrigés (151 pages FR, 104 pages EN). Les parcours FR/EN testés passent : choix de validation, relances, changement de sujet, procédures de compte, lecteurs vidéo dans la bonne langue, liens des boutiques et refus hors domaine. L’espagnol n’était pas disponible dans le sélecteur de production. Certains libellés configurés et la légende vidéo restent français en mode anglais. La lecture complète et l’affichage mobile n’ont pas été vérifiés. Les détails et limites d’extraction figurent dans [le guide bêta 2](BETA2.md).

Le correctif a été testé localement avec l’index FR effectivement publié : demande de validation, sélection radio et réponse sourcée. Sept contrôles supplémentaires couvrent les cartes associées, les trois choix FR/EN/ES, la conservation des vraies contradictions et le changement de sujet. Ces fichiers corrigés ont ensuite été vérifiés en production.

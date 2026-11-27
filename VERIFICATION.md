# Vérification de Pixxle Sense 1.0.0-beta.1 — 27 novembre 2026

[English documentation](docs/en/VERIFICATION.md) · **Français**

Première bêta de distribution, issue de la bêta de développement 15. La numérotation publique repart à 1.

Cette livraison comprend plusieurs URL de départ sur une même origine et une capture complète pour les reconstructions hors réseau. Elle conserve les corpus séparés par langue, l’import de traductions fournies par l’éditeur, un sélecteur de langue et l’interface française/anglaise/espagnole. La session anglaise évite les normalisations relationnelles réservées au français. Il ne s’agit pas d’un traducteur automatique.

## Contrôles

- 31 tests Node : distribution, corpus séparés, parcours multi-entrées FR/EN/ES, limites globales et déduplication, import, empreinte source périmée, chemins externes refusés, sélection de langue, chargement du seul corpus choisi, conversation française/anglaise/espagnole et personnalisation/animation existantes, fidélité du logo et lien de signature.
- Ajout d’un site HTTP de contrôle : découverte des alternates `hreflang` présents uniquement dans l’en-tête, priorité de `html lang`, repli autoréférent, variantes régionales, respect de robots/nofollow et de l’origine. Questions, suivis et abstentions vérifiés dans chaque partition ; preuves exactes. Vérification du cœur portable et des Workers web/natif sur les mêmes corpus.
- Indexation réseau réelle de `https://help.pixxle.io` : 33 pages, 198 sections, 98 médias, 307 liens structurés, sans avertissement. Création de compte (avec vidéo jointe) et ajout d’établissement retrouvés depuis ce nouvel index. Le site capturé fournit uniquement du français.
- Intégrité des 66 fichiers figés de l’expérience 1 vérifiée. Aucun test final réservé utilisé pour ajuster cette livraison.
- TypeScript : `tsc --noEmit` réussi.
- PHP : syntaxe vérifiée et 40 contrôles de shortcode dans un environnement simulé, dont `lang` et les libellés personnalisés.
- Swift : 2 tests sur macOS réussis ; Android : compilation AAR réussie avec SDK 35. Un avertissement Kotlin relatif à une API dépréciée subsiste.
- Navigateur (contrôle réalisé en bêta 11, widget conservé) : création de compte depuis le corpus français réel avec lecteur YouTube chargé, passage à English, conversation réinitialisée, réponse anglaise complète et libellés anglais. Les traductions de démonstration sont rédigées par IA, sans validation humaine.
- Les interactions et dimensions des styles moderne / glass ont été vérifiées dans les bêta 6 à 10. Cette livraison conserve ces styles ; aucun nouveau contrôle sur téléphone physique n’est revendiqué.

## Reproduire

Depuis le laboratoire, après construction :

```sh
node --import tsx --test tests/locales/*.test.mjs
node --test release/runtime/publisher.test.mjs release/runtime/branding.test.mjs release/runtime/word-reveal.test.mjs release/runtime/element-options.test.mjs release/verify.test.mjs
npm run test:wordpress
node node_modules/typescript/bin/tsc --noEmit
```

Les tests de laboratoire utilisant la capture Pixxle restent locaux. Sources distribuées : `npm ci`, puis `node release/build.mjs`. Avec les outils natifs requis : `node release/build.mjs --native`.

## Limites

Ces contrôles vérifient le fonctionnement des langues et des imports, pas une compréhension générale multilingue ni une validation humaine indépendante. L’analyse relationnelle enrichie concerne le français ; les capacités documentaires en anglais et espagnol restent celles d’un moteur symbolique au vocabulaire fini. Les cas de contrôle synthétiques sont rédigés par IA et ne constituent pas une mesure indépendante de qualité. Le suivi « Tu as une vidéo pour me guider ? » reste non résolu dans le contrôle réel, même si la vidéo est jointe à la réponse de création de compte : les formulations conversationnelles ne sont pas toutes couvertes. Une traduction importée doit être relue avant publication. L’empreinte vérifie le texte capturé, pas les modifications d’un site qui n’a pas été réindexé.

Les tests de prévol ont également été relancés contre le ZIP décompressé de distribution.

Aucune activation sur WordPress réel, aucun test sur téléphone physique et aucune lecture complète de vidéo effectués. La CSP, les caches, le thème et les lecteurs tiers restent à vérifier sur chaque site cible. Aucune publication distante effectuée.

Les sources et la démonstration fictive sont distribuées. Les captures réelles Pixxle et les données réservées restent dans le laboratoire local.

Bêta 14 : signature Pixxle contrôlée dans le navigateur en glass sombre et clair, changement de langue sans suppression du logo ni du copyright. Les vérifications d’indexation précédentes sont conservées.

# Bêta 2 — migration et périmètre

[Documentation](README.md) · [English](../en/BETA2.md)

Candidate locale du 9 décembre 2026. La bêta 1 reste conservée ; cette candidate n’est pas encore publiée sur GitHub.

## Améliorations

- Texte visible des pages CMS utilisant des `div` et `span`, questions/réponses en `details`/`summary`, listes de définitions et lignes de tableaux.
- Chemin des titres conservé, pour distinguer deux sous-sections portant le même nom. Paragraphes distincts et listes ordonnées conservées ensemble.
- Procédures réunissant les paragraphes d’une même section dont le titre porte l’action demandée, jusqu’à 12 000 caractères. Chaque passage conserve sa preuve ; la section suivante reste séparée.
- Liens et médias attachés au passage local, avec légende et langue déclarée quand disponibles. Les badges d’action adjacents gardent leur lien.
- Même extraction pour la capture DOM et l’indexeur Node.js.
- Relances commençant par « Et », « And » ou « Y » recentrées sur le document courant lorsque celui-ci répond à tous leurs termes. Un nouveau sujet explicite reste possible.
- Vidéos explicitement dans une autre langue écartées des réponses. Les anciennes ressources sans langue restent compatibles : elles nécessitent une nouvelle indexation pour bénéficier du tri.

## Correctif après les essais en production

Les cartes « À lire aussi » sont conservées pour découvrir leurs liens, mais exclues des passages de réponse dans les régions HTML reconnues. Les anciens index restent utilisables grâce à un filtre sur leurs titres de navigation FR/EN/ES ; une nouvelle indexation applique aussi le correctif à l’extraction. Deux règles réellement distinctes restent signalées comme contradictoires.

Une demande de confirmation de validation propose trois boutons radio : confirmation reçue, aucune confirmation ou « Je ne sais pas ». Le choix ne vérifie pas l’état du compte : il représente uniquement la déclaration de l’utilisateur. Aucun délai de publication n’est déduit d’un délai de revendication.

## Mettre à jour Pixxle Help

1. Conservez une copie des fichiers `web/` et de l’index en production pour revenir à la bêta 1.
2. Décompressez l’archive complète `sense-1.0.0-beta.2.zip` dans un nouveau dossier. Utilisez son indexeur ; `--from-index` seul ne peut pas retrouver les informations perdues dans l’ancien HTML.
3. Depuis ce dossier, indexez de nouveau le site. Cette commande reste bornée ; ajustez les budgets selon les avertissements :

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ --url https://help.pixxle.io/en --max-pages 500 --max-depth 8 --out ./sense-index
```

4. Contrôlez les pages, les langues, les erreurs, les troncatures et les avertissements. La découverte suit les liens, le sitemap et `hreflang` ; un contenu non lié ou rendu uniquement par JavaScript peut rester absent.
5. Si le site charge directement les modules, remplacez **tout** le dossier `web/`, y compris `assets/` et les Workers. Si vous utilisez réellement l’extension WordPress, remplacez l’extension avec `wordpress/sense-local-1.0.0-beta.2.zip` à la place. Ne combinez pas des fichiers de versions différentes.
6. Transférez tout le dossier `sense-index/` à l’emplacement existant, avec `languages.json`, `fr/`, `en/` et les autres langues générées. Gardez l’attribut `index` actuel si son URL ne change pas.
7. Purgez les caches des modules, Workers et JSON, y compris le CDN et un éventuel service worker. Rechargez la page dans une nouvelle session.
8. Confirmez que la mise à jour est terminée : les essais sur le site en production pourront alors commencer. Aucun déploiement sur Pixxle Help n’a été effectué pendant la préparation locale.

## Limites

Extraire davantage ne signifie pas comprendre n’importe quel contenu. Le moteur utilise des vocabulaires et raisonnements bornés. Les tableaux sont lus par lignes ; il n’interprète pas toutes les relations entre cellules. Pas d’exécution JavaScript côté indexeur, d’OCR, de transcription vidéo/audio ni d’import PDF automatique. Les scripts JSON-LD ne sont pas interprétés. L’utilisation du GPU n’est pas nécessaire à cette version ; les réponses sont calculées sur le CPU du visiteur.

Utilisez `--content-selector` pour cibler la documentation et `data-sense-ignore` pour ignorer les zones annexes. Une information hors du périmètre, cachée, non téléchargée ou ambiguë ne doit pas être inventée. Les tests de développement synthétiques ne sont pas une validation humaine indépendante.
